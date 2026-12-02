// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

/**
 * 侧栏悬停面板的**面板内键盘导航**（批次 97）。
 *
 * 这里只放纯计算：给一堆行的 key，算出按方向键之后选中哪一行。
 * **不碰 DOM** —— 行元素由面板组件自己从 DOM 里取，本模块只认 key。
 */

/** 面板里的一行。key 是这一行的稳定标识（路径 / 连接 id）。 */
export interface NavSidebarRow {
  key: string;
}

/** 面板内方向键能走的方向。 */
export type NavSidebarRowDirection = 'up' | 'down' | 'first' | 'last';

/**
 * 找到当前选中行在列表里的下标；找不到返回 -1。
 */
export function findActiveRowIndex(keys: string[], activeKey: string | null): number {
  if (!activeKey) {
    return -1;
  }

  return keys.indexOf(activeKey);
}

/**
 * 从当前选中行推进到下一个 / 上一个。
 *
 * **到底不循环、到顶不循环** —— 面板都是短列表，循环会让用户按到底之后
 * 又跳回顶部：本来想停在最后一条，结果一按又回到第一条，很容易顺手回车
 * 打开了完全不相干的东西。宁可停在原地，也不要这种「意外」。
 *
 * 当前没有有效选中行时：`down` 从第一条开始、`up` 从最后一条开始
 * （用户已经用方向键表达了方向意图，就按那个方向的头开始）。
 */
export function moveActiveRowKey(options: {
  keys: string[];
  activeKey: string | null;
  direction: NavSidebarRowDirection;
}): string | null {
  const { keys, activeKey, direction } = options;

  if (keys.length === 0) {
    return null;
  }

  if (direction === 'first') {
    return keys[0] ?? null;
  }

  if (direction === 'last') {
    return keys[keys.length - 1] ?? null;
  }

  const activeIndex = findActiveRowIndex(keys, activeKey);

  if (activeIndex < 0) {
    return direction === 'down'
      ? keys[0] ?? null
      : keys[keys.length - 1] ?? null;
  }

  const nextIndex = direction === 'down' ? activeIndex + 1 : activeIndex - 1;

  // 到头就停在原地 —— 不循环。
  if (nextIndex < 0 || nextIndex >= keys.length) {
    return keys[activeIndex] ?? null;
  }

  return keys[nextIndex] ?? null;
}
