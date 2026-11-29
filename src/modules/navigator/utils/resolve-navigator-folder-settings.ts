// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// FORK-MODIFICATION 2026-11-29（移植上游 19f83a92）：改用共享的前缀替换件 ——
// 它保留**新路径的大小写**，而本地那份会把新前缀整个小写化，
// 于是「只改大小写」的改名在设置里会变成「改名之后设置丢了」。
import { normalizePathForComparison, replacePathPrefix } from '@/utils/file-operation-paths';
import { isRecord } from '@/stores/schemas/schema-utils';
import { isListSortColumn } from '@/modules/navigator/components/file-browser/utils/file-browser-sort-columns';
import type {
  ListSortColumn,
  ListSortDirection,
  NavigatorFolderLayoutName,
  NavigatorFolderSettings,
  NavigatorLayout,
  UserSettingsNavigator,
} from '@/types/user-settings';

export type NavigatorOptionsScope = 'global' | 'folder';

export type NavigatorOptionsTarget = 'global' | { folder: string };

export type NavigatorFolderSettingsPatch = Partial<NavigatorFolderSettings>;

export type StoredNavigatorFolderSettingsMap = Record<string, Record<string, unknown>>;

export function getNavigatorFolderLayoutName(
  layoutName: NavigatorLayout['type']['name'],
): NavigatorFolderLayoutName {
  if (layoutName === 'grid') return 'grid';
  if (layoutName === 'tree') return 'tree';
  return 'list';
}

export function toNavigatorFolderLayoutType(
  layoutName: NavigatorFolderLayoutName,
): NavigatorLayout['type'] {
  if (layoutName === 'grid') return {
    title: 'gridLayout',
    name: 'grid',
  };
  if (layoutName === 'tree') return {
    title: 'treeLayout',
    name: 'tree',
  };
  return {
    title: 'listLayout',
    name: 'list',
  };
}

function isListSortDirection(value: unknown): value is ListSortDirection {
  return value === 'asc' || value === 'desc';
}

function isNavigatorFolderLayoutName(value: unknown): value is NavigatorFolderLayoutName {
  return value === 'list' || value === 'grid' || value === 'tree';
}

function resolveFolderLayoutName(value: unknown, fallback: NavigatorFolderLayoutName): NavigatorFolderLayoutName {
  if (value === 'compact-list') {
    return 'list';
  }

  if (isNavigatorFolderLayoutName(value)) {
    return value;
  }

  return fallback;
}

function resolveSortColumn(
  value: unknown,
  fallback: ListSortColumn | null,
): ListSortColumn | null {
  if (value === undefined) {
    return fallback;
  }

  if (value === null) {
    return null;
  }

  if (typeof value === 'string' && isListSortColumn(value)) {
    return value;
  }

  return fallback;
}

function resolveSortDirection(value: unknown, fallback: ListSortDirection): ListSortDirection {
  return isListSortDirection(value) ? value : fallback;
}

function resolveBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

export function createNavigatorFolderSettingsSnapshot(
  navigator: UserSettingsNavigator,
): NavigatorFolderSettings {
  return {
    layout: getNavigatorFolderLayoutName(navigator.layout.type.name),
    listSortColumn: navigator.listSortColumn,
    listSortDirection: navigator.listSortDirection,
    gridSortColumn: navigator.gridSortColumn,
    gridSortDirection: navigator.gridSortDirection,
    showHiddenFiles: navigator.showHiddenFiles,
  };
}

function mergeFolderSettingsWithGlobal(
  folderSettings: Record<string, unknown>,
  navigator: UserSettingsNavigator,
): NavigatorFolderSettings {
  const globalSnapshot = createNavigatorFolderSettingsSnapshot(navigator);

  return {
    layout: resolveFolderLayoutName(folderSettings.layout, globalSnapshot.layout),
    listSortColumn: resolveSortColumn(folderSettings.listSortColumn, globalSnapshot.listSortColumn),
    listSortDirection: resolveSortDirection(folderSettings.listSortDirection, globalSnapshot.listSortDirection),
    gridSortColumn: resolveSortColumn(folderSettings.gridSortColumn, globalSnapshot.gridSortColumn),
    gridSortDirection: resolveSortDirection(folderSettings.gridSortDirection, globalSnapshot.gridSortDirection),
    showHiddenFiles: resolveBoolean(folderSettings.showHiddenFiles, globalSnapshot.showHiddenFiles),
  };
}

export function getStoredNavigatorFolderSettingsMap(
  navigator: UserSettingsNavigator,
): StoredNavigatorFolderSettingsMap {
  if (!isRecord(navigator.folderSettings)) {
    return {};
  }

  const storedMap: StoredNavigatorFolderSettingsMap = {};

  for (const [path, folderSettings] of Object.entries(navigator.folderSettings)) {
    if (!isRecord(folderSettings)) {
      continue;
    }

    const comparisonPath = normalizePathForComparison(path);

    if (!comparisonPath) {
      continue;
    }

    storedMap[comparisonPath] = folderSettings;
  }

  return storedMap;
}

function lookupStoredNavigatorFolderSettings(
  navigator: UserSettingsNavigator,
  path: string,
): Record<string, unknown> | null {
  const comparisonPath = normalizePathForComparison(path);

  if (!comparisonPath || !isRecord(navigator.folderSettings)) {
    return null;
  }

  const directMatch = navigator.folderSettings[comparisonPath];

  if (isRecord(directMatch)) {
    return directMatch;
  }

  for (const [storedPath, folderSettings] of Object.entries(navigator.folderSettings)) {
    if (!isRecord(folderSettings)) {
      continue;
    }

    if (normalizePathForComparison(storedPath) === comparisonPath) {
      return folderSettings;
    }
  }

  return null;
}

export function hasNavigatorFolderSettings(
  navigator: UserSettingsNavigator,
  path: string,
): boolean {
  return lookupStoredNavigatorFolderSettings(navigator, path) !== null;
}

export function resolveNavigatorFolderSettings(
  navigator: UserSettingsNavigator,
  path: string,
): NavigatorFolderSettings {
  const storedSettings = lookupStoredNavigatorFolderSettings(navigator, path);

  if (!storedSettings) {
    return createNavigatorFolderSettingsSnapshot(navigator);
  }

  return mergeFolderSettingsWithGlobal(storedSettings, navigator);
}

export function createNavigatorFolderSettingsWriteSnapshot(
  navigator: UserSettingsNavigator,
  path: string,
  patch: NavigatorFolderSettingsPatch,
): Record<string, unknown> {
  const storedSettings = lookupStoredNavigatorFolderSettings(navigator, path) ?? {};

  return {
    ...storedSettings,
    ...patch,
  };
}

function folderSettingsKeyExists(
  folderSettings: StoredNavigatorFolderSettingsMap,
  path: string,
  excludedPath: string,
): boolean {
  const comparablePath = normalizePathForComparison(path);
  const comparableExcludedPath = normalizePathForComparison(excludedPath);

  return Object.keys(folderSettings).some((existingPath) => {
    const comparableExistingPath = normalizePathForComparison(existingPath);
    return comparableExistingPath === comparablePath
      && comparableExistingPath !== comparableExcludedPath;
  });
}

export function remapNavigatorFolderSettingsPaths(
  folderSettings: StoredNavigatorFolderSettingsMap,
  oldPath: string,
  newPath: string,
): StoredNavigatorFolderSettingsMap | null {
  let didChange = false;
  const nextMap: StoredNavigatorFolderSettingsMap = {};

  for (const [path, settings] of Object.entries(folderSettings)) {
    const remappedPath = replacePathPrefix(path, oldPath, newPath);

    if (remappedPath === null) {
      nextMap[path] = settings;
      continue;
    }

    // FORK-MODIFICATION 2026-11-29（移植上游 19f83a92）：AFM 的 folderSettings
    // 是**按比较键**存的（`getStoredNavigatorFolderSettingsMap` 用
    // `normalizePathForComparison` 归一化，Windows 上就是小写）。
    //
    // 上游那份共享件保留新路径的**大小写**，直接拿来当键，等于把
    // 保留大小写的键混进同一批设置里 —— 读写两侧口径不一致，
    // 结果就是「改完名，目录设置丢了」。所以新键要归一化回比较键。
    const comparisonKey = normalizePathForComparison(remappedPath);

    if (comparisonKey === path) {
      nextMap[path] = settings;
      continue;
    }

    didChange = true;

    if (folderSettingsKeyExists(folderSettings, comparisonKey, path)) {
      continue;
    }

    nextMap[comparisonKey] = settings;
  }

  return didChange ? nextMap : null;
}

export function removeNavigatorFolderSettingsPaths(
  folderSettings: StoredNavigatorFolderSettingsMap,
  deletedPaths: string[],
): StoredNavigatorFolderSettingsMap | null {
  const deletedPrefixes = deletedPaths
    .map(path => normalizePathForComparison(path))
    .filter(path => path.length > 0);

  if (deletedPrefixes.length === 0) {
    return null;
  }

  let didChange = false;
  const nextMap: StoredNavigatorFolderSettingsMap = {};

  for (const [path, settings] of Object.entries(folderSettings)) {
    const comparisonPath = normalizePathForComparison(path);
    const isDeleted = deletedPrefixes.some(deletedPath => (
      comparisonPath === deletedPath || comparisonPath.startsWith(`${deletedPath}/`)
    ));

    if (isDeleted) {
      didChange = true;
      continue;
    }

    nextMap[path] = settings;
  }

  return didChange ? nextMap : null;
}
