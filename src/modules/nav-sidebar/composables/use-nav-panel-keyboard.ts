// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

/**
 * 侧栏悬停面板的**通用键盘导航**（2026-12-02）。
 *
 * 背景：批次 97 给「快速访问」「远程连接」两个面板各写了一套键盘导航
 * （↑/↓ 换行、Home/End 跳首尾、Enter 打开、Escape/← 关闭，面板内记住
 * 选中行与滚动位置）。这一轮又新增「驱动器」「个人资料」两个面板 ——
 * 再抄一遍就是第四份真相，改一处漏一处。
 *
 * 这里把公共部分抽成一个 composable。面板只要：
 *   1. 根节点加 `data-nav-panel="<panelId>"` 且 `tabindex="-1"`；
 *   2. 行加 `data-nav-panel-row` 与 `data-nav-row-key="<行标识>"`；
 *   3. 根节点绑 `@keydown="handlePanelKeydown"`；
 * 就能拿到与既有两个面板一致的键盘行为。
 *
 * 选中行与滚动位置仍存在共享状态里（./use-nav-sidebar-panel-state），
 * 按 panelId 分开记 —— 面板是 hover 打开的，鼠标一移开就被卸载，
 * 选中行必然随 DOM 一起消失，必须存在组件之外。
 */

import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import {
  useNavSidebarPanelState,
  type NavSidebarPanelId,
  type NavSidebarPanelRectEntry,
} from './use-nav-sidebar-panel-state';
import { moveActiveRowKey } from '../utils/nav-sidebar-row-navigation';

export interface NavPanelKeyboardOptions {
  /** 面板 id（共享状态按它分开记）。 */
  panelId: NavSidebarPanelId;
  /** Escape / 左方向键：关闭面板。 */
  onClose: () => void;
}

export interface NavPanelKeyboardApi {
  /** 面板根节点：模板上绑 `ref="panelRef"`。 */
  panelRef: ReturnType<typeof ref<HTMLElement | null>>;
  /** 模板上绑 `@keydown="handlePanelKeydown"`。 */
  handlePanelKeydown: (event: KeyboardEvent) => void;
  /** 面板重新获得焦点时恢复选中行。 */
  restoreActiveRow: () => void;
}

export function useNavPanelKeyboard(options: NavPanelKeyboardOptions): NavPanelKeyboardApi {
  const panelRef = ref<HTMLElement | null>(null);
  const panelState = useNavSidebarPanelState();

  function getRowElements(): HTMLElement[] {
    const root = panelRef.value;

    if (!root) {
      return [];
    }

    return Array.from(root.querySelectorAll<HTMLElement>('[data-nav-panel-row]'));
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
   * 滚动容器：ScrollArea 内部的 viewport（Radix/reka 那个）；
   * 没有 ScrollArea 时退到面板根（它自己可滚动的话）。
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

  /** 恢复选中行：记住的行还在 → 选中它；不在了 → 按最近矩形挑一行；再不行 → 第一行。 */
  function restoreActiveRow() {
    const keys = getRowKeys();

    if (keys.length === 0) {
      return;
    }

    const resolved = panelState.resolveActiveKey(options.panelId, {
      keys,
      rects: getRowRects(),
    });

    if (!resolved) {
      return;
    }

    panelState.setActiveKey(options.panelId, resolved);
  }

  /** 恢复记住的滚动位置（面板刚挂上时内容还没排版完，所以要补一帧）。 */
  function restoreScrollTop() {
    const scrollElement = getScrollElement();
    const scrollTop = panelState.getScrollTop(options.panelId);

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
    const key = panelState.getActiveKey(options.panelId);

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
      activeKey: startKey ?? panelState.getActiveKey(options.panelId),
      direction,
    });

    if (!nextKey) {
      return;
    }

    panelState.setActiveKey(options.panelId, nextKey);
    scrollActiveRowIntoView();
  }

  function openActiveRow() {
    const key = panelState.getActiveKey(options.panelId);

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
      // 方向键由面板吃掉，别让它继续往外传（免得图标轨也跟着跳）。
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
      // 焦点在行上时由行自己处理（行上绑了 @keydown.enter），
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
      options.onClose();
    }
  }

  /** 面板卸载前把选中行与滚动位置存进共享状态。 */
  function savePanelState() {
    const activeKey = panelState.getActiveKey(options.panelId);

    if (activeKey) {
      const element = getRowElements()
        .find(item => item.getAttribute('data-nav-row-key') === activeKey);

      if (element) {
        const rect = element.getBoundingClientRect();

        panelState.rememberActiveRect(options.panelId, {
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        });
      }
    }

    const scrollElement = getScrollElement();

    if (scrollElement) {
      panelState.setScrollTop(options.panelId, scrollElement.scrollTop);
    }
  }

  onMounted(async () => {
    await nextTick();
    restoreActiveRow();
    restoreScrollTop();
  });

  onBeforeUnmount(() => {
    savePanelState();
  });

  return {
    panelRef,
    handlePanelKeydown,
    restoreActiveRow,
  };
}
