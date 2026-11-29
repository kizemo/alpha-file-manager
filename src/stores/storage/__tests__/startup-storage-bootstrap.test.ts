// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import { describe, expect, it, vi } from 'vitest';
import {
  canUseStartupStorageFastPath,
  getStartupStorageRecord,
  type StartupStorageFileBootstrap,
} from '@/stores/storage/utils/startup-storage-bootstrap';

// FORK-MODIFICATION 2026-11-29（批次 90，上游 #660）：`getStartupStorageRecovery()`
// 要通过 `invoke` 拿后端的启动快照，所以把 Tauri core 换成桩。
const { invokeMock } = vi.hoisted(() => ({
  invokeMock: vi.fn(),
}));

vi.mock('@tauri-apps/api/core', () => ({
  invoke: invokeMock,
}));

describe('startup storage bootstrap helpers', () => {
  it('uses the fast path for missing files', () => {
    expect(canUseStartupStorageFastPath(createBootstrapFile({ status: 'missing' }), 9)).toBe(true);
  });

  it('uses the fast path for ready files with the matching schema', () => {
    expect(
      canUseStartupStorageFastPath(
        createBootstrapFile({
          schemaVersion: 9,
          data: {
            __schemaVersion: 9,
          },
        }),
        9,
      ),
    ).toBe(true);
  });

  it('rejects the fast path for ready files with an outdated schema', () => {
    expect(
      canUseStartupStorageFastPath(
        createBootstrapFile({
          schemaVersion: 6,
          data: {
            __schemaVersion: 6,
          },
        }),
        9,
      ),
    ).toBe(false);
  });

  it('returns ready records only', () => {
    expect(getStartupStorageRecord(createBootstrapFile({
      data: {
        theme: 'dark',
      },
    }))).toEqual({
      theme: 'dark',
    });
    expect(getStartupStorageRecord(createBootstrapFile({
      status: 'missing',
      data: null,
    }))).toBeNull();
  });
});

// FORK-MODIFICATION 2026-11-29（批次 90，上游 #660）：恢复结果汇总。
//
// 5 个存储文件里只要有**一个**被重置过，用户就丢了设置 —— 所以
// `resetToDefaults` 必须优先于 `restoredFromBackup` 报出来。
describe('startup storage recovery', () => {
  it('reports a reset over a restore', async () => {
    const recovery = await loadStartupStorageRecovery([
      createBootstrapFile({ recovery: 'restoredFromBackup' }),
      createBootstrapFile(),
      createBootstrapFile({ recovery: 'resetToDefaults' }),
      createBootstrapFile(),
      createBootstrapFile(),
    ]);

    expect(recovery).toBe('resetToDefaults');
  });

  it('reports a restore when no file was reset', async () => {
    const recovery = await loadStartupStorageRecovery([
      createBootstrapFile({ recovery: 'restoredFromBackup' }),
      createBootstrapFile(),
      createBootstrapFile(),
      createBootstrapFile(),
      createBootstrapFile(),
    ]);

    expect(recovery).toBe('restoredFromBackup');
  });

  it('reports nothing when no file was recovered', async () => {
    const recovery = await loadStartupStorageRecovery([
      createBootstrapFile(),
      createBootstrapFile(),
      createBootstrapFile(),
      createBootstrapFile(),
      createBootstrapFile(),
    ]);

    expect(recovery).toBeNull();
  });
});

/**
 * 模拟一次后端启动快照，并读取汇总出来的恢复结果。
 *
 * 模块内部缓存了 `invoke` 的 promise，所以每次都要 `vi.resetModules()` 之后
 * 重新动态导入，才能拿到一份全新的缓存。
 */
async function loadStartupStorageRecovery(files: StartupStorageFileBootstrap[]) {
  invokeMock.mockResolvedValue({
    userSettings: files[0],
    workspaces: files[1],
    userStats: files[2],
    extensions: files[3],
    remoteConnections: files[4],
  });
  vi.resetModules();

  const startupStorageBootstrap = await import('@/stores/storage/utils/startup-storage-bootstrap');

  return startupStorageBootstrap.getStartupStorageRecovery();
}

function createBootstrapFile(
  overrides: Partial<StartupStorageFileBootstrap> = {},
): StartupStorageFileBootstrap {
  return {
    path: '/tmp/test.json',
    status: 'ready',
    data: {},
    schemaVersion: null,
    error: null,
    recovery: null,
    ...overrides,
  };
}
