// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import {
  afterEach, describe, expect, it, vi,
} from 'vitest';
import { classifyRenameConflict, getRenameConflictError } from '@/utils/rename-conflict';
import * as pathComparisonCache from '@/utils/path-comparison-volume-cache';

describe('classifyRenameConflict', () => {
  it('allows a case-only change of the source when folding', () => {
    expect(classifyRenameConflict(['file.txt', 'other.txt'], 'file.txt', 'File.txt', true)).toBe('case-only-source');
  });

  it('rejects another entry that matches when case is folded', () => {
    expect(classifyRenameConflict(['file.txt', 'Other.txt'], 'file.txt', 'other.txt', true)).toBe('other-entry');
  });

  it('keeps a different-case entry as a conflict when folding is off', () => {
    expect(classifyRenameConflict(['file.txt', 'File.txt'], 'file.txt', 'File.txt', false)).toBe('other-entry');
  });

  it('allows a case-only target when folding is off and no exact entry exists', () => {
    expect(classifyRenameConflict(['file.txt'], 'file.txt', 'File.txt', false)).toBe('none');
  });

  it('does not treat the exact same name as a case-only change', () => {
    expect(classifyRenameConflict(['file.txt'], 'file.txt', 'file.txt', true)).toBe('none');
  });

  // 下面两条是本仓额外补的鉴别用例：源条目不在目录清单里时，
  // 大小写变体仍然必须算「真重名」，否则会被误判成可以放行。
  it('rejects a case variant of another entry even when the source is absent from the listing', () => {
    expect(classifyRenameConflict(['other.txt'], 'file.txt', 'Other.txt', true)).toBe('other-entry');
  });

  it('rejects an exact new name held by another entry', () => {
    expect(classifyRenameConflict(['file.txt'], 'other.txt', 'file.txt', false)).toBe('other-entry');
  });
});

describe('getRenameConflictError', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns null for a case-only rename of the source', () => {
    vi.spyOn(pathComparisonCache, 'shouldFoldPathCaseForComparison').mockReturnValue(true);

    expect(getRenameConflictError(['file.txt'], 'file.txt', 'File.txt', 'C:/Notes')).toBeNull();
  });

  it('returns the existing-name error for another entry', () => {
    vi.spyOn(pathComparisonCache, 'shouldFoldPathCaseForComparison').mockReturnValue(true);

    expect(getRenameConflictError(['file.txt', 'Other.txt'], 'file.txt', 'other.txt', 'C:/Notes')).toBe(
      'A file or folder with the name \'other.txt\' already exists',
    );
  });

  it('returns null when the directory listing does not show a conflicting name', () => {
    vi.spyOn(pathComparisonCache, 'shouldFoldPathCaseForComparison').mockReturnValue(true);

    expect(getRenameConflictError([], 'file.txt', 'Other.txt', 'C:/Notes')).toBeNull();
  });

  // 额外鉴别用例：折叠开关必须真的参与判定，不能被忽略。
  it('rejects a case-only source rename when the volume does not fold case', () => {
    vi.spyOn(pathComparisonCache, 'shouldFoldPathCaseForComparison').mockReturnValue(false);

    expect(getRenameConflictError(['file.txt', 'File.txt'], 'file.txt', 'File.txt', 'C:/Notes')).toBe(
      'A file or folder with the name \'File.txt\' already exists',
    );
  });
});
