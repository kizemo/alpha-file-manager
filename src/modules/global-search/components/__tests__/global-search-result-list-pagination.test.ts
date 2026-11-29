// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// FORK-MODIFICATION (批次 76 · D4)：口径 B 的 UI 层回归 ——
// 「结果条数上限 N」在界面上到底改变了什么？
//
// 背景：批次 72 实测过 limit 50 → 100 行、500 → 994 行、2000 → 3988 行，
// 批次 75 把 store 层的截断补上了（合并去重后按 limit 截到 N 条）。
// 但**界面层**有没有第二套「随 N 变化」的行为（分页 / 虚拟滚动 / 加载更多）？
//
// 结论（源码级 + 组件级）：**没有**。
//   * store 层：`src/stores/runtime/global-search.ts` 合并去重后
//     `mergedResults.slice(0, limit)` —— N 只决定「收到多少条」；
//   * 组件层：`global-search-result-list.vue` 对 `props.entries` 直接 `v-for`
//     渲染 —— 没有分页、没有虚拟滚动、没有「加载更多」；
//   * 组件里唯一的滚动代码是 `scrollFocusedRowIntoView`（键盘焦点滚进
//     可视区），它与条数上限 N 无关。
//
// 所以「分页 / 滚动 / 加载更多是否随 N 变化」的答案是：**这套机制不存在**，
// 也就无从「随 N 变化」。
//
// 本组是**守卫型**测试（不是快照式记录）：一旦有人给结果列表加上分页、
// 虚拟滚动或「加载更多」，下面三条立刻变红。

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import type { DirEntry } from '@/types/dir-entry';

vi.mock('vue-i18n', async (importOriginal) => {
  const actual = await importOriginal<typeof import('vue-i18n')>();

  return {
    ...actual,
    useI18n: () => ({
      t: (key: string) => key,
      locale: { value: 'ch' },
    }),
  };
});

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
}));

vi.mock('@/composables/use-dir-entry-actions', () => ({
  useDirEntryActions: () => ({ handleContextMenuAction: vi.fn() }),
}));

vi.mock('@/utils/open-navigator-directory', () => ({
  openNavigatorRevealEntry: vi.fn(),
}));

vi.mock('@/utils/reveal-containing-directory', () => ({
  revealEntriesContainingDirectory: vi.fn(),
}));

vi.mock('@/components/ui/toaster', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

vi.mock('@/stores/runtime/platform', () => ({
  usePlatformStore: () => ({
    currentPlatform: { value: 'windows' },
    isWindows: true,
    isMacOS: false,
    isLinux: false,
    isUnix: false,
  }),
}));

vi.mock('@/stores/storage/user-settings', () => ({
  useUserSettingsStore: () => ({
    userSettings: {
      navigator: {
        listColumnFlexWeights: {},
        listColumnWidths: {},
        thumbnailSize: 'medium',
      },
      dateTime: {
        dateStyle: 'short',
        timeStyle: 'short',
      },
    },
    fontSizeOffset: 0,
  }),
}));

vi.mock('@/components/ui/context-menu', () => ({
  ContextMenu: {
    name: 'ContextMenu',
    props: ['open'],
    emits: ['update:open'],
    template: '<div class="stub-context-menu"><slot /></div>',
  },
  ContextMenuTrigger: {
    name: 'ContextMenuTrigger',
    template: '<div class="stub-context-menu-trigger"><slot /></div>',
  },
  ContextMenuContent: {
    name: 'ContextMenuContent',
    template: '<div class="stub-context-menu-content"><slot /></div>',
  },
  ContextMenuItem: {
    name: 'ContextMenuItem',
    template: '<div class="stub-context-menu-item"><slot /></div>',
  },
  ContextMenuSeparator: {
    name: 'ContextMenuSeparator',
    template: '<hr class="stub-context-menu-separator" />',
  },
}));

vi.mock('@/modules/navigator/components/file-browser/file-browser-entry-icon.vue', () => ({
  default: {
    name: 'FileBrowserEntryIcon',
    props: ['entry', 'size'],
    template: '<span class="stub-entry-icon" />',
  },
}));

vi.mock('@/modules/navigator/components/file-browser/file-browser-actions-menu.vue', () => ({
  default: {
    name: 'FileBrowserActionsMenu',
    props: [
      'selectedEntries',
      'menuItemComponent',
      'isSearchResultsView',
      'excludedActions',
    ],
    emits: ['action'],
    template: '<div class="stub-actions-menu" />',
  },
}));

const COMPONENT_PATH = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  'global-search-result-list.vue',
);

function createEntries(count: number): DirEntry[] {
  return Array.from({ length: count }, (_, index) => ({
    path: `C:/b76-fixture/file-${String(index).padStart(4, '0')}.txt`,
    name: `file-${String(index).padStart(4, '0')}.txt`,
    is_dir: false,
    is_file: true,
    size: 1024,
    modified_time: 1680686620768,
  })) as unknown as DirEntry[];
}

async function mountList(entries: DirEntry[]) {
  const { default: GlobalSearchResultList } = await import('../global-search-result-list.vue');

  return mount(GlobalSearchResultList, {
    props: {
      entries,
      selectedPaths: new Set<string>(),
      focusedPath: null,
    },
  });
}

describe('global-search — 口径 B 的界面层回归（批次 76 · D4）', () => {
  it('界面渲染的行数 = 传入的条目数（界面自己不二次截断，也不虚拟化）', async () => {
    const wrapper = await mountList(createEntries(50));

    const rows = wrapper.findAll('.global-search-result-list__row');
    expect(rows).toHaveLength(50);
    expect(wrapper.text()).toContain('file-0049.txt');

    wrapper.unmount();
  });

  it('换一个 N，行数跟着变，且界面上没有任何分页 / 加载更多控件', async () => {
    const wrapper = await mountList(createEntries(5));

    expect(wrapper.findAll('.global-search-result-list__row')).toHaveLength(5);

    const html = wrapper.html();
    expect(html).not.toMatch(/pagination/i);
    expect(html).not.toMatch(/load[-_ ]?more/i);
    expect(html).not.toMatch(/加载更多/);
    expect(html).not.toMatch(/下一页|上一页|next page|previous page/i);

    const loadMoreButtons = wrapper
      .findAll('button')
      .filter(button => /加载更多|load more|下一页|next page/i.test(button.text()));
    expect(loadMoreButtons).toHaveLength(0);

    wrapper.unmount();
  });

  it('组件源码里没有分页 / 加载更多的实现（守卫：有人加了就变红）', () => {
    const source = readFileSync(COMPONENT_PATH, 'utf8');

    expect(source).toContain('v-for="(entry, index) in props.entries"');

    for (const marker of ['loadMore', 'load-more', 'pagination', 'pageSize', 'currentPage', 'visibleCount']) {
      expect(source).not.toContain(marker);
    }
  });
});
