// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import { ref } from 'vue';
import { invoke } from '@tauri-apps/api/core';
import type { NetworkShareEntry } from '@/types/drive-info';

/**
 * FORK-MODIFICATION 2026-11-30：「添加网络驱动器」的局域网共享扫描。
 *
 * 后端 `scan_network_shares` 是纯阻塞内核 + spawn_blocking 包装，
 * 一次调用返回整个网段的扫描结果（含「仅主机」条目）。
 */
export function useNetworkShareScan() {
  const networkScanEntries = ref<NetworkShareEntry[]>([]);
  const isNetworkScanning = ref(false);
  const networkScanError = ref<string | null>(null);
  const hasNetworkScanRun = ref(false);

  async function scanNetworkShares() {
    if (isNetworkScanning.value) {
      return;
    }

    isNetworkScanning.value = true;
    networkScanError.value = null;

    try {
      networkScanEntries.value = await invoke<NetworkShareEntry[]>('scan_network_shares');
    }
    catch (scanError) {
      console.error('Failed to scan network shares:', scanError);
      networkScanError.value = String(scanError);
      networkScanEntries.value = [];
    }
    finally {
      hasNetworkScanRun.value = true;
      isNetworkScanning.value = false;
    }
  }

  return {
    networkScanEntries,
    isNetworkScanning,
    networkScanError,
    hasNetworkScanRun,
    scanNetworkShares,
  };
}
