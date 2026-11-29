// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// FORK-MODIFICATION 2026-11-29（批次 90，上游 #660）：启动时的存储档恢复提示。
//
// 恢复是**静默**的：用户不会知道自己的设置刚被回退到上一份备份，也不会知道
// 某份设置被重置成了默认值。所以必须有提示，而且「什么都没恢复」时必须**安静**。
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

const { toastMock, getStartupStorageRecoveryMock } = vi.hoisted(() => ({
  toastMock: vi.fn(),
  getStartupStorageRecoveryMock: vi.fn(),
}));

vi.mock('@/components/ui/toaster', () => ({
  toast: toastMock,
}));

vi.mock('@/stores/storage/utils/startup-storage-bootstrap', () => ({
  getStartupStorageRecovery: getStartupStorageRecoveryMock,
}));

vi.mock('@/localization', () => ({
  i18n: {
    global: {
      t: (key: string) => key,
    },
  },
}));

import { showStartupStorageRecoveryNotice } from '@/stores/storage/utils/startup-storage-recovery-notice';

describe('startup storage recovery notice', () => {
  beforeEach(() => {
    toastMock.mockClear();
    getStartupStorageRecoveryMock.mockReset();
  });

  it('tells the user when a file was restored from a backup', async () => {
    getStartupStorageRecoveryMock.mockResolvedValue('restoredFromBackup');

    await showStartupStorageRecoveryNotice();

    expect(toastMock).toHaveBeenCalledTimes(1);
    expect(toastMock).toHaveBeenCalledWith(
      'notifications.storageRestoredFromBackup',
      expect.objectContaining({
        description: 'notifications.storageRestoredFromBackupDescription',
      }),
    );
  });

  it('tells the user when a file was reset to defaults', async () => {
    getStartupStorageRecoveryMock.mockResolvedValue('resetToDefaults');

    await showStartupStorageRecoveryNotice();

    expect(toastMock).toHaveBeenCalledTimes(1);
    expect(toastMock).toHaveBeenCalledWith(
      'notifications.storageResetToDefaults',
      expect.objectContaining({
        description: 'notifications.storageResetToDefaultsDescription',
      }),
    );
  });

  it('stays silent when nothing was recovered', async () => {
    getStartupStorageRecoveryMock.mockResolvedValue(null);

    await showStartupStorageRecoveryNotice();

    expect(toastMock).not.toHaveBeenCalled();
  });
});
