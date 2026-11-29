// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import { invoke } from '@tauri-apps/api/core';
import { recordMovedPaths } from '@/composables/record-moved-paths';
import { recordRenamedPath, recordStrandedRename } from '@/composables/record-renamed-path';
import { i18n } from '@/localization';
import type { FileOperationResult, MovedPathPair } from '@/stores/runtime/clipboard';
import { useCopyMoveJobsStore } from '@/stores/runtime/copy-move-jobs';
import { useDirSizesStore } from '@/stores/runtime/dir-sizes';
import { usePlatformStore } from '@/stores/runtime/platform';
import { useUserSettingsStore } from '@/stores/storage/user-settings';
import { useUserStatsStore } from '@/stores/storage/user-stats';
import { useWorkspacesStore } from '@/stores/storage/workspaces';
import { getParentDirectory, getPathLeafName } from '@/utils/normalize-path';
import { showOperationToast, type UndoAction } from '@/utils/operation-toast';

async function refreshDirectories(directoryPaths: string[]) {
  const uniquePaths = [...new Set(directoryPaths)];
  await useDirSizesStore().invalidate(uniquePaths);
  useWorkspacesStore().handleDirectoryContentsChanged(uniquePaths);
}

/**
 * 撤销一次改名：把条目改回旧名字，然后把各处记着新路径的账搬回旧路径。
 *
 * FORK-MODIFICATION 2026-11-29（移植上游 f5834c2b）：沿用 AFM 已有的
 * `recordRenamedPath` / `recordStrandedRename`（stage 4 移植），不另起一套。
 */
export function createRenameUndo(oldPath: string, newPath: string): UndoAction {
  return async () => {
    const result = await invoke<FileOperationResult>('rename_item', {
      sourcePath: newPath,
      newName: getPathLeafName(oldPath),
    });

    if (!result.success) {
      await recordStrandedRename(result);
      throw new Error(result.error ?? i18n.global.t('notifications.failedToRenameItem'));
    }

    await recordRenamedPath(newPath, oldPath);
  };
}

/**
 * 改名成功的通知：显示旧名与新名，并给出「撤销」。
 */
export function showRenamedToast(oldPath: string, newPath: string) {
  showOperationToast({
    title: i18n.global.t('notifications.renamed'),
    paths: {
      sources: [oldPath],
      destination: newPath,
    },
    undo: createRenameUndo(oldPath, newPath),
  });
}

/**
 * 撤销一次移动：把条目搬回原来的目录（不覆盖已有同名文件）。
 *
 * 移动过程中条目被改过名（目标目录里已有同名条目）时不提供撤销 —— 回移会落到
 * 另一个名字上，那不是「撤销」，而是「又做了一次移动」。
 */
export function createMoveUndo(movedPaths: MovedPathPair[]): UndoAction | null {
  const someItemWasRenamed = movedPaths.some(
    movedPath => getPathLeafName(movedPath.from) !== getPathLeafName(movedPath.to),
  );

  if (movedPaths.length === 0 || someItemWasRenamed) {
    return null;
  }

  return async () => {
    const pathsByOriginalDirectory = new Map<string, string[]>();

    for (const movedPath of movedPaths) {
      const originalDirectory = getParentDirectory(movedPath.from);
      const paths = pathsByOriginalDirectory.get(originalDirectory) ?? [];
      paths.push(movedPath.to);
      pathsByOriginalDirectory.set(originalDirectory, paths);
    }

    for (const [originalDirectory, paths] of pathsByOriginalDirectory) {
      const result = await useCopyMoveJobsStore().startJob(
        'move',
        paths,
        originalDirectory,
        'skip',
        undefined,
        {
          label: i18n.global.t('notifications.movingItems'),
          displayPath: getPathLeafName(originalDirectory),
          getUndo: createMoveUndo,
        },
      );

      if (result.moved_paths?.length) {
        await recordMovedPaths(result.moved_paths);
      }
    }

    await refreshDirectories(movedPaths.flatMap(movedPath => [
      getParentDirectory(movedPath.from),
      getParentDirectory(movedPath.to),
    ]));
  };
}

/**
 * 撤销一次「移到回收站」：把条目放回原处，并把删除时被清掉的账（收藏、标签、
 * 历史、目录设置）一并恢复。
 *
 * macOS 的回收站不支持「放回原处」，那里不提供撤销。
 */
export function createTrashUndo(trashedPaths: string[]): UndoAction | null {
  if (trashedPaths.length === 0 || usePlatformStore().isMacOS) {
    return null;
  }

  const userStatsStore = useUserStatsStore();
  const userSettingsStore = useUserSettingsStore();
  const storedItems = userStatsStore.getItemsUnderPaths(trashedPaths);
  const folderSettings = userSettingsStore.getFolderSettingsUnderPaths(trashedPaths);

  return async () => {
    await invoke('restore_trashed_items', { paths: trashedPaths });
    await userStatsStore.restoreItems(storedItems);
    await userSettingsStore.restoreFolderSettings(folderSettings);
    await refreshDirectories(trashedPaths.map(path => getParentDirectory(path)));
  };
}
