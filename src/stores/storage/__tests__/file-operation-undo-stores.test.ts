// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// FORK-MODIFICATION 2026-11-29（批次 89，移植上游 f5834c2b）：
// 「移到回收站」的撤销要能把**被清掉的账**放回去 ——
//
// - `user-stats`：收藏、标签、历史、常用项；
// - `user-settings`：每个目录一份的导航器设置。
//
// 这两条都必须满足：
//
// 1. **删除之前**能拍下快照（删完就拍不到了）；
// 2. 恢复时不覆盖用户后来的改动（现存项优先）。

import {
  beforeEach, describe, expect, it, vi,
} from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { USER_SETTINGS_SCHEMA_VERSION } from '@/stores/schemas/user-settings';
import { useUserSettingsStore } from '@/stores/storage/user-settings';
import { useUserStatsStore } from '@/stores/storage/user-stats';
import type { StartupStorageFileBootstrap } from '@/stores/storage/utils/startup-storage-bootstrap';
import { DEFAULT_USER_STATS } from '@/types/user-stats';
import type {
  FavoriteItem,
  ItemTag,
  TaggedItem,
} from '@/types/user-stats';

const {
  lazyStoreGetMock,
  lazyStoreSaveMock,
  lazyStoreSetMock,
} = vi.hoisted(() => ({
  lazyStoreGetMock: vi.fn(),
  lazyStoreSaveMock: vi.fn(),
  lazyStoreSetMock: vi.fn(),
}));

vi.mock('@tauri-apps/plugin-store', () => ({
  LazyStore: class {
    async save(): Promise<void> {
      await lazyStoreSaveMock();
    }

    async get<T>(key: string): Promise<T | undefined> {
      return lazyStoreGetMock(key);
    }

    async set(key: string, value: unknown): Promise<void> {
      lazyStoreSetMock(key, value);
    }

    async entries(): Promise<[string, unknown][]> {
      return [];
    }
  },
}));

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(),
}));

vi.mock('@tauri-apps/plugin-os', () => ({
  locale: vi.fn(async () => null),
  platform: vi.fn(() => 'linux'),
}));

vi.mock('@tauri-apps/api/event', () => ({
  emit: vi.fn(async () => undefined),
  listen: vi.fn(async () => () => undefined),
}));

vi.mock('@tauri-apps/api/webview', () => ({
  getCurrentWebview: () => ({
    setZoom: vi.fn(async () => undefined),
    setZoomFactor: vi.fn(async () => undefined),
    on: vi.fn(async () => () => undefined),
  }),
}));

vi.mock('@/utils/app-dirs', () => ({
  appDataDir: vi.fn(),
  isIsolatedDataDir: vi.fn(async () => false),
}));

vi.mock('@/stores/storage/user-paths', () => ({
  useUserPathsStore: () => ({
    userPaths: {
      homeDir: 'C:/Users/aleks',
    },
    customPaths: {
      appUserDataStatsPath: '/tmp/user-data/user-stats.json',
      appUserDataSettingsPath: '/tmp/user-data/user-settings.json',
    },
  }),
}));

vi.mock('@/localization', () => ({
  i18n: {
    global: {
      t: (key: string) => key,
      locale: {
        value: 'en',
      },
    },
  },
}));

function createFavorite(path: string): FavoriteItem {
  return {
    path,
    addedAt: 1,
    isFile: false,
    categoryId: null,
  };
}

function createTag(id: string, name: string): ItemTag {
  return {
    id,
    name,
    color: '#000000',
  };
}

function createTaggedItem(path: string, tagIds: string[]): TaggedItem {
  return {
    path,
    tagIds,
    addedAt: 1,
    isFile: false,
  };
}

function createStatsBootstrap(data: Record<string, unknown>): StartupStorageFileBootstrap {
  return {
    path: '/tmp/user-data/user-stats.json',
    status: 'ready',
    data,
    schemaVersion: 1,
    error: null,
    recovery: null,
  };
}

function createUserSettingsBootstrap(): StartupStorageFileBootstrap {
  return {
    path: '/tmp/user-data/user-settings.json',
    status: 'ready',
    data: {
      __schemaVersion: USER_SETTINGS_SCHEMA_VERSION,
      theme: 'dark',
    },
    schemaVersion: USER_SETTINGS_SCHEMA_VERSION,
    error: null,
    recovery: null,
  };
}

const folderSettings = {
  layout: 'grid' as const,
  listSortColumn: 'modified' as const,
  listSortDirection: 'desc' as const,
  gridSortColumn: 'name' as const,
  gridSortDirection: 'asc' as const,
  showHiddenFiles: true,
};

beforeEach(() => {
  setActivePinia(createPinia());
  lazyStoreGetMock.mockReset();
  lazyStoreSaveMock.mockReset();
  lazyStoreSetMock.mockReset();
  stubMatchMedia();
});

// `user-settings` 初始化时会走 `useTheme`，那里要读 `window.matchMedia`；
// 测试环境里没有这个实现，不补上就直接抛「window.matchMedia is not a function」。
function stubMatchMedia(): void {
  if (typeof window === 'undefined') {
    return;
  }

  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
    })),
  });
}

describe('user stats snapshot and restore around the trash undo', () => {
  it('takes a snapshot before the deletion and puts the items back', async () => {
    const store = useUserStatsStore();

    await store.init(createStatsBootstrap({
      ...DEFAULT_USER_STATS,
      favorites: [createFavorite('/docs/a.txt')],
      tags: [createTag('tag-x', 'X')],
      taggedItems: [createTaggedItem('/docs/a.txt', ['tag-x'])],
    }));

    // 快照必须在删除**之前**拍 —— 删除会把这几本账清空。
    const snapshot = store.getItemsUnderPaths(['/docs/a.txt']);

    expect(snapshot.favorites.map(item => item.path)).toEqual(['/docs/a.txt']);
    expect(snapshot.taggedItems.map(item => item.path)).toEqual(['/docs/a.txt']);
    expect(snapshot.history).toEqual([]);
    expect(snapshot.frequentItems).toEqual([]);

    await store.handlePathsDeleted(['/docs/a.txt']);

    expect(store.userStats.favorites).toEqual([]);
    expect(store.userStats.taggedItems).toEqual([]);

    await store.restoreItems(snapshot);

    expect(store.userStats.favorites.map(item => item.path)).toEqual(['/docs/a.txt']);
    expect(store.userStats.taggedItems.map(item => item.path)).toEqual(['/docs/a.txt']);
  });

  it('does not restore an item that is already there', async () => {
    const store = useUserStatsStore();

    await store.init(createStatsBootstrap({
      ...DEFAULT_USER_STATS,
      favorites: [createFavorite('/docs/a.txt')],
    }));

    const snapshot = store.getItemsUnderPaths(['/docs/a.txt']);

    await store.restoreItems(snapshot);

    expect(store.userStats.favorites.filter(item => item.path === '/docs/a.txt')).toHaveLength(1);
  });
});

describe('user settings folder settings snapshot and restore around the trash undo', () => {
  it('takes a snapshot of the folder settings and puts them back', async () => {
    const store = useUserSettingsStore();

    await store.init(createUserSettingsBootstrap());

    await store.set('navigator.folderSettings', {
      'C:/Users/aleks/Old': folderSettings,
      'C:/Users/aleks/Keep': folderSettings,
    });

    const snapshot = store.getFolderSettingsUnderPaths(['C:/Users/aleks/Old']);

    // 目录设置按**比较键**存（Windows 上小写），所以快照里的键是小写的。
    expect(Object.keys(snapshot)).toEqual(['c:/users/aleks/old']);

    await store.handlePathsDeleted(['C:/Users/aleks/Old']);

    expect(Object.keys(store.getFolderSettingsUnderPaths(['C:/Users/aleks/Old']))).toEqual([]);

    await store.restoreFolderSettings(snapshot);

    expect(Object.keys(store.getFolderSettingsUnderPaths(['C:/Users/aleks/Old'])))
      .toEqual(['c:/users/aleks/old']);
  });

  it('keeps the settings that are already there', async () => {
    const store = useUserSettingsStore();

    await store.init(createUserSettingsBootstrap());

    await store.set('navigator.folderSettings', {
      'C:/Users/aleks/Old': folderSettings,
    });

    const snapshot = store.getFolderSettingsUnderPaths(['C:/Users/aleks/Old']);

    await store.set('navigator.folderSettings', {
      'C:/Users/aleks/Old': {
        ...folderSettings,
        showHiddenFiles: false,
      },
    });

    await store.restoreFolderSettings(snapshot);

    // 现存的设置优先：恢复的是「被删掉的那部分」，不是覆盖用户后来的改动。
    expect(store.getFolderSettingsUnderPaths(['C:/Users/aleks/Old']))
      .toEqual({
        'c:/users/aleks/old': {
          ...folderSettings,
          showHiddenFiles: false,
        },
      });
  });
});
