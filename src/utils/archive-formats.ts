// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

/**
 * 支持「解压到」的压缩格式。
 *
 * FORK-MODIFICATION 2026-11-30（缺陷三）：这里以前只认 `.zip`，所以 `.rar` 之类的
 * 压缩文件右键时压根看不到「解压到」子菜单。名单要与后端
 * `src-tauri/src/archive/formats.rs` 的 `ArchiveFormat::from_path` 对齐。
 */
export const EXTRACTABLE_ARCHIVE_EXTENSIONS = [
  'zip',
  'rar',
  '7z',
  'tar',
  'tar.gz',
  'tgz',
  'tar.bz2',
  'tbz2',
  'tbz',
  'tar.xz',
  'txz',
  'gz',
  'bz2',
  'xz',
] as const;

/** 压缩包文件名上要剥掉的后缀（长的排前面，免得 `.tar.gz` 被 `.gz` 抢先匹配）。 */
const ARCHIVE_NAME_SUFFIXES = [
  '.tar.gz',
  '.tar.bz2',
  '.tar.xz',
  '.tgz',
  '.tbz2',
  '.tbz',
  '.txz',
  '.zip',
  '.rar',
  '.7z',
  '.tar',
  '.gz',
  '.bz2',
  '.xz',
] as const;

/** 这个扩展名是不是我们能解压的压缩格式。 */
export function isExtractableArchiveExtension(extension: string): boolean {
  const normalized = extension.trim().toLowerCase().replace(/^\./, '');

  return (EXTRACTABLE_ARCHIVE_EXTENSIONS as readonly string[]).includes(normalized);
}

/** 压缩包文件名去掉压缩后缀 —— 「解压到 xxx」标签里显示的就是它。 */
export function archiveDisplayStem(name: string): string {
  const lowerName = name.toLowerCase();

  for (const suffix of ARCHIVE_NAME_SUFFIXES) {
    if (lowerName.endsWith(suffix)) {
      return name.slice(0, name.length - suffix.length);
    }
  }

  return name;
}
