<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<script setup lang="ts">
import { computed, onMounted, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { SettingsHeader, SettingsContent, SettingsSearch, SettingsActions } from '@/modules/settings';
import { usePageLayoutScrollRestoration } from '@/composables/use-page-layout-scroll-restoration';
import { PageDefaultLayout } from '@/layouts';
import { useSettingsStore } from '@/stores/runtime/settings';
import {
  getScrollRestorationKey,
  useScrollRestorationStore,
} from '@/stores/runtime/scroll-restoration';

const { t } = useI18n();
const route = useRoute();
const settingsStore = useSettingsStore();
const scrollStore = useScrollRestorationStore();

const settingsScrollKey = computed(() => getScrollRestorationKey(
  scrollStore.getResetVersion('settings'),
  settingsStore.search ? 'search' : settingsStore.currentTab,
));
const { pageLayoutRef } = usePageLayoutScrollRestoration({
  pageKey: 'settings',
  activeTab: settingsScrollKey,
});

onMounted(() => {
  settingsStore.init();
});

watch(
  () => settingsStore.currentTab,
  (currentTab, previousTab) => {
    if (previousTab && currentTab !== previousTab) {
      scrollStore.resetScrollNamespace('settings');
    }
  },
);

// FORK-MODIFICATION 2026-12-03：深链分类。
// `/extensions` 重定向到 `/settings?settingsCategory=extensions` 之后，设置页据此
// 选中「拓展功能」分类；搜索词必须一起清掉 —— 搜索态下分类组件是不渲染的
// （settings/ui/view.vue 的 `v-if="!settingsStore.search"`）。
watch(
  () => route.query.settingsCategory,
  (category) => {
    const value = Array.isArray(category) ? category[0] : category;

    if (!value) return;

    settingsStore.clearSearch();
    settingsStore.setRouteCategory(value);
  },
  { immediate: true },
);
</script>

<template>
  <PageDefaultLayout
    ref="pageLayoutRef"
    class="settings-page"
    :title="t('pages.settings')"
  >
    <SettingsActions />
    <SettingsSearch />
    <!-- FORK-MODIFICATION 2026-10-31（r15 需求 4）：「关于」页自带头部（图标 + 应用名 + 版本 + 更新日志），
         再叠一层通用简介头会变成两个图标、两个应用名，所以这一页把通用头收起来。 -->
    <SettingsHeader
      v-if="!settingsStore.search && settingsStore.currentTab !== 'about'"
    />
    <SettingsContent />
  </PageDefaultLayout>
</template>

<style scoped>
.settings-page {
  color: hsl(var(--foreground));
}
</style>
