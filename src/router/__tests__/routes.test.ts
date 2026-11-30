// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// FORK-MODIFICATION 2026-12-03：`routes` 数组同时驱动左侧导航
// （stores/runtime/app.ts 的 pages 逐项映射它），主页已从数组摘除、
// 降级为隐藏路由 homeRoute（/home 仍可达）。本测试锁定这个结构，
// 防止后续改动把主页重新带回侧边栏。
import { describe, expect, it, vi } from 'vitest';
import { routes, homeRoute } from '../routes';

vi.mock('@/modules/home/pages/home.vue', () => ({ default: { name: 'HomePageStub' } }));

describe('sidebar routes', () => {
  it('does not include the home page in the sidebar routes array', () => {
    expect(routes.some(route => route.name === 'home')).toBe(false);
    expect(routes.some(route => route.path === '/home')).toBe(false);
  });

  it('lists navigator, dashboard, settings and extensions in that order', () => {
    expect(routes.map(route => route.name)).toEqual(['navigator', 'dashboard', 'settings', 'extensions']);
  });
});

describe('hidden home route', () => {
  it('keeps the home page reachable at /home', () => {
    expect(homeRoute.name).toBe('home');
    expect(homeRoute.path).toBe('/home');
  });
});
