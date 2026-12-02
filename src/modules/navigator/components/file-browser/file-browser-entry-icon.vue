<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<script setup lang="ts">
import { computed } from 'vue';
import type { Component } from 'vue';
import type { DirEntry } from '@/types/dir-entry';
import { useNavigatorItemIcon } from '@/composables/use-navigator-item-icon';
// FORK-MODIFICATION 2026-12-04：条目自带的语义图标（个人文件分区用）。
import { getUserDirectoryIconComponent } from '@/utils/user-directory-icons';

const props = defineProps<{
  entry: DirEntry;
  size: number;
}>();

const { iconSrc, fallbackIconComponent } = useNavigatorItemIcon({
  path: () => props.entry.path,
  name: () => props.entry.name,
  isDir: () => props.entry.is_dir,
  extension: () => props.entry.ext,
  size: () => props.size,
  driveMetadata: () => props.entry.drive_metadata,
});

/**
 * FORK-MODIFICATION 2026-12-04（用户需求）：条目自带的语义图标优先。
 *
 * 「位置」页的个人文件分区要显示和侧栏 / 主页同一套图标（图片是 ImageIcon、
 * 视频是 VideoIcon…），但图标判定本来只看路径与扩展名 —— 个人文件夹是真实
 * 磁盘路径，按路径判只能给出一个通用文件夹图标。所以个人文件分区由取数模块
 * 往条目里塞 `icon_name`，这里优先用它。
 */
const semanticIconComponent = computed<Component | null>(() => {
  const iconName = props.entry.icon_name;

  if (!iconName) {
    return null;
  }

  return getUserDirectoryIconComponent(iconName);
});

const rootComponent = computed<Component | 'img'>(() => {
  if (semanticIconComponent.value) {
    return semanticIconComponent.value;
  }

  if (!iconSrc.value) {
    return fallbackIconComponent.value;
  }

  return 'img';
});

const rootProps = computed<Record<string, unknown>>(() => {
  if (rootComponent.value === 'img') {
    return {
      src: iconSrc.value,
      width: props.size,
      height: props.size,
      draggable: false,
    };
  }

  return {
    size: props.size,
  };
});
</script>

<template>
  <component
    :is="rootComponent"
    v-bind="rootProps"
  />
</template>
