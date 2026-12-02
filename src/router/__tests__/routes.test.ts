// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// FORK-MODIFICATION 2026-12-03：`routes` 数组同时驱动左侧导航
// （stores/runtime/app.ts 的 pages 逐项映射它），主页已从数组摘除、
// 降级为隐藏路由 homeRoute（/home 仍可达）。本测试锁定这个结构，
// 防止后续改动把主页重新带回侧边栏。
//
// 同批次：扩展功能并入设置页「拓展功能」分类 —— 侧栏同样不再有扩展功能入口，
// 旧地址 `/extensions` 降级为重定向路由，重定向到设置页的对应分类。
import { describe, expect, it, vi } from 'vitest';
import type { LocationQuery, RouteLocationRaw } from 'vue-router';
import { routes, homeRoute, extensionsRoute } from '../routes';

vi.mock('@/modules/home/pages/home.vue', () => ({ default: { name: 'HomePageStub' } }));

type ExtensionsRedirect = (to: { query: LocationQuery }) => RouteLocationRaw;

function callExtensionsRedirect(query: LocationQuery): RouteLocationRaw {
  const redirect = extensionsRoute.redirect as unknown as ExtensionsRedirect;

  return redirect({ query });
}

describe('sidebar routes', () => {
  it('does not include the home page in the sidebar routes array', () => {
    expect(routes.some(route => route.name === 'home')).toBe(false);
    expect(routes.some(route => route.path === '/home')).toBe(false);
  });

  it('lists navigator, dashboard and settings in that order', () => {
    expect(routes.map(route => route.name)).toEqual(['navigator', 'dashboard', 'settings']);
  });

  it('does not include the extensions page in the sidebar routes array', () => {
    expect(routes.some(route => route.name === 'extensions')).toBe(false);
    expect(routes.some(route => route.path === '/extensions')).toBe(false);
  });
});

describe('hidden home route', () => {
  it('keeps the home page reachable at /home', () => {
    expect(homeRoute.name).toBe('home');
    expect(homeRoute.path).toBe('/home');
  });
});

describe('extensions route', () => {
  it('keeps /extensions reachable as a redirect instead of a page', () => {
    expect(extensionsRoute.name).toBe('extensions');
    expect(extensionsRoute.path).toBe('/extensions');
    expect(typeof extensionsRoute.redirect).toBe('function');
    expect(extensionsRoute.component).toBeUndefined();
  });

  it('redirects to the settings page extensions category', () => {
    expect(callExtensionsRedirect({})).toEqual({
      name: 'settings',
      query: { settingsCategory: 'extensions' },
    });
  });

  it('keeps the original query so sub tabs and binary editing survive the redirect', () => {
    expect(callExtensionsRedirect({
      tab: 'installed',
      editBinaries: 'demo.extension',
    })).toEqual({
      name: 'settings',
      query: {
        tab: 'installed',
        editBinaries: 'demo.extension',
        settingsCategory: 'extensions',
      },
    });
  });
});
