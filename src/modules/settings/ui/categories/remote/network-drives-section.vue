<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
  FORK-MODIFICATION 2026-12-02（用户侧栏调整）——
  「网络驱动器」并进「远程连接设置」分类，成了第三个标签页。

  **这一节与另外两个标签不是一类东西**：
  网盘与远程连接是「连接表里的两条记录」，而网络驱动器是
  **映射成盘符的局域网共享**（走 `mount_network_share` 那条挂载路径）。
  所以它有自己的一个 `SettingsItem` 区块，而不是复用连接列表。

  数据来自 `useDrives()` —— 系统盘列表里 `drive_type === 'Network'` 的那些
  就是已经映射好的网络驱动器（判定口径与 `utils/drive-icon.ts`、
  `utils/drive-disconnect-policy.ts` 一致）。

  「添加网络驱动器」复用主页那个 `MountDialog`（`mode="network"`），
  不另写一套表单 —— 挂载协议（SMB / NFS / SSHFS）、局域网共享扫描、
  盘符选择全都在那边，改一处就够。
-->

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { SettingsItem } from '@/modules/settings';
import { Button } from '@/components/ui/button';
import { NetworkIcon, PlusIcon } from '@lucide/vue';
// 直接引文件而不是 `@/modules/home/components` 那个桶：
// 桶里还有主页横幅、驱动器卡片等一整串组件，设在设置页里会把它们一并拖进来。
import MountDialog from '@/modules/home/components/mount-dialog.vue';
// 同理：`@/modules/home/composables` 那个桶还导出个人资料相关的 composable，
// 而它连着 virtual-locations 的静态引用链 —— 这里只取盘符列表，别把那条链拖进来。
import { useDrives } from '@/modules/home/composables/use-drives';
import toReadableBytes from '@/utils/to-readable-bytes';

const { t } = useI18n();
const { drives } = useDrives();

/**
 * 已映射的网络驱动器。
 *
 * `drive_type === 'Network'` 是全项目统一的判定口径 —— 图标（`utils/drive-icon.ts`）、
 * 可否断开（`utils/drive-disconnect-policy.ts`）、侧栏盘符列表都用它。
 */
const networkDrives = computed(() => drives.value.filter(drive => drive.drive_type === 'Network'));

/** 「添加网络驱动器」对话框的开关。 */
const isMountDialogOpen = ref(false);
</script>

<template>
  <SettingsItem
    class="remote-network-drives"
    data-test="network-drives"
    :title="t('settings.remote.nav.network')"
    :description="t('settings.remote.networkDescription')"
    :icon="NetworkIcon"
  >
    <p
      v-if="networkDrives.length === 0"
      class="remote-network-drives__empty"
      data-test="empty"
    >
      {{ t('settings.remote.emptyNetwork') }}
    </p>

    <ul
      v-else
      class="remote-network-drives__list"
      data-test="list"
    >
      <li
        v-for="drive in networkDrives"
        :key="drive.path"
        class="remote-network-drives__entry"
        :data-test="`entry-${drive.path}`"
      >
        <div class="remote-network-drives__entry-main">
          <div class="remote-network-drives__entry-title">
            <NetworkIcon :size="14" />
            <span>{{ drive.name }}</span>
          </div>
          <div class="remote-network-drives__entry-meta">
            <span>{{ drive.path }}</span>
            <span>{{ drive.file_system }}</span>
            <span>{{ toReadableBytes(drive.available_space, 1) }} {{ t('freeOf') }} {{ toReadableBytes(drive.total_space, 1) }}</span>
          </div>
        </div>
      </li>
    </ul>

    <Button
      variant="outline"
      size="sm"
      class="remote-network-drives__add"
      data-test="add-network-drive"
      @click="isMountDialogOpen = true"
    >
      <PlusIcon :size="16" />
      {{ t('mapNetworkDrive') }}
    </Button>

    <!--
      映射对话框**常驻挂载**：它是弹窗，不是条件渲染的内容 ——
      挂载它只是为了让它自己管好打开 / 关闭的状态。
    -->
    <MountDialog
      v-model:open="isMountDialogOpen"
      mode="network"
    />
  </SettingsItem>
</template>

<style scoped>
/*
  与同分类的另外两个标签保持同一套版式（参照 `connections-section.vue`）：
  标题单行、内容在**下方**，而不是左右排版。

  `SettingsItem` 的 header 与内容区默认是 `flex-direction: row` 加
  `justify-content: space-between`，内容区被压成右侧一窄栏 ——
  列表在窄栏里一行放不下几列字。

  这里显式弹成竖排。**必须用 :deep() 限定影响**：`item.vue` 被全店设置项共用，
  直接改它会一次改掉所有分类。
*/

.remote-network-drives :deep(.settings-view-item__main) {
  flex-direction: column;
  align-items: stretch;
  gap: 0.75rem;
}

.remote-network-drives :deep(.settings-view-item__content) {
  min-width: 0;
  flex: 1;
}

/* 标题单行：长标题换行会把下面的列表推得更远，且和别的分类不一致。 */
.remote-network-drives :deep(.settings-view-item__title) {
  white-space: nowrap;
}

.remote-network-drives__empty {
  margin: 0;
  color: hsl(var(--muted-foreground));
  font-size: 0.875rem;
}

.remote-network-drives__list {
  display: flex;
  flex-direction: column;
  padding: 0;
  margin: 0;
  gap: 0.5rem;
  list-style: none;
}

.remote-network-drives__entry {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  padding: 0.625rem 0.75rem;
  border: 1px solid hsl(var(--border));
  border-radius: var(--radius);
  gap: 0.75rem;
}

.remote-network-drives__entry-main {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.25rem;
}

.remote-network-drives__entry-title {
  display: flex;
  align-items: center;
  color: hsl(var(--foreground));
  font-weight: 600;
  gap: 0.5rem;
}

.remote-network-drives__entry-meta {
  display: flex;
  flex-wrap: wrap;
  color: hsl(var(--muted-foreground));
  font-size: 0.8125rem;
  gap: 0.25rem 0.75rem;
}

/* 按钮不跟着内容区拉满整行宽 —— 内容区是竖排 flex，默认会把子元素撑开。 */
.remote-network-drives__add {
  align-self: flex-start;
}
</style>
