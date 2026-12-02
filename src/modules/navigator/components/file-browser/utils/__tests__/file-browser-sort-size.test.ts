// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// FORK-MODIFICATION: 2026-12-03 —— 「根据大小排序」修复的判别性用例。
//
// 用户口径：导航器里点「大小」排序没有反应。
// 根因：排序读的是 entry 的**静态** size，而 Rust 侧只给文件填 size（目录恒为 0），
// 目录真正的大小在 dirSizesStore 里异步算出来 —— 排序与界面显示看的不是同一个数。
//
// 这组用例的判别力：目录的静态 size 全是 0，只按静态值排的话顺序**永远不会变**；
// 注入真实大小之后顺序必须跟着变。

import { describe, expect, it } from 'vitest';
import type { DirEntry } from '@/types/dir-entry';
import {
  getFileBrowserEntrySortSizeBytes,
  sortFileBrowserEntries,
} from '../file-browser-sort';

type FakeDirSizeInfo = {
  size: number;
  status: 'Complete' | 'Partial' | 'Error' | 'Loading';
};

function createEntry(overrides: Partial<DirEntry>): DirEntry {
  return {
    name: 'item',
    ext: null,
    path: `/items/${overrides.name ?? 'item'}`,
    size: 0,
    item_count: null,
    modified_time: 0,
    accessed_time: 0,
    created_time: 0,
    mime: null,
    is_file: true,
    is_dir: false,
    is_symlink: false,
    is_hidden: false,
    ...overrides,
  };
}

function createStore(sizesByPath: Record<string, FakeDirSizeInfo>) {
  return {
    getSize: (path: string) => sizesByPath[path],
  } as unknown as Parameters<typeof getFileBrowserEntrySortSizeBytes>[1];
}

describe('getFileBrowserEntrySortSizeBytes', () => {
  it('reads the calculated size of a directory from the dir sizes store', () => {
    // 好样本：目录的静态 size 恒为 0，真正的大小在 dirSizesStore 里。
    const entry = createEntry({
      name: 'videos',
      path: '/items/videos',
      is_file: false,
      is_dir: true,
    });
    const store = createStore({
      '/items/videos': {
        size: 4096,
        status: 'Complete',
      },
    });

    expect(getFileBrowserEntrySortSizeBytes(entry, store)).toBe(4096);
  });

  it('falls back to zero when the directory size is not known yet', () => {
    // 坏样本：还没算过大小时是 0，不能反过来当成一个很大的值把目录顶到最前。
    const entry = createEntry({
      name: 'videos',
      path: '/items/videos',
      is_file: false,
      is_dir: true,
    });
    const store = createStore({});

    expect(getFileBrowserEntrySortSizeBytes(entry, store)).toBe(0);
  });

  it('uses the size of a partially calculated directory as a lower bound', () => {
    const entry = createEntry({
      name: 'videos',
      path: '/items/videos',
      is_file: false,
      is_dir: true,
    });
    const store = createStore({
      '/items/videos': {
        size: 512,
        status: 'Partial',
      },
    });

    expect(getFileBrowserEntrySortSizeBytes(entry, store)).toBe(512);
  });

  it('uses the entry size for files', () => {
    const file = createEntry({
      name: 'a.txt',
      path: '/items/a.txt',
      is_file: true,
      size: 2048,
    });
    const store = createStore({});

    expect(getFileBrowserEntrySortSizeBytes(file, store)).toBe(2048);
  });
});

describe('sortFileBrowserEntries — size sort with resolved directory sizes', () => {
  it('orders directories by their calculated size instead of treating them as empty', () => {
    const entries = [
      createEntry({
        name: 'small',
        path: '/items/small',
        is_file: false,
        is_dir: true,
      }),
      createEntry({
        name: 'large',
        path: '/items/large',
        is_file: false,
        is_dir: true,
      }),
    ];

    const sorted = sortFileBrowserEntries(entries, 'size', 'desc', true, {
      tags: [],
      taggedItems: [],
      getSizeBytes: entry => (entry.path === '/items/large' ? 9000 : 100),
    });

    // 判别点：两个目录的静态 size 都是 0，只按静态值排的话顺序不会变。
    expect(sorted.map(entry => entry.name)).toEqual(['large', 'small']);
  });

  it('keeps directories in their existing order when no resolved sizes are provided', () => {
    // 反例：不注入取值函数时仍走静态 size（目录为 0），顺序不变 ——
    // 这条钉住了「没有注入就不擅自改变既有行为」。
    const entries = [
      createEntry({
        name: 'small',
        path: '/items/small',
        is_file: false,
        is_dir: true,
      }),
      createEntry({
        name: 'large',
        path: '/items/large',
        is_file: false,
        is_dir: true,
      }),
    ];

    const sorted = sortFileBrowserEntries(entries, 'size', 'desc', true, {
      tags: [],
      taggedItems: [],
    });

    expect(sorted.map(entry => entry.name)).toEqual(['small', 'large']);
  });
});
