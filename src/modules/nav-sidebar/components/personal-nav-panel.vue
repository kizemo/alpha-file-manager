<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
  左侧导航栏「个人资料」按钮的悬停面板（2026-12-02）。

  用户口径：快速访问图标**下方**再加一颗「个人资料」图标，悬停显示个人资料
  文件夹（首页 / 图片 / 视频 / 下载 / 桌面 …），并且：
    - **拖拽可以改顺序**（每行左侧一颗拖拽手柄）；
    - **右键可以设置指向**（改这个文件夹指到哪）。

  本文件只负责**面板本体**（图标与侧栏接线由主会话负责）：
    - 数据源：`useUserDirectories()` 的 `userDirectories`（排序已由那个
      composable 按 `userSettings.userDirectoryOrder` 套好）；
    - 点一行 → 在导航器里打开该目录；
    - 拖完 → `userSettingsStore.set('userDirectoryOrder', nextOrder)`；
    - 右键「设置指向」→ 抛 `edit-target` 给外层。

  ⚠️ 这里**绝对不能**挂 `UserDirectoryEditorDialog`：面板在 hover 的
  TooltipContent 里，鼠标一移开就被卸载，挂在它里面的弹窗会跟着一起消失。
  编辑弹窗由 nav-sidebar.vue 那一层挂。
-->

<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { GripVerticalIcon } from '@lucide/vue';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';
import { SortableList } from '@/components/sortable-list';
import { useUserSettingsStore } from '@/stores/storage/user-settings';
import { openNavigatorNavigablePath } from '@/utils/open-navigator-directory';
import {
  getIconComponent,
  useUserDirectories,
  type UserDirectory,
} from '@/modules/home/composables/use-user-directories';
import { useNavPanelKeyboard } from '../composables/use-nav-panel-keyboard';

const emit = defineEmits<{
  /** Escape / 左方向键：关闭面板。 */
  'close': [];
  /** 右键菜单「设置指向」：把这一项抛给外层去开编辑弹窗。 */
  'edit-target': [directory: UserDirectory];
  /**
   * 右键菜单开合状态上报（2026-12-03）。
   *
   * 菜单内容用 ContextMenuPortal 渲染到 document.body，**不在**本面板
   * （TooltipContent）的 DOM 子树里。鼠标从面板移到「设置指向」上时，
   * Tooltip 的 hoverable grace area 判「指针已离开」→ 面板被卸载 →
   * 挂在面板里的右键菜单连同一起消失，「设置指向」就点不到了。
   * 外层（nav-sidebar.vue）拿这个信号把面板「钉住」。
   */
  'context-menu-open-change': [open: boolean];
}>();

/** 当前打开的右键菜单条目 id（同一时刻最多一个）。 */
const openContextMenuIds = ref<Set<string>>(new Set());

function handleContextMenuOpenChange(id: string, open: boolean): void {
  const next = new Set(openContextMenuIds.value);

  if (open) {
    next.add(id);
  }
  else {
    next.delete(id);
  }

  openContextMenuIds.value = next;
  emit('context-menu-open-change', next.size > 0);
}

// 面板被卸载时（Tooltip 关掉）一定要把「菜单还开着」这个状态收回去，
// 否则外层会一直把面板钉住，再也关不掉。
onBeforeUnmount(() => {
  if (openContextMenuIds.value.size > 0) {
    emit('context-menu-open-change', false);
  }
});

const { t } = useI18n();
const router = useRouter();
const userSettingsStore = useUserSettingsStore();
const { userDirectories } = useUserDirectories();

// FORK-MODIFICATION 2026-12-02：键盘导航复用通用 composable，
// 行为与「快速访问」「远程」两个面板完全一致（↑/↓ 换行、Home/End 跳首尾、
// Enter 打开、Escape/← 关闭）。
const { panelRef, handlePanelKeydown, restoreActiveRow } = useNavPanelKeyboard({
  panelId: 'personal',
  onClose: () => emit('close'),
});

/** SortableList 的行标识：个人资料文件夹的 id。 */
function getDirectoryKey(directory: UserDirectory): string {
  return directory.id;
}

/** 显示名：自定义标题 > 内置标题（走 i18n）> id。 */
function getDirectoryTitle(directory: UserDirectory): string {
  if (directory.customTitle) {
    return directory.customTitle;
  }

  if (directory.titleKey) {
    return t(directory.titleKey);
  }

  return directory.id;
}

/** 点一行：在导航器里打开这个目录。 */
function openDirectory(directory: UserDirectory) {
  openNavigatorNavigablePath(router, directory.path, false);
}

/**
 * 拖拽换序 → 落库。
 *
 * 落的是**全部可见条目**的 id 顺序（不只是内置那 7 个），
 * 新建的个人资料文件夹一起排。
 */
function handleReorder(nextItems: UserDirectory[]) {
  userSettingsStore.set('userDirectoryOrder', nextItems.map(item => item.id));
}
</script>

<template>
  <div
    ref="panelRef"
    class="personal-nav-panel"
    data-nav-panel="personal"
    tabindex="-1"
    @focus="restoreActiveRow"
    @keydown="handlePanelKeydown"
  >
    <div class="personal-nav-panel__header">
      <span class="personal-nav-panel__title">{{ t('personalProfile') }}</span>
    </div>

    <p
      v-if="userDirectories.length === 0"
      class="personal-nav-panel__empty"
    >
      {{ t('personalProfileEmpty') }}
    </p>

    <SortableList
      v-else
      class="personal-nav-panel__list"
      :items="userDirectories"
      :get-key="getDirectoryKey"
      handle-selector=".personal-nav-panel__drag-handle"
      @set="handleReorder"
    >
      <template #item="{ item: directory }">
        <ContextMenu @update:open="handleContextMenuOpenChange(directory.id, $event)">
          <ContextMenuTrigger as-child>
            <div class="personal-nav-panel__entry">
              <!-- FORK-MODIFICATION 2026-12-02：拖拽手柄。
                   必须真实可抓（cursor: grab + touch-action: none），
                   否则 SortableList 认不出 pointerdown 落在手柄上。
                   它是行的**兄弟**而不是嵌在行按钮里 ——
                   button 套 button 是无效 HTML，外层的 click 也会一起触发。 -->
              <button
                type="button"
                class="personal-nav-panel__drag-handle"
                aria-hidden="true"
                tabindex="-1"
                @click.stop
              >
                <GripVerticalIcon :size="14" />
              </button>
              <button
                type="button"
                class="personal-nav-panel__row"
                data-nav-panel-row="personal"
                :data-nav-row-key="directory.id"
                @click="openDirectory(directory)"
              >
                <component
                  :is="getIconComponent(directory.customIconName ?? directory.iconName)"
                  :size="14"
                  class="personal-nav-panel__icon"
                />
                <span class="personal-nav-panel__text">
                  <span class="personal-nav-panel__name">{{ getDirectoryTitle(directory) }}</span>
                  <span class="personal-nav-panel__path">{{ directory.path }}</span>
                </span>
              </button>
            </div>
          </ContextMenuTrigger>
          <ContextMenuContent class="personal-nav-panel__context-menu">
            <ContextMenuItem @select="emit('edit-target', directory)">
              {{ t('personalProfileSetTarget') }}
            </ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
      </template>
    </SortableList>
  </div>
</template>

<style scoped>
/* FORK-MODIFICATION: 2026-12-03 —— 用户口径：「名称 + 路径」并到同一行，
   菜单加宽、且不要出现纵向滚动条。
   宽度 240px → 320px；固定 max-height 与 overflow-y: auto 一起去掉 ——
   条目改成一行之后高度自然够用，留着滚动条反而是用户明确不要的东西。 */

.personal-nav-panel {
  display: flex;
  width: 320px;
  flex-direction: column;
  gap: 2px;
}

.personal-nav-panel__header {
  display: flex;
  align-items: center;
  padding: 4px 8px;
}

.personal-nav-panel__title {
  color: hsl(var(--muted-foreground));
  font-size: 0.7rem;
  font-weight: 500;
}

.personal-nav-panel__empty {
  padding: 2px 8px 6px;
  margin: 0;
  color: hsl(var(--muted-foreground));
  font-size: 0.8rem;
}

.personal-nav-panel__entry {
  display: flex;
  width: 100%;
  align-items: center;
  border-radius: var(--radius-sm);
  gap: 2px;
}

.personal-nav-panel__entry:hover {
  background-color: hsl(var(--foreground) / 5%);
}

/* FORK-MODIFICATION 2026-12-02：拖拽手柄（与快速访问面板的手柄同一套做法）。 */
.personal-nav-panel__drag-handle {
  display: inline-flex;
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: hsl(var(--muted-foreground));
  cursor: grab;
  touch-action: none;
}

.personal-nav-panel__drag-handle:hover {
  background-color: hsl(var(--muted) / 40%);
  color: hsl(var(--foreground));
}

.personal-nav-panel__drag-handle:active {
  cursor: grabbing;
}

.personal-nav-panel__row {
  display: flex;
  min-width: 0;
  flex: 1;
  align-items: center;
  padding: 6px 8px;
  border: none;
  border-radius: var(--radius-sm);
  background: none;
  color: hsl(var(--foreground));
  cursor: pointer;
  gap: 8px;
  text-align: start;
}

.personal-nav-panel__icon {
  flex-shrink: 0;
  color: hsl(var(--icon));
}

/* FORK-MODIFICATION: 2026-12-03 —— 「名称 + 路径」改成**同一行**（如「视频」+「F:/视频」）。 */
.personal-nav-panel__text {
  display: flex;
  min-width: 0;
  flex: 1;
  align-items: baseline;
  gap: 8px;
}

.personal-nav-panel__name {
  overflow: hidden;
  max-width: 45%;
  flex-shrink: 0;
  color: hsl(var(--foreground));
  font-size: 0.8125rem;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.personal-nav-panel__path {
  overflow: hidden;
  min-width: 0;
  flex: 1;
  color: hsl(var(--muted-foreground));
  font-size: 0.7rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
