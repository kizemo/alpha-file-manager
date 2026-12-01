// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// FORK-ADDED（2026-12-01，任务③）：virtual-locations 的「个人文件」接线单测。
// 三处生成口径（readLocationsDirectory / buildLocationsDirectoryFromDrives /
// getLocationsDriveListDisplaySignature）必须同带 personal 条目，
// 否则盘符每变一次就多触发一次 silentRefresh（批次 91 竞态那类回归）。
// 独立成文件，不动既有 virtual-locations.test.ts。

import {
  beforeEach, describe, expect, it, vi,
} from 'vitest';
import type { DirEntry } from '@/types/dir-entry';
import type { DriveInfo } from '@/types/drive-info';

const h = vi.hoisted(() => ({
  invoke: vi.fn(),
  personalCache: [] as DirEntry[],
  remoteRefs: [] as Array<{
    path: string;
    name: string;
    protocol: string;
  }>,
}));

vi.mock('@tauri-apps/api/core', () => ({ invoke: h.invoke }));

vi.mock('@/utils/shell-devices', () => ({
  getCachedShellDevices: () => [],
  fetchShellDevices: async () => [],
}));

vi.mock('@/utils/personal-directories', () => ({
  getCachedPersonalLocationEntries: () => h.personalCache,
  refreshPersonalLocationEntries: async () => h.personalCache,
}));

vi.mock('@/utils/remote-location-refs', () => ({
  getRemoteLocationRefs: () => h.remoteRefs,
}));

import {
  buildLocationsDirectoryFromDrives,
  getLocationsDriveListDisplaySignature,
  readLocationsDirectory,
} from '@/utils/virtual-locations';

function makeDrive(): DriveInfo {
  return {
    name: 'Local Disk (C:)',
    path: 'C:/',
    mount_point: 'C:\\',
    file_system: 'NTFS',
    drive_type: 'SSD',
    total_space: 1000,
    available_space: 500,
    used_space: 500,
    percent_used: 50,
    is_removable: false,
    is_read_only: false,
    is_mounted: true,
    device_path: '\\\\.\\C:',
  };
}

function makeEntry(path: string, name: string, group: DirEntry['location_group']): DirEntry {
  return {
    name,
    ext: null,
    path,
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
    location_group: group,
  };
}

const personalEntry = makeEntry('C:/Users/Test/Desktop', 'Desktop', 'personal');
const deviceEntry = makeEntry('shell:device', 'Phone', 'devices');
const remoteEntry = makeEntry('sfm://remote/conn-1', 'Server', 'remote');

beforeEach(() => {
  vi.clearAllMocks();
  h.personalCache.length = 0;
  h.remoteRefs.length = 0;
});

describe('buildLocationsDirectoryFromDrives personal wiring', () => {
  it('orders explicit entries drives, devices, remote, personal and tags drives', () => {
    const directory = buildLocationsDirectoryFromDrives(
      [makeDrive()],
      [remoteEntry],
      [deviceEntry],
      [personalEntry],
    );
    expect(directory.entries.map(entry => entry.location_group)).toEqual([
      'drives',
      'devices',
      'remote',
      'personal',
    ]);
    expect(directory.total_count).toBe(4);
    expect(directory.dir_count).toBe(4);
    expect(directory.file_count).toBe(0);
  });

  it('defaults the personal argument to the shared cache', () => {
    expect(buildLocationsDirectoryFromDrives([makeDrive()]).entries).toHaveLength(1);
    h.personalCache.push(personalEntry);
    const directory = buildLocationsDirectoryFromDrives([makeDrive()]);
    expect(directory.entries).toHaveLength(2);
    expect(directory.entries[1]).toBe(personalEntry);
  });
});

describe('readLocationsDirectory personal wiring', () => {
  it('awaits the personal refresh and includes its entries', async () => {
    h.personalCache.push(personalEntry);
    h.invoke.mockResolvedValue([makeDrive()]);
    const directory = await readLocationsDirectory();
    expect(h.invoke).toHaveBeenCalledWith('get_system_drives');
    expect(directory.entries.map(entry => entry.location_group)).toEqual(['drives', 'personal']);
    expect(directory.entries[1]).toBe(personalEntry);
  });
});

describe('getLocationsDriveListDisplaySignature personal wiring', () => {
  it('changes when only the personal cache changes (silentRefresh guard)', () => {
    const drives = [makeDrive()];
    const before = getLocationsDriveListDisplaySignature(drives);
    h.personalCache.push(personalEntry);
    const after = getLocationsDriveListDisplaySignature(drives);
    expect(after).not.toBe(before);
    expect(after).toContain('Desktop');
    expect(getLocationsDriveListDisplaySignature(drives)).toBe(after);
  });
});
