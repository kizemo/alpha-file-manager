// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import {
  ref, markRaw, nextTick, watch, type Ref,
} from 'vue';
import { useI18n } from 'vue-i18n';
import { invoke } from '@tauri-apps/api/core';
import type { DirEntry } from '@/types/dir-entry';
import type { ContextMenuAction } from '@/modules/navigator/components/file-browser/types';
import { useWorkspacesStore } from '@/stores/storage/workspaces';
import { useUserStatsStore } from '@/stores/storage/user-stats';
import { useUserSettingsStore } from '@/stores/storage/user-settings';
import {
  useClipboardStore,
  type FileOperationResult,
} from '@/stores/runtime/clipboard';
import { useDirSizesStore } from '@/stores/runtime/dir-sizes';
import { useLinkMetadataStore } from '@/stores/runtime/link-metadata';
import { useDeleteJobsStore } from '@/stores/runtime/delete-jobs';
import { useFolderTreeStore, parentDirectoryPath } from '@/stores/runtime/folder-tree';
import { toast, ToastProgress, ToastStatic } from '@/components/ui/toaster';
// FORK-MODIFICATION 2026-11-29（移植上游 19f83a92）：改名之后各处记着旧路径的账统一在这里搬。
import { recordRenamedPath, recordStrandedRename } from '@/composables/record-renamed-path';
import { useLanShare } from '@/composables/use-lan-share';
import { useCopyMoveWithConflicts } from '@/composables/use-copy-move-with-conflicts';
// FORK-MODIFICATION 2026-11-06：「粘贴快捷方式」的执行封装。
import { usePasteShortcut } from '@/composables/use-paste-shortcut';
import normalizePath, { getParentDirectory, joinPath, toNativePathSeparators } from '@/utils/normalize-path';
import { isVirtualLocationPath } from '@/utils/virtual-locations';
import {
  arePathsEquivalent,
  getSharedSourceDirectory,
  isDestinationInsideAnySourceDirectory,
  remapDirEntry,
} from '@/utils/file-operation-paths';
// FORK-MODIFICATION 2026-11-29（移植上游 19f83a92）：只改大小写不算撞名，要先问过它。
import { getRenameConflictError } from '@/utils/rename-conflict';
import { useFileBrowserClickSelection } from '@/modules/navigator/components/file-browser/composables/use-file-browser-click-selection';
import { getFileBrowserEntryKey } from '@/modules/navigator/components/file-browser/utils/file-browser-entry-key';
import { blurFocusedDirEntry } from '@/modules/navigator/utils/blur-focused-dir-entry';
import { createIndexedFileName, safeFileNameFromUrl } from '@/utils/remote-file';
import { basenameFromPath } from '@/utils/source-display-name';
import { usePermanentDeleteConfirm } from '@/composables/use-permanent-delete-confirm';
// FORK-MODIFICATION 2026-10-20：移植上游 0ae258d6 —— 回收站不可用时先确认再永久删除。
import { planDeleteJobs } from '@/utils/recycle-bin-delete';
// FORK-MODIFICATION 2026-10-20：远程删除。
import { useRemoteDeleteConfirm } from '@/modules/remote/utils/remote-delete-confirm';
import { deleteRemoteEntries } from '@/modules/remote/utils/remote-delete';
// FORK-MODIFICATION 2026-10-20：远程写操作（新建目录 / 重命名）。
import { createRemoteDirectory, hasRemoteTarget, renameRemoteEntry } from '@/modules/remote/utils/remote-write';
import { isRemotePath } from '@/utils/remote-paths';
// FORK-MODIFICATION 2026-11-11（T9 批次 9，判据 ②）：应用内剪贴板装着**远程条目**时，
// 粘贴一律以它为准 —— 系统剪贴板里的旧本地文件不得抢走粘贴结果。
// 这个判定函数早就写好了（`clipboard-routing.ts`），但此前全仓零生产引用（未接线）。
import { clipboardHoldsRemoteItems } from '@/utils/clipboard-routing';
import { usePlatformStore } from '@/stores/runtime/platform';
import { isContextMenuActionVisible } from '@/modules/navigator/components/file-browser/utils/context-menu-action-visibility';
import { formatBytes } from '@/modules/navigator/components/file-browser/utils';
// FORK-MODIFICATION 2026-11-01：大批量删除的规模摘要（阈值与判定都在 util 里，
// 这样「扫描阶段什么时候算完了」能被单测直接覆盖）。
import {
  shouldWarnLargeBatchDelete,
  type DeleteScanSummary,
} from '@/utils/delete-scan-summary';
import { applyBackgroundContextMenu } from '@/modules/navigator/components/file-browser/utils/file-browser-background-context-menu';
import { resolveNavigableItemTarget } from '@/utils/resolve-navigable-item-target';
import type { CreateLinksResult, LinkCreationKind } from '@/utils/link-operations';
import { getFileBrowserVisualEntryOrder } from '../file-browser-entry-groups';
import {
  applyRangeSelection,
  getEntriesInInclusiveRange,
} from '../utils/file-browser-range-selection';
import { disconnectDriveForEntry } from '@/utils/disconnect-drive';
import { refreshDrives } from '@/modules/home/composables/use-drives';
// FORK-MODIFICATION 2026-10-24：解除文件锁定 / 彻底删除。
// 与 `use-dir-entry-actions.ts` 共用同一份流程，避免破坏性动作的确认框漏一处。
import { useFileLockWorkflow } from '@/composables/use-file-lock-workflow';
import { shouldOpenFavoriteCategoryDialog } from '@/modules/navigator/components/file-browser/utils/file-browser-favorites';
// FORK-MODIFICATION 2026-10-27：就地重命名（F2 / 右键「重命名」不弹框）。
// 校验规则与选区规则直接复用 `utils/file-browser-inline-rename.ts`，
// 那份与 `file-browser-rename-dialog.vue` 同源，两边不许各写一套。
import {
  getInlineRenameChainStateAfterCancel,
  getInlineRenameChainStateAfterCommit,
  isValidInlineRenameName,
  shouldEnterInlineRenameOnNavigationTarget,
  type InlineRenameCommitOutcome,
  type InlineRenameCommitTrigger,
} from '@/modules/navigator/components/file-browser/utils/file-browser-inline-rename';
// FORK-MODIFICATION 2026-10-26：粘到远程面板走远程通道。
//
// 旧行为是把 `sfm://remote/...` 丢给本地复制引擎，引擎拿 `Path::exists()`
// 问本地文件系统 —— 永远问不到，于是报一句
// 「Destination path does not exist」，用户完全看不懂。
// 现在这一趟由远程通道自己处理，**绝不再落回本地复制**。
import {
  handleRemotePaste,
  remoteTransferItemsFromPaths,
  toRemoteTransferItems,
} from '@/modules/remote/utils/remote-transfer-service';

export const FILE_BROWSER_REVEAL_STALE_FOCUS_GUARD_MS = 500;

/**
 * FORK-MODIFICATION 2026-10-27：单项改名的两种形态。
 *
 * - `dialog`：现有的模态框（tree 布局 / 批量重命名 / 首页等场景）。
 * - `inline`：就地编辑（列表视图 / 缩略图视图）。
 *
 * 布局分流必须显式做：tree 没有就地编辑实现，让它共用同一份选中态
 * 只会变成「按了 F2 什么也没发生」。
 */
export type FileBrowserRenameMode = 'dialog' | 'inline';

// FORK-MODIFICATION 2026-11-01：「大批量」阈值（10,000）已迁到
// `@/utils/delete-scan-summary`，与规模摘要的判定逻辑放在一起。

export function useFileBrowserSelection(
  entriesRef: Ref<DirEntry[]>,
  currentPathRef: Ref<string>,
  onSelect: (entries: DirEntry[]) => void,
  onOpen: (entry: DirEntry) => void,
  onOpenProperties: (entries: DirEntry[]) => void,
  // FORK-MODIFICATION: 用户反馈（2026-10-15）——「添加到收藏」多一步选分类。
  // 由 use-file-browser.ts 回填成 dialogs.openFavoriteCategoryDialog。
  onRequestFavoriteCategoryDialog: (entries: DirEntry[]) => void,
  // FORK-MODIFICATION 2026-10-27：就地改名要等刷新落地才能继续导航，允许它返回 Promise。
  onRefresh: () => void | Promise<void>,
  layout?: () => 'list' | 'grid' | 'tree' | undefined,
  // FORK-MODIFICATION 2026-11-09（用户反馈：删除成功后目录不实时更新）：
  // 删除成功后的乐观更新回调，先把已删路径从本地列表剔除，再靠 onRefresh 校准。
  // 放在最后一位是为了不破坏既有按位置传参的调用点。
  onEntriesRemoved?: (paths: string[]) => void,
) {
  const { t } = useI18n();
  const platformStore = usePlatformStore();
  const workspacesStore = useWorkspacesStore();
  const userStatsStore = useUserStatsStore();
  const userSettingsStore = useUserSettingsStore();
  const clipboardStore = useClipboardStore();
  const { pasteShortcut } = usePasteShortcut();
  const dirSizesStore = useDirSizesStore();
  const linkMetadataStore = useLinkMetadataStore();
  const deleteJobsStore = useDeleteJobsStore();
  const folderTreeStore = useFolderTreeStore();
  const { startShare } = useLanShare();
  const permanentDeleteConfirm = usePermanentDeleteConfirm();
  // FORK-MODIFICATION 2026-10-20：远程删除的确认框。**每个 FileBrowser 实例一份**，
  // 与本地的 `permanentDeleteConfirm` 同款 —— 左右双屏时两格不能共用一份待确认条目。
  const remoteDeleteConfirm = useRemoteDeleteConfirm();
  // FORK-MODIFICATION 2026-10-24：解除文件锁定 / 彻底删除。**每个 FileBrowser 实例一份**，
  // 与 `permanentDeleteConfirm` 同款 —— 左右双屏时两格不能共用一份待确认路径。
  const fileLockWorkflow = useFileLockWorkflow();
  const {
    performCopyMoveWithConflicts,
    conflictDialogState,
    handleConflictResolution,
    handleConflictCancel,
    topLevelNameConflictDialogState,
    handleTopLevelNameConflictRename,
    handleTopLevelNameConflictMerge,
    handleTopLevelNameConflictCancel,
  } = useCopyMoveWithConflicts();
  const selectedEntries = ref<DirEntry[]>([]);
  const lastSelectedEntry = ref<DirEntry | null>(null);
  // 「键盘焦点所在的那一条」—— 与「上一次被点中的那一条」不是一回事：
  // 连选（Shift+方向键）时，锚点是 lastSelectedEntry，光标走的是 focusedEntry。
  const focusedEntry = ref<DirEntry | null>(null);

  const contextMenu = ref({
    targetEntry: null as DirEntry | null,
    selectedEntries: [] as DirEntry[],
  });

  const renameState = ref({
    isActive: false,
    entry: null as DirEntry | null,
    // FORK-MODIFICATION 2026-10-27：就地编辑（见 `FileBrowserRenameMode`）。
    mode: 'dialog' as FileBrowserRenameMode,
    // FORK-MODIFICATION 2026-10-27：连续改名模式。
    // 提交成功后打开，此时用 ↑/↓ 切到相邻条目，落点条目会自动进入编辑态。
    isChainActive: false,
  });

  type PendingFocusRequest
    = {
      type: 'path';
      targetPath: string;
      path: string;
      /**
       * FORK-MODIFICATION 2026-10-27：刷新后要不要把 DOM 焦点也带走。
       * 就地改名走这条路时**不要**抢焦点 —— 焦点可能已经在下一个条目的输入框里了。
       */
      shouldFocus?: boolean;
    }
    | {
      type: 'diff';
      targetPath: string;
      previousPaths: Set<string>;
    };

  const pendingFocusRequest = ref<PendingFocusRequest | null>(null);
  const focusRevealStaleRestoreGuardUntil = ref(0);

  function clearPendingFocusRequest() {
    pendingFocusRequest.value = null;
  }

  function armFocusRevealStaleRestoreGuard(
    durationMs: number = FILE_BROWSER_REVEAL_STALE_FOCUS_GUARD_MS,
  ) {
    const until = performance.now() + durationMs;
    focusRevealStaleRestoreGuardUntil.value = Math.max(
      focusRevealStaleRestoreGuardUntil.value,
      until,
    );
  }

  function requestFocusEntryAfterRefresh(
    parentDirectoryPath: string,
    entryPath: string,
    options?: { shouldFocus?: boolean },
  ) {
    pendingFocusRequest.value = {
      type: 'path',
      targetPath: normalizePath(parentDirectoryPath),
      path: normalizePath(entryPath),
      shouldFocus: options?.shouldFocus,
    };
  }

  function buildJoinedPath(parentPath: string, fileName: string): string {
    return joinPath(parentPath, fileName);
  }

  async function resolveAvailableDownloadPath(
    targetPath: string,
    fileName: string,
    reservedPaths: Set<string>,
  ): Promise<string> {
    let index = 0;

    while (true) {
      const candidateFileName = createIndexedFileName(fileName, index);
      const candidatePath = normalizePath(buildJoinedPath(targetPath, candidateFileName));

      if (reservedPaths.has(candidatePath)) {
        index += 1;
        continue;
      }

      const exists = await invoke<boolean>('path_exists', { path: candidatePath });

      if (!exists) {
        reservedPaths.add(candidatePath);
        return candidatePath;
      }

      index += 1;
    }
  }

  /**
   * 两个条目是不是「同一个条目」。
   *
   * - 远程网盘条目按 `entry_id` 比 —— 同一目录里允许存在同名条目，
   *   按路径比会把两个不同的条目算成一个；
   * - 本地条目按路径比，且**按卷的大小写敏感性比** ——
   *   只改大小写之后，列表里是 `Old.txt`、选区里可能还留着 `old.txt`，
   *   按字面比会认为「没选中」。
   */
  function areEntriesEquivalent(left: DirEntry, right: DirEntry): boolean {
    const leftKey = getFileBrowserEntryKey(left);
    const rightKey = getFileBrowserEntryKey(right);

    if (leftKey.startsWith('id:') || rightKey.startsWith('id:')) {
      return leftKey === rightKey;
    }

    return arePathsEquivalent(left.path, right.path);
  }

  /**
   * 改名之后，把选区里记着的旧路径换成新路径。
   *
   * 改名是**别处**发起的（目录树、右键菜单、别的面板）时，
   * 选区里那条旧路径就再也匹配不上列表里的新条目了 —— 表现为「改完名，条目忽然没选中」。
   */
  watch(() => workspacesStore.lastRenamedPath, (renamed) => {
    if (!renamed) {
      return;
    }

    const nextEntries = selectedEntries.value.map(entry => remapDirEntry(entry, renamed.oldPath, renamed.newPath));
    const selectionChanged = nextEntries.some((entry, index) => entry !== selectedEntries.value[index]);

    if (!selectionChanged) {
      return;
    }

    selectedEntries.value = nextEntries;
    lastSelectedEntry.value = lastSelectedEntry.value
      ? remapDirEntry(lastSelectedEntry.value, renamed.oldPath, renamed.newPath)
      : null;
    focusedEntry.value = focusedEntry.value
      ? remapDirEntry(focusedEntry.value, renamed.oldPath, renamed.newPath)
      : null;
    onSelect(selectedEntries.value);
  }, { flush: 'sync' });

  function clearSelection() {
    selectedEntries.value = [];
    lastSelectedEntry.value = null;
    focusedEntry.value = null;
    onSelect([]);
    blurFocusedDirEntry();
  }

  function isEntrySelected(entry: DirEntry): boolean {
    return selectedEntries.value.some(
      selectedEntry => areEntriesEquivalent(selectedEntry, entry),
    );
  }

  function getOrderedEntries(): DirEntry[] {
    return getFileBrowserVisualEntryOrder(entriesRef.value, layout?.());
  }

  function selectRange(fromEntry: DirEntry, toEntry: DirEntry, additive = false) {
    const rangeEntries = getEntriesInInclusiveRange(getOrderedEntries(), fromEntry, toEntry);

    if (rangeEntries.length === 0) {
      return;
    }

    selectedEntries.value = applyRangeSelection(selectedEntries.value, rangeEntries, additive);

    // 连选的锚点：第一次连选时锚点就是起点。
    if (lastSelectedEntry.value == null) {
      lastSelectedEntry.value = fromEntry;
    }

    focusedEntry.value = toEntry;
    onSelect(selectedEntries.value);
  }

  function addToSelection(entry: DirEntry) {
    if (!isEntrySelected(entry)) {
      selectedEntries.value = [...selectedEntries.value, entry];
      lastSelectedEntry.value = entry;
      focusedEntry.value = entry;
      onSelect(selectedEntries.value);
    }
  }

  function removeFromSelection(entry: DirEntry) {
    selectedEntries.value = selectedEntries.value.filter(
      selectedEntry => !areEntriesEquivalent(selectedEntry, entry),
    );

    if (lastSelectedEntry.value && areEntriesEquivalent(lastSelectedEntry.value, entry)) {
      const lastEntry = selectedEntries.value.length > 0
        ? selectedEntries.value[selectedEntries.value.length - 1]
        : null;
      lastSelectedEntry.value = lastEntry;
    }

    if (focusedEntry.value && areEntriesEquivalent(focusedEntry.value, entry)) {
      focusedEntry.value = lastSelectedEntry.value;
    }

    onSelect(selectedEntries.value);
  }

  function replaceSelection(entry: DirEntry) {
    selectedEntries.value = [entry];
    lastSelectedEntry.value = entry;
    focusedEntry.value = entry;
    onSelect(selectedEntries.value);
  }

  function setSelection(entries: DirEntry[]) {
    selectedEntries.value = [...entries];
    const lastEntry = selectedEntries.value.length > 0
      ? selectedEntries.value[selectedEntries.value.length - 1]
      : null;
    lastSelectedEntry.value = lastEntry;
    focusedEntry.value = lastEntry;
    onSelect(selectedEntries.value);

    if (entries.length === 0) {
      blurFocusedDirEntry();
    }
  }

  function selectEntryByPath(path: string): boolean {
    const targetEntry = entriesRef.value.find(
      entry => arePathsEquivalent(entry.path, path),
    );

    if (!targetEntry) {
      return false;
    }

    replaceSelection(targetEntry);
    return true;
  }

  /**
   * 按「条目唯一键」选中一个条目。
   *
   * 远程网盘的 `path` 只由「父路径 + 文件名」拼成，同一目录里**允许同名条目** ⇒
   * 两个不同条目的 `path` 逐字相同。只按 path 找条目，永远命中第一个同名条目。
   */
  function selectEntryByKey(key: string): boolean {
    const targetEntry = entriesRef.value.find(
      entry => getFileBrowserEntryKey(entry) === key,
    );

    if (!targetEntry) {
      return false;
    }

    replaceSelection(targetEntry);
    return true;
  }

  const {
    mouseDownState,
    handleEntryMouseDown,
    handleEntryMouseUp,
    resetMouseState,
  } = useFileBrowserClickSelection({
    selectedEntries,
    lastSelectedEntry,
    isEntrySelected,
    selectRange,
    addToSelection,
    removeFromSelection,
    replaceSelection,
    clearSelection,
    onOpen,
    onOpenProperties,
    onMiddleClickOpenInNewTab: (entry) => {
      void openEntriesInNewTabs([entry]);
    },
    isWindows: platformStore.isWindows,
  });

  // 批量改名对话框的状态由 useFileBrowserDialogs 持有，而那个 composable
  // 在 selection 之后才创建（它反过来要用 selection 的 renameState）。
  // 用一个可后填的引用接上，好过为了开一个对话框去动 selection 的位置参数列表。
  let openBatchRenameDialogForSelection: (entries: DirEntry[]) => void = () => {};

  function handleEntryFocus(entry: DirEntry, event: FocusEvent) {
    if (pendingFocusRequest.value != null) {
      return;
    }

    if (
      performance.now() < focusRevealStaleRestoreGuardUntil.value
      && !isEntrySelected(entry)
    ) {
      return;
    }

    const target = event.currentTarget;

    if (!(target instanceof HTMLElement) || !target.matches(':focus-visible')) {
      return;
    }

    if (isEntrySelected(entry)) {
      // 已经选中的条目：只挪动键盘焦点，不清掉已有的选择 ——
      // 否则点一下已选中的条目就会把整组选择清掉。
      focusedEntry.value = entry;
      return;
    }

    replaceSelection(entry);
  }

  function handleEntryContextMenu(entry: DirEntry) {
    const isEntryAlreadySelected = isEntrySelected(entry);

    if (!isEntryAlreadySelected) {
      replaceSelection(entry);
    }

    contextMenu.value = {
      targetEntry: entry,
      selectedEntries: [...selectedEntries.value],
    };
  }

  function handleBackgroundContextMenu() {
    contextMenu.value = applyBackgroundContextMenu({
      clearFileSelection: clearSelection,
      currentPath: currentPathRef.value,
    });
  }

  function closeContextMenu() {
    contextMenu.value.targetEntry = null;
    contextMenu.value.selectedEntries = [];
  }

  async function openEntriesInNewTabs(entries: DirEntry[]) {
    for (const entry of entries) {
      const navigableItemTarget = await resolveNavigableItemTarget(entry.path, entry.is_file);

      if (!navigableItemTarget.opensAsFile) {
        await workspacesStore.openNewTabGroup(navigableItemTarget.targetPath, { activate: false });
      }
    }
  }

  function canPerformAction(action: ContextMenuAction, entries: DirEntry[]): boolean {
    return isContextMenuActionVisible(action, entries, {
      platform: platformStore.currentPlatform,
    });
  }

  async function disconnectDriveEntry(entry: DirEntry) {
    const result = await disconnectDriveForEntry(entry);

    if (!result.success) {
      console.error('Failed to disconnect drive:', result.error);
    }

    try {
      await refreshDrives();
      onRefresh();
    }
    catch (refreshError) {
      console.error('Failed to refresh after drive disconnect:', refreshError);
    }
  }

  function copyItems(entries: DirEntry[]) {
    if (!canPerformAction('copy', entries)) {
      return;
    }

    clipboardStore.setClipboard('copy', entries);
  }

  function cutItems(entries: DirEntry[]) {
    if (!canPerformAction('cut', entries)) {
      return;
    }

    clipboardStore.setClipboard('move', entries);
  }

  async function createLinksForEntries(
    entries: DirEntry[],
    linkKind: LinkCreationKind,
    destinationPath?: string,
  ): Promise<boolean> {
    if (entries.length === 0) {
      return false;
    }

    if (!canPerformAction('link', entries)) {
      return false;
    }

    const targetPath = destinationPath || currentPathRef.value;

    if (isDestinationInsideAnySourceDirectory(
      targetPath,
      entries.map(entry => entry.path),
      entries.map(entry => entry.is_dir),
    )) {
      toast.custom(markRaw(ToastStatic), {
        componentProps: {
          data: {
            title: t('fileBrowser.createLinkFailed'),
            description: t('fileBrowser.cannotCreateLinkInsideItself'),
          },
        },
      });

      return false;
    }

    const shouldFocusCreatedLinks = targetPath === currentPathRef.value;
    const previousPaths = shouldFocusCreatedLinks
      ? new Set(entriesRef.value.map(entry => entry.path))
      : null;
    let result: CreateLinksResult;

    try {
      result = await invoke<CreateLinksResult>('create_links', {
        sourcePaths: entries.map(entry => entry.path),
        destinationPath: targetPath,
        linkKind,
      });
    }
    catch (error) {
      result = {
        success: false,
        createdPaths: [],
        failedItems: [{
          sourcePath: '',
          error: String(error),
        }],
      };
    }

    if (result.createdPaths.length > 0) {
      dirSizesStore.invalidate([targetPath]);
      linkMetadataStore.invalidate([
        ...entries.map(entry => entry.path),
        ...result.createdPaths,
      ]);
      workspacesStore.handleDirectoryContentsChanged([targetPath]);

      if (shouldFocusCreatedLinks && previousPaths) {
        pendingFocusRequest.value = {
          type: 'diff',
          targetPath,
          previousPaths,
        };
      }

      onRefresh();
    }

    if (result.success) {
      toast.custom(markRaw(ToastStatic), {
        componentProps: {
          data: {
            title: t('notifications.createdNLinks', result.createdPaths.length),
            description: '',
          },
        },
      });

      return true;
    }

    if (result.createdPaths.length > 0) {
      const firstError = result.failedItems[0]?.error || t('fileBrowser.createLinkFailed');
      toast.custom(markRaw(ToastStatic), {
        componentProps: {
          data: {
            title: t('notifications.createdNOfNLinks', {
              created: result.createdPaths.length,
              total: result.createdPaths.length + result.failedItems.length,
            }),
            description: t('notifications.linkCreationPartialFailureDescription', {
              count: result.failedItems.length,
              error: firstError,
            }),
          },
        },
      });

      return false;
    }

    const firstError = result.failedItems[0]?.error || t('fileBrowser.createLinkFailed');
    toast.custom(markRaw(ToastStatic), {
      componentProps: {
        data: {
          title: t('fileBrowser.createLinkFailed'),
          description: firstError,
        },
      },
    });

    return false;
  }

  async function pasteItems(destinationPath?: string): Promise<boolean> {
    const targetPath = destinationPath || currentPathRef.value;

    if (isVirtualLocationPath(targetPath)) {
      return false;
    }

    // FORK-MODIFICATION 2026-11-11（T9 批次 9，判据 ②）：
    // 应用内剪贴板装着**远程条目**时，一律以它为准，**不**让系统剪贴板抢走粘贴结果。
    //
    // 根因：远程条目按设计不写系统剪贴板，但系统剪贴板里往往还留着用户**上一次**
    // 复制的本地文件。旧逻辑「系统剪贴板非空 ⇒ 用它」于是把远程条目整个遮蔽 ——
    // 用户在网盘里 Ctrl+C、在本地格 Ctrl+V，粘出来的却是上一次的本地文件。
    const internalHoldsRemoteItems = clipboardStore.hasFileItems
      && clipboardHoldsRemoteItems(clipboardStore.clipboardItems);

    if (internalHoldsRemoteItems) {
      const sourcePaths = clipboardStore.clipboardItems.map(item => item.path);
      const operation = clipboardStore.isCopyOperation ? 'copy' : 'move';
      const pasted = await handleExternalDrop(
        sourcePaths,
        targetPath,
        operation,
        clipboardStore.clipboardItems,
      );

      if (pasted) {
        clipboardStore.discardClipboard();
      }

      return pasted;
    }

    const systemClipboard = await clipboardStore.readSystemClipboardFiles();

    if (!systemClipboard?.paths.length) {
      if (clipboardStore.hasFileItems) {
        const sourcePaths = clipboardStore.clipboardItems.map(item => item.path);
        const operation = clipboardStore.isCopyOperation ? 'copy' : 'move';
        // FORK-MODIFICATION 2026-10-26：把条目本身传下去 ——
        // 远程通道要知道名字与「是不是目录」，光有路径不够。
        const pasted = await handleExternalDrop(
          sourcePaths,
          targetPath,
          operation,
          clipboardStore.clipboardItems,
        );

        if (pasted) {
          clipboardStore.discardClipboard();
        }

        return pasted;
      }

      return await pasteSystemClipboardImage(targetPath);
    }

    const pasted = await handleExternalDrop(
      systemClipboard.paths,
      targetPath,
      systemClipboard.operation,
    );

    if (pasted) {
      clipboardStore.discardClipboard();
    }

    return pasted;
  }

  async function pasteSystemClipboardImage(targetPath: string): Promise<boolean> {
    const shouldFocusPaste = targetPath === currentPathRef.value;
    const previousPaths = shouldFocusPaste
      ? new Set(entriesRef.value.map(entry => entry.path))
      : null;
    const result = await clipboardStore.pasteSystemClipboardImage(targetPath);

    if (!result.success) {
      if (result.error) {
        toast.error(result.error);
      }

      return false;
    }

    await dirSizesStore.refreshSizesAfterCopyMove([], targetPath, [
      targetPath,
      currentPathRef.value,
    ]);

    if (shouldFocusPaste && previousPaths) {
      if (result.path) {
        pendingFocusRequest.value = {
          type: 'path',
          targetPath,
          path: result.path,
        };
      }
      else {
        pendingFocusRequest.value = {
          type: 'diff',
          targetPath,
          previousPaths,
        };
      }
    }

    onRefresh();
    clipboardStore.discardClipboard();
    return true;
  }

  async function handleExternalDrop(
    sourcePaths: string[],
    targetPath: string,
    operation: 'copy' | 'move' = 'copy',
    // FORK-MODIFICATION 2026-10-26：条目本身（可选）。
    // 有条目时远程通道能拿到「名字 / 是不是目录」，没有就退回按路径末段推。
    sourceItems?: DirEntry[],
  ): Promise<boolean> {
    if (isVirtualLocationPath(targetPath)) {
      return false;
    }

    // FORK-MODIFICATION 2026-10-26：粘到远程面板（或从远程面板粘出来）走远程通道。
    //
    // 返回 `null` = 这一趟与远程无关，交给本地复制；
    // 返回 `true` / `false` = 远程通道已经处理过了（成功 / 失败）。
    // **失败时绝不能落回本地复制** —— 那正是
    // 「Destination path does not exist」的来处。
    const remoteOutcome = await handleRemotePaste(
      sourceItems
        ? toRemoteTransferItems(sourceItems)
        : remoteTransferItemsFromPaths(sourcePaths),
      targetPath,
    );

    if (remoteOutcome !== null) {
      return remoteOutcome;
    }

    const shouldFocusPaste = targetPath === currentPathRef.value;
    const previousPaths = shouldFocusPaste
      ? new Set(entriesRef.value.map(entry => entry.path))
      : null;
    const result = await performCopyMoveWithConflicts(sourcePaths, targetPath, operation);

    if (!result || result.cancelled) {
      return false;
    }

    if (result.copiedCount > 0) {
      const sourcesForSizes = sourcePaths.map((path, index) => ({
        path,
        is_dir: result.sourcePathIsDir[index] ?? false,
      }));
      await dirSizesStore.refreshSizesAfterCopyMove(sourcesForSizes, targetPath, [
        targetPath,
        currentPathRef.value,
      ]);
    }

    if (result.success) {
      if (shouldFocusPaste && previousPaths) {
        pendingFocusRequest.value = {
          type: 'diff',
          targetPath,
          previousPaths,
        };
      }

      onRefresh();
      return true;
    }

    if (result.copiedCount > 0) {
      onRefresh();
    }

    return false;
  }

  async function handleExternalUrlDrop(urls: string[], targetPath: string): Promise<boolean> {
    if (urls.length === 0) {
      return false;
    }

    const shouldFocusPaste = targetPath === currentPathRef.value;
    const previousPaths = shouldFocusPaste
      ? new Set(entriesRef.value.map(entry => entry.path))
      : null;

    const toastData = ref({
      id: '' as string | number,
      title: t('notifications.copyingItems'),
      description: '',
      progress: 0,
      timer: 0,
      actionText: t('cancel'),
      cleanup: () => {},
      operationType: 'copy' as 'copy' | 'move' | 'delete' | '',
      itemCount: urls.length,
    });

    toastData.value.id = toast.custom(markRaw(ToastProgress), {
      componentProps: {
        data: toastData.value,
        onAction: () => {
          if (autoDismissTimeout) {
            clearTimeout(autoDismissTimeout);
            autoDismissTimeout = null;
          }

          toast.dismiss(toastData.value.id);
        },
      },
      duration: Infinity,
    });

    let autoDismissTimeout: ReturnType<typeof setTimeout> | null = null;
    let progressInterval: ReturnType<typeof setInterval> | null = setInterval(() => {
      if (toastData.value.progress < 90) {
        toastData.value.progress += 5;
      }
    }, 100);

    toastData.value.cleanup = () => {
      if (progressInterval) {
        clearInterval(progressInterval);
        progressInterval = null;
      }

      if (autoDismissTimeout) {
        clearTimeout(autoDismissTimeout);
        autoDismissTimeout = null;
      }
    };

    const downloadedPaths: string[] = [];
    let lastDownloadError = '';

    try {
      await invoke('ensure_directory', { directoryPath: targetPath });

      const reservedPaths = new Set<string>();

      for (const url of urls) {
        try {
          const destinationPath = await resolveAvailableDownloadPath(
            targetPath,
            safeFileNameFromUrl(url),
            reservedPaths,
          );
          const downloadedPath = await invoke<string>('download_url_to_path', {
            url,
            destPath: destinationPath,
          });
          downloadedPaths.push(normalizePath(downloadedPath));
        }
        catch (error) {
          lastDownloadError = String(error);
        }
      }

      if (downloadedPaths.length === 0) {
        throw new Error(lastDownloadError || t('fileBrowser.copyFailed'));
      }

      toastData.value.cleanup();
      toastData.value.progress = 100;
      toastData.value.title = t('notifications.copied');
      toastData.value.itemCount = downloadedPaths.length;
      toastData.value.actionText = '';
      toastData.value.description = downloadedPaths.length < urls.length ? lastDownloadError : '';

      dirSizesStore.invalidate([targetPath, currentPathRef.value]);

      if (shouldFocusPaste && previousPaths) {
        pendingFocusRequest.value = {
          type: 'diff',
          targetPath,
          previousPaths,
        };
      }

      onRefresh();

      autoDismissTimeout = setTimeout(() => {
        toast.dismiss(toastData.value.id);
      }, downloadedPaths.length < urls.length ? 5000 : 2500);

      return downloadedPaths.length === urls.length;
    }
    catch (error) {
      toastData.value.cleanup();
      toastData.value.title = t('fileBrowser.copyFailed');
      toastData.value.description = String(error);
      toastData.value.actionText = '';
      toastData.value.progress = 0;
      toastData.value.itemCount = 0;

      setTimeout(() => {
        toast.dismiss(toastData.value.id);
      }, 5000);

      return false;
    }
  }

  /**
   * 当前布局是否支持就地编辑。
   *
   * FORK-MODIFICATION 2026-10-27：显式分流 ——
   * 列表视图（list）与缩略图视图（grid）走就地编辑，
   * 树形视图（tree）**没有**就地编辑实现，仍走模态框。
   */
  function canEditInline(): boolean {
    const currentLayout = layout?.();

    return currentLayout === 'list' || currentLayout === 'grid';
  }

  function startRename(entry: DirEntry) {
    if (!canPerformAction('rename', [entry])) {
      return;
    }

    renameState.value = {
      isActive: true,
      entry,
      mode: canEditInline() ? 'inline' : 'dialog',
      // FORK-MODIFICATION 2026-10-27：进入就地编辑态时**不**开连续模式 ——
      // 连续模式是「提交一次之后」才开的。
      isChainActive: false,
    };
  }

  function cancelRename() {
    renameState.value = {
      isActive: false,
      entry: null,
      mode: 'dialog',
      isChainActive: false,
    };
  }

  /**
   * 远程条目的改名。
   *
   * 单独一个函数而不是在 `confirmRename` 里塞一段：
   * 本地改名与远程改名的**后续动作不一样** ——
   * 本地要更新 `workspaces` / `userStats` / `userSettings` / `folderTree` 四本账，
   * 而远程条目**不在这些账里**（它们记的是本地路径）。
   * 混在一起写会出现「远程改名之后去更新本地收藏夹」这种莫名其妙的事。
   */
  async function confirmRemoteRename(
    entry: DirEntry,
    trimmedName: string,
    inlineTrigger?: InlineRenameCommitTrigger,
  ): Promise<boolean> {
    const result = await renameRemoteEntry(entry, trimmedName);

    if (!result.ok) {
      toast.custom(markRaw(ToastStatic), {
        componentProps: {
          data: {
            title: t('notifications.failedToRenameItem'),
            description: result.message,
          },
        },
      });

      applyInlineRenameCommitState(inlineTrigger, 'failed');
      return false;
    }

    toast.custom(markRaw(ToastStatic), {
      componentProps: {
        data: {
          title: t('notifications.renamed'),
          description: '',
        },
      },
    });

    // 远程改名**不会**改动本地那几本账 ——
    // 收藏夹、标签页、设置里记的都是本地路径。
    // 但目录树的缓存要知道「这一层变了」，否则树里还显示着旧名字。
    const parentDir = entry.path.substring(0, entry.path.lastIndexOf('/'));
    folderTreeStore.markTreeStale([parentDir]);

    // FORK-MODIFICATION 2026-10-27：就地改名的成功路径（远程条目同理）。
    if (inlineTrigger) {
      requestFocusEntryAfterRefresh(parentDir, `${parentDir}/${trimmedName}`, { shouldFocus: false });
      applyInlineRenameCommitState(inlineTrigger, 'renamed');
      await onRefresh();
      return true;
    }

    cancelRename();
    clearSelection();
    onRefresh();

    return true;
  }

  async function confirmRename(
    newName: string,
    inlineTrigger?: InlineRenameCommitTrigger,
  ): Promise<boolean> {
    if (!renameState.value.entry || !newName.trim()) {
      if (inlineTrigger) {
        applyInlineRenameCommitState(inlineTrigger, 'failed');
        return false;
      }

      cancelRename();
      return false;
    }

    const entry = renameState.value.entry;
    const trimmedName = newName.trim();

    if (trimmedName === entry.name) {
      if (inlineTrigger) {
        applyInlineRenameCommitState(inlineTrigger, 'unchanged');
        return true;
      }

      cancelRename();
      return true;
    }

    // FORK-MODIFICATION 2026-10-20：远程条目走**远程**改名通道。
    //
    // 本地的 `rename_item` 对 `sfm://remote/...` 只会得到一个「路径不存在」——
    // 那不是「功能没做」，是**接错了通道**。
    if (isRemotePath(entry.path)) {
      return confirmRemoteRename(entry, trimmedName, inlineTrigger);
    }

    // FORK-MODIFICATION 2026-11-29（移植上游 19f83a92）：先问「会不会撞名」。
    //
    // 只改大小写（`old.txt` → `Old.txt`）**不算**撞名 —— 在 Windows 上
    // 那本来就是同一个文件。这里要是按字面拦掉，用户就永远改不了大小写。
    const conflictError = getRenameConflictError(
      entriesRef.value.map(directoryEntry => directoryEntry.name),
      entry.name,
      trimmedName,
      currentPathRef.value,
    );

    if (conflictError) {
      toast.custom(markRaw(ToastStatic), {
        componentProps: {
          data: {
            title: t('notifications.failedToRenameItem'),
            description: conflictError,
          },
        },
      });
      applyInlineRenameCommitState(inlineTrigger, 'failed');
      return false;
    }

    try {
      const result = await invoke<FileOperationResult>('rename_item', {
        sourcePath: entry.path,
        newName: trimmedName,
      });

      if (result.success) {
        toast.custom(markRaw(ToastStatic), {
          componentProps: {
            data: {
              title: t('notifications.renamed'),
              description: '',
            },
          },
        });

        const oldPath = entry.path;
        const parentDir = getParentDirectory(oldPath);
        const newPath = joinPath(parentDir, trimmedName);

        // 各处记着旧路径的账统一在这里搬（标签页、收藏、设置、目录大小、
        // 条目数、链接元数据、剪贴板），父目录随后重读一遍。
        await recordRenamedPath(oldPath, newPath);

        // 目录树自己缓存了每一层的子项 —— 不清的话它一直显示旧名字。
        folderTreeStore.handlePathRenamed(oldPath, newPath);
        folderTreeStore.markTreeStale([parentDir]);

        // FORK-MODIFICATION 2026-10-27：就地改名的成功路径。
        //
        // **不**清空选区 —— 清了之后条目路径就变了，↑/↓ 会找不到当前条目，
        // 落点会跳回首项。改成刷新之后按新路径重新选中（但不要抢 DOM 焦点）。
        if (inlineTrigger) {
          requestFocusEntryAfterRefresh(parentDir, newPath, { shouldFocus: false });
          applyInlineRenameCommitState(inlineTrigger, 'renamed');
          await onRefresh();
          return true;
        }

        cancelRename();
        clearSelection();
        onRefresh();
        return true;
      }
      else {
        // 落地失败时条目可能卡在「临时名」上（大小写改名的两步走只走完一步）——
        // 后端会把「从哪挪到哪」写进 moved_paths，这里按改名处理。
        await recordStrandedRename(result);
        toast.custom(markRaw(ToastStatic), {
          componentProps: {
            data: {
              title: t('notifications.failedToRenameItem'),
              description: result.error || '',
            },
          },
        });
        applyInlineRenameCommitState(inlineTrigger, 'failed');
        return false;
      }
    }
    catch (error) {
      toast.custom(markRaw(ToastStatic), {
        componentProps: {
          data: {
            title: t('notifications.failedToRenameItem'),
            description: String(error),
          },
        },
      });
      applyInlineRenameCommitState(inlineTrigger, 'failed');
      return false;
    }
  }

  /**
   * 把「连续改名状态机」的结论写回 `renameState`。
   *
   * 没有 `trigger`（模态框那条路）时**什么都不做** ——
   * 模态框的开关由对话框自己管。
   */
  function applyInlineRenameCommitState(
    trigger: InlineRenameCommitTrigger | undefined,
    outcome: InlineRenameCommitOutcome,
  ) {
    if (!trigger) {
      return;
    }

    const nextState = getInlineRenameChainStateAfterCommit(trigger, outcome);

    renameState.value = {
      ...renameState.value,
      isActive: nextState.isEditing,
      entry: nextState.isEditing ? renameState.value.entry : null,
      isChainActive: nextState.isChainActive,
    };
  }

  /**
   * 就地改名的提交入口。
   *
   * 只在「就地编辑模式」下生效 —— 模态框那条路走 `confirmRename`。
   */
  async function submitInlineRename(
    newName: string,
    trigger: InlineRenameCommitTrigger,
  ): Promise<boolean> {
    if (!renameState.value.isActive || renameState.value.mode !== 'inline') {
      return false;
    }

    const trimmedName = newName.trim();

    // 名字不合法 ⇒ 不提交（视图层已经拦了一道，这里再兜一层）。
    if (!trimmedName || !isValidInlineRenameName(trimmedName)) {
      return false;
    }

    return confirmRename(trimmedName, trigger);
  }

  /**
   * 放弃就地编辑（Esc）。
   */
  function cancelInlineRename() {
    if (renameState.value.mode !== 'inline') {
      cancelRename();
      return;
    }

    const nextState = getInlineRenameChainStateAfterCancel();

    renameState.value = {
      isActive: nextState.isEditing,
      entry: nextState.isEditing ? renameState.value.entry : null,
      mode: 'inline',
      isChainActive: nextState.isChainActive,
    };
  }

  /**
   * 连续改名模式：导航落点自动进入编辑态。
   */
  function handleInlineRenameNavigationTarget(entry: DirEntry) {
    if (!shouldEnterInlineRenameOnNavigationTarget(
      renameState.value.isChainActive,
      canEditInline(),
    )) {
      return;
    }

    renameState.value = {
      isActive: true,
      entry,
      mode: 'inline',
      isChainActive: true,
    };
  }

  /**
   * 结束「连续改名模式」。
   *
   * 鼠标点到别的条目上时调用 —— 连续模式是给「手不离开键盘」用的，
   * 一旦用户开始用鼠标点，就不该再自动把落点切进编辑态。
   */
  function endInlineRenameChain() {
    if (!renameState.value.isChainActive) {
      return;
    }

    renameState.value = {
      ...renameState.value,
      isChainActive: false,
    };
  }

  /**
   * 在一批远程目录里新建同名目录。
   *
   * 与本地那套一样是**逐个**建、失败不影响其余 ——
   * 但远端目标**通常只有一个**（当前目录，或右键选中的那个远程目录）。
   */
  async function createRemoteDirectoryIn(
    trimmedName: string,
    directoryPaths: string[],
  ): Promise<boolean> {
    let successCount = 0;
    let lastError: string | null = null;
    const changedDirs: string[] = [];

    for (const directoryPath of directoryPaths) {
      const result = await createRemoteDirectory(trimmedName, directoryPath);

      if (result.ok) {
        successCount++;
        changedDirs.push(directoryPath);

        if (directoryPath === currentPathRef.value) {
          pendingFocusRequest.value = {
            type: 'path',
            targetPath: currentPathRef.value,
            path: `${currentPathRef.value}/${trimmedName}`,
          };
        }
      }
      else {
        lastError = result.message;
      }
    }

    if (successCount > 0) {
      toast.custom(markRaw(ToastStatic), {
        componentProps: {
          data: {
            title: t('dialogs.newDirItemDialog.newDirectoryCreated'),
            description: '',
          },
        },
      });

      folderTreeStore.markTreeStale(changedDirs);
      onRefresh();

      return true;
    }

    toast.custom(markRaw(ToastStatic), {
      componentProps: {
        data: {
          title: t('dialogs.newDirItemDialog.failedToCreateNewDirectory'),
          description: lastError || '',
        },
      },
    });

    return false;
  }

  async function createNewItem(
    name: string,
    itemType: 'directory' | 'file',
    targetPaths?: string[],
  ): Promise<boolean> {
    const trimmedName = name.trim();

    if (!trimmedName) {
      return false;
    }

    const invalidChars = /[<>:"/\\|?*\x00-\x1f]/;

    if (invalidChars.test(trimmedName)) {
      return false;
    }

    if (trimmedName === '.' || trimmedName === '..') {
      return false;
    }

    const directoryPaths = targetPaths && targetPaths.length > 0
      ? targetPaths
      : [currentPathRef.value];

    if (directoryPaths.some(directoryPath => isVirtualLocationPath(directoryPath))) {
      return false;
    }

    // FORK-MODIFICATION 2026-10-20：远程目标走**远程**通道。
    //
    // 本地的 `create_item` 拿 `sfm://remote/...` 去问文件系统引擎，
    // 只会得到一句 `Directory does not exist: sfm://remote/...` ——
    // 那是「接错了通道」，不是「远程不支持建目录」。
    //
    // **「新建文件」在远程侧是永久非目标**（规格 §1），所以这里要明确报错，
    // 而不是静默失败：静默失败会让用户以为是自己名字打错了。
    if (hasRemoteTarget(directoryPaths)) {
      if (itemType === 'file') {
        toast.custom(markRaw(ToastStatic), {
          componentProps: {
            data: {
              title: t('dialogs.newDirItemDialog.failedToCreateNewFile'),
              description: t('remote.write.fileCreationNotSupported'),
            },
          },
        });

        return false;
      }

      return createRemoteDirectoryIn(trimmedName, directoryPaths);
    }

    let successCount = 0;
    let lastError: string | null = null;
    const changedDirs: string[] = [];

    for (const directoryPath of directoryPaths) {
      try {
        const result = await invoke<FileOperationResult>('create_item', {
          directoryPath,
          name: trimmedName,
          isDirectory: itemType === 'directory',
        });

        if (result.success) {
          successCount++;
          changedDirs.push(directoryPath);
          dirSizesStore.invalidate([directoryPath]);

          if (directoryPath === currentPathRef.value) {
            pendingFocusRequest.value = {
              type: 'path',
              targetPath: currentPathRef.value,
              path: `${currentPathRef.value}/${trimmedName}`,
            };
          }
        }
        else {
          lastError = result.error || '';
        }
      }
      catch (error) {
        lastError = String(error);
      }
    }

    if (successCount > 0) {
      toast.custom(markRaw(ToastStatic), {
        componentProps: {
          data: {
            title: itemType === 'directory'
              ? t('dialogs.newDirItemDialog.newDirectoryCreated')
              : t('dialogs.newDirItemDialog.newFileCreated'),
            description: '',
          },
        },
      });
      // v6.5: this is the reported bug — a folder created inside an already
      // expanded directory never appeared in the tree, because the tree's
      // per-directory child cache had no way to be invalidated.
      folderTreeStore.markTreeStale(changedDirs);
      onRefresh();
      return true;
    }

    toast.custom(markRaw(ToastStatic), {
      componentProps: {
        data: {
          title: itemType === 'directory'
            ? t('dialogs.newDirItemDialog.failedToCreateNewDirectory')
            : t('dialogs.newDirItemDialog.failedToCreateNewFile'),
          description: lastError || '',
        },
      },
    });
    return false;
  }

  function handleContextMenuAction(action: ContextMenuAction, entriesOverride?: DirEntry[]) {
    const entries = entriesOverride ?? contextMenu.value.selectedEntries;

    switch (action) {
      case 'rename':
        if (entries.length === 1) {
          startRename(entries[0]);
        }

        break;
      case 'batch-rename':
        // 可见性规则已经保证只在多选时出现，这里再挡一次是防止
        // 快捷键或其它调用方绕过可见性判断直接派发。
        if (entries.length > 1) {
          openBatchRenameDialogForSelection(entries);
        }

        break;
      case 'copy':
        if (entries.length > 0) {
          copyItems(entries);
        }

        break;
      case 'cut':
        if (entries.length > 0) {
          cutItems(entries);
        }

        break;

      case 'paste': {
        const targetDir = entries.length === 1 && !entries[0].is_file
          ? entries[0].path
          : undefined;
        pasteItems(targetDir);
        break;
      }

      // FORK-MODIFICATION 2026-11-06：「粘贴快捷方式」。
      //
      // 目标目录的取法与「粘贴」一致：右键了一个目录就用它，
      // 否则（浏览器空白区右键）用当前目录。
      case 'paste-shortcut': {
        const targetDir = entries.length === 1 && !entries[0].is_file
          ? entries[0].path
          : currentPathRef.value;
        void pasteShortcut(targetDir);
        break;
      }

      case 'delete':
        if (entries.length > 0) {
          deleteItems(entries, true);
        }

        break;
      case 'delete-permanently':
        if (entries.length > 0) {
          void deleteItems(entries, false);
        }

        break;
      // FORK-MODIFICATION 2026-10-24：解除文件锁定 / 彻底删除。
      //
      // 只对**单个**条目开放（可见性判定在
      // `context-menu-action-visibility.ts`），所以这里拿到的 entries 只有一个。
      case 'unlock':
        if (entries.length === 1) {
          void fileLockWorkflow.unlockEntry(entries[0]);
        }

        break;
      case 'force-delete':
        if (entries.length === 1) {
          fileLockWorkflow.forceDeleteEntry(entries[0]);
        }

        break;
      // FORK-MODIFICATION 2026-10-20：远程删除。
      //
      // 刻意**不复用**上面的 `delete` / `delete-permanently`：
      // 那两个走的是本地通道（回收箱 / 本地永久删除），对 `sfm://remote/...` 路径
      // 只会得到一个「路径不存在」。远程只有一个「删除」动作。
      case 'remote-delete':
        if (entries.length > 0) {
          void deleteRemoteItems(entries);
        }

        break;
      case 'open-in-new-tab':
        if (entries.length > 0) {
          openEntriesInNewTabs(entries);
        }

        break;
      case 'toggle-favorite':
        // INVARIANT (2026-10-12 §5.5.1): toggle-favorite 唯一入口是右键菜单与
        // 快捷键。file row 上未绑 long-press / pointer-hold / touchstart handler,
        // 不会有"长按文件 → 切换置顶"的代码路径触发本 case。
        if (entries.length > 0) {
          toggleFavorites(entries);
        }

        break;
      case 'copy-path':
        if (entries.length > 0) {
          const pathText = entries.map(entry => toNativePathSeparators(entry.path, platformStore.isWindows)).join('\n');
          navigator.clipboard.writeText(pathText).then(() => {
            toast.custom(markRaw(ToastStatic), {
              componentProps: {
                data: {
                  title: t('dialogs.localShareManagerDialog.addressCopiedToClipboard'),
                  description: pathText,
                },
              },
              duration: 2000,
            });
          }).catch((error) => {
            console.error('Failed to copy path:', error);
          });
        }

        break;
      case 'share':
        if (entries.length > 0 && canPerformAction('share', entries)) {
          startShare(entries);
        }

        break;
      case 'disconnect':
        if (entries.length === 1 && canPerformAction('disconnect', entries)) {
          void disconnectDriveEntry(entries[0]);
        }

        break;
    }

    void nextTick(() => {
      closeContextMenu();
    });
  }

  async function toggleFavorites(entries: DirEntry[]) {
    const allAreFavorites = entries.every(entry => userStatsStore.isFavorite(entry.path));

    // FORK-MODIFICATION: 用户反馈（2026-10-15）——收藏时要多一步选分类，
    // 于是「加」走分类对话框，「取消收藏」仍然直接做：取消不需要挑分类，
    // 多弹一次框只会让人以为还有别的事没做完。
    // 判定本身在 utils 里（可单测），这里只做接线。
    if (shouldOpenFavoriteCategoryDialog(entries, path => userStatsStore.isFavorite(path))) {
      onRequestFavoriteCategoryDialog(entries);
      return;
    }

    for (const entry of entries) {
      await userStatsStore.removeFromFavorites(entry.path);
    }

    const message = allAreFavorites
      ? t('notifications.removedFromFavorites', entries.length)
      : t('notifications.addedToFavorites', entries.length);

    toast.custom(markRaw(ToastStatic), {
      componentProps: {
        data: {
          title: message,
          description: '',
        },
      },
    });
  }

  function selectAll() {
    selectedEntries.value = [...entriesRef.value];
    const lastEntry = selectedEntries.value.length > 0
      ? selectedEntries.value[selectedEntries.value.length - 1]
      : null;
    lastSelectedEntry.value = lastEntry;
    focusedEntry.value = lastEntry;
    onSelect(selectedEntries.value);
  }

  /**
   * FORK-MODIFICATION 2026-11-01：大批量删除把规模摆出来。
   *
   * 删一棵含 25 万个文件的目录树时，界面上从头到尾只看得见「1 个项目」。
   * 用户按下删除之前完全无从判断自己在删什么 —— 这是 2026-10-22 那份
   * 分析报告 P2 的一条：展示「N 个文件 / M 个目录 / X GiB」。
   *
   * 规模来源变了：以前是删除**之前**另起一趟同步预扫描（`scan_delete_targets`），
   * 那趟扫描跑在 Tauri 主线程上，扫大树时整个窗口冻住 —— 用户看到的就是
   * 「删除后长时间无响应」。现在由删除作业自己的扫描阶段产出：同一趟遍历，
   * 既当进度分母又是提示来源，还跑在后台线程上、可取消。
   *
   * 提示的语义不变：「正在删除 N 个项目」是**进行中提示**，不是删除前的
   * 确认框；作业的扫描阶段发生在真正删除之前，所以时机等价。
   */
  function showLargeBatchDeleteSummary(summary: DeleteScanSummary): void {
    if (!shouldWarnLargeBatchDelete(summary)) {
      return;
    }

    toast.custom(markRaw(ToastStatic), {
      componentProps: {
        data: {
          title: t('notifications.deletingLargeBatch', {
            count: summary.totalItems.toLocaleString(),
          }),
          description: t('notifications.deletingLargeBatchDetail', {
            files: summary.files.toLocaleString(),
            directories: summary.directories.toLocaleString(),
            size: formatBytes(summary.totalBytes),
          }),
          actionText: '',
        },
      },
      duration: 8000,
    });
  }

  async function deleteItems(entries: DirEntry[], useTrash: boolean = true): Promise<boolean> {
    if (entries.length === 0) {
      return false;
    }

    const deleteAction: ContextMenuAction = useTrash ? 'delete' : 'delete-permanently';

    if (!canPerformAction(deleteAction, entries)) {
      return false;
    }

    // FORK-MODIFICATION 2026-11-01：规模提示改由删除作业的扫描阶段产出。
    //
    // 这里不再有「删除前先扫一遍」。一次删除可能被 `planDeleteJobs` 拆成多个
    // 作业（回收站不可用的那部分走永久删除），提示只弹一次 —— 用这个开关
    // 挡住后续作业的重复弹窗。
    let largeBatchNoticeShown = false;

    // FORK-MODIFICATION 2026-10-20：移植上游 0ae258d6。
    //
    // UNC 路径与映射的网络驱动器没有回收站。这里的做法是**先问后做**：
    // `planDeleteJobs` 问后端「这批路径里哪些不能进回收站」，
    // 对那部分弹永久删除确认框（用户明确同意才删），其余照常进回收站。
    // 确认被取消时，能进回收站的那部分**照常进回收站**。
    //
    // 注意：这里的「远程」指**网络路径**（UNC / 映射盘），不是本仓 2026-10-20
    // 引入的 SFTP/FTP 远程条目 —— 后者走的是完全另一条通道 `deleteRemoteItems`。
    const jobs = await planDeleteJobs({
      entries,
      useTrash,
      requestPermanentConfirm: pendingEntries => permanentDeleteConfirm.requestConfirm(pendingEntries),
    });

    if (!jobs) {
      return false;
    }

    let allSucceeded = true;

    for (const job of jobs) {
      const sharedParentDirectory = getSharedSourceDirectory(job.paths);
      const displayPath = sharedParentDirectory
        ? basenameFromPath(sharedParentDirectory)
        : '';

      try {
        const result = await deleteJobsStore.startJob(job.paths, job.useTrash, {
          label: job.useTrash ? t('notifications.trashingItems') : t('notifications.deletingItems'),
          displayPath,
          onScanCompleted: (summary) => {
            if (largeBatchNoticeShown) {
              return;
            }

            largeBatchNoticeShown = true;
            showLargeBatchDeleteSummary(summary);
          },
        });

        if (result.deletedPaths.length > 0) {
          workspacesStore.handlePathsDeleted(result.deletedPaths);
          userStatsStore.handlePathsDeleted(result.deletedPaths);
          userSettingsStore.handlePathsDeleted(result.deletedPaths);

          dirSizesStore.invalidate([currentPathRef.value, ...result.deletedPaths]);

          // v6.5: the same dead child cache that hid newly created folders also
          // kept deleted ones and stale rename targets on screen.
          const changedParents = result.deletedPaths
            .map(parentDirectoryPath)
            .filter((p): p is string => p !== null);
          folderTreeStore.markTreeStale(changedParents);

          clearSelection();
          onRefresh();
        }

        if (!result.success || result.cancelled) {
          allSucceeded = false;
        }
      }
      catch (error) {
        allSucceeded = false;
        toast.custom(markRaw(ToastStatic), {
          componentProps: {
            data: {
              title: job.useTrash ? t('notifications.errorTrashItems') : t('notifications.errorDeleteItems'),
              description: String(error),
            },
          },
        });
      }
    }

    return allSucceeded;
  }

  /**
   * FORK-MODIFICATION 2026-10-20：删除远程条目。
   *
   * 与本地的 `deleteItems` 有三处**刻意**不同：
   *
   * 1. **没有回收箱**，所以一定要先确认。远程删除不可撤销，
   *    误操作的代价远高于本地。
   * 2. **不走 `deleteJobsStore`**。那个 store 走的是本地文件操作通道
   *    （`trash` / 永久删除），它的进度与「已删除路径」回调都是本地的；
   *    远程条目塞进去只会得到一个永远转不出来的进度条。
   * 3. **失败要逐条报**。后端一条命令只吃一个路径，多选是前端循环，
   *    循环里第 3 个失败不该让前 2 个的成功显示不出来。
   */
  async function deleteRemoteItems(entries: DirEntry[]): Promise<boolean> {
    const remoteEntries = entries.filter(entry => isRemotePath(entry.path));

    if (remoteEntries.length === 0) {
      return false;
    }

    const confirmed = await remoteDeleteConfirm.requestConfirm(remoteEntries);

    if (!confirmed) {
      return false;
    }

    const report = await deleteRemoteEntries(remoteEntries);

    if (report.failures.length > 0) {
      const denied = report.failures.some(failure => failure.kind === 'permission');

      toast.custom(markRaw(ToastStatic), {
        componentProps: {
          data: {
            title: denied
              ? t('remote.delete.permissionDenied')
              : t('remote.delete.failed'),
            description: report.failures
              .map(failure => `${failure.path}: ${failure.message}`)
              .join('\n'),
          },
        },
        duration: 6000,
      });
    }

    if (report.deleted.length > 0) {
      toast.custom(markRaw(ToastStatic), {
        componentProps: {
          data: {
            title: t('remote.delete.success', { count: report.deleted.length }),
            description: '',
          },
        },
      });

      clearSelection();
      // FORK-MODIFICATION 2026-11-09：先本地剔除（界面立刻变），再静默刷新校准。
      // 顺序不能反：onRefresh 是 async，且可能因守卫早退 / 服务端延迟拿回旧列表。
      onEntriesRemoved?.(report.deleted);
      onRefresh();
    }

    return report.deleted.length > 0;
  }

  function performSelectionAction(action: ContextMenuAction) {
    const entries = selectedEntries.value;

    if (entries.length === 0) {
      return;
    }

    if (!canPerformAction(action, entries)) {
      return;
    }

    handleContextMenuAction(action, entries);
  }

  return {
    selectedEntries,
    lastSelectedEntry,
    focusedEntry,
    mouseDownState,
    contextMenu,
    renameState,
    clearSelection,
    isEntrySelected,
    replaceSelection,
    setSelection,
    handleEntryMouseDown,
    handleEntryMouseUp,
    handleEntryFocus,
    handleEntryContextMenu,
    handleBackgroundContextMenu,
    closeContextMenu,
    handleContextMenuAction,
    performSelectionAction,
    resetMouseState,
    selectAll,
    selectRange,
    selectEntryByPath,
    selectEntryByKey,
    removeFromSelection,
    copyItems,
    cutItems,
    createLinksForEntries,
    pasteItems,
    handleExternalDrop,
    handleExternalUrlDrop,
    deleteItems,
    startRename,
    cancelRename,
    confirmRename,
    // FORK-MODIFICATION 2026-10-27：就地改名。
    submitInlineRename,
    cancelInlineRename,
    handleInlineRenameNavigationTarget,
    endInlineRenameChain,
    canEditInline,
    createNewItem,
    pendingFocusRequest,
    clearPendingFocusRequest,
    requestFocusEntryAfterRefresh,
    armFocusRevealStaleRestoreGuard,
    conflictDialogState,
    handleConflictResolution,
    handleConflictCancel,
    topLevelNameConflictDialogState,
    handleTopLevelNameConflictRename,
    handleTopLevelNameConflictMerge,
    handleTopLevelNameConflictCancel,
    permanentDeleteConfirm,
    // FORK-MODIFICATION 2026-10-20：远程删除的确认框状态。
    remoteDeleteConfirm,
    // FORK-MODIFICATION 2026-10-24：解除文件锁定 / 彻底删除的对话框状态。
    fileLockWorkflow,
    setOpenBatchRenameDialogHandler(handler: (entries: DirEntry[]) => void) {
      openBatchRenameDialogForSelection = handler;
    },
  };
}
