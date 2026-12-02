// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// FORK-MODIFICATION: 2026-12-03 —— 指针拖拽落点判定的单测。
//
// 这层是「页面内排序」能成立的关键：Windows 上 HTML5 的 dragover / drop 永远
// 不派发到页面（被 Tauri 的原生 OLE 拖放处理器吃掉），所以落点必须由我们自己
// 的 pointermove 事件算出来。判据同时覆盖「命中」「重叠取最上层」「空隙兜底」
// 「超距清空」四条分支，避免只测到一条就以为整条链通了。

import { describe, expect, it } from 'vitest';
import {
  findPointerDropTarget,
  getDistanceToRect,
  isPointInsideRect,
  type PointerDropCandidate,
} from '@/modules/dashboard/utils/pointer-drop-target';
import type { DropRect } from '@/modules/dashboard/utils/drop-placement';

function createRect(left: number, top: number, width: number, height: number): DropRect {
  return {
    left,
    top,
    right: left + width,
    bottom: top + height,
  };
}

function createCandidate(key: string, rect: DropRect): PointerDropCandidate {
  return {
    key,
    rect,
  };
}

describe('isPointInsideRect', () => {
  it('accepts a point strictly inside the rect', () => {
    expect(isPointInsideRect({
      x: 50,
      y: 50,
    }, createRect(0, 0, 100, 100))).toBe(true);
  });

  it('accepts a point exactly on the border', () => {
    const rect = createRect(0, 0, 100, 100);

    expect(isPointInsideRect({
      x: 0,
      y: 50,
    }, rect)).toBe(true);
    expect(isPointInsideRect({
      x: 100,
      y: 50,
    }, rect)).toBe(true);
  });

  it('rejects a point outside the rect', () => {
    expect(isPointInsideRect({
      x: 101,
      y: 50,
    }, createRect(0, 0, 100, 100))).toBe(false);
    expect(isPointInsideRect({
      x: 50,
      y: -1,
    }, createRect(0, 0, 100, 100))).toBe(false);
  });
});

describe('getDistanceToRect', () => {
  it('is zero for a point inside the rect', () => {
    expect(getDistanceToRect({
      x: 10,
      y: 10,
    }, createRect(0, 0, 100, 100))).toBe(0);
  });

  it('measures the horizontal gap to a rect on the right', () => {
    expect(getDistanceToRect({
      x: 130,
      y: 50,
    }, createRect(0, 0, 100, 100))).toBe(30);
  });

  it('measures the diagonal gap to a rect corner', () => {
    expect(getDistanceToRect({
      x: 103,
      y: 104,
    }, createRect(0, 0, 100, 100))).toBe(5);
  });
});

describe('findPointerDropTarget', () => {
  it('returns null when there is no candidate at all', () => {
    expect(findPointerDropTarget({
      x: 0,
      y: 0,
    }, [], 'horizontal')).toBeNull();
  });

  it('returns null when the pointer is farther away than maxDistance', () => {
    const candidates = [createCandidate('a', createRect(0, 0, 100, 100))];

    expect(findPointerDropTarget({
      x: 200,
      y: 50,
    }, candidates, 'horizontal')).toBeNull();
  });

  it('respects a custom maxDistance', () => {
    const candidates = [createCandidate('a', createRect(0, 0, 100, 100))];

    // 距离 20px：默认 32px 会命中，收紧到 10px 就不该命中。
    expect(findPointerDropTarget({
      x: 120,
      y: 50,
    }, candidates, 'horizontal')).not.toBeNull();
    expect(findPointerDropTarget({
      x: 120,
      y: 50,
    }, candidates, 'horizontal', 10)).toBeNull();
  });

  it('hits the candidate under the pointer', () => {
    const candidates = [
      createCandidate('a', createRect(0, 0, 100, 100)),
      createCandidate('b', createRect(100, 0, 100, 100)),
    ];

    expect(findPointerDropTarget({
      x: 150,
      y: 50,
    }, candidates, 'horizontal')).toEqual({
      key: 'b',
      placement: 'after',
    });
  });

  it('splits the target in half along the horizontal axis', () => {
    const candidates = [createCandidate('a', createRect(0, 0, 100, 100))];

    expect(findPointerDropTarget({
      x: 10,
      y: 50,
    }, candidates, 'horizontal')?.placement).toBe('before');
    expect(findPointerDropTarget({
      x: 90,
      y: 50,
    }, candidates, 'horizontal')?.placement).toBe('after');
  });

  it('splits the target in half along the vertical axis', () => {
    const candidates = [createCandidate('a', createRect(0, 0, 100, 100))];

    expect(findPointerDropTarget({
      x: 50,
      y: 10,
    }, candidates, 'vertical')?.placement).toBe('before');
    expect(findPointerDropTarget({
      x: 50,
      y: 90,
    }, candidates, 'vertical')?.placement).toBe('after');
  });

  it('prefers the smallest rect when two candidates overlap', () => {
    const candidates = [
      createCandidate('outer', createRect(0, 0, 300, 200)),
      createCandidate('inner', createRect(100, 50, 50, 50)),
    ];

    expect(findPointerDropTarget({
      x: 120,
      y: 70,
    }, candidates, 'horizontal')?.key).toBe('inner');
  });

  it('falls back to the nearest candidate when the pointer sits in a gap', () => {
    const candidates = [
      createCandidate('a', createRect(0, 0, 100, 100)),
      createCandidate('b', createRect(120, 0, 100, 100)),
    ];

    // 指针落在两格之间的 20px 空隙里，离 b 更近 → 落在 b。
    expect(findPointerDropTarget({
      x: 115,
      y: 50,
    }, candidates, 'horizontal')).toEqual({
      key: 'b',
      placement: 'before',
    });
  });

  it('does not fall back to a candidate beyond maxDistance', () => {
    const candidates = [
      createCandidate('a', createRect(0, 0, 100, 100)),
      createCandidate('b', createRect(300, 0, 100, 100)),
    ];

    expect(findPointerDropTarget({
      x: 200,
      y: 50,
    }, candidates, 'horizontal')).toBeNull();
  });
});
