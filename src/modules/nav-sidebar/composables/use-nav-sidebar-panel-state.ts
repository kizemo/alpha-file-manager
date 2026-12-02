// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

/**
 * 侧栏悬停面板的**共享状态**（批次 97）。
 *
 * 为什么状态必须放在模块外：快速访问面板与远程面板都是 hover 打开的，
 * 鼠标一移开就被卸载 —— DOM 状态（选中行、滚动位置）必然随之丢失。
 * 要让「切到远程面板再切回来，之前选中的那一行仍然是选中的」成立，
 * 选中行与滚动位置就必须存在组件之外。
 *
 * 做法跟 `quick-access-panel.vue` 里的 `openStates` 一样：模块级 ref。
 *
 * 按 panelId 分开记 —— 每个面板各自的选中行与滚动位置互不干扰，
 * 这正是「切换面板保留选中行 / 滚动位置」的实现方式。
 *
 * 本模块**不碰 DOM**：只有状态存取 + 一段纯计算（最近矩形兜底）。
 */

import { ref } from 'vue';
import { findNearestRectIndex } from '@/modules/navigator/components/file-browser/utils/nearest-rect';

/**
 * 侧栏里的悬停面板。
 *
 * FORK-MODIFICATION 2026-12-02：新增「驱动器」「个人资料」两个面板
 * （用户口径：盘符合并成一颗图标 + 悬停面板；快速访问下方新增个人资料面板）。
 */
export type NavSidebarPanelId = 'quick-access' | 'remote' | 'drives' | 'personal';

/** 一个矩形（只取算位置需要的四个值）。 */
export interface NavSidebarPanelRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** 带 key 的矩形 —— 面板里每一行的位置。 */
export interface NavSidebarPanelRectEntry extends NavSidebarPanelRect {
  key: string;
}

const activeKeys = ref<Record<NavSidebarPanelId, string | null>>({
  'quick-access': null,
  'remote': null,
  'drives': null,
  'personal': null,
});

const scrollTops = ref<Record<NavSidebarPanelId, number>>({
  'quick-access': 0,
  'remote': 0,
  'drives': 0,
  'personal': 0,
});

const activeRects = ref<Record<NavSidebarPanelId, NavSidebarPanelRect | null>>({
  'quick-access': null,
  'remote': null,
  'drives': null,
  'personal': null,
});

export function useNavSidebarPanelState() {
  /**
   * 算出这个面板该选中哪一行。
   *
   * 判据顺序：
   * 1. 记住的 activeKey 还在列表里 → 就是它；
   * 2. 不在了（那一行被删了 / 折叠了）→ 按**垂直位置最近**挑一行
   *    （复用上游 `nearest-rect.ts`：先比行距，同一行再比列距）；
   * 3. 再拿不到 → 第一行。
   */
  function resolveActiveKey(panelId: NavSidebarPanelId, options: {
    keys: string[];
    rects?: NavSidebarPanelRectEntry[];
  }): string | null {
    const keys = options.keys;

    if (keys.length === 0) {
      return null;
    }

    const rememberedKey = activeKeys.value[panelId] ?? null;

    if (rememberedKey && keys.includes(rememberedKey)) {
      return rememberedKey;
    }

    const sourceRect = activeRects.value[panelId] ?? null;
    const rects = options.rects ?? [];

    if (sourceRect && rects.length > 0) {
      const nearestIndex = findNearestRectIndex(
        rects.map(entry => ({
          top: entry.top,
          left: entry.left,
          width: entry.width,
          height: entry.height,
        })),
        sourceRect,
      );
      const nearest = nearestIndex >= 0 ? rects[nearestIndex] : undefined;

      if (nearest?.key) {
        return nearest.key;
      }
    }

    return keys[0] ?? null;
  }

  return {
    getActiveKey(panelId: NavSidebarPanelId): string | null {
      return activeKeys.value[panelId] ?? null;
    },
    setActiveKey(panelId: NavSidebarPanelId, key: string | null): void {
      activeKeys.value = {
        ...activeKeys.value,
        [panelId]: key,
      };
    },
    getScrollTop(panelId: NavSidebarPanelId): number {
      return scrollTops.value[panelId] ?? 0;
    },
    setScrollTop(panelId: NavSidebarPanelId, value: number): void {
      scrollTops.value = {
        ...scrollTops.value,
        [panelId]: value,
      };
    },
    rememberActiveRect(panelId: NavSidebarPanelId, rect: NavSidebarPanelRect): void {
      activeRects.value = {
        ...activeRects.value,
        [panelId]: { ...rect },
      };
    },
    getRememberedActiveRect(panelId: NavSidebarPanelId): NavSidebarPanelRect | null {
      return activeRects.value[panelId] ?? null;
    },
    resolveActiveKey,
  };
}

/** 清空模块级状态（测试用，避免用例之间互相污染）。 */
export function resetNavSidebarPanelState(): void {
  activeKeys.value = {
    'quick-access': null,
    'remote': null,
    'drives': null,
    'personal': null,
  };
  scrollTops.value = {
    'quick-access': 0,
    'remote': 0,
    'drives': 0,
    'personal': 0,
  };
  activeRects.value = {
    'quick-access': null,
    'remote': null,
    'drives': null,
    'personal': null,
  };
}
