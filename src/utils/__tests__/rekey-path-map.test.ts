// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import {
  afterEach, describe, expect, it, vi,
} from 'vitest';
import { rekeyPathMap } from '@/utils/rekey-path-map';
import * as pathComparisonCache from '@/utils/path-comparison-volume-cache';

type SeenValue = {
  path: string;
  count: number;
};

type SeenCall = {
  value: SeenValue;
  nextPath: string;
};

function createValue(path: string, count: number): SeenValue {
  return {
    path,
    count,
  };
}

describe('rekeyPathMap', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('replaces the key that is exactly the renamed path', () => {
    vi.spyOn(pathComparisonCache, 'shouldFoldPathCaseForComparison').mockReturnValue(true);

    const map = new Map([['C:/Notes/file.txt', 12]]);
    const changed = rekeyPathMap(map, 'C:/Notes/file.txt', 'C:/Notes/File.txt');

    expect(changed).toBe(true);
    expect([...map.keys()]).toEqual(['C:/Notes/File.txt']);
    expect(map.get('C:/Notes/File.txt')).toBe(12);
    expect(map.has('C:/Notes/file.txt')).toBe(false);
  });

  it('replaces the prefix of keys below the renamed path', () => {
    vi.spyOn(pathComparisonCache, 'shouldFoldPathCaseForComparison').mockReturnValue(true);

    const map = new Map([['C:/Notes/folder/child.txt', 'value']]);
    const changed = rekeyPathMap(map, 'C:/Notes', 'C:/Archive');

    expect(changed).toBe(true);
    expect([...map.keys()]).toEqual(['C:/Archive/folder/child.txt']);
    expect(map.get('C:/Archive/folder/child.txt')).toBe('value');
    expect(map.size).toBe(1);
  });

  it('leaves unrelated keys untouched', () => {
    vi.spyOn(pathComparisonCache, 'shouldFoldPathCaseForComparison').mockReturnValue(true);

    const map = new Map([['C:/Other/file.txt', 1], ['D:/Elsewhere/x', 2]]);
    const changed = rekeyPathMap(map, 'C:/Notes', 'C:/Archive');

    expect(changed).toBe(false);
    expect([...map.keys()]).toEqual(['C:/Other/file.txt', 'D:/Elsewhere/x']);
    expect(map.get('C:/Other/file.txt')).toBe(1);
    expect(map.get('D:/Elsewhere/x')).toBe(2);
    expect(map.size).toBe(2);
  });

  it('calls updateValue with the value and the new key', () => {
    vi.spyOn(pathComparisonCache, 'shouldFoldPathCaseForComparison').mockReturnValue(true);

    const seen: SeenCall[] = [];
    const map = new Map([['C:/Notes/file.txt', createValue('C:/Notes/file.txt', 3)]]);
    const changed = rekeyPathMap(
      map,
      'C:/Notes/file.txt',
      'C:/Notes/File.txt',
      (value, nextPath) => {
        seen.push({
          value,
          nextPath,
        });
        return {
          path: nextPath,
          count: value.count + 1,
        };
      },
    );

    expect(changed).toBe(true);
    expect(seen).toHaveLength(1);
    expect(seen[0].nextPath).toBe('C:/Notes/File.txt');
    expect(seen[0].value.path).toBe('C:/Notes/file.txt');
    expect(map.get('C:/Notes/File.txt')).toEqual({
      path: 'C:/Notes/File.txt',
      count: 4,
    });
    expect(map.has('C:/Notes/file.txt')).toBe(false);
  });

  it('reports no change when the new path equals the old path', () => {
    vi.spyOn(pathComparisonCache, 'shouldFoldPathCaseForComparison').mockReturnValue(true);

    const map = new Map([['C:/Notes/file.txt', 4]]);
    const changed = rekeyPathMap(map, 'C:/Notes', 'C:/Notes');

    expect(changed).toBe(false);
    expect([...map.keys()]).toEqual(['C:/Notes/file.txt']);
  });

  it('does not rekey a key that only shares a string prefix with the old path', () => {
    vi.spyOn(pathComparisonCache, 'shouldFoldPathCaseForComparison').mockReturnValue(true);

    const map = new Map([['C:/Notes2/file.txt', 5]]);
    const changed = rekeyPathMap(map, 'C:/Notes', 'C:/Archive');

    expect(changed).toBe(false);
    expect(map.has('C:/Notes2/file.txt')).toBe(true);
    expect(map.get('C:/Notes2/file.txt')).toBe(5);
  });

  it('rekeys a case-variant path when the volume folds case', () => {
    vi.spyOn(pathComparisonCache, 'shouldFoldPathCaseForComparison').mockReturnValue(true);

    const map = new Map([['C:/notes/child.txt', 7]]);
    const changed = rekeyPathMap(map, 'C:/notes', 'C:/Notes');

    expect(changed).toBe(true);
    expect([...map.keys()]).toEqual(['C:/Notes/child.txt']);
    expect(map.get('C:/Notes/child.txt')).toBe(7);
  });

  it('keeps a key whose value is undefined untouched', () => {
    vi.spyOn(pathComparisonCache, 'shouldFoldPathCaseForComparison').mockReturnValue(true);

    const map = new Map<string, number | undefined>([['C:/Notes/file.txt', undefined]]);
    const changed = rekeyPathMap(map, 'C:/Notes/file.txt', 'C:/Notes/File.txt');

    expect(changed).toBe(false);
    expect(map.has('C:/Notes/file.txt')).toBe(true);
    expect(map.has('C:/Notes/File.txt')).toBe(false);
  });
});
