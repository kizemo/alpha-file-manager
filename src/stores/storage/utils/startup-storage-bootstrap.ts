// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import { invoke } from '@tauri-apps/api/core';

export type StartupStorageFileStatus = 'ready' | 'missing' | 'invalid' | 'error';

/**
 * 一个存储文件在启动时的恢复结果。
 *
 * - `restoredFromBackup`：坏档被检出，并从 `.backup` 副本恢复；
 * - `resetToDefaults`：坏档被检出，但没有可用备份，已重置为默认值（坏档留 `.corrupt` 存档）。
 */
export type StartupStorageFileRecovery = 'restoredFromBackup' | 'resetToDefaults';

export interface StartupStorageFileBootstrap {
  path: string;
  status: StartupStorageFileStatus;
  data: Record<string, unknown> | null;
  schemaVersion: number | null;
  error: string | null;
  recovery: StartupStorageFileRecovery | null;
}

export interface StartupStorageBootstrap {
  userSettings: StartupStorageFileBootstrap;
  workspaces: StartupStorageFileBootstrap;
  userStats: StartupStorageFileBootstrap;
  extensions: StartupStorageFileBootstrap;
  remoteConnections: StartupStorageFileBootstrap;
}

export type StartupStorageFileName = keyof StartupStorageBootstrap;

let startupStorageBootstrapPromise: Promise<StartupStorageBootstrap> | null = null;

function getStartupStorageBootstrap(): Promise<StartupStorageBootstrap> {
  if (!startupStorageBootstrapPromise) {
    startupStorageBootstrapPromise = invoke<StartupStorageBootstrap>('get_startup_storage_bootstrap')
      .catch((error) => {
        startupStorageBootstrapPromise = null;
        throw error;
      });
  }

  return startupStorageBootstrapPromise;
}

export async function getStartupStorageFile(
  fileName: StartupStorageFileName,
): Promise<StartupStorageFileBootstrap | undefined> {
  const startupStorageBootstrap = await getStartupStorageBootstrap();
  return startupStorageBootstrap[fileName];
}

/**
 * 汇总启动时的存储档恢复结果。
 *
 * 5 个存储文件里只要有**一个**被重置过，用户就丢了设置 —— 所以
 * `resetToDefaults` 优先于 `restoredFromBackup`。
 */
export async function getStartupStorageRecovery(): Promise<StartupStorageFileRecovery | null> {
  const startupStorageBootstrap = await getStartupStorageBootstrap();
  const recoveries = Object.values(startupStorageBootstrap).map(bootstrapFile => bootstrapFile?.recovery);

  if (recoveries.includes('resetToDefaults')) {
    return 'resetToDefaults';
  }

  if (recoveries.includes('restoredFromBackup')) {
    return 'restoredFromBackup';
  }

  return null;
}

export function getStartupStorageRecord(
  bootstrapFile: StartupStorageFileBootstrap | null | undefined,
): Record<string, unknown> | null {
  if (!bootstrapFile || bootstrapFile.status !== 'ready') {
    return null;
  }

  return bootstrapFile.data ?? null;
}

export function canUseStartupStorageFastPath(
  bootstrapFile: StartupStorageFileBootstrap | null | undefined,
  requiredSchemaVersion?: number,
): boolean {
  if (!bootstrapFile) {
    return false;
  }

  if (bootstrapFile.status === 'missing') {
    return true;
  }

  if (bootstrapFile.status !== 'ready' || !bootstrapFile.data) {
    return false;
  }

  if (requiredSchemaVersion === undefined) {
    return true;
  }

  return bootstrapFile.schemaVersion === requiredSchemaVersion;
}
