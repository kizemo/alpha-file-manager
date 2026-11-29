// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import { defineStore } from 'pinia';
import { invoke } from '@tauri-apps/api/core';
import {
  computed, markRaw, ref, shallowRef, watch,
} from 'vue';
import type { DirEntry } from '@/types/dir-entry';
import { useUserSettingsStore } from '@/stores/storage/user-settings';
import { useUserStatsStore } from '@/stores/storage/user-stats';
import { useUserPathsStore } from '@/stores/storage/user-paths';
import { useAppStateStore } from '@/stores/runtime/app-state';
import { sharedDrives } from '@/modules/home/composables/use-drives';
import { SEARCH_CONSTANTS } from '@/constants';

type GlobalSearchDriveScanError = {
  drive_root: string;
  message: string;
};

/**
 * 全局搜索「结果条数上限」的**取值口**夹取。
 *
 * 口径来源：`SEARCH_CONSTANTS.MIN_RESULT_LIMIT / MAX_RESULT_LIMIT`（10 / 500）——
 * 与设置面板（`modules/settings/ui/categories/search/global-search.vue` L284）
 * 和全局搜索页（`modules/global-search/global-search-view.vue` L78）
 * 写回时用的是同一组数字，不新增第二套口径。
 *
 * 为什么写回侧夹过还要在这里再夹一次：写回夹取只在**用户改设置**时触发，
 * 而 `resultLimit` 是**持久化字段** —— 老版本写进去的值、手改过的配置文件、
 * 别的客户端写进去的值，都能绕过写回侧直接进 store。批次 72 实测的就是
 * 这条路：limit=2000 时后端按 2000 取，界面渲染约 2N 条（3988 行）。
 */
function clampGlobalSearchResultLimit(value: unknown): number {
  const numeric = Math.floor(Number(value));

  if (!Number.isFinite(numeric)) {
    return SEARCH_CONSTANTS.DEFAULT_RESULT_LIMIT;
  }

  return Math.max(
    SEARCH_CONSTANTS.MIN_RESULT_LIMIT,
    Math.min(SEARCH_CONSTANTS.MAX_RESULT_LIMIT, numeric),
  );
}

export type GlobalSearchScanReason = 'manual' | 'startup' | 'idle' | 'driveChange' | 'settingsChange';
export type GlobalSearchScanMode = 'full' | 'incremental';
export type GlobalSearchScanPhase = 'idle' | 'scanning' | 'canceling' | 'committing';
export type GlobalSearchScanOutcome = 'completed' | 'canceled' | 'failed';

type GlobalSearchScanFailure = {
  error: string | null;
  started_time: number | null;
  finished_time: number | null;
  duration_ms: number | null;
  mode: GlobalSearchScanMode | null;
  reason: GlobalSearchScanReason | null;
};

type GlobalSearchStatus = {
  is_scan_in_progress: boolean;
  is_committing: boolean;
  is_parallel_scan: boolean;
  scan_phase: GlobalSearchScanPhase;
  scan_reason: GlobalSearchScanReason | null;
  last_scan_time: number | null;
  last_scan_outcome: GlobalSearchScanOutcome | null;
  last_scan_reason: GlobalSearchScanReason | null;
  last_scan_started_time: number | null;
  last_scan_finished_time: number | null;
  last_scan_duration_ms: number | null;
  last_scan_indexed_item_count: number | null;
  last_scan_error: string | null;
  /**
   * 最近一次**失败**扫描的现场 —— 后续成功扫描**不会**清掉它。
   *
   * 后端一直会把这个字段原样带回来，所以前端只要照收就行，
   * **不要**在看到成功结果时主动清零（那正是批次 82 记的老缺陷）。
   */
  last_failed_scan?: GlobalSearchScanFailure | null;
  last_scan_mode?: GlobalSearchScanMode | null;
  incremental_ready?: boolean;
  incremental_watcher_generation?: number;
  last_incremental_failed?: boolean;
  indexed_item_count: number;
  scan_indexed_item_count: number;
  indexed_drive_roots: string[];
  index_size_bytes: number;
  current_drive_root: string | null;
  current_scan_path: string | null;
  drive_scan_errors: GlobalSearchDriveScanError[];
  is_index_valid: boolean;
  scanned_drives_count: number;
  total_drives_count: number;
};

type CancelScanOptions = {
  suppressAutoReindex?: boolean;
};

const DEBOUNCE_DELAY_MS = 200;
const POLL_INTERVAL_ACTIVE_MS = 300;
const POLL_INTERVAL_IDLE_MS = 5000;
const MIN_AUTO_REINDEX_SUPPRESSION_MS = 60 * 1000;

export const useGlobalSearchStore = defineStore('globalSearch', () => {
  const isOpen = ref(false);
  const query = ref('');
  // FORK-MODIFICATION 2026-10-28（批次 C1）：搜索结果不再做深度响应式。
  // 一条结果就是一个不可变的数据对象，深度代理只会白白多出一份
  // 「每个字段一个 Proxy」的常驻内存；搜索结果页要同时挂多个盘符的结果列表，
  // 这份代理开销会被成倍放大。条目本身用 `markRaw` 标记，
  // 之后即使被塞进别的 `ref` 也不会再被代理。
  const results = shallowRef<DirEntry[]>([]);
  const isSearching = ref(false);
  const isScanInProgress = ref(false);
  const isCommitting = ref(false);
  const isParallelScan = ref(false);
  const scanPhase = ref<GlobalSearchScanPhase>('idle');
  const scanReason = ref<GlobalSearchScanReason | null>(null);
  const lastScanTime = ref<number | null>(null);
  const lastScanOutcome = ref<GlobalSearchScanOutcome | null>(null);
  const lastScanReason = ref<GlobalSearchScanReason | null>(null);
  const lastScanStartedTime = ref<number | null>(null);
  const lastScanFinishedTime = ref<number | null>(null);
  const lastScanDurationMs = ref<number | null>(null);
  const lastScanIndexedItemCount = ref<number | null>(null);
  const lastScanError = ref<string | null>(null);
  const lastFailedScan = ref<GlobalSearchScanFailure | null>(null);
  const lastScanMode = ref<GlobalSearchScanMode | null>(null);
  const incrementalReady = ref(false);
  const incrementalWatcherGeneration = ref(0);
  const lastIncrementalFailed = ref(false);
  const indexedItemCount = ref<number>(0);
  const scanIndexedItemCount = ref<number>(0);
  const indexedDriveRoots = ref<string[]>([]);
  const indexSizeBytes = ref<number>(0);
  const currentDriveRoot = ref<string | null>(null);
  const currentScanPath = ref<string | null>(null);
  const driveScanErrors = ref<GlobalSearchDriveScanError[]>([]);
  const isIndexValid = ref(false);
  const scannedDrivesCount = ref(0);
  const totalDrivesCount = ref(0);
  const isInitialized = ref(false);
  const lastError = ref<string | null>(null);

  const statusPollTimerId = ref<ReturnType<typeof setTimeout> | null>(null);
  const debounceTimerId = ref<ReturnType<typeof setTimeout> | null>(null);
  const searchAbortController = ref<AbortController | null>(null);
  const driveChangeDebounceTimerId = ref<ReturnType<typeof setTimeout> | null>(null);
  const lastKnownDriveCount = ref<number>(0);
  let searchRequestSequence = 0;

  const userSettingsStore = useUserSettingsStore();
  const userStatsStore = useUserStatsStore();
  const userPathsStore = useUserPathsStore();

  const scanProgress = computed(() => {
    if (totalDrivesCount.value === 0) return 0;
    return Math.round((scannedDrivesCount.value / totalDrivesCount.value) * 100);
  });

  const needsScan = computed(() => {
    if (isScanInProgress.value) return false;
    if (!isIndexValid.value) return true;
    if (indexedItemCount.value === 0) return true;
    return false;
  });

  function getIsIndexStale() {
    if (!lastScanTime.value) return true;
    if (!isIndexValid.value) return true;
    if (indexedItemCount.value === 0) return true;

    const settings = userSettingsStore.userSettings.globalSearch;
    const staleThresholdMs = (settings.autoScanPeriodMinutes ?? 60) * 60 * 1000;
    const timeSinceLastScan = Date.now() - lastScanTime.value;

    return timeSinceLastScan > staleThresholdMs;
  }

  function getAutoReindexSuppressionDurationMs() {
    const settings = userSettingsStore.userSettings.globalSearch;
    const configuredPeriodMs = (settings.autoScanPeriodMinutes ?? 60) * 60 * 1000;
    return Math.max(MIN_AUTO_REINDEX_SUPPRESSION_MS, configuredPeriodMs);
  }

  async function suppressAutoReindexTemporarily() {
    await userSettingsStore.set('globalSearch.lastManualCancelTime', Date.now());
  }

  async function clearAutoReindexSuppression() {
    if (userSettingsStore.userSettings.globalSearch.lastManualCancelTime !== null) {
      await userSettingsStore.set('globalSearch.lastManualCancelTime', null);
    }
  }

  function getIsAutoReindexSuppressed() {
    const lastManualCancelTime = userSettingsStore.userSettings.globalSearch.lastManualCancelTime;
    if (typeof lastManualCancelTime !== 'number') return false;

    const suppressedUntil = lastManualCancelTime + getAutoReindexSuppressionDurationMs();

    if (Date.now() < suppressedUntil) {
      return true;
    }

    void clearAutoReindexSuppression();
    return false;
  }

  async function getDriveRoots(): Promise<string[]> {
    const selected = userSettingsStore.userSettings.globalSearch.selectedDriveRoots;
    if (selected.length > 0) return selected;

    try {
      const systemDrives = await invoke<Array<{ path: string }>>('get_system_drives');
      return systemDrives.map(drive => drive.path);
    }
    catch (error) {
      lastError.value = String(error);
      return [];
    }
  }

  function updateStatusFromResponse(status: GlobalSearchStatus) {
    isScanInProgress.value = status.is_scan_in_progress;
    isCommitting.value = status.is_committing ?? false;
    isParallelScan.value = status.is_parallel_scan ?? false;
    scanPhase.value = status.scan_phase ?? (status.is_committing ? 'committing' : (status.is_scan_in_progress ? 'scanning' : 'idle'));
    scanReason.value = status.scan_reason ?? null;
    lastScanTime.value = status.last_scan_time ?? null;
    lastScanOutcome.value = status.last_scan_outcome ?? null;
    lastScanReason.value = status.last_scan_reason ?? null;
    lastScanStartedTime.value = status.last_scan_started_time ?? null;
    lastScanFinishedTime.value = status.last_scan_finished_time ?? null;
    lastScanDurationMs.value = status.last_scan_duration_ms ?? null;
    lastScanIndexedItemCount.value = status.last_scan_indexed_item_count ?? null;
    lastScanError.value = status.last_scan_error ?? null;
    // 失败现场照单全收：后端保证了「成功轮次不会清掉它」，
    // 前端也**不许**在这里主动清零。
    lastFailedScan.value = status.last_failed_scan ?? null;
    lastScanMode.value = status.last_scan_mode ?? null;
    incrementalReady.value = status.incremental_ready ?? false;
    incrementalWatcherGeneration.value = status.incremental_watcher_generation ?? 0;
    lastIncrementalFailed.value = status.last_incremental_failed ?? false;
    indexedItemCount.value = status.indexed_item_count ?? 0;
    scanIndexedItemCount.value = status.scan_indexed_item_count ?? 0;
    indexedDriveRoots.value = Array.isArray(status.indexed_drive_roots) ? status.indexed_drive_roots : [];
    indexSizeBytes.value = status.index_size_bytes ?? 0;
    currentDriveRoot.value = status.current_drive_root ?? null;
    currentScanPath.value = status.current_scan_path ?? null;
    driveScanErrors.value = Array.isArray(status.drive_scan_errors) ? status.drive_scan_errors : [];
    isIndexValid.value = status.is_index_valid ?? false;
    scannedDrivesCount.value = status.scanned_drives_count ?? 0;
    totalDrivesCount.value = status.total_drives_count ?? 0;
  }

  async function refreshStatus() {
    try {
      const status = await invoke<GlobalSearchStatus>('global_search_get_status');
      updateStatusFromResponse(status);
      lastError.value = null;
    }
    catch (error) {
      lastError.value = String(error);
    }
  }

  async function initOnLaunch() {
    if (isInitialized.value) return;

    try {
      const status = await invoke<GlobalSearchStatus>('global_search_init');
      updateStatusFromResponse(status);
      isInitialized.value = true;
      lastError.value = null;

      lastKnownDriveCount.value = sharedDrives.value.length;

      wireUserIdleDetectionToReindex();

      const settings = userSettingsStore.userSettings.globalSearch;
      const shouldRescanOnLaunch = !getIsAutoReindexSuppressed()
        && (needsScan.value || (settings.autoReindexWhenIdle && getIsIndexStale()));

      if (shouldRescanOnLaunch) {
        await startScan('startup');
      }
    }
    catch (error) {
      lastError.value = String(error);
      isInitialized.value = true;
      wireUserIdleDetectionToReindex();
    }
  }

  async function pollStatus() {
    await refreshStatus();

    if (statusPollTimerId.value !== null) {
      clearTimeout(statusPollTimerId.value);
    }

    const isActive = isScanInProgress.value || isCommitting.value;
    const interval = isActive ? POLL_INTERVAL_ACTIVE_MS : POLL_INTERVAL_IDLE_MS;
    statusPollTimerId.value = setTimeout(() => pollStatus(), interval);
  }

  function startStatusPolling() {
    if (statusPollTimerId.value !== null) return;
    pollStatus();
  }

  function stopStatusPolling() {
    if (statusPollTimerId.value === null) return;
    clearTimeout(statusPollTimerId.value);
    statusPollTimerId.value = null;
  }

  function createScanSettings(driveRoots: string[], scanReasonValue: GlobalSearchScanReason) {
    const settings = userSettingsStore.userSettings.globalSearch;
    return {
      scan_depth: Math.max(1, Math.floor(settings.scanDepth)),
      ignored_paths: settings.ignoredPaths,
      drive_roots: driveRoots,
      parallel_scan: settings.parallelScan ?? false,
      scan_reason: scanReasonValue,
    };
  }

  async function startScan(scanReasonValue: GlobalSearchScanReason = 'manual') {
    if (isScanInProgress.value) return;

    try {
      if (scanReasonValue === 'manual' || scanReasonValue === 'driveChange' || scanReasonValue === 'settingsChange') {
        await clearAutoReindexSuppression();
      }

      const driveRoots = await getDriveRoots();

      if (driveRoots.length === 0) {
        lastError.value = 'No drives available for scanning';
        return;
      }

      startStatusPolling();

      await invoke('global_search_start_scan', {
        settings: createScanSettings(driveRoots, scanReasonValue),
      });

      await refreshStatus();
      lastError.value = null;
    }
    catch (error) {
      lastError.value = String(error);
      isScanInProgress.value = false;
    }
  }

  async function cancelScan(options: CancelScanOptions = {}) {
    if (!isScanInProgress.value) return;

    try {
      await invoke('global_search_cancel_scan');
      await refreshStatus();

      const wasCancelAccepted = scanPhase.value === 'canceling' || lastScanOutcome.value === 'canceled';

      if (wasCancelAccepted && isScanInProgress.value) {
        scanPhase.value = 'canceling';
      }

      if (wasCancelAccepted && (options.suppressAutoReindex ?? true)) {
        await suppressAutoReindexTemporarily();
      }

      const maxWaitMs = 5000;
      const pollIntervalMs = 100;
      let waited = 0;

      while (waited < maxWaitMs) {
        await refreshStatus();

        if (!isScanInProgress.value) {
          break;
        }

        await new Promise(resolve => setTimeout(resolve, pollIntervalMs));
        waited += pollIntervalMs;
      }
    }
    catch (error) {
      lastError.value = String(error);
    }
  }

  function cancelPendingSearch() {
    if (debounceTimerId.value) {
      clearTimeout(debounceTimerId.value);
      debounceTimerId.value = null;
    }

    if (searchAbortController.value) {
      searchAbortController.value.abort();
      searchAbortController.value = null;
    }

    searchRequestSequence += 1;
  }

  async function executeSearch(searchQuery: string) {
    const trimmedSearchQuery = searchQuery.trim();
    const requestSequence = searchRequestSequence + 1;
    searchRequestSequence = requestSequence;

    if (!trimmedSearchQuery) {
      results.value = [];
      isSearching.value = false;
      return;
    }

    const abortController = new AbortController();
    searchAbortController.value = abortController;
    isSearching.value = true;

    try {
      const settings = userSettingsStore.userSettings.globalSearch;
      const limit = clampGlobalSearchResultLimit(
        settings.resultLimit ?? SEARCH_CONSTANTS.DEFAULT_RESULT_LIMIT,
      );
      const queryOptions = {
        limit,
        include_files: true,
        include_directories: true,
        exact_match: settings.exactMatch ?? false,
        typo_tolerance: settings.typoTolerance ?? true,
        min_score_threshold: null,
      };

      const priorityPaths = getAllPriorityPaths();

      const searchPromises: Promise<Array<DirEntry & { score?: number }>>[] = [];

      if (indexedItemCount.value > 0) {
        searchPromises.push(
          invoke<Array<DirEntry & { score?: number }>>('global_search_query', {
            query: trimmedSearchQuery,
            options: queryOptions,
          }),
        );
      }
      else {
        searchPromises.push(Promise.resolve([]));
      }

      if (priorityPaths.length > 0) {
        searchPromises.push(
          invoke<Array<DirEntry & { score?: number }>>('global_search_query_paths', {
            paths: priorityPaths,
            query: trimmedSearchQuery,
            options: queryOptions,
          }),
        );
      }
      else {
        searchPromises.push(Promise.resolve([]));
      }

      const [indexedResults, priorityResults] = await Promise.all(searchPromises);

      if (abortController.signal.aborted || requestSequence !== searchRequestSequence) {
        return;
      }

      const mergedResults = mergeAndDeduplicateResults(indexedResults, priorityResults);

      // FORK-MODIFICATION 2026-11-27（批次 75 · 口径 B）：
      // 「结果条数上限 = N」必须真的只给 N 条。
      //
      // 改这一行之前：索引路与优先路径路各自按 limit = N 取 N 条，
      // 合并去重后**没有再按 N 截断** ⇒ 界面实际渲染约 2N 条
      // （批次 72 实测：limit 50 → 100 行、500 → 994 行、2000 → 3988 行），
      // 而界面自己报「找到 100 / 994 / 3988 项」—— 设置承诺 N 条，
      // 实际给的是约 2N 条，这是**明确的口径不符**，不是性能问题。
      //
      // 修法：合并 + 按 score 降序排完之后，再按 limit 截断到 N 条。
      // 排序语义一个字不改（仍是 score 降序；优先路径命中与索引命中在
      // 同一次排序里比大小），只是不再多给。
      const clampedResults = mergedResults.length > limit
        ? mergedResults.slice(0, limit)
        : mergedResults;

      results.value = clampedResults.map(item => markRaw({
        name: item.name,
        ext: item.ext ?? null,
        path: item.path,
        size: item.size ?? 0,
        item_count: item.item_count ?? null,
        modified_time: item.modified_time ?? 0,
        accessed_time: item.accessed_time ?? 0,
        created_time: item.created_time ?? 0,
        mime: item.mime ?? null,
        is_file: Boolean(item.is_file),
        is_dir: Boolean(item.is_dir),
        is_symlink: Boolean(item.is_symlink),
        is_hidden: Boolean(item.is_hidden),
      }));

      lastError.value = null;
    }
    catch (error) {
      if (!abortController.signal.aborted && requestSequence === searchRequestSequence) {
        lastError.value = String(error);
        results.value = [];
      }
    }
    finally {
      if (requestSequence === searchRequestSequence) {
        isSearching.value = false;

        if (searchAbortController.value === abortController) {
          searchAbortController.value = null;
        }
      }
    }
  }

  function mergeAndDeduplicateResults(
    indexedResults: Array<DirEntry & { score?: number }>,
    priorityResults: Array<DirEntry & { score?: number }>,
  ): Array<DirEntry & { score?: number }> {
    const seenPaths = new Map<string, DirEntry & { score?: number }>();

    for (const item of priorityResults) {
      const normalizedPath = item.path.toLowerCase();
      seenPaths.set(normalizedPath, item);
    }

    for (const item of indexedResults) {
      const normalizedPath = item.path.toLowerCase();

      if (!seenPaths.has(normalizedPath)) {
        seenPaths.set(normalizedPath, item);
      }
    }

    const merged = Array.from(seenPaths.values());

    merged.sort((itemA, itemB) => {
      const scoreA = itemA.score ?? 0;
      const scoreB = itemB.score ?? 0;
      return scoreB - scoreA;
    });

    return merged;
  }

  function search() {
    cancelPendingSearch();

    if (!query.value.trim()) {
      results.value = [];
      isSearching.value = false;
      return;
    }

    debounceTimerId.value = setTimeout(() => {
      executeSearch(query.value);
    }, DEBOUNCE_DELAY_MS);
  }

  async function open() {
    isOpen.value = true;
    await refreshStatus();
    startStatusPolling();
  }

  function close() {
    isOpen.value = false;
    cancelPendingSearch();

    const isActive = isScanInProgress.value || isCommitting.value;

    if (!isActive) {
      stopStatusPolling();
    }
  }

  function toggle() {
    if (isOpen.value) {
      close();
    }
    else {
      open();
    }
  }

  function setQuery(value: string) {
    query.value = value;
  }

  function clearQuery() {
    cancelPendingSearch();
    query.value = '';
    results.value = [];
  }

  function checkIdleReindex() {
    const settings = userSettingsStore.userSettings.globalSearch;

    if (!settings.autoReindexWhenIdle) return;
    if (isScanInProgress.value) return;
    if (getIsAutoReindexSuppressed()) return;
    if (!isInitialized.value) return;
    if (!getIsIndexStale()) return;

    const appStateStore = useAppStateStore();
    if (!appStateStore.getIsUserIdle()) return;

    startScan('idle');
  }

  function wireUserIdleDetectionToReindex() {
    useAppStateStore().startUserIdleDetection(() => {
      checkIdleReindex();
    });
  }

  function getAllPriorityPaths(): string[] {
    const paths = new Set<string>();

    const userDirs = [
      userPathsStore.userPaths.downloadDir,
      userPathsStore.userPaths.documentDir,
      userPathsStore.userPaths.desktopDir,
      userPathsStore.userPaths.pictureDir,
      userPathsStore.userPaths.videoDir,
      userPathsStore.userPaths.audioDir,
    ].filter(Boolean);

    for (const dirPath of userDirs) {
      paths.add(dirPath);
    }

    for (const favorite of userStatsStore.favorites) {
      if (favorite.path) paths.add(favorite.path);
    }

    for (const historyItem of userStatsStore.history) {
      if (historyItem.path) paths.add(historyItem.path);
    }

    for (const frequentItem of userStatsStore.frequentItems) {
      if (frequentItem.path) paths.add(frequentItem.path);
    }

    for (const taggedItem of userStatsStore.taggedItems) {
      if (taggedItem.path) paths.add(taggedItem.path);
    }

    return Array.from(paths);
  }

  async function handleDriveListChange() {
    if (!isInitialized.value) return;

    const currentCount = sharedDrives.value.length;

    if (lastKnownDriveCount.value === 0) {
      lastKnownDriveCount.value = currentCount;
      return;
    }

    if (currentCount !== lastKnownDriveCount.value) {
      lastKnownDriveCount.value = currentCount;

      if (driveChangeDebounceTimerId.value !== null) {
        clearTimeout(driveChangeDebounceTimerId.value);
      }

      if (isScanInProgress.value) {
        await cancelScan({ suppressAutoReindex: false });
      }

      driveChangeDebounceTimerId.value = setTimeout(() => {
        driveChangeDebounceTimerId.value = null;
        startScanWithCurrentDrives('driveChange');
      }, 2000);
    }
  }

  async function startScanWithCurrentDrives(scanReasonValue: GlobalSearchScanReason) {
    if (!isInitialized.value) return;
    if (isScanInProgress.value) return;

    const settings = userSettingsStore.userSettings.globalSearch;
    const selectedRoots = settings.selectedDriveRoots;
    let driveRoots: string[];

    if (selectedRoots.length > 0) {
      driveRoots = selectedRoots.filter(root =>
        sharedDrives.value.some(drive => drive.path === root),
      );
    }
    else {
      driveRoots = sharedDrives.value.map(drive => drive.path);
    }

    if (driveRoots.length === 0) {
      return;
    }

    try {
      await clearAutoReindexSuppression();
      startStatusPolling();

      await invoke('global_search_start_scan', {
        settings: createScanSettings(driveRoots, scanReasonValue),
      });

      await refreshStatus();
      lastError.value = null;
    }
    catch (error) {
      lastError.value = String(error);
      isScanInProgress.value = false;
    }
  }

  watch(query, () => {
    search();
  });

  watch(sharedDrives, () => {
    handleDriveListChange();
  }, { deep: true });

  watch(
    () => userSettingsStore.userSettings.globalSearch.ignoredPaths,
    async (newPaths, oldPaths) => {
      if (!isInitialized.value) return;

      const pathsChanged = JSON.stringify(newPaths) !== JSON.stringify(oldPaths);

      if (pathsChanged) {
        if (isScanInProgress.value) {
          await cancelScan({ suppressAutoReindex: false });
        }

        startScan('settingsChange');
      }
    },
    { deep: true },
  );

  return {
    isOpen,
    query,
    results,
    isSearching,
    isScanInProgress,
    isCommitting,
    isParallelScan,
    scanPhase,
    scanReason,
    lastScanTime,
    lastScanOutcome,
    lastScanReason,
    lastScanStartedTime,
    lastScanFinishedTime,
    lastScanDurationMs,
    lastScanIndexedItemCount,
    lastScanError,
    lastFailedScan,
    lastScanMode,
    incrementalReady,
    incrementalWatcherGeneration,
    lastIncrementalFailed,
    indexedItemCount,
    scanIndexedItemCount,
    indexedDriveRoots,
    indexSizeBytes,
    currentDriveRoot,
    currentScanPath,
    driveScanErrors,
    isIndexValid,
    scannedDrivesCount,
    totalDrivesCount,
    scanProgress,
    needsScan,
    getIsIndexStale,
    isInitialized,
    lastError,
    open,
    close,
    toggle,
    setQuery,
    clearQuery,
    refreshStatus,
    initOnLaunch,
    startStatusPolling,
    stopStatusPolling,
    startScan,
    cancelScan,
    search,
  };
});
