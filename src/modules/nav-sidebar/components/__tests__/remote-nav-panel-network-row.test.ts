// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// 导航栏「远程」悬停面板里的**「网络驱动器」那一行**（2026-12-02 用户侧栏调整）。
//
// 这一行的落点是设置页「远程」分类的**第三个标签页**，但面板自己不跳转 ——
// 它只发 `open-network-settings`，由主会话去调 store 的
// `requestRemoteSection('network')` + `openSettingsTab('remote')`。
//
// 盯住三件事：
// 1. 行在（`data-test="remote-nav-network-settings"`），且排在「远程连接设置」正下方；
// 2. 点的只是 emit，**没有**顺带触发 `openSettings` / `open` —— 那是两件事；
// 3. 行标识（`data-nav-panel-row` + `data-nav-row-key`）齐全 ——
//    面板的 ↑/↓/Home/End/Enter 键盘导航全靠这两个属性收集行，
//    漏一个这一行就用键盘走不到、也选不中。

import {
  beforeEach, describe, expect, it, vi,
} from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { flushPromises, mount } from '@vue/test-utils';
import RemoteNavPanel from '@/modules/nav-sidebar/components/remote-nav-panel.vue';

const { lazyStoreSaveMock, storageContents } = vi.hoisted(() => ({
  lazyStoreSaveMock: vi.fn(),
  storageContents: new Map<string, unknown>(),
}));

vi.mock('@tauri-apps/plugin-store', () => ({
  LazyStore: class {
    async save(): Promise<void> {
      await lazyStoreSaveMock();
    }

    async get<T>(key: string): Promise<T | undefined> {
      return storageContents.get(key) as T | undefined;
    }

    async set(key: string, value: unknown): Promise<void> {
      storageContents.set(key, value);
    }
  },
}));

vi.mock('@tauri-apps/api/core', () => ({
  invoke: async (command: string) => {
    if (command === 'get_startup_storage_bootstrap') {
      return {};
    }

    return undefined;
  },
}));

vi.mock('@/stores/storage/user-paths', () => ({
  useUserPathsStore: () => ({
    customPaths: {
      appUserDataDir: '/tmp/user-data',
      appUserDataRemoteConnectionsPath: '/tmp/user-data/user-remote-connections.json',
    },
  }),
}));

function createI18nStubPlugin() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { createI18n } = require('vue-i18n');
  return createI18n({
    legacy: false,
    locale: 'en',
    fallbackWarn: false,
    missingWarn: false,
    messages: {} as Record<string, unknown>,
  });
}

function mountedPanel() {
  return mount(RemoteNavPanel, {
    global: {
      plugins: [createI18nStubPlugin()],
    },
  });
}

describe('导航栏远程面板的网络驱动器行', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    lazyStoreSaveMock.mockReset();
    storageContents.clear();
    storageContents.set('connections', []);
  });

  it('「网络驱动器」这一行在面板里，且排在「远程连接设置」正下方', async () => {
    const wrapper = mountedPanel();
    await flushPromises();

    const row = wrapper.find('[data-test="remote-nav-network-settings"]');
    expect(row.exists()).toBe(true);

    const html = wrapper.html();
    expect(html.indexOf('remote-nav-settings'))
      .toBeLessThan(html.indexOf('remote-nav-network-settings'));
  });

  it('行标识齐全：键盘导航靠 data-nav-panel-row + data-nav-row-key 收集行', async () => {
    const wrapper = mountedPanel();
    await flushPromises();

    const row = wrapper.find('[data-test="remote-nav-network-settings"]');
    expect(row.attributes('data-nav-panel-row')).toBe('remote');
    expect(row.attributes('data-nav-row-key')).toBe('network-settings');

    // 面板里所有能参与键盘导航的行，行标识都不能空。
    for (const element of wrapper.findAll('[data-nav-panel-row]')) {
      expect(element.attributes('data-nav-row-key')).toBeTruthy();
    }
  });

  it('点它只发 open-network-settings，不顺带打开设置页或某条连接', async () => {
    const wrapper = mountedPanel();
    await flushPromises();

    await wrapper.find('[data-test="remote-nav-network-settings"]').trigger('click');
    await flushPromises();

    expect(wrapper.emitted('open-network-settings')).toHaveLength(1);
    // 「跳设置页」和「打开某条连接」是另外两件事，别被这一行顺带触发。
    expect(wrapper.emitted('openSettings')).toBeUndefined();
    expect(wrapper.emitted('open')).toBeUndefined();
    expect(wrapper.emitted('edit')).toBeUndefined();
  });

  it('文案沿用既有的 networkDrives 键，不另造同义键', async () => {
    const wrapper = mountedPanel();
    await flushPromises();

    const row = wrapper.find('[data-test="remote-nav-network-settings"]');
    expect(row.text()).toContain('networkDrives');
  });
});
