// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// FORK-ADDED（2026-12-01，用户需求）：「位置」页底部的「个人文件」分区取数模块。
//
// 需求：导航器「位置」页在「远程控制」之下再加一个「个人文件」分区，
// 显示桌面 / 文档 / 下载 / 图片 / 视频 / 音乐这些个人文件夹。
//
// 口径来源：`src/modules/home/composables/use-user-directories.ts` 里主页用的
// `directoryDefinitions` —— 那 7 个文件夹的标题走 `userDirs.*`（17 个语言包齐全），
// 路径走 Tauri 的 Known Folder 解析。本模块**不 import 那个 composable**，
// 因为它在模块作用域就调 `useUserSettingsStore()`，被 `@/utils/virtual-locations`
// 静态引用会在没有 pinia 实例时抛错（`getActivePinia()` 报错是本项目已知坑）。
// 这里刻意做成「零静态外部依赖的纯取数」：path / i18n / store 全部动态 import，
// 只在 async 函数内部按需加载，并在 FORK-CONSISTENCY 注释里点名另一处，改一边必须同步另一边。
//
// 两个刻意的设计：
// 1. 条目里的 `path` 是**真实磁盘路径**（不是 `sfm://` 虚拟路径）—— 双击即可直接进
//    那个文件夹，复用 `use-file-browser-navigation.ts` 的普通目录导航，零额外接线。
// 2. 分区条目只由 `virtual-locations.ts` 的三处生成（真正读目录 / 盘符变化重建 /
//    显示签名比较），三处必须同口径 —— 否则 `use-file-browser-navigation.ts` 的
//    签名比较每变一次盘符就会多触发一次 `silentRefresh`（同批次 91 竞态那类回归）。

import type { DirEntry } from '@/types/dir-entry';
import type { UserDirectoriesCustomizations } from '@/types/user-settings';
import normalizePath from '@/utils/normalize-path';

// 三个外部依赖（@tauri-apps/api/path、@/localization、@/stores/storage/user-settings）
// 全部走**动态 import**，只在 async 函数内部按需加载：本模块被 virtual-locations
// 静态引用，后者又被工具栏、地址栏和大量纯函数单测引入。静态 import 会把
// createI18n / pinia / plugin-store / user-paths 拖进每个使用方的模块图，
// 实测拖坏 use-init、drag-session 等 6 个测试文件（2026-12-01 门禁首跑）。
// 与 remote-location-refs 注册表同一教训：被广泛引用的工具模块必须保持模块图干净。

type KnownFolderFn
  = | 'homeDir'
    | 'desktopDir'
    | 'downloadDir'
    | 'documentDir'
    | 'pictureDir'
    | 'videoDir'
    | 'audioDir';

function resolveKnownFolder(fn: KnownFolderFn): () => Promise<string> {
  return async () => {
    const pathApi = await import('@tauri-apps/api/path');
    return pathApi[fn]();
  };
}

/** FORK-CONSISTENCY：与 `use-user-directories.ts` 的 `directoryDefinitions` 同源同序 */
export interface PersonalDirectoryDefinition {
  name: string;
  titleKey: string;
  /** 与主页同一套图标名（`userDirectoryIconNames` 口径，由 `getIconComponent` 解析） */
  iconName: string;
  pathFn: () => Promise<string>;
}

/** 数组顺序即「位置」页「个人文件」分区的显示顺序 */
export const personalDirectoryDefinitions: PersonalDirectoryDefinition[] = [
  {
    name: 'home',
    titleKey: 'userDirs.home',
    iconName: 'HomeIcon',
    pathFn: resolveKnownFolder('homeDir'),
  },
  {
    name: 'desktop',
    titleKey: 'userDirs.desktop',
    iconName: 'MonitorIcon',
    pathFn: resolveKnownFolder('desktopDir'),
  },
  {
    name: 'downloads',
    titleKey: 'userDirs.downloads',
    iconName: 'DownloadIcon',
    pathFn: resolveKnownFolder('downloadDir'),
  },
  {
    name: 'documents',
    titleKey: 'userDirs.documents',
    iconName: 'FileTextIcon',
    pathFn: resolveKnownFolder('documentDir'),
  },
  {
    name: 'pictures',
    titleKey: 'userDirs.pictures',
    iconName: 'ImageIcon',
    pathFn: resolveKnownFolder('pictureDir'),
  },
  {
    name: 'videos',
    titleKey: 'userDirs.videos',
    iconName: 'VideoIcon',
    pathFn: resolveKnownFolder('videoDir'),
  },
  {
    name: 'music',
    titleKey: 'userDirs.music',
    iconName: 'MusicIcon',
    pathFn: resolveKnownFolder('audioDir'),
  },
];

// ---------------------------------------------------------------------------
// Known Folder 解析缓存
// ---------------------------------------------------------------------------

let resolvedDefaultPaths: Record<string, string> | null = null;
let personalEntriesCache: DirEntry[] = [];

/** 已解析出的个人文件夹默认路径（key → 归一化后的绝对路径）；未解析过时为 `null` */
export function getPersonalDirectoryDefaultPaths(): Record<string, string> | null {
  return resolvedDefaultPaths;
}

/** 是否所有定义都解析成功（只有部分成功时算「未完全就绪」，下次还会重试） */
export function hasPersonalDirectoryDefaultsResolved(): boolean {
  if (!resolvedDefaultPaths) {
    return false;
  }

  return personalDirectoryDefinitions.every(
    definition => typeof resolvedDefaultPaths![definition.name] === 'string'
      && resolvedDefaultPaths![definition.name] !== '',
  );
}

/** 单测用的缓存重置入口 */
export function resetPersonalDirectoryCache(): void {
  resolvedDefaultPaths = null;
  personalEntriesCache = [];
}

/**
 * 解析全部 Known Folder 路径并缓存。每个文件夹单独 try/catch —— 某一个解析失败
 * 不能让整组消失；全部失败时返回空对象，调用方按「拿不到路径」处理。
 * 失败结果不写缓存（只有成功项入表），因此下次调用还会重试失败项。
 */
export async function ensurePersonalDirectoryPaths(): Promise<Record<string, string>> {
  if (hasPersonalDirectoryDefaultsResolved()) {
    return resolvedDefaultPaths!;
  }

  const resolved: Record<string, string> = { ...(resolvedDefaultPaths || {}) };

  for (const definition of personalDirectoryDefinitions) {
    if (resolved[definition.name]) {
      continue;
    }

    try {
      resolved[definition.name] = normalizePath(await definition.pathFn());
    }
    catch {
      // 单个 Known Folder 解析失败（极少见，例如受限账户拿不到某个 shell 路径）：
      // 跳过该文件夹，其余照常显示。
      continue;
    }
  }

  resolvedDefaultPaths = resolved;
  return resolved;
}

// ---------------------------------------------------------------------------
// 条目构造
// ---------------------------------------------------------------------------

/**
 * FORK-MODIFICATION：「位置」页分区条目需要 `location_group`，个人文件走新组 'personal'。
 *
 * `iconName` / `directoryId` 是 2026-12-04 用户需求加的：位置页的个人文件条目要和
 * 侧栏 / 主页显示同一套语义图标，并能通过 `directoryId` 定位到那一份个人资料配置。
 */
export function createPersonalDirEntry(
  path: string,
  name: string,
  options: {
    iconName?: string | null;
    directoryId?: string | null;
  } = {},
): DirEntry {
  const now = Date.now();
  return {
    name,
    ext: null,
    path,
    size: 0,
    item_count: null,
    modified_time: now,
    accessed_time: now,
    created_time: now,
    mime: null,
    is_file: false,
    is_dir: true,
    is_symlink: false,
    is_hidden: false,
    location_group: 'personal',
    icon_name: options.iconName ?? null,
    personal_directory_id: options.directoryId ?? null,
  };
}

/**
 * 个人资料目录 ID → 标题 i18n key。内置目录有（`userDirs.home` 等），
 * 自定义目录（`custom:xxx`）没有 —— 编辑弹窗据此决定要不要显示占位标题。
 */
export function getPersonalDirectoryTitleKey(directoryId: string): string | undefined {
  return personalDirectoryDefinitions.find(definition => definition.name === directoryId)?.titleKey;
}

/**
 * 纯函数：用户自定义 + 默认路径 → 「个人文件」条目数组（**不碰 pinia**，便于单测）。
 *
 * 与主页 `buildUserDirectories()` 同口径：`deleted` 跳过、`title` 覆盖显示名、
 * `path` 覆盖默认路径；`custom:*` 新增项只要带 `path` 也进列表。
 * 显示名走传入的 `translate`（`refresh...` 传 `i18n.global.t`），切语言后必须重新调用。
 * 不传 `translate` 时退回 key 末段单词，保证纯函数调用不依赖 i18n 已初始化。
 */
export function buildPersonalLocationEntries(
  customizations: UserDirectoriesCustomizations,
  defaultPaths: Record<string, string>,
  translate?: (key: string) => string,
): DirEntry[] {
  const entries: DirEntry[] = [];

  function pushEntry(rawPath: string, name: string, iconName: string, directoryId: string): void {
    const normalizedPath = normalizePath(rawPath);

    if (!normalizedPath) {
      return;
    }

    if (entries.some(entry => entry.path === normalizedPath)) {
      return; // 用户把手动添加的项指到同一个文件夹时不重复显示
    }

    entries.push(createPersonalDirEntry(normalizedPath, name, {
      iconName,
      directoryId,
    }));
  }

  function translateTitle(key: string): string {
    const translated = translate ? translate(key) : key;
    // 未配置该语言包时 vue-i18n 会把 key 原样返回，此时退回末段单词比显示
    // 「userDirs.desktop」这种内部串体面。
    return translated && translated !== key ? translated : key.split('.').pop() || key;
  }

  for (const definition of personalDirectoryDefinitions) {
    const customization = customizations[definition.name];

    if (customization?.deleted) {
      continue;
    }

    const path = customization?.path?.trim() || defaultPaths[definition.name] || '';

    if (!path) {
      continue;
    }

    const name = customization?.title?.trim() || translateTitle(definition.titleKey);
    // FORK-MODIFICATION 2026-12-04：图标与主页同口径（自定义图标优先，回落定义里的默认图标）。
    const iconName = customization?.icon || definition.iconName;
    pushEntry(path, name, iconName, definition.name);
  }

  // 主页「添加文件夹」产生的自定义项排在系统项之后，保持用户配置的原始顺序。
  for (const [id, customization] of Object.entries(customizations)) {
    if (id.startsWith('custom:') === false || customization.deleted) {
      continue;
    }

    const path = customization.path?.trim() || '';

    if (!path) {
      continue;
    }

    const name = customization.title?.trim() || path.split(/[\\/]/).pop() || path;
    // 自定义项没有默认图标，用户没选就是通用文件夹图标。
    pushEntry(path, name, customization.icon || 'FolderIcon', id);
  }

  return entries;
}

/**
 * 同步读取上一次 `refreshPersonalLocationEntries()` 解析出的条目。
 * 未解析过时返回空数组 —— 「个人文件」分区此时整段不显示（空组由
 * `createSectionBuilders` 的 `entries.length > 0` 过滤器自动隐藏），不影响其它分区。
 */
export function getCachedPersonalLocationEntries(): DirEntry[] {
  return personalEntriesCache;
}

/**
 * 异步刷新：解析 Known Folder → 读用户自定义 → 生成条目 → 写模块缓存并返回。
 *
 * 任何异常（拿不到 store、i18n 未初始化）都退化成空数组：「位置」页不能因为
 * 一个可选分区拿不到数据而整页打不开。
 */
export async function refreshPersonalLocationEntries(): Promise<DirEntry[]> {
  try {
    const defaultPaths = await ensurePersonalDirectoryPaths();
    // 动态 import：理由见文件头部注释（被广泛引用的工具模块必须保持模块图干净）。
    const [{ i18n }, { useUserSettingsStore }] = await Promise.all([
      import('@/localization'),
      import('@/stores/storage/user-settings'),
    ]);
    // 与 use-user-directories.ts 同一读法：userDirectories 挂在 userSettings 下，不是 store 顶层 ref。
    const userDirectories = useUserSettingsStore().userSettings.userDirectories || {};
    personalEntriesCache = buildPersonalLocationEntries(
      userDirectories,
      defaultPaths,
      key => i18n.global.t(key) as string,
    );
  }
  catch {
    personalEntriesCache = [];
  }

  return personalEntriesCache;
}
