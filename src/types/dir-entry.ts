// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import type { DriveEntryMetadata } from '@/types/drive-info';

export interface OpenedDirectoryTimes {
  modified_time: number;
  accessed_time: number;
  created_time: number;
}

export interface DirContents {
  path: string;
  entries: DirEntry[];
  total_count: number;
  dir_count: number;
  file_count: number;
  opened_directory_times: OpenedDirectoryTimes;
}

export interface ReadDirOptions {
  includeShortcutTargets: boolean;
  includeHardLinkCounts: boolean;
  includeItemCounts?: boolean;
  includeHiddenItemCounts?: boolean;
}

export type ExtendedVirtualEntry = {
  type: 'dirs' | 'files' | 'dirs-divider' | 'files-divider' | 'top-spacer' | 'bottom-spacer';
  items: DirEntry[] | Divider[] | Spacer[];
  fullWidth?: boolean;
};

/**
 * 「位置」页的分区归类（用户 2026-11-08 需求 1）。
 *
 * 只有 `sfm://locations` 这个虚拟目录里的条目会带这个标记：
 * - `drives`：盘符 / 分区
 * - `devices`：shell 设备（手机 / MTP 便携设备，批次 23）—— 它们不是卷
 * - `netdisk`：网盘连接（当前是百度网盘）
 * - `remote`：远程服务器连接（FTP / FTPS / SFTP）
 * - `personal`：个人文件夹（桌面 / 文档 / 下载 / 图片 / 视频 / 音乐，2026-12-01 需求）
 *
 * 其它目录的条目一律**不带**这个标记。判据是「条目有没有带标记」，
 * 不是「路径长得像不像」—— 后者会让任何普通目录都被误判成位置页。
 */
export type LocationGroup = 'drives' | 'devices' | 'netdisk' | 'remote' | 'personal';

export type DirEntry = {
  name: string;
  ext: string | null;
  path: string;
  size: number;
  item_count: number | null;
  modified_time: number;
  accessed_time: number;
  created_time: number;
  mime: string | null;
  is_file: boolean;
  is_dir: boolean;
  is_symlink: boolean;
  is_hidden: boolean;
  drive_metadata?: DriveEntryMetadata | null;
  link_type?: DirEntryLinkType | null;
  link_target?: string | null;
  link_status?: DirEntryLinkStatus | null;
  /**
   * 服务端给的稳定条目 ID（远程网盘用）。本地条目没有这个字段。
   *
   * 远程条目的 `path` 由「父路径 + 文件名」拼成，同一目录里可以存在同名条目，
   * 于是两个不同条目的 `path` 可能逐字相同 —— 选中判定必须改用这个 ID。
   */
  entry_id?: string | null;
  /**
   * 服务端给的缩略图直链（远程网盘用）。本地条目没有这个字段。
   *
   * 这是签名 URL，能直接给 `<img src>`，但不得写进日志或用户可见文案。
   */
  thumbnail_url?: string | null;
  hard_link_count?: number | null;
  /**
   * 「位置」页分区标记。只有 `sfm://locations` 里的条目会带，详见 `LocationGroup`。
   */
  location_group?: LocationGroup | null;
  /**
   * 语义图标名（lucide 组件名，如 `HomeIcon` / `ImageIcon`）。
   *
   * FORK-MODIFICATION 2026-12-04（用户需求）：「位置」页「个人文件」分区的条目
   * 要和侧栏 / 主页显示同一套语义图标（图片是 ImageIcon、视频是 VideoIcon…），
   * 而位置页的图标判定本来只看路径与扩展名 —— 个人文件夹是真实磁盘路径，
   * 按路径判只会给出一个通用文件夹图标。图标名由前端塞进条目，
   * 渲染层 `file-browser-entry-icon.vue` 优先用它。
   *
   * 只有个人文件分区的条目会带这个字段。
   */
  icon_name?: string | null;
  /**
   * 个人资料目录 ID（`home` / `desktop` / … 或 `custom:xxx`）。
   *
   * FORK-MODIFICATION 2026-12-04（用户需求）：「位置」页个人文件条目要能右键
   * 「自定义」→ 定位到主页 / 侧栏用的那一份个人资料配置。这个 ID 就是两边的连接键。
   */
  personal_directory_id?: string | null;
};

export type DirEntryLinkMetadata = {
  path: string;
  link_type?: DirEntryLinkType | null;
  link_target?: string | null;
  link_status?: DirEntryLinkStatus | null;
  hard_link_count?: number | null;
};

export type DirEntryItemCount = {
  path: string;
  item_count: number;
};

export type DirItemCountOptions = {
  includeHidden?: boolean;
};

export type DirEntryLinkType = 'symlink' | 'shortcut' | 'junction' | 'hardlink';

export type DirEntryLinkStatus = 'valid' | 'broken' | 'unknown' | 'unsupported';

export type Divider = {
  title: string;
  type: string;
};

export type Spacer = {
  type: string;
  showScrollTopButton?: boolean;
  props?: { [key: string]: unknown };
};
