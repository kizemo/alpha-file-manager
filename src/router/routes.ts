// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import HomePage from '@/modules/home/pages/home.vue';
import {
  BlocksIcon, FolderClosedIcon, BookmarkIcon, SettingsIcon, XIcon,
} from '@lucide/vue';
import type { RouteRecordRaw } from 'vue-router';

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
  {
    path: '/extensions',
    name: 'extensions',
    icon: BlocksIcon,
    component: () => import('@/modules/extensions/pages/extensions.vue'),
  },
];
