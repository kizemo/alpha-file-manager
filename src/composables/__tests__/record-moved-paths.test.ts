// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// FORK-MODIFICATION 2026-11-29（批次 89，移植上游 f5834c2b）：搬走一批条目后，
// 记着这些路径的账要一起搬到新路径 —— 标签页、收藏与统计、每个目录一份的设置。
// 这条「三个存储都要被通知到」的接线必须有具名测试守着。

import {
  beforeEach, describe, expect, it, vi,
} from 'vitest';

const {
  userSettingsHandlePathsMovedMock,
  userStatsHandlePathsMovedMock,
  workspacesHandlePathsMovedMock,
} = vi.hoisted(() => ({
  userSettingsHandlePathsMovedMock: vi.fn(async () => {}),
  userStatsHandlePathsMovedMock: vi.fn(async () => {}),
  workspacesHandlePathsMovedMock: vi.fn(),
}));

vi.mock('@/stores/storage/workspaces', () => ({
  useWorkspacesStore: () => ({
    handlePathsMoved: workspacesHandlePathsMovedMock,
  }),
}));

vi.mock('@/stores/storage/user-stats', () => ({
  useUserStatsStore: () => ({
    handlePathsMoved: userStatsHandlePathsMovedMock,
  }),
}));

vi.mock('@/stores/storage/user-settings', () => ({
  useUserSettingsStore: () => ({
    handlePathsMoved: userSettingsHandlePathsMovedMock,
  }),
}));

import { recordMovedPaths } from '@/composables/record-moved-paths';

describe('recordMovedPaths', () => {
  beforeEach(() => {
    userSettingsHandlePathsMovedMock.mockClear();
    userStatsHandlePathsMovedMock.mockClear();
    workspacesHandlePathsMovedMock.mockClear();
  });

  it('tells every store that keeps paths about the moved paths', async () => {
    const movedPaths = [
      {
        from: '/one/alpha.txt',
        to: '/two/alpha.txt',
      },
      {
        from: '/one/beta.txt',
        to: '/two/beta.txt',
      },
    ];

    await recordMovedPaths(movedPaths);

    expect(workspacesHandlePathsMovedMock).toHaveBeenCalledWith(movedPaths);
    expect(userStatsHandlePathsMovedMock).toHaveBeenCalledWith(movedPaths);
    expect(userSettingsHandlePathsMovedMock).toHaveBeenCalledWith(movedPaths);
  });
});
