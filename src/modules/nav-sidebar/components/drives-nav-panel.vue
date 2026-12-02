<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<script setup lang="ts">
/**
 * 侧栏「驱动器」悬停面板（2026-12-02）。
 *
 * FORK-MODIFICATION: 用户口径 —— 侧栏原先在底部挂着**一列**盘符按钮，
 * 现在合并成**一颗**驱动器图标，鼠标悬停才展开所有分区。
 *
 * 这块面板就是那颗图标的落点：列出全部驱动器，点一行就在导航器里打开。
 * 键盘行为与快速访问 / 远程面板一致（复用 use-nav-panel-keyboard）。
 */
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { HardDriveIcon, NetworkIcon, UsbIcon } from '@lucide/vue';
import {
  openNavigatorPath,
  openNavigatorPathInNewTab,
} from '@/utils/open-navigator-directory';
import { getDriveShortLabel, stripDriveLetterSuffix } from '@/utils/drive-short-label';
import UbuntuWslIcon from '@/components/icons/ubuntu-wsl-icon.vue';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { DriveInfo } from '@/types/drive-info';
import { useNavPanelKeyboard } from '../composables/use-nav-panel-keyboard';

const props = defineProps<{
  drives: DriveInfo[];
}>();

const emit = defineEmits<{
  /** Escape / 左方向键：关闭面板。 */
  close: [];
}>();

const { t } = useI18n();
const router = useRouter();

const { panelRef, handlePanelKeydown } = useNavPanelKeyboard({
  panelId: 'drives',
  onClose: () => emit('close'),
});

const driveCount = computed(() => props.drives.length);

function getDriveIcon(drive: {
  drive_type: string;
  is_removable: boolean;
}) {
  if (drive.drive_type === 'Network') {
    return NetworkIcon;
  }

  return drive.is_removable ? UsbIcon : HardDriveIcon;
}

/**
 * 分区显示名。
 *
 * 图标后面已经显示了盘符字母（getDriveShortLabel），名称尾部的 `(C:)` 再带一遍
 * 就是重复 ⇒ 展示层把它削掉。名称为空时退回挂载点。
 */
function getDriveDisplayName(drive: {
  name: string;
  mount_point: string;
}): string {
  return stripDriveLetterSuffix(drive.name) || drive.mount_point;
}

function openDrive(path: string) {
  openNavigatorPath(router, path);
}

/** 中键：在新标签页打开（与原先侧栏盘符按钮的行为一致）。 */
function handleDriveMouseDown(event: MouseEvent, path: string) {
  if (event.button !== 1) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  openNavigatorPathInNewTab(router, path);
}
</script>

<template>
  <div
    ref="panelRef"
    class="drives-nav-panel"
    data-nav-panel="drives"
    tabindex="-1"
    @keydown="handlePanelKeydown"
  >
    <div class="drives-nav-panel__header">
      <span>{{ t('drives') }}</span>
      <span class="drives-nav-panel__count">{{ driveCount }}</span>
    </div>

    <ScrollArea class="drives-nav-panel__scroll">
      <div class="drives-nav-panel__content">
        <button
          v-for="drive in props.drives"
          :key="drive.path"
          type="button"
          class="drives-nav-panel__row"
          data-nav-panel-row
          :data-nav-row-key="drive.path"
          @click="openDrive(drive.path)"
          @mousedown="handleDriveMouseDown($event, drive.path)"
        >
          <span class="drives-nav-panel__icon">
            <UbuntuWslIcon
              v-if="drive.drive_type === 'WSL'"
              :size="16"
            />
            <component
              v-else
              :is="getDriveIcon(drive)"
              :size="16"
            />
          </span>
          <span class="drives-nav-panel__label">{{ getDriveShortLabel(drive.mount_point) }}</span>
          <span class="drives-nav-panel__path">{{ getDriveDisplayName(drive) }}</span>
        </button>

        <div
          v-if="driveCount === 0"
          class="drives-nav-panel__empty"
        >
          {{ t('drivesEmpty') }}
        </div>
      </div>
    </ScrollArea>
  </div>
</template>

<style scoped>
.drives-nav-panel {
  display: flex;
  width: 260px;
  flex-direction: column;
  gap: 4px;
  outline: none;
}

.drives-nav-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 8px;
  color: hsl(var(--muted-foreground));
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.drives-nav-panel__count {
  font-variant-numeric: tabular-nums;
}

.drives-nav-panel__scroll {
  max-height: 320px;
}

.drives-nav-panel__content {
  display: flex;
  flex-direction: column;
  padding: 0 4px 4px;
  gap: 2px;
}

.drives-nav-panel__row {
  display: flex;
  width: 100%;
  align-items: center;
  padding: 6px 8px;
  border: none;
  border-radius: var(--radius-sm);
  background-color: transparent;
  color: hsl(var(--foreground));
  cursor: pointer;
  gap: 8px;
  text-align: left;
}

.drives-nav-panel__row:hover,
.drives-nav-panel__row:focus-visible {
  background-color: hsl(var(--foreground) / 5%);
  outline: none;
}

.drives-nav-panel__icon {
  display: flex;
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  color: hsl(var(--muted-foreground));
}

.drives-nav-panel__label {
  flex-shrink: 0;
  font-size: 13px;
  font-weight: 600;
}

.drives-nav-panel__path {
  overflow: hidden;
  color: hsl(var(--muted-foreground));
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.drives-nav-panel__empty {
  padding: 12px 8px;
  color: hsl(var(--muted-foreground));
  font-size: 12px;
  text-align: center;
}
</style>
