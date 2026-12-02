// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// FORK-ADDED（2026-12-01，任务③）：「位置」页「个人文件」分区取数模块的单测。
// 覆盖：定义顺序 / 纯函数构建（deleted、title/path 覆盖、custom:* 追加、归一化去重、
// i18n 回落）/ Known Folder 缓存生命周期（部分失败重试）/ refresh 的 store 读法与降级。

import {
  beforeAll, beforeEach, describe, expect, it, vi,
} from 'vitest';
import type { UserDirectoriesCustomizations } from '@/types/user-settings';
import normalizePath from '@/utils/normalize-path';

const h = vi.hoisted(() => {
  const translations: Record<string, string> = {
    'userDirs.home': 'Home',
    'userDirs.desktop': 'Desktop',
    'userDirs.downloads': 'Downloads',
    'userDirs.documents': 'Documents',
    'userDirs.pictures': 'Pictures',
    'userDirs.videos': 'Videos',
    'userDirs.music': 'Music',
  };
  const storeState = {
    userSettings: { userDirectories: {} as UserDirectoriesCustomizations },
  };
  const flags = { storeThrows: false };
  return {
    translations,
    storeState,
    flags,
    t: vi.fn((key: string) => translations[key] ?? key),
    useUserSettingsStore: vi.fn(() => {
      if (flags.storeThrows) {
        throw new Error('no active pinia');
      }

      return storeState;
    }),
    homeDir: vi.fn(),
    desktopDir: vi.fn(),
    downloadDir: vi.fn(),
    documentDir: vi.fn(),
    pictureDir: vi.fn(),
    videoDir: vi.fn(),
    audioDir: vi.fn(),
  };
});

vi.mock('@tauri-apps/api/path', () => ({
  homeDir: h.homeDir,
  desktopDir: h.desktopDir,
  downloadDir: h.downloadDir,
  documentDir: h.documentDir,
  pictureDir: h.pictureDir,
  videoDir: h.videoDir,
  audioDir: h.audioDir,
}));

vi.mock('@/localization', () => ({
  i18n: { global: { t: h.t } },
}));

vi.mock('@/stores/storage/user-settings', () => ({
  useUserSettingsStore: h.useUserSettingsStore,
}));

import {
  buildPersonalLocationEntries,
  createPersonalDirEntry,
  ensurePersonalDirectoryPaths,
  getCachedPersonalLocationEntries,
  getPersonalDirectoryDefaultPaths,
  hasPersonalDirectoryDefaultsResolved,
  personalDirectoryDefinitions,
  refreshPersonalLocationEntries,
  resetPersonalDirectoryCache,
} from '@/utils/personal-directories';

const rawDefaults = {
  home: 'C:\\Users\\Test',
  desktop: 'C:\\Users\\Test\\Desktop',
  downloads: 'C:\\Users\\Test\\Downloads',
  documents: 'C:\\Users\\Test\\Documents',
  pictures: 'C:\\Users\\Test\\Pictures',
  videos: 'C:\\Users\\Test\\Videos',
  music: 'C:\\Users\\Test\\Music',
};

// 首次动态 import 会与 vitest mock 工厂的懒加载求值竞态（并发 Promise.all 时
// 拿到真实 @tauri-apps/api/path，2026-12-01 门禁二跑实测）。beforeAll 先串行
// 预热一次，后续动态 import 稳定命中 mock。
beforeAll(async () => {
  await import('@tauri-apps/api/path');
});

beforeEach(() => {
  resetPersonalDirectoryCache();
  vi.clearAllMocks();
  h.flags.storeThrows = false;
  h.storeState.userSettings.userDirectories = {};
  h.t.mockImplementation((key: string) => h.translations[key] ?? key);
  h.homeDir.mockResolvedValue(rawDefaults.home);
  h.desktopDir.mockResolvedValue(rawDefaults.desktop);
  h.downloadDir.mockResolvedValue(rawDefaults.downloads);
  h.documentDir.mockResolvedValue(rawDefaults.documents);
  h.pictureDir.mockResolvedValue(rawDefaults.pictures);
  h.videoDir.mockResolvedValue(rawDefaults.videos);
  h.audioDir.mockResolvedValue(rawDefaults.music);
});

describe('personalDirectoryDefinitions', () => {
  it('keeps the home-first definition order shared with the home page', () => {
    expect(personalDirectoryDefinitions.map(definition => definition.name)).toEqual([
      'home',
      'desktop',
      'downloads',
      'documents',
      'pictures',
      'videos',
      'music',
    ]);

    for (const definition of personalDirectoryDefinitions) {
      expect(definition.titleKey).toBe(`userDirs.${definition.name}`);
    }
  });

  it('binds each definition to its Tauri known-folder resolver', async () => {
    const resolved: string[] = [];

    for (const definition of personalDirectoryDefinitions) {
      resolved.push(await definition.pathFn());
    }

    expect(resolved).toEqual([
      rawDefaults.home,
      rawDefaults.desktop,
      rawDefaults.downloads,
      rawDefaults.documents,
      rawDefaults.pictures,
      rawDefaults.videos,
      rawDefaults.music,
    ]);
    expect(h.homeDir).toHaveBeenCalledTimes(1);
    expect(h.audioDir).toHaveBeenCalledTimes(1);
  });
});

describe('buildPersonalLocationEntries', () => {
  it('builds all seven entries with translated names and normalized real paths', () => {
    const entries = buildPersonalLocationEntries({}, rawDefaults, h.t);
    expect(entries.map(entry => entry.name)).toEqual([
      'Home',
      'Desktop',
      'Downloads',
      'Documents',
      'Pictures',
      'Videos',
      'Music',
    ]);
    expect(entries.map(entry => entry.path)).toEqual(
      personalDirectoryDefinitions.map(definition => normalizePath(rawDefaults[definition.name as keyof typeof rawDefaults])),
    );

    for (const entry of entries) {
      expect(entry.location_group).toBe('personal');
      expect(entry.is_dir).toBe(true);
      expect(entry.is_file).toBe(false);
    }
  });

  it('carries the semantic icon and the directory id on every entry', () => {
    const entries = buildPersonalLocationEntries({
      pictures: { icon: 'CameraIcon' },
    }, rawDefaults, h.t);
    expect(entries.map(entry => entry.icon_name)).toEqual([
      'HomeIcon',
      'MonitorIcon',
      'DownloadIcon',
      'FileTextIcon',
      'CameraIcon',
      'VideoIcon',
      'MusicIcon',
    ]);
    expect(entries.map(entry => entry.personal_directory_id)).toEqual([
      'home',
      'desktop',
      'downloads',
      'documents',
      'pictures',
      'videos',
      'music',
    ]);
  });

  it('gives custom folders their own id and a folder icon by default', () => {
    const entries = buildPersonalLocationEntries({
      'custom:projects': {
        path: 'E:\\Projects',
        icon: 'CodeIcon',
      },
      'custom:plain': {
        path: 'E:\\Plain',
      },
    }, rawDefaults, h.t);
    expect(entries[7]?.icon_name).toBe('CodeIcon');
    expect(entries[7]?.personal_directory_id).toBe('custom:projects');
    expect(entries[8]?.icon_name).toBe('FolderIcon');
    expect(entries[8]?.personal_directory_id).toBe('custom:plain');
  });

  it('honors deleted flags, trimmed title/path overrides and missing defaults', () => {
    const customizations: UserDirectoriesCustomizations = {
      home: { deleted: true },
      desktop: {
        title: '  My Desk  ',
        path: '  D:\\OneDrive\\Desktop  ',
      },
      music: { title: 'Tunes' },
    };
    const entries = buildPersonalLocationEntries(customizations, {
      ...rawDefaults,
      music: '',
    }, h.t);
    expect(entries.map(entry => entry.name)).toEqual([
      'My Desk',
      'Downloads',
      'Documents',
      'Pictures',
      'Videos',
    ]);
    expect(entries[0]?.path).toBe(normalizePath('D:\\OneDrive\\Desktop'));
  });

  it('appends custom folders after system folders in insertion order', () => {
    const customizations: UserDirectoriesCustomizations = {
      'custom:removed': {
        path: 'E:\\Gone',
        deleted: true,
      },
      'custom:pathless': { title: 'No Path' },
      'custom:projects': { path: 'E:\\Projects' },
      'custom:backup': {
        title: 'Backup',
        path: 'E:\\Backup',
      },
    };
    const entries = buildPersonalLocationEntries(customizations, rawDefaults, h.t);
    expect(entries).toHaveLength(9);
    expect(entries[7]?.name).toBe('Projects');
    expect(entries[7]?.path).toBe(normalizePath('E:\\Projects'));
    expect(entries[8]?.name).toBe('Backup');
  });

  it('deduplicates custom folders pointing at an already listed path', () => {
    const customizations: UserDirectoriesCustomizations = {
      'custom:dup': {
        title: 'Desk Again',
        path: rawDefaults.desktop,
      },
    };
    const entries = buildPersonalLocationEntries(customizations, rawDefaults, h.t);
    expect(entries).toHaveLength(7);
    expect(entries.some(entry => entry.name === 'Desk Again')).toBe(false);
  });

  it('falls back to the key tail when the locale returns the key or an empty string', () => {
    h.t.mockImplementationOnce((key: string) => key);
    expect(buildPersonalLocationEntries({}, rawDefaults, h.t)[0]?.name).toBe('home');
    h.t.mockImplementationOnce(() => '');
    expect(buildPersonalLocationEntries({}, rawDefaults, h.t)[0]?.name).toBe('home');
  });

  it('falls back to key tails without a translate function and never touches i18n', () => {
    const entries = buildPersonalLocationEntries({}, rawDefaults);
    expect(entries.map(entry => entry.name)).toEqual([
      'home',
      'desktop',
      'downloads',
      'documents',
      'pictures',
      'videos',
      'music',
    ]);
    expect(h.t).not.toHaveBeenCalled();
  });
});

describe('createPersonalDirEntry', () => {
  it('creates a personal-group directory entry carrying the semantic icon and directory id', () => {
    const entry = createPersonalDirEntry('C:/Users/Test/Desktop', 'Desktop', {
      iconName: 'MonitorIcon',
      directoryId: 'desktop',
    });
    expect(entry.location_group).toBe('personal');
    expect(entry.is_dir).toBe(true);
    expect(entry.is_file).toBe(false);
    expect(entry.size).toBe(0);
    expect(entry.ext).toBeNull();
    expect(entry.mime).toBeNull();
    expect(entry.item_count).toBeNull();
    expect(typeof entry.modified_time).toBe('number');
    expect(typeof entry.accessed_time).toBe('number');
    expect(typeof entry.created_time).toBe('number');
    expect(entry.icon_name).toBe('MonitorIcon');
    expect(entry.personal_directory_id).toBe('desktop');
    expect('icon' in entry).toBe(false);
  });

  it('leaves the icon and directory id empty when the caller passes nothing', () => {
    const entry = createPersonalDirEntry('C:/Users/Test/Desktop', 'Desktop');
    expect(entry.icon_name).toBeNull();
    expect(entry.personal_directory_id).toBeNull();
  });
});

describe('known folder cache lifecycle', () => {
  it('starts empty and resolves all seven folders exactly once', async () => {
    expect(getPersonalDirectoryDefaultPaths()).toBeNull();
    expect(hasPersonalDirectoryDefaultsResolved()).toBe(false);
    expect(getCachedPersonalLocationEntries()).toEqual([]);

    const resolved = await ensurePersonalDirectoryPaths();
    expect(Object.keys(resolved)).toHaveLength(7);
    expect(resolved.desktop).toBe(normalizePath(rawDefaults.desktop));
    expect(hasPersonalDirectoryDefaultsResolved()).toBe(true);

    const again = await ensurePersonalDirectoryPaths();
    expect(again).toBe(resolved);
    expect(h.desktopDir).toHaveBeenCalledTimes(1);
  });

  it('keeps partial results and retries only the failed folder', async () => {
    h.videoDir.mockRejectedValueOnce(new Error('known folder unavailable'));
    const partial = await ensurePersonalDirectoryPaths();
    expect(Object.keys(partial)).toHaveLength(6);
    expect(partial.videos).toBeUndefined();
    expect(hasPersonalDirectoryDefaultsResolved()).toBe(false);

    const complete = await ensurePersonalDirectoryPaths();
    expect(complete.videos).toBe(normalizePath(rawDefaults.videos));
    expect(hasPersonalDirectoryDefaultsResolved()).toBe(true);
    expect(h.videoDir).toHaveBeenCalledTimes(2);
    expect(h.homeDir).toHaveBeenCalledTimes(1);
  });
});

describe('refreshPersonalLocationEntries', () => {
  it('reads userDirectories from userSettings and caches the returned array', async () => {
    h.storeState.userSettings.userDirectories = { desktop: { title: 'Work Desk' } };
    const entries = await refreshPersonalLocationEntries();
    expect(entries[1]?.name).toBe('Work Desk');
    expect(getCachedPersonalLocationEntries()).toBe(entries);
  });

  it('re-translates on every refresh so language switches take effect', async () => {
    const first = await refreshPersonalLocationEntries();
    expect(first[0]?.name).toBe('Home');
    h.t.mockImplementation((key: string) => (key === 'userDirs.home' ? '主目录' : (h.translations[key] ?? key)));
    const second = await refreshPersonalLocationEntries();
    expect(second[0]?.name).toBe('主目录');
    expect(h.homeDir).toHaveBeenCalledTimes(1);
  });

  it('degrades to an empty cache when the settings store is unavailable', async () => {
    h.flags.storeThrows = true;
    const entries = await refreshPersonalLocationEntries();
    expect(entries).toEqual([]);
    expect(getCachedPersonalLocationEntries()).toEqual([]);
  });
});
