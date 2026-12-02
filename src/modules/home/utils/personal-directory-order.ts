// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

/**
 * 个人资料文件夹的**排序**（FORK-MODIFICATION，2026-12-02）。
 *
 * 用户口径：左侧导航栏「个人资料」面板里的文件夹要能**拖拽换位**，
 * 换完的顺序要记住 —— 落在 `userSettings.userDirectoryOrder`（存 directory id）。
 *
 * 这个文件刻意**零 import**：它被 `use-user-directories.ts` 静态引用，
 * 而后者顶层已经有 `@tauri-apps/api/path`，再往里拖任何重依赖都会
 * 扩大模块图（同类教训见 `src/utils/personal-directories.ts` 的文件头注释：
 * 静态 import 把 pinia / i18n 拖进使用方后拖坏了 6 个测试文件）。
 * 纯函数 + 零依赖 ⇒ 单测直接引它，不碰 pinia / i18n / Tauri。
 */

/** 参与排序的条目：只要一个 id 就能定位。 */
export interface PersonalDirectoryOrderItem {
  id: string;
}

/**
 * 按 `order` 里的 id 顺序重排 `items`。
 *
 * 规则（与面板拖拽的落库口径一致）：
 * 1. `order` 为空 / 未定义 → **原样返回**（不重排、不复制）。
 * 2. `order` 里命中的项，按 `order` 的先后排列。
 * 3. `order` 里没有的项**追加在后面**，并**保持它们原有的相对顺序**
 *    —— 新建的个人资料文件夹、后来才加进来的项都走这条路。
 * 4. `order` 里的**未知 id 直接忽略**，不报错、不占位
 *    （用户删掉的文件夹会残留在旧顺序里，这是常事）。
 *
 * 入参 `items` 不被修改；返回值是**新数组**（`order` 为空时是原数组本身）。
 */
export function applyUserDirectoryOrder<T extends PersonalDirectoryOrderItem>(
  items: T[],
  order: string[] | undefined,
): T[] {
  if (!Array.isArray(order) || order.length === 0) {
    return items;
  }

  // id → 下标。同一 id 出现多次时只认第一处（后出现的当没有命中）。
  const indexById = new Map<string, number>();

  items.forEach((item, index) => {
    if (!indexById.has(item.id)) {
      indexById.set(item.id, index);
    }
  });

  const usedIndexes = new Set<number>();
  const orderedItems: T[] = [];

  for (const id of order) {
    const index = indexById.get(id);

    // 未知 id：忽略；同一个 id 在 order 里重复：也只取一次。
    if (index === undefined || usedIndexes.has(index)) {
      continue;
    }

    usedIndexes.add(index);
    orderedItems.push(items[index]);
  }

  // 没被 order 命中的项按**原有相对顺序**追加在后面。
  items.forEach((item, index) => {
    if (usedIndexes.has(index)) {
      return;
    }

    orderedItems.push(item);
  });

  return orderedItems;
}
