// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Sigma File Manager contributors

import { onUnmounted, watch, type ComputedRef, type Ref } from 'vue';
import type { DirContents, DirEntry } from '@/types/dir-entry';
import { DIR_SIZE_CONSTANTS } from '@/constants';
import { useDirSizesStore } from '@/stores/runtime/dir-sizes';
import { useStatusCenterStore } from '@/stores/runtime/status-center';
import normalizePath from '@/utils/normalize-path';
import { isVirtualDirectoryPath } from '@/utils/virtual-path-constants';
import { isRemotePath } from '@/utils/remote-paths';
import type { FileBrowserVirtualRow } from './use-file-browser-virtual-layout';
import { getVirtualRowEntries } from '../utils/file-browser-virtual-rows';

interface UseFileBrowserDirSizesOptions {
  enabled: boolean;
  currentPath: ComputedRef<string>;
  dirContents: Ref<DirContents | null>;
  displayEntries: ComputedRef<DirEntry[]>;
  visibleRows: ComputedRef<FileBrowserVirtualRow[]>;
}

const VISIBLE_DIR_SIZE_REQUEST_DELAY_MS = 50;

export function getPrioritizedDirSizeEntries(
  visibleEntries: DirEntry[],
  displayEntries: DirEntry[],
  limit: number,
): DirEntry[] {
  const entries: DirEntry[] = [];
  const seenPaths = new Set<string>();

  for (const entry of [...visibleEntries, ...displayEntries]) {
    if (entries.length >= limit) break;
    if (!entry.is_dir || seenPaths.has(entry.path)) continue;
    seenPaths.add(entry.path);
    entries.push(entry);
  }

  return entries;
}

export function useFileBrowserDirSizes(options: UseFileBrowserDirSizesOptions) {
  if (!options.enabled) return;

  const dirSizesStore = useDirSizesStore();
  const statusCenterStore = useStatusCenterStore();
  const directorySizeWatch = dirSizesStore.createDirectorySizeWatch();

  onUnmounted(() => {
    directorySizeWatch.stop();
  });

  function isCopyOrMoveInProgress(): boolean {
    return statusCenterStore.activeOperations.some(
      operation => operation.type === 'copy' || operation.type === 'move',
    );
  }

  function syncVisibleDirSizes() {
    const currentPath = options.currentPath.value;
    const contents = options.dirContents.value;

    if (
      !currentPath
      || !contents
      || normalizePath(contents.path) !== normalizePath(currentPath)
    ) {
      return;
    }

    // AFM fork: 远程连接（FTP/SFTP/S3/WebDAV）与虚拟目录一样没有本地目录尺寸
    // 机制，直接清空可见集，避免对远程路径发起本地扫描。上游仅判虚拟目录。
    if (isVirtualDirectoryPath(currentPath) || isRemotePath(currentPath)) {
      directorySizeWatch.sync([]);
      return;
    }

    if (isCopyOrMoveInProgress()) return;

    const entries = getPrioritizedDirSizeEntries(
      getVirtualRowEntries(options.visibleRows.value),
      options.displayEntries.value,
      DIR_SIZE_CONSTANTS.BATCH_LIMIT,
    );
    directorySizeWatch.sync(
      entries.map(entry => entry.path),
      {
        modifiedTimes: new Map(
          entries.map(entry => [entry.path, entry.modified_time]),
        ),
      },
    );
  }

  watch(
    () => options.currentPath.value,
    () => {
      directorySizeWatch.sync([]);
    },
  );

  watch(
    [
      () => options.visibleRows.value,
      () => options.displayEntries.value,
      () => options.currentPath.value,
    ],
    (_value, _oldValue, onCleanup) => {
      const timer = setTimeout(syncVisibleDirSizes, VISIBLE_DIR_SIZE_REQUEST_DELAY_MS);
      onCleanup(() => clearTimeout(timer));
    },
    { immediate: true },
  );
}
