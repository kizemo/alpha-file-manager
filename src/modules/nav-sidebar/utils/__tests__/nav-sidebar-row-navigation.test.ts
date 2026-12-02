// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import { describe, expect, it } from 'vitest';
import {
  findActiveRowIndex,
  moveActiveRowKey,
} from '../nav-sidebar-row-navigation';

const KEYS = ['a', 'b', 'c'];

describe('findActiveRowIndex', () => {
  it('找到当前选中行的下标', () => {
    expect(findActiveRowIndex(KEYS, 'b')).toBe(1);
  });

  it('没有选中行、或选中行不在列表里时返回 -1', () => {
    expect(findActiveRowIndex(KEYS, null)).toBe(-1);
    expect(findActiveRowIndex(KEYS, 'zzz')).toBe(-1);
  });
});

describe('moveActiveRowKey', () => {
  it('空列表返回 null', () => {
    expect(moveActiveRowKey({
      keys: [],
      activeKey: null,
      direction: 'down',
    })).toBeNull();
    expect(moveActiveRowKey({
      keys: [],
      activeKey: null,
      direction: 'up',
    })).toBeNull();
    expect(moveActiveRowKey({
      keys: [],
      activeKey: null,
      direction: 'first',
    })).toBeNull();
    expect(moveActiveRowKey({
      keys: [],
      activeKey: null,
      direction: 'last',
    })).toBeNull();
  });

  it('没有有效选中行时，down 取第一个、up 取最后一个', () => {
    expect(moveActiveRowKey({
      keys: KEYS,
      activeKey: null,
      direction: 'down',
    })).toBe('a');
    expect(moveActiveRowKey({
      keys: KEYS,
      activeKey: 'zzz',
      direction: 'down',
    })).toBe('a');
    expect(moveActiveRowKey({
      keys: KEYS,
      activeKey: null,
      direction: 'up',
    })).toBe('c');
    expect(moveActiveRowKey({
      keys: KEYS,
      activeKey: 'zzz',
      direction: 'up',
    })).toBe('c');
  });

  it('down 取下一个、up 取上一个', () => {
    expect(moveActiveRowKey({
      keys: KEYS,
      activeKey: 'a',
      direction: 'down',
    })).toBe('b');
    expect(moveActiveRowKey({
      keys: KEYS,
      activeKey: 'c',
      direction: 'up',
    })).toBe('b');
  });

  it('到底不循环：停在最后一条', () => {
    expect(moveActiveRowKey({
      keys: KEYS,
      activeKey: 'c',
      direction: 'down',
    })).toBe('c');
  });

  it('到顶不循环：停在第一条', () => {
    expect(moveActiveRowKey({
      keys: KEYS,
      activeKey: 'a',
      direction: 'up',
    })).toBe('a');
  });

  it('first / last 取首末', () => {
    expect(moveActiveRowKey({
      keys: KEYS,
      activeKey: 'b',
      direction: 'first',
    })).toBe('a');
    expect(moveActiveRowKey({
      keys: KEYS,
      activeKey: 'b',
      direction: 'last',
    })).toBe('c');
  });

  it('只有一个元素时任何方向都还是它', () => {
    expect(moveActiveRowKey({
      keys: ['only'],
      activeKey: 'only',
      direction: 'down',
    })).toBe('only');
    expect(moveActiveRowKey({
      keys: ['only'],
      activeKey: 'only',
      direction: 'up',
    })).toBe('only');
    expect(moveActiveRowKey({
      keys: ['only'],
      activeKey: null,
      direction: 'down',
    })).toBe('only');
    expect(moveActiveRowKey({
      keys: ['only'],
      activeKey: null,
      direction: 'up',
    })).toBe('only');
  });

  it('阴性对照：方向反了不会移动选中行', () => {
    // 在 'b' 上按 up 应该去 'a'、按 down 应该去 'c'，
    // 两者都不该停在 'b' —— 这是「方向键真的动了」的反向判据。
    expect(moveActiveRowKey({
      keys: KEYS,
      activeKey: 'b',
      direction: 'up',
    })).not.toBe('b');
    expect(moveActiveRowKey({
      keys: KEYS,
      activeKey: 'b',
      direction: 'down',
    })).not.toBe('b');
    // first / last 在三行列表里也不该停在中间的 'b'。
    expect(moveActiveRowKey({
      keys: KEYS,
      activeKey: 'b',
      direction: 'first',
    })).not.toBe('b');
    expect(moveActiveRowKey({
      keys: KEYS,
      activeKey: 'b',
      direction: 'last',
    })).not.toBe('b');
  });
});
