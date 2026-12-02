// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// 「网络驱动器」第三个标签页（用户 2026-12-02）。
//
// 盯四件事：
// 1. **第三个标签真的存在** —— 只在 sections.ts 里把联合类型加上，
//    界面上的页签不会自己长出来。
// 2. **store 的分区请求能落到它上面**，而且**设置页已经开着的时候**再来一次
//    请求也要能切过去（用户是从侧边栏悬停面板里点进来的，那时设置页可能早就开着）。
// 3. 这一节**只列网络驱动器**，不把本地盘、也不把 FTP 连接混进来。
// 4. 「添加网络驱动器」复用既有的 `mapNetworkDrive` 文案键与 `MountDialog mode="network"`。

import {
  beforeEach, describe, expect, it, vi,
} from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { flushPromises, mount } from '@vue/test-utils';
import RemoteCategory from '@/modules/settings/ui/categories/remote/index.vue';
import { useRemoteConnectionsStore } from '@/stores/storage/remote-connections';
import type { DriveInfo } from '@/types/drive-info';

const { invokeMock, lazyStoreSaveMock, storageContents, mockDrives } = vi.hoisted(() => ({
  invokeMock: vi.fn(),
  lazyStoreSaveMock: vi.fn(),
  storageContents: new Map<string, unknown>(),
  mockDrives: [] as unknown[],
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
  invoke: (...args: unknown[]) => invokeMock(...args),
}));

vi.mock('@/stores/storage/user-paths', () => ({
  useUserPathsStore: () => ({
    customPaths: {
      appUserDataDir: '/tmp/user-data',
      appUserDataRemoteConnectionsPath: '/tmp/user-data/user-remote-connections.json',
    },
  }),
}));

// 整个 barrel 换成替身：`@/modules/settings` 的 index 会把 pages/settings.vue 与
// nav.vue 都导出进来，会一路拖到 router，在测试环境里直接崩。
vi.mock('@/modules/settings', () => ({
  SettingsItem: {
    props: ['title', 'description', 'icon'],
    template: `
      <section class="settings-view-item">
        <slot name="title-suffix" />
        <slot />
      </section>
    `,
  },
}));

// 盘符列表换成受控的替身：真实实现会轮询后端，测试里不需要。
vi.mock('@/modules/home/composables/use-drives', async () => {
  const { ref } = await import('vue');

  return {
    useDrives: () => ({ drives: ref(mockDrives) }),
  };
});

/**
 * i18n 打回键名，这样断言可以直接对键，不受翻译影响。
 */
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

function mountedCategory() {
  return mount(RemoteCategory, {
    global: {
      plugins: [createI18nStubPlugin()],
      stubs: {
        Select: true,
        SelectTrigger: true,
        SelectContent: true,
        SelectItem: true,
        SelectValue: true,
        Checkbox: true,
        // 映射对话框不测它自己（那是主页那套表单），只测「设置页是不是这样接的」。
        MountDialog: {
          props: ['open', 'mode'],
          template: `
            <div
              data-test="mount-dialog"
              :data-open="open ? 'true' : 'false'"
              :data-mode="mode"
            />
          `,
        },
      },
    },
  });
}

/** 造一个盘符条目（字段与 `DriveInfo` 一致，测试里只用到显示相关的几个）。 */
function makeDrive(overrides: Partial<DriveInfo>): DriveInfo {
  return {
    name: '本地磁盘',
    path: 'C:\\',
    mount_point: 'C:\\',
    file_system: 'NTFS',
    drive_type: 'SSD',
    total_space: 100 * 1024 * 1024 * 1024,
    available_space: 50 * 1024 * 1024 * 1024,
    used_space: 50 * 1024 * 1024 * 1024,
    percent_used: 50,
    is_removable: false,
    is_read_only: false,
    is_mounted: true,
    device_path: 'C:\\',
    ...overrides,
  };
}

/** 换掉受控的盘符列表（原地改，替身里的 ref 读到的就是最新值）。 */
function setDrives(drives: DriveInfo[]): void {
  mockDrives.length = 0;
  mockDrives.push(...drives);
}

const FTP_CONNECTION = {
  id: 'c1',
  name: '机房服务器',
  protocol: 'ftp' as const,
  host: 'ftp.example.com',
  port: 21,
  username: '',
  initialPath: '/',
  proxy: {
    kind: 'direct' as const,
  },
};

describe('远程设置分类的第三个标签页（网络驱动器）', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    invokeMock.mockReset();
    invokeMock.mockImplementation(async (command: string) => {
      if (command === 'get_startup_storage_bootstrap') {
        return {};
      }

      if (command === 'remote_list_known_hosts') {
        return [];
      }

      return undefined;
    });
    lazyStoreSaveMock.mockReset();
    storageContents.clear();
    setDrives([]);
  });

  it('页签栏里有第三个标签', async () => {
    const wrapper = mountedCategory();
    await flushPromises();

    expect(wrapper.find('[data-test="tab-netdisk"]').exists()).toBe(true);
    expect(wrapper.find('[data-test="tab-remote"]').exists()).toBe(true);
    expect(wrapper.find('[data-test="tab-network"]').exists()).toBe(true);
  });

  it('分区请求能直接落到第三个标签上', async () => {
    const store = useRemoteConnectionsStore();
    store.requestRemoteSection('network');

    const wrapper = mountedCategory();
    await flushPromises();

    expect(wrapper.find('[data-test="network-drives"]').exists()).toBe(true);
  });

  // 用户 2026-12-02：入口在侧边栏的悬停面板里，而设置页**可能早就开着** ——
  // 这种情况下不能再要求「页面重新挂载一次」，必须当场切过去。
  it('设置页已经开着的时候，再来一次请求也能切过去', async () => {
    const wrapper = mountedCategory();
    await flushPromises();
    expect(wrapper.find('[data-test="network-drives"]').exists()).toBe(false);

    const store = useRemoteConnectionsStore();
    store.requestRemoteSection('network');
    await flushPromises();

    expect(wrapper.find('[data-test="network-drives"]').exists()).toBe(true);
  });

  it('连续两次请求同一个分区，第二次也要被看见', async () => {
    const wrapper = mountedCategory();
    await flushPromises();

    const store = useRemoteConnectionsStore();
    store.requestRemoteSection('network');
    store.requestRemoteSection('network');
    await flushPromises();

    expect(wrapper.find('[data-test="network-drives"]').exists()).toBe(true);
  });

  it('第三个标签下不显示 FTP 连接列表', async () => {
    storageContents.set('connections', [FTP_CONNECTION]);

    const store = useRemoteConnectionsStore();
    store.requestRemoteSection('network');

    const wrapper = mountedCategory();
    await flushPromises();

    expect(wrapper.find('[data-test="network-drives"]').exists()).toBe(true);
    expect(wrapper.find('[data-test="entry-c1"]').exists()).toBe(false);
  });

  it('只列网络驱动器，不把本地盘混进来', async () => {
    setDrives([
      makeDrive({
        name: '共享盘',
        path: 'Z:\\',
        mount_point: 'Z:\\',
        drive_type: 'Network',
        file_system: 'SMB',
      }),
      makeDrive({
        name: '本地磁盘',
        path: 'C:\\',
      }),
    ]);

    const store = useRemoteConnectionsStore();
    store.requestRemoteSection('network');

    const wrapper = mountedCategory();
    await flushPromises();

    const section = wrapper.find('[data-test="network-drives"]');
    expect(section.exists()).toBe(true);
    expect(section.text()).toContain('共享盘');
    expect(section.text()).not.toContain('本地磁盘');
  });

  it('「添加网络驱动器」复用既有文案键，并打开网络模式的映射对话框', async () => {
    const store = useRemoteConnectionsStore();
    store.requestRemoteSection('network');

    const wrapper = mountedCategory();
    await flushPromises();

    const addButton = wrapper.find('[data-test="add-network-drive"]');
    expect(addButton.exists()).toBe(true);
    // i18n 打回键名 —— 断言的是「用的是既有那个键」，不是「文案长什么样」。
    expect(addButton.text()).toContain('mapNetworkDrive');

    const dialog = wrapper.find('[data-test="mount-dialog"]');
    expect(dialog.attributes('data-mode')).toBe('network');
    expect(dialog.attributes('data-open')).toBe('false');

    await addButton.trigger('click');
    await flushPromises();

    expect(wrapper.find('[data-test="mount-dialog"]').attributes('data-open')).toBe('true');
  });

  it('空态文案用的是既定的那个键', async () => {
    const store = useRemoteConnectionsStore();
    store.requestRemoteSection('network');

    const wrapper = mountedCategory();
    await flushPromises();

    const section = wrapper.find('[data-test="network-drives"]');
    expect(section.find('[data-test="empty"]').text()).toBe('settings.remote.emptyNetwork');
  });

  describe('store 侧的一次性请求', () => {
    it('第三个分区装得下，消费即清空', async () => {
      const store = useRemoteConnectionsStore();

      store.requestRemoteSection('network');
      expect(store.pendingSection).toBe('network');
      expect(store.consumeRemoteSection()).toBe('network');
      expect(store.pendingSection).toBeNull();
      expect(store.consumeRemoteSection()).toBeNull();
    });

    it('每次请求都让计数变化 —— 已挂载的页面靠它响应', async () => {
      const store = useRemoteConnectionsStore();
      const before = store.sectionRequestCount;

      store.requestRemoteSection('network');
      store.requestRemoteSection('network');

      expect(store.sectionRequestCount).toBe(before + 2);
    });

    it('请求被消费掉之后，再进这一页不会被拽回第三个标签', async () => {
      const store = useRemoteConnectionsStore();
      store.requestRemoteSection('network');

      const first = mountedCategory();
      await flushPromises();
      expect(first.find('[data-test="network-drives"]').exists()).toBe(true);
      first.unmount();

      const second = mountedCategory();
      await flushPromises();

      expect(second.find('[data-test="network-drives"]').exists()).toBe(false);
    });
  });
});
