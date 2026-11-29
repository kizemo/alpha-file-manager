// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './app.vue';
import router from './router';
import { i18n } from '@/localization';
import VWave from 'v-wave';
import { installModuleLoadRecovery } from '@/utils/module-load-recovery';
import { initPlatformInfo } from '@/utils/platform-info';

import './styles/index.css';

installModuleLoadRecovery({ router });

// FORK-MODIFICATION 2026-11-28（批次 84，上游 #659）：平台信息**不等应用启动序列**。
//
// `app.vue` 的 `init()` 里 `platformStore.init()` 会拉平台信息，但那是**首次渲染之后**
// 的事（`invoke` 要一个来回）⇒ 首屏里 `isPlatformInfoInitialized()` 是 false。
// 这里在模块加载时就发起探测，让这次等待和整个启动流程重叠，缩短「平台未知」窗口。
// 失败时 `initPlatformInfo()` 自己兜底（按 Windows 处理）并吞掉异常。
void initPlatformInfo();

const app = createApp(App);

app.use(createPinia());
app.use(router);
app.use(i18n);
app.use(VWave, {
  cancellationPeriod: 0,
  color: 'hsl(var(--primary))',
});
app.mount('#app');
