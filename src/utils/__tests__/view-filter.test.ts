// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// 本文件以 upstream/main 的同名测试为蓝本，并按本仓（sigma-file-manager）的真实行为校准过：
//   - 被测实现 src/utils/view-filter.ts 与上游逐字节一致（git diff upstream/main 无输出）；
//   - 差异只在依赖版本：本仓 minimatch@10.2.5，上游 minimatch@^11.0.9。
//     下面每一条 glob 断言（`*` / `?` 通配、字符类、花括号、否定、单星与 globstar 的
//     跨目录段差异）都在本仓的 minimatch 10.2.5 上实测过，结果与上游一致，故原样保留；
//   - 夹具按本仓 src/types/dir-entry.ts 的真实字段构造：必填字段与上游相同，
//     本仓只是多加了若干可选字段（entry_id / thumbnail_url / location_group 等）。
//
// 注意：被测实现把属性值先 JSON.stringify 再小写匹配，所以入库的字符串是带引号的
// （`"report.pdf"`）。因此「引号包裹的通配」才是 glob 生效的写法，
// 不带引号的 `name:report.pdf` 一定匹配不到 —— 这是上游的既有语义，本仓相同。

import { describe, expect, it } from 'vitest';
import { filterNavigatorView } from '@/utils/view-filter';
import type { DirEntry } from '@/types/dir-entry';
import type { ViewFilterProperty } from '@/types/view-filter';

function createEntry(path: string, overrides: Partial<DirEntry> = {}): DirEntry {
  const name = path.split('/').pop() ?? path;
  const extIndex = name.lastIndexOf('.');

  return {
    name,
    ext: extIndex > 0 ? name.slice(extIndex + 1) : null,
    path,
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

const properties: ViewFilterProperty[] = [
  {
    name: 'name',
    title: 'name',
    prefix: 'name',
    itemPropertyPath: 'name',
  },
  {
    name: 'path',
    title: 'path',
    prefix: 'path',
    itemPropertyPath: 'path',
  },
];

const items = [
  createEntry('/home/user/report.pdf'),
  createEntry('/home/user/photo.JPG'),
  createEntry('/home/user/docs/notes.txt'),
  createEntry('/home/user/docs/deep/archive.tar.gz'),
  createEntry('/home/user/Folder', {
    is_file: false,
    is_dir: true,
  }),
  createEntry('/home/user/.hidden.txt', {
    is_hidden: true,
  }),
  createEntry('C:/Users/user/Desktop/todo.txt'),
];

function filterNames(query: string, options: {
  glob?: boolean;
  showHiddenItems?: boolean;
} = {}) {
  return filterNavigatorView({
    query,
    items,
    properties,
    showHiddenItems: options.showHiddenItems ?? false,
    options: { glob: options.glob ?? true },
  }).map(item => item.name);
}

describe('filterNavigatorView', () => {
  it('returns every item for an empty query', () => {
    expect(filterNavigatorView({
      query: '',
      items,
      properties,
      showHiddenItems: false,
      options: { glob: true },
    })).toEqual(items);
  });

  it('matches by substring when glob is off', () => {
    expect(filterNames('NOTES', { glob: false })).toEqual(['notes.txt']);
    expect(filterNames('name:.txt', { glob: false })).toEqual(['notes.txt', 'todo.txt']);
  });

  it('skips hidden items unless they are shown', () => {
    expect(filterNames('name:hidden', { glob: false })).toEqual([]);
    expect(filterNames('name:hidden', {
      glob: false,
      showHiddenItems: true,
    })).toEqual(['.hidden.txt']);
  });

  it('treats a lone or doubled star as match all', () => {
    const visibleNames = items.filter(item => !item.is_hidden).map(item => item.name);
    expect(filterNames('*')).toEqual(visibleNames);
    expect(filterNames('**')).toEqual(visibleNames);
  });

  it('matches quoted names with wildcards, character classes and braces', () => {
    expect(filterNames('name:"*.pdf"')).toEqual(['report.pdf']);
    expect(filterNames('name:"photo.???"')).toEqual(['photo.JPG']);
    expect(filterNames('name:"*.{txt,pdf}"')).toEqual(['report.pdf', 'notes.txt', 'todo.txt']);
    expect(filterNames('name:"[a-n]*"')).toEqual(['notes.txt', 'archive.tar.gz', 'Folder']);
    expect(filterNames('name:"*.gz"')).toEqual(['archive.tar.gz']);
  });

  it('does not match unquoted glob patterns against the stored value', () => {
    expect(filterNames('name:report.pdf')).toEqual([]);
  });

  it('keeps single stars inside one path segment and lets globstar cross folders', () => {
    expect(filterNames('path:"/home/user/*.txt"')).toEqual([]);
    expect(filterNames('path:"/home/user/*/*.txt"')).toEqual(['notes.txt']);
    expect(filterNames('path:"/home/user/**/*.txt"')).toEqual(['notes.txt']);
    expect(filterNames('path:"/home/**/*.gz"')).toEqual(['archive.tar.gz']);
    expect(filterNames('path:"*/users/*/desktop/*.txt"')).toEqual(['todo.txt']);
  });

  it('supports negated patterns', () => {
    expect(filterNames('name:!"*.txt"')).toEqual(['report.pdf', 'photo.JPG', 'archive.tar.gz', 'Folder']);
  });

  it('ignores queries with more than one prefix separator', () => {
    expect(filterNames('path:"c:/users/*/desktop/*.txt"')).toEqual(items.map(item => item.name));
  });

  it('matches every visible item when the query value is empty', () => {
    const visibleNames = items.filter(item => !item.is_hidden).map(item => item.name);
    expect(filterNames('name:')).toEqual(visibleNames);
  });

  it('finishes quickly on brace-heavy patterns', () => {
    const startedAt = performance.now();
    filterNames(`name:${'{a,b}'.repeat(12)}`);
    expect(performance.now() - startedAt).toBeLessThan(2000);
  });
});
