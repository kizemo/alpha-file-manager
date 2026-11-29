// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import {
  beforeEach, describe, expect, it, vi,
} from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ExtensionPage from '@/modules/extensions/pages/extension-page.vue';
import { EXTENSION_PAGE_CSP } from '@/modules/extensions/runtime/extension-frame-policy';

type SidebarPageRegistration = {
  extensionId: string;
  page: {
    id: string;
    url?: string;
  };
};

const {
  invokeAsExtensionMock,
  sidebarPagesMock,
} = vi.hoisted(() => ({
  invokeAsExtensionMock: vi.fn(),
  sidebarPagesMock: [] as SidebarPageRegistration[],
}));

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { fullPageId: 'test.page' } }),
}));

vi.mock('@/stores/runtime/extensions', () => ({
  useExtensionsStore: () => ({ sidebarPages: sidebarPagesMock }),
}));

vi.mock('@/modules/extensions/runtime/extension-invoke', () => ({
  invokeAsExtension: invokeAsExtensionMock,
}));

vi.mock('@/layouts', () => ({
  PageIframeLayout: { template: '<div><slot /></div>' },
}));

type SandboxInspection = {
  present: boolean;
  tokens: string[];
  opaqueOrigin: boolean;
};

/**
 * 判别「这个 iframe 到底有没有被沙箱化」。
 *
 * 只比属性字符串太弱：属性恰好等于某个常量时，删掉绑定未必让测试转红。
 * 这里读真实的 `sandbox` 属性：
 * - 属性缺失 ⇒ 根本没有沙箱；
 * - token 列表为空 ⇒ 没有施加任何限制；
 * - token 含 `allow-same-origin` ⇒ 不是 opaque origin（页面拿得到应用自身的 origin）。
 */
function inspectSandbox(iframe: Element): SandboxInspection {
  const rawValue = iframe.getAttribute('sandbox');
  const tokens = rawValue === null ? [] : rawValue.split(/\s+/).filter(Boolean);

  return {
    present: rawValue !== null,
    tokens,
    opaqueOrigin: tokens.length > 0 && !tokens.includes('allow-same-origin'),
  };
}

function hasSandboxRestriction(iframe: Element): boolean {
  const inspection = inspectSandbox(iframe);
  return inspection.present && inspection.tokens.length > 0;
}

function registerPage(url: string) {
  sidebarPagesMock.splice(0, sidebarPagesMock.length, {
    extensionId: 'test.extension',
    page: {
      id: 'test.page',
      url,
    },
  });
}

async function mountPage() {
  const wrapper = mount(ExtensionPage);
  await flushPromises();
  return wrapper;
}

describe('extension page', () => {
  beforeEach(() => {
    invokeAsExtensionMock.mockReset();
    sidebarPagesMock.splice(0, sidebarPagesMock.length);
  });

  it('reports an unsandboxed iframe so the sandbox assertions are able to go red', () => {
    const unsandboxed = document.createElement('iframe');
    const emptySandbox = document.createElement('iframe');
    emptySandbox.setAttribute('sandbox', '');

    expect(inspectSandbox(unsandboxed).present).toBe(false);
    expect(hasSandboxRestriction(unsandboxed)).toBe(false);
    expect(hasSandboxRestriction(emptySandbox)).toBe(false);
  });

  it('renders extension HTML in an opaque-origin sandbox with the page policy', async () => {
    registerPage('page.html');
    invokeAsExtensionMock.mockResolvedValue(Array.from(new TextEncoder().encode('<!DOCTYPE html><p>Hello</p>')));

    const iframe = (await mountPage()).find('iframe');

    expect(iframe.attributes('sandbox')).toBe('allow-scripts');
    expect(iframe.attributes('src')).toBeUndefined();
    expect(iframe.attributes('srcdoc')).toContain(EXTENSION_PAGE_CSP);
    expect(iframe.attributes('srcdoc')).toContain('<p>Hello</p>');

    const inspection = inspectSandbox(iframe.element);
    expect(inspection.present).toBe(true);
    expect(hasSandboxRestriction(iframe.element)).toBe(true);
    expect(inspection.tokens).toContain('allow-scripts');
    expect(inspection.opaqueOrigin).toBe(true);
  });

  it('puts the page policy as the first head element of the sandboxed document', async () => {
    registerPage('page.html');
    invokeAsExtensionMock.mockResolvedValue(Array.from(new TextEncoder().encode('<!DOCTYPE html><p>Hello</p>')));

    const iframe = (await mountPage()).find('iframe');
    const parsedPage = new DOMParser().parseFromString(iframe.attributes('srcdoc') ?? '', 'text/html');
    const policyMeta = parsedPage.head.querySelector('meta[http-equiv="Content-Security-Policy"]');

    expect(parsedPage.compatMode).toBe('CSS1Compat');
    expect(parsedPage.head.firstElementChild?.tagName).toBe('META');
    expect(policyMeta?.getAttribute('content')).toBe(EXTENSION_PAGE_CSP);
    expect(policyMeta?.getAttribute('content')).toContain('default-src \'none\'');
    expect(policyMeta?.getAttribute('content')).toContain('connect-src \'none\'');
  });

  it('shows nothing when the page file cannot be read instead of loading it from the asset protocol', async () => {
    registerPage('page.html');
    invokeAsExtensionMock.mockRejectedValue(new Error('Path is not a file'));
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const wrapper = await mountPage();

    expect(wrapper.find('iframe').exists()).toBe(false);
    expect(invokeAsExtensionMock).toHaveBeenCalledTimes(1);
  });

  it('sandboxes a remote page without giving it the app origin', async () => {
    registerPage('https://example.com/tool');

    const iframe = (await mountPage()).find('iframe');

    expect(iframe.attributes('src')).toBe('https://example.com/tool');
    expect(iframe.attributes('sandbox')).toBe('allow-scripts allow-same-origin allow-forms');
    expect(invokeAsExtensionMock).not.toHaveBeenCalled();

    const inspection = inspectSandbox(iframe.element);
    expect(inspection.present).toBe(true);
    expect(hasSandboxRestriction(iframe.element)).toBe(true);
    expect(inspection.tokens).toEqual(['allow-scripts', 'allow-same-origin', 'allow-forms']);
    expect(inspection.opaqueOrigin).toBe(false);
  });

  it('refuses a page on a Tauri protocol host', async () => {
    registerPage('http://asset.localhost/C:/Users/someone/page.html');

    const wrapper = await mountPage();

    expect(wrapper.find('iframe').exists()).toBe(false);
    expect(invokeAsExtensionMock).not.toHaveBeenCalled();
  });
});
