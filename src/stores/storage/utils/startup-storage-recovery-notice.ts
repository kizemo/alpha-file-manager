// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// FORK-MODIFICATION 2026-11-29（批次 90，上游 #660）：移植上游「启动时从备份恢复
// 损坏的设置/工作区」的用户提示。
//
// 为什么要有提示：恢复是**静默**的 —— 用户不会知道自己的设置刚被回退到上一份备份，
// 更不会知道某份设置被重置成了默认值。没有提示的话，用户会在几天后才发现
// 「我的主题怎么变了」「我的远程连接怎么没了」，而且完全无法把它和这次崩溃联系起来。

import { toast } from '@/components/ui/toaster';
import { i18n } from '@/localization';
import { getStartupStorageRecovery } from '@/stores/storage/utils/startup-storage-bootstrap';

const STORAGE_RECOVERY_NOTICE_DURATION_MS = 15000;

export async function showStartupStorageRecoveryNotice() {
  const recovery = await getStartupStorageRecovery();

  if (recovery === 'restoredFromBackup') {
    toast(i18n.global.t('notifications.storageRestoredFromBackup'), {
      description: i18n.global.t('notifications.storageRestoredFromBackupDescription'),
      duration: STORAGE_RECOVERY_NOTICE_DURATION_MS,
    });
  }
  else if (recovery === 'resetToDefaults') {
    toast(i18n.global.t('notifications.storageResetToDefaults'), {
      description: i18n.global.t('notifications.storageResetToDefaultsDescription'),
      duration: STORAGE_RECOVERY_NOTICE_DURATION_MS,
    });
  }
}
