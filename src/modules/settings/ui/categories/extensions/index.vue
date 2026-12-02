<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!-- FORK-MODIFICATION 2026-12-03：扩展功能并入设置页「拓展功能」分类。
     主区域是扩展管理本体（市场 / 已安装 / 依赖），原来的扩展配置项与市场源配置
     收进下方一个可折叠的「扩展配置」区，两块配置并排成响应式网格。 -->

<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { ChevronDownIcon, ChevronRightIcon } from '@lucide/vue';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import ExtensionsManager from '@/modules/extensions/components/extensions-manager.vue';
import ExtensionsList from './extensions-list.vue';
import MarketSources from './market-sources.vue';
import { resetSettingsItemStaggerIndex } from '@/utils/settings-item-stagger';

const { t } = useI18n();

// 配置区默认收起：主区域（市场 / 已安装 / 依赖）是这个分类的主体，
// 配置项与市场源是次要内容，收起后一屏就能看到分类标题和页签条。
const isConfigSectionOpen = ref(false);

resetSettingsItemStaggerIndex();
</script>

<template>
  <div class="settings-category extensions-category">
    <section class="extensions-category__manager">
      <!--
        FORK-MODIFICATION 2026-12-03：标题不在这儿再写一遍。
        设置页外壳已经渲染了分类标题（那一行「拓展功能」），
        这里再放一个 `pages.extensions`（「扩展功能」）会让同一屏
        出现两个几乎一样的标题。下面只留一句说明。
      -->
      <header class="extensions-category__manager-header">
        <p class="extensions-category__manager-subtitle">
          {{ t('extensions.subtitle') }}
        </p>
      </header>

      <ExtensionsManager />
    </section>

    <Collapsible
      v-model:open="isConfigSectionOpen"
      class="extensions-category__config"
    >
      <CollapsibleTrigger>
        <button
          type="button"
          class="extensions-category__config-trigger"
        >
          <ChevronDownIcon
            v-if="isConfigSectionOpen"
            :size="14"
            class="extensions-category__config-chevron"
          />
          <ChevronRightIcon
            v-else
            :size="14"
            class="extensions-category__config-chevron"
          />
          <span class="extensions-category__config-title">
            {{ t('extensions.settings.title') }}
          </span>
        </button>
      </CollapsibleTrigger>

      <CollapsibleContent class="extensions-category__config-content">
        <div class="extensions-category__config-grid">
          <ExtensionsList />
          <MarketSources />
        </div>
      </CollapsibleContent>
    </Collapsible>
  </div>
</template>

<style scoped>
.extensions-category {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 1.5rem;
}

.extensions-category__manager {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 1rem;
}

.extensions-category__manager-header {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.25rem;
}

.extensions-category__manager-subtitle {
  margin: 0;
  color: hsl(var(--muted-foreground));
  font-size: 0.875rem;
}

.extensions-category__config {
  display: flex;
  min-width: 0;
  flex-direction: column;
  padding-top: 0.75rem;
  border-top: 1px solid hsl(var(--border-subtle));
  gap: 0.75rem;
}

.extensions-category__config-trigger {
  display: flex;
  width: 100%;
  align-items: center;
  padding: 0.25rem 0;
  border-radius: var(--radius-sm);
  color: hsl(var(--foreground));
  font-size: 0.875rem;
  font-weight: 600;
  gap: 6px;
  text-align: left;
}

.extensions-category__config-trigger:hover {
  background-color: hsl(var(--state-hover));
}

.extensions-category__config-chevron {
  flex-shrink: 0;
  color: hsl(var(--muted-foreground));
}

.extensions-category__config-title {
  min-width: 0;
}

.extensions-category__config-content {
  overflow: hidden;
}

.extensions-category__config-grid {
  display: grid;
  min-width: 0;
  align-items: start;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
}
</style>
