// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import { beforeEach, describe, expect, it } from 'vitest';
import {
  resetNavSidebarPanelState,
  useNavSidebarPanelState,
} from '../use-nav-sidebar-panel-state';

const panelState = useNavSidebarPanelState();

function createRect(top: number, left = 0, width = 100, height = 20) {
  return {
    top,
    left,
    width,
    height,
  };
}

describe('useNavSidebarPanelState', () => {
  beforeEach(() => {
    resetNavSidebarPanelState();
  });

  it('记住的 activeKey 还在列表里就还原它', () => {
    panelState.setActiveKey('quick-access', 'C:/work');

    expect(panelState.resolveActiveKey('quick-access', {
      keys: ['C:/home', 'C:/work'],
    })).toBe('C:/work');
  });

  it('记住的行没了就按垂直位置最近的那一行选', () => {
    // 记住的行是「坏样本」：它根本不在现在的列表里。
    panelState.setActiveKey('quick-access', 'gone');
    panelState.rememberActiveRect('quick-access', createRect(100));

    const keys = ['a', 'b', 'c'];
    const rects = [
      {
        key: 'a',
        ...createRect(0),
      },
      {
        key: 'b',
        ...createRect(100),
      },
      {
        key: 'c',
        ...createRect(200),
      },
    ];

    expect(panelState.resolveActiveKey('quick-access', {
      keys,
      rects,
    })).toBe('b');
  });

  it('既没有可用的行、也没有矩形时退到第一个', () => {
    panelState.setActiveKey('quick-access', 'gone');

    expect(panelState.resolveActiveKey('quick-access', { keys: ['a', 'b'] })).toBe('a');
  });

  it('空列表返回 null', () => {
    expect(panelState.resolveActiveKey('remote', { keys: [] })).toBeNull();
  });

  it('两个面板各记各的，互不干扰', () => {
    panelState.setActiveKey('quick-access', 'qa');
    panelState.setActiveKey('remote', 'remote');

    expect(panelState.getActiveKey('quick-access')).toBe('qa');
    expect(panelState.getActiveKey('remote')).toBe('remote');
  });

  it('scrollTop 能存取', () => {
    panelState.setScrollTop('quick-access', 128);

    expect(panelState.getScrollTop('quick-access')).toBe(128);
    expect(panelState.getScrollTop('remote')).toBe(0);
  });

  it('记住的矩形能取回来', () => {
    panelState.rememberActiveRect('remote', createRect(42, 8));

    expect(panelState.getRememberedActiveRect('remote')).toEqual(createRect(42, 8));
    expect(panelState.getRememberedActiveRect('quick-access')).toBeNull();
  });

  it('reset 之后状态清空', () => {
    panelState.setActiveKey('quick-access', 'qa');
    panelState.setScrollTop('quick-access', 10);
    panelState.rememberActiveRect('quick-access', createRect(1));

    resetNavSidebarPanelState();

    expect(panelState.getActiveKey('quick-access')).toBeNull();
    expect(panelState.getScrollTop('quick-access')).toBe(0);
    expect(panelState.getRememberedActiveRect('quick-access')).toBeNull();
  });
});
