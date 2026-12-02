// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import { createRouter, createWebHistory } from 'vue-router';
import type { RouteRecordRaw } from 'vue-router';
import { markNavigatorLayoutResetPending } from '@/modules/navigator/components/info-panel/composables/use-info-panel-layout';
import {
  routes, homeRoute, quickViewRoute, printViewRoute, extensionPageRoute, extensionsRoute,
} from './routes';

// FORK-MODIFICATION 2026-12-03：根路径重定向到导航器。
// 这条 redirect 故意不放进 routes.ts 的 `routes` 数组 —— 那个数组同时驱动侧边栏。
const rootRedirectRoute: RouteRecordRaw = {
  path: '/',
  name: 'root',
  redirect: { name: 'navigator' },
};

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    rootRedirectRoute,
    ...routes,
    homeRoute,
    extensionsRoute,
    extensionPageRoute,
    quickViewRoute,
    printViewRoute,
  ],
});

router.beforeEach((to, from) => {
  if (to.name === 'navigator' && from.name === 'extension-page') {
    markNavigatorLayoutResetPending();
  }
});

export default router;
