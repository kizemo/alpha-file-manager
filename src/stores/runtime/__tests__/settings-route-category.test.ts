// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// FORK-MODIFICATION 2026-12-03：回归测试。
// 背景：扩展功能并入设置页「拓展功能」分类后，`/extensions` 改成重定向到
// `/settings?settingsCategory=extensions`。设置页靠 URL 里的分类参数选中对应分类，
// 而磁盘里的用户设置是异步加载的 —— 如果深链只靠磁盘设置，选中的分类会被冲掉。
// 因此设置 store 增加了一个不落盘的深链覆盖（routeCategory）：
//   ① 深链覆盖优先于磁盘里记住的分类；
//   ② 用户手动切分类后覆盖立刻让位；
//   ③ init() 的归一化不得把覆盖冲掉。

import {
  beforeEach, describe, expect, it, vi,
} from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

const { userSettingsMock } = vi.hoisted(() => ({
  userSettingsMock: {
    userSettings: { settingsCurrentTab: 'general' } as { settingsCurrentTab: string },
    setUserSettingsStorage: vi.fn(),
  },
}));

vi.mock('@/localization', () => ({
  i18n: {
    global: {
      t: (key: string) => key,
      locale: { value: 'en' },
    },
  },
}));

vi.mock('@/stores/storage/user-settings', () => ({
  useUserSettingsStore: () => userSettingsMock,
}));

vi.mock('@/stores/runtime/platform', () => ({
  usePlatformStore: () => ({ isWindows: true }),
}));

vi.mock('@/stores/runtime/shortcuts', () => ({
  useShortcutsStore: () => ({}),
  formatShortcutKeys: () => '',
}));

vi.mock('@/stores/runtime/global-shortcuts', () => ({
  useGlobalShortcutsStore: () => ({}),
}));

vi.mock('@/stores/runtime/extensions', () => ({
  useExtensionsStore: () => ({}),
}));

import { useSettingsStore } from '@/stores/runtime/settings';

describe('settings store 深链分类覆盖', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    userSettingsMock.userSettings.settingsCurrentTab = 'general';
    userSettingsMock.setUserSettingsStorage.mockReset();
  });

  it('深链分类优先于磁盘里记住的分类', () => {
    const store = useSettingsStore();

    expect(store.setRouteCategory('extensions')).toBe(true);
    expect(store.currentTab).toBe('extensions');
  });

  it('非法分类被拒绝，不会把设置页带到不存在的分类上', () => {
    const store = useSettingsStore();

    expect(store.setRouteCategory('not-a-category')).toBe(false);
    expect(store.currentTab).toBe('general');
  });

  it('用户手动切分类后深链覆盖立刻让位', () => {
    const store = useSettingsStore();

    store.setRouteCategory('extensions');
    store.setCurrentTab('appearance');

    expect(store.currentTab).toBe('appearance');
    expect(userSettingsMock.setUserSettingsStorage).toHaveBeenCalledWith(
      'settingsCurrentTab',
      'appearance',
    );
  });

  it('init() 的归一化不会把深链覆盖冲掉', async () => {
    const store = useSettingsStore();

    store.setRouteCategory('extensions');
    await store.init();

    expect(store.currentTab).toBe('extensions');
  });

  it('深链覆盖不落盘', () => {
    const store = useSettingsStore();

    store.setRouteCategory('extensions');

    expect(userSettingsMock.setUserSettingsStorage).not.toHaveBeenCalled();
  });
});
