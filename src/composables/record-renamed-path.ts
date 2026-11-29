// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import { useClipboardStore, type FileOperationResult } from '@/stores/runtime/clipboard';
import { useDirSizesStore } from '@/stores/runtime/dir-sizes';
import { useItemCountsStore } from '@/stores/runtime/item-counts';
import { useLinkMetadataStore } from '@/stores/runtime/link-metadata';
import { useUserSettingsStore } from '@/stores/storage/user-settings';
import { useUserStatsStore } from '@/stores/storage/user-stats';
import { useWorkspacesStore } from '@/stores/storage/workspaces';
import { getParentDirectory } from '@/utils/normalize-path';

/**
 * 记一次「路径改名」，并把各处记着这个路径的账一起搬到新路径。
 *
 * 覆盖的账：
 *
 * - `workspaces` —— 标签页路径、历史记录、选中条目；
 * - `userStats` —— 收藏夹、标签、最近打开；
 * - `userSettings` —— 每个目录一份的导航器设置；
 * - `dirSizes` —— 目录大小缓存（含正在算的进度轮询）；
 * - `itemCounts` —— 目录条目数缓存；
 * - `linkMetadata` —— 快捷方式 / 硬链接元数据缓存；
 * - `clipboard` —— 应用内剪贴板里待粘贴的条目。
 *
 * 最后让父目录「内容变了」，以便列表重新读一遍。
 *
 * 调用方必须传**同一个父目录下的**旧名与新名 —— 只改大小写也算改名
 * （`old.txt` → `Old.txt`），因为缓存的键在 Windows 上是同一个目录里的同一个条目。
 */
export async function recordRenamedPath(oldPath: string, newPath: string): Promise<void> {
  const workspacesStore = useWorkspacesStore();
  const userStatsStore = useUserStatsStore();
  const userSettingsStore = useUserSettingsStore();
  const dirSizesStore = useDirSizesStore();
  const itemCountsStore = useItemCountsStore();
  const linkMetadataStore = useLinkMetadataStore();
  const clipboardStore = useClipboardStore();

  workspacesStore.handlePathRenamed(oldPath, newPath);
  await userStatsStore.handlePathRenamed(oldPath, newPath);
  await userSettingsStore.handlePathRenamed(oldPath, newPath);
  dirSizesStore.remapPath(oldPath, newPath);
  itemCountsStore.remapPath(oldPath, newPath);
  linkMetadataStore.remapPath(oldPath, newPath);
  clipboardStore.remapPaths(oldPath, newPath);
  workspacesStore.handleDirectoryContentsChanged([getParentDirectory(oldPath)]);
}

/**
 * 记一次「**落地失败**」的改名。
 *
 * 大小写改名在多数平台上要走「先改成临时名、再改成目标名」两步。
 * 后端如果第二步没走成，条目就**卡在临时名**上 —— 这时后端会把
 * 「从哪个路径挪到了哪个路径」写进 `moved_paths`。
 *
 * 这里把那对路径也按改名处理：否则各处缓存里还留着**旧路径**，
 * 而磁盘上的文件已经叫临时名了 —— 两者从此对不上。
 */
export async function recordStrandedRename(result: FileOperationResult): Promise<void> {
  const stranded = result.moved_paths?.[0];

  if (!stranded?.from || !stranded.to || stranded.from === stranded.to) {
    return;
  }

  await recordRenamedPath(stranded.from, stranded.to);
}
