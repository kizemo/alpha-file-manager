// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// FORK-MODIFICATION: 2026-12-03 —— 指针拖拽 composable 的单测。
//
// 这层的行为就是「收藏能不能拖动排序」的全部依据，所以用例要覆盖四条边界：
//   1. 超过启动阈值（4px）才算开始拖，否则只是一次点击；
//   2. 命中落点 → 落定，并且带上 before / after；
//   3. 没命中落点 → 什么都不做（不报错、不改数据）；
//   4. 上一轮在窗口外松手（pointerup 收不到）之后，再按一次仍然能拖 ——
//      这是「拖拽彻底失灵」那个坑的回归防线。

import {
  describe, expect, it, vi, type Mock,
} from 'vitest';
import { defineComponent, h } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { usePointerDragReorder } from '@/modules/dashboard/composables/use-pointer-drag-reorder';
import type { DropPlacement } from '@/stores/storage/utils/favorites-order';

function createPointerEvent(clientX: number, clientY: number): PointerEvent {
  return {
    button: 0,
    clientX,
    clientY,
    preventDefault: vi.fn(),
  } as unknown as PointerEvent;
}

function createTargetElement(key: string, rect: {
  bottom: number;
  left: number;
  right: number;
  top: number;
}): HTMLElement {
  const element = document.createElement('div');

  element.dataset.dropKey = key;
  element.getBoundingClientRect = () => ({
    bottom: rect.bottom,
    height: rect.bottom - rect.top,
    left: rect.left,
    right: rect.right,
    top: rect.top,
    width: rect.right - rect.left,
    x: rect.left,
    y: rect.top,
    toJSON: () => ({}),
  }) as DOMRect;

  return element;
}

function dispatchPointerMove(clientX: number, clientY: number): void {
  window.dispatchEvent(new MouseEvent('pointermove', {
    bubbles: true,
    clientX,
    clientY,
  }));
}

function dispatchPointerUp(): void {
  window.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
}

function dispatchWindowBlur(): void {
  window.dispatchEvent(new Event('blur'));
}

interface DragHarness {
  onDrop: Mock<(draggedKey: string, targetKey: string, placement: DropPlacement) => void>;
  onFinish: Mock<() => void>;
  onHover: Mock<(key: string | null, placement: DropPlacement | null) => void>;
  startDrag: (event: PointerEvent, key: string) => void;
  wrapper: VueWrapper;
}

function createHarness(targets: HTMLElement[]): DragHarness {
  const onHover = vi.fn<(key: string | null, placement: DropPlacement | null) => void>();
  const onDrop = vi.fn<(draggedKey: string, targetKey: string, placement: DropPlacement) => void>();
  const onFinish = vi.fn<() => void>();
  let startDrag!: (event: PointerEvent, key: string) => void;

  const wrapper = mount(defineComponent({
    setup() {
      const api = usePointerDragReorder({
        axis: 'horizontal',
        getTargets: () => targets,
        getTargetKey: element => element.dataset.dropKey ?? null,
        onHover,
        onDrop,
        onFinish,
      });

      startDrag = api.startDrag;

      return () => h('div');
    },
  }));

  return {
    onDrop,
    onFinish,
    onHover,
    startDrag,
    wrapper,
  };
}

function createTwoTargets(): HTMLElement[] {
  return [
    createTargetElement('a', {
      bottom: 100,
      left: 0,
      right: 100,
      top: 0,
    }),
    createTargetElement('b', {
      bottom: 100,
      left: 100,
      right: 200,
      top: 0,
    }),
  ];
}

describe('usePointerDragReorder', () => {
  it('拖到目标右半区时落定为 after', () => {
    const harness = createHarness(createTwoTargets());

    harness.startDrag(createPointerEvent(10, 10), 'a');
    dispatchPointerMove(160, 50);
    dispatchPointerUp();

    expect(harness.onDrop).toHaveBeenCalledTimes(1);
    expect(harness.onDrop).toHaveBeenCalledWith('a', 'b', 'after');
    expect(harness.onFinish).toHaveBeenCalledTimes(1);
    expect(document.documentElement.classList.contains('dashboard-pointer-dragging')).toBe(false);

    harness.wrapper.unmount();
  });

  it('拖到目标左半区时落定为 before', () => {
    const harness = createHarness(createTwoTargets());

    harness.startDrag(createPointerEvent(10, 10), 'a');
    dispatchPointerMove(120, 50);
    dispatchPointerUp();

    expect(harness.onDrop).toHaveBeenCalledWith('a', 'b', 'before');

    harness.wrapper.unmount();
  });

  it('指针没落到任何候选上时不落定、不改数据', () => {
    const harness = createHarness(createTwoTargets());

    harness.startDrag(createPointerEvent(10, 10), 'a');
    dispatchPointerMove(600, 600);
    dispatchPointerUp();

    expect(harness.onDrop).not.toHaveBeenCalled();
    expect(harness.onHover).toHaveBeenLastCalledWith(null, null);
    expect(harness.onFinish).toHaveBeenCalledTimes(1);

    harness.wrapper.unmount();
  });

  it('移动不足 4px 时只是一次点击，不算拖动', () => {
    const harness = createHarness(createTwoTargets());

    harness.startDrag(createPointerEvent(10, 10), 'a');
    dispatchPointerMove(12, 11);
    dispatchPointerUp();

    expect(harness.onHover).not.toHaveBeenCalled();
    expect(harness.onDrop).not.toHaveBeenCalled();

    harness.wrapper.unmount();
  });

  it('上一轮没收到 pointerup 之后，再按一次仍然能拖', () => {
    // 反例场景：在窗口外松手 ⇒ pointerup 收不到 ⇒ 监听没被清掉。
    // 若不清理，第二轮按手柄会直接被忽略，于是「收藏拖拽彻底失灵」。
    const harness = createHarness(createTwoTargets());

    harness.startDrag(createPointerEvent(10, 10), 'a');
    dispatchPointerMove(160, 50);

    harness.startDrag(createPointerEvent(10, 10), 'b');
    dispatchPointerMove(10, 50);
    dispatchPointerUp();

    expect(harness.onDrop).toHaveBeenCalledTimes(1);
    expect(harness.onDrop).toHaveBeenCalledWith('b', 'a', 'before');

    harness.wrapper.unmount();
  });

  it('窗口失焦时结束拖拽并清掉拖动态', () => {
    const harness = createHarness(createTwoTargets());

    harness.startDrag(createPointerEvent(10, 10), 'a');
    dispatchPointerMove(160, 50);
    dispatchWindowBlur();

    expect(harness.onHover).toHaveBeenLastCalledWith(null, null);
    expect(harness.onFinish).toHaveBeenCalledTimes(1);
    expect(document.documentElement.classList.contains('dashboard-pointer-dragging')).toBe(false);

    dispatchPointerUp();

    expect(harness.onDrop).not.toHaveBeenCalled();

    harness.wrapper.unmount();
  });
});
