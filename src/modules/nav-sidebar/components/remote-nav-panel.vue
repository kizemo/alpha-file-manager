<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
  左侧导航栏「远程」按钮的悬停面板。

  结构（2026-11-08 按用户要求重排；2026-12-02 加了「网络驱动器」一行）：
  1. **远程连接设置** —— 跳到设置页的「远程」分类；
  2. **网络驱动器** —— 跳到设置页「远程」分类的**第三个标签页**（2026-12-02）；
  3. **网盘**分区 —— 百度网盘这类**网盘连接**，列表在上；
  4. **远程连接**分区 —— FTP / FTPS / SFTP 这类**协议连接**，列表在下。

  网盘与远程连接**分区**而不是混在一张列表里：两者的录入方式完全不同
  （网盘要 Cookie，FTP 要主机端口），后续还要加阿里云盘等更多网盘，
  混排会让「网盘」越来越难认出来。

  **只有「远程连接」分区保留添加按钮**（用户 2026-11-21）：网盘分区原先
  在标题右侧并排挂着「+添加网盘 / +夸克网盘 / +阿里云盘」三颗按钮，用户
  要求把这一整行去掉。添加网盘的入口没丢 —— 设置页的「远程」分类里有一
  整块「添加网盘」面板，三个 provider 都在那里。

  连接列表**直接读 store**，不在这里缓存一份：
  面板可能在设置页改完连接后还开着（悬停面板本来就常驻），
  缓存的副本会列出已经删掉或改名的连接。

  每条连接右侧还有一颗**设置按钮**（用户 2026-10-18 要求）：点它直接进那条
  连接的编辑界面，而不是落到「远程」分类让用户自己再找一次。
  行主体与按钮是**两个并列的 button**，不是按钮套按钮 —— 嵌套 button 是无效
  HTML，而且外层的 click 会一起触发，等于点设置也把连接打开了。
-->

<script setup lang="ts">
import {
  computed, nextTick, onBeforeUnmount, onMounted, ref,
} from 'vue';
import { useI18n } from 'vue-i18n';
import { PlusIcon, NetworkIcon, ServerIcon, SettingsIcon } from '@lucide/vue';
import { useRemoteConnectionsStore } from '@/stores/storage/remote-connections';
import { hasRemoteLocalPath, isNetdiskProtocol } from '@/types/remote';
import type { RemoteConnection, RemoteProtocol } from '@/types/remote';
import {
  useNavSidebarPanelState,
  type NavSidebarPanelId,
  type NavSidebarPanelRectEntry,
} from '../composables/use-nav-sidebar-panel-state';
import { moveActiveRowKey } from '../utils/nav-sidebar-row-navigation';

const emit = defineEmits<{
  /** 新建请求，附带要预置的协议（远程连接分区给 `ftp`）。 */
  'add': [protocol: RemoteProtocol];
  'openSettings': [];
  /**
   * FORK-MODIFICATION 2026-12-02（用户侧栏调整）——
   * 「网络驱动器」那一行：落点是设置页「远程」分类的**第三个标签页**。
   *
   * 面板只负责发事件，**不自己跳转** —— 切标签要靠 store 的
   * `requestRemoteSection('network')` 配合 `openSettingsTab('remote')`，
   * 面板拿不到也不该管设置页路由。
   */
  'open-network-settings': [];
  'open': [connection: RemoteConnection];
  'edit': [connection: RemoteConnection];
  /** FORK-MODIFICATION: 批次 97 —— 键盘模式下面板要关闭（Escape / 左方向键）。 */
  'close': [];
}>();

const { t } = useI18n();
const store = useRemoteConnectionsStore();

const connections = computed(() => store.connections);

/**
 * 两个分区的定义。
 *
 * **顺序就是界面顺序**：网盘在上、远程连接在下（用户 2026-11-08 要求）。
 * 分区靠 `protocol` 归类而不是靠连接名 —— 新增阿里云盘时只要把它的协议
 * 标成网盘一类的，这里不用再改。
 */
const sections = computed(() => [
  {
    key: 'netdisk',
    label: t('settings.remote.nav.netdisk'),
    /**
     * 网盘分区的标题行**不再有添加按钮**（用户 2026-11-21）。
     *
     * 原来这里并排挂着「+添加网盘 / +夸克网盘 / +阿里云盘」三颗按钮，
     * 用户要求整行去掉 —— 悬停面板只负责「打开已有的连接」，
     * 新建连接归设置页的「远程」分类管。
     */
    addLabel: '',
    emptyLabel: t('settings.remote.nav.emptyNetdisk'),
    protocol: 'baidu_pan' as RemoteProtocol,
    showActions: false,
    connections: connections.value.filter(connection => isNetdiskProtocol(connection.protocol)),
  },
  {
    key: 'remote',
    label: t('settings.remote.nav.remoteSection'),
    addLabel: t('settings.remote.nav.addRemote'),
    emptyLabel: t('settings.remote.nav.emptyRemote'),
    protocol: 'ftp' as RemoteProtocol,
    showActions: true,
    connections: connections.value.filter(connection => !isNetdiskProtocol(connection.protocol)),
  },
]);

function describeSplitTag(connection: RemoteConnection): string | null {
  // 双屏是这个连接的属性，不是全局开关，必须跟着连接一起显示，
  // 否则用户不知道点下去会开一格还是两格。
  return hasRemoteLocalPath(connection) ? t('settings.remote.nav.split') : null;
}

// ---------------------------------------------------------------------------
// 面板内键盘导航 + 跨面板保留选中行 / 滚动位置（批次 97）
//
// 面板是 hover 打开的，鼠标一移开就被卸载 —— 选中行与滚动位置放在模块级
// 的共享状态里（../composables/use-nav-sidebar-panel-state），按 panelId 分开记，
// 这样在「快速访问面板 ↔ 远程面板」之间来回切，各自的选中行都还在。
// ---------------------------------------------------------------------------

const PANEL_ID: NavSidebarPanelId = 'remote';

const panelState = useNavSidebarPanelState();

const panelRef = ref<HTMLElement | null>(null);

/** 当前键盘选中行的 key（null = 还没选中任何行）。 */
const activeRowKey = computed(() => panelState.getActiveKey(PANEL_ID));

/** 连接行的行标识。 */
function getConnectionRowKey(connection: RemoteConnection): string {
  return `connection:${connection.id}`;
}

function getRowElements(): HTMLElement[] {
  if (!panelRef.value) {
    return [];
  }

  return Array.from(panelRef.value.querySelectorAll<HTMLElement>('[data-nav-panel-row]'));
}

function getRowKeys(): string[] {
  return getRowElements()
    .map(element => element.getAttribute('data-nav-row-key') ?? '')
    .filter(key => key !== '');
}

function getRowRects(): NavSidebarPanelRectEntry[] {
  return getRowElements()
    .filter(element => element.getAttribute('data-nav-row-key'))
    .map((element) => {
      const rect = element.getBoundingClientRect();

      return {
        key: element.getAttribute('data-nav-row-key') ?? '',
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      };
    });
}

/**
 * 滚动容器：优先用 ScrollArea 的 viewport，没有 ScrollArea 时退到面板根
 * （它自己可滚动的话）。
 */
function getScrollElement(): HTMLElement | null {
  const root = panelRef.value;

  if (!root) {
    return null;
  }

  const viewport = root.querySelector<HTMLElement>('[data-reka-scroll-area-viewport]');

  if (viewport) {
    return viewport;
  }

  return root.scrollHeight > root.clientHeight ? root : null;
}

/**
 * 恢复选中行：记住的行还在 → 选中它；不在了 → 按最近矩形挑一行；再不行 → 第一行。
 */
function restoreActiveRow() {
  const keys = getRowKeys();

  if (keys.length === 0) {
    return;
  }

  const resolved = panelState.resolveActiveKey(PANEL_ID, {
    keys,
    rects: getRowRects(),
  });

  if (!resolved) {
    return;
  }

  panelState.setActiveKey(PANEL_ID, resolved);
}

/**
 * 恢复记住的滚动位置。
 *
 * 面板刚挂上时内容还没排版完，这时候设 scrollTop 可能被随后的布局重置掉，
 * 所以先设一次，下一帧再补一次。
 */
function restoreScrollTop() {
  const scrollElement = getScrollElement();
  const scrollTop = panelState.getScrollTop(PANEL_ID);

  if (!scrollElement || scrollTop <= 0) {
    return;
  }

  scrollElement.scrollTop = scrollTop;

  requestAnimationFrame(() => {
    const element = getScrollElement();

    if (element && element.scrollTop !== scrollTop) {
      element.scrollTop = scrollTop;
    }
  });
}

function scrollActiveRowIntoView() {
  const key = panelState.getActiveKey(PANEL_ID);

  if (!key) {
    return;
  }

  const element = getRowElements()
    .find(item => item.getAttribute('data-nav-row-key') === key);

  element?.scrollIntoView({ block: 'nearest' });
}

function moveActiveRow(
  direction: 'up' | 'down' | 'first' | 'last',
  startKey?: string | null,
) {
  const keys = getRowKeys();

  if (keys.length === 0) {
    return;
  }

  const nextKey = moveActiveRowKey({
    keys,
    activeKey: startKey ?? panelState.getActiveKey(PANEL_ID),
    direction,
  });

  if (!nextKey) {
    return;
  }

  panelState.setActiveKey(PANEL_ID, nextKey);
  scrollActiveRowIntoView();
}

function openActiveRow() {
  const key = panelState.getActiveKey(PANEL_ID);

  if (!key) {
    return;
  }

  const element = getRowElements()
    .find(item => item.getAttribute('data-nav-row-key') === key);

  element?.click();
}

/** 事件落在哪一行上（行自己拿到焦点时用）。 */
function getEventRowKey(event: KeyboardEvent): string | null {
  const target = event.target;

  if (!(target instanceof HTMLElement)) {
    return null;
  }

  return target.closest('[data-nav-panel-row]')?.getAttribute('data-nav-row-key') ?? null;
}

function handlePanelKeydown(event: KeyboardEvent) {
  const key = event.key;

  if (key === 'ArrowDown' || key === 'ArrowUp') {
    event.preventDefault();
    // 方向键由面板吃掉，别让它继续往外传。
    event.stopPropagation();
    moveActiveRow(key === 'ArrowDown' ? 'down' : 'up', getEventRowKey(event));
    return;
  }

  if (key === 'Home' || key === 'End') {
    event.preventDefault();
    event.stopPropagation();
    moveActiveRow(key === 'Home' ? 'first' : 'last');
    return;
  }

  if (key === 'Enter' || key === ' ' || event.code === 'Space') {
    // 焦点在行上时由行自己处理（原生 button 的 Enter 本来就会触发 click），
    // 这里再来一次就变成打开两遍。
    if (getEventRowKey(event)) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    openActiveRow();
    return;
  }

  if (key === 'Escape' || key === 'ArrowLeft') {
    event.preventDefault();
    event.stopPropagation();
    emit('close');
  }
}

function handlePanelScroll() {
  const scrollElement = getScrollElement();

  if (scrollElement) {
    panelState.setScrollTop(PANEL_ID, scrollElement.scrollTop);
  }
}

/** 面板卸载前把选中行与滚动位置存进共享状态。 */
function savePanelState() {
  const activeKey = panelState.getActiveKey(PANEL_ID);

  if (activeKey) {
    const element = getRowElements()
      .find(item => item.getAttribute('data-nav-row-key') === activeKey);

    if (element) {
      const rect = element.getBoundingClientRect();

      panelState.rememberActiveRect(PANEL_ID, {
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      });
    }
  }

  const scrollElement = getScrollElement();

  if (scrollElement) {
    panelState.setScrollTop(PANEL_ID, scrollElement.scrollTop);
  }
}

onMounted(async () => {
  // 导航栏可能先于设置页被打开，这里自己确保 store 已从盘上读过一遍。
  await store.init();

  // 连接列表是异步灌进来的 —— 灌完再恢复，选中行才落在真正的连接上。
  await nextTick();
  restoreActiveRow();
  restoreScrollTop();
  getScrollElement()?.addEventListener('scroll', handlePanelScroll);
});

onBeforeUnmount(() => {
  savePanelState();
});
</script>

<template>
  <div
    ref="panelRef"
    class="remote-nav-panel"
    data-nav-panel="remote"
    tabindex="-1"
    @focus="restoreActiveRow"
    @keydown="handlePanelKeydown"
  >
    <button
      type="button"
      class="remote-nav-panel__row"
      data-test="remote-nav-settings"
      data-nav-panel-row="remote"
      data-nav-row-key="settings"
      :aria-selected="activeRowKey === 'settings' ? 'true' : 'false'"
      :data-nav-row-active="activeRowKey === 'settings' ? 'true' : undefined"
      @click="emit('openSettings')"
    >
      <SettingsIcon :size="14" />
      <span>{{ t('settings.remote.nav.openSettings') }}</span>
    </button>

    <!--
      FORK-MODIFICATION 2026-12-02（用户侧栏调整）——
      「网络驱动器」入口从图标轨搬进这个悬停面板，排在「远程连接设置」正下方。

      名称沿用既有的 i18n 键 `networkDrives`（「网络驱动器」）——
      不新增同义键，免得同一个词在语言包里出现两种写法。

      ⚠️ **行标识不能漏**：`data-nav-panel-row` + `data-nav-row-key` 是
      面板键盘导航（↑/↓/Home/End/Enter）收集行的唯一依据 ——
      漏了这两个属性，这一行就既不会被选中、也用键盘走不到。
    -->
    <button
      type="button"
      class="remote-nav-panel__row"
      data-test="remote-nav-network-settings"
      data-nav-panel-row="remote"
      data-nav-row-key="network-settings"
      :aria-selected="activeRowKey === 'network-settings' ? 'true' : 'false'"
      :data-nav-row-active="activeRowKey === 'network-settings' ? 'true' : undefined"
      @click="emit('open-network-settings')"
    >
      <NetworkIcon :size="14" />
      <span>{{ t('networkDrives') }}</span>
    </button>

    <div
      v-for="section in sections"
      :key="section.key"
      class="remote-nav-panel__section"
      :data-test="`remote-nav-section-${section.key}`"
    >
      <div class="remote-nav-panel__section-head">
        <span class="remote-nav-panel__label">{{ section.label }}</span>
        <div
          v-if="section.showActions"
          class="remote-nav-panel__section-actions"
        >
          <button
            type="button"
            class="remote-nav-panel__section-add"
            :data-test="`remote-nav-add-${section.key}`"
            @click="emit('add', section.protocol)"
          >
            <PlusIcon :size="12" />
            <span>{{ section.addLabel }}</span>
          </button>
        </div>
      </div>

      <p
        v-if="section.connections.length === 0"
        class="remote-nav-panel__empty"
        :data-test="`remote-nav-empty-${section.key}`"
      >
        {{ section.emptyLabel }}
      </p>

      <div
        v-for="connection in section.connections"
        :key="connection.id"
        class="remote-nav-panel__entry"
        data-test="remote-nav-connection-row"
        :data-protocol="connection.protocol"
      >
        <button
          type="button"
          class="remote-nav-panel__row remote-nav-panel__row--open"
          data-test="remote-nav-connection"
          data-nav-panel-row="remote"
          :data-nav-row-key="getConnectionRowKey(connection)"
          :aria-selected="activeRowKey === getConnectionRowKey(connection) ? 'true' : 'false'"
          :data-nav-row-active="activeRowKey === getConnectionRowKey(connection) ? 'true' : undefined"
          @click="emit('open', connection)"
        >
          <ServerIcon :size="14" />
          <span class="remote-nav-panel__name">{{ connection.name }}</span>
          <span
            v-if="describeSplitTag(connection)"
            class="remote-nav-panel__tag"
            data-test="remote-nav-split-tag"
          >
            {{ describeSplitTag(connection) }}
          </span>
        </button>

        <button
          type="button"
          class="remote-nav-panel__edit"
          :title="t('settings.remote.nav.editConnection')"
          :aria-label="`${t('settings.remote.nav.editConnection')}: ${connection.name}`"
          data-test="remote-nav-edit"
          @click="emit('edit', connection)"
        >
          <SettingsIcon :size="13" />
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.remote-nav-panel {
  display: flex;
  width: 240px;
  flex-direction: column;
  gap: 2px;
}

.remote-nav-panel__row {
  display: flex;
  align-items: center;
  padding: 6px 8px;
  border-radius: var(--radius-sm);
  background-color: transparent;
  color: hsl(var(--foreground));
  cursor: pointer;
  gap: 8px;
  text-align: left;
}

.remote-nav-panel__row:hover {
  background-color: hsl(var(--foreground) / 5%);
}

/* FORK-MODIFICATION: 批次 97 —— 面板内键盘导航的选中行。 */
.remote-nav-panel__row[data-nav-row-active="true"] {
  background-color: hsl(var(--foreground) / 8%);
}

/*
 * 分区（网盘在上、远程连接在下）。
 *
 * 分区之间用一条细线隔开，而不是只靠一个小标题 —— 标题小到 0.7rem，
 * 两块列表贴在一起时眼睛分不清哪条列表归哪个分区。
 */

.remote-nav-panel__section {
  display: flex;
  flex-direction: column;
  padding-top: 4px;
  gap: 2px;
}

.remote-nav-panel__section + .remote-nav-panel__section {
  border-top: 1px solid hsl(var(--border) / 60%);
  margin-top: 4px;
}

.remote-nav-panel__section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 8px;
  gap: 8px;
}

/*
 * 分区标题右侧的添加按钮。
 *
 * 刻意做成「文字 + 图标」的小按钮而不是纯图标：图标轨上的纯图标按钮
 * 已经被证明太隐蔽（用户反馈「找不到添加入口」），这里是面板内的第二道
 * 入口，宁可显眼一点也不藏着。
 *
 * 只有「远程连接」分区用它 —— 网盘分区的这一行已被用户要求去掉。
 */

.remote-nav-panel__section-add {
  display: flex;
  align-items: center;
  padding: 2px 4px;
  border-radius: var(--radius-sm);
  background-color: transparent;
  color: hsl(var(--primary));
  cursor: pointer;
  font-size: 0.7rem;
  gap: 3px;
}

.remote-nav-panel__section-add:hover {
  background-color: hsl(var(--foreground) / 8%);
}

/*
 * 分区标题右侧那一排按钮（默认 provider + 额外 provider）的容器。
 *
 * 容器化而不是给两颗按钮各自加 margin：provider 数量会随网盘种类继续增加，
 * 之后加一颗按钮不需要再回来改边距。
 */

.remote-nav-panel__section-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

/*
 * 行 = 「打开这一格」的主按钮 + 右侧一颗设置按钮。
 * 两者并列而不是嵌套：button 里再放 button 是无效 HTML，
 * 而且外层的 click 会一起触发 —— 点设置等于把连接也打开了。
*/

.remote-nav-panel__entry {
  display: flex;
  align-items: center;
  border-radius: var(--radius-sm);
  gap: 2px;
}

.remote-nav-panel__row--open {
  min-width: 0;
  flex: 1;
}

.remote-nav-panel__entry:hover {
  background-color: hsl(var(--foreground) / 5%);
}

.remote-nav-panel__entry:hover .remote-nav-panel__row--open {
  background-color: transparent;
}

.remote-nav-panel__edit {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  padding: 6px;
  border-radius: var(--radius-sm);
  background-color: transparent;
  color: hsl(var(--muted-foreground));
  cursor: pointer;
}

.remote-nav-panel__edit:hover {
  background-color: hsl(var(--foreground) / 10%);
  color: hsl(var(--foreground));
}

.remote-nav-panel__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.remote-nav-panel__tag {
  padding: 0 6px;
  border-radius: 999px;
  margin-left: auto;
  background-color: hsl(var(--muted));
  color: hsl(var(--muted-foreground));
  font-size: 0.65rem;
}

.remote-nav-panel__label {
  color: hsl(var(--muted-foreground));
  font-size: 0.7rem;
  font-weight: 500;
}

.remote-nav-panel__empty {
  padding: 2px 8px 6px;
  margin: 0;
  color: hsl(var(--muted-foreground));
  font-size: 0.8rem;
}
</style>
