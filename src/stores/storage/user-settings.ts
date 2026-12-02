// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import cloneDeep from 'lodash.clonedeep';
import { defineStore } from 'pinia';
import type { MovedPathPair } from '@/stores/runtime/clipboard';
import { LazyStore } from '@tauri-apps/plugin-store';
import { ref, computed, watch } from 'vue';
import type {
  UserSettings,
  LocalizationLanguage,
  NavigatorFolderSettingsMap,
  UserSettingsPath,
  UserSettingsValue,
  InfusionPageSettings,
  VisualFiltersSettings,
  Theme,
} from '@/types/user-settings';
import {
  backgroundMedia,
  DEFAULT_BACKGROUND_FILE_NAME,
  DEFAULT_INFUSION_BACKGROUND_FILE_NAME,
} from '@/data/background-media';
import { normalizeThemeSelection } from '@/modules/themes/registry';
import { useTheme } from './composables/use-theme';
import type { ThemeTransitionOrigin } from './composables/use-theme';
import { useUserPathsStore } from './user-paths';
import { useExtensionsStorageStore } from './extensions';
import { i18n } from '@/localization';
import { getLanguage } from '@/localization/data';
import { resolveAppLocaleFromSystem } from '@/localization/system-locale';
import {
  isDefaultFileManager,
  setDefaultFileManager,
} from '@/utils/default-file-manager';
import { canUseDefaultFileManager } from '@/stores/runtime/platform';
import { locale, platform } from '@tauri-apps/plugin-os';
import { invoke } from '@tauri-apps/api/core';
import { getCurrentWebview } from '@tauri-apps/api/webview';
import { emit, listen, type UnlistenFn } from '@tauri-apps/api/event';
import {
  buildAllowedUserSettingsStorageKeys,
  DEFAULT_GLOBAL_SEARCH_IGNORED_PATHS,
  DEFAULT_SCAN_DEPTH,
  migrateUserSettingsStorage,
  USER_SETTINGS_SCHEMA_VERSION_KEY,
  USER_SETTINGS_SCHEMA_VERSION,
} from '@/stores/schemas/user-settings';
import { SEARCH_CONSTANTS } from '@/constants';
// FORK-MODIFICATION 2026-11-29: 移植上游 #652 —— 自动预览的默认大小阈值。
import { DEFAULT_AUTO_PREVIEW_MAX_SIZE_MB } from '@/modules/navigator/components/info-panel/utils/info-panel-preview-gate';
import {
  DEFAULT_INFUSION_BLEND_MODE,
  DEFAULT_INFUSION_BLEND_TARGET,
  DEFAULT_INFUSION_BLEND_TINT,
  normalizeInfusionBlendSettings,
} from '@/utils/infusion-blend';
// FORK-MODIFICATION: 字体大小三档（需求 3，2026-10-31）。
import { resolveFontSizeOffset } from '@/utils/font-size';
import {
  canUseStartupStorageFastPath,
  getStartupStorageFile,
  getStartupStorageRecord,
  type StartupStorageFileBootstrap,
} from './utils/startup-storage-bootstrap';
import { BUILTIN_NAVIGATOR_ICON_THEME_IDS } from '@/types/icon-theme';
import {
  getStoredNavigatorFolderSettingsMap,
  remapNavigatorFolderSettingsPaths,
  removeNavigatorFolderSettingsPaths,
  type StoredNavigatorFolderSettingsMap,
} from '@/modules/navigator/utils/resolve-navigator-folder-settings';
// 上游 #578（a7e7d05a）：默认终端设置的默认值构造器。
import { createDefaultTerminalSettings } from '@/utils/default-terminal';

export const USER_SETTINGS_THEME_CHANGED_EVENT = 'user-settings:theme-changed';
// FORK-MODIFICATION 2026-11-29: 移植上游 #577 —— 记住信息面板的显示状态。
export const USER_SETTINGS_INFO_PANEL_SHOW_CHANGED_EVENT = 'user-settings:info-panel-show-changed';

type ThemeChangedEventPayload = {
  theme: Theme;
};

type InfoPanelShowChangedEventPayload = {
  show: boolean;
};

export const useUserSettingsStore = defineStore('userSettings', () => {
  const userPathsStore = useUserPathsStore();
  const extensionsStorageStore = useExtensionsStorageStore();

  const userSettingsStorage = ref<LazyStore | null>(null);
  const userSettingsDefault = ref<UserSettings | null>(null);
  const themeTransitionOrigin = ref<ThemeTransitionOrigin | null>(null);
  const themeTransitionsEnabled = ref(false);
  const themeChangeEventUnlisten = ref<UnlistenFn | null>(null);
  const infoPanelShowChangeEventUnlisten = ref<UnlistenFn | null>(null);
  const allowedUserSettingsStorageKeys = ref<Set<string>>(new Set());
  const userSettings = ref<UserSettings>({
    language: {
      name: 'English',
      locale: 'en',
      isHumanReviewed: true,
      isRtl: false,
    },
    theme: 'afm-warm-light',
    text: {
      font: 'system-ui',
      // FORK-MODIFICATION: 字体大小三档（需求 3，2026-10-31）。
      // 默认档 = 0 偏移，与本需求落地前的排版完全一致。
      // 这个字段必须出现在**默认对象**里：
      // 允许键集合（buildAllowedUserSettingsStorageKeys）是从默认对象自动派生的，
      // 默认对象里没有 ⇒ 读侧不认、写侧也存不进去。
      fontSize: 'default',
    },
    transparentToolbars: false,
    dateTime: {
      month: 'short',
      regionalFormat: {
        code: 'en',
        name: 'English',
      },
      autoDetectRegionalFormat: true,
      hour12: false,
      showRelativeDates: true,
      properties: {
        showSeconds: false,
        showMilliseconds: false,
      },
    },
    navigator: {
      lastTabCloseBehavior: 'createDefaultTab',
      defaultDirectory: {
        // FORK-MODIFICATION 2026-10-20（用户 2026-10-20 00:05 附图要求）：
        // 新标签页默认打开「位置」，不是用户文件夹。
        //
        // ⚠️ 这里才是**真正生效**的那一处：设置没落盘时读的是本默认值，
        // 只改 `resolve-default-directory.ts` 里的兜底是没用的 ——
        // 那一层拿到的是本对象里已经填好的 `kind`。
        kind: 'locations',
        customPath: '',
      },
      boldActiveTabTitle: false,
      layout: {
        type: {
          title: 'listLayout',
          name: 'list',
        },
        dirItemOptions: {
          title: {
            height: 32,
          },
          directory: {
            height: 48,
          },
          file: {
            height: 48,
          },
        },
      },
      infoPanel: {
        // FORK-MODIFICATION 2026-11-29: 移植上游 #577 —— 默认显示。
        // 改动前这里是 false，而 navigator.vue 的运行时初值是 true（面板可见），
        // 两边不一致；接上「记住可见性」后必须让存储默认值与运行时默认值同向，
        // 否则每个用户一启动就变成「面板被藏起来」。
        show: true,
        dynamicSize: false,
        widthPx: null,
        previewHeightPx: null,
        showFullSizeImagePreview: false,
        muteVideoPreviewByDefault: false,
        autoplayVideoPreview: false,
        // FORK-MODIFICATION 2026-11-29: 移植上游 #652 —— 自动预览开关与阈值。
        // 这两个字段必须出现在**默认对象**里：允许键集合
        // （buildAllowedUserSettingsStorageKeys）是从默认对象自动派生的，
        // 默认对象里没有 ⇒ 读侧不认、写侧也存不进去。
        autoPreviewFileTypes: {
          image: true,
          video: true,
          audio: true,
          pdf: true,
          text: true,
        },
        autoPreviewMaxSizeMb: DEFAULT_AUTO_PREVIEW_MAX_SIZE_MB,
      },
      showHiddenFiles: false,
      // FORK-MODIFICATION 2026-11-01：目录树开关（navigator.showFolderTree）。
      // 这个字段必须出现在**默认对象**里：
      // 允许键集合（buildAllowedUserSettingsStorageKeys）是从默认对象自动派生的，
      // 默认对象里没有 ⇒ 读侧不认（磁盘上的 false 被静默丢弃，目录树重启后又回来）、
      // 写侧也存不进去。
      // 默认值 true，与 navigator.vue 里 `?? true` 的兜底一致（没用过该开关的用户行为不变）。
      showFolderTree: true,
      splitViewMode: 'split',
      folderSettings: {},
      folderIconTheme: BUILTIN_NAVIGATOR_ICON_THEME_IDS.system,
      fileIconTheme: BUILTIN_NAVIGATOR_ICON_THEME_IDS.system,
      listColumnVisibility: {
        kind: true,
        links: false,
        linkTarget: false,
        linkStatus: false,
        items: true,
        size: true,
        // FORK-MODIFICATION 2026-10-20：新增「可用空间」列，默认打开
        // （用户 2026-10-20 明确要求列位于「大小」右侧）。
        availableSpace: true,
        modified: true,
        created: false,
        tags: false,
      },
      listColumnFillWidth: true,
      listColumnWidths: {},
      listColumnFlexWeights: {},
      listColumnOrder: [
        'items',
        'size',
        'availableSpace',
        'modified',
        'created',
        'tags',
        'kind',
        'links',
        'linkStatus',
      ],
      listSortColumn: null,
      listSortDirection: 'asc',
      // FORK-MODIFICATION: 可关闭的文件夹优先排序（上游 #529/#481/#482）
      foldersFirst: true,
      gridSortColumn: 'name',
      gridSortDirection: 'asc',
      // FORK-MODIFICATION: 框选默认开启（上游 #465）
      enableBoxSelection: true,
      // FORK-MODIFICATION: 列表视图缩略图默认开启（上游 #231）
      showListThumbnails: true,
      // FORK-MODIFICATION: 缩略图大小四档（small / medium / large / xlarge），默认 medium（需求 3.6.2）。
      //   中档 = 48 像素缩略图 / 64 逻辑像素行高（缩略图 + 16 留白），
      //   不是 32 像素缩略图，也不是 42 像素行高。
      //   其余档位参数（带说明行高、网格卡高、网格最小列宽）不要在这里抄第二份，
      //   唯一度量来源是 navigator/components/file-browser/utils/file-browser-thumbnail-sizes.ts。
      thumbnailSize: 'medium',
      increaseFileViewGaps: false,
    },
    globalSearch: {
      // FORK-MODIFICATION: 2026-10-16 —— 由 7 改为 9。值来自 schemas 层，
      // 与迁移步骤共用同一个常量，避免「默认值改了、迁移还认旧值」这种半改状态。
      scanDepth: DEFAULT_SCAN_DEPTH,
      autoScanPeriodMinutes: 60,
      autoReindexWhenIdle: true,
      ignoredPaths: [...DEFAULT_GLOBAL_SEARCH_IGNORED_PATHS],
      selectedDriveRoots: [],
      parallelScan: false,
      resultLimit: SEARCH_CONSTANTS.DEFAULT_RESULT_LIMIT,
      includeFiles: true,
      includeDirectories: true,
      exactMatch: false,
      typoTolerance: true,
      lastManualCancelTime: null,
    },
    UIZoomLevel: 1.0,
    showHomeBanner: true,
    homeBannerIndex: 0,
    homeBannerMediaId: DEFAULT_BACKGROUND_FILE_NAME,
    homeBannerPauseVideoWhenIdle: true,
    customBackgroundMedia: [],
    homeBannerPositions: {},
    driveCard: {
      showSpaceIndicator: true,
      spaceIndicatorStyle: 'linearVertical',
    },
    clipboard: {
      showToolbarForExternalImages: true,
      showToolbarForExternalPaths: true,
    },
    userDirectories: {},
    // FORK-MODIFICATION 2026-12-02：个人资料文件夹的显示顺序（存 directory id）。
    // 这个字段必须出现在**默认对象**里：
    // 允许键集合（buildAllowedUserSettingsStorageKeys）是从默认对象自动派生的，
    // 默认对象里没有 ⇒ 读侧不认、写侧也存不进去。
    // 空数组 = 还没拖过 = 沿用定义清单里的原始顺序。
    userDirectoryOrder: [],
    infusion: {
      enabled: true,
      sameSettingsForAllPages: true,
      selectedPageToCustomize: '',
      pauseVideoWhenIdle: true,
      pages: {
        '': createDefaultInfusionPageSettings(),
        'home': createDefaultInfusionPageSettingsHome(),
        'navigator': createDefaultInfusionPageSettings(),
        'dashboard': createDefaultInfusionPageSettings(),
        'settings': createDefaultInfusionPageSettings(),
        'extensions': createDefaultInfusionPageSettings(),
      },
    },
    visualFilters: createDefaultVisualFiltersSettings(),
    settingsCurrentTab: 'general',
    shortcuts: {},
    shortcutUserAlternateChordSlots: {},
    globalShortcuts: {},
    focusWindowOnDriveConnected: true,
    preventDropdownCloseFocusReturn: false,
    quickAccessOnHover: true,
    quickAccessSectionOrder: ['favorites', 'tagged', 'frequent', 'history'],
    tooltipDelayMs: 0,
    launchAtStartup: false,
    launchAtStartupHidden: false,
    // FORK-MODIFICATION 2026-12-03：主页退出导航，默认启动页改为导航器。
    startupPage: 'navigator',
    customStartupPath: '',
    lastRoute: {
      name: 'navigator',
      fullPageId: '',
    },
    performance: {
      prelaunchQuickViewWindow: true,
      prelaunchPrintViewWindow: false,
    },
    appUpdates: {
      autoCheck: true,
      lastCheckTimestamp: 0,
    },
    changelog: {
      showOnUpdate: true,
      lastSeenVersion: '',
    },
    terminal: createDefaultTerminalSettings(),
  });

  function createDefaultInfusionBackground() {
    const media = backgroundMedia.find(item => item.fileName === DEFAULT_INFUSION_BACKGROUND_FILE_NAME)
      ?? backgroundMedia[0];
    const index = backgroundMedia.findIndex(item => item.fileName === media.fileName);

    return {
      type: media.type as 'image' | 'video',
      path: media.fileName,
      index: index >= 0 ? index : 0,
      mediaId: media.fileName,
    };
  }

  function createDefaultInfusionPageSettings(): InfusionPageSettings {
    const background = createDefaultInfusionBackground();

    return {
      blur: 0,
      mediaContrast: 100,
      mediaBrightness: 100,
      opacity: 0,
      noise: 0,
      noiseScale: 0.5,
      mixBlendMode: DEFAULT_INFUSION_BLEND_MODE,
      blendTarget: DEFAULT_INFUSION_BLEND_TARGET,
      blendTint: DEFAULT_INFUSION_BLEND_TINT,
      background,
    };
  }

  function createDefaultInfusionPageSettingsHome(): InfusionPageSettings {
    const background = createDefaultInfusionBackground();

    return {
      blur: 0,
      mediaContrast: 100,
      mediaBrightness: 100,
      opacity: 0,
      noise: 0,
      noiseScale: 0.5,
      mixBlendMode: DEFAULT_INFUSION_BLEND_MODE,
      blendTarget: DEFAULT_INFUSION_BLEND_TARGET,
      blendTint: DEFAULT_INFUSION_BLEND_TINT,
      background,
    };
  }

  function createDefaultVisualFiltersSettings(): VisualFiltersSettings {
    return {
      brightness: 100,
      contrast: 100,
      dialogOverlayBlur: 8,
    };
  }

  function clampVisualFilterValue(value: number): number {
    return Math.min(200, Math.max(80, value));
  }

  function clampDialogOverlayBlur(value: number): number {
    const candidate = Number.isFinite(value) ? Math.round(value) : 8;
    return Math.min(32, Math.max(0, candidate));
  }

  function applyDialogOverlayBackdropBlur(blurPixels: number) {
    if (typeof document === 'undefined' || !document.documentElement) {
      return;
    }

    const blur = clampDialogOverlayBlur(blurPixels);
    document.documentElement.style.setProperty('--sigma-dialog-overlay-backdrop-blur', `${blur}px`);
  }

  function applyBodyVisualFilters(visualFilters: Pick<VisualFiltersSettings, 'brightness' | 'contrast'>) {
    if (typeof document === 'undefined' || !document.documentElement) {
      return;
    }

    const brightness = clampVisualFilterValue(visualFilters.brightness);
    const contrast = clampVisualFilterValue(visualFilters.contrast);

    document.documentElement.style.setProperty('--sigma-visual-filter-brightness', String(brightness));
    document.documentElement.style.setProperty('--sigma-visual-filter-contrast', String(contrast));
  }

  const defaultFontFamily = computed(
    () => userSettings.value.text?.font ?? 'system-ui',
  );

  /**
   * FORK-MODIFICATION: 字体大小三档（需求 3，2026-10-31）。
   *
   * 绝对 **px 偏移**，不是倍率：默认 0 / 大 2 / 特大 4。
   * 非法值（被手改过的配置文件）一律回落到 0 —— 宁可什么都不放大，
   * 也不能让布局炸掉。
   */
  const fontSizeOffset = computed(
    () => resolveFontSizeOffset(userSettings.value.text?.fontSize),
  );

  /**
   * 把偏移量写到**根元素的内联 style** 上。
   *
   * 内联 style 的优先级高于样式表，所以 src/styles/vars.css 里的
   * `--font-size-offset: 0px` 只是「变量不存在时 calc() 不炸」的兜底，
   * 不会覆盖这里写的值。
   */
  function applyFontSizeOffset(offset: number) {
    if (typeof document === 'undefined' || !document.documentElement) {
      return;
    }

    document.documentElement.style.setProperty('--font-size-offset', `${offset}px`);
  }

  watch(
    fontSizeOffset,
    (offset) => {
      applyFontSizeOffset(offset);
    },
    { immediate: true },
  );
  const themeSettingRef = computed(() => userSettings.value.theme);
  const normalizedThemeSelection = computed(() => {
    if (!extensionsStorageStore.isInitialized) {
      return userSettings.value.theme;
    }

    return normalizeThemeSelection(
      userSettings.value.theme,
      extensionsStorageStore.extensionsData.installedExtensions,
    );
  });
  const { setTheme } = useTheme(themeSettingRef, themeTransitionOrigin, themeTransitionsEnabled);

  watch(
    () => [
      userSettings.value.visualFilters.brightness,
      userSettings.value.visualFilters.contrast,
      userSettings.value.visualFilters.dialogOverlayBlur,
    ] as const,
    ([brightness, contrast, dialogOverlayBlur]) => {
      applyBodyVisualFilters({
        brightness,
        contrast,
      });
      applyDialogOverlayBackdropBlur(dialogOverlayBlur);
    },
    { immediate: true },
  );

  watch(normalizedThemeSelection, (normalizedTheme) => {
    if (!extensionsStorageStore.isInitialized || normalizedTheme === userSettings.value.theme) {
      return;
    }

    void set('theme', normalizedTheme);
  });

  function applyUserSettingsEntries(settingsEntries: Iterable<[string, unknown]>) {
    for (const [key, value] of settingsEntries) {
      if (key === USER_SETTINGS_SCHEMA_VERSION_KEY) {
        continue;
      }

      const normalizedKey = normalizeStorageKeyToMemory(key);

      if (!allowedUserSettingsStorageKeys.value.has(normalizedKey)) {
        continue;
      }

      setNestedValue(userSettings.value as Record<string, unknown>, normalizedKey, value);
    }

    normalizeInfusionPagesBlendSettings();
  }

  function normalizeInfusionPagesBlendSettings() {
    const pages = userSettings.value.infusion?.pages;

    if (!pages) {
      return;
    }

    for (const pageSettings of Object.values(pages)) {
      if (!pageSettings || typeof pageSettings !== 'object') {
        continue;
      }

      Object.assign(pageSettings, normalizeInfusionBlendSettings(pageSettings));
    }
  }

  async function loadUserSettings() {
    try {
      const settings = await userSettingsStorage.value?.entries();

      if (!settings || settings.length === 0) {
        return;
      }

      applyUserSettingsEntries(settings);
    }
    catch (error) {
      console.error('Failed to load user settings:', error);
    }
  }

  function normalizeStorageKeyToMemory(key: string): string {
    return key.replace('infusion.pages.global.', 'infusion.pages..');
  }

  function setNestedValue(obj: Record<string, unknown>, path: string, value: unknown) {
    const keys = path.split('.');
    let current = obj;

    for (let keyIndex = 0; keyIndex < keys.length - 1; keyIndex++) {
      const key = keys[keyIndex];

      if (current[key] === undefined || typeof current[key] !== 'object') {
        current[key] = {};
      }

      current = current[key] as Record<string, unknown>;
    }

    current[keys[keys.length - 1]] = value;
  }

  async function initUserSettings() {
    try {
      if (!userSettingsStorage.value) {
        userSettingsStorage.value = await new LazyStore(userPathsStore.customPaths.appUserDataSettingsPath);
        await userSettingsStorage.value.save();
      }

      if (!userSettingsDefault.value) {
        userSettingsDefault.value = cloneDeep(userSettings.value);
      }

      if (userSettingsDefault.value && allowedUserSettingsStorageKeys.value.size === 0) {
        allowedUserSettingsStorageKeys.value = buildAllowedUserSettingsStorageKeys(userSettingsDefault.value);
      }
    }
    catch (error) {
      console.error('Failed to initialize user settings storage:', error);
    }
  }

  async function setUserSettingsStorage(key: string, value: unknown) {
    try {
      if (userSettingsStorage.value) {
        await userSettingsStorage.value.set(key, value);
        await userSettingsStorage.value.save();
      }
    }
    catch (error: unknown) {
      console.error(`Failed to save to storage: ${key}: ${value}`, error);
    }
  }

  async function broadcastThemeChange(theme: Theme) {
    try {
      await emit(USER_SETTINGS_THEME_CHANGED_EVENT, { theme } satisfies ThemeChangedEventPayload);
    }
    catch (error) {
      console.error('Failed to broadcast theme change:', error);
    }
  }

  async function ensureThemeChangeListener() {
    if (themeChangeEventUnlisten.value) {
      return;
    }

    try {
      themeChangeEventUnlisten.value = await listen<ThemeChangedEventPayload>(
        USER_SETTINGS_THEME_CHANGED_EVENT,
        (event) => {
          if (event.payload.theme === userSettings.value.theme) {
            return;
          }

          userSettings.value.theme = event.payload.theme;
        },
      );
    }
    catch (error) {
      console.error('Failed to listen for theme changes:', error);
    }
  }

  // FORK-MODIFICATION 2026-11-29: 移植上游 #577 —— 把信息面板的可见状态
  // 广播给其它窗口（多窗口下同步收起/展开）。
  async function broadcastInfoPanelShowChange(show: boolean) {
    try {
      await emit(USER_SETTINGS_INFO_PANEL_SHOW_CHANGED_EVENT, { show } satisfies InfoPanelShowChangedEventPayload);
    }
    catch (error) {
      console.error('Failed to broadcast info panel visibility:', error);
    }
  }

  async function ensureInfoPanelShowChangeListener() {
    if (infoPanelShowChangeEventUnlisten.value) {
      return;
    }

    try {
      infoPanelShowChangeEventUnlisten.value = await listen<InfoPanelShowChangedEventPayload>(
        USER_SETTINGS_INFO_PANEL_SHOW_CHANGED_EVENT,
        (event) => {
          if (event.payload.show === userSettings.value.navigator.infoPanel.show) {
            return;
          }

          userSettings.value.navigator.infoPanel.show = event.payload.show;
        },
      );
    }
    catch (error) {
      console.error('Failed to listen for info panel visibility changes:', error);
    }
  }

  function applyTextDirection(locale: string) {
    // Resolve the canonical language definition so the text direction stays
    // correct even if older stored settings predate the `isRtl` flag.
    const language = getLanguage(locale);
    const isRtl = language?.isRtl ?? false;
    const root = document.documentElement;
    root.setAttribute('dir', isRtl ? 'rtl' : 'ltr');
    root.setAttribute('lang', locale);
  }

  async function setLanguage(newLanguage: LocalizationLanguage) {
    userSettings.value.language = newLanguage;
    i18n.global.locale.value = newLanguage.locale as typeof i18n.global.locale.value;
    applyTextDirection(newLanguage.locale);
    await setUserSettingsStorage('language', newLanguage);
  }

  /**
   * v6.6: the one-shot marker separating "first launch after install" from
   * every later launch. Everything gated on it must run exactly once per data
   * directory, because re-running it later would silently overwrite a choice
   * the user made by hand.
   */
  const FIRST_RUN_MARKER_KEY = 'appDefaultsInitialized';

  async function isFirstRun() {
    if (!userSettingsStorage.value) {
      return false;
    }

    return !(await userSettingsStorage.value.get(FIRST_RUN_MARKER_KEY));
  }

  /**
   * First launch only, and only when there is no stored language yet.
   *
   * The second condition is what protects users upgrading from an older build:
   * the language they already picked is an explicit choice, so it outranks the
   * system locale. Runs before `initLanguage()`, which is what actually applies
   * `userSettings.language` to the running i18n instance.
   */
  async function applyFirstRunLanguage() {
    if (!await isFirstRun()) {
      return;
    }

    // An upgrade carries a stored language forward. Respect it.
    if (await userSettingsStorage.value?.get('language')) {
      return;
    }

    try {
      const appLocale = resolveAppLocaleFromSystem(await locale());
      const language = getLanguage(appLocale);

      if (language) {
        userSettings.value.language = language;
        await setUserSettingsStorage('language', language);
      }
    }
    catch (error) {
      // Detection must never break startup; the English default stays in place.
      console.error('[UserSettings] System locale detection failed:', error);
    }
  }

  /**
   * First launch only: register as the Windows default file manager.
   *
   * Deliberately kept out of the pre-`initLanguage` path — writing shell
   * registry keys is much slower than reading the system locale, and there is
   * no reason to make the first paint wait on it. Also writes the one-shot
   * marker, which is why it must run after {@link applyFirstRunLanguage}.
   */
  async function applyFirstRunDefaults() {
    if (!await isFirstRun()) {
      return;
    }

    try {
      const available = await invoke<boolean>('default_file_manager_available');

      if (canUseDefaultFileManager(platform(), available) && !await isDefaultFileManager()) {
        await setDefaultFileManager(true);
      }
    }
    catch (error) {
      console.error('[UserSettings] Failed to register as default file manager:', error);
    }

    // Written last and unconditionally: even a failed claim must not make the
    // next launch retry the whole thing.
    await setUserSettingsStorage(FIRST_RUN_MARKER_KEY, true);
  }

  function initTheme() {
    setTheme(userSettings.value.theme);
  }

  function setThemeTransitionOrigin(origin: ThemeTransitionOrigin | null) {
    themeTransitionOrigin.value = origin;
  }

  function initLanguage() {
    i18n.global.locale.value = userSettings.value.language.locale as typeof i18n.global.locale.value;
    applyTextDirection(userSettings.value.language.locale);
  }

  async function initZoom() {
    const webview = getCurrentWebview();
    const zoomLevel = userSettings.value.UIZoomLevel ?? 1.0;
    await webview.setZoom(zoomLevel);
  }

  async function toggleInfoPanel() {
    // FORK-MODIFICATION 2026-11-29: 移植上游 #577 —— 改走 set()，
    // 这样「写盘 + 广播到其它窗口」只走一条路径。
    await set('navigator.infoPanel.show', !userSettings.value.navigator.infoPanel.show);
  }

  function applySettingValue(key: string, value: unknown) {
    const keys = key.split('.');
    let current: Record<string, unknown> = userSettings.value as Record<string, unknown>;

    for (let keyIndex = 0; keyIndex < keys.length - 1; keyIndex++) {
      current = current[keys[keyIndex]] as Record<string, unknown>;
    }

    current[keys[keys.length - 1]] = value;
  }

  async function set<P extends UserSettingsPath>(key: P, value: UserSettingsValue<P>) {
    applySettingValue(key, value);

    if (key === 'theme') {
      await broadcastThemeChange(value as Theme);
    }

    if (key === 'navigator.infoPanel.show') {
      await broadcastInfoPanelShowChange(value as boolean);
    }

    await setUserSettingsStorage(key, value);
  }

  /**
   * 导入设置：把一份扁平点号键的设置集合按**白名单**过滤后写进内存与盘上。
   *
   * 为什么不复用 `setMany`：`setMany` 不做白名单判断，`applySettingValue`
   * 会照着键一路造出嵌套结构 —— 导入一份坏文件就能把内存里的设置改成任意形状。
   * 这里必须先过 `allowedUserSettingsStorageKeys`，再落盘。
   *
   * `__schemaVersion` 是存储格式的版本、不是用户设置，两端都不搬。
   */
  async function importUserSettingsEntries(entries: Record<string, unknown>) {
    if (!userSettingsStorage.value) {
      throw new Error('userSettingsStorageNotReady');
    }

    const accepted = new Map<string, unknown>();

    for (const [key, value] of Object.entries(entries)) {
      if (key === USER_SETTINGS_SCHEMA_VERSION_KEY) {
        continue;
      }

      const normalizedKey = normalizeStorageKeyToMemory(key);

      if (!allowedUserSettingsStorageKeys.value.has(normalizedKey)) {
        continue;
      }

      accepted.set(key, value);
    }

    applyUserSettingsEntries(accepted);

    for (const [key, value] of accepted) {
      await userSettingsStorage.value.set(key, value);
    }

    await userSettingsStorage.value.save();

    if (accepted.has('theme')) {
      await broadcastThemeChange(userSettings.value.theme);
    }
  }

  async function setMany(entries: Array<{
    key: UserSettingsPath;
    value: unknown;
  }>) {
    if (entries.length === 0) {
      return;
    }

    for (const entry of entries) {
      applySettingValue(entry.key, entry.value);

      if (entry.key === 'theme') {
        await broadcastThemeChange(entry.value as Theme);
      }

      if (entry.key === 'navigator.infoPanel.show' && typeof entry.value === 'boolean') {
        await broadcastInfoPanelShowChange(entry.value);
      }
    }

    if (!userSettingsStorage.value) {
      return;
    }

    for (const entry of entries) {
      await userSettingsStorage.value.set(entry.key, entry.value);
    }

    await userSettingsStorage.value.save();
  }

  let folderSettingsWriteQueue: Promise<void> = Promise.resolve();

  async function updateFolderSettings(
    mutator: (currentMap: StoredNavigatorFolderSettingsMap) => StoredNavigatorFolderSettingsMap | null,
  ) {
    const run = folderSettingsWriteQueue.then(async () => {
      const nextMap = mutator(getStoredNavigatorFolderSettingsMap(userSettings.value.navigator));

      if (!nextMap) {
        return;
      }

      await set('navigator.folderSettings', nextMap as NavigatorFolderSettingsMap);
    });

    folderSettingsWriteQueue = run.then(() => undefined, () => undefined);
    await run;
  }

  async function handlePathRenamed(oldPath: string, newPath: string) {
    await updateFolderSettings(currentMap => (
      remapNavigatorFolderSettingsPaths(currentMap, oldPath, newPath)
    ));
  }

  async function handlePathsDeleted(deletedPaths: string[]) {
    await updateFolderSettings(currentMap => (
      removeNavigatorFolderSettingsPaths(currentMap, deletedPaths)
    ));
  }

  /**
   * 记一次「一批条目被搬走了」。
   *
   * FORK-MODIFICATION 2026-11-29（移植上游 f5834c2b）：复用 `handlePathRenamed`
   * —— 目录设置按**比较键**存（Windows 上小写），重映射那边已经归一化过了。
   */
  async function handlePathsMoved(movedPaths: MovedPathPair[]) {
    for (const movedPath of movedPaths) {
      await handlePathRenamed(movedPath.from, movedPath.to);
    }
  }

  /**
   * 拍下「这些路径下面记着的目录设置」。
   *
   * FORK-MODIFICATION 2026-11-29（移植上游 f5834c2b）：删除会清掉这些设置，
   * 撤销时要把它们放回去 —— 所以必须在**删除之前**拍。
   */
  function getFolderSettingsUnderPaths(paths: string[]): StoredNavigatorFolderSettingsMap {
    const currentMap = getStoredNavigatorFolderSettingsMap(userSettings.value.navigator);
    const remainingMap = removeNavigatorFolderSettingsPaths(currentMap, paths) ?? currentMap;

    return Object.fromEntries(
      Object.entries(currentMap).filter(([path]) => !(path in remainingMap)),
    );
  }

  /**
   * 把拍下来的目录设置放回去（撤销「移到回收站」时用）。
   *
   * 现存的设置优先 —— 恢复的是「被删掉的那部分」，不是覆盖用户后来的改动。
   */
  async function restoreFolderSettings(folderSettings: StoredNavigatorFolderSettingsMap) {
    if (Object.keys(folderSettings).length === 0) {
      return;
    }

    await updateFolderSettings(currentMap => ({
      ...folderSettings,
      ...currentMap,
    }));
  }

  function hydrateUserSettingsFromBootstrap(bootstrapFile?: StartupStorageFileBootstrap): boolean {
    if (!canUseStartupStorageFastPath(bootstrapFile, USER_SETTINGS_SCHEMA_VERSION)) {
      return false;
    }

    const bootstrapRecord = getStartupStorageRecord(bootstrapFile);

    if (bootstrapRecord) {
      applyUserSettingsEntries(Object.entries(bootstrapRecord));
    }

    return true;
  }

  async function init(bootstrapFile?: StartupStorageFileBootstrap) {
    const resolvedBootstrapFile = bootstrapFile ?? await getStartupStorageFile('userSettings');
    await initUserSettings();
    const loadedFromBootstrap = hydrateUserSettingsFromBootstrap(resolvedBootstrapFile);

    if (!loadedFromBootstrap && userSettingsStorage.value) {
      try {
        await migrateUserSettingsStorage(userSettingsStorage.value);
      }
      catch (error) {
        console.error('[UserSettings] Migration failed, loading with current storage state:', error);
      }
    }

    if (!loadedFromBootstrap) {
      await loadUserSettings();
    }

    initTheme();
    themeTransitionsEnabled.value = true;
    await ensureThemeChangeListener();
    await ensureInfoPanelShowChangeListener();
    // Must precede initLanguage(): that call is what pushes
    // userSettings.language into the running i18n instance.
    await applyFirstRunLanguage();
    initLanguage();
    await initZoom();
    // Last, because it mutates shell registry state and is the slowest step.
    await applyFirstRunDefaults();
  }

  return {
    userSettings,
    userSettingsDefault,
    defaultFontFamily,
    fontSizeOffset,
    init,
    set,
    setMany,
    // FORK-MODIFICATION: 批次 58 —— 「导入设置」用：按白名单过滤后整体写入。
    importUserSettingsEntries,
    updateFolderSettings,
    setUserSettingsStorage,
    setLanguage,
    setThemeTransitionOrigin,
    toggleInfoPanel,
    handlePathRenamed,
    handlePathsDeleted,
    handlePathsMoved,
    getFolderSettingsUnderPaths,
    restoreFolderSettings,
  };
});
