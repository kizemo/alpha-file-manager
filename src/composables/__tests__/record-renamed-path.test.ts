// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import {
  afterEach, beforeEach, describe, expect, it, vi,
} from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import type { DirEntry, ReadDirOptions } from '@/types/dir-entry';

const invokeMock = vi.hoisted(() => vi.fn());
const workspacesHandlePathRenamedMock = vi.hoisted(() => vi.fn());
const workspacesHandleDirectoryContentsChangedMock = vi.hoisted(() => vi.fn());
const userStatsHandlePathRenamedMock = vi.hoisted(() => vi.fn());
const userSettingsHandlePathRenamedMock = vi.hoisted(() => vi.fn());

vi.mock('@tauri-apps/api/core', () => ({
  invoke: invokeMock,
}));

vi.mock('@/stores/storage/workspaces', () => ({
  useWorkspacesStore: () => ({
    handlePathRenamed: workspacesHandlePathRenamedMock,
    handleDirectoryContentsChanged: workspacesHandleDirectoryContentsChangedMock,
  }),
}));

vi.mock('@/stores/storage/user-stats', () => ({
  useUserStatsStore: () => ({
    handlePathRenamed: userStatsHandlePathRenamedMock,
  }),
}));

vi.mock('@/stores/storage/user-settings', () => ({
  useUserSettingsStore: () => ({
    handlePathRenamed: userSettingsHandlePathRenamedMock,
    userSettings: {
      clipboard: {
        showToolbarForExternalImages: false,
        showToolbarForExternalPaths: false,
      },
    },
  }),
}));

import { recordRenamedPath, recordStrandedRename } from '@/composables/record-renamed-path';
import { useClipboardStore } from '@/stores/runtime/clipboard';
import { useDirSizesStore } from '@/stores/runtime/dir-sizes';
import { useItemCountsStore } from '@/stores/runtime/item-counts';
import { useLinkMetadataStore } from '@/stores/runtime/link-metadata';
import { classifyRenameConflict, getRenameConflictError } from '@/utils/rename-conflict';

const readDirOptions: ReadDirOptions = {
  includeShortcutTargets: true,
  includeHardLinkCounts: true,
};

function createEntry(overrides: Partial<DirEntry>): DirEntry {
  return {
    name: 'item',
    ext: null,
    path: '/item',
    size: 0,
    item_count: null,
    modified_time: 0,
    accessed_time: 0,
    created_time: 0,
    mime: null,
    is_file: false,
    is_dir: true,
    is_symlink: false,
    is_hidden: false,
    ...overrides,
  };
}

function createSizeInfo(size: number) {
  return {
    size,
    status: 'Complete' as const,
    fileCount: 2,
    dirCount: 0,
    calculatedAt: 1,
  };
}

describe('重命名冲突分类（大小写改名要放行）', () => {
  it('把「只改大小写」判为 case-only-source，不算撞名', () => {
    expect(classifyRenameConflict(['file.txt'], 'file.txt', 'File.txt', true)).toBe('case-only-source');
  });

  it('把「撞上别的条目」判为 other-entry，并给出拒绝文案', () => {
    expect(classifyRenameConflict(['file.txt', 'other.txt'], 'file.txt', 'other.txt', true))
      .toBe('other-entry');
    expect(getRenameConflictError(['file.txt', 'other.txt'], 'file.txt', 'other.txt', 'C:/dir'))
      .toContain('already exists');
  });

  it('把普通改名判为 none，只改大小写时不给出拒绝文案', () => {
    expect(classifyRenameConflict(['file.txt'], 'file.txt', 'renamed.txt', true)).toBe('none');
    expect(getRenameConflictError(['file.txt'], 'file.txt', 'File.txt', 'C:/dir')).toBeNull();
  });
});

describe('recordRenamedPath', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    invokeMock.mockReset();
    invokeMock.mockResolvedValue(undefined);
    workspacesHandlePathRenamedMock.mockClear();
    workspacesHandleDirectoryContentsChangedMock.mockClear();
    userStatsHandlePathRenamedMock.mockClear();
    userSettingsHandlePathRenamedMock.mockClear();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('把只改大小写的改名记到各处，并把四处缓存的键搬到新路径', async () => {
    const dirSizes = useDirSizesStore();
    const itemCounts = useItemCountsStore();
    const linkMetadata = useLinkMetadataStore();
    const clipboard = useClipboardStore();

    dirSizes.sizes.set('C:/dir/old.txt', createSizeInfo(128));
    itemCounts.primeItemCounts([
      createEntry({
        path: 'C:/dir/old.txt',
        name: 'old.txt',
        is_dir: true,
        item_count: 7,
      }),
    ]);
    linkMetadata.primeMetadata([
      createEntry({
        path: 'C:/dir/old.txt',
        name: 'old.txt',
        is_dir: true,
        link_target: 'C:/dir/target.txt',
      }),
    ], readDirOptions);
    clipboard.setClipboard('copy', [
      createEntry({
        path: 'C:/dir/old.txt',
        name: 'old.txt',
        is_file: true,
        is_dir: false,
      }),
    ], { syncToSystemClipboard: false });

    await recordRenamedPath('C:/dir/old.txt', 'C:/dir/Old.txt');

    expect(dirSizes.getSize('C:/dir/Old.txt')).toEqual(createSizeInfo(128));
    expect(dirSizes.getSize('C:/dir/old.txt')).toBeUndefined();
    expect(itemCounts.getItemCount('C:/dir/Old.txt')).toBe(7);
    expect(itemCounts.getItemCount('C:/dir/old.txt')).toBeUndefined();
    expect(linkMetadata.getMetadata('C:/dir/Old.txt')).toBeDefined();
    expect(linkMetadata.getMetadata('C:/dir/old.txt')).toBeUndefined();
    expect(clipboard.clipboardItems.map(item => item.path)).toEqual(['C:/dir/Old.txt']);
    expect(clipboard.clipboardItems[0].name).toBe('Old.txt');
  });

  it('把旧路径之下的子路径一起搬到新路径', async () => {
    const dirSizes = useDirSizesStore();
    const clipboard = useClipboardStore();

    dirSizes.sizes.set('C:/dir/old/child.txt', createSizeInfo(64));
    clipboard.setClipboard('copy', [
      createEntry({
        path: 'C:/dir/old/child.txt',
        name: 'child.txt',
        is_file: true,
        is_dir: false,
      }),
    ], { syncToSystemClipboard: false });

    await recordRenamedPath('C:/dir/old', 'C:/dir/New');

    expect(dirSizes.getSize('C:/dir/New/child.txt')).toEqual(createSizeInfo(64));
    expect(dirSizes.getSize('C:/dir/old/child.txt')).toBeUndefined();
    expect(clipboard.clipboardItems.map(item => item.path)).toEqual(['C:/dir/New/child.txt']);
    expect(clipboard.clipboardItems[0].name).toBe('child.txt');
  });

  it('通知各存储与父目录刷新', async () => {
    await recordRenamedPath('C:/dir/old.txt', 'C:/dir/Old.txt');

    expect(workspacesHandlePathRenamedMock).toHaveBeenCalledWith('C:/dir/old.txt', 'C:/dir/Old.txt');
    expect(userStatsHandlePathRenamedMock).toHaveBeenCalledWith('C:/dir/old.txt', 'C:/dir/Old.txt');
    expect(userSettingsHandlePathRenamedMock).toHaveBeenCalledWith('C:/dir/old.txt', 'C:/dir/Old.txt');
    expect(workspacesHandleDirectoryContentsChangedMock).toHaveBeenCalledWith(['C:/dir']);
  });
});

describe('recordStrandedRename', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    invokeMock.mockReset();
    invokeMock.mockResolvedValue(undefined);
    workspacesHandlePathRenamedMock.mockClear();
    workspacesHandleDirectoryContentsChangedMock.mockClear();
    userStatsHandlePathRenamedMock.mockClear();
    userSettingsHandlePathRenamedMock.mockClear();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('落地失败时按 moved_paths 里的临时名记账', async () => {
    const dirSizes = useDirSizesStore();

    dirSizes.sizes.set('C:/dir/old.txt', createSizeInfo(32));

    await recordStrandedRename({
      success: false,
      error: 'rename failed',
      moved_paths: [
        {
          from: 'C:/dir/old.txt',
          to: 'C:/dir/.sfm-rename-123',
        },
      ],
    });

    expect(workspacesHandlePathRenamedMock)
      .toHaveBeenCalledWith('C:/dir/old.txt', 'C:/dir/.sfm-rename-123');
    expect(dirSizes.getSize('C:/dir/.sfm-rename-123')).toEqual(createSizeInfo(32));
    expect(dirSizes.getSize('C:/dir/old.txt')).toBeUndefined();
  });

  it('没有 moved_paths（或 from===to）时不记账', async () => {
    await recordStrandedRename({ success: false });

    expect(workspacesHandlePathRenamedMock).not.toHaveBeenCalled();

    await recordStrandedRename({
      success: false,
      moved_paths: [
        {
          from: 'C:/dir/old.txt',
          to: 'C:/dir/old.txt',
        },
      ],
    });

    expect(workspacesHandlePathRenamedMock).not.toHaveBeenCalled();
  });
});
