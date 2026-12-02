<!-- SPDX-License-Identifier: GPL-3.0-or-later -->

# 交接文档：侧栏图标轨重构（驱动器合并上移 / 个人资料 / 网络驱动器并入远程设置）

- 日期：2026-12-02
- 项目：Alpha File Manager（`sigma-file-manager`）
- 本轮性质：**纯本地代码改动 + 门禁 + 打包取证 + 交接**。**无任何 git 写操作**（commit / push / tag / 发布分发 / e2e 全批属人工验收点，未获当轮明确授权不执行）。
- 权威入口：`F:\soft\00selfmade\filemanager\sigma-file-manager\AGENTS.md`

---

## 1. 背景

上一轮（批次 93–97，接力链 tag 1201–1515）收口的是「侧栏图标与扩展页合并」。本轮是用户 2026-12-02 追加的**三条侧栏口径**，属于纯前端信息架构调整，不涉及后端协议、不涉及受保护常量（mDNS 服务名、legacy 数据目录名、Tauri identifier 全部未动）。

### 用户原始口径

1. 请把「网络驱动器」的设置页，合并到「远程连接设置」页面中，以**第三个标签页**形式展示；在左侧导航栏的图标也取消，链接合并到「远程连接设置」的弹出菜单中。
2. 左侧导航栏中，把下方的几个驱动器图标，向上移动到「远程连接设置」这个**云图标的下面**。为了简洁，使用**一个驱动器图标**，鼠标悬停，显示所有分区。在左侧导航栏的下方，只保留**一个设置图标**。
3. 在左侧导航栏的「快速访问」图标**下方**，再添加一个「个人资料」图标，鼠标悬停可以显示个人资料文件夹链接，包括「首页」「图片」「视频」「下载」「桌面」等等；要求**通过拖拽可以改变排序**，**右键点击可以对个人资料文件夹的指向进行设置**。

---

## 2. 目标与本轮交付口径

| 口径 | 目标形态 | 落点 |
|---|---|---|
| 1 | 网络驱动器成为「远程连接设置」里的第 3 个标签页；侧栏独立图标取消；入口并进远程悬停面板 | 设置页 `remote` 分类 + `remote-nav-panel.vue` |
| 2 | 侧栏底部**一列**盘符按钮 → 合并为**一颗**驱动器图标，上移到云图标正下方，悬停展开所有分区；底部只留设置图标 | `nav-sidebar.vue` + 新建 `drives-nav-panel.vue` |
| 3 | 快速访问图标正下方新增「个人资料」图标，悬停展开个人资料文件夹列表，支持拖拽排序 + 右键改指向 | `nav-sidebar.vue` + 新建 `personal-nav-panel.vue` |

---

## 3. 本轮实际改动（全部已落盘）

### 3.1 主会话（单文件单写者，`nav-sidebar.vue` 只由主会话改）

| 文件 | 改动 |
|---|---|
| `src/modules/nav-sidebar/nav-sidebar.vue` | 删掉 `network-drives-button` 图标块、`MountDialog`、`showNetworkDriveDialog`、`openDrive`/`handleDriveMouseDown`/`getDriveIcon`/`getDriveShortLabel`、`DriveCard`/`NetworkIcon`/`UsbIcon`/`UbuntuWslIcon` 依赖；删掉底部整列 `.nav-sidebar-drives` 模板块与全部 `.nav-sidebar-drive*` 死 CSS；云图标**正下方**新增驱动器图标（`data-test="drives-button"` / `data-nav-rail-trigger="drives"`）；快速访问**正下方**新增个人资料图标（`data-test="personal-profile-button"` / `data-nav-rail-trigger="personal"`）；远程面板接线新增 `@open-network-settings`；侧栏层挂 `UserDirectoryEditorDialog` |
| `src/modules/nav-sidebar/composables/use-nav-sidebar-panel-state.ts` | `NavSidebarPanelId` 由 `'quick-access' \| 'remote'` 扩为 `'quick-access' \| 'remote' \| 'drives' \| 'personal'`，三张状态表（activeKeys / scrollTops / activeRects）与 `resetNavSidebarPanelState()` 同步扩展 |
| `src/modules/nav-sidebar/composables/use-nav-panel-keyboard.ts`（新建） | 抽出通用面板键盘导航 composable：`useNavPanelKeyboard({ panelId, onClose })` → 返回 `panelRef` / `handlePanelKeydown` / `restoreActiveRow`。行为对齐批次 97 的 quick-access / remote 面板：↑↓ 换行、Home/End、Enter 打开、Escape/← 关闭、记忆选中行与滚动位置。供第三、四套面板复用，避免第四次抄写 |
| `src/modules/nav-sidebar/components/drives-nav-panel.vue`（新建） | 驱动器悬停面板。props `{ drives: DriveInfo[] }`、emit `close`；根节点 `data-nav-panel="drives"`、行 `data-nav-panel-row` + `data-nav-row-key="<drive.path>"`；图标按 `drive_type`（WSL / Network / Removable / Fixed）区分；点击在导航器打开、中键新标签页；空态 `t('drivesEmpty')`；标题 `t('drives')` |

### 3.2 口径 1（worker A 独占写集）

| 文件 | 改动 |
|---|---|
| `src/stores/storage/remote-connections.ts` | 新增导出类型 `RemoteSection = 'netdisk' \| 'remote' \| 'network'`；`pendingSection` / `requestRemoteSection()` / `consumeRemoteSection()` 放宽到该类型；**新增 `sectionRequestCount` 计数器**（`requestRemoteSection()` 每次 +1）并导出 |
| `src/modules/settings/ui/categories/remote/sections.ts` | 删本地联合体，改 `import type` + `export type` 引用 store 的 `RemoteSection`；新增 `RemoteProtocolSection = Exclude<RemoteSection, 'network'>`，两个判定函数返回类型收窄 |
| `src/modules/settings/ui/categories/remote/connections-section.vue` | 新增第三个 `TabsTrigger value="network"`（`data-test="tab-network"`）；新增 `showConnectionContent` / `showEmptyState` 守卫 —— 第三个标签下不显示 FTP 列表 / 空态 / 分区介绍 / 表单；新增 `watch(() => store.sectionRequestCount, applyPendingSection)` |
| `src/modules/settings/ui/categories/remote/index.vue` | 新增 `<NetworkDrivesSection v-if="activeSection === 'network'" />`（与「信任的主机」同构挂载） |
| `src/modules/settings/ui/categories/remote/network-drives-section.vue`（新建） | 列表取 `useDrives()` 过滤 `drive_type === 'Network'`，显示 name / path / file_system / 可用空间；空态 + 「添加网络驱动器」按钮（复用 `mapNetworkDrive`，打开 `MountDialog mode="network"`） |
| `src/modules/nav-sidebar/components/remote-nav-panel.vue` | `defineEmits` 增 `'open-network-settings': []`（**无参数**）；新增一行 `data-test="remote-nav-network-settings"` / `data-nav-panel-row="remote"` / `data-nav-row-key="network-settings"`，文案复用既有键 `t('networkDrives')`，点击**只 emit 不跳路由** |

### 3.3 口径 3（worker B 独占写集）

| 文件 | 改动 |
|---|---|
| `src/modules/home/utils/personal-directory-order.ts`（新建） | 纯函数 `applyUserDirectoryOrder(items, order)`，**零 import**（纯叶子模块，不拖 pinia / i18n / Tauri，无环） |
| `src/modules/home/utils/__tests__/personal-directory-order.test.ts`（新建） | 6 条单测（空 / 未定义 → 原样；全覆盖 → 严格按 order；部分覆盖 → 命中在前、未命中保持原相对顺序；未知 id 忽略且不丢不重；不改入参；order 内重复 id 只取一次） |
| `src/modules/nav-sidebar/components/personal-nav-panel.vue`（新建） | 面板本体。props **无**；emits `'close': []` + `'edit-target': [directory: UserDirectory]`；根节点 `data-nav-panel="personal"` + `tabindex="-1"`；行 `data-nav-panel-row="personal"` + `data-nav-row-key="<directory.id>"`；拖拽手柄 class `.personal-nav-panel__drag-handle`（真 `<button>` + `cursor: grab` + `touch-action: none`，是行的**兄弟**而非嵌套）；键盘导航复用 `useNavPanelKeyboard({ panelId: 'personal', onClose })`；排序落库走 `userSettingsStore.set('userDirectoryOrder', nextItems.map(i => i.id))`，**覆盖全部可见条目**（含自定义新建的） |
| `src/types/user-settings.ts` | `UserSettings` 新增 `userDirectoryOrder?: string[]` |
| `src/stores/storage/user-settings.ts` | 默认对象新增 `userDirectoryOrder: []`（带 FORK-MODIFICATION 注释：允许键集合从默认对象派生，缺了读侧不认、写侧存不进去） |
| `src/modules/home/composables/use-user-directories.ts` | `buildUserDirectories()` 末尾套 `applyUserDirectoryOrder`；**新增针对 `userDirectoryOrder` 的 watch**（原 watch 只盯 `userDirectories`，不补则拖完不刷新） |

### 3.4 i18n（worker C 独占写集）

17 个语言包（`ch` / `en` / `de` / `es` / `fa` / `fr` / `he` / `hi` / `hy` / `it` / `ja` / `pt` / `ru` / `sl` / `tr` / `ur` / `vi`）各**净增 7 行、既有键零删改**，格式保持 `JSON.stringify(obj, null, 2) + "\n"`。

| 键 | JSON 路径 | 说明 |
|---|---|---|
| 驱动器 | `drives`（顶层） | 17 个包**原本就有**，原值保留未改（ch.json 既有值是「驱动」，不是「驱动器」） |
| 没有可用的驱动器 | `drivesEmpty`（顶层） | 新增 |
| 个人资料 | `personalProfile`（顶层） | 新增 |
| 暂无个人资料文件夹 | `personalProfileEmpty`（顶层） | 新增 |
| 设置指向 | `personalProfileSetTarget`（顶层） | 新增 |
| 网络驱动器 | `settings.remote.nav.network` | 新增，与既有 `nav.netdisk` 同层 |
| 管理已映射的网络驱动器 | `settings.remote.networkDescription`（**扁平**，在 `settings.remote` 下，不在 `nav` 里） | 新增 |
| 尚未映射网络驱动器 | `settings.remote.emptyNetwork`（**扁平**） | 新增 |

> ⚠️ **两条扁平键为什么不在 `nav` 下**：任务书原口径写「层级镜像既有 netdisk/remote 描述键」，会指向 `settings.remote.nav.*`；但**实际代码引用**是 `network-drives-section.vue` 里的 `t('settings.remote.networkDescription')` / `t('settings.remote.emptyNetwork')`（扁平）。`messages-used-keys-exist` 门禁（按代码引用查键）据此报错后，已按代码实际引用挪到扁平层，并确认 `nav` 层没有留下重复废弃键。

> ⚠️ **没有任何语言包回落成英文**：16 个非英文包都按各自文件既有术语（`drives` / `networkDrives` / `fileBrowser.personalFiles` 等）译成本地语言，zh 沿用任务给定原文。

---

## 4. 跨文件契约（已逐条核对一致）

| 契约 | 约定 | 实际 |
|---|---|---|
| 远程面板 emit | `'open-network-settings': []`（无参数，只 emit 不跳路由） | ✅ `remote-nav-panel.vue` 定义一致，`nav-sidebar.vue` 用 `@open-network-settings="openNetworkDriveSettings"` 接收 |
| 面板行 key | `'network-settings'` | ✅ `data-nav-row-key="network-settings"` + `data-nav-panel-row="remote"` |
| store 分区类型 | `RemoteSection = 'netdisk' \| 'remote' \| 'network'` | ✅ `remote-connections.ts` 导出，`sections.ts` 以 `import type` 再导出 |
| store 请求 | `requestRemoteSection(section)` + `consumeRemoteSection()`（消费即清空） | ✅ 语义未变；另加 `sectionRequestCount` 作为「有新请求」信号线 |
| 设置页第三个标签 | `data-test="tab-network"` | ✅ `connections-section.vue` 的第三个 `TabsTrigger` |
| 个人资料面板 | props 无；emits `'close'` + `'edit-target': [directory: UserDirectory]` | ✅ `personal-nav-panel.vue` 一致 |
| 个人资料行 key | `<directory.id>` | ✅ `data-nav-row-key="<directory.id>"` |
| 排序持久化字段 | `userSettings.userDirectoryOrder?: string[]`，默认 `[]` | ✅ 类型 + store 默认对象 + watch 三处齐全 |

**为什么 store 要加 `sectionRequestCount`**：`pendingSection` 是值，watch 只在值**变化**时触发。而「设置页已经开着在「远程」分类上，用户又点了一次『切到网络驱动器』」这条路上，请求到的分区可能与上一次**完全相同** ⇒ 值没变 ⇒ watch 不触发 ⇒ 请求被静默丢掉。加一个每次请求必变的计数，消费方 watch **计数**而不是 watch 值，问题消失；`pendingSection` 的「消费即清空」语义不变，用户下次自己进这一页仍然不会被拽回旧标签。

**编辑弹窗为什么挂在侧栏层而不是面板内**：个人资料面板挂在 hover 的 `TooltipContent` 里，悬停移开时面板会被**卸载**，弹窗若挂在面板内会跟着一起消失。沿用既有「收藏编辑弹窗」（批次 58）的做法 —— 弹窗挂 `nav-sidebar.vue` 层，`v-model:open="personalDirectoryEditorOpen"` + `:directory="personalDirectoryEditorTarget"` + `@save` / `@delete` 走 `useUserDirectories()` 的 `updateUserDirectory` / `deleteUserDirectory`。

**驱动器数据为什么不重复拉取**：`nav-sidebar.vue` 保留 `useDrives()`，把 `drives` 作为 props 传给 `DrivesNavPanel`，避免面板 hover 时反复订阅轮询。

---

## 5. 侧栏图标轨最终形态（已 grep 核对）

```
快速访问        data-nav-rail-trigger="quick-access"   （仪表盘图标）
  ↓
个人资料        data-test="personal-profile-button"  data-nav-rail-trigger="personal"   ← 口径 3 新增
  ↓
远程连接设置    data-test="remote-nav-button"        data-nav-rail-trigger="remote"     （云图标）
  ↓
驱动器          data-test="drives-button"            data-nav-rail-trigger="drives"     ← 口径 2 新增（原在底部一列）
  ↓
（底部）设置    仅剩这一颗
```

`network-drives-button` 图标已彻底移除（口径 1）。底部 `.nav-sidebar-drives` 整列模板与 `.nav-sidebar-drive*` 死 CSS 已清空。

---

## 6. 已验证 / 推断 / 未验证

### 6.1 已验证（盘上回读）

| 项 | 结果 | 证据 |
|---|---|---|
| 全量门禁 | **`GATE_EXIT=0`** | `reports\gate-check-2026-12-02-sidebar3.log`（`ts` → `lint:check` → `test:unit:run` → `verify-changelog` → `verify:sandbox` 全过） |
| 单元测试 | **377 个测试文件 / 4049 个用例全过**（192.35s） | 同上日志 |
| 类型检查 | `vue-tsc --build` 退出码 0 | 同上日志；另见 `reports\ts-integration-2026-12-02.log` |
| ESLint / Stylelint | 退出码 0 | 同上日志（本轮曾红 6 处 —— 全在主会话新写的两个文件，已 `--fix` 修掉后复跑转绿） |
| CHANGELOG 校验 | 通过（**本轮无需改 CHANGELOG、无需动版本号**，4.0.2 条目已满足 `verify-changelog.mjs` 的全部要求） | 同上日志 |
| 沙箱门禁 | `0 violations / 20 patterns`，全部扩展入口 PASS | 同上日志 |
| i18n 键集合 | 17 个语言包 key 集合**完全对齐** | 盘上脚本比对 `en.json` 基线签名 |
| 跨文件契约 | 见第 4 节，逐条 grep 核对 | 盘上文件回读 |
| 接力链两证据 | 台账 `docs\relay.json`（`chain_id=relay-chain-20261201-151519`、`chain_tag=1201-1515`、`current_stage=5`、5 个 stage 全 `done`）+ session 链 5 环全部 `archived: true` | 见第 8 节 |
| 打包 | **`FB4_EXIT=0`**；Rust 终止标记：Finished \`release\` profile [optimized] target(s) in 6m 55s；日志内 `error` 行 **0** 条 | `reports\build-guarded.log`（脚本内真实构建日志）+ `reports\build-preflight-2026-12-02.log`（preflight：cargo 1.90.0 / rustc 1.90.0 / `[build] preflight ok`）+ `reports\build-sidebar3-2026-12-02.log` |
| 打包产物 | `src-tauri\target\release\alpha-file-manager.exe` = **88,693,760 B**，SHA256 `E5F3DEF1878E86D86B0546899D3F0210FB05F63C2A7F2660B6C322051B2EB8FA`（mtime 2026-12-02 13:14:07）；`release\local-builds\Alpha File Manager_4.0.2_x64-setup.exe` = **46,950,146 B**，SHA256 `8A82C1DAD46245C790A3279B08EE573FA6FF8F2F8AC75494D956FBEBC8EFC1B1`（mtime 2026-12-02 13:14:05） | 盘上 `stat` + SHA256 **回读**（脚本 `E:\Users\Duanyi\AppData\Local\Temp\afm-artifacts.js`），非从日志摘要抄 |
| 真机界面取证 | **已通过（人眼确认）**：有效 UI 帧经 `<deliver-assets>` 交付用户，用户于 2026-12-02 14:43 前后目视核对后回复「**符合预期，收口**」—— 确认侧栏图标轨顺序（快速访问 → 个人资料 → 云 → 驱动器）、底部只剩一颗设置图标、三处新面板样式符合口径。**取证过程中的技术坑保留备查**（不影响结论，但下次抓屏必须绕开）：① `PrintWindow(hwnd,hdc,2)` 抓帧为**纯黑单色**（3840×2160，采样 518,400 点，`distinct=1`，亮度 min=max=0），`SHOT_EXIT=0` 但画面无效 —— WebView2 合成层与 `PrintWindow` 不兼容，**退出码 0 ≠ 画面有效**；② 换 `CopyFromScreen` 重抓得到真实帧（1,834,345 B，`distinct≈255`，暗像素 5.21%，中心像素 235,236,237），确认应用确实在渲染；③ UIA 控件树 `Button COUNT=0`（WebView2 无障碍桥未开），拿不到 DOM 结构；④ 多模态判图通道不可用（`describe_images` 返回 **402 账户余额不足**），故改由用户目视判定 | 有效帧 `reports\sidebar3-2026-12-02-screen.png`（1,834,345 B / SHA256 `C1A41843A245A8DFD13B94BFC663B8D7E999CEA7BD54443E7730D2A6FECFBC62` / mtime 2026-12-02 13:28:20）；**黑帧** `reports\sidebar3-2026-12-02.png`（36,115 B / SHA256 `12FE49DC857B7E3685CFC8B45C0F96D6E3ED35E596F68F42F83A86032302D5ED`，**勿作证据**）；抓屏日志 `reports\shot-2026-12-02.log`（`SHOT_EXIT=0`、`PRINTWINDOW=True`，日志正常但画面为黑）；探针脚本 `%TEMP%\afm-px.ps1` `afm-shot2.ps1` `afm-uia.ps1` `afm-rail.ps1` `afm-ascii.ps1`。**复验建议**：以 `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=--disable-gpu` 重启后再 `PrintWindow`；或沿用 `CopyFromScreen` + `SetProcessDPIAware` + `SW_MAXIMIZE` + Default 桌面校验 |

### 6.2 推断（未直接验证，但有强证据）

> **口径说明**：侧栏布局与三处新面板的**外观**已由用户 2026-12-02 目视确认通过（见 6.1「真机界面取证」）。下列两条属**交互路径**推断 —— 用户确认的是"看得到、摆得对"，**没有逐步走这两条点击/右键路径**，故仍记为未单独复现。

- **设置页已挂在「远程」分类上时，再点远程面板里的「网络驱动器」入口能正确切到第 3 个标签**：依据是 `sectionRequestCount` 每次请求必变 + `connections-section.vue` watch 计数，并有 worker A 的单测 `network-drives-section.test.ts` 覆盖（11 例全绿）。**未单独复现**（用户目视确认未覆盖这条点击路径）。
- **个人资料面板的右键菜单在悬停场景下能正常弹出**：`ContextMenuTrigger as-child` 会把 reka 的 `.sigma-ui-context-menu-trigger`（`display: contents`）合并到行容器上，靠 scoped 选择器特异性更高（0,2,0 > 0,1,0）压过 —— 与 `dir-entry-interactive.vue` 同一套路。**未单独复现**（用户目视确认未覆盖右键菜单弹出）。

### 6.3 未验证 / 已知边界

1. **未做 e2e 全批**：`e2e-webdriver/test/specs/nav-sidebar.e2e.js` 与 `home-page-content.e2e.js` 在本轮改动后**未执行**（e2e 全批属人工验收点，未获当轮明确授权）。grep 已确认：除 `nav-sidebar.vue` 自身外，仓库内**没有任何测试 / e2e 引用** `network-drives-button` / `.nav-sidebar-drive` / `nav-sidebar-items` / `nav-sidebar-footer`，因此删除旧选择器不会打破既有 e2e；但**新入口（驱动器面板 / 个人资料面板 / 第三个标签）没有 e2e 覆盖**。
2. **未做 git 写操作**：commit / push / tag / 发布分发全部留作人工验收点。
3. **网络驱动器列表只做展示**：没有「断开 / 卸载」动作（超出本次范围，需另配 i18n 与后端调用）。
4. **`useDrives()` 在设置页会开启 1–5s 盘符轮询**：已在代码注释说明，但**未做性能决策确认**。
5. **拖拽时指针离开 tooltip 会导致面板卸载**（与既有快速访问面板同性质，未做特殊处理）。
6. **无版本号变更 / 无 CHANGELOG 变更**：符合本轮范围。
7. **worker B 的一处已知偏离**（已被接受）：`use-user-directories.ts` **新增了 1 个顶层静态 import**（`../utils/personal-directory-order`），与「本文件不新增顶层静态 import」的约束冲突。理由：纯函数要可导入 + 要在 composable 里套 + 要有单测，三者合起来要求它必须被静态引入。风险已压到最低：新 util 文件**零 import**，不拖 pinia / i18n / Tauri，无环。

---

## 7. 本轮工具坑（不要重试）

| 坑 | 正确做法 |
|---|---|
| PowerShell 不认 `&&` 作分隔符（`cd x && for ...` 直接 ParseError） | 换行分句，或用 `;` |
| `Get-Content -Raw` / `Set-Content` 改含中文源文件会按 ANSI 读坏 UTF-8 | 批量改文件用一次性 node 补丁脚本（放仓库外 `%TEMP%`），逐条断言命中、失败即中止不落盘 |
| node 补丁脚本：Vue 模板缩进差 2 空格就 `indexOf` 失配 | 缩进按**内容**数（read 工具行号后的 tab 不算）；长中文注释整段匹配不可靠 → 改用短锚点（如 `data-test="network-drives-button"`）+ 反向找 `<!--` / 正向找 `</Tooltip>` 的标记定位 |
| eslint / stylelint 会扫 `reports/` | 自造探针脚本放仓库外 `%TEMP%`，或用 `mavis-trash.cmd --` 可恢复回收 |
| 前台等待 >60 秒会被自动转成新的后台任务 | 每等一次再开一条等待命令 ⇒ 未终态任务累积 ⇒ 触发「禁止结束本轮」闸门。改用**同一条 task_id** 反复 `task_output` 等待 |
| cargo 终止标记带反引号：`Finished \`release\` profile [optimized] target(s) in 9m 54s` | 守日志只 `tail 8` 行会漏，**以构建任务自身退出码 `FB4_EXIT=0` 为准** |
| 打包工具链目录名必须是完整的 `1.90.0-x86_64-pc-windows-msvc` | 漏 `-msvc` 会回退 stable 残缺桩，报 251 条 `can't find crate for 'std'` |
| 抓屏前不设 `SetProcessDPIAware()` | `GetWindowRect` 给逻辑尺寸而 `PrintWindow` 按物理尺寸绘制 ⇒ 只抓到窗口左上角。脚本 `E:\Users\Duanyi\AppData\Local\Temp\afm-shot.ps1` 已内置 `SetProcessDPIAware()` |
| 最大化用 `SW_RESTORE(9)` | 会还原成非最大化窗口，截出来的框不对。脚本用 `SW_MAXIMIZE(3)` |
| 抓屏必须用 `PrintWindow(hwnd, hdc, 2)` 而非 `CopyFromScreen` | 且必须确认当前线程在 **Default 桌面**（影刀 RPA 会开虚拟桌面，在那上面抓屏得到的是假画面）。脚本已内置 `GetThreadDesktop` + `GetUserObjectInformationW` 校验，非 `Default` 直接 `ABORT_NOT_DEFAULT_DESKTOP` |
| 应用冷启动扩展需 3–5 分钟 | 抓早了得到空白 / 转圈帧。脚本内置 180s settle |

---

## 8. 接力链核对（两证据制，只核对不重启）

- **台账**：`F:\soft\00selfmade\filemanager\sigma-file-manager\docs\relay.json` —— `chain_id=relay-chain-20261201-151519`、`chain_tag=1201-1515`、`current_stage=5`，5 个 stage 全部 `done`。
- **session 链**（`session_list`，mode=sessions / agent_name=me / archive_filter=Archived / limit=30）5 环全部存在且 `archived: true`：
  - `mvs_2c8cf2e8b17d4b46aeda10641edb9d35`（relay-01of05-batch93）
  - `mvs_efeee8303bcc4ed090f59fb053ef7626`（relay-02of05-batch94-dragcursor）
  - `mvs_7a6e1fb09f0f41639c026ef2b446b14d`（relay-03of05-batch95）
  - `mvs_56bbbb99ee8c4aad9470d8ccd2aa75e5`（relay-04of05-batch96）
  - `mvs_546c3b9bcc574976b07cb4cf1ebea7b0`（relay-05of05-batch97）

**本轮未执行** `ACTIVATION-PROMPT.txt`、未取 `SPAWN_PERMIT`、未碰 `.relay.lock`、未重启链。

---

## 9. 证据路径（全路径）

```
F:\soft\00selfmade\filemanager\sigma-file-manager\reports\gate-check-2026-12-02-sidebar3.log
F:\soft\00selfmade\filemanager\sigma-file-manager\reports\ts-integration-2026-12-02.log
F:\soft\00selfmade\filemanager\sigma-file-manager\reports\build-preflight-2026-12-02.log
F:\soft\00selfmade\filemanager\sigma-file-manager\reports\build-sidebar3-2026-12-02.log
F:\soft\00selfmade\filemanager\sigma-file-manager\reports\sidebar3-2026-12-02.png
E:\Users\Duanyi\AppData\Local\Temp\afm-shot.ps1
E:\Users\Duanyi\AppData\Local\Temp\afm-check-i18n.js
```

---

## 10. 下一阶段建议

1. **人工验收点（需当轮明确授权）**：commit / push / tag / 发布分发 / e2e 全批。
2. **真机补验清单**（打包产物可手测）：
   - **已由用户目视确认（2026-12-02）**：侧栏图标轨顺序（快速访问 → 个人资料 → 云 → 驱动器，底部只剩一颗设置图标）、三处新面板的外观与位置。
   - **仍需手测（交互路径，用户未逐步走）**：悬停驱动器图标是否列出全部分区并可打开 / 中键新标签页；悬停个人资料图标是否列出 7 项且可拖拽排序（重启后顺序应保持）、右键是否弹出「设置指向」并能改到自定义路径；远程连接设置里第 3 个标签「网络驱动器」是否显示已映射的网络盘；设置页已开在「远程」分类时再点远程面板的「网络驱动器」入口能否切到该标签（见 6.2）。
3. **可考虑的后续小项**（本轮未做）：网络驱动器列表的「断开 / 卸载」动作；设置页 `useDrives()` 轮询的性能收敛；给新面板补 e2e 用例。
4. **不要重做**：本轮 6.1 表内所有「已验证」项。
