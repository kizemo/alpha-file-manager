// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import { canonicalizePath } from '@/utils/normalize-path';
import { shouldFoldPathCaseForComparison } from '@/utils/path-comparison-volume-cache';

/**
 * 重命名时的「名字冲突」分类。
 *
 * - `none`：没有冲突；
 * - `case-only-source`：目标名与**源条目自己**只在大小写上不同 —— 这不是重名，应当放行
 *   （Windows 上 `file.txt` 改成 `File.txt` 走的就是这一条）；
 * - `other-entry`：目标名与目录里的**别的**条目撞名 —— 这是真重名，应当拒绝。
 */
export type RenameNameConflict = 'none' | 'case-only-source' | 'other-entry';

function namesMatch(left: string, right: string, foldCase: boolean): boolean {
  if (left === right) {
    return true;
  }

  return foldCase && left.toLowerCase() === right.toLowerCase();
}

/**
 * 判定一次重命名在目标目录里会不会撞名。
 *
 * @param directoryNames 目标目录里已有的条目名（只含末段名字，不含路径）；
 * @param sourceName 被重命名的条目当前名字；
 * @param newName 用户想要的新名字；
 * @param foldCase 目标卷是否大小写不敏感（Windows 为真）。
 */
export function classifyRenameConflict(
  directoryNames: readonly string[],
  sourceName: string,
  newName: string,
  foldCase: boolean,
): RenameNameConflict {
  let sourceSeen = false;

  for (const name of directoryNames) {
    if (namesMatch(name, sourceName, foldCase)) {
      sourceSeen = true;
      continue;
    }

    if (namesMatch(name, newName, foldCase)) {
      return 'other-entry';
    }
  }

  if (foldCase && sourceSeen && sourceName !== newName && namesMatch(sourceName, newName, foldCase)) {
    return 'case-only-source';
  }

  return 'none';
}

/**
 * 把「撞名」翻译成给用户看的错误文案。
 *
 * 返回 `null` 表示这次重命名可以放行（含只改大小写的情况）；
 * 返回字符串表示拒绝重命名。
 *
 * ⚠️ 文案是上游的硬编码英文 —— 上游把它直接透给调用方。本仓库的语言包
 * （`src/localization/messages/**`）不在本次改动范围，接线时若要出中文提示，
 * 请在 UI 层改走 i18n，而不是在这里改字符串。
 */
export function getRenameConflictError(
  directoryNames: readonly string[],
  sourceName: string,
  newName: string,
  directoryPath: string,
): string | null {
  const foldCase = shouldFoldPathCaseForComparison(canonicalizePath(directoryPath));
  const conflict = classifyRenameConflict(directoryNames, sourceName, newName, foldCase);

  switch (conflict) {
    case 'none':
    case 'case-only-source':
      return null;
    case 'other-entry':
      return `A file or folder with the name '${newName}' already exists`;

    default: {
      const unexpected: never = conflict;
      throw new Error(`Unexpected rename conflict: ${unexpected}`);
    }
  }
}
