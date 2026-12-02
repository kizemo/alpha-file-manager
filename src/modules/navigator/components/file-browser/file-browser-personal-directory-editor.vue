<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
  FORK-ADDED 2026-12-04（用户需求）：「位置」页「个人文件」分区的右键「自定义」弹窗。

  为什么单独一个组件：弹窗必须挂在**不会随右键菜单卸载**的那一层。
  右键菜单内容在关闭时被卸载，挂在菜单里的对话框会跟着一起消失
  （与侧栏个人资料面板踩的是同一个坑，见 AGENTS.md §2.20）。
  所以由 file-browser.vue 挂这一个常驻组件，菜单那边只负责把条目递进来。

  口径全部复用主页 / 侧栏那一套（`useUserDirectories`）：标题、路径、图标存的是
  同一份 `userSettings.userDirectories`，改哪边另一边都跟着变。
-->

<script setup lang="ts">
import { computed } from 'vue';
import type { DirEntry } from '@/types/dir-entry';
import UserDirectoryEditorDialog from '@/modules/home/components/user-directory-editor-dialog.vue';
import {
  useUserDirectories,
  type UserDirectory,
} from '@/modules/home/composables/use-user-directories';
import { getPersonalDirectoryTitleKey } from '@/utils/personal-directories';

const props = defineProps<{
  /** 「位置」页个人文件分区里被右击的那一条。 */
  entry: DirEntry | null;
}>();

const emit = defineEmits<{
  /** 保存或删除之后通知外层刷新位置页。 */
  changed: [];
}>();

const isOpen = defineModel<boolean>('open', { required: true });

const { userDirectories, updateUserDirectory, deleteUserDirectory } = useUserDirectories();

/**
 * 要编辑的那一份个人资料配置。
 *
 * 优先用 `useUserDirectories()` 里已经建好的那份 —— 它带着「自定义标题 / 自定义图标 /
 * 标题 i18n key」，与侧栏面板里显示的完全是同一个对象，语义一致。
 * 只有在那份还没建出来（侧栏还没初始化完）时才退回用条目自身拼一个最小目标。
 */
const target = computed<UserDirectory | null>(() => {
  const entry = props.entry;
  const directoryId = entry?.personal_directory_id;

  if (!entry || !directoryId) {
    return null;
  }

  const known = userDirectories.value.find(directory => directory.id === directoryId);

  if (known) {
    return known;
  }

  return {
    id: directoryId,
    titleKey: getPersonalDirectoryTitleKey(directoryId),
    iconName: entry.icon_name || 'FolderIcon',
    path: entry.path,
  };
});

async function handleSave(
  directoryId: string,
  title: string,
  path: string,
  icon: string | undefined,
) {
  await updateUserDirectory(directoryId, {
    title,
    path,
    icon,
  });
  emit('changed');
}

async function handleDelete(directoryId: string) {
  await deleteUserDirectory(directoryId);
  emit('changed');
}
</script>

<template>
  <UserDirectoryEditorDialog
    v-model:open="isOpen"
    :directory="target"
    @save="handleSave"
    @delete="handleDelete"
  />
</template>
