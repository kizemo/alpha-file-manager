<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<script setup lang="ts">
import { Button } from '@/components/ui/button';
import { useSettingsStore } from '@/stores/runtime/settings';
import { SETTINGS_CATEGORY_QUERY_KEY } from '@/modules/settings/utils/settings-category-query';
import { useRoute, useRouter } from 'vue-router';
import { computed } from 'vue';

type Props = {
  name: string;
  label: string;
};

const props = defineProps<Props>();
const settingsStore = useSettingsStore();
const route = useRoute();
const router = useRouter();

const isActive = computed(() => settingsStore.currentTab === props.name);
const variant = computed(() => isActive.value ? 'secondary' : 'ghost');

function handleClick() {
  settingsStore.setCurrentTab(props.name);

  // FORK-MODIFICATION 2026-12-03：手动切分类时把深链参数从地址栏去掉，
  // 否则刷新页面会被旧参数拉回上一个深链分类。
  if (route.query[SETTINGS_CATEGORY_QUERY_KEY]) {
    const query = Object.fromEntries(
      Object.entries(route.query).filter(([key]) => key !== SETTINGS_CATEGORY_QUERY_KEY),
    );

    void router.replace({
      name: 'settings',
      query,
    });
  }
}
</script>

<template>
  <Button
    :variant="variant"
    size="sm"
    class="settings-nav-item"
    :class="{ 'settings-nav-item--active': isActive }"
    @click="handleClick"
  >
    {{ props.label }}
  </Button>
</template>

<style scoped>
.settings-nav-item {
  width: 100%;
  justify-content: flex-start;
  text-align: left;
}

.settings-nav-item--active {
  font-weight: 600;
}
</style>
