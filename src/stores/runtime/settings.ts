// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import { defineStore } from 'pinia';
import {
  ref,
  computed,
  shallowRef,
  markRaw,
  type Component,
} from 'vue';
import { i18n } from '@/localization';
import { formatKeybindingKeys } from '@/modules/extensions/api';
import { useUserSettingsStore } from '@/stores/storage/user-settings';
import { usePlatformStore } from '@/stores/runtime/platform';
import {
  formatShortcutKeys,
  useShortcutsStore,
} from '@/stores/runtime/shortcuts';
import { useGlobalShortcutsStore } from '@/stores/runtime/global-shortcuts';
import { useExtensionsStore } from '@/stores/runtime/extensions';
import {
  filterSettingsSections,
  shortcutSearchItemMatches,
} from '@/modules/settings/utils/settings-search';

export interface SettingsSection {
  key: string;
  titleKey: string;
  tags: string;
  component: Component;
  category: string;
}

export interface SettingsTab {
  name: string;
  labelKey: string;
}

const settingsTabs: SettingsTab[] = [
  {
    name: 'general',
    labelKey: 'settingsTabs.general',
  },
  {
    name: 'appearance',
    labelKey: 'settingsTabs.uiAppearance',
  },
  {
    name: 'shortcuts',
    labelKey: 'settingsTabs.shortcuts',
  },
  {
    name: 'tabs',
    labelKey: 'settingsTabs.tabsWorkspaces',
  },
  {
    name: 'search',
    labelKey: 'settingsTabs.search',
  },
  {
    name: 'storage',
    labelKey: 'settingsTabs.dataStorage',
  },
  {
    name: 'remote',
    labelKey: 'settingsTabs.remote',
  },
  {
    name: 'extensions',
    labelKey: 'settingsTabs.extensions',
  },
  {
    name: 'stats',
    labelKey: 'settingsTabs.stats',
  },
  {
    name: 'experimental',
    labelKey: 'settingsTabs.experimental',
  },
  {
    name: 'about',
    labelKey: 'settingsTabs.about',
  },
];

function normalizeSettingsTabName(tabName: string): string {
  return settingsTabs.some(tab => tab.name === tabName) ? tabName : 'general';
}

/**
 * FORK-MODIFICATION 2026-11-08：初始化后判定「当前页签是否仍然可用」。
 *
 * 判据必须是「导航页签列表（tabs）」，不能是「可搜索小节列表（sections）」：
 * 「远程」分类是整页分类（由 settings/ui/view.vue 的 categoryComponentMap 渲染），
 * 它在 allSections 里**没有**任何 category === 'remote' 的小节；
 * 用 sections 判定会把合法的 currentTab === 'remote' 误回落成 'general'，
 * 导致首页「网盘 / 远程连接」入口跳转后落在「常规」页。
 */
export function resolveSettingsTabAfterInit(
  tabName: string,
  availableTabNames: string[],
): string {
  return availableTabNames.includes(tabName) ? tabName : 'general';
}

function getExtensionCommandSearchTitles(extensionId: string, commandId: string): string[] {
  const extensionsStore = useExtensionsStore();
  const titles = [commandId];
  const command = extensionsStore.commands.find(registeredCommand => registeredCommand.command.id === commandId);

  if (command?.command.title) {
    titles.push(command.command.title);
  }

  const contextMenuItem = extensionsStore.contextMenuItems.find(
    item => item.extensionId === extensionId && item.item.id === commandId,
  );

  if (contextMenuItem?.item.title) {
    titles.push(contextMenuItem.item.title);
  }

  return titles;
}

function shortcutsSectionMatchesSearch(searchTerm: string): boolean {
  const shortcutsStore = useShortcutsStore();
  const globalShortcutsStore = useGlobalShortcutsStore();
  const extensionsStore = useExtensionsStore();

  const appShortcutMatches = shortcutsStore.definitions.some(definition =>
    shortcutSearchItemMatches({
      labelKey: definition.labelKey,
      combinations: [shortcutsStore.getShortcutBindingLabel(definition)],
    }, searchTerm),
  );

  if (appShortcutMatches) {
    return true;
  }

  const globalShortcutMatches = globalShortcutsStore.definitions.some(definition =>
    shortcutSearchItemMatches({
      labelKey: definition.labelKey,
      combinations: [globalShortcutsStore.getShortcutLabel(definition.id)],
    }, searchTerm),
  );

  if (globalShortcutMatches) {
    return true;
  }

  const extensionLocalMatches = extensionsStore.keybindings.some(keybinding =>
    shortcutSearchItemMatches({
      titles: getExtensionCommandSearchTitles(keybinding.extensionId, keybinding.commandId),
      combinations: [
        formatKeybindingKeys(keybinding.keys),
        formatShortcutKeys(keybinding.keys),
      ],
    }, searchTerm),
  );

  if (extensionLocalMatches) {
    return true;
  }

  return globalShortcutsStore.extensionDefinitions.some(shortcut =>
    shortcutSearchItemMatches({
      titles: [shortcut.commandTitle],
      combinations: [
        formatKeybindingKeys(shortcut.keys),
        formatShortcutKeys(shortcut.keys),
      ],
    }, searchTerm),
  );
}

export const useSettingsStore = defineStore('settings', () => {
  const userSettingsStore = useUserSettingsStore();
  const platformStore = usePlatformStore();

  // FORK-MODIFICATION 2026-12-03：深链分类覆盖。
  //
  // 扩展功能并入设置页「拓展功能」分类后，旧地址 `/extensions` 改成重定向到
  // `/settings?settingsCategory=extensions`，设置页据此选中对应分类。
  // 这个覆盖值只在内存里（不落盘）：它表达的是「这一次通过深链进入」，
  // 用户一旦手动切分类（setCurrentTab）就立刻让位给用户的选择。
  const routeCategory = ref<string | null>(null);

  const currentTab = computed({
    get: () => {
      const override = routeCategory.value;

      if (override && settingsTabs.some(tab => tab.name === override)) {
        return override;
      }

      return normalizeSettingsTabName(userSettingsStore.userSettings.settingsCurrentTab);
    },
    set: (value: string) => {
      // 用户手动切分类 → 深链覆盖失效。
      routeCategory.value = null;
      persistCurrentTab(value);
    },
  });

  const search = ref<string>('');
  const allSections = shallowRef<SettingsSection[]>([]);
  const isInitialized = ref(false);

  const sections = computed(() => allSections.value.filter(
    section => section.key !== 'defaultFileManager' || platformStore.isWindows,
  ));
  const tabs = computed(() =>
    settingsTabs
      .filter(tab =>
        tab.name !== 'experimental'
        || sections.value.some(section => section.category === 'experimental'),
      )
      .map(tab => ({
        name: tab.name,
        label: i18n.global.t(tab.labelKey),
      })),
  );

  async function init() {
    if (isInitialized.value) return;

    const [
      { default: LanguageSection },
      { default: DateTimeSection },
      { default: WindowScalingSection },
      { default: WhatsNewSection },
      { default: StartupSection },
      { default: StartupPageSection },
      { default: PerformanceSection },
      { default: FileViewSection },
      { default: DefaultTerminalSection },
      { default: ThemeSection },
      { default: HomePageMediaBannerSection },
      { default: DriveCardSection },
      { default: VisualEffectsSection },
      { default: VisualFiltersSection },
      { default: SystemIconsSection },
      { default: ShowHiddenItemsSection },
      { default: FontsSection },
      { default: DropdownFocusSection },
      { default: QuickAccessHoverSection },
      { default: TooltipsSection },
      { default: ClipboardSection },
      { default: InfoPanelSection },
      { default: GlobalSearchSection },
      { default: ShortcutsSection },
      { default: UserDataSection },
      { default: DriveDetectionSection },
      { default: AutoplaySection },
      { default: AppUpdatesSection },
      { default: LastTabCloseBehaviorSection },
      { default: DefaultDirectorySection },
      { default: TabAppearanceSection },
      { default: ExtensionsListSection },
      { default: DefaultFileManagerSection },
      { default: ThumbnailCacheSection },
      { default: SettingsTransferSection },
      { default: McpServerSection },
      { default: AboutInfoSection },
    ] = await Promise.all([
      import('@/modules/settings/ui/categories/general/language.vue'),
      import('@/modules/settings/ui/categories/general/date-time.vue'),
      import('@/modules/settings/ui/categories/general/window-scaling.vue'),
      import('@/modules/settings/ui/categories/about/whats-new.vue'),
      import('@/modules/settings/ui/categories/general/startup.vue'),
      import('@/modules/settings/ui/categories/general/startup-page.vue'),
      import('@/modules/settings/ui/categories/general/performance.vue'),
      import('@/modules/settings/ui/categories/general/file-view.vue'),
      import('@/modules/settings/ui/categories/general/default-terminal.vue'),
      import('@/modules/settings/ui/categories/appearance/theme.vue'),
      import('@/modules/settings/ui/categories/appearance/home-page-media-banner.vue'),
      import('@/modules/settings/ui/categories/appearance/drive-card.vue'),
      import('@/modules/settings/ui/categories/appearance/visual-effects.vue'),
      import('@/modules/settings/ui/categories/appearance/visual-filters.vue'),
      import('@/modules/settings/ui/categories/appearance/system-icons.vue'),
      import('@/modules/settings/ui/categories/appearance/show-hidden-items.vue'),
      import('@/modules/settings/ui/categories/appearance/fonts.vue'),
      import('@/modules/settings/ui/categories/appearance/dropdown-focus.vue'),
      import('@/modules/settings/ui/categories/appearance/quick-access-hover.vue'),
      import('@/modules/settings/ui/categories/appearance/tooltips.vue'),
      import('@/modules/settings/ui/categories/appearance/clipboard.vue'),
      import('@/modules/settings/ui/categories/appearance/info-panel.vue'),
      import('@/modules/settings/ui/categories/search/global-search.vue'),
      import('@/modules/settings/ui/categories/shortcuts/shortcuts.vue'),
      import('@/modules/settings/ui/categories/stats/user-data.vue'),
      import('@/modules/settings/ui/categories/storage/drive-detection.vue'),
      import('@/modules/settings/ui/categories/storage/autoplay.vue'),
      import('@/modules/settings/ui/categories/general/app-updates.vue'),
      import('@/modules/settings/ui/categories/tabs/last-tab-close-behavior.vue'),
      import('@/modules/settings/ui/categories/tabs/default-directory.vue'),
      import('@/modules/settings/ui/categories/tabs/tab-appearance.vue'),
      import('@/modules/settings/ui/categories/extensions/extensions-list.vue'),
      import('@/modules/settings/ui/categories/experimental/default-file-manager.vue'),
      import('@/modules/settings/ui/categories/storage/thumbnail-cache.vue'),
      import('@/modules/settings/ui/categories/storage/settings-transfer.vue'),
      import('@/modules/settings/ui/categories/experimental/mcp-server.vue'),
      import('@/modules/settings/ui/categories/about/about.vue'),
    ]);

    allSections.value = [
      {
        key: 'language',
        titleKey: 'language.language',
        tags: 'settingsTags.language',
        component: markRaw(LanguageSection),
        category: 'general',
      },
      {
        key: 'uiScaling',
        titleKey: 'settings.general.windowScaling',
        tags: 'settingsTags.uiScaling',
        component: markRaw(WindowScalingSection),
        category: 'general',
      },
      {
        key: 'startup',
        titleKey: 'settings.general.startupBehavior',
        tags: 'settingsTags.autostart',
        component: markRaw(StartupSection),
        category: 'general',
      },
      {
        key: 'startupPage',
        titleKey: 'settings.general.startupPage.title',
        tags: 'settingsTags.startupPage',
        component: markRaw(StartupPageSection),
        category: 'general',
      },
      {
        key: 'performance',
        titleKey: 'settings.general.performance.title',
        tags: 'settingsTags.performance',
        component: markRaw(PerformanceSection),
        category: 'general',
      },
      {
        key: 'fileView',
        titleKey: 'settings.general.fileView.title',
        tags: 'settingsTags.fileView',
        component: markRaw(FileViewSection),
        category: 'general',
      },
      // 上游 #578（a7e7d05a）：可选默认终端设置区段。
      {
        key: 'defaultTerminal',
        titleKey: 'settings.general.defaultTerminal.title',
        tags: 'settingsTags.defaultTerminal',
        component: markRaw(DefaultTerminalSection),
        category: 'general',
      },
      {
        key: 'dateTime',
        titleKey: 'settings.dateTime.dateTime',
        tags: 'settingsTags.dateTime',
        component: markRaw(DateTimeSection),
        category: 'general',
      },
      {
        key: 'theme',
        titleKey: 'settings.homeBannerEffects.theme.title',
        tags: 'settingsTags.theme',
        component: markRaw(ThemeSection),
        category: 'appearance',
      },
      {
        key: 'systemIcons',
        titleKey: 'settings.navigator.systemIcons',
        tags: 'settingsTags.systemIcons',
        component: markRaw(SystemIconsSection),
        category: 'appearance',
      },
      {
        key: 'homePageMediaBanner',
        titleKey: 'settings.homePageMediaBanner.title',
        tags: 'settingsTags.homePageMediaBanner',
        component: markRaw(HomePageMediaBannerSection),
        category: 'appearance',
      },
      {
        key: 'visualEffects',
        titleKey: 'settings.visualEffects.title',
        tags: 'settingsTags.visualEffects',
        component: markRaw(VisualEffectsSection),
        category: 'appearance',
      },
      {
        key: 'visualFilters',
        titleKey: 'settings.visualFilters.title',
        tags: 'settingsTags.visualFilters',
        component: markRaw(VisualFiltersSection),
        category: 'appearance',
      },
      {
        key: 'driveCard',
        titleKey: 'settings.uiElements.showDriveSpaceIndicator',
        tags: 'settingsTags.driveCard',
        component: markRaw(DriveCardSection),
        category: 'appearance',
      },
      {
        key: 'showHiddenItems',
        titleKey: 'filter.showHiddenItems',
        tags: 'settingsTags.navigator',
        component: markRaw(ShowHiddenItemsSection),
        category: 'appearance',
      },
      {
        key: 'fonts',
        titleKey: 'settings.fonts.fonts',
        tags: 'settingsTags.fonts',
        component: markRaw(FontsSection),
        category: 'appearance',
      },
      {
        key: 'dropdownFocus',
        titleKey: 'settings.uiElements.preventDropdownCloseFocusReturn',
        tags: 'settingsTags.uiElements',
        component: markRaw(DropdownFocusSection),
        category: 'appearance',
      },
      {
        key: 'quickAccessHover',
        titleKey: 'settings.uiElements.quickAccessOnHover',
        tags: 'settingsTags.quickAccess',
        component: markRaw(QuickAccessHoverSection),
        category: 'appearance',
      },
      {
        key: 'tooltips',
        titleKey: 'settings.tooltips.title',
        tags: 'settingsTags.tooltips',
        component: markRaw(TooltipsSection),
        category: 'appearance',
      },
      {
        key: 'clipboard',
        titleKey: 'settings.clipboard.title',
        tags: 'settingsTags.clipboard',
        component: markRaw(ClipboardSection),
        category: 'appearance',
      },
      {
        key: 'infoPanel',
        titleKey: 'settings.infoPanel.title',
        tags: 'settingsTags.infoPanelPreview',
        component: markRaw(InfoPanelSection),
        category: 'appearance',
      },
      {
        key: 'globalSearch',
        titleKey: 'settings.globalSearch.title',
        tags: 'settingsTags.globalSearch',
        component: markRaw(GlobalSearchSection),
        category: 'search',
      },
      {
        key: 'shortcuts',
        titleKey: 'settingsTabs.shortcuts',
        tags: 'settingsTags.shortcuts',
        component: markRaw(ShortcutsSection),
        category: 'shortcuts',
      },
      {
        key: 'lastTabCloseBehavior',
        titleKey: 'settings.tabs.lastTabCloseBehavior.title',
        tags: 'settingsTags.tabsWorkspaces',
        component: markRaw(LastTabCloseBehaviorSection),
        category: 'tabs',
      },
      {
        key: 'defaultDirectory',
        titleKey: 'settings.tabs.defaultDirectory.title',
        tags: 'settingsTags.defaultDirectory',
        component: markRaw(DefaultDirectorySection),
        category: 'tabs',
      },
      {
        key: 'tabAppearance',
        titleKey: 'settings.tabs.tabAppearance.title',
        tags: 'settingsTags.tabAppearance',
        component: markRaw(TabAppearanceSection),
        category: 'tabs',
      },
      {
        key: 'userData',
        titleKey: 'settings.stats.title',
        tags: 'settingsTags.stats',
        component: markRaw(UserDataSection),
        category: 'stats',
      },
      {
        key: 'driveDetection',
        titleKey: 'settings.drives.driveDetection',
        tags: 'settingsTags.driveDetection',
        component: markRaw(DriveDetectionSection),
        category: 'storage',
      },
      {
        key: 'autoplay',
        titleKey: 'settings.drives.autoplaySettings',
        tags: 'settingsTags.autoplay',
        component: markRaw(AutoplaySection),
        category: 'storage',
      },
      {
        key: 'extensionSettings',
        titleKey: 'extensions.settings.title',
        tags: 'settingsTags.extensions',
        component: markRaw(ExtensionsListSection),
        category: 'extensions',
      },
      {
        key: 'defaultFileManager',
        titleKey: 'settings.experimental.defaultFileManager.title',
        tags: 'settingsTags.experimental',
        component: markRaw(DefaultFileManagerSection),
        category: 'experimental',
      },
      {
        key: 'thumbnailCache',
        titleKey: 'settings.storage.thumbnailCache.title',
        tags: 'settingsTags.thumbnailCache',
        component: markRaw(ThumbnailCacheSection),
        category: 'storage',
      },
      // FORK-MODIFICATION: 批次 58 —— 「导出设置 / 导入设置」。
      // 放在「存储」分类：它管的就是设置与用户数据本身。
      {
        key: 'settingsTransfer',
        titleKey: 'settings.storage.settingsTransfer.title',
        tags: 'settingsTags.settingsTransfer',
        component: markRaw(SettingsTransferSection),
        category: 'storage',
      },
      {
        key: 'mcpServer',
        titleKey: 'settings.experimental.mcp.title',
        tags: 'settingsTags.experimental',
        component: markRaw(McpServerSection),
        category: 'experimental',
      },
      {
        key: 'aboutInfo',
        titleKey: 'settings.about.title',
        tags: 'settingsTags.about',
        component: markRaw(AboutInfoSection),
        category: 'about',
      },
      // FORK-MODIFICATION 2026-11-02：「新功能」条目从「常规」页迁到「关于」页。
      // 它本来就是关于版本与更新的内容，放在「关于」页比放在「常规」页更贴合语义；
      // 条目本身（标题、说明、「查看更新日志」按钮、启动时是否自动弹出的开关）保持不变，
      // 只是归属的分类变了 —— 搜索索引按 titleKey / tags 跨语言匹配、与分类无关，
      // 因此在设置页搜「新功能 / 更新日志 / whats new」依然能命中这一条。
      {
        key: 'whatsNew',
        titleKey: 'changelog.settingsTitle',
        tags: 'settingsTags.whatsNew',
        component: markRaw(WhatsNewSection),
        category: 'about',
      },
      ...(platformStore.appUpdatesManagedExternally
        ? []
        : [
            {
              key: 'appUpdates',
              titleKey: 'appUpdates',
              tags: 'settingsTags.updates',
              component: markRaw(AppUpdatesSection),
              category: 'about',
            },
          ]),
    ];

    const normalizedStoredTab = normalizeSettingsTabName(userSettingsStore.userSettings.settingsCurrentTab);

    // FORK-MODIFICATION 2026-12-03：init() 用 persistCurrentTab 而不是 setCurrentTab。
    // setCurrentTab 会清掉深链覆盖（routeCategory），那样 `/extensions` 重定向进来的
    // 分类会在磁盘设置异步加载完成后被回落掉；init() 只做归一化，不该覆盖用户的选择。
    if (normalizedStoredTab !== userSettingsStore.userSettings.settingsCurrentTab) {
      persistCurrentTab(normalizedStoredTab);
    }

    // FORK-MODIFICATION 2026-11-08：判据换成导航页签列表，理由见 resolveSettingsTabAfterInit。
    const resolvedTab = resolveSettingsTabAfterInit(
      currentTab.value,
      tabs.value.map(tab => tab.name),
    );

    if (resolvedTab !== currentTab.value) {
      persistCurrentTab(resolvedTab);
    }

    isInitialized.value = true;
  }

  function getSectionsForCategory(category: string): SettingsSection[] {
    return sections.value.filter(section => section.category === category);
  }

  const filteredSections = computed(() => filterSettingsSections(
    sections.value,
    search.value,
    currentTab.value,
    {
      shortcuts: shortcutsSectionMatchesSearch,
    },
  ));

  const currentTabSections = computed(() => filteredSections.value);

  function persistCurrentTab(tab: string) {
    const normalizedValue = normalizeSettingsTabName(tab);
    userSettingsStore.userSettings.settingsCurrentTab = normalizedValue;
    userSettingsStore.setUserSettingsStorage('settingsCurrentTab', normalizedValue);
  }

  function setCurrentTab(tab: string) {
    currentTab.value = tab;
  }

  /**
   * FORK-MODIFICATION 2026-12-03：深链指定的分类（`?settingsCategory=`）。
   *
   * 覆盖值只在内存里、不落盘：它表达的是「这一次通过深链进入」。
   * 非法分类一律忽略（返回 false），避免深链把设置页带到不存在的分类上。
   */
  function setRouteCategory(category: string): boolean {
    if (!settingsTabs.some(tab => tab.name === category)) {
      return false;
    }

    routeCategory.value = category;
    return true;
  }

  function clearSearch() {
    search.value = '';
  }

  return {
    currentTab,
    tabs,
    search,
    sections,
    isInitialized,
    filteredSections,
    currentTabSections,
    routeCategory,
    init,
    getSectionsForCategory,
    setCurrentTab,
    setRouteCategory,
    clearSearch,
  };
});
