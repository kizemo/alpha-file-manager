// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import { describe, expect, it } from 'vitest';
import { applyUserDirectoryOrder } from '../personal-directory-order';

interface TestDirectory {
  id: string;
  path: string;
}

function buildDirectories(ids: string[]): TestDirectory[] {
  return ids.map(id => ({
    id,
    path: `/home/user/${id}`,
  }));
}

function idsOf(items: TestDirectory[]): string[] {
  return items.map(item => item.id);
}

describe('applyUserDirectoryOrder', () => {
  // FORK-MODIFICATION 2026-12-02：没拖过（order 为空）时必须原样返回。
  it('returns the items untouched when the order is empty or undefined', () => {
    const items = buildDirectories(['home', 'desktop', 'downloads']);

    expect(idsOf(applyUserDirectoryOrder(items, []))).toEqual(['home', 'desktop', 'downloads']);
    expect(idsOf(applyUserDirectoryOrder(items, undefined))).toEqual(['home', 'desktop', 'downloads']);
  });

  it('reorders strictly by the given order when it covers every item', () => {
    const items = buildDirectories(['home', 'desktop', 'downloads', 'pictures']);

    expect(idsOf(applyUserDirectoryOrder(items, ['pictures', 'home', 'downloads', 'desktop'])))
      .toEqual(['pictures', 'home', 'downloads', 'desktop']);
  });

  // FORK-MODIFICATION 2026-12-02：order 只覆盖一部分时，未命中的项要追加在后面，
  // 而且**保持它们原有的相对顺序**（a 仍在 c 前面）。
  it('keeps unmatched items at the end in their original relative order', () => {
    const items = buildDirectories(['a', 'b', 'c', 'd']);

    expect(idsOf(applyUserDirectoryOrder(items, ['d', 'b'])))
      .toEqual(['d', 'b', 'a', 'c']);
  });

  it('ignores unknown ids in the order without dropping or duplicating items', () => {
    const items = buildDirectories(['a', 'b', 'c']);

    expect(idsOf(applyUserDirectoryOrder(items, ['ghost', 'c', 'missing', 'a'])))
      .toEqual(['c', 'a', 'b']);
  });

  it('does not mutate the input array', () => {
    const items = buildDirectories(['a', 'b', 'c']);

    applyUserDirectoryOrder(items, ['c', 'b', 'a']);

    expect(idsOf(items)).toEqual(['a', 'b', 'c']);
  });

  it('takes only the first occurrence when the same id repeats in the order', () => {
    const items = buildDirectories(['a', 'b']);

    expect(idsOf(applyUserDirectoryOrder(items, ['b', 'b', 'a'])))
      .toEqual(['b', 'a']);
  });
});
