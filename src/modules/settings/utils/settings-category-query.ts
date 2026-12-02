// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import type { LocationQuery, LocationQueryRaw, RouteLocationNamedRaw } from 'vue-router';

/**
 * 设置页顶部分类在 URL 上的 query 参数名。
 *
 * FORK-MODIFICATION 2026-12-03：扩展功能并入设置页「拓展功能」分类后，
 * 旧地址 `/extensions` 改成重定向到 `/settings?settingsCategory=extensions`，
 * 设置页据此选中对应分类 —— 老书签、深链、`sigma.app.openExtensions`、Alt+5
 * 都还能落到合并后的入口，而不是一个已经不存在的独立页面。
 */
export const SETTINGS_CATEGORY_QUERY_KEY = 'settingsCategory';

/**
 * 构造「打开设置页某个分类」的路由位置。
 *
 * 额外的 query（例如扩展子页签 `tab`、二进制编辑 `editBinaries`）原样带上，
 * 这样旧深链的语义不会在重定向里丢掉。
 */
export function buildSettingsCategoryLocation(
  category: string,
  query?: LocationQueryRaw,
): RouteLocationNamedRaw {
  return {
    name: 'settings',
    query: {
      ...query,
      [SETTINGS_CATEGORY_QUERY_KEY]: category,
    },
  };
}

/** 从 query 里读出设置页分类；没有或不是字符串时返回 null。 */
export function readSettingsCategoryFromQuery(query: LocationQuery | LocationQueryRaw): string | null {
  const value = query[SETTINGS_CATEGORY_QUERY_KEY];

  if (typeof value === 'string' && value.length > 0) {
    return value;
  }

  return null;
}
