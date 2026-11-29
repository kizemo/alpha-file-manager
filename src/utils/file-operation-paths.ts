// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import type { DirEntry } from '@/types/dir-entry';
import {
  canonicalizePath,
  getParentDirectory,
  getPathLeafName,
  isSameOrDescendantPath,
} from '@/utils/normalize-path';
import { shouldFoldPathCaseForComparison } from '@/utils/path-comparison-volume-cache';

export function normalizePathForComparison(path: string): string {
  const canonicalPath = canonicalizePath(path);

  if (shouldFoldPathCaseForComparison(canonicalPath)) {
    return canonicalPath.toLowerCase();
  }

  return canonicalPath;
}

export function arePathsEquivalent(firstPath: string, secondPath: string): boolean {
  return normalizePathForComparison(firstPath) === normalizePathForComparison(secondPath);
}

/**
 * 把路径的旧前缀换成新前缀（改名后重映射路径的基础件）。
 *
 * - 路径**恰好等于**旧前缀 → 返回新前缀；
 * - 路径在旧前缀**之下** → 换成新前缀 + 原后缀；
 * - 其余情况（不是前缀、只是字符串前缀如 `foo` / `foobar`）→ 返回 `null`。
 *
 * 大小写折叠的卷（Windows）上按折叠后的前缀比较；折叠会改变长度时
 * （如 `İ` 折叠成 `i̇`）一律拒绝改写 —— 那种情况下按字符数切片会切错位置。
 */
export function replacePathPrefix(path: string, oldPrefix: string, newPrefix: string): string | null {
  const canonicalPath = canonicalizePath(path);
  const canonicalOldPrefix = canonicalizePath(oldPrefix);
  const canonicalNewPrefix = canonicalizePath(newPrefix);

  if (!canonicalPath || !canonicalOldPrefix) {
    return null;
  }

  const foldCase = shouldFoldPathCaseForComparison(canonicalOldPrefix);
  const pathForComparison = foldCase ? canonicalPath.toLowerCase() : canonicalPath;
  const oldPrefixForComparison = foldCase ? canonicalOldPrefix.toLowerCase() : canonicalOldPrefix;

  if (pathForComparison === oldPrefixForComparison) {
    return canonicalNewPrefix;
  }

  if (!pathForComparison.startsWith(`${oldPrefixForComparison}/`)) {
    return null;
  }

  if (
    foldCase
    && (
      pathForComparison.length !== canonicalPath.length
      || oldPrefixForComparison.length !== canonicalOldPrefix.length
    )
  ) {
    return null;
  }

  return `${canonicalNewPrefix}${canonicalPath.slice(canonicalOldPrefix.length)}`;
}

/**
 * 把目录条目里的旧路径重映射成新路径。
 *
 * 条目本身就是被改名的那个时，除了换 `path` 还要把 `name` 一起换成新名字；
 * 条目在被改名目录之下时只换 `path`，名字保持不变。
 * 路径没被命中时原样返回同一个对象（引用相等）。
 */
export function remapDirEntry(entry: DirEntry, oldPath: string, newPath: string): DirEntry {
  const updatedPath = replacePathPrefix(entry.path, oldPath, newPath);

  if (!updatedPath || updatedPath === entry.path) {
    return entry;
  }

  if (arePathsEquivalent(entry.path, oldPath)) {
    return {
      ...entry,
      path: updatedPath,
      name: getPathLeafName(updatedPath),
    };
  }

  return {
    ...entry,
    path: updatedPath,
  };
}

export function getParentPath(path: string): string {
  return getParentDirectory(path);
}

export function getSharedSourceDirectory(sourcePaths: string[]): string | null {
  if (sourcePaths.length === 0) {
    return null;
  }

  const firstParentPath = getParentDirectory(sourcePaths[0]);
  const allFromSameDirectory = sourcePaths.every(
    path => arePathsEquivalent(getParentDirectory(path), firstParentPath),
  );

  return allFromSameDirectory ? firstParentPath : null;
}

export function isDestinationInsideAnySourceDirectory(
  destinationPath: string,
  sourcePaths: string[],
  sourcePathIsDirectory: boolean[],
): boolean {
  return sourcePaths.some((sourcePath, sourcePathIndex) => {
    if (!sourcePathIsDirectory[sourcePathIndex]) {
      return false;
    }

    return isSameOrDescendantPath(
      normalizePathForComparison(destinationPath),
      normalizePathForComparison(sourcePath),
    );
  });
}
