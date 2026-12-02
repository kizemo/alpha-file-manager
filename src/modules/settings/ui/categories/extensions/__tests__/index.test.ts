// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// FORK-MODIFICATION 2026-12-03：回归测试。
// 背景：扩展功能并入设置页「拓展功能」分类后，原独立页面的主体提成
// `extensions-manager.vue`，由这个分类承载；原来的扩展配置项与市场源配置
// 收进下方一个默认收起的「扩展配置」区。
// 本测试锁定合并后的版式结构：主区是扩展管理，配置区默认收起且内含两块配置。

import { mount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/modules/extensions/components/extensions-manager.vue', () => ({
  default: {
    name: 'ExtensionsManagerStub',
    template: '<div class="extensions-manager-stub" />',
  },
}));

vi.mock('@/modules/settings/ui/categories/extensions/extensions-list.vue', () => ({
  default: {
    name: 'ExtensionsListStub',
    template: '<div class="extensions-list-stub" />',
  },
}));

vi.mock('@/modules/settings/ui/categories/extensions/market-sources.vue', () => ({
  default: {
    name: 'MarketSourcesStub',
    template: '<div class="market-sources-stub" />',
  },
}));

import ExtensionsCategory from '@/modules/settings/ui/categories/extensions/index.vue';

const i18n = createI18n({
  legacy: false,
  locale: 'en',
  messages: {
    en: {
      pages: { extensions: 'Extensions' },
      extensions: {
        subtitle: 'Install and manage extensions',
        settings: { title: 'Extension settings' },
      },
    },
  },
});

function mountCategory() {
  return mount(ExtensionsCategory, {
    global: {
      plugins: [i18n],
    },
  });
}

describe('设置页「拓展功能」分类', () => {
  it('主区域承载扩展管理本体', () => {
    const wrapper = mountCategory();

    expect(wrapper.find('.extensions-category').exists()).toBe(true);
    expect(wrapper.find('.extensions-manager-stub').exists()).toBe(true);
  });

  it('扩展配置区默认收起，展开后是配置项与市场源两块', async () => {
    const wrapper = mountCategory();

    expect(wrapper.find('.extensions-list-stub').exists()).toBe(false);
    expect(wrapper.find('.market-sources-stub').exists()).toBe(false);

    await wrapper.find('.extensions-category__config-trigger').trigger('click');

    expect(wrapper.find('.extensions-list-stub').exists()).toBe(true);
    expect(wrapper.find('.market-sources-stub').exists()).toBe(true);
  });
});
