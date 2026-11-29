// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { replacePathPrefix } from '@/utils/file-operation-paths';
import { rekeyPathMap } from '@/utils/rekey-path-map';
import normalizePath, { canonicalizePath } from '@/utils/normalize-path';
import { useStatusCenterStore } from './status-center';

export type SizeStatus = 'Complete' | 'Partial' | 'Error' | 'Loading';

export interface DirSizeInfo {
  size: number;
  status: SizeStatus;
  fileCount: number;
  dirCount: number;
  skippedCount?: number;
  error?: string | null;
  calculatedAt: number;
}

export interface DirSizeResult {
  path: string;
  size: number;
  status: 'Complete' | 'Partial' | 'Timeout' | 'Error' | 'Cancelled';
  file_count: number;
  dir_count: number;
  error: string | null;
  skipped_count?: number;
}

export type CopyMoveSourceForSizeRefresh = {
  path: string;
  is_dir: boolean;
};

export type DirectorySizeWatchOptions = {
  modifiedTimes?: ReadonlyMap<string, number>;
};

/**
 * 「快速扫描放弃」的状态集合。
 *
 * 快速扫描（500 ms 超时）拿不到完整大小时，后端会如实回报
 * Partial / Timeout / Error —— 这三种状态都意味着「这一轮白跑了」。
 */
const QUICK_SCAN_GAVE_UP_STATUSES: ReadonlySet<DirSizeResult['status']> = new Set([
  'Partial',
  'Timeout',
  'Error',
]);

// FORK-MODIFICATION 2026-11-29（批次 91 · 移植上游 #579 / commit 5bccf209）：
// 后端算完一个目录会主动发这条事件，前端不必干等批量接口返回。
const DIR_SIZE_RESULT_EVENT = 'dir-size-result';

// FORK-MODIFICATION 2026-11-29（批次 91 · 移植上游 #650 / commit a21aab1c）：
// 完整扫描进行中，后端会周期性地发这条「进度快照」事件，前端据此实时刷新 Loading 大小。
const DIR_SIZE_PROGRESS_EVENT = 'dir-size-progress';
const QUICK_SCAN_TIMEOUT_MS = 500;
// 文件夹改动后，旧大小至少要「陈旧」超过这个间隔才值得重新快速扫一次。
const STALE_SIZE_RECHECK_MS = 30_000;

export const useDirSizesStore = defineStore('dir-sizes', () => {
  const sizes = ref<Map<string, DirSizeInfo>>(new Map());
  const pendingPaths = ref<Set<string>>(new Set());
  const progressIntervals = ref<Map<string, ReturnType<typeof setInterval>>>(new Map());
  // FORK-MODIFICATION 2026-11-29（移植上游 19f83a92）：「等算完」的轮询定时器也要跟着改名搬。
  // 之前它是个匿名定时器，改名之后它还在盯着旧路径 —— 结果永远等不到「算完」。
  const completionIntervals = ref<Map<string, ReturnType<typeof setInterval>>>(new Map());
  // 旧路径 → 新路径。改名发生在计算**进行中**时，靠它把结果落到新路径上。
  const renamedPaths = new Map<string, string>();

  // FORK-MODIFICATION 2026-11-29（批次 91 · 移植上游 #579 / commit 5bccf209）：
  // 「屏幕内文件夹优先」引入的钉住 / 请求编号机制 ——
  // directoryPins 记每个路径被几个视野钉住；batchRequestIds / explicitRequestIds
  // 用来分辨「这批结果是不是当前这一轮请求的」，作废 / 取消之后旧结果不再落地。
  const directoryPins = new Map<string, number>();
  const batchRequestIds = new Map<string, Set<number>>();
  const explicitPaths = new Set<string>();
  const explicitRequestIds = new Map<string, number>();
  let nextBatchRequestId = 1;
  let dirSizeListeners: Promise<void> | null = null;
  // FORK-MODIFICATION 2026-11-29（批次 91 · 移植上游 #650 / commit a21aab1c）：
  // 改动过的文件夹，旧大小标记为「陈旧」，下一轮视野同步会重新快速扫；拿到完整结果后清除。
  let stalePaths = new Set<string>();

  // FORK-MODIFICATION 2026-11-29（移植上游 #649 / commit fd9dc0a6）：
  // 大目录的「快速扫描」（500 ms 超时）一旦放弃，**每次刷新都重扫一遍**是纯浪费 ——
  // 后端每次都要重新走一遍目录树，结果几乎总是同样的「超时」。
  //
  // 这里按视野（viewKey）记住「哪些路径的快速扫描已经放弃过」：
  // 后续快速扫描直接跳过，不再发起 invoke。
  //
  // 逃生口：显式的完整扫描（`requestSizeFull` / `requestSizeForce`，
  // 即属性面板上的「获取大小」按钮）永远会真算，并把放弃标记清掉。
  const quickScanGaveUpPaths = new Map<string, Set<string>>();
  // 每个视野当前在显示哪些路径 —— 用来判断路径是不是「重新进入了视野」。
  const quickScanVisiblePaths = new Map<string, Set<string>>();

  const pendingCount = computed(() => pendingPaths.value.size);

  function getSize(path: string): DirSizeInfo | undefined {
    return sizes.value.get(path);
  }

  function getSizeValue(path: string): number | null {
    const info = getSize(path);

    if (!info || info.status === 'Loading') {
      return null;
    }

    return info.size;
  }

  function getStatus(path: string): SizeStatus | undefined {
    const info = getSize(path);
    return info?.status;
  }

  function isLoading(path: string): boolean {
    return pendingPaths.value.has(path);
  }

  // FORK-MODIFICATION 2026-11-29（批次 91 · 移植上游 #650）：
  // 「完整扫描正在跑」= 既在 pending 里，又是显式请求或挂着「等算完」轮询。
  // 只有这种路径才接受进度快照事件刷新 Loading 大小（快速扫描不算）。
  function isFullScanRunning(path: string): boolean {
    return pendingPaths.value.has(path)
      && (explicitRequestIds.has(path) || completionIntervals.value.has(path));
  }

  /**
   * 记住「这个路径改名成了那个路径」。
   *
   * 改名可能发生在目录大小**正在算**的时候 —— 这时算出来的结果属于**新**路径，
   * 但调用方手里的 `path` 还是旧的。`resolveRenamedPath` 负责把旧的换算成新的。
   */
  function rememberRenamedPath(from: string, to: string) {
    if (!from || from === to) {
      return;
    }

    renamedPaths.set(from, to);
  }

  /**
   * 把一个路径顺着改名链换算成「现在的」路径。
   *
   * 连续改名（`a` → `b` → `c`）要顺着链走；链上有环时停下来，不无限循环。
   */
  function resolveRenamedPath(path: string): string {
    let current = path;
    const seen = new Set<string>();

    while (!seen.has(current)) {
      seen.add(current);
      const next = renamedPaths.get(current);

      if (!next || next === current) {
        break;
      }

      current = next;
    }

    return current;
  }

  // FORK-MODIFICATION 2026-11-29（批次 91 · 移植上游 #650）：
  // 没有任何计算在跑时，改名链就可以丢掉了 —— 免得无限累积。
  function forgetRenamedPathsWhenIdle() {
    if (pendingPaths.value.size === 0 && explicitPaths.size === 0) {
      renamedPaths.clear();
    }
  }

  // FORK-MODIFICATION 2026-11-29（批次 91 · 移植上游 #650）：
  // 把后端结果换算成前端缓存条目。Partial / Timeout 只要算到了一点大小，
  // 就作为「下界」保留（status=Partial），不再像旧版那样直接丢弃。
  function toSizeInfo(result: DirSizeResult): DirSizeInfo | null {
    const base = {
      size: result.size,
      fileCount: result.file_count,
      dirCount: result.dir_count,
      skippedCount: result.skipped_count ?? 0,
      calculatedAt: Date.now(),
    };

    if (result.status === 'Complete') {
      return {
        ...base,
        status: 'Complete',
      };
    }

    if (result.status === 'Partial' || result.status === 'Timeout') {
      return result.size > 0
        ? {
            ...base,
            status: 'Partial',
          }
        : null;
    }

    if (result.status === 'Error') {
      return {
        ...base,
        status: 'Error',
        error: result.error,
      };
    }

    return null;
  }

  function setSize(
    path: string,
    result: DirSizeResult,
    options?: { keepCompleteSize?: boolean },
  ) {
    pendingPaths.value.delete(path);
    const info = toSizeInfo(result);
    const existing = sizes.value.get(path);

    if (info?.status === 'Complete') {
      clearGaveUpMarks(path);
      stalePaths.delete(path);
    }

    // 批量快速扫描拿到的「下界 / 错误」不该顶掉已经算好的完整大小。
    if (options?.keepCompleteSize && existing?.status === 'Complete' && info?.status !== 'Complete') {
      stalePaths.delete(path);
      return;
    }

    if (!info) {
      sizes.value.delete(path);
      return;
    }

    sizes.value.set(path, info);
  }

  function setLoading(path: string) {
    pendingPaths.value.add(path);

    const existing = sizes.value.get(path);

    if (!existing) {
      sizes.value.set(path, {
        size: 0,
        status: 'Loading',
        fileCount: 0,
        dirCount: 0,
        calculatedAt: Date.now(),
      });
    }
  }

  function startProgressPolling(path: string) {
    stopProgressPolling(path);

    const interval = setInterval(async () => {
      try {
        const progress = await invoke<DirSizeResult | null>('get_dir_size_progress', { path });

        if (progress && progress.size > 0) {
          sizes.value.set(path, {
            size: progress.size,
            status: 'Loading',
            fileCount: progress.file_count,
            dirCount: progress.dir_count,
            calculatedAt: Date.now(),
          });
        }
      }
      catch {
      }
    }, 1000);

    progressIntervals.value.set(path, interval);
  }

  function stopProgressPolling(path: string) {
    const interval = progressIntervals.value.get(path);

    if (interval) {
      clearInterval(interval);
      progressIntervals.value.delete(path);
    }
  }

  /** 取（并按需创建）某个视野的「已放弃」集合。 */
  function getGaveUpPaths(viewKey: string): Set<string> {
    let gaveUp = quickScanGaveUpPaths.get(viewKey);

    if (!gaveUp) {
      gaveUp = new Set<string>();
      quickScanGaveUpPaths.set(viewKey, gaveUp);
    }

    return gaveUp;
  }

  /** 清掉某个路径在**所有**视野里的放弃标记。 */
  function clearGaveUpMarks(path: string): void {
    for (const gaveUp of quickScanGaveUpPaths.values()) {
      gaveUp.delete(path);
    }
  }

  /**
   * 记一笔「快速扫描的结果」。
   *
   * * 快速扫描又没拿到完整大小 ⇒ 记进放弃集合，后续快速扫描不再重扫；
   * * 拿到完整大小（或这是显式的完整扫描）⇒ 放弃标记作废。
   *
   * `viewKey` 为空表示「这条请求不属于任何视野」（单路径显式请求），
   * 这时按「所有视野都放弃」处理。
   */
  function recordQuickScanOutcome(
    path: string,
    result: DirSizeResult,
    isQuickScan: boolean,
    viewKey?: string,
  ): void {
    const gaveUp = QUICK_SCAN_GAVE_UP_STATUSES.has(result.status);

    if (isQuickScan && gaveUp) {
      if (viewKey === undefined) {
        for (const gaveUpPaths of quickScanGaveUpPaths.values()) {
          gaveUpPaths.add(path);
        }

        return;
      }

      getGaveUpPaths(viewKey).add(path);
      return;
    }

    clearGaveUpMarks(path);
  }

  async function requestSize(path: string, forceRecalculate = false): Promise<DirSizeInfo | null> {
    if (!forceRecalculate) {
      const existing = sizes.value.get(path);

      if (existing && existing.status === 'Complete') {
        return existing;
      }
    }

    if (pendingPaths.value.has(path)) {
      return null;
    }

    // 显式的完整重算 ⇒ 上一次的「放弃」作废。
    if (forceRecalculate) {
      clearGaveUpMarks(path);
    }

    setLoading(path);

    try {
      const result = await invoke<DirSizeResult>('get_dir_size', {
        path,
        timeoutMs: forceRecalculate ? null : QUICK_SCAN_TIMEOUT_MS,
      });

      // 算的这段时间里路径可能已经改过名 —— 结果要落到新路径上。
      const currentPath = resolveRenamedPath(path);
      setSize(currentPath, result);
      pendingPaths.value.delete(path);
      recordQuickScanOutcome(currentPath, result, !forceRecalculate);
      return getSize(currentPath) ?? null;
    }
    catch (error) {
      const currentPath = resolveRenamedPath(path);
      pendingPaths.value.delete(path);
      pendingPaths.value.delete(currentPath);
      sizes.value.delete(path);
      sizes.value.delete(currentPath);
      console.error('Failed to get directory size:', error);
      return null;
    }
  }

  function explicitRequestIsCurrent(path: string, requestId: number): boolean {
    return explicitRequestIds.get(path) === requestId;
  }

  function trackExplicitRequest(path: string): number {
    const requestId = nextBatchRequestId;
    nextBatchRequestId += 1;
    explicitRequestIds.set(path, requestId);
    return requestId;
  }

  function requestIsActive(path: string): boolean {
    return (batchRequestIds.get(path)?.size ?? 0) > 0 || explicitRequestIds.has(path);
  }

  function applyPublishedSize(result: DirSizeResult) {
    if (result.status !== 'Complete') {
      return;
    }

    const path = normalizePath(result.path);

    if (!requestIsActive(path)) {
      return;
    }

    setSize(path, {
      ...result,
      path,
    });
  }

  // FORK-MODIFICATION 2026-11-29（批次 91 · 移植上游 #650）：
  // 完整扫描的进度快照 ⇒ 只刷新「正在完整扫描」的路径的 Loading 大小。
  function applyProgress(snapshot: DirSizeResult[]) {
    for (const progress of snapshot) {
      const path = normalizePath(progress.path);

      if (!isFullScanRunning(path) || progress.size <= 0) {
        continue;
      }

      sizes.value.set(path, {
        size: progress.size,
        status: 'Loading',
        fileCount: progress.file_count,
        dirCount: progress.dir_count,
        calculatedAt: Date.now(),
      });
    }
  }

  function ensureDirSizeListeners(): Promise<void> {
    if (!dirSizeListeners) {
      dirSizeListeners = Promise.all([
        listen<DirSizeResult>(DIR_SIZE_RESULT_EVENT, (event) => {
          applyPublishedSize(event.payload);
        }),
        listen<DirSizeResult[]>(DIR_SIZE_PROGRESS_EVENT, (event) => {
          applyProgress(event.payload);
        }),
      ]).then(() => undefined).catch((error: unknown) => {
        dirSizeListeners = null;
        console.error('Failed to listen for directory size results:', error);
      });
    }

    return dirSizeListeners;
  }

  // FORK-MODIFICATION 2026-11-29（批次 91 · 移植上游 #650）：
  // 用户点「获取大小」要完整扫描时，先把排队的快速扫描取消掉，免得两轮互相打架。
  async function cancelQueuedQuickScan(path: string) {
    invalidateBatchRequests(path);
    pendingPaths.value.delete(path);

    try {
      await invoke<boolean>('cancel_dir_size', { path });
    }
    catch (error) {
      console.error('Failed to cancel directory size quick scan:', error);
    }
  }

  async function requestSizeFull(
    path: string,
    options?: { showInStatusCenter?: boolean },
  ): Promise<DirSizeInfo | null> {
    const showInStatusCenter = options?.showInStatusCenter ?? true;
    const statusCenterStore = useStatusCenterStore();

    if (explicitPaths.has(path) || completionIntervals.value.has(path)) {
      return null;
    }

    // 显式的完整扫描 ⇒ 上一次的「放弃」作废（属性面板的「获取大小」就是这条路径）。
    clearGaveUpMarks(path);

    const requestId = trackExplicitRequest(path);
    explicitPaths.add(path);

    if (pendingPaths.value.has(path)) {
      await cancelQueuedQuickScan(path);
    }

    if (!explicitRequestIsCurrent(path, requestId)) {
      return null;
    }

    setLoading(path);

    const operationId = `dir-size-${path}`;

    if (showInStatusCenter) {
      statusCenterStore.addOperation({
        id: operationId,
        type: 'dir-size',
        status: 'in-progress',
        label: 'Calculating directory size',
        path,
      });
    }

    await ensureDirSizeListeners();

    try {
      const result = await invoke<DirSizeResult>('get_dir_size', {
        path,
        timeoutMs: null,
      });

      if (!explicitRequestIsCurrent(path, requestId)) {
        return null;
      }

      // 算的这段时间里路径可能已经改过名 —— 结果要落到新路径上。
      const currentPath = resolveRenamedPath(path);
      stopProgressPolling(path);
      stopProgressPolling(currentPath);
      stopCompletionWatch(path);
      stopCompletionWatch(currentPath);
      pendingPaths.value.delete(path);
      setSize(currentPath, result);

      if (showInStatusCenter) {
        if (result.status === 'Cancelled') {
          statusCenterStore.completeOperation(operationId, 'cancelled');
        }
        else {
          statusCenterStore.completeOperation(operationId, 'completed');
        }
      }

      return getSize(currentPath) ?? null;
    }
    catch (error) {
      if (!explicitRequestIsCurrent(path, requestId)) {
        return null;
      }

      const currentPath = resolveRenamedPath(path);
      stopProgressPolling(path);
      stopProgressPolling(currentPath);
      stopCompletionWatch(path);
      stopCompletionWatch(currentPath);
      pendingPaths.value.delete(path);
      pendingPaths.value.delete(currentPath);
      sizes.value.delete(path);
      sizes.value.delete(currentPath);

      if (showInStatusCenter) {
        statusCenterStore.completeOperation(operationId, 'error', String(error));
      }

      console.error('Failed to get directory size:', error);
      return null;
    }
    finally {
      if (explicitRequestIsCurrent(path, requestId)) {
        explicitPaths.delete(path);
        explicitRequestIds.delete(path);
      }

      forgetRenamedPathsWhenIdle();
    }
  }

  async function requestSizeForce(path: string): Promise<DirSizeInfo | null> {
    return requestSizeFull(path, { showInStatusCenter: true });
  }

  function trackBatchRequest(path: string): number {
    const requestId = nextBatchRequestId;
    nextBatchRequestId += 1;
    let requestIds = batchRequestIds.get(path);

    if (!requestIds) {
      requestIds = new Set();
      batchRequestIds.set(path, requestIds);
    }

    requestIds.add(requestId);
    return requestId;
  }

  function batchRequestIsCurrent(path: string, requestId: number): boolean {
    return batchRequestIds.get(path)?.has(requestId) ?? false;
  }

  function forgetBatchRequest(path: string, requestId: number) {
    const requestIds = batchRequestIds.get(path);

    if (!requestIds) {
      return;
    }

    requestIds.delete(requestId);

    if (requestIds.size === 0) {
      batchRequestIds.delete(path);
    }
  }

  function invalidateBatchRequests(path: string) {
    batchRequestIds.delete(path);
  }

  async function requestSizesBatch(
    paths: string[],
    options?: {
      timeoutMs?: number | null;
      useCache?: boolean;
      /**
       * 视野标识 —— 同一个 viewKey 代表「同一块界面在显示同一批路径」。
       *
       * 用来判断路径是不是「重新进入了视野」：重新进入 ⇒ 上一次的放弃作废，
       * 允许再算一次。不同视野互不干扰（仪表盘不替文件浏览器放弃路径，反之亦然）。
       */
      viewKey?: string;
      requirePin?: boolean;
      attempt?: number;
    },
  ): Promise<void> {
    const viewKey = options?.viewKey ?? 'default';
    // 注意：不能用 `??` —— 显式传 `null` 表示「完整扫描，不设超时」，
    // 被 `??` 吞成 500 就变成了快速扫描（这是本批顺手修掉的既有语义缺陷）。
    const timeoutMs = options?.timeoutMs === undefined ? QUICK_SCAN_TIMEOUT_MS : options.timeoutMs;
    const useCache = options?.useCache ?? true;
    const requirePin = options?.requirePin ?? false;
    const attempt = options?.attempt ?? 0;
    const isQuickScan = timeoutMs !== null;

    // FORK-MODIFICATION 2026-11-29（批次 91）：视野同步只在「新一轮请求」（attempt === 0）做。
    // 钉住路径被取消后的重试（attempt > 0）是**同一批的延续**，不是新的视野同步 ——
    // 否则重试会把视野集合换成「仅重试路径」，下次 sync 把其余路径误判成重新进入视野、
    // 清掉它们的放弃标记，破坏「放弃 ⇒ 不再重扫」的语义。
    if (attempt === 0) {
      const gaveUpPaths = getGaveUpPaths(viewKey);
      const previousVisible = quickScanVisiblePaths.get(viewKey) ?? new Set<string>();
      const reenteredPaths = paths.filter(path => !previousVisible.has(path));
      quickScanVisiblePaths.set(viewKey, new Set(paths));

      // 重新进入视野 ⇒ 上一次的「放弃」不再作数，允许再算一次。
      for (const path of reenteredPaths) {
        gaveUpPaths.delete(path);
      }

      // 完整扫描是显式请求 ⇒ 永远不跳过，也把放弃标记清掉。
      if (!isQuickScan) {
        for (const path of paths) {
          gaveUpPaths.delete(path);
        }
      }
    }

    const gaveUpPaths = getGaveUpPaths(viewKey);
    const pathsToFetch = [...new Set(paths)]
      .filter((path) => {
        const existing = sizes.value.get(path);
        const isPending = pendingPaths.value.has(path);
        const hasValidCache = existing?.status === 'Complete' && !stalePaths.has(path);

        if (isPending || hasValidCache) {
          return false;
        }

        // 快速扫描已经放弃过的路径 —— 本轮不再重扫（上游 #649 的核心语义）。
        if (isQuickScan && gaveUpPaths.has(path)) {
          return false;
        }

        return true;
      });

    if (pathsToFetch.length === 0) {
      return;
    }

    const requestIds = new Map<string, number>();

    for (const path of pathsToFetch) {
      requestIds.set(path, trackBatchRequest(path));
      setLoading(path);
    }

    await ensureDirSizeListeners();

    try {
      const results = await invoke<DirSizeResult[]>('get_dir_sizes_batch', {
        paths: pathsToFetch,
        timeoutMs: timeoutMs === null ? null : timeoutMs,
        useCache,
        requirePin,
      });
      const retryPaths: string[] = [];

      for (let index = 0; index < pathsToFetch.length; index += 1) {
        const path = pathsToFetch[index];
        const requestId = path ? requestIds.get(path) : undefined;

        if (!path || requestId === undefined || !batchRequestIsCurrent(path, requestId)) {
          continue;
        }

        forgetBatchRequest(path, requestId);
        const result = results[index];

        if (!result) {
          pendingPaths.value.delete(path);

          if (sizes.value.get(path)?.status === 'Loading') {
            sizes.value.delete(path);
          }

          continue;
        }

        const shouldRetry = result.status === 'Cancelled'
          && directoryPins.has(path)
          && attempt < 1;

        if (shouldRetry) {
          pendingPaths.value.delete(path);
          retryPaths.push(path);
          continue;
        }

        recordQuickScanOutcome(path, result, isQuickScan, viewKey);

        // 被取消、且当前不是 Loading ⇒ 没有可展示的结果，跳过（不顶掉旧缓存）。
        if (result.status === 'Cancelled' && sizes.value.get(path)?.status !== 'Loading') {
          pendingPaths.value.delete(path);
          continue;
        }

        setSize(path, {
          ...result,
          path,
        }, { keepCompleteSize: true });
      }

      if (retryPaths.length > 0) {
        await requestSizesBatch(retryPaths, {
          timeoutMs,
          useCache,
          requirePin: true,
          attempt: attempt + 1,
          viewKey,
        });
      }
    }
    catch (error) {
      for (const path of pathsToFetch) {
        const requestId = requestIds.get(path);

        if (requestId !== undefined && batchRequestIsCurrent(path, requestId)) {
          forgetBatchRequest(path, requestId);
          pendingPaths.value.delete(path);
        }
      }

      console.error('Failed to get directory sizes batch:', error);
    }
    finally {
      forgetRenamedPathsWhenIdle();
    }
  }

  // FORK-MODIFICATION 2026-11-29（批次 91 · 移植上游 #650）：
  // 文件夹的修改时间晚于「上次算完」且已陈旧超过间隔 ⇒ 标记为陈旧，下一轮重新快速扫。
  function markStaleSizes(paths: string[], modifiedTimes: ReadonlyMap<string, number>) {
    const now = Date.now();

    for (const path of paths) {
      const info = sizes.value.get(path);
      const modifiedTime = modifiedTimes.get(path);

      if (!info || info.status !== 'Complete' || !modifiedTime) {
        continue;
      }

      if (modifiedTime > info.calculatedAt && now - info.calculatedAt > STALE_SIZE_RECHECK_MS) {
        stalePaths.add(path);
      }
    }
  }

  function releaseDirectoryPin(path: string) {
    const current = directoryPins.get(path) ?? 0;

    if (current <= 0) {
      return;
    }

    if (current > 1) {
      directoryPins.set(path, current - 1);
      return;
    }

    directoryPins.delete(path);
    invalidateBatchRequests(path);

    if (explicitPaths.has(path)) {
      return;
    }

    pendingPaths.value.delete(path);
    stopProgressPolling(path);
    const existing = sizes.value.get(path);

    if (existing?.status === 'Loading') {
      sizes.value.delete(path);
    }
  }

  async function pinDirectorySizes(paths: string[]): Promise<void> {
    if (paths.length === 0) {
      return;
    }

    await invoke('pin_dir_sizes', { paths });

    for (const path of paths) {
      directoryPins.set(path, (directoryPins.get(path) ?? 0) + 1);
    }
  }

  async function unpinDirectorySizes(paths: string[]): Promise<void> {
    if (paths.length === 0) {
      return;
    }

    await invoke('unpin_dir_sizes', { paths });

    for (const path of paths) {
      releaseDirectoryPin(path);
    }
  }

  function createDirectorySizeWatch() {
    let heldPaths: string[] = [];
    let queue: Promise<void> = Promise.resolve();

    function enqueue(task: () => Promise<void>) {
      queue = queue.then(task).catch((error: unknown) => {
        console.error('Failed to update directory size watch:', error);
      });
    }

    function sync(paths: string[], options?: DirectorySizeWatchOptions) {
      const nextPaths = [...new Set(paths)];
      enqueue(async () => {
        const previousPaths = heldPaths;
        const previousPathSet = new Set(previousPaths);
        const nextPathSet = new Set(nextPaths);
        const removed = previousPaths.filter(path => !nextPathSet.has(path));
        const added = nextPaths.filter(path => !previousPathSet.has(path));
        heldPaths = nextPaths;

        // 重新进入视野的文件夹 ⇒ 上一次的「放弃」作废，允许再快速扫一次。
        for (const path of added) {
          clearGaveUpMarks(path);
        }

        try {
          if (removed.length > 0) {
            await unpinDirectorySizes(removed);
          }

          if (added.length > 0) {
            await pinDirectorySizes(added);
          }
        }
        catch (error) {
          heldPaths = previousPaths;
          throw error;
        }

        if (options?.modifiedTimes) {
          markStaleSizes(nextPaths, options.modifiedTimes);
        }

        if (nextPaths.length > 0) {
          requestSizesBatch(nextPaths, { requirePin: true }).catch((error: unknown) => {
            console.error('Failed to get directory sizes batch:', error);
          });
        }
      });
    }

    function stop() {
      sync([]);
    }

    return {
      sync,
      stop,
    };
  }

  async function refreshSizesAfterCopyMove(
    sources: CopyMoveSourceForSizeRefresh[],
    destinationDirectory: string,
    extraInvalidatePaths?: string[],
  ): Promise<void> {
    const destDir = canonicalizePath(destinationDirectory);
    const toRefresh = new Set<string>();
    toRefresh.add(destDir);

    for (const extra of extraInvalidatePaths ?? []) {
      if (extra) {
        toRefresh.add(canonicalizePath(extra));
      }
    }

    for (const src of sources) {
      if (!src.is_dir) {
        continue;
      }

      const segments = normalizePath(src.path).split('/').filter(Boolean);
      const name = segments[segments.length - 1];

      if (name) {
        toRefresh.add(normalizePath(`${destDir}/${name}`));
      }
    }

    const list = [...toRefresh];
    await invalidate(list);

    // 只有屏幕内的文件夹才立刻重新快速扫（与目录列表同一条路径）。
    // 对目标目录做完整扫描可能会走完整块盘。
    const visiblePaths = list.filter(path => directoryPins.has(path));

    if (visiblePaths.length > 0) {
      requestSizesBatch(visiblePaths, { requirePin: true }).catch((error: unknown) => {
        console.error('Failed to get directory sizes batch:', error);
      });
    }
  }

  async function cancelSize(path: string): Promise<boolean> {
    const statusCenterStore = useStatusCenterStore();

    invalidateBatchRequests(path);
    explicitPaths.delete(path);
    explicitRequestIds.delete(path);

    try {
      const cancelled = await invoke<boolean>('cancel_dir_size', { path });

      if (cancelled) {
        stopProgressPolling(path);
        pendingPaths.value.delete(path);
        sizes.value.delete(path);

        const operationId = `dir-size-${path}`;
        statusCenterStore.completeOperation(operationId, 'cancelled');
      }

      return cancelled;
    }
    catch (error) {
      console.error('Failed to cancel size calculation:', error);
      return false;
    }
  }

  /**
   * 把一组路径里的「旧路径前缀」换成「新路径前缀」。
   *
   * 一个都没换到时**原样返回同一个 Set** —— 免得无谓地触发响应式更新。
   */
  function remapPathSet(paths: Set<string>, oldPath: string, newPath: string): Set<string> {
    const nextPaths = new Set<string>();
    let changed = false;

    for (const path of paths) {
      const nextPath = replacePathPrefix(path, oldPath, newPath) ?? path;

      if (nextPath !== path) {
        changed = true;
      }

      nextPaths.add(nextPath);
    }

    return changed ? nextPaths : paths;
  }

  /**
   * 目录（或文件）改名之后，把记着这个路径的各处缓存搬到新路径。
   *
   * 搬的不只是「算出来的大小」：正在算的路径、轮询定时器也要一起搬 ——
   * 否则算完的结果会落回旧路径，那个键从此再也等不到更新。
   */
  function remapPath(oldPath: string, newPath: string): void {
    rememberRenamedPath(oldPath, newPath);

    for (const path of [
      ...sizes.value.keys(),
      ...pendingPaths.value,
      ...progressIntervals.value.keys(),
      ...completionIntervals.value.keys(),
    ]) {
      const nextPath = replacePathPrefix(path, oldPath, newPath);

      if (nextPath && nextPath !== path) {
        rememberRenamedPath(path, nextPath);
      }
    }

    const changed = rekeyPathMap(sizes.value, oldPath, newPath);

    if (changed) {
      sizes.value = new Map(sizes.value);
    }

    pendingPaths.value = remapPathSet(pendingPaths.value, oldPath, newPath);
    stalePaths = remapPathSet(stalePaths, oldPath, newPath);

    // 「已放弃」集合与视野路径也要跟着改名 ——
    // 否则改名之后路径换了个名字，放弃标记就再也对不上了。
    for (const [viewKey, gaveUp] of quickScanGaveUpPaths) {
      const remapped = remapPathSet(gaveUp, oldPath, newPath);

      if (remapped !== gaveUp) {
        quickScanGaveUpPaths.set(viewKey, remapped);
      }
    }

    for (const [viewKey, visible] of quickScanVisiblePaths) {
      const remapped = remapPathSet(visible, oldPath, newPath);

      if (remapped !== visible) {
        quickScanVisiblePaths.set(viewKey, remapped);
      }
    }

    for (const path of [...progressIntervals.value.keys()]) {
      const nextPath = replacePathPrefix(path, oldPath, newPath);

      if (!nextPath || nextPath === path) {
        continue;
      }

      stopProgressPolling(path);
      startProgressPolling(nextPath);
    }

    for (const path of [...completionIntervals.value.keys()]) {
      const nextPath = replacePathPrefix(path, oldPath, newPath);

      if (!nextPath || nextPath === path) {
        continue;
      }

      stopCompletionWatch(path);
      watchCalculationCompletion(nextPath, `dir-size-${path}`);
    }

    invoke('remap_dir_size_cache', {
      oldPath,
      newPath,
    }).catch((error) => {
      console.error('Failed to remap directory size cache:', error);
    });
  }

  function invalidate(paths: string[]) {
    for (const path of paths) {
      sizes.value.delete(path);
      pendingPaths.value.delete(path);
      stalePaths.delete(path);
      invalidateBatchRequests(path);
      explicitRequestIds.delete(path);
      explicitPaths.delete(path);
      stopProgressPolling(path);
      // 手动作废 ⇒ 允许重新算（放弃标记也要一起清）。
      clearGaveUpMarks(path);
    }

    return Promise.all([
      invoke('invalidate_dir_size_cache', { paths }),
      ...paths.map(path => invoke('cancel_dir_size', { path })),
    ]).then(() => undefined).catch((error: unknown) => {
      console.error('Failed to invalidate cache:', error);
    });
  }

  function invalidateAll() {
    clearLocalCache();

    invoke('clear_dir_size_cache').catch((error) => {
      console.error('Failed to clear cache:', error);
    });
  }

  function clearLocalCache() {
    sizes.value.clear();
    pendingPaths.value.clear();
    stalePaths.clear();
    // 清缓存 = 明确要求重算 ⇒ 放弃标记一起清。
    quickScanGaveUpPaths.clear();
  }

  /**
   * Recover active calculations after frontend reload.
   * Queries backend for any in-progress calculations and resumes tracking them.
   */
  async function recoverActiveCalculations(): Promise<void> {
    try {
      const activeCalcs = await invoke<DirSizeResult[]>('get_active_calculations');

      if (activeCalcs.length === 0) {
        return;
      }

      const statusCenterStore = useStatusCenterStore();

      for (const calc of activeCalcs) {
        pendingPaths.value.add(calc.path);
        sizes.value.set(calc.path, {
          size: calc.size,
          status: 'Loading',
          fileCount: calc.file_count,
          dirCount: calc.dir_count,
          calculatedAt: Date.now(),
        });

        const operationId = `dir-size-${calc.path}`;
        statusCenterStore.addOperation({
          id: operationId,
          type: 'dir-size',
          status: 'in-progress',
          label: 'Calculating directory size',
          path: calc.path,
        });

        startProgressPolling(calc.path);
        watchCalculationCompletion(calc.path, operationId);
      }

      console.log(`Recovered ${activeCalcs.length} active calculation(s)`);
    }
    catch (error) {
      console.error('Failed to recover active calculations:', error);
    }
  }

  /**
   * Stop watching for calculation completion by polling until the calculation
   * is no longer in the active list.
   */
  function stopCompletionWatch(path: string) {
    const interval = completionIntervals.value.get(path);

    if (interval) {
      clearInterval(interval);
      completionIntervals.value.delete(path);
    }
  }

  function watchCalculationCompletion(path: string, operationId: string) {
    const statusCenterStore = useStatusCenterStore();
    stopCompletionWatch(path);

    const checkInterval = setInterval(async () => {
      // 改名会让这个定时器被换掉（旧的清掉、新的挂上）——
      // 旧定时器这一拍醒来时必须立刻收手，否则它会把新路径的状态也清掉。
      if (completionIntervals.value.get(path) !== checkInterval) {
        return;
      }

      try {
        const progress = await invoke<DirSizeResult | null>('get_dir_size_progress', { path });

        if (progress) {
          // Still running, update the size
          sizes.value.set(path, {
            size: progress.size,
            status: 'Loading',
            fileCount: progress.file_count,
            dirCount: progress.dir_count,
            calculatedAt: Date.now(),
          });
        }
        else {
          // Calculation completed or was cancelled
          clearInterval(checkInterval);
          completionIntervals.value.delete(path);
          stopProgressPolling(path);
          pendingPaths.value.delete(path);

          // Try to get the final result from cache
          const result = await invoke<DirSizeResult>('get_dir_size', {
            path,
            timeoutMs: 100, // Quick check, should return from cache
          });

          if (result) {
            setSize(path, result);

            if (result.status === 'Cancelled') {
              statusCenterStore.completeOperation(operationId, 'cancelled');
            }
            else {
              statusCenterStore.completeOperation(operationId, 'completed');
            }
          }
        }
      }
      catch {
        // Error checking, clean up
        clearInterval(checkInterval);
        completionIntervals.value.delete(path);
        stopProgressPolling(path);
        pendingPaths.value.delete(path);
        statusCenterStore.completeOperation(operationId, 'error');
      }
    }, 1000);

    completionIntervals.value.set(path, checkInterval);
  }

  return {
    sizes,
    pendingPaths,
    pendingCount,
    getSize,
    getSizeValue,
    getStatus,
    isLoading,
    isFullScanRunning,
    requestSize,
    requestSizeFull,
    requestSizeForce,
    requestSizesBatch,
    createDirectorySizeWatch,
    refreshSizesAfterCopyMove,
    cancelSize,
    remapPath,
    invalidate,
    invalidateAll,
    clearLocalCache,
    recoverActiveCalculations,
  };
});
