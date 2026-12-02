// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import { describe, expect, it, vi } from 'vitest';

const { routerPushMock } = vi.hoisted(() => ({
  routerPushMock: vi.fn(),
}));

vi.mock('@tauri-apps/plugin-dialog', () => ({
  open: vi.fn(),
  save: vi.fn(),
}));

vi.mock('@/stores/runtime/quick-view', () => ({
  useQuickViewStore: () => ({
    openFileFromMainWindow: vi.fn(),
    closeWindow: vi.fn(),
  }),
}));

vi.mock('@/router', () => ({
  default: {
    push: routerPushMock,
  },
}));

import { getBuiltinCommandHandler } from '@/modules/extensions/builtin-commands';

describe('extension builtin commands', () => {
  it('opens extension pages through the router', async () => {
    const handler = getBuiltinCommandHandler('sigma.app.openExtensionPage');

    await expect(handler?.('sigma.excalidraw.excalidraw')).resolves.toBeUndefined();
    expect(routerPushMock).toHaveBeenCalledWith({
      name: 'extension-page',
      params: {
        fullPageId: 'sigma.excalidraw.excalidraw',
      },
    });
  });

  // FORK-MODIFICATION 2026-12-03：扩展功能不再是独立页面，命令面板的入口
  // 直接落到设置页的「拓展功能」分类 —— 与 `/extensions` 重定向到的是同一处。
  it('opens the extensions category inside the settings page', async () => {
    const handler = getBuiltinCommandHandler('sigma.app.openExtensions');

    await expect(handler?.()).resolves.toBeUndefined();
    expect(routerPushMock).toHaveBeenCalledWith({
      name: 'settings',
      query: { settingsCategory: 'extensions' },
    });
  });
});
