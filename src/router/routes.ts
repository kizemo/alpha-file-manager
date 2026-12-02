// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import HomePage from '@/modules/home/pages/home.vue';
import { FolderClosedIcon, BookmarkIcon, SettingsIcon, XIcon } from '@lucide/vue';
import type { RouteRecordRaw } from 'vue-router';
import { buildSettingsCategoryLocation } from '@/modules/settings/utils/settings-category-query';

export function loadNavigatorRoute() {
  return import('@/modules/navigator/pages/navigator.vue');
}

// FORK-MODIFICATION 2026-12-03：主页退出左侧导航。
// `routes` 数组同时是侧边栏数据源（stores/runtime/app.ts 的 pages 逐项映射它），
// 所以主页必须从数组里摘掉，而不是加隐藏标记。页面本身保留：
// 老用户书签、深链、快捷键跳主页仍然可达，只是不再有导航入口。
export const homeRoute: RouteRecordRaw = {
  path: '/home',
  name: 'home',
  component: HomePage,
};

export const quickViewRoute: RouteRecordRaw = {
  path: '/quick-view',
  name: 'quick-view',
  component: () => import('@/modules/quick-view/pages/quick-view.vue'),
  meta: { layout: 'quick-view' },
};

export const printViewRoute: RouteRecordRaw = {
  path: '/print-view',
  name: 'print-view',
  component: () => import('@/modules/print-view/pages/print-view.vue'),
  meta: { layout: 'quick-view' },
};

export const extensionPageRoute: RouteRecordRaw = {
  path: '/extension/:fullPageId',
  name: 'extension-page',
  component: () => import('@/modules/extensions/pages/extension-page.vue'),
  meta: { keepAlive: true },
};

// FORK-MODIFICATION 2026-12-03：扩展功能并入设置页「拓展功能」分类。
//
// `routes` 数组同时是侧边栏数据源（stores/runtime/app.ts 的 pages 逐项映射它），
// 所以扩展功能必须从数组里摘掉，而不是加隐藏标记 —— 侧栏不再有扩展功能入口。
// 旧地址 `/extensions` 本身保留为隐藏路由：它重定向到设置页的「拓展功能」分类，
// 老书签、深链、`sigma.app.openExtensions`、Alt+5 都还能落到合并后的入口。
// query 原样带过去（`tab` / `editBinaries`），扩展子页签与二进制编辑的语义不丢。
export const extensionsRoute: RouteRecordRaw = {
  path: '/extensions',
  name: 'extensions',
  redirect: to => buildSettingsCategoryLocation('extensions', to.query),
};

export const routes: Array<RouteRecordRaw & { icon: typeof XIcon }> = [
  {
    path: '/navigator',
    name: 'navigator',
    icon: FolderClosedIcon,
    component: loadNavigatorRoute,
  },
  {
    path: '/dashboard',
    name: 'dashboard',
    icon: BookmarkIcon,
    component: () => import('@/modules/dashboard/pages/dashboard.vue'),
  },
  {
    path: '/settings',
    name: 'settings',
    icon: SettingsIcon,
    component: () => import('@/modules/settings/pages/settings.vue'),
  },
];
