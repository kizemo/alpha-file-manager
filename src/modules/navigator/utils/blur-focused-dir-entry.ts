// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

export function blurFocusedDirEntry() {
  const activeElement = document.activeElement;

  if (
    activeElement instanceof HTMLElement
    && activeElement.closest('[data-entry-path]')
    // FORK-MODIFICATION: 批次 97 —— 焦点在导航面板里时不要把它抢走。
    // 面板里的条目也是目录条目（带 data-entry-path），不挡的话
    // 面板里的键盘焦点会被这一行 blur 掉，方向键导航直接断掉。
    && !activeElement.closest('[data-nav-panel]')
  ) {
    activeElement.blur();
  }
}
