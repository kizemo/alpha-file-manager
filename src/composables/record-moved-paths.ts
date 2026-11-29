// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import type { MovedPathPair } from '@/stores/runtime/clipboard';
import { useUserSettingsStore } from '@/stores/storage/user-settings';
import { useUserStatsStore } from '@/stores/storage/user-stats';
import { useWorkspacesStore } from '@/stores/storage/workspaces';

/**
 * 记一次「一批条目被搬走了」，把各处记着这些路径的账一起搬到新路径。
 *
 * FORK-MODIFICATION 2026-11-29（移植上游 f5834c2b）：上游给三个存储各加了一个
 * `handlePathsMoved`。AFM 已经有自己的 `handlePathRenamed` 体系（stage 4 移植的
 * `recordRenamedPath` 就是走它），而且它**按前缀**重映射 —— 跨目录的移动同样适用。
 * 所以这里直接复用，不另起一套 `handlePathsMoved` 语义。
 *
 * 覆盖的账：
 *
 * - `workspaces` —— 标签页路径、关闭标签历史；
 * - `userStats` —— 收藏夹、标签、最近打开、常用项；
 * - `userSettings` —— 每个目录一份的导航器设置。
 */
export async function recordMovedPaths(movedPaths: MovedPathPair[]): Promise<void> {
  useWorkspacesStore().handlePathsMoved(movedPaths);
  await useUserStatsStore().handlePathsMoved(movedPaths);
  await useUserSettingsStore().handlePathsMoved(movedPaths);
}
