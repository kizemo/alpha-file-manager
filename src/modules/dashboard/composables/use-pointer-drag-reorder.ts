// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// FORK-MODIFICATION: 2026-12-03 —— 页面内排序用的指针拖拽。
//
// 为什么不用 HTML5 拖放：Windows 下 Tauri 默认在 WebView2 上装原生 OLE 拖放
// 处理器（`dragDropEnabled` 默认 true），它会在事件到达页面前把拖放吃掉 ——
// `dragstart` 会触发，`dragover` / `drop` / `dragleave` 永远不来。外部文件拖入
// （资源管理器 → 窗口）又必须用 Tauri 的原生事件、不能关掉它，所以页面内的
// 排序只能自己用 pointer 事件实现。
//
// 交互与仓库里既有的 `components/sortable-list` 保持一致：
//   - 按下后移动超过 4px 才算「开始拖」，否则只是一次点击；
//   - 拖动过程中在 `documentElement` 上挂一个 class，禁止选中文本、让光标变抓手；
//   - 松手时若命中落点就落定，否则什么都不做（不报错、不改动数据）。

import { onBeforeUnmount, ref } from 'vue';
import {
  getElementRect,
  type DropAxis,
} from '@/modules/dashboard/utils/drop-placement';
import {
  findPointerDropTarget,
  type PointerDropCandidate,
} from '@/modules/dashboard/utils/pointer-drop-target';
import type { DropPlacement } from '@/stores/storage/utils/favorites-order';

/** 按下后移动多少像素才算「开始拖」。 */
const DRAG_START_DISTANCE_PX = 4;

export interface PointerDragReorderOptions {
  /** 当前可放置的元素（DOM 顺序）。传 draggedKey 是为了只取同一组内的落点。 */
  getTargets: (draggedKey: string) => HTMLElement[];
  /** 从元素上取业务标识（收藏路径 / 分类 id）。取不到返回 null。 */
  getTargetKey: (element: HTMLElement) => string | null;
  /** 落点相对目标按哪个方向判定：横向网格用 horizontal，竖排列表用 vertical。 */
  axis: DropAxis;
  /** 拖动过程中的指示。命中为 null 表示当前没有落点。 */
  onHover: (targetKey: string | null, placement: DropPlacement | null) => void;
  /** 松手落定。 */
  onDrop: (draggedKey: string, targetKey: string, placement: DropPlacement) => void;
  /** 拖动结束（落定与取消都会走）。 */
  onFinish: () => void;
}

export function usePointerDragReorder(options: PointerDragReorderOptions) {
  const isDragging = ref(false);

  let stopTracking: (() => void) | null = null;

  function stop() {
    if (stopTracking) {
      stopTracking();
      stopTracking = null;
    }

    isDragging.value = false;
    document.documentElement.classList.remove('dashboard-pointer-dragging');
  }

  function collectCandidates(draggedKey: string): PointerDropCandidate[] {
    const candidates: PointerDropCandidate[] = [];

    for (const element of options.getTargets(draggedKey)) {
      const key = options.getTargetKey(element);
      const rect = getElementRect(element);

      if (key === null || rect === null || key === draggedKey) {
        continue;
      }

      candidates.push({
        key,
        rect,
      });
    }

    return candidates;
  }

  function startDrag(event: PointerEvent, draggedKey: string) {
    if (event.button !== 0) {
      return;
    }

    // 上一轮拖拽若因为「在窗口外松手」而没收到 pointerup，会留下没清掉的监听，
    // 结果是之后按任何手柄都没反应。先收干净，保证拖拽不会卡死成按了没动静。
    if (stopTracking) {
      stop();
      options.onHover(null, null);
      options.onFinish();
    }

    // 阻止浏览器的默认按下行为：避免选中文本、避免把图标当成可拖的图像。
    event.preventDefault();

    const startX = event.clientX;
    const startY = event.clientY;
    let started = false;
    let current: {
      key: string;
      placement: DropPlacement;
    } | null = null;

    function handleMove(moveEvent: PointerEvent) {
      if (!started) {
        const movedX = Math.abs(moveEvent.clientX - startX);
        const movedY = Math.abs(moveEvent.clientY - startY);

        if (movedX < DRAG_START_DISTANCE_PX && movedY < DRAG_START_DISTANCE_PX) {
          return;
        }

        started = true;
        isDragging.value = true;
        document.documentElement.classList.add('dashboard-pointer-dragging');
      }

      const hit = findPointerDropTarget(
        {
          x: moveEvent.clientX,
          y: moveEvent.clientY,
        },
        collectCandidates(draggedKey),
        options.axis,
      );

      current = hit;
      options.onHover(hit ? hit.key : null, hit ? hit.placement : null);
    }

    function handleUp() {
      stop();

      if (started && current) {
        options.onDrop(draggedKey, current.key, current.placement);
      }

      options.onFinish();
    }

    function handleCancel() {
      stop();
      options.onHover(null, null);
      options.onFinish();
    }

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleCancel);
    // 在窗口外松手时 pointerup 是收不到的（鼠标事件被别的窗口拿走），
    // 只靠 pointerup 会让这一轮拖拽永远挂着 —— 窗口失焦就是「手已经松了」的信号。
    window.addEventListener('blur', handleCancel);

    stopTracking = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleCancel);
      window.removeEventListener('blur', handleCancel);
      stopTracking = null;
    };
  }

  /** 取消当前拖拽（另一组拖拽开始、或组件卸载时用）。 */
  function cancel() {
    if (!stopTracking) {
      return;
    }

    stop();
    options.onHover(null, null);
    options.onFinish();
  }

  onBeforeUnmount(stop);

  return {
    isDragging,
    startDrag,
    cancel,
  };
}
