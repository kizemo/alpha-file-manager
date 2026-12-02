// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// FORK-ADDED（2026-12-04，用户需求）：个人资料文件夹的**语义图标**解析。
//
// 为什么要单独拆一个模块：
//
// 1. `src/modules/home/composables/use-user-directories.ts` 里的 `getIconComponent`
//    与 `userDirectoryIconNames` 是这套图标口径的**唯一定义处**，但那个文件在模块作用域
//    引入了 `useUserSettingsStore` / `@tauri-apps/api/path`，被广泛引用的纯工具模块
//    一旦静态 import 它就会把 pinia、tauri path 拖进每个使用方的模块图
//    （`src/utils/personal-directories.ts` 顶部注释记的就是这个坑，2026-12-01 门禁首跑实测
//    拖坏了 6 个测试文件）。所以图标名单与解析函数放在这里 —— **零 pinia 依赖** ——
//    两边都从这取，改一处就够。
//
// 2. 「位置」页的个人文件分区要显示同一套语义图标（首页 / 图片 / 视频 / 音乐…），
//    而那个页面的图标组件 `file-browser-entry-icon.vue` 同样不能碰 pinia 相关的模块。

import type { Component } from 'vue';
import * as LucideIcons from '@lucide/vue';

/** 个人资料文件夹可选的图标名清单（lucide 组件名） */
export const userDirectoryIconNames = [
  'HomeIcon',
  'MonitorIcon',
  'DownloadIcon',
  'FileTextIcon',
  'ImageIcon',
  'VideoIcon',
  'MusicIcon',
  'FolderIcon',
  'FolderOpenIcon',
  'FileIcon',
  'ArchiveIcon',
  'BookIcon',
  'BookmarkIcon',
  'BoxIcon',
  'BriefcaseIcon',
  'CameraIcon',
  'CloudIcon',
  'CodeIcon',
  'CoffeeIcon',
  'CompassIcon',
  'CpuIcon',
  'DatabaseIcon',
  'FilmIcon',
  'GamepadIcon',
  'GiftIcon',
  'GlobeIcon',
  'HeartIcon',
  'InboxIcon',
  'LayersIcon',
  'LibraryIcon',
  'MailIcon',
  'MapIcon',
  'MicIcon',
  'PackageIcon',
  'PaletteIcon',
  'PenToolIcon',
  'PhoneIcon',
  'PieChartIcon',
  'PrinterIcon',
  'RadioIcon',
  'RocketIcon',
  'SaveIcon',
  'ScissorsIcon',
  'ServerIcon',
  'SettingsIcon',
  'ShieldIcon',
  'ShoppingBagIcon',
  'StarIcon',
  'SunIcon',
  'TerminalIcon',
  'TruckIcon',
  'TvIcon',
  'UmbrellaIcon',
  'UserIcon',
  'WalletIcon',
  'WifiIcon',
  'ZapIcon',
] as const;

export type UserDirectoryIconName = typeof userDirectoryIconNames[number];

/** 用户没有指定图标时的默认图标名 */
export const USER_DIRECTORY_FALLBACK_ICON_NAME = 'FolderIcon';

/**
 * 图标名 → vue 组件。名字不在 lucide 命名空间里时回落成文件夹图标，
 * 不抛错 —— 图标名是用户设置里存下来的字符串，坏数据不该让整个列表挂掉。
 */
export function getUserDirectoryIconComponent(iconName: string): Component {
  const icons = LucideIcons as unknown as Record<string, Component>;
  return icons[iconName] || LucideIcons.FolderIcon;
}
