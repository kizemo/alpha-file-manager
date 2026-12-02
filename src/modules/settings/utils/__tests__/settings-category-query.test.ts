// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// FORK-MODIFICATION 2026-12-03：扩展功能并入设置页「拓展功能」分类后，
// `/extensions` 改成重定向到 `/settings?settingsCategory=extensions`。
// 本测试锁定这层 URL 约定 —— 分类名、额外 query 的保留规则。

import { describe, expect, it } from 'vitest';
import {
  buildSettingsCategoryLocation,
  readSettingsCategoryFromQuery,
  SETTINGS_CATEGORY_QUERY_KEY,
} from '@/modules/settings/utils/settings-category-query';

describe('settings category query', () => {
  it('uses a stable query key', () => {
    expect(SETTINGS_CATEGORY_QUERY_KEY).toBe('settingsCategory');
  });

  it('builds a settings location carrying the category', () => {
    expect(buildSettingsCategoryLocation('extensions')).toEqual({
      name: 'settings',
      query: { settingsCategory: 'extensions' },
    });
  });

  it('keeps the extra query so sub tabs and binary editing survive the redirect', () => {
    expect(buildSettingsCategoryLocation('extensions', {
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

  it('never lets an extra query override the category', () => {
    const location = buildSettingsCategoryLocation('extensions', {
      settingsCategory: 'general',
    });

    expect(location.query?.settingsCategory).toBe('extensions');
  });

  it('reads the category back from a query', () => {
    expect(readSettingsCategoryFromQuery({ settingsCategory: 'extensions' })).toBe('extensions');
    expect(readSettingsCategoryFromQuery({})).toBeNull();
    expect(readSettingsCategoryFromQuery({ settingsCategory: '' })).toBeNull();
  });
});
