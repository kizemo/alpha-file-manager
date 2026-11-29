// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// FORK-MODIFICATION 2026-11-29（批次 89，移植上游 f5834c2b）：搬走一批目录后，
// 标签页里指着旧路径的标签要跟着改到新路径（按前缀重映射）。
// 移动**不是**改名 —— 所以 `handlePathsMoved` 刻意不写 `lastRenamedPath`：
// 写了的话导航层会把它当成「有人改名了」，把当前目录跳到新路径那儿去。

import {
  beforeEach, describe, expect, it, vi,
} from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import type { Tab, TabGroup, Workspace } from '@/types/workspaces';

const {
  closeWindowMock,
  invokeMock,
  lazyStoreGetMock,
  lazyStoreSaveMock,
  lazyStoreSetMock,
  routerPushMock,
  toastCustomMock,
  updateInfoPanelMock,
  userSettingsMock,
} = vi.hoisted(() => ({
  closeWindowMock: vi.fn(),
  invokeMock: vi.fn(),
  lazyStoreGetMock: vi.fn(),
  lazyStoreSaveMock: vi.fn(),
  lazyStoreSetMock: vi.fn(),
  routerPushMock: vi.fn(),
  toastCustomMock: vi.fn(),
  updateInfoPanelMock: vi.fn(),
  userSettingsMock: {
    navigator: {
      lastTabCloseBehavior: 'createDefaultTab' as 'createDefaultTab' | 'closeWindow' | 'navigateToHomePage',
      defaultDirectory: {
        kind: 'userHome' as 'userHome' | 'locations' | 'custom',
        customPath: '',
      },
    },
  },
}));

vi.mock('@tauri-apps/api/core', () => ({
  invoke: invokeMock,
}));

vi.mock('@tauri-apps/api/window', () => ({
  getCurrentWindow: () => ({
    close: closeWindowMock,
  }),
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
  },
}));

vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (key: string) => key,
  }),
}));

vi.mock('@/router', () => ({
  default: {
    push: routerPushMock,
  },
}));

vi.mock('@/components/ui/toaster', () => ({
  toast: {
    custom: toastCustomMock,
  },
  ToastStatic: {},
}));

vi.mock('@/stores/runtime/navigator', () => ({
  useNavigatorStore: () => ({
    updateInfoPanel: updateInfoPanelMock,
  }),
}));

vi.mock('@/stores/storage/user-paths', () => ({
  useUserPathsStore: () => ({
    userPaths: {
      homeDir: 'C:/Users/aleks',
    },
    customPaths: {
      appUserDataWorkspacesPath: 'mock/user-workspaces.json',
    },
  }),
}));

vi.mock('@/stores/storage/user-settings', () => ({
  useUserSettingsStore: () => ({
    userSettings: userSettingsMock,
  }),
}));

import { useWorkspacesStore } from '@/stores/storage/workspaces';

describe('workspaces handlePathsMoved', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    closeWindowMock.mockReset();
    invokeMock.mockReset();
    lazyStoreGetMock.mockReset();
    lazyStoreSaveMock.mockReset();
    lazyStoreSetMock.mockReset();
    routerPushMock.mockReset();
    toastCustomMock.mockReset();
    updateInfoPanelMock.mockReset();
    userSettingsMock.navigator.lastTabCloseBehavior = 'createDefaultTab';
    userSettingsMock.navigator.defaultDirectory = {
      kind: 'userHome',
      customPath: '',
    };
  });

  it('remaps tab paths that point at a moved directory or its children', () => {
    const exactTab = createTab('exact-tab', 'C:/Users/aleks/Projects');
    const childTab = createTab('child-tab', 'C:/Users/aleks/Projects/alpha');
    const unrelatedTab = createTab('unrelated-tab', 'C:/Users/aleks/Documents');
    const workspacesStore = useWorkspacesStore();

    workspacesStore.workspaces = [
      createWorkspace([
        [exactTab, childTab, unrelatedTab],
      ]),
    ];

    workspacesStore.handlePathsMoved([
      {
        from: 'C:/Users/aleks/Projects',
        to: 'D:/Archive/Projects',
      },
    ]);

    expect(workspacesStore.currentTabGroup?.[0]?.path).toBe('D:/Archive/Projects');
    expect(workspacesStore.currentTabGroup?.[1]?.path).toBe('D:/Archive/Projects/alpha');
    expect(workspacesStore.currentTabGroup?.[2]?.path).toBe('C:/Users/aleks/Documents');
  });

  it('remaps closed tab group history entries as well', () => {
    const workspacesStore = useWorkspacesStore();

    workspacesStore.workspaces = [
      createWorkspace([
        [createTab('live-tab', 'C:/Users/aleks/Projects')],
      ]),
    ];
    workspacesStore.closedTabGroupHistory = [
      {
        index: 0,
        tabGroup: [createTab('closed-tab', 'C:/Users/aleks/Projects/alpha')],
      },
    ];

    workspacesStore.handlePathsMoved([
      {
        from: 'C:/Users/aleks/Projects',
        to: 'D:/Archive/Projects',
      },
    ]);

    expect(workspacesStore.closedTabGroupHistory[0]?.tabGroup[0]?.path)
      .toBe('D:/Archive/Projects/alpha');
  });

  it('does not report a move as a rename', () => {
    const workspacesStore = useWorkspacesStore();

    workspacesStore.workspaces = [
      createWorkspace([
        [createTab('live-tab', 'C:/Users/aleks/Projects')],
      ]),
    ];

    workspacesStore.handlePathsMoved([
      {
        from: 'C:/Users/aleks/Projects',
        to: 'D:/Archive/Projects',
      },
    ]);

    expect(workspacesStore.lastRenamedPath).toBeNull();
  });
});

function createWorkspace(tabGroups: TabGroup[]): Workspace {
  return {
    id: 0,
    isPrimary: true,
    isCurrent: true,
    name: 'primary',
    actions: [],
    tabGroups,
    currentTabGroupIndex: 0,
    currentTabIndex: 0,
  };
}

function createTab(id: string, path: string): Tab {
  return {
    id,
    name: path,
    path,
    type: 'directory',
    paneWidth: 100,
    filterQuery: '',
    dirEntries: [],
    selectedDirEntries: [],
  };
}
