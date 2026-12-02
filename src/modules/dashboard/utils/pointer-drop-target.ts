// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// FORK-MODIFICATION: 2026-12-03 —— 指针拖拽的落点判定（纯函数，便于单测）。
//
// 为什么不用 HTML5 的 dragover：Windows 下 Tauri 默认在 WebView2 上装原生 OLE
// 拖放处理器（`dragDropEnabled` 默认 true），它在事件到达页面前就把拖放吃掉 ——
// `dragstart` 会触发，`dragover` / `drop` / `dragleave` 永远不来，页面内的
// HTML5 拖拽排序在 Windows 上必然失效。而「资源管理器 → 窗口」的外部文件拖入
// 依赖的正是 Tauri 的原生事件、不能关掉，所以页面内的排序只能改成指针事件。
//
// 判定规则：
//   1. 优先取「包含指针」的矩形（重叠时取面积最小的那张 —— 它在最上层）；
//   2. 都不包含时取距离最近的那个 —— 网格卡片之间有空隙，指针停在空隙里
//      也要给出指示，否则松手会让人以为没反应；
//   3. 距离超过 maxDistance 视为已经离开这一组，清掉指示线。

import {
  getDropPlacement,
  type DropAxis,
  type DropRect,
} from './drop-placement';

export interface PointerDropCandidate {
  /** 业务标识（收藏路径 / 分类 id）。 */
  key: string;
  /** 目标元素的客户区矩形。 */
  rect: DropRect;
}

export interface PointerDropTarget {
  /** 落点所属的业务标识。 */
  key: string;
  /** 插到目标之前还是之后。 */
  placement: 'before' | 'after';
}

/** 指针是否落在矩形内（含边界）。 */
export function isPointInsideRect(
  point: {
    x: number;
    y: number;
  },
  rect: DropRect,
): boolean {
  return point.x >= rect.left
    && point.x <= rect.right
    && point.y >= rect.top
    && point.y <= rect.bottom;
}

/** 指针到矩形的最短距离（落在矩形内部时为 0）。 */
export function getDistanceToRect(
  point: {
    x: number;
    y: number;
  },
  rect: DropRect,
): number {
  const dx = Math.max(rect.left - point.x, 0, point.x - rect.right);
  const dy = Math.max(rect.top - point.y, 0, point.y - rect.bottom);

  return Math.sqrt((dx * dx) + (dy * dy));
}

function getRectArea(rect: DropRect): number {
  return Math.max(0, rect.right - rect.left) * Math.max(0, rect.bottom - rect.top);
}

/**
 * 找出指针当前应落在哪个候选上。
 *
 * 没有命中时返回 null —— 调用方据此收起指示线。
 */
export function findPointerDropTarget(
  point: {
    x: number;
    y: number;
  },
  candidates: PointerDropCandidate[],
  axis: DropAxis,
  maxDistance = 32,
): PointerDropTarget | null {
  if (candidates.length === 0) {
    return null;
  }

  const inside = candidates.filter(candidate => isPointInsideRect(point, candidate.rect));

  if (inside.length > 0) {
    const smallest = inside.reduce((best, candidate) => (
      getRectArea(candidate.rect) < getRectArea(best.rect) ? candidate : best
    ));

    return {
      key: smallest.key,
      placement: getDropPlacement(point, smallest.rect, axis),
    };
  }

  let nearest: PointerDropCandidate | null = null;
  let nearestDistance = Number.POSITIVE_INFINITY;

  for (const candidate of candidates) {
    const distance = getDistanceToRect(point, candidate.rect);

    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearest = candidate;
    }
  }

  if (!nearest || nearestDistance > maxDistance) {
    return null;
  }

  return {
    key: nearest.key,
    placement: getDropPlacement(point, nearest.rect, axis),
  };
}
