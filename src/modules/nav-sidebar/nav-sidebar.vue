<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<script setup lang="ts">
import { computed, provide, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { BlocksIcon, CloudIcon, HardDriveIcon, UserIcon } from '@lucide/vue';
import { useAppStore } from '@/stores/runtime/app';
import { useAppWindowStore } from '@/stores/runtime/app-window';
import { useExtensionsStore } from '@/stores/runtime/extensions';
import {
  BUILTIN_NAVIGATION_PAGE_SHORTCUTS,
  useShortcutsStore,
} from '@/stores/runtime/shortcuts';
import { useUserSettingsStore } from '@/stores/storage/user-settings';
import { useWorkspacesStore } from '@/stores/storage/workspaces';
import { useDrives } from '@/modules/home/composables';
import { getLucideIcon } from '@/utils/lucide-icons';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { ContextMenuShortcut } from '@/components/ui/context-menu';
import { CONTEXT_MENU_OPEN_COUNT_KEY } from '@/components/dir-entry-interactive';
import { formatKeybindingKeys } from '@/modules/extensions/api';
import QuickAccessPanel from './components/quick-access-panel.vue';
// FORK-MODIFICATION: 批次 58 —— 收藏编辑弹窗挂在**侧栏这一层**，不挂在 panel 里。
// 原因：panel 整体在一个 hover 驱动的 TooltipContent 里，鼠标一移开就会被卸载，
// 挂在它里面的弹窗会跟着一起消失。
import FavoriteEditDialog from '@/components/favorite-edit-dialog.vue';
import type { FavoriteItem } from '@/types/user-stats';
import RemoteNavPanel from './components/remote-nav-panel.vue';
import DrivesNavPanel from './components/drives-nav-panel.vue';
import PersonalNavPanel from './components/personal-nav-panel.vue';
import UserDirectoryEditorDialog from '@/modules/home/components/user-directory-editor-dialog.vue';
import {
  useUserDirectories,
  type UserDirectory,
} from '@/modules/home/composables/use-user-directories';
import {
  editRemoteConnection,
  openRemoteConnection,
} from '@/modules/remote/utils/open-remote-connection';
import { openSettingsTab } from '@/modules/settings/utils/open-settings';
import { useRemoteConnectionsStore } from '@/stores/storage/remote-connections';
import type { RemoteConnection, RemoteProtocol } from '@/types/remote';
import { useTextDirection } from '@/composables/use-text-direction';
// FORK-MODIFICATION: 批次 97 —— 面板 id（快速访问 / 远程），键盘导航时用来对号入座。
import type { NavSidebarPanelId } from './composables/use-nav-sidebar-panel-state';

const router = useRouter();
const appStore = useAppStore();
const appWindowStore = useAppWindowStore();
const extensionsStore = useExtensionsStore();
const shortcutsStore = useShortcutsStore();
const userSettingsStore = useUserSettingsStore();
const workspacesStore = useWorkspacesStore();
const remoteConnectionsStore = useRemoteConnectionsStore();
const { drives } = useDrives();
const { inlineEndSide } = useTextDirection();
const { t } = useI18n();

/*
 * FORK-MODIFICATION 2026-12-02（用户侧栏调整）——
 * 「添加网络驱动器」对话框不再挂在侧栏。
 *
 * 用户口径：网络驱动器的设置页并进「远程连接设置」，作为**第三个标签页**；
 * 侧栏上原来那颗独立的「网络驱动器」图标也取消，入口并进远程连接悬停面板。
 */

const quickAccessOnHover = computed(() => userSettingsStore.userSettings.quickAccessOnHover);
// 全屏时侧栏头部不该是拖拽区 —— 全屏没有标题栏可拖。
const windowDragRegion = computed(() => (appWindowStore.isMainWindowFullscreen ? 'false' : ''));

const quickAccessContextMenuOpenCount = ref(0);
provide(CONTEXT_MENU_OPEN_COUNT_KEY, quickAccessContextMenuOpenCount);

const quickAccessHoverOpen = ref(false);
const quickAccessReorderOpen = ref(false);
// FORK-MODIFICATION: 批次 97 —— 键盘进入快速访问面板时鼠标并不在触发按钮上，
// hover 那个标志是 false；靠这个标志把面板「钉住」，否则焦点一离开按钮，
// Tooltip 就把面板收走（面板被卸载，键盘焦点也跟着没了）。
const quickAccessKeyboardOpen = ref(false);
const quickAccessTooltipOpen = computed(() =>
  quickAccessHoverOpen.value
  || quickAccessContextMenuOpenCount.value > 0
  || quickAccessReorderOpen.value
  || quickAccessKeyboardOpen.value,
);

// FORK-MODIFICATION: 批次 97 —— 面板用 Escape 关掉后要把焦点还给触发按钮，
// 但按钮一拿到焦点，Tooltip 会「顺便」再打开一次面板。记一个时间戳，
// 把这一次自动重开挡掉。
let ignoreTooltipReopenUntil = 0;

function handleQuickAccessTooltipOpenChange(value: boolean) {
  if (value && Date.now() < ignoreTooltipReopenUntil) {
    return;
  }

  quickAccessHoverOpen.value = value;
}

function handleQuickAccessReorderStart() {
  quickAccessReorderOpen.value = true;
}

function handleQuickAccessReorderEnd() {
  quickAccessHoverOpen.value = true;
  quickAccessReorderOpen.value = false;
}

/**
 * 打开收藏编辑弹窗（批次 58）。
 *
 * 弹窗挂在侧栏这一层而不是 panel 里 —— panel 在 hover Tooltip 内，
 * 鼠标移开就被卸载，挂在它里面的弹窗会跟着消失。
 */
const favoriteEditDialogOpen = ref(false);
const favoriteEditTarget = ref<FavoriteItem | null>(null);

function handleEditFavorite(item: FavoriteItem) {
  favoriteEditTarget.value = item;
  favoriteEditDialogOpen.value = true;
}

function isDashboardPage(item: { name?: unknown }) {
  return item.name === 'dashboard';
}

/**
 * 图标轨上的页面入口（用户 2026-12-02 侧栏调整）。
 *
 * 「设置」不再是图标轨中间的一颗，而是挪到侧栏**最底部**单独一块 ——
 * 它是低频入口，跟导航器、远程这些高频入口挤在同一列会抢注意力。
 * 「扩展功能」已经并进设置页的「拓展功能」分类，侧栏也不再有它的入口。
 *
 * 其余页面的顺序仍由 `routes` 数组决定，这里只做剔除，不重排。
 */
const railPages = computed(() => {
  return appStore.pages.filter(item => item.name !== 'settings' && item.name !== 'extensions');
});

/** 设置入口：单独渲染在侧栏最底部。 */
const settingsPage = computed(() => {
  return appStore.pages.find(item => item.name === 'settings');
});

function openSettingsPage() {
  const name = settingsPage.value?.name;

  if (typeof name === 'string') {
    router.push({ name });
  }
}

const sortedExtensionPages = computed(() => {
  return [...extensionsStore.sidebarPages].sort((a, b) => {
    const orderA = a.page.order ?? 0;
    const orderB = b.page.order ?? 0;
    return orderA - orderB;
  });
});

function isExtensionPageActive(pageId: string) {
  return router.currentRoute.value.name === 'extension-page'
    && router.currentRoute.value.params.fullPageId === pageId;
}

function openExtensionPage(pageId: string) {
  router.push({
    name: 'extension-page',
    params: { fullPageId: pageId },
  });
}

function getPageShortcutLabel(routeName: unknown): string {
  const shortcut = BUILTIN_NAVIGATION_PAGE_SHORTCUTS.find(
    item => item.routeName === routeName,
  );

  return shortcut ? shortcutsStore.getShortcutLabel(shortcut.id) : '';
}

function getExtensionPageShortcutLabel(pageId: string): string {
  const keybinding = extensionsStore.getSidebarPageKeybinding(pageId);
  return keybinding?.keys?.key ? formatKeybindingKeys(keybinding.keys) : '';
}

// ---------------------------------------------------------------------------
// 远程（2026-10-18）
//
// 面板是 hover 驱动的，开合状态自己管 —— 跟上面「仪表盘」那块同一个模式，
// 用 Tooltip 的受控 `:open` 而不是让它自己判断，鼠标从按钮移到面板上时
// 才不会闪一下。
// ---------------------------------------------------------------------------

const remotePanelOpen = ref(false);
// FORK-MODIFICATION: 批次 97 —— 同 quickAccessKeyboardOpen：键盘进入远程面板时
// 鼠标并不在触发按钮上，得把面板钉住，否则焦点一离开按钮面板就被收走。
const remoteKeyboardOpen = ref(false);
const remoteTooltipOpen = computed(() => remotePanelOpen.value || remoteKeyboardOpen.value);

function handleRemotePanelOpenChange(value: boolean) {
  if (value && Date.now() < ignoreTooltipReopenUntil) {
    return;
  }

  remotePanelOpen.value = value;
}

/** 关掉远程面板（鼠标路径与键盘路径都走这里，免得只关了一半）。 */
function closeRemotePanel() {
  remotePanelOpen.value = false;
  remoteKeyboardOpen.value = false;
}

async function openRemoteSettings() {
  closeRemotePanel();
  // 不能只 `router.push({ name: 'settings' })`：用户若已经停在设置页的别的分类上，
  // 点了这个入口会落在旧分类，看着像「按钮没反应」。仓库已有
  // `openSettingsTab`，它会先 setCurrentTab 再跳转。
  await openSettingsTab('remote');
}

/**
 * 连一个远程：切到导航器页，开一组标签页，左本地右远端。
 *
 * 判定与顺序都在 `openRemoteConnection` 里（抽出去是为了能测），
 * 这里只把 router / workspaces store 注入进去。**不在这里自己 if 一次**：
 * 判定逻辑在别处、也已被测过，这里再抄一遍就是两份真相。
 */
async function handleRemoteOpen(connection: RemoteConnection) {
  closeRemotePanel();
  await openRemoteConnection(connection, {
    navigateToNavigator: () => router.push({ name: 'navigator' }),
    openPanes: paths => workspacesStore.openNewTabGroupWithPaths(paths),
  });
}

/**
 * 从悬停面板直接进某条连接的编辑表单（用户 2026-10-18 要求）。
 */
async function handleRemoteEdit(connection: RemoteConnection) {
  closeRemotePanel();
  await editRemoteConnection(connection, {
    requestEdit: id => remoteConnectionsStore.requestRemoteEdit(id),
    openSettingsTab: tab => openSettingsTab(tab),
  });
}

/**
 * 「添加连接」入口（2026-11-08）。
 *
 * 需求来源：用户反馈「左侧导航里找不到添加百度网盘的入口」。
 *
 * 现在**只剩悬停面板这一个入口**：图标轨上那颗常驻的「+」按用户要求撤掉了
 * （2026-11-08）。面板里分成「网盘」「远程连接」两个分区，各自带一颗添加按钮，
 * 点哪颗就把新建请求的协议预置成对应的那个（网盘 → `baidu_pan`）。
 *
 * 入口只做两件事：往 store 里放一个**新建请求**（瞬态，消费即清空），
 * 再跳到设置页的远程分类 —— 表单与标签页由那一侧自己打开，
 * 这里不直接操纵设置页的内部状态（那是设置页自己的职责）。
 */
async function openRemoteCreate(protocol: RemoteProtocol) {
  closeRemotePanel();
  remoteConnectionsStore.requestRemoteCreate(protocol);
  await openSettingsTab('remote');
}

/**
 * 「网络驱动器」入口（2026-12-02）。
 *
 * 用户口径：网络驱动器的设置页并入「远程连接设置」，作为**第三个标签页**；
 * 侧栏上原来那颗独立的「网络驱动器」图标取消，入口并进远程连接悬停面板。
 *
 * 这里只做两件事：把「要落到哪个标签」告诉 store（一次性请求，消费即清空），
 * 再跳到设置页的远程分类 —— 具体切到哪个标签由设置页自己完成。
 */
async function openNetworkDriveSettings() {
  closeRemotePanel();
  remoteConnectionsStore.requestRemoteSection('network');
  await openSettingsTab('remote');
}

// ---------------------------------------------------------------------------
// 驱动器面板（2026-12-02）
//
// 用户口径：侧栏底部那一列盘符按钮合并成**一颗**驱动器图标，
// 位置挪到「远程连接设置」云图标的正下方，鼠标悬停才展开所有分区。
// ---------------------------------------------------------------------------

const drivesPanelOpen = ref(false);
// FORK-MODIFICATION 批次 97 同款：键盘进入面板时鼠标并不在触发按钮上，
// 得把面板钉住，否则焦点一离开按钮面板就被收走。
const drivesKeyboardOpen = ref(false);
const drivesTooltipOpen = computed(() => drivesPanelOpen.value || drivesKeyboardOpen.value);

function handleDrivesPanelOpenChange(value: boolean) {
  if (value && Date.now() < ignoreTooltipReopenUntil) {
    return;
  }

  drivesPanelOpen.value = value;
}

function closeDrivesPanel() {
  drivesPanelOpen.value = false;
  drivesKeyboardOpen.value = false;
}

// ---------------------------------------------------------------------------
// 个人资料面板（2026-12-02）
//
// 用户口径：快速访问图标下方新增「个人资料」图标，悬停列出个人资料文件夹，
// 可拖拽排序、右键改指向。
//
// 编辑弹窗挂在**侧栏这一层**（与收藏编辑弹窗同理：面板整体在 hover 驱动的
// TooltipContent 里，鼠标一移开就被卸载，挂在它里面的弹窗会跟着一起消失）。
// ---------------------------------------------------------------------------

const personalPanelOpen = ref(false);
const personalKeyboardOpen = ref(false);
// FORK-MODIFICATION 2026-12-03 —— 个人资料面板里的右键菜单用 ContextMenuPortal
// 渲染到 document.body，**不在** TooltipContent 的 DOM 子树里。鼠标从面板移到
// 「设置指向」上时，Tooltip 的 hoverable grace area 判「指针已离开」→ 面板被
// 卸载 → 挂在面板里的右键菜单连同一起消失，「设置指向」根本点不到。
// 菜单开着的时候把这个标志算进去，把面板钉住（与「快速访问」面板同一套做法）。
const personalContextMenuOpen = ref(false);
const personalTooltipOpen = computed(() =>
  personalPanelOpen.value
  || personalKeyboardOpen.value
  || personalContextMenuOpen.value,
);

/** 个人资料面板里的右键菜单开合：开着就把面板钉住。 */
function handlePersonalContextMenuOpenChange(value: boolean): void {
  personalContextMenuOpen.value = value;
}

function handlePersonalPanelOpenChange(value: boolean) {
  if (value && Date.now() < ignoreTooltipReopenUntil) {
    return;
  }

  personalPanelOpen.value = value;
}

function closePersonalPanel() {
  personalPanelOpen.value = false;
  personalKeyboardOpen.value = false;
  personalContextMenuOpen.value = false;
}

const personalDirectoryEditorOpen = ref(false);
const personalDirectoryEditorTarget = ref<UserDirectory | null>(null);

const { updateUserDirectory, deleteUserDirectory } = useUserDirectories();

/** 面板里右键 →「设置指向」：把编辑弹窗拉起来。 */
function handleEditPersonalDirectory(directory: UserDirectory) {
  closePersonalPanel();
  personalDirectoryEditorTarget.value = directory;
  personalDirectoryEditorOpen.value = true;
}

async function handleSavePersonalDirectory(
  directoryId: string,
  title: string,
  path: string,
  icon: string | undefined,
) {
  await updateUserDirectory(directoryId, {
    title,
    path,
    icon,
  });
}

async function handleDeletePersonalDirectory(directoryId: string) {
  await deleteUserDirectory(directoryId);
}

// ---------------------------------------------------------------------------
// 面板键盘导航（批次 97）
//
// 只用键盘就能在「图标轨 → 面板内的行」之间来回走；两个面板来回切换时，
// 各自的选中行与滚动位置都还在 —— 那部分状态放在
// ../composables/use-nav-sidebar-panel-state 里，按面板分开记。
//
// 面板挂在 Tooltip 的 portal 下（在 document.body 里），它的事件不会冒泡到
// .nav-sidebar，所以面板内的方向键由面板自己处理；这里只管图标轨这一层。
// ---------------------------------------------------------------------------

const navSidebarRef = ref<HTMLElement | null>(null);

/** 图标轨上的按钮（页面入口 + 盘符）。 */
function getRailButtons(): HTMLElement[] {
  const root = navSidebarRef.value;

  if (!root) {
    return [];
  }

  return Array.from(
    root.querySelectorAll<HTMLElement>(
      '.nav-sidebar-items button, .nav-sidebar-footer button',
    ),
  );
}

/** 焦点是不是已经在某个面板里（面板在 portal 下，只能按 data 属性判断）。 */
function isFocusInsideNavPanel(): boolean {
  const active = document.activeElement;

  return active instanceof HTMLElement && Boolean(active.closest('[data-nav-panel]'));
}

/** 这个按钮对应哪个面板（不是面板入口就返回 null）。 */
function getPanelIdForTrigger(button: HTMLElement | null): NavSidebarPanelId | null {
  const trigger = button?.getAttribute('data-nav-rail-trigger');

  if (
    trigger === 'quick-access'
    || trigger === 'remote'
    || trigger === 'drives'
    || trigger === 'personal'
  ) {
    return trigger;
  }

  return null;
}

/** 面板是异步挂上的，要等它真的出现在 DOM 里再把焦点送进去。 */
function focusNavPanelRoot(panelId: NavSidebarPanelId): void {
  let attempts = 0;

  function tryFocus() {
    const element = document.querySelector<HTMLElement>(`[data-nav-panel="${panelId}"]`);

    if (element) {
      element.focus();
      return;
    }

    attempts += 1;

    if (attempts < 20) {
      setTimeout(tryFocus, 50);
    }
  }

  tryFocus();
}

/** 键盘打开某个面板：先把面板钉住，再把焦点送进面板。 */
function openNavPanelInKeyboardMode(panelId: NavSidebarPanelId): void {
  if (panelId === 'quick-access') {
    // 快速访问面板只在「悬停打开」这个模式下才有；关掉悬停打开就没有面板。
    if (!quickAccessOnHover.value) {
      return;
    }

    quickAccessKeyboardOpen.value = true;
  }
  else if (panelId === 'remote') {
    remoteKeyboardOpen.value = true;
  }
  else if (panelId === 'drives') {
    drivesKeyboardOpen.value = true;
  }
  else {
    personalKeyboardOpen.value = true;
  }

  focusNavPanelRoot(panelId);
}

/** 面板关闭（Escape / 左方向键）：把焦点还给图标轨上对应的按钮。 */
function handleNavPanelClose(panelId: NavSidebarPanelId): void {
  ignoreTooltipReopenUntil = Date.now() + 300;

  if (panelId === 'quick-access') {
    quickAccessKeyboardOpen.value = false;
    quickAccessHoverOpen.value = false;
  }
  else if (panelId === 'remote') {
    closeRemotePanel();
  }
  else if (panelId === 'drives') {
    closeDrivesPanel();
  }
  else {
    closePersonalPanel();
  }

  document.querySelector<HTMLElement>(`[data-nav-rail-trigger="${panelId}"]`)?.focus();
}

/**
 * 图标轨上的键盘导航。
 *
 * ↑/↓ 在图标轨的按钮之间移动焦点（到头不循环）；→ 进入该按钮对应的面板。
 * 面板内部的方向键由面板自己处理，这里不插手。
 */
function handleNavSidebarKeydown(event: KeyboardEvent) {
  if (isFocusInsideNavPanel()) {
    return;
  }

  const key = event.key;

  if (key !== 'ArrowDown' && key !== 'ArrowUp' && key !== 'ArrowRight') {
    return;
  }

  const target = event.target;

  if (!(target instanceof HTMLElement)) {
    return;
  }

  const buttons = getRailButtons();
  const index = buttons.findIndex(button => button === target.closest('button'));

  if (index === -1) {
    return;
  }

  if (key === 'ArrowRight') {
    const panelId = getPanelIdForTrigger(buttons[index]);

    if (!panelId) {
      return;
    }

    event.preventDefault();
    openNavPanelInKeyboardMode(panelId);
    return;
  }

  event.preventDefault();

  // 到头不循环：图标轨的顺序就是页面的顺序，循环跳回顶端容易让人以为按错了。
  const nextIndex = key === 'ArrowDown' ? index + 1 : index - 1;

  if (nextIndex < 0 || nextIndex >= buttons.length) {
    return;
  }

  buttons[nextIndex].focus();
}
</script>

<template>
  <div
    ref="navSidebarRef"
    class="nav-sidebar"
    data-e2e-root="nav-sidebar"
    @keydown="handleNavSidebarKeydown"
  >
    <div
      class="nav-sidebar-header"
      :data-tauri-drag-region="windowDragRegion"
    >
      <div class="nav-sidebar-header-logo">
        <img
          :data-tauri-drag-region="windowDragRegion"
          src="@/assets/icons/logo-32x32.png"
          width="20"
          height="20"
        >
      </div>
    </div>

    <div class="nav-sidebar-items">
      <template
        v-for="(item, index) in railPages"
        :key="index"
      >
        <Tooltip
          v-if="isDashboardPage(item) && quickAccessOnHover"
          :open="quickAccessTooltipOpen"
          @update:open="handleQuickAccessTooltipOpenChange"
        >
          <TooltipTrigger as-child>
            <Button
              class="nav-sidebar-item"
              size="icon"
              data-nav-rail-trigger="quick-access"
              :value="item.name"
              :is-active="item.name === router.currentRoute.value.name"
              @click="router.push({ name: item.name })"
            >
              <component
                :is="item.icon"
                :size="18"
                class="nav-sidebar-item-icon"
              />
            </Button>
          </TooltipTrigger>
          <TooltipContent
            :side="inlineEndSide"
            align="start"
            :side-offset="12"
            :collision-padding="6"
            class="nav-sidebar__quick-access-tooltip"
          >
            <!-- FORK-MODIFICATION: 需求 N3① —— 删掉「仪表盘 Alt+3」这行标题。
                 面板内容本身就是仪表盘快捷入口，标题行是重复信息。
                 Alt+3 快捷键本身不变（`BUILTIN_NAVIGATION_PAGE_SHORTCUTS`），
                 仍可用，也仍在设置页展示。 -->
            <QuickAccessPanel
              @drag-start="handleQuickAccessReorderStart"
              @drag-end="handleQuickAccessReorderEnd"
              @edit-favorite="handleEditFavorite"
              @close="handleNavPanelClose('quick-access')"
            />
          </TooltipContent>
        </Tooltip>
        <Tooltip
          v-else
        >
          <TooltipTrigger as-child>
            <Button
              class="nav-sidebar-item"
              size="icon"
              :value="item.name"
              :is-active="item.name === router.currentRoute.value.name"
              @click="router.push({ name: item.name })"
            >
              <component
                :is="item.icon"
                :size="18"
                class="nav-sidebar-item-icon"
              />
            </Button>
          </TooltipTrigger>
          <TooltipContent
            :side="inlineEndSide"
            :side-offset="12"
          >
            <div class="nav-sidebar__tooltip-row">
              <span>{{ item.title }}</span>
              <ContextMenuShortcut v-if="getPageShortcutLabel(item.name)">
                {{ getPageShortcutLabel(item.name) }}
              </ContextMenuShortcut>
            </div>
          </TooltipContent>
        </Tooltip>

        <!--
          FORK-MODIFICATION 2026-12-02（用户侧栏调整）——
          「个人资料」图标：排在「快速访问」图标正下方。

          快速访问图标本身就是仪表盘那颗按钮（悬停时浮出快速访问面板），
          所以「下方」指的就是它在图标轨上的下一位。

          面板里列出个人资料文件夹，可拖拽排序、右键改指向；
          编辑弹窗挂在侧栏这一层（面板在 hover Tooltip 里会被卸载）。
        -->
        <Tooltip
          v-if="isDashboardPage(item)"
          :open="personalTooltipOpen"
          @update:open="handlePersonalPanelOpenChange"
        >
          <TooltipTrigger as-child>
            <Button
              class="nav-sidebar-item"
              size="icon"
              data-test="personal-profile-button"
              data-nav-rail-trigger="personal"
              :aria-label="t('personalProfile')"
            >
              <UserIcon
                :size="18"
                class="nav-sidebar-item-icon"
              />
            </Button>
          </TooltipTrigger>
          <TooltipContent
            :side="inlineEndSide"
            align="start"
            :side-offset="12"
            :collision-padding="6"
            class="nav-sidebar__personal-tooltip"
          >
            <PersonalNavPanel
              @close="handleNavPanelClose('personal')"
              @edit-target="handleEditPersonalDirectory"
              @context-menu-open-change="handlePersonalContextMenuOpenChange"
            />
          </TooltipContent>
        </Tooltip>
      </template>

      <Tooltip
        :open="remoteTooltipOpen"
        @update:open="handleRemotePanelOpenChange"
      >
        <TooltipTrigger as-child>
          <Button
            class="nav-sidebar-item"
            size="icon"
            data-test="remote-nav-button"
            data-nav-rail-trigger="remote"
          >
            <CloudIcon
              :size="18"
              class="nav-sidebar-item-icon"
            />
          </Button>
        </TooltipTrigger>
        <TooltipContent
          :side="inlineEndSide"
          align="start"
          :side-offset="12"
          :collision-padding="6"
          class="nav-sidebar__remote-tooltip"
        >
          <RemoteNavPanel
            @add="openRemoteCreate"
            @open-settings="openRemoteSettings"
            @open-network-settings="openNetworkDriveSettings"
            @open="handleRemoteOpen"
            @edit="handleRemoteEdit"
            @close="handleNavPanelClose('remote')"
          />
        </TooltipContent>
      </Tooltip>

      <!--
        FORK-MODIFICATION 2026-12-02（用户侧栏调整）——
        「驱动器」图标：原先侧栏底部那一列盘符按钮合并成这一颗，
        位置挪到「远程连接设置」云图标的正下方，鼠标悬停展开所有分区。

        「网络驱动器」不再占图标轨上的一颗 —— 它并进了上面那张悬停面板
        （远程面板里的「网络驱动器」那一行），设置页那边则落到第三个标签页。
      -->
      <Tooltip
        :open="drivesTooltipOpen"
        @update:open="handleDrivesPanelOpenChange"
      >
        <TooltipTrigger as-child>
          <Button
            class="nav-sidebar-item"
            size="icon"
            data-test="drives-button"
            data-nav-rail-trigger="drives"
            :aria-label="t('drives')"
          >
            <HardDriveIcon
              :size="18"
              class="nav-sidebar-item-icon"
            />
          </Button>
        </TooltipTrigger>
        <TooltipContent
          :side="inlineEndSide"
          align="start"
          :side-offset="12"
          :collision-padding="6"
          class="nav-sidebar__drives-tooltip"
        >
          <DrivesNavPanel
            :drives="drives"
            @close="handleNavPanelClose('drives')"
          />
        </TooltipContent>
      </Tooltip>

      <Tooltip
        v-for="registration in sortedExtensionPages"
        :key="registration.page.id"
      >
        <TooltipTrigger as-child>
          <Button
            class="nav-sidebar-item"
            size="icon"
            :is-active="isExtensionPageActive(registration.page.id)"
            @click="openExtensionPage(registration.page.id)"
          >
            <component
              :is="getLucideIcon(registration.page.icon) ?? BlocksIcon"
              :size="18"
              class="nav-sidebar-item-icon"
            />
          </Button>
        </TooltipTrigger>
        <TooltipContent
          :side="inlineEndSide"
          :side-offset="12"
        >
          <div class="nav-sidebar__tooltip-row">
            <span>{{ registration.page.title }}</span>
            <ContextMenuShortcut v-if="getExtensionPageShortcutLabel(registration.page.id)">
              {{ getExtensionPageShortcutLabel(registration.page.id) }}
            </ContextMenuShortcut>
          </div>
        </TooltipContent>
      </Tooltip>
    </div>

    <div class="nav-sidebar-spacer" />

    <!--
      FORK-MODIFICATION 2026-12-02（用户侧栏调整）——
      「设置」图标从图标轨中间挪到侧栏**最底部**，单独占一块。
      盘符列之下、页面之内，是这类低频设置入口的惯例位置。
    -->
    <div class="nav-sidebar-footer">
      <Tooltip>
        <TooltipTrigger as-child>
          <Button
            class="nav-sidebar-item"
            size="icon"
            data-test="nav-sidebar-settings"
            :value="settingsPage?.name"
            :is-active="settingsPage?.name === router.currentRoute.value.name"
            @click="openSettingsPage"
          >
            <component
              :is="settingsPage?.icon"
              :size="18"
              class="nav-sidebar-item-icon"
            />
          </Button>
        </TooltipTrigger>
        <TooltipContent
          :side="inlineEndSide"
          :side-offset="12"
        >
          <div class="nav-sidebar__tooltip-row">
            <span>{{ settingsPage?.title }}</span>
            <ContextMenuShortcut v-if="getPageShortcutLabel('settings')">
              {{ getPageShortcutLabel('settings') }}
            </ContextMenuShortcut>
          </div>
        </TooltipContent>
      </Tooltip>
    </div>

    <!-- FORK-MODIFICATION: 批次 58 —— 收藏编辑弹窗（标题 / 路径 / 分类）。 -->
    <FavoriteEditDialog
      v-model:open="favoriteEditDialogOpen"
      :favorite="favoriteEditTarget"
    />

    <!--
      FORK-MODIFICATION 2026-12-02 —— 个人资料文件夹的编辑弹窗。

      与收藏编辑弹窗同理：弹窗挂在侧栏这一层，不挂在面板里 ——
      面板整体在 hover 驱动的 TooltipContent 里，鼠标一移开就被卸载，
      挂在它里面的弹窗会跟着一起消失。
    -->
    <UserDirectoryEditorDialog
      v-model:open="personalDirectoryEditorOpen"
      :directory="personalDirectoryEditorTarget"
      @save="handleSavePersonalDirectory"
      @delete="handleDeletePersonalDirectory"
    />
  </div>
</template>

<style scoped>
.nav-sidebar {
  z-index: 10;
  display: flex;
  width: var(--nav-sidebar-width);
  height: calc(100vh - 12px);
  flex-direction: column;
  border-radius: var(--radius-sm);
  margin: 6px;

  /* FORK-MODIFICATION 2026-10-29（AFM UI 重设计）：图标轨底色改走 token，
     让「跃动活力」那套能把整条轨换成深钢蓝。宽度仍由 --nav-sidebar-width 决定（42px 不变）。 */
  background-color: hsl(var(--surface-sidebar));
}

.nav-sidebar-header {
  display: flex;
  height: var(--window-toolbar-height);
  height: 40px;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  margin-bottom: 12px;
  background-color: hsl(var(--surface-sidebar));
}

.nav-sidebar-items {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 4px;
  gap: 12px;
}

.nav-sidebar-spacer {
  flex: 1;
}

/*
 * 侧栏最底部的「设置」按钮（用户 2026-12-02）。
 *
 * 它单独占一块，跟上面的盘符列之间留一点呼吸 ——
 * 放在同一列里会被看成一堆盘符里的一个。
 */

.nav-sidebar-footer {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  align-items: center;
  padding: 4px;
  padding-bottom: 12px;
}

.nav-sidebar-item {
  display: flex;
  width: 28px;
  height: 28px;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  background-color: transparent;
  cursor: pointer;
}

.nav-sidebar-item:hover {
  background-color: hsl(var(--foreground) / 3%);
}

.nav-sidebar-item[is-active="true"] {
  background-color: hsl(var(--foreground) / 5%);
}

.nav-sidebar-item-icon {
  stroke: hsl(var(--nav-rail-foreground));
}

.nav-sidebar-item[is-active="true"] .nav-sidebar-item-icon {
  stroke: hsl(var(--primary));
}

</style>

<style>
.sigma-ui-tooltip-content.nav-sidebar__quick-access-tooltip {
  overflow: visible;
  padding: 0;
  border: 1px solid hsl(var(--border) / 50%);
  margin-top: 0;
}

/* FORK-MODIFICATION: 需求 N3① 删掉「仪表盘 Alt+3」标题行后，
   原 `.nav-sidebar__quick-access-title` 已无对应元素，一并删除。 */

/* 远程面板与盘符面板一样，去掉气泡自身的内边距与边框，由面板自己排版。 */
.sigma-ui-tooltip-content.nav-sidebar__remote-tooltip {
  padding: 0;
  border: none;
  background: transparent;
}

/* FORK-MODIFICATION 2026-12-02 —— 驱动器面板与个人资料面板同样由面板自己排版。 */
.sigma-ui-tooltip-content.nav-sidebar__drives-tooltip {
  padding: 0;
  border: none;
  background: transparent;
}

.sigma-ui-tooltip-content.nav-sidebar__personal-tooltip {
  padding: 0;
  border: none;
  background: transparent;
}

.nav-sidebar__tooltip-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

</style>
