<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { useI18n } from 'vue-i18n';
import { computed, ref } from 'vue';
import {
  FileIcon,
  FileImageIcon,
  FileVideoIcon,
  FolderIcon,
  LinkIcon,
  // FORK-MODIFICATION（2026-11-08，用户需求 1）：「位置」页三个分区的图标。
  HardDriveIcon,
  CloudIcon,
  ServerIcon,
  // FORK-MODIFICATION（2026-11-19，批次 23）：设备分区（手机 / MTP）。
  SmartphoneIcon,
  // FORK-MODIFICATION（2026-12-01，用户需求）：「个人文件」分区图标，与网格视图同源。
  HomeIcon,
} from '@lucide/vue';
import type { DirEntry } from '@/types/dir-entry';
import { formatBytes } from './utils';
import { useClipboardStore } from '@/stores/runtime/clipboard';
import { useDirSizesStore } from '@/stores/runtime/dir-sizes';
import type { DirSizeInfo } from '@/stores/runtime/dir-sizes';
import { useLinkMetadataStore } from '@/stores/runtime/link-metadata';
import { useItemCountsStore } from '@/stores/runtime/item-counts';
import { useUserSettingsStore } from '@/stores/storage/user-settings';
import { usePlatformStore } from '@/stores/runtime/platform';
import FileBrowserEntryIcon from './file-browser-entry-icon.vue';
import FileBrowserListEntryThumbnail from './file-browser-list-entry-thumbnail.vue';
// FORK-MODIFICATION 2026-10-27：就地重命名的输入框。
import FileBrowserInlineRenameInput from './file-browser-inline-rename-input.vue';
import { useRelativeDateDisplayClock } from '@/composables/use-relative-date-display';
import { useFileBrowserContext } from './composables/use-file-browser-context';
import { getFileBrowserEntryKey } from './utils/file-browser-entry-key';
import { useFileBrowserTags } from './composables/use-file-browser-tags';
import { getDriveEntryVolumeSizeBytes, getDriveEntryAvailableSpaceBytes } from '@/utils/drive-icon';
import {
  useFileBrowserVisibleListColumns,
  type FileBrowserVisibleOptionalListColumn,
} from './composables/use-file-browser-visible-list-columns';
// FORK-MODIFICATION 2026-10-20：按当前路径算「实际可见性」。
import { useFileBrowserListColumnVisibility } from './composables/use-file-browser-list-column-visibility';
import FileBrowserListViewColumnCell from './file-browser-list-view-column-cell.vue';
import FileBrowserGridSectionBar from './file-browser-grid-section-bar.vue';
import type {
  FileBrowserListSectionVirtualRow,
  FileBrowserListVirtualRow,
  FileBrowserSectionKey,
} from './composables/use-file-browser-virtual-layout';
import type { ItemTag } from '@/types/user-stats';
import {
  getDirEntryKindKey,
  getDirEntryLinksDisplay,
  getDirEntryLinkStatusKey,
} from '@/utils/dir-entry-link-metadata';
import { getVisibleListColumnDefinitions } from './utils/file-browser-list-columns';
import {
  formatAbsoluteDateDisplay,
  formatRelativeDateDisplay,
} from '@/utils/relative-date-display';

interface FileBrowserListDateDisplay {
  primary: string;
  absolute: string;
  showHoverSwap: boolean;
}

interface FileBrowserListTagBadge {
  id: string;
  name: string;
  style: Record<string, string>;
}

interface FileBrowserListSizeDisplay {
  display: string | null;
  title?: string;
  isLoadingWithProgress: boolean;
  isSkeletonVisible: boolean;
}

interface FileBrowserListDisplayRow extends FileBrowserListVirtualRow {
  entry: DirEntry;
  entryDescription: string | undefined;
  // FORK-MODIFICATION 2026-10-27：这一行是不是正处于「就地编辑态」。
  isInlineRenameTarget: boolean;
  entryStyle: Record<string, string>;
  isSelected: boolean;
  isInClipboard: boolean;
  clipboardType: string | undefined;
  itemsDisplay: string;
  sizeDisplay: string | null;
  sizeTitle: string | undefined;
  /** FORK-MODIFICATION 2026-10-20：磁盘的可用空间；非磁盘为 `null`。 */
  availableSpaceDisplay: string | null;
  isDirLoadingWithProgress: boolean;
  isSizeSkeletonVisible: boolean;
  modifiedDate: FileBrowserListDateDisplay;
  createdDate: FileBrowserListDateDisplay;
  selectedTagIds: string[];
  tagBadges: FileBrowserListTagBadge[];
  tagSummary: string;
  isTagSelectorMounted: boolean;
  kindLabel: string;
  linksDisplay: string;
  linkStatusLabel: string;
  isLinkSkeletonVisible: boolean;
  linkTargetKindLabel: string;
  memoKey: string;
}

/**
 * FORK-MODIFICATION: 分区标题行的展示模型。
 * 它不是条目：没有 entry、没有选中态、不响应条目级事件，
 * 只负责把不同类型的条目隔开，并标出这一组是什么。
 */
interface FileBrowserListSectionDisplayRow extends FileBrowserListSectionVirtualRow {
  label: string;
  sectionStyle: Record<string, string>;
  memoKey: string;
}

type FileBrowserListDisplayItem = FileBrowserListDisplayRow | FileBrowserListSectionDisplayRow;

const emptyDateDisplay: FileBrowserListDateDisplay = {
  primary: '',
  absolute: '',
  showHoverSwap: false,
};

const emptySizeDisplay: FileBrowserListSizeDisplay = {
  display: null,
  isLoadingWithProgress: false,
  isSkeletonVisible: false,
};

const props = withDefaults(defineProps<{
  trackRelativeTime?: boolean;
}>(), {
  trackRelativeTime: true,
});

const ctx = useFileBrowserContext();

const clipboardStore = useClipboardStore();
const dirSizesStore = useDirSizesStore();
const linkMetadataStore = useLinkMetadataStore();
const itemCountsStore = useItemCountsStore();
const userSettingsStore = useUserSettingsStore();
const platformStore = usePlatformStore();
const { clipboardItems, clipboardType, showClipboardUi } = storeToRefs(clipboardStore);
const { t, locale } = useI18n();
const activeTagSelectorPath = ref<string | null>(null);

const columnVisibility = useFileBrowserListColumnVisibility();
const { visibleOptionalListColumns, visibleListColumnOrderKey } = useFileBrowserVisibleListColumns();
const visibleListColumns = computed(() => {
  return getVisibleListColumnDefinitions(
    columnVisibility.value,
    userSettingsStore.userSettings.navigator.listColumnOrder,
  );
});

function getOptionalColumnId(column: FileBrowserVisibleOptionalListColumn) {
  return column.id;
}

const showListThumbnails = computed(
  () => userSettingsStore.userSettings.navigator.showListThumbnails,
);
const showModifiedColumn = computed(() => columnVisibility.value.modified);
const showCreatedColumn = computed(() => columnVisibility.value.created);
const shouldTrackListRelativeTime = computed(() => {
  return props.trackRelativeTime
    && (showModifiedColumn.value || showCreatedColumn.value)
    && ctx.entries.value.some(entry => entry.modified_time > 0 || entry.created_time > 0);
});
const { clockRef: listModifiedClock } = useRelativeDateDisplayClock(shouldTrackListRelativeTime);
const visibleColumnMemoKey = computed(() => {
  const visible = columnVisibility.value;

  return [
    visibleListColumnOrderKey.value,
    visible.items && 'items',
    visible.size && 'size',
    visible.modified && 'modified',
    visible.created && 'created',
    visible.tags && 'tags',
    visible.kind && 'kind',
    visible.links && 'links',
    visible.linkStatus && 'linkStatus',
    visible.linkTarget && 'linkTarget',
  ].filter(Boolean).join('|');
});
const {
  availableTags,
  getEntryTagIds,
  getEntryTags,
  toggleTagForEntries,
  createTagForEntries,
  renameTag,
  updateTagColor,
  setTags,
} = useFileBrowserTags();

const clipboardPathsMap = computed(() => {
  if (!showClipboardUi.value) {
    return new Map<string, string>();
  }

  const map = new Map<string, string>();

  for (const item of clipboardItems.value) {
    map.set(item.path, clipboardType.value || '');
  }

  return map;
});

/**
 * FORK-MODIFICATION 2026-10-20：磁盘的可用空间（用户 2026-10-20 00:05 附图要求）。
 *
 * 只有磁盘条目有值。`getDriveEntryAvailableSpaceBytes` 内部已经处理了
 * 「老数据没有 available_space → 回落到 size」的情况，
 * 所以这里不需要再判断一次是磁盘还是不是磁盘。
 */
function getEntryAvailableSpaceDisplay(entry: DirEntry): string | null {
  const available = getDriveEntryAvailableSpaceBytes(entry);

  return available === null ? null : formatBytes(available);
}

const UNKNOWN_DIR_SIZE = '—';

type DirSizeHint = 'partial' | 'unreadable' | 'skipped';

interface SettledDirSizeDisplay {
  text: string;
  hint: DirSizeHint | null;
}

const DIR_SIZE_HINT_MESSAGE_KEYS: Record<DirSizeHint, string> = {
  partial: 'dirSizeHints.partial',
  unreadable: 'dirSizeHints.unreadable',
  skipped: 'dirSizeHints.skipped',
};

function getSettledDirSizeDisplay(
  sizeInfo: Pick<DirSizeInfo, 'status' | 'size' | 'skippedCount'> | null | undefined,
): SettledDirSizeDisplay | null {
  if (!sizeInfo) {
    return null;
  }

  if (sizeInfo.status === 'Complete') {
    return {
      text: formatBytes(sizeInfo.size),
      hint: (sizeInfo.skippedCount ?? 0) > 0 ? 'skipped' : null,
    };
  }

  if (sizeInfo.status === 'Partial') {
    return {
      text: `${formatBytes(sizeInfo.size)}+`,
      hint: 'partial',
    };
  }

  if (sizeInfo.status === 'Error') {
    return {
      text: UNKNOWN_DIR_SIZE,
      hint: 'unreadable',
    };
  }

  return null;
}

function getEntrySizeDisplay(entry: DirEntry): FileBrowserListSizeDisplay {
  if (entry.is_file) {
    return {
      display: formatBytes(entry.size),
      isLoadingWithProgress: false,
      isSkeletonVisible: false,
    };
  }

  const driveVolumeSize = getDriveEntryVolumeSizeBytes(entry);

  if (driveVolumeSize !== null) {
    return {
      display: formatBytes(driveVolumeSize),
      isLoadingWithProgress: false,
      isSkeletonVisible: false,
    };
  }

  const sizeInfo = dirSizesStore.getSize(entry.path);

  if (!sizeInfo) {
    return {
      display: UNKNOWN_DIR_SIZE,
      isLoadingWithProgress: false,
      isSkeletonVisible: false,
    };
  }

  const settledSize = getSettledDirSizeDisplay(sizeInfo);

  if (settledSize) {
    return {
      display: settledSize.text,
      title: settledSize.hint ? t(DIR_SIZE_HINT_MESSAGE_KEYS[settledSize.hint]) : undefined,
      isLoadingWithProgress: false,
      isSkeletonVisible: false,
    };
  }

  if (sizeInfo.status === 'Loading') {
    if (sizeInfo.size > 0) {
      return {
        display: formatBytes(sizeInfo.size),
        isLoadingWithProgress: true,
        isSkeletonVisible: false,
      };
    }

    return {
      display: null,
      isLoadingWithProgress: false,
      isSkeletonVisible: true,
    };
  }

  return {
    display: formatBytes(sizeInfo.size),
    isLoadingWithProgress: false,
    isSkeletonVisible: false,
  };
}

function getItemsDisplay(entry: DirEntry): string {
  if (entry.is_file) {
    return '—';
  }

  return entry.item_count !== null ? t('fileBrowser.itemCount', { count: entry.item_count }) : '—';
}

function getLinkStatusDisplay(entry: DirEntry): string {
  const statusKey = getDirEntryLinkStatusKey(entry);

  return statusKey ? t(statusKey) : '—';
}

function getDateDisplay(timestamp: number): FileBrowserListDateDisplay {
  const absolute = formatAbsoluteDateDisplay(
    timestamp,
    userSettingsStore.userSettings.dateTime,
    locale.value,
  );
  const primary = formatRelativeDateDisplay({
    timestamp,
    referenceNowMs: listModifiedClock.value,
    dateTimeOptions: userSettingsStore.userSettings.dateTime,
    appLocale: locale.value,
    translate: t,
  });

  return {
    primary,
    absolute,
    showHoverSwap: timestamp > 0 && primary !== absolute,
  };
}

function createTagBadge(tag: ItemTag): FileBrowserListTagBadge {
  return {
    id: tag.id,
    name: tag.name,
    style: {
      backgroundColor: `${tag.color}25`,
      color: tag.color,
    },
  };
}

function getEntryTagSummary(tags: ItemTag[], selectedTagIds: string[]): string {
  if (tags.length > 0) {
    return tags.map(tag => tag.name).join(', ');
  }

  if (selectedTagIds.length > 0) {
    return selectedTagIds.join(', ');
  }

  return t('tags.editTags');
}

async function handleToggleEntryTag(entry: DirEntry, tagId: string) {
  await toggleTagForEntries([entry], tagId);
}

async function handleCreateEntryTag(entry: DirEntry, name: string) {
  await createTagForEntries([entry], name);
}

function openEntryTagSelector(entryPath: string) {
  activeTagSelectorPath.value = entryPath;
}

function handleEntryTagsOpenChange(entryPath: string, open: boolean) {
  if (!open && activeTagSelectorPath.value === entryPath) {
    activeTagSelectorPath.value = null;
  }
}

function handleEntryKeydown(event: KeyboardEvent, entry: DirEntry): void {
  if (event.code === 'Space') {
    event.preventDefault();
    return;
  }

  if (event.key === 'Enter' && event.altKey && platformStore.isWindows) {
    event.preventDefault();
    event.stopPropagation();

    const entriesForProperties = ctx.selectedEntries.value.length > 0
      ? [...ctx.selectedEntries.value]
      : [entry];

    void ctx.openProperties(entriesForProperties);
  }
}

function getEntryStyle(row: FileBrowserListVirtualRow): Record<string, string> {
  return {
    height: `${row.size}px`,
  };
}

function createDisplayRow(row: FileBrowserListVirtualRow): FileBrowserListDisplayRow {
  const visible = columnVisibility.value;
  const entry = itemCountsStore.mergeEntry(linkMetadataStore.mergeEntry(row.entry));
  const sizeDisplay = visible.size ? getEntrySizeDisplay(entry) : emptySizeDisplay;
  const availableSpaceDisplay = visible.availableSpace ? getEntryAvailableSpaceDisplay(entry) : null;
  const selectedTagIds = visible.tags ? getEntryTagIds(entry) : [];
  const selectedTags = visible.tags ? getEntryTags(entry) : [];
  const tagBadges = selectedTags.map(createTagBadge);
  const entryDescription = ctx.entryDescription?.(entry);
  const clipboardPathType = clipboardPathsMap.value.get(entry.path) || undefined;
  const isSelected = ctx.isEntrySelected(entry);
  const kindLabel = visible.kind ? t(getDirEntryKindKey(entry)) : '';
  const linkTargetKindLabel = visible.linkTarget && entry.link_type ? t(getDirEntryKindKey(entry)) : '';
  const isMetadataColumnVisible = visible.links || visible.linkStatus;
  const itemsDisplay = visible.items ? getItemsDisplay(entry) : '';
  const modifiedDate = visible.modified ? getDateDisplay(entry.modified_time) : emptyDateDisplay;
  const createdDate = visible.created ? getDateDisplay(entry.created_time) : emptyDateDisplay;
  const isLinkSkeletonVisible = isMetadataColumnVisible && linkMetadataStore.isSkeletonVisible(entry.path);
  const linksDisplay = visible.links ? getDirEntryLinksDisplay(entry) : '';
  const linkStatusLabel = visible.linkStatus ? getLinkStatusDisplay(entry) : '';
  const isTagSelectorMounted = visible.tags && activeTagSelectorPath.value === entry.path;
  const tagSummary = visible.tags ? getEntryTagSummary(selectedTags, selectedTagIds) : '';
  // FORK-MODIFICATION 2026-10-27：这一行是不是正处于「就地编辑态」。
  // 行上有 `v-memo` 缓存 —— 编辑态变了却没换 memoKey 的话，
  // 那一行会被缓存住，输入框永远不出现。
  const isInlineRenameTarget = ctx.inlineRename.editingEntryPath.value === entry.path;
  const memoParts = [
    visibleColumnMemoKey.value,
    row.key,
    row.size,
    entry.name,
    entry.path,
    entry.is_dir ? 'dir' : 'file',
    entry.is_hidden ? 'hidden' : '',
    entry.link_target ?? '',
    linkTargetKindLabel,
    entry.link_status ?? '',
    entryDescription ?? '',
    isSelected ? 'selected' : '',
    clipboardPathType ?? '',
    itemsDisplay,
    sizeDisplay.display ?? '',
    sizeDisplay.title ?? '',
    sizeDisplay.isLoadingWithProgress ? 'loading-size' : '',
    sizeDisplay.isSkeletonVisible ? 'size-skeleton' : '',
    availableSpaceDisplay ?? '',
    modifiedDate.primary,
    modifiedDate.absolute,
    createdDate.primary,
    createdDate.absolute,
    selectedTagIds.join(','),
    selectedTags.map(tag => `${tag.id}:${tag.name}:${tag.color}`).join(','),
    tagSummary,
    kindLabel,
    linksDisplay,
    linkStatusLabel,
    isLinkSkeletonVisible ? 'link-skeleton' : '',
    isTagSelectorMounted ? 'tags-open' : '',
    isInlineRenameTarget ? 'inline-rename' : '',
  ];

  return {
    ...row,
    entry,
    entryDescription,
    entryStyle: getEntryStyle(row),
    isSelected,
    isInClipboard: clipboardPathType !== undefined,
    clipboardType: clipboardPathType,
    itemsDisplay,
    sizeDisplay: sizeDisplay.display,
    sizeTitle: sizeDisplay.title,
    availableSpaceDisplay,
    isDirLoadingWithProgress: sizeDisplay.isLoadingWithProgress,
    isSizeSkeletonVisible: sizeDisplay.isSkeletonVisible,
    modifiedDate,
    createdDate,
    selectedTagIds,
    tagBadges,
    tagSummary,
    isTagSelectorMounted,
    // FORK-MODIFICATION 2026-10-27：这一行是不是正处于「就地编辑态」。
    isInlineRenameTarget,
    kindLabel,
    linksDisplay,
    linkStatusLabel,
    isLinkSkeletonVisible,
    linkTargetKindLabel,
    memoKey: memoParts.join('|'),
  };
}

// FORK-MODIFICATION: 分区标题的文案与网格视图共用同一批 i18n key，
// 不新增任何语言包条目。
function getSectionLabel(sectionKey: FileBrowserSectionKey): string {
  switch (sectionKey) {
    case 'dirs':
      return t('fileBrowser.folders');
    case 'images':
      return t('fileBrowser.images');
    case 'videos':
      return t('fileBrowser.videos');
    case 'others':
      return t('fileBrowser.otherFiles');
    // FORK-MODIFICATION（2026-11-08，用户需求 1）：「位置」页的分区标题。
    case 'drives':
      return t('fileBrowser.partitions');
    // FORK-MODIFICATION（2026-11-19，批次 23）：设备（手机 / MTP）分区。
    case 'devices':
      return t('fileBrowser.devices');
    case 'netdisk':
      return t('settings.remote.nav.netdisk');
    case 'remote':
      return t('settings.remote.nav.remoteSection');
    // FORK-MODIFICATION（2026-12-01，用户需求）：「个人文件」分区，排在远程控制之后。
    case 'personal':
      return t('fileBrowser.personalFiles');
  }
}

// FORK-MODIFICATION（2026-11-08）：分区图标用一张表，网格视图与列表视图同源。
const SECTION_ICONS = {
  dirs: FolderIcon,
  images: FileImageIcon,
  videos: FileVideoIcon,
  others: FileIcon,
  drives: HardDriveIcon,
  // FORK-MODIFICATION（2026-11-19，批次 23）：设备用手机图标 ——
  // 「位置」页里的设备主要就是手机（MTP）与便携设备。
  devices: SmartphoneIcon,
  netdisk: CloudIcon,
  remote: ServerIcon,
  personal: HomeIcon,
} as const;

function getSectionIcon(sectionKey: FileBrowserSectionKey) {
  return SECTION_ICONS[sectionKey];
}

function createSectionDisplayRow(row: FileBrowserListSectionVirtualRow): FileBrowserListSectionDisplayRow {
  const label = getSectionLabel(row.sectionKey);

  return {
    ...row,
    label,
    sectionStyle: {
      height: `${row.size}px`,
    },
    memoKey: `section:${row.sectionKey}:${row.count}:${label}`,
  };
}

const visibleRows = computed<FileBrowserListDisplayItem[]>(() => {
  return ctx.visibleVirtualRows.value
    .filter((row): row is FileBrowserListVirtualRow | FileBrowserListSectionVirtualRow => {
      return row.type === 'list-entry' || row.type === 'list-section';
    })
    .map((row) => {
      if (row.type === 'list-section') {
        return createSectionDisplayRow(row);
      }

      return createDisplayRow(row);
    });
});
</script>

<template>
  <div
    class="file-browser-list-view"
    @contextmenu.self="ctx.handleBackgroundContextMenu"
  >
    <div
      class="file-browser-list-view__column-width-sizer"
      aria-hidden="true"
    >
      <span
        v-for="column in visibleListColumns"
        :key="column.id"
      />
    </div>
    <div
      :key="ctx.currentPath.value"
      class="file-browser-list-view__list file-browser-list-view__list--animate"
      :style="ctx.virtualSpacerStyle.value"
      :data-virtual-total-rows="ctx.virtualRows.value.length"
      :data-virtual-visible-rows="visibleRows.length"
    >
      <div
        class="file-browser-list-view__virtual-window"
        :style="ctx.virtualWindowStyle.value"
      >
        <!--
          FORK-MODIFICATION: v-memo 必须落在「带 v-for 的那个节点」上。
          把它写在 <template> 的子元素上，所有行会共用同一个缓存槽（缓存退化，
          等于失去 memo）；写在 <template> 上则与「v-for + v-memo 同元素」编译出的
          形态完全等价，仍然是逐行缓存。
        -->
        <!-- eslint-disable vue/no-useless-template-attributes -->
        <template
          v-for="row in visibleRows"
          :key="row.key"
          v-memo="[row.memoKey, showListThumbnails]"
        >
          <div
            v-if="row.type === 'list-section'"
            class="file-browser-list-view__section"
            :style="row.sectionStyle"
          >
            <FileBrowserGridSectionBar
              :label="row.label"
              :count="row.count"
            >
              <template #icon>
                <component
                  :is="getSectionIcon(row.sectionKey)"
                  :size="14"
                />
              </template>
            </FileBrowserGridSectionBar>
          </div>
          <div
            v-else
            role="button"
            tabindex="0"
            class="file-browser-list-view__entry"
            :class="{
              'file-browser-list-view__entry--dir': row.entry.is_dir,
              'file-browser-list-view__entry--file': row.entry.is_file,
              'file-browser-list-view__entry--hidden': row.entry.is_hidden,
            }"
            :style="row.entryStyle"
            :data-entry-path="row.entry.path"
            :data-entry-key="getFileBrowserEntryKey(row.entry)"
            :data-selected="row.isSelected || undefined"
            :data-in-clipboard="row.isInClipboard || undefined"
            :data-clipboard-type="row.clipboardType"
            :data-link-status="row.entry.link_status || undefined"
            :data-drop-target="row.entry.is_dir || undefined"
            @mousedown="ctx.onEntryMouseDown(row.entry, $event)"
            @mouseup="ctx.onEntryMouseUp(row.entry, $event)"
            @focus="ctx.handleEntryFocus(row.entry, $event)"
            @contextmenu="ctx.handleEntryContextMenu(row.entry)"
            @keydown="handleEntryKeydown($event, row.entry)"
          >
            <div class="file-browser-list-view__entry-name">
              <FileBrowserListEntryThumbnail
                v-if="showListThumbnails"
                :entry="row.entry"
              />
              <FileBrowserEntryIcon
                v-else
                :entry="row.entry"
                :size="18"
                class="file-browser-list-view__entry-icon"
                :class="{ 'file-browser-list-view__entry-icon--folder': row.entry.is_dir }"
              />
              <div class="file-browser-list-view__entry-name-content">
                <div class="file-browser-list-view__entry-name-row">
                  <FileBrowserInlineRenameInput
                    v-if="row.isInlineRenameTarget"
                    :entry="row.entry"
                  />
                  <span
                    v-else
                    class="file-browser-list-view__entry-text"
                  >{{ row.entry.name }}</span>
                  <span
                    v-if="columnVisibility.linkTarget && row.entry.link_target"
                    class="file-browser-list-view__entry-link-target"
                  >
                    <LinkIcon
                      :size="11"
                      class="file-browser-list-view__entry-link-target-icon"
                    />
                    <span
                      v-if="row.entry.link_type"
                      class="file-browser-list-view__entry-link-target-type"
                    >
                      {{ row.linkTargetKindLabel }}:
                    </span>
                    <span class="file-browser-list-view__entry-link-target-text">
                      {{ row.entry.link_target }}
                    </span>
                  </span>
                </div>
                <span
                  v-if="row.entryDescription"
                  class="file-browser-list-view__entry-description"
                >{{ row.entryDescription }}</span>
              </div>
            </div>
            <FileBrowserListViewColumnCell
              v-for="column in visibleOptionalListColumns"
              :key="column.id"
              :column-id="getOptionalColumnId(column)"
              :row="row"
              :available-tags="availableTags"
              @toggle-tag="handleToggleEntryTag"
              @create-tag="handleCreateEntryTag"
              @rename-tag="renameTag"
              @update-tag-color="updateTagColor"
              @reorder-tags="setTags"
              @tags-open-change="handleEntryTagsOpenChange"
              @open-tag-selector="openEntryTagSelector"
            />
          </div>
        </template>
        <!-- eslint-enable vue/no-useless-template-attributes -->
      </div>
    </div>
  </div>
</template>

<style scoped>
.file-browser-list-view {
  display: flex;
  flex: 1;
  flex-direction: column;
}

.file-browser-list-view__column-width-sizer {
  display: grid;
  overflow: hidden;
  width: max-content;
  min-width: 100%;
  height: 0;
  padding: 0 var(--file-browser-list-row-padding-x);
  border: 0;
  margin: 0;
  column-gap: var(--file-browser-list-column-gap);
  grid-template-columns: var(--file-browser-list-columns);
  padding-inline-end: calc(var(--file-browser-list-row-padding-x) + var(--file-browser-list-columns-button-width));
  pointer-events: none;
  visibility: hidden;
}

.file-browser-list-view__list {
  position: relative;
  display: flex;
  flex-direction: column;
}

.file-browser-list-view__virtual-window {
  position: absolute;
  display: flex;
  flex-direction: column;
  inset-inline: 0;
  will-change: transform;
}

.file-browser-list-view__list--animate {
  animation: sigma-ui-fade-in 0.2s ease-out;
}

/*
 * FORK-MODIFICATION: 列表视图的分区标题行。
 * 高度由虚拟行内联给出（40px = 上下各 2px padding + 36px 的段头 bar），
 * 这里必须显式 min-height: 0 —— 否则会继承条目行的
 * --navigator-list-view-entry-height（64px），把区隔行撑高，
 * 与虚拟模型算出的行高对不上，滚动就会错位。
 */

.file-browser-list-view__section {
  position: relative;
  display: block;
  overflow: hidden;
  width: 100%;
  min-height: 0;
  box-sizing: border-box;
  flex: none;
  padding: 2px var(--file-browser-list-row-padding-x);
  border: none;
  margin: 0;
  background: transparent;
  contain: layout paint style;
}

.file-browser-list-view__entry {
  position: relative;
  display: grid;
  width: max-content;
  min-width: 100%;
  min-height: var(--navigator-list-view-entry-height);
  padding: var(--file-browser-list-row-padding-y) var(--file-browser-list-row-padding-x);
  border: none;
  border-bottom: 1px solid hsl(var(--border) / 50%);
  background: transparent;
  color: hsl(var(--foreground));
  column-gap: var(--file-browser-list-column-gap);
  contain: layout paint style;
  cursor: default;
  font-size: calc(13px + var(--font-size-offset, 0px));
  grid-template-columns: var(--file-browser-list-columns);
  padding-inline-end: calc(var(--file-browser-list-row-padding-x) + var(--file-browser-list-columns-button-width));
  scroll-margin-top: var(--file-browser-list-header-height);
  text-align: start;
  user-select: none;
}

/* FORK-MODIFICATION 2026-10-30（任务 4）：目录行 / 文件行底色区隔。
   颜色走 token：AFM 主题在 afm-themes.ts 给值，经典主题在 vars.css 给值。
   规则紧跟在基础规则之后，源序天然胜出，不需要额外提高权重。 */

.file-browser-list-view__entry--dir {
  background-color: hsl(var(--row-dir-bg));
}

.file-browser-list-view__entry--file {
  background-color: hsl(var(--row-file-bg));
}

.file-browser-list-view__entry:focus-visible {
  outline: none;
}

.file-browser-list-view__entry--hidden {
  opacity: 0.5;
}

.file-browser-list-view__entry[data-link-status="broken"] .file-browser-list-view__entry-icon,
.file-browser-list-view__entry[data-link-status="broken"] .file-browser-list-view__entry-text {
  color: hsl(var(--dangerous));
}

.file-browser-list-view__entry[data-link-status="broken"] .file-browser-list-view__entry-text {
  text-decoration: line-through;
  text-decoration-color: hsl(var(--dangerous) / 70%);
  text-decoration-thickness: 1px;
}

.file-browser-list-view__entry-name {
  position: relative;
  z-index: 1;
  display: flex;
  overflow: hidden;
  align-items: center;
  gap: 10px;
}

.file-browser-list-view__entry-icon {
  flex-shrink: 0;
  color: hsl(var(--muted-foreground));
}

.file-browser-list-view__entry-icon--folder {
  color: hsl(var(--primary));
}

.file-browser-list-view__entry-name-content {
  display: flex;
  overflow: hidden;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 2px;
}

.file-browser-list-view__entry-name-row {
  display: flex;
  overflow: hidden;
  min-width: 0;
  align-items: baseline;
  gap: 8px;
}

.file-browser-list-view__entry-text {
  overflow: hidden;
  min-width: 0;
  flex-shrink: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-browser-list-view__entry-description,
.file-browser-list-view__entry-link-target {
  overflow: hidden;
  color: hsl(var(--muted-foreground));
  font-size: calc(11px + var(--font-size-offset, 0px));
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-browser-list-view__entry-link-target {
  display: inline-flex;
  min-width: 0;
  flex: 1;
  align-items: center;
  gap: 4px;
  opacity: 0.85;
}

.file-browser-list-view__entry-link-target-icon {
  flex-shrink: 0;
}

.file-browser-list-view__entry-link-target-type {
  flex-shrink: 0;
  font-weight: 500;
}

.file-browser-list-view__entry-link-target-text {
  overflow: hidden;
  min-width: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-browser-list-view__entry-link-target-skeleton {
  width: 180px;
  height: 10px;
}

.file-browser-list-view__metadata-skeleton {
  width: 42px;
  height: 10px;
}

.file-browser-list-view__column-value {
  overflow: hidden;
  min-width: 42px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-browser-list-view__entry-kind,
.file-browser-list-view__entry-links,
.file-browser-list-view__entry-linkStatus,
.file-browser-list-view__entry-items,
.file-browser-list-view__entry-size,
.file-browser-list-view__entry-availableSpace,
.file-browser-list-view__entry-modified,
.file-browser-list-view__entry-created,
.file-browser-list-view__entry-tags {
  position: relative;
  z-index: 1;
  overflow: hidden;
  color: hsl(var(--muted-foreground));
  font-size: calc(12px + var(--font-size-offset, 0px));
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* FORK-MODIFICATION: 反馈 4（2026-10-15）——这几列改成垂直居中。
   根因：`.file-browser-list-view__entry` 是 grid 容器，子项默认被拉伸到整行高度，
   而这四个类当时只是普通 span（上面那条共享规则只给了颜色/字号/省略号，
   没有 display:flex），文字就贴在格子的顶部。名称 / 大小 / 标签 / 链接数
   之所以是居中的，是因为它们各自有 display:flex + align-items:center。
   日期列内部那个 __date-hover 是 inline-grid 且 primary/absolute 都是
   place-self:start，但它的盒子高度只有一行文字，所以把外层居中即可。 */

/* FORK-MODIFICATION 2026-11-24（用户指出）：「可用空间」列的文字贴在格子顶部，
   和其它列不齐。根因同上 —— 这一列**整列都没有任何 CSS 规则**（既没有
   display:flex + align-items:center，也没有上面那条共享的字号/颜色/省略号规则），
   所以它是唯一一个普通 span 子项，被 grid 拉伸后文字就顶在上面。
   这里把它补进居中分组和共享排版分组，与其它列对齐。 */

.file-browser-list-view__entry-kind,
.file-browser-list-view__entry-items,
.file-browser-list-view__entry-availableSpace,
.file-browser-list-view__entry-modified,
.file-browser-list-view__entry-created {
  display: flex;
  align-items: center;
}

.file-browser-list-view__entry-tags {
  display: flex;
  align-items: center;
}

.file-browser-list-view__entry-tags :deep(.tag-selector__trigger) {
  min-width: 0;
  max-width: 100%;
  height: 100%;
  border: none;
}

.file-browser-list-view__entry-tags :deep(.tag-selector__label) {
  display: none;
}

.file-browser-list-view__entry-tags :deep(.file-browser-list-view__entry-tags-static) {
  display: flex;
  overflow: hidden;
  width: 100%;
  min-width: 0;
  height: 100%;
  align-items: center;
  padding: 0;
  border: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
  gap: 4px;
}

.file-browser-list-view__entry-tags :deep(.file-browser-list-view__entry-tags-empty) {
  color: hsl(var(--muted-foreground));
}

.file-browser-list-view__entry-size {
  display: flex;
  align-items: center;
  gap: 6px;
}

.file-browser-list-view__entry-links,
.file-browser-list-view__entry-linkStatus {
  display: flex;
  align-items: center;
}

.file-browser-list-view__entry-links .file-browser-list-view__column-value,
.file-browser-list-view__entry-linkStatus .file-browser-list-view__column-value {
  flex: 1;
}

.file-browser-list-view__size-skeleton {
  width: 50px;
  height: 12px;
}

:deep(.file-browser-list-view__date-hover) {
  display: inline-block;
  max-width: 100%;
  vertical-align: bottom;
}

:deep(.file-browser-list-view__date-hover--relative) {
  display: inline-grid;
  cursor: default;
  grid-template-columns: max-content;
  grid-template-rows: max-content;
}

:deep(.file-browser-list-view__date-hover-primary),
:deep(.file-browser-list-view__date-hover-absolute) {
  grid-area: 1 / 1;
  place-self: start;
  pointer-events: none;
  transition: opacity 0.22s ease-out;
}

:deep(.file-browser-list-view__date-hover-primary) {
  opacity: 1;
}

:deep(.file-browser-list-view__date-hover-absolute) {
  opacity: 0;
}

:deep(.file-browser-list-view__date-hover--relative:hover .file-browser-list-view__date-hover-primary) {
  opacity: 0;
}

:deep(.file-browser-list-view__date-hover--relative:hover .file-browser-list-view__date-hover-absolute) {
  opacity: 1;
}

.file-browser-list-view__entry::before,
.file-browser-list-view__entry::after {
  position: absolute;
  z-index: 0;
  content: "";
  inset: 0;
  pointer-events: none;
}

/*
 * FORK-MODIFICATION 2026-10-30：列表视图的彩色左边条。
 * 复用已有的 inset 通道；颜色由主题层通过 --entry-accent 灌进来，
 * 跃动活力下与网格视图共用同一组四色循环色（见 src/styles/afm-themes.css）。
 * --entry-accent 没定义时整条声明失效，退化成「没有左边条」，
 * 所以暖纸两套与经典两套完全不受影响。
 * 选中态 / 剪贴板态的规则排在这条之后、特异性相同 —— 状态优先，类型色让位。
 */

.file-browser-list-view__entry::before {
  box-shadow: inset 3px 0 0 0 hsl(var(--entry-accent));
  opacity: 1;
}

.file-browser-list-view__entry[data-selected]::before {
  background-color: hsl(var(--primary) / 12%);
  box-shadow: inset 0 0 0 1px hsl(var(--primary) / 40%);
  opacity: 1;
}

.file-browser-list-view__entry[data-in-clipboard][data-clipboard-type="copy"]::before {
  background-color: hsl(var(--success) / 6%);
  box-shadow: inset 0 0 0 1px hsl(var(--success) / 30%), inset 3px 0 0 0 hsl(var(--success) / 50%);
  opacity: 1;
}

.file-browser-list-view__entry[data-in-clipboard][data-clipboard-type="move"]::before {
  background-color: hsl(var(--dangerous) / 6%);
  box-shadow: inset 0 0 0 1px hsl(var(--dangerous) / 30%), inset 3px 0 0 0 hsl(var(--dangerous) / 50%);
  opacity: 1;
}

.file-browser-list-view__entry[data-selected][data-in-clipboard][data-clipboard-type="copy"]::before {
  background-color: hsl(var(--success) / 10%);
  box-shadow: inset 0 0 0 1px hsl(var(--success) / 50%), inset 3px 0 0 0 hsl(var(--success) / 70%);
  opacity: 1;
}

.file-browser-list-view__entry[data-selected][data-in-clipboard][data-clipboard-type="move"]::before {
  background-color: hsl(var(--dangerous) / 10%);
  box-shadow: inset 0 0 0 1px hsl(var(--dangerous) / 50%), inset 3px 0 0 0 hsl(var(--dangerous) / 70%);
  opacity: 1;
}

.file-browser-list-view__entry[data-selected][data-in-clipboard][data-clipboard-type="move"] .file-browser-list-view__entry-text,
.file-browser-list-view__entry[data-selected][data-in-clipboard][data-clipboard-type="move"] .file-browser-list-view__entry-items,
.file-browser-list-view__entry[data-selected][data-in-clipboard][data-clipboard-type="move"] .file-browser-list-view__entry-kind,
.file-browser-list-view__entry[data-selected][data-in-clipboard][data-clipboard-type="move"] .file-browser-list-view__entry-links,
.file-browser-list-view__entry[data-selected][data-in-clipboard][data-clipboard-type="move"] .file-browser-list-view__entry-size,
.file-browser-list-view__entry[data-selected][data-in-clipboard][data-clipboard-type="move"] .file-browser-list-view__entry-modified,
.file-browser-list-view__entry[data-selected][data-in-clipboard][data-clipboard-type="move"] .file-browser-list-view__entry-created,
.file-browser-list-view__entry[data-selected][data-in-clipboard][data-clipboard-type="move"] .file-browser-list-view__entry-linkStatus,
.file-browser-list-view__entry[data-selected][data-in-clipboard][data-clipboard-type="move"] .file-browser-list-view__entry-tags,
.file-browser-list-view__entry[data-selected][data-in-clipboard][data-clipboard-type="move"] .file-browser-list-view__entry-tags-static,
.file-browser-list-view__entry[data-selected][data-in-clipboard][data-clipboard-type="move"] .file-browser-list-view__entry-tags :deep(.tag-selector__trigger) {
  color: hsl(var(--dangerous));
}

.file-browser-list-view__entry[data-in-clipboard][data-clipboard-type="copy"] .file-browser-list-view__entry-text,
.file-browser-list-view__entry[data-in-clipboard][data-clipboard-type="copy"] .file-browser-list-view__entry-items,
.file-browser-list-view__entry[data-in-clipboard][data-clipboard-type="copy"] .file-browser-list-view__entry-size,
.file-browser-list-view__entry[data-in-clipboard][data-clipboard-type="copy"] .file-browser-list-view__entry-modified,
.file-browser-list-view__entry[data-in-clipboard][data-clipboard-type="copy"] .file-browser-list-view__entry-created,
.file-browser-list-view__entry[data-in-clipboard][data-clipboard-type="copy"] .file-browser-list-view__entry-tags,
.file-browser-list-view__entry[data-in-clipboard][data-clipboard-type="copy"] .file-browser-list-view__entry-tags-static,
.file-browser-list-view__entry[data-in-clipboard][data-clipboard-type="copy"] .file-browser-list-view__entry-tags :deep(.tag-selector__trigger) {
  color: hsl(var(--success));
}

.file-browser-list-view__entry[data-in-clipboard][data-clipboard-type="move"] .file-browser-list-view__entry-text,
.file-browser-list-view__entry[data-in-clipboard][data-clipboard-type="move"] .file-browser-list-view__entry-items,
.file-browser-list-view__entry[data-in-clipboard][data-clipboard-type="move"] .file-browser-list-view__entry-size,
.file-browser-list-view__entry[data-in-clipboard][data-clipboard-type="move"] .file-browser-list-view__entry-modified,
.file-browser-list-view__entry[data-in-clipboard][data-clipboard-type="move"] .file-browser-list-view__entry-created,
.file-browser-list-view__entry[data-in-clipboard][data-clipboard-type="move"] .file-browser-list-view__entry-tags,
.file-browser-list-view__entry[data-in-clipboard][data-clipboard-type="move"] .file-browser-list-view__entry-tags-static,
.file-browser-list-view__entry[data-in-clipboard][data-clipboard-type="move"] .file-browser-list-view__entry-tags :deep(.tag-selector__trigger) {
  color: hsl(var(--dangerous));
}

.file-browser-list-view__entry::after {
  background-color: hsl(var(--foreground) / 5%);
  opacity: 0;
  transition: opacity var(--hover-transition-duration-out) var(--hover-transition-easing-out);
}

.file-browser-list-view__entry:hover::after {
  opacity: 1;
  transition: opacity var(--hover-transition-duration-in);
}

.file-browser-list-view__entry[data-drag-over]::after {
  background-color: var(--drop-target-background);
  opacity: 1;
  outline: var(--drop-target-outline);
  outline-offset: var(--drop-target-outline-offset);
  transition: opacity var(--hover-transition-duration-in);
}

@media (prefers-reduced-motion: reduce) {
  :deep(.file-browser-list-view__date-hover-primary),
  :deep(.file-browser-list-view__date-hover-absolute) {
    transition-duration: 0.01ms;
  }
}

.file-browser-list-view__header-size--with-info {
  display: flex;
  align-items: center;
  cursor: help;
  gap: 4px;
}

</style>
