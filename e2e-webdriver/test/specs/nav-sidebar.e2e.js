import assert from 'node:assert/strict';
import { $, browser } from '@wdio/globals';
import {
  focusWindowThatContainsMainSidebar,
  NAV_SIDEBAR_ROOT_SELECTOR,
  waitForPathname,
} from '../helpers/main-window.js';

// FORK-MODIFICATION 2026-12-03：扩展功能并入设置页「拓展功能」分类后，
// 侧栏不再有扩展功能入口；旧地址 `/extensions` 变成重定向到
// `/settings?settingsCategory=extensions`。
//
// 主页也不在侧栏里（2026-12-03 起从 `routes` 摘除，只保留深链可达），
// 所以循环里不能包含 `home` —— 那一项点不到按钮。
const SIDEBAR_ROUTE_NAMES = [
  'navigator',
  'dashboard',
  'settings',
];

const ROUTE_NAME_TO_PATHNAME = {
  navigator: '/navigator',
  dashboard: '/dashboard',
  settings: '/settings',
};

describe('Navigation sidebar', () => {
  it('opens each built-in page when its sidebar control is activated', async () => {
    await focusWindowThatContainsMainSidebar();

    const sidebar = $(NAV_SIDEBAR_ROOT_SELECTOR);
    await sidebar.waitForDisplayed();

    for (const routeName of SIDEBAR_ROUTE_NAMES) {
      const navButton = $(`button.nav-sidebar-item[value="${routeName}"]`);
      await navButton.waitForClickable({ timeout: 30000 });
      await navButton.click();

      const expectedPathname = ROUTE_NAME_TO_PATHNAME[routeName];
      await waitForPathname(expectedPathname);
    }
  });

  it('has no extensions entry in the sidebar', async () => {
    await focusWindowThatContainsMainSidebar();

    const sidebar = $(NAV_SIDEBAR_ROOT_SELECTOR);
    await sidebar.waitForDisplayed();

    const extensionsButton = $('button.nav-sidebar-item[value="extensions"]');

    assert.equal(await extensionsButton.isExisting(), false);
  });

  it('redirects /extensions to the settings extensions category', async () => {
    await focusWindowThatContainsMainSidebar();

    await browser.url('/extensions');

    await waitForPathname('/settings');

    await browser.waitUntil(async () => {
      const search = await browser.execute(() => window.location.search);
      return search.includes('settingsCategory=extensions');
    }, {
      timeout: 15000,
      timeoutMsg: 'Route did not become /settings?settingsCategory=extensions',
    });

    // 合并后的分类主体（扩展管理）必须真的渲染出来，而不是空白的设置页。
    const manager = $('.extensions-category');
    await manager.waitForDisplayed({ timeout: 30000 });
  });
});
