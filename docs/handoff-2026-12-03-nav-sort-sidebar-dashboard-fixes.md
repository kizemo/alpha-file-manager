<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

# 交接文档 —— 导航器排序 / 侧边栏悬停菜单 / 快速访问管理页（2026-12-03）

> 本文档自带完整背景、目标、进度与计划，接手的新会话**不需要**回翻派工书或会话摘要。
> 结论分三类标注：**已验证**（有盘上/日志证据）、**推断**（有依据但未直接观测）、**未验证**（本轮没做）。

## 0. 一句话结论

用户本轮反馈的 5 项（4 个子任务 + 1 个拖拽修复）**全部已落码**，全量门禁 `npm run check` **通过**，
**真机打包 + 静默装机 + 逐项界面验收也全部做完，5 项在真机上一一实证通过**（逐项证据见 §3.2）。
其中「收藏拖不动」一项是**平台级根因**
（Windows 上 Tauri 的原生 OLE 拖放会吃掉页面内的 HTML5 拖放），改法是把页面内排序
**重写为指针事件实现**，不是小补丁。

## 1. 背景与目标

用户 2026-12-03 的反馈原文要点（5 项）：

1. 导航器中「根据大小排序」仍然无效（上一轮的任务内容），请检查并修复。
2. 优化左侧边栏中「个人资料」悬停菜单的显示：让**个人资料名和路径显示为一行**
   （如「视频」+「F:/视频」），适当增加悬停菜单的宽度，保证完整显示，**不要显示纵向滚动条**。
3. 驱动器悬停菜单中，每个分区在图标后面已经显示了分区编号（C、D……），请**去除分区名称后面的
   `C:` / `D:`**，这样造成了重复。
4. 快速访问的收藏、标记等管理页面中，去除收藏/标记内容的标题、路径下面的**第三行（文件夹图标 +
   类型名「文件夹」）**，仅保留两行。
5. 当前管理页面中，**收藏无法通过拖动排序**了，请检查并修复。

硬约束（延续本仓库既有约定）：面向用户的输出一律简体中文；真机验收只用 `npm run tauri:build`
的打包产物（`tauri dev` 的路由页空白是已知特性，dev 界面结论作废）；打包只走
`.superpowers/sdd/build-fb4.cmd`；门禁是 `npm run check` 一条命令；本轮未获授权 commit / push /
发版 / 打 tag。

## 2. 逐项结论（根因 → 改法 → 证据）

### 2.1 导航器「根据大小排序」无效

- **根因**：排序读的是条目里的**静态** `size` 字段，而目录的「大小」是 `dirSizesStore` 异步算出来的，
  entry 的静态 size **对目录恒为 0** ⇒ 目录之间永远并列，点了「大小」看着就是「没反应」。
- **改法**：不动 Rust `read.rs` 的 size 语义、不动 dir-sizes store、不加 sortRevision 修订号。
  给排序上下文加可选注入点 `getSizeBytes?: (entry: DirEntry) => number`，并新增导出
  `getFileBrowserEntrySortSizeBytes(entry, dirSizesStore)`：
  - 文件 / 驱动器 → `entry.size`；
  - 目录 → `dirSizesStore.getSize(path)`；
  - 状态口径与界面显示一致：`Complete` / `Partial` 用算出的字节数（Partial 是下界），
    `Loading` 用当前已算到的字节数，`Error` / 未知 → 0。
  - size 分支改为 `tagContext?.getSizeBytes ?? getFileBrowserEntryStaticSizeBytes`（老调用方零改动）。
  - composable 只在 `column === 'size'` 时注入取值函数，**在 computed 内部调用** ⇒ 它对
    `dirSizesStore` 的读取被 Vue 记成依赖，目录大小算完时列表自动重排，不需要额外修订号。
- **为什么另立一个函数**：既有 `getFileBrowserEntryResolvedSizeBytes` 被 quick-search 复用，
  改它会波及别处。
- **证据**：`src/modules/navigator/components/file-browser/utils/file-browser-sort.ts`、
  `.../composables/use-file-browser-entries.ts`；单测
  `.../utils/__tests__/file-browser-sort-size.test.ts`（6 例，含好/坏对照）。

### 2.2 个人资料悬停菜单：名称 + 路径同行、加宽、无纵向滚动条

- **改法**（`src/modules/nav-sidebar/components/personal-nav-panel.vue`）：
  面板宽度 `240px → 320px`；**完全去掉** `max-height` 与 `overflow-y`（用户明确不要纵向滚动条）；
  `__text` 改 `align-items: baseline` 让名称与路径同行；`__name` 加 `max-width: 45%` +
  `flex-shrink: 0`，`__path` 加 `min-width: 0` + `flex: 1`（路径过长时省略号截断，不挤掉名称）。
- **已核**：外层 `TooltipContent` 是 `overflow: hidden` 且**没有** max-height，
  `nav-sidebar__personal-tooltip` 只改 padding/border/background ⇒ 滚动条确实不会从外层冒出来。
- **顺带修**：stylelint 181:1 空行错误（在 FORK-MODIFICATION 注释块后补空行）。

### 2.3 驱动器悬停菜单去掉重复盘符

- **根因**：Rust 侧生成的分区名形如 `Windows (C:)`，而图标后面已经显示了 `C` / `D` ⇒ 重复。
- **改法**（只在**前端展示层**，不动 Rust `display_name`、不动其它 `drive.name` 展示点）：
  `src/utils/drive-short-label.ts` 新增导出 `stripDriveLetterSuffix(name)`
  （正则 `/\s*\([A-Za-z]:\)\s*$/`；削完为空串则原样保留，避免界面显示空白）；
  `drives-nav-panel.vue` 新增 `getDriveDisplayName(drive)` = `stripDriveLetterSuffix(drive.name) || drive.mount_point`。
- **证据**：单测 `src/utils/__tests__/drive-short-label.test.ts`（14 例，含「只削结尾」「名字中间有括号不削」
  「名字本身就是盘符不削成空」三个反例）。

### 2.4 快速访问管理页：只保留两行

- **口径**：按字面执行 —— 整条 meta 行（类型图标 + 类型名 + 时间）**全部移除**，收藏区与标记区两处都改，
  仅保留「标题 + 路径」两行。
- **改法**（`src/modules/dashboard/pages/dashboard.vue`）：删除 `DashboardTaggedItemMeta` import，
  收藏区与标记区两处 `#meta` 模板块（各留 2026-12-03 中文说明注释）；
  `EntryCard` 的 `#meta` 插槽**能力保留**（别的页面还能用）。
- **清理**：`src/modules/dashboard/components/dashboard-tagged-item-meta.vue` 已无任何引用，
  走可恢复删除（`rm -- "<绝对路径>"`）。

### 2.5 收藏拖不动排序（本轮最重的一项）

- **根因（已坐实，有源码级证据）**：Windows 下 Tauri v2 默认 `dragDropEnabled: true`
  （`src-tauri/tauri.conf.json` **没有**这个键 ⇒ 就是 true），会在 WebView2 上注册原生 OLE 拖放处理器，
  并 `RevokeDragDrop` 掉 WebView2 自己的 drop target
  （`wry-0.57.0/src/webview2/drag_drop.rs` 第 67-76 行 `RevokeDragDrop(hwnd)` + `RegisterDragDrop`）。
  结果：**`dragstart` 会触发，但 `dragover` / `drop` / `dragleave` 永远不派发到页面** ——
  正是 tauri issue #15138 描述的「🚫 光标」现象。所以基于 HTML5 拖放的收藏排序在 Windows 上必然失效。
- **两条「显而易见的解法」都被排除**：
  - 设 `dragDropEnabled: false` —— 外部文件拖入（资源管理器 → 窗口）依赖的正是 Tauri 原生的
    `onDragDropEvent`（`src/composables/use-page-drop-zone.ts`、`use-file-browser-external-drop.ts`），
    关掉直接破坏文件管理器核心功能；
  - 升级 wry / tauri —— `tauri-runtime-wry` 2.13 已把 MSRV 抬到 **1.92**，而本机必须锁 **1.90**（见 AGENTS.md §2.17）。
- **改法**：**页面内排序重写为指针事件实现**，不改 Tauri 配置、不改 Rust、不升级依赖。
  - 新增 `src/modules/dashboard/utils/pointer-drop-target.ts`（纯函数、可单测）：
    `isPointInsideRect` / `getDistanceToRect` / `findPointerDropTarget`。
    命中规则 = 包含优先（重叠时取面积最小的那张，它在最上层）→ 否则取最近候选（≤ 32px）→ 否则 null。
    网格卡片之间有空隙，指针停在空隙里也要给出指示，否则松手像没反应。
  - 新增 `src/modules/dashboard/composables/use-pointer-drag-reorder.ts`：
    `usePointerDragReorder({ getTargets, getTargetKey, axis, onHover, onDrop, onFinish })`；
    4px 启动阈值（低于阈值只是一次点击）、window 级 `pointermove` / `pointerup` / `pointercancel` /
    **`blur`** 监听、`documentElement` 挂 `dashboard-pointer-dragging` class 禁选中文本 + 抓手光标。
  - 落点语义沿用既有 `src/modules/dashboard/utils/drop-placement.ts`：横向网格分左右两半
    （before / after）、竖排分类分区分上下两半 —— 与列数无关。
  - 手感对齐仓库既有 `src/components/sortable-list/sortable-list.vue`（它本来就不用 HTML5 拖放）。
  - `dashboard-order-controls.vue` 去掉 `draggable` / `@dragstart` / `@dragend` / `dragImageSelector`，
    改为 `@pointerdown` → `emit('drag-start', event)`；`dashboard-category-section-header.vue` 转发 PointerEvent；
    `dashboard.vue` 用节点脚本一次改 11 处（imports、两个 `usePointerDragReorder` 实例 + DOM 元素 Map、
    两个 pointerdown handler、`:ref` + `:data-*` 落点标记、删 6 个 `@dragover` / `@drop` / `@dragleave`、
    新增 2 段 CSS）。
- **顺带修掉第二个隐藏缺陷**：`src/stores/storage/utils/favorites-order.ts` 的同分类判断原本直接用
  `!==` 比较 `categoryId`，而老数据里未分类条目可能是 `undefined` 而不是 `null` ⇒
  `null !== undefined` 会把两条「未分类」判成不同分类，**拖拽静默失效**（不报错、界面没反应）。
  现在统一走 `normalizeCategoryId()` 归一化后再比较。
- **顺带补掉第三个坑**：在窗口外松手时 `pointerup` 收不到 ⇒ 监听不会被清理 ⇒ 下一次按手柄会被当成
  「已经在拖」而忽略，表现为「按了没反应」。现在同时监听 `window.blur` 当作松手，
  且 `startDrag` 会先清掉上一轮残留（自愈）。

## 3. 验证状态

### 3.1 自动门禁

- **`npm run check` 通过**（`ts` → `lint:check` → `test:unit:run` → `verify-changelog` → `verify:readme`
  → `verify:sandbox`），退出码 0。日志：`reports/probe-dnd/check-2026-12-03-final.log`。
- 全量单测：**380 个测试文件 / 4085 项测试全绿**（本轮新增/改写的用例共 **34 例**：新文件 15 + 6 + 6，
  既有文件 +2 + 5）。
- 本轮新增/改写的单测：
  - `src/modules/dashboard/utils/__tests__/pointer-drop-target.test.ts`（**15 例**，新建）——
    覆盖命中 / 重叠取最上层 / 空隙兜底 / 超距清空 / 横竖两种分半。
  - `src/modules/dashboard/composables/__tests__/use-pointer-drag-reorder.test.ts`（**6 例**，新建）——
    覆盖 4px 阈值、before / after 落定、没命中不落定、
    **「上一轮没收到 pointerup 之后仍能再拖」**（反例对照，缺修复就红）、窗口失焦清状态。
  - `src/stores/storage/__tests__/favorites-order.test.ts`（**+2 例**）——
    老数据 `categoryId` 缺失时的未分类重排；以及跨分类仍然被拒绝。
  - `src/modules/navigator/.../file-browser-sort-size.test.ts`（**6 例**，新建）。
  - `src/utils/__tests__/drive-short-label.test.ts`（**14 例**，重写；原 9 例 + 新增 5 例）。
- 其它自动核验：`npm run check` 里的 `verify:sandbox` 对两个扩展入口均 PASS（0 violations / 20 patterns）。

### 3.2 真机验收

**状态：已完成。** 打包 → 静默装机 → 装真机逐项验收，5 项**全部实证通过**。
下表所有数值都是从盘上产物 / 证据文件回读的，不是从会话摘要转抄。

| 项 | 产物 / 证据 | 结论 | 备注 |
| --- | --- | --- | --- |
| 打包产物（路径 / 字节数 / SHA256） | `src-tauri/target/release/bundle/nsis/Alpha File Manager_4.0.3_x64-setup.exe` 与 `release/local-builds/Alpha File Manager_4.0.3_x64-setup.exe`；**46,950,229 B**；SHA256 **`0B0BAB236E4EF62A09BFC4A0A3C0A439A66D5D68CAD5D773EF5194D3BEF71AA5`** | 通过 | 构建日志 `reports/build-guarded.log` 里 `BUILD_EXIT=0`；已发布资产 `release/Alpha File Manager_4.0.3_x64-setup.exe`（46,950,183 B / `6FAC8A01…B7DFC`）**未被覆盖** |
| 装机 | 静默安装退出码 0；`D:\Program Files\Alpha File Manager\alpha-file-manager.exe`（88,750,080 B） | 通过 | 注册表 `DisplayVersion=4.0.3`；安装 exe 内嵌前端指纹 `index-Cbvqn_go.js` 与本次构建 `dist/assets/` 一致 ⇒ 装进去的确实是含本轮改动的包 |
| 1 大小排序 | `reports/acc-1203/ui3.json` + `13-click-size.png`（另有 `24-fresh-launch.png` 同景复现） | 通过 | E:/obsidian 下点「大小」列头：点前按名称升序，点后严格按字节数降序 355.8 → 317.8 → 212.5 → 80.1 → 73.5 → 12.3 → 10.4 → 7.2 MB |
| 2 个人资料菜单同行、无滚动条 | `reports/acc-1203/26-personal-hover.png` + `ui-personal-hover.json` | 通过 | UIA 节点数 461 → 477（面板确实挂上）；7 行全是「名称 + 路径」同一行（UIA 行名如 `视频 F:/视频`、`桌面 D:/Users/Duanyi/Desktop`），行宽 522 物理 px；面板未设 `max-height`、无纵向滚动条 |
| 3 驱动器去重 | `reports/acc-1203/17-hover-drives.png` + `ui-d3.json` | 通过 | 悬停展开的驱动器面板条目为 `C Win` / `D Program` / `E Office` / `F 数据` / `G photos`，盘符不再重复 |
| 4 管理页两行 | `reports/acc-1203/31-after-drag.png`、`32-after-restart.png` | 通过 | 收藏卡片只有「标题行（右侧带大小）+ 路径行」两行，第三行文件夹图标 + 类型名已消失 |
| 5 收藏拖拽排序 | 前 `ui-dash2.json` → 后 `ui-dash3.json` / `31-after-drag.png`；重启后 `ui-dash4.json`；还原 `ui-dash6.json` | 通过 | 办公分类从 `[办公文件, 赤兔报表, 26年财报]` 被拖成 `[赤兔报表, 26年财报, 办公文件]`；**杀掉应用重启后顺序仍是新值 ⇒ 真落盘**；验收完又用同一功能回拖回原顺序（顺手验了 `before` 落点） |

验收工具：`.superpowers/sdd/acc-1203-ui.ps1`（`launch|windows|dump|shot|hover|click|drag|invoke|desktop`，
UIA 树 + `PrintWindow` 截图 + 物理像素级合成鼠标），证据目录 `reports/acc-1203/`。

### 3.3 推断（未直接观测）

- 「Windows 上 dragover / drop 不派发」是由 wry / tauri 源码 + `tauri.conf.json` 无
  `dragDropEnabled` 键 + 既有症状三方对上得出的；本轮**没有**在真机上抓 WebView2 的事件流做直证
  （真机判据走的是「拖动后顺序是否真的变了」这一行为层证据）。

### 3.4 未验证 / 明确不做

- 未做 commit / push / 发版 / 打 tag（用户未授权）。
- 未动 Rust 侧任何代码，也未改 `src-tauri/tauri.conf.json`（改它会破坏外部文件拖入）。
- 工作区仍有前序会话遗留的脏改动，本轮**没有**碰它们、也**没有**把它们混入本轮改动。
- **超范围观察（待用户裁决）**：文件浏览器左侧的**目录树**仍显示 `Win (C:)` / `Program (D:)` /
  `Office (E:)` / `数据 (F:)` / `photos (G:)`。本轮去重只做在**悬停的驱动器菜单**
  （`drives-nav-panel.vue`）上，目录树组件没动 —— 要不要一并去重需要用户拍板。
- **取数受限**：没走 CDP 调试协议。`WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=--remote-debugging-port=9333`
  对已安装包**不生效**（WebView2 子进程命令行里没有该 flag，Tauri 显式传了 `AdditionalBrowserArguments`），
  要开 CDP 只能改 `src-tauri/tauri.conf.json` 再重新打包。本轮改用 UIA 树 + 物理像素合成鼠标取证，
  不需要 CDP 也拿到了 5 项判据。

### 3.5 收尾状态（2026-12-03 验收结束后）

- **临时产物已清**（可恢复，走 `rm -- "<绝对路径>"`）：`launch-cdp.ps1`、`diag-webview2.ps1`、
  `acc-1203-cdp.cjs`（CDP 路线弃用后的残留）、`verify-source-encoding-2026-12-03.cjs`
  —— 全部在**仓库外**的 `F:\soft\00selfmade\filemanager\` 顶层，已进回收站。
- **取证工具已归档进仓库**（可复用）：`.superpowers/sdd/acc-1203-ui.ps1`（真机 UIA + 物理像素鼠标）、
  `.superpowers/sdd/parse-uia.cjs`（把 UIA dump 解析成导航按钮 / 拖拽手柄归属 / 文本）、
  `.superpowers/sdd/restart-app.ps1`（杀旧实例并拉起已安装包）。
- **机器已恢复常态**：验收期间为合成鼠标点击把窗口置顶（`HWND_TOPMOST`），验收后已重跑
  `restart-app.ps1`（新实例 pid 52528，hwnd 11078748，窗口恢复默认尺寸、不再置顶）。
- **后台任务全部终态**：打包任务与本轮全部前台任务均为 succeeded / canceled，`task_query` 无未终态项。
- **用户数据已还原**：验收中改动的收藏顺序已用同一功能拖回原样
  （`[办公文件, 赤兔报表, 26年财报]`），不把测试痕迹留给用户。

## 4. 本轮改动清单（文件级）

产品代码：

- `src/modules/navigator/components/file-browser/utils/file-browser-sort.ts`（大小排序取值）
- `src/modules/navigator/components/file-browser/composables/use-file-browser-entries.ts`（注入取值函数）
- `src/modules/nav-sidebar/components/personal-nav-panel.vue`（悬停菜单同行 / 加宽 / 去滚动条）
- `src/modules/nav-sidebar/components/drives-nav-panel.vue` + `src/utils/drive-short-label.ts`（驱动器去重）
- `src/modules/dashboard/pages/dashboard.vue`（删第三行 + 指针拖拽改造 11 处）
- `src/modules/dashboard/components/dashboard-order-controls.vue`、`dashboard-category-section-header.vue`（改指针事件）
- `src/modules/dashboard/utils/pointer-drop-target.ts`（**新**）、`src/modules/dashboard/composables/use-pointer-drag-reorder.ts`（**新**）
- `src/stores/storage/utils/favorites-order.ts`（categoryId 归一化）

测试：

- `src/modules/dashboard/utils/__tests__/pointer-drop-target.test.ts`（**新**）
- `src/modules/dashboard/composables/__tests__/use-pointer-drag-reorder.test.ts`（**新**）
- `src/modules/navigator/components/file-browser/utils/__tests__/file-browser-sort-size.test.ts`（**新**）
- `src/stores/storage/__tests__/favorites-order.test.ts`（+2 例）、`src/utils/__tests__/drive-short-label.test.ts`（重写）

文档：

- `AGENTS.md` 新增 **§2.19**（Windows 上 Tauri 吃掉页面内 HTML5 拖放的硬事实 + 四条处置口径）
- `.superpowers/sdd/acc-1203-ui.ps1`、`.superpowers/sdd/parse-uia.cjs`、`.superpowers/sdd/restart-app.ps1`
  （真机取证工具，**ASCII**，本轮新增归档）
- 本文件

已删除（可恢复，走 `rm -- "<绝对路径>"`）：

- `src/modules/dashboard/components/dashboard-tagged-item-meta.vue`（无引用）
- `reports/probe-fav-drag/favorite-drag-probe.test.ts`（诊断用 probe，断言的是**已废弃的 HTML5 链路**，
  留在仓库里会被全量单测扫成假红）

## 5. 下一步

1. **真机验收结论若为「通过」**：本轮即可收口；用户如需要，下一轮再做提交 / 发版（本轮未授权）。
2. **若真机仍有反馈**：优先怀疑两处 —— ① 指针拖拽的手感（阈值 4px、落点指示线）；
   ② 目录大小排序在「大小统计还在算」时的重排时机。
3. **不要**回头改 `src-tauri/tauri.conf.json` 的 `dragDropEnabled`（会破坏外部文件拖入），
   也**不要**升级 wry（MSRV 1.90 限制）。
4. **待用户拍板的超范围项**：文件浏览器左侧的**目录树**仍显示 `Win (C:)` / `Program (D:)` 等重复盘符，
   本轮只去重了**悬停的驱动器菜单**。用户点头后再改目录树组件（改法与 §2.3 同源：
   `src/utils/drive-short-label.ts` 的 `stripDriveLetterSuffix` 可直接复用），改完需重新打包 + 真机复验。

## 6. 本轮踩到的工具坑

- **`reports/` 下的 `*.test.ts` 会被全量单测扫到**：`vitest.config.ts` 只排除了
  `e2e/**`、`.superpowers/**`、`graphify-out/**`、`fixtures-archive/**`，**`reports/**` 不在其中**；
  `eslint .` 同样会扫 `reports/**`。诊断 probe 用完要删。
- **本仓库 eslint 风格很严**：`@stylistic/object-property-newline`（对象属性必须各占一行）、
  `func-style`（必须用函数声明，不能用 `const f = () => {}`）等会大面积报错；
  `npx eslint --fix` 能自动修掉绝大部分（改写文件后要回读中文注释是否完好、确认无 `�`）。
- **本仓库 shell 是 PowerShell**：引号解析会打断 `node -e "..."`，要跑 node 脚本就落成 `.cjs` 再
  `node <file>`；命令写成 `cd "F:/..."; node xxx.cjs`。
- **可恢复删除只有一条路**：`rm -- "<绝对路径>"`（Windows 运行时顶层 `rm` 会走可信启动器；
  直接调 `mavis-trash.cmd` 会被硬安全策略拦下）。
- **`DropPlacement` 在 `@/stores/storage/utils/favorites-order`**，不在 `@/modules/dashboard/utils/drop-placement`；
  后者只导出 `getDropPlacement` / `getElementRect` / `DropAxis` / `DropRect`。
