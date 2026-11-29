// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import { replacePathPrefix } from '@/utils/file-operation-paths';

/**
 * 把一个「以路径为键」的 Map 的键，从旧路径整体迁到新路径。
 *
 * 典型用途：文件（或目录）改名之后，缓存 / 统计 / 收藏里记的旧路径要跟着搬家。
 * 键命中的判定用 `replacePathPrefix` —— 即**旧路径本身**和**旧路径之下的所有子路径**
 * 都会被换成新前缀，其它键原样不动。
 *
 * @param map 要就地改写的 Map；
 * @param oldPath 改名前的路径；
 * @param newPath 改名后的路径；
 * @param updateValue 可选回调：键被换掉时用新键重算值（拿到的第二个参数就是新键）；
 * @returns 是否真的改动了键（没命中任何键时返回 `false`）。
 */
export function rekeyPathMap<T>(
  map: Map<string, T>,
  oldPath: string,
  newPath: string,
  updateValue?: (value: T, nextPath: string) => T,
): boolean {
  const keys = [...map.keys()];
  let changed = false;

  for (const key of keys) {
    const nextKey = replacePathPrefix(key, oldPath, newPath);

    if (!nextKey || nextKey === key) {
      continue;
    }

    const value = map.get(key);

    if (value === undefined) {
      continue;
    }

    map.delete(key);
    map.set(nextKey, updateValue ? updateValue(value, nextKey) : value);
    changed = true;
  }

  return changed;
}
