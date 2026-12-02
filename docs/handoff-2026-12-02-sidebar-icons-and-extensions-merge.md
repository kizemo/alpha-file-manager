<!-- SPDX-License-Identifier: GPL-3.0-or-later -->

# 交接文档：左侧边栏图标调整 + 扩展功能并入设置「拓展功能」（2026-12-02）

## 背景与目标

用户 2026-12-02 的指令有两部分：

1. 核对 batch93-97 接力链（tag 1201-1515）的**台账 + session 链**两证据；链若已死才按
   `docs/relay/ACTIVATION-PROMPT.txt` 重新起链，且不得抢占运行中链的锁。
2. 产品改动（同一轮内一并交付）：
   - 把「设置」图标移到左侧边栏**最底部**；
   - 把「添加网络驱动器」图标**改名为「网络驱动器」**，并移动到「远程连接设置」图标**下方**；
   - **移除「扩展功能」图标**，把扩展功能页面与设置里的「拓展功能」**合并**，并优化该页面的显示。

## 一、接力链核对结论（已完成，链未重启）

两证据齐、结论一致：**该链是正常收口（done），不是死链**，因此**没有**执行
`ACTIVATION-PROMPT.txt`、没有取 `SPAWN_PERMIT`、没有碰 `.relay.lock`。

- 台账证据（`docs/relay.json`，本轮盘上读取）：
  `chain_id=relay-chain-20261201-151519`、`chain_tag=1201-1515`、`max_stages=5`、
  `current_stage=5`、5 个 stage 的 `status` 全为 `done`、顶层 `status="done"`、
  `sessions` 5 条、`updated_at=2026-12-02T00:16:54.0411788+08:00`；notes 覆盖
  batch93→97 各阶段的 DONE/EVIDENCE/OPEN GAPS。
- session 链证据（`session_list`）：`mvs_2c8cf2e8b17d4b46aeda10641edb9d35`（stage1）、
  `mvs_efeee8303bcc4ed090f59fb053ef7626`（stage2）、`mvs_7a6e1fb09f0f41639c026ef2b446b14d`（stage3）、
  `mvs_56bbbb99ee8c4aad9470d8ccd2aa75e5`（stage4）、
  `mvs_546c3b9bcc574976b07cb4cf1ebea7b0`（stage5，标题 `relay-05of05-batch97 nav-sidebar absorption [1201-1515]`）
  全部存在，均 `status=idle` 且 `archived=true`。
- 旁证：交接卡摘要显示 `LOCK_RELEASED holder=mvs_546c3b9bcc574976b07cb4cf1ebea7b0 RELEASE_EXIT=0`。

**边界**：本轮只做本地代码改动，**没有任何 git 写操作**（commit/push/tag/发布分发属人工验收点）。
**未跨项目读交接卡**：`E:\Users\Duanyi\.minimax\.minimax\maintenance\task-state\LATEST.md` 属别的项目，本轮未读。

## 二、产品改动

### A. 左侧边栏（`src/modules/nav-sidebar/nav-sidebar.vue`）

新的图标轨顺序（自上而下）：

1. 导航器（FolderClosed）
2. 仪表盘（Bookmark，悬停出快速访问面板）
3. 远程连接（云图标，悬停出远程面板）
4. **网络驱动器**（Network 图标）← 本轮新增位置
5. 扩展自带的页面图标
6. （弹性空隙）
7. 盘符列表（C:/D:/… 盘符图标）
8. **设置**（齿轮）← 移到侧栏最底部，单独一块 `.nav-sidebar-footer`

具体改动：

- 「设置」从图标轨中间移到**最底部**：新增 `.nav-sidebar-footer` 区块，按钮仍是
  `.nav-sidebar-item` 且带 `value="settings"`、`data-test="nav-sidebar-settings"`，
  所以既有的 e2e 选择器 `button.nav-sidebar-item[value="settings"]` 依然有效。
  图标直接取 `appStore.pages` 里 settings 项自带的 `icon`，没有重复引入 `SettingsIcon`。
- 「添加网络驱动器」→ 改名「网络驱动器」，从盘符列末尾挪到**云图标正下方**，
  类名 `.nav-sidebar-item .nav-sidebar-item--utility`、`data-test="network-drives-button"`；
  点击行为不变，仍打开 `MountDialog mode="network"`。
- 「扩展功能」入口从侧栏移除：渲染源由 `appStore.pages` 改为 `railPages`
  （过滤掉 `settings` 与 `extensions`），路由层也从 `routes` 数组里摘掉了 `extensions`。
- 键盘导航（批次 97 的 ↑/↓/→）选择器补上 `.nav-sidebar-footer button`，
  所以底部设置按钮也在 ↑/↓ 焦点序列里，顺序 = DOM 顺序。
- 旧的 `.nav-sidebar-drive--add` 虚线方框按钮及其 CSS 已移除。

**「远程连接设置」落点的判断（重要口径）**：侧栏图标轨上**从来没有**一颗叫
「远程连接设置」的独立图标——它是悬停云图标后浮出的远程面板里的**第一行**
（`data-test="remote-nav-settings"`，`SettingsIcon` + `t('settings.remote.nav.openSettings')`）。
用户说的「移动到『远程连接设置』图标下方」按**图标轨顺序**理解，即放在云图标下面一位；
这条口径已写进代码注释（`nav-sidebar.vue` 的 `FORK-MODIFICATION 2026-12-02` 注释块）。
若用户本意是放进悬停面板内部、排在「远程连接设置」那一行下面，则只需把该按钮
搬进 `remote-nav-panel.vue`，改动面很小。

### B. i18n（`src/localization/messages/*.json`，17 个语言包）

新增键 `networkDrives`（扁平顶层键，插在 `mapNetworkDrive` 之后）：

| 语言 | 值 | 语言 | 值 |
| --- | --- | --- | --- |
| en | Network drive | ru | Сетевой диск |
| ch | 网络驱动器 | sl | Omrežni disk |
| de | Netzlaufwerk | tr | Ağ sürücüsü |
| es | Unidad de red | ur | نیٹ ورک ڈرائیو |
| fa | درایو شبکه | vi | Ổ đĩa mạng |
| fr | Lecteur réseau | pt | Unidade de rede |
| he | כונן רשת | it | Unità di rete |
| hi | नेटवर्क ड्राइव | ja | ネットワークドライブ |
| hy | Ցանցուցային սարդի | | |

- 旧键 `mapNetworkDrive` **保留**（挂载对话框标题仍在用），只是侧栏入口不再用它做标签。
- 17 个语言包全部逐个插入并逐个 JSON.parse 校验通过；`en.json` 仍是源语言包。

### C. 扩展功能并入设置「拓展功能」（由 worker 执行，写集与 A/B 不重叠）

- `src/modules/extensions/pages/extensions.vue` **已删除**，主体提成
  `src/modules/extensions/components/extensions-manager.vue`（市场 / 已安装 / 依赖三块逻辑只有这一份）。
- `src/modules/settings/ui/categories/extensions/index.vue` 变成合并后的分类：
  主区域 = `<ExtensionsManager />`（带标题 + 副标题），下方是默认收起的可折叠「扩展配置」区，
  里面并排放 `<ExtensionsList />`（扩展配置项）与 `<MarketSources />`（市场源配置），
  两块用 `repeat(auto-fit, minmax(min(100%, 320px), 1fr))` 响应式网格。
- 路由：`routes` 数组里移除 `extensions`（它同时是侧边栏数据源），
  新增独立隐藏路由 `extensionsRoute`（`/extensions`）→ 重定向到设置页「拓展功能」分类。
  机制：`routes.ts:55` 的 `redirect(to)` 调 `buildSettingsCategoryLocation('extensions', to.query)`
  → `/settings?settingsCategory=extensions`（原 `tab` / `editBinaries` 原样保留）
  → `settings.vue` 的 `route.query.settingsCategory` watcher（immediate）→ `clearSearch()` + `setRouteCategory()`
  → store `currentTab` getter 优先返回这个**不落盘**的覆盖 → `view.vue` 的 `categoryComponentMap.extensions` 渲染。
  用户手动切分类时 `nav-item.vue` 会 `router.replace` 摘掉 URL 上的 `settingsCategory`，覆盖即让位。
- 旧引用全部改到合并后的入口：`sigma.app.openExtensions` → `push({name:'settings',query:{settingsCategory:'extensions'}})`；
  binary-edit 的 `?tab=installed&editBinaries=id` → 经重定向落到 `/settings?settingsCategory=extensions&tab=installed&editBinaries=id`；
  Alt+5（`switchToExtensionsPage`）→ `push({name:'extensions'})` → 走同一重定向。
- 已知边界：已经在 `/settings?settingsCategory=extensions` 且搜索框有内容时再执行「打开扩展功能」，
  地址不变、搜索态保留（Vue Router 判为重复导航），需手动清搜索。

## 三、已验证 / 推断 / 未验证

**已验证（本轮真跑）**

- 侧栏改动的 `eslint` + `stylelint` 对该文件均 0 error / 0 warning（自动修复过一轮后复跑通过）。
- 17 个语言包逐个 `JSON.parse` 通过；`npm run verify-changelog` → `OK CHANGELOG.md 覆盖当前版本`。
- `npm run verify:sandbox` → 全部扩展入口 PASS（0 violations / 20 patterns）。
- **worker 改动落地后的全量门禁**（worker 收尾时刻跑，退出码全 0）：
  `npm run ts`（vue-tsc --build）→ 0；`npm run test:unit:run` → **374 个测试文件 / 4027 个用例全过**；
  `npm run lint:eslint:check` → 0；`npm run lint:stylelint:check` → 0。
- 接力链两证据（台账 + session 链）逐条读盘核对。
- **打包已跑通（r2 轮）**：`npm run tauri:build` → `BUILD_EXIT=0`，日志 `reports/build-2026-12-02-r2.log`；
  产物 `src-tauri/target/release/alpha-file-manager.exe`（2026/12/2 01:18，88,700,416 B，
  SHA256 `326C4325BC8B8FDD94C334A73CC2270AF9239B9F3449E5604DE8616B26769112`）与
  `release/local-builds/Alpha File Manager_4.0.2_x64-setup.exe`
  （46,934,999 B，SHA256 `34F4FD160C164A010BD2AD73CBD853FBE78D25A0E60A554BB81C61ED9A297CD8`）；
  bundle 内含 `settingsCategory` / `networkDrives` / 中文「网络驱动器」。
- **「设置齿轮不可见」是自造抓屏管线的假象，应用本身正确（本轮坐实）**：
  - 读源码确认 DOM 顺序 = header → items → spacer → drives → footer(设置)；footer 与
    `.app-layout__main` 是 `.app-layout` 的 flex 兄弟列（`src/layouts/window/app.vue`），
    **不存在「侧栏比可视区高出一个工具栏」的错位**。
  - 数据链完好：`src/stores/runtime/app.ts` 的 `pages` 由 `src/router/routes.ts` 推导，
    routes 含 `settings`（`icon: SettingsIcon`）；已发布 bundle 内可见
    `q=k(()=>n.pages.filter(...))`（railPages）、`K=k(()=>n.pages.find(xe=>xe.name==="settings"))`、
    `M(rt(K.value?.icon),{size:18,...})`（footer 齿轮渲染）。
  - **无 Tauri 后端的 DOM 取证通道**：Node 静态服务器伺服 `dist/` + headless Edge
    （`--headless=new --dump-dom --screenshot`）渲染出完整 DOM（334,514 B），
    其中含 `nav-sidebar-settings`，footer 内是完整齿轮 SVG（`lucide-settings`）；
    截图 `reports/_dev-shot.png` 显示齿轮就在侧栏最底部。DOM 片段存 `reports/_footer-dom.txt`。
  - **裁切根因**：PowerShell 进程 DPI-unaware，`GetWindowRect` 返回**逻辑** 2208×1200，
    而 `PrintWindow` 按**物理** 3864×2100 绘制 ⇒ 旧截图只抓到窗口左上角，窗口底部从未进图，
    齿轮自然「消失」。用 `GetDpiForWindow`(=168, scale=1.75) 换算后重抓：
    `reports/_window-full-physical.png`（3864×2100 全窗）与
    `reports/_rail-bottom-physical.png`（x0..260, y1680..2100）→ **齿轮可见，位于 C:/D:/E:/F:/G: 盘符图标之下**。
- **合并页真机截图**（真窗口，`SetForegroundWindow` + `SendKeys "%5"` 跳到 设置→拓展功能）：
  `reports/_extensions-merged-page.png` → 左侧分类「拓展功能」高亮，主区有 市场/已安装(3)/依赖项 页签、
  搜索、刷新、全部/官方/第三方 筛选、精选卡片（Focus Sync、Git Tools）。
- **本轮再去掉一个重复标题**：设置分类内的 `<h3>{{ t('pages.extensions') }}</h3>` 与设置页外壳标题重复
  （外壳「拓展功能」+ 分类内「扩展功能」一屏两个近义标题），已删，只留副标题 `t('extensions.subtitle')`；
  对应单测不断言标题，无需改测试（`src/modules/settings/ui/categories/extensions/__tests__/index.test.ts`
  只断言 `.extensions-category`、`.extensions-manager-stub`、折叠区默认收起）。
- 本轮复跑：`npm run ts` → `TS_EXIT=0`；`npm run lint:stylelint:check` → `STYLELINT_EXIT=0`；
  定向 vitest（settings 扩展分类）→ 2/2 过；`npm run lint:eslint:check` → **0**
  （先前 84 个错全来自本轮自造探针脚本 `reports/_cdp.mjs`、`reports/_serve.mjs`，已用
  `mavis-trash.cmd --` 可恢复回收，复跑归零）。
- **全量单测独占复跑**（不与 cargo 并行）：`npm run test:unit:run` → `UNIT_EXIT=0`，
  **374 个测试文件 / 4027 个用例全过**（日志 `reports/gate-unit-r2-2026-12-02.log`）。
  先前那一轮的 `Worker exited unexpectedly`（373/374 文件、4023 用例）＝**与 cargo 并行抢资源**，
  独占复跑即全绿，**不是代码回归**。
- **最终打包成功（r6 轮）**：`npm run tauri:build` → `BUILD_EXIT=0`，
  `Finished release profile in 7m 29s`，日志 `reports/build-2026-12-02-r6.log`；
  产物 `src-tauri/target/release/alpha-file-manager.exe`（2026/12/2 10:10:37，88,700,416 B，
  SHA256 `1BAB269B51FD6C443A05AB07BA130E4CADFB939DB8C24BBAA85CF8C66D488EBF`）、
  `release/local-builds/Alpha File Manager_4.0.2_x64-setup.exe`（10:11:23，46,937,289 B，
  SHA256 `73527A2FD04595C2EE78A064C181CEDADEE5C737E212BF379074FBB569975319`）。
  该版本**含本轮去重标题的改动**。
- **最终真机截图（跑新构建，DPI=168 正确换算；2026-12-02 11:19–11:21 重抓，来源＝加固装置 `build-fb4.cmd` 产出的新 exe）**：
  - `reports/_final-rail-bottom.png`（12,031 B）→ 侧栏最底部、盘符图标（C:/D:/E:/F:/G:）**下方**就是设置齿轮；
  - `reports/_final-rail-top.png`（32,064 B）→ 侧栏顶部图标轨（导航器 / 仪表盘 / 云 / **网络驱动器**，扩展功能图标已移除）；
  - `reports/_final-rail-column.png`（17,551 B）→ 整列侧栏（顶部 5 个图标 + 盘符 + 底部齿轮，无扩展图标）；
  - `reports/_final-settings-page.png`（289,050 B）→ 点底部齿轮后打开的设置页，分类列表含「拓展功能」；
  - `reports/_final-extensions-top.png`（216,126 B）→ 设置「拓展功能」合并页：**只有一个**「拓展功能」标题 +
    副标题「浏览并管理来自社区的扩展程序」+ 市场/已安装(3)/依赖项 页签 + 搜索 + 刷新 + 全部/官方/第三方 筛选
    ⇒ 本轮「删掉分类内重复标题」已生效；
  - 全窗 `reports/_final-window-physical.png`（329,990 B，3864×2100）、整页 `reports/_final-extensions-page.png`（405,682 B）。
- 旧产物 `alpha-file-manager.exe.old-20261202`（88,689,664 B）已用
  `mavis-trash.cmd --` **可恢复回收**（本轮 app 关闭后执行）。

**本轮追加：任务中断复盘与修复（已完成）**

- 复盘文档：`docs/postmortem-2026-12-02-interruption.md`（时间线 / 根因 / 鉴别法 / 已验证·推断·未验证 / 防复发清单）。
- **根因定性：不是产品代码缺陷、也不是打包失败**，是两层操作缺陷叠加：
  1. **「等长任务」方式错**：门禁被拆成多个后台任务 + 每等一次再开一条等待命令；
     而**前台等待超过 60 秒会被自动转成新的后台任务** ⇒ 未终态任务只增不减 ⇒ 累积触发运行时额度闸门
     「禁止结束本轮」⇒ **中断发生在收口那一步，活其实已经干完了**。
  2. **打包工具链选错**：工具链目录名写漏 `-pc-windows-msvc` ⇒ 回退到 stable；而本机 **stable(1.97.1) 的标准库是残缺桩**
     （`libcore-*.rlib` 仅 2,314,352 B，1.90 为 58,969,112 B）⇒ 251 条 `can't find crate for 'std'` 错误，
     看着像代码坏了。鉴别法：同一个 hello-world，1.90 exit 0 / stable exit 1。
- **已落地修复（4 项）**：
  ① `npm run check` 一条跑完门禁 + 只查同一 task_id + 有未终态任务不许收工（`AGENTS.md` §0.2 新增 4 条铁律）；
  ② `.superpowers/sdd/build-fb4.cmd` 重写（纯 ASCII；锁定 1.90 工具链 + **libcore 体积预检**（<20 MB 判残缺 ⇒ 退出码 3）
     + `preflight` 参数 + 内部 `> reports\build-guarded.log 2>&1` 重定向）；
  ③ `scripts/vitest-run.mjs` 加 `--maxWorkers` 上限（`max(2, min(cpus-1, 8))`，可命令行覆盖）；
  ④ `home-page-content.e2e.js` 改 URL 直达导航（见上一节）。
- **已验证**：`build-fb4.cmd preflight` → `cargo 1.90.0 / rustc 1.90.0 / [build] preflight ok` / exit 0。
- **门禁抓到本轮自造缺陷（已修）**：`npm run check` 首轮 exit 1，报 `scripts/vitest-run.mjs:34:28 @stylistic/arrow-parens`
  （单参数箭头函数不得带括号）—— 是上一轮改 `vitest-run.mjs` 时我自己引入的，**不是产品回归**；
  已改为 `argument => ...` 并把注释统一成中文后复跑。
- **门禁一条命令复跑全绿（收口证据）**：`npm run check` → **exit 0**，日志 `reports/gate-check-2026-12-02-r2.log`。
  分段结果：`ts` ✅ → `lint:eslint:check` ✅ → `lint:stylelint:check` ✅ → 单测 **374 文件 / 4028 用例全过**
  （日志打印 `[vitest] cpus=20 maxWorkers=8` ⇒ **worker 上限确实生效**，耗时 176.13s）→ `verify-changelog` ✅
  （`OK CHANGELOG.md 覆盖当前版本，条目顺序正确`）→ `verify:sandbox` ✅（`RESULT: VALID (0 violations / 20 patterns)`，两个扩展都 PASS）。
- **工作树与后台任务状态**：本轮**无 git 写操作**；`git status` 的 163 项改动全是接力链既有未提交内容 + 本轮改动；
  `*.log` 被 `.gitignore` 忽略 ⇒ 新增门禁日志不污染版本库；收工前 `task_query` 确认**无未终态后台任务**。
- **加固后的打包装置跑通完整构建（本轮复核的最后一项）**：`build-fb4.cmd`（无参数）→
  `cargo 1.90.0 / rustc 1.90.0 / preflight ok` → `npm run tauri:build` → **`FB4_EXIT=0`**，
  Rust `Finished release profile [optimized] target(s) in 9m 54s` + `Finished 1 bundle at:`；日志 `reports\build-guarded.log`。
  ⇒ 「加固后的装置只验过 preflight」这个缺口**已闭合**。
- **新产物（由加固装置产出，哈希当场回读盘上）**：
  `src-tauri\target\release\alpha-file-manager.exe`（88,689,664 B，2026-12-02 11:06:38，
  SHA256 `3F7C1C4AE6E305A11052143BDA678072B31C8C92591BD9AFD936049CA1C02501`）；
  `release\local-builds\Alpha File Manager_4.0.2_x64-setup.exe`（46,944,510 B，11:06:36，
  SHA256 `AFFB41810DFFD8EB0BF75780C10769C3855B672CF89A530F612D61B6A81CAEEE`）。
- **新构建的 dist 含本轮标记**：`settingsCategory` 命中 2 个 js、`networkDrives` 命中 3 个 js ⇒ 本轮改动确实进了包。
  （与 r6 源码完全相同：r6 之后只改了 `docs/`、`AGENTS.md`、`scripts/vitest-run.mjs`、`e2e-webdriver/`，都不进前端包。）
- ✅ **「新构建真机界面重新取证」这项待办已闭合（本轮最后一段补完）**：先前抓到空白/转圈帧的根因**不是应用缺陷**，
  而是抓屏管线的两个错：① PowerShell 进程 DPI-unaware ⇒ `GetWindowRect` 给逻辑尺寸、`PrintWindow` 按物理尺寸绘制，
  **窗口底部从未进图**；② 在 DPI-unaware 进程里用物理尺寸位图调 `PrintWindow`，窗口内容会按 1:1 逻辑像素只画进**左上角**，其余留白。
  改为**先 `SetProcessDPIAware()` 再抓**后，真机画面全部取到（运行实例＝加固装置产出的新 exe，pid 786424，窗口 3864×2100）：
  - 侧栏整列（`reports/_final-rail-column.png`）：logo / 文件夹 / 仪表盘 / 云 / **网络驱动器（树状图标）** ⇒ **无扩展图标**；
  - 侧栏最底部（`reports/_final-rail-bottom.png`）：盘符图标 E/F/G 之下就是**设置齿轮**（点击命中态）；
  - 设置页整屏（`reports/_final-settings-page.png`）：左侧分类列表含「拓展功能」；
  - 合并后的拓展功能页（`reports/_final-extensions-page.png` / `_final-extensions-top.png`）：
    **只有一个「拓展功能」标题** + 副标题「浏览并管理来自社区的扩展程序」+ 市场/已安装(3)/依赖项 页签 + 搜索 + 刷新 + 全部/官方/第三方 筛选 + 精选卡片。
  ⇒ 三项侧栏改动 + 扩展合并，**在新构建的真机 exe 上全部拿到界面证据**。
  仍存边界：设置分类页里默认收起的「扩展配置」区位于首屏之下（未单独拍照），其存在由 DOM 证据与单测保证。

**推断（未单独跑证据）**

- （已由真机截图消除）合并后的设置分类版式观感，原先只做了结构性核对，现已有截图级证据。

**未验证 / 遗留**

- **打包轮次记录（r2 → r6）**：r2 成功（01:18 那版）；r3 失败＝工具链目录名写错
  （`1.90.0-x86_64-msvc` 不存在，真实是 `1.90.0-x86_64-pc-windows-msvc`）；
  r4 失败＝误选 cargo **1.85.0**（项目要求 rustc 1.90.0）；
  r5 失败＝误选 **stable 1.97.1**（本机 stable 的标准库是残缺桩，详见第五节）；
  **r6 成功**（见上，含本轮去重标题改动）。
  更早的失败根因（已坐实，非代码问题）：Rust 库编译成功（45 warnings，无 error），
  失败发生在最后「替换产物 exe」这一步：
  `failed to remove file ...\alpha-file-manager.exe` → `拒绝访问。 (os error 5)`。
  Windows 不允许删除/覆盖**正在运行**的 exe ⇒ cargo 删不掉旧文件就写不进新文件。
  两种修法都用过：① 重命名腾出文件名（不打断用户 app）；② 关掉 app 后重跑。
- ~~本轮 `npm run test:unit:run` 出现 1 个 worker 崩溃~~ → **已排除**：
  独占复跑全绿（374 文件 / 4027 用例，`UNIT_EXIT=0`）。
- **eslint 的 84 个报错全部来自本轮自造的探针脚本**（`reports/_cdp.mjs`、`reports/_serve.mjs`，
  `eslint .` 会扫到 `reports/`），**不是产品代码**；两个脚本已用 `mavis-trash.cmd --` 可恢复回收，
  收口时需复跑 eslint 确认归零。
- e2e（webdriver）未跑（`e2e-webdriver` 无 node_modules，需装依赖 + edgedriver + tauri-driver + debug 构建，成本高）。
- ~~**既存漂移（与本轮无关）**：`e2e-webdriver/test/specs/home-page-content.e2e.js` 仍期望
  `button.nav-sidebar-item[value="home"]`~~ → **本轮已按口径修好**：
  口径＝**保留 `/home` 页面本身，只是侧栏不再提供入口**（`homeRoute` 仍注册为 `/home`，根路径 `/` 现重定向到 navigator）。
  改法：测试改用 URL 直达导航（与 `nav-sidebar.e2e.js` 里已有的 `browser.url('/extensions')` 写法一致）：
  `await browser.url('/home'); await waitForPathname('/home');`
  **仍未跑 e2e 全批验证**（`e2e-webdriver` 无 node_modules，需装依赖 + edgedriver + tauri-driver + debug 构建，成本高，待人工决定）。

## 四、证据路径

- 接力链台账：`docs/relay.json`、`docs/relay/chain-start-2026-12-01-batch93-97.md`、`docs/relay/ACTIVATION-PROMPT.txt`
- 侧栏：`src/modules/nav-sidebar/nav-sidebar.vue`（模板 452-724 行、样式 699-830 行为本轮改动区）
- 路由：`src/router/routes.ts`、`src/router/index.ts`
- 设置分类：`src/modules/settings/ui/categories/extensions/index.vue`
- 扩展主体：`src/modules/extensions/components/extensions-manager.vue`
- i18n：`src/localization/messages/*.json`（新增键 `networkDrives`）
- 本文档：`docs/handoff-2026-12-02-sidebar-icons-and-extensions-merge.md`
- 打包日志：`reports/build-2026-12-02-r2.log`（首轮成功）、`reports/build-2026-12-02-r6.log`（**最终成功**）
- 门禁日志：`reports/gate-unit-2026-12-02.log`、`reports/gate-unit-r2-2026-12-02.log`（**最终全绿**）、`reports/eslint-2026-12-02.log`
- **本轮 `npm run check` 一条命令门禁日志**：`reports/gate-check-2026-12-02.log`（首轮 exit 1：eslint 抓到 `vitest-run.mjs` 风格错）、
  `reports/gate-check-2026-12-02-r2.log`（修复后复跑）
- **中断复盘**：`docs/postmortem-2026-12-02-interruption.md`
- **约定更新**：`AGENTS.md` §0.2「验收与构建」（新增 4 条铁律）、§0.3 装置地图（`build-fb4.cmd` / `test:unit:run` 两行）、§2.17（本机打包工具链硬事实）
- **加固装置**：`.superpowers/sdd/build-fb4.cmd`（`preflight` 参数只跑预检）、`scripts/vitest-run.mjs`（`--maxWorkers` 上限）
- **最终真机截图（2026-12-02 11:19–11:21 重抓，来源＝加固装置 `build-fb4.cmd` 产出的新 exe）**：
  `reports/_final-rail-top.png`（32,064 B）、`reports/_final-rail-bottom.png`（12,031 B）、
  `reports/_final-rail-column.png`（17,551 B）、`reports/_final-settings-page.png`（289,050 B）、
  `reports/_final-extensions-top.png`（216,126 B）、`reports/_final-window-physical.png`（329,990 B，3864×2100）、
  `reports/_final-extensions-page.png`（405,682 B）
- **已作废的帧（勿引用）**：11:11 那批抓屏产出过空白/转圈帧（`reports/invalid-blank-rail-bottom-pw.png` 即其中一张空白裁切），
  已于 11:21 被上面这组有效帧覆盖；引用前以本条为准。
- 早期真机截图（结论已由上面这版取代）：`reports/_window-full-physical.png`、`reports/_rail-bottom-physical.png`、
  `reports/_extensions-merged-page.png`、`reports/_dev-shot.png`、`reports/_dev-dom.html`、`reports/_footer-dom.txt`

## 五、本轮工具坑

1. **shell 是 PowerShell**（不是 bash）：`&&` 可用，但直接执行带引号的可执行文件路径要加调用运算符 `&`，
   否则报「表达式或语句中存在意外的标记」。`cd "F:/..."` 这种正斜杠路径可用。
2. **cargo 代理缺失**：`cargo`/`cargo-miri` 等代理只剩 `cargo-tauri.exe`，必须把
   `.rustup\toolchains\<toolchain>\bin` 显式加进 PATH 才能 `tauri build`。
   **两个坑叠在一起**：
   - 工具链目录名要写全（`1.90.0-x86_64-pc-windows-msvc`，不是 `1.90.0-x86_64-msvc`），
     否则报 `failed to run 'cargo metadata' ... program not found`（r3 轮）。
   - 动态探测时**不能取第一个** `toolchains\*\bin\cargo.exe`：本机有 1.85.0 与 1.90.0 两套，
     取到 1.85.0 会报 `rustc 1.85.0 is not supported by the following packages: aes@0.9.3 requires rustc 1.89 /
     alpha-file-manager@4.0.2 requires rustc 1.90.0`（r4 轮）。
     正确做法＝**按版本号过滤**：`cargo --version` 解析出版本，取 `>= 1.90.0` 的那个再注入 PATH。
   **但「按版本号过滤」本身也有坑（r5 轮）**：`Get-ChildItem toolchains | Sort-Object Name -Descending` 的降序把
   `stable-x86_64-pc-windows-msvc` 排在 `1.90.0-...` **前面**，于是选到了 stable 的 cargo(1.97.1)。
   而这台机器上的 **stable 工具链标准库是残缺的**：`libcore-*.rlib` 只有 2.3 MB（纯元数据桩），
   真正的实体在同名 `.rmeta` 里 ⇒ 任何 crate 编译都报
   `only metadata stub found for rlib dependency 'rustc_std_workspace_core'` + `can't find crate for 'std'`（251 个错误）。
   **鉴别性验证**（同一个 hello world 两个工具链各编一次）：
   `1.90.0` 工具链 exit=0；`stable` 工具链 exit=1 且报上面那句 ⇒ 一眼分清是工具链坏了还是代码坏了。
   **正确做法**：直接用本项目 rustup override 指向的
   `C:\Users\Duanyi\.rustup\toolchains\1.90.0-x86_64-pc-windows-msvc\bin`，
   并设 `RUSTUP_TOOLCHAIN=1.90.0-x86_64-pc-windows-msvc`；不要按目录名排序猜。
3. **`npm run tauri:build` 会改仓库文件**：`sync-version` 会写 `src-tauri/tauri.conf.json` 的版本号
   （本轮确认已是 4.0.2，实际未产生 diff）。
4. **e2e 与旧上下文**：侧栏按钮的 e2e 选择器是 `button.nav-sidebar-item[value="<routeName>"]`，
   改图标位置不改变选择器；只有**移除**某个页面入口才会让对应 e2e 变红。
5. 接力链判活**只认两证据**（台账 + session 链），`LATEST.md` 属别的项目，不可作为本项目进度依据。
6. **DPI 裁切（关键坑，本轮栽过）**：PowerShell 进程默认 DPI-unaware，`GetWindowRect` 返回**逻辑**尺寸，
   而 `PrintWindow` 按**物理**像素绘制 ⇒ 位图比窗口小，只截到窗口左上角，**窗口底部从未进图**。
   必须用 `GetDpiForWindow` 换算：位图尺寸 = 逻辑尺寸 × dpi/96（本机 dpi=168 ⇒ scale=1.75，2208×1200 → 3864×2100）。
   曾据此误判「设置齿轮不可见」，实际是**抓屏管线裁切造成的假象**。
7. **安全策略会拦整条命令**：脚本里出现 `Remove-Item`（哪怕在 else 分支）会被硬拦下，**整条命令都不执行**；
   `mavis-trash.cmd` 必须用**规范绝对路径** `E:\Users\Duanyi\.minimax\.minimax\bin\mavis-trash.cmd`，
   裸名 `mavis-trash` 会被判「不可信、可能选到别的可执行文件」而拒绝。
   `Set-Location` + 写文件同一条命令也会被拦（「工作目录变更后无法安全校验写入目标」），
   改用绝对路径 + `npm --prefix <root>`。
8. **`eslint .` 会扫到 `reports/`**：本轮自造的探针脚本（`_cdp.mjs` / `_serve.mjs`）造成 84 个 stylistic 报错，
   看起来像产品代码问题。临时脚本应放仓库外，或用完立刻 `mavis-trash` 回收。
9. **Tauri 单实例插件**：`tauri-plugin-single-instance` 会让第二个实例立即退出，
   `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=--remote-debugging-port` 挂不上 CDP（实测端口不监听）。
   替代通道＝Node 静态伺服 `dist/` + headless Edge `--dump-dom` / `--screenshot`，无需 Tauri 后端即可渲染完整 DOM。
10. **PowerShell 回调里建集合**：EnumWindows delegate 里 `New-Object System.Collections.Generic.List[object]` 会得到 null，
    要用 `@()` + `$script:found +=` 或 `[Type]::new()`。
11. **`bmp.Save()` 必须在 `Dispose()` 之前**，否则图片写不进去。
12. **大输出外置为 artifact**；`task_output` 返回 receipt 时要带 `next_offset` 续读，别以为任务是空的。
13. **前台等待超过 60 秒会被自动转成新的后台任务**（2026-12-02 中断复盘，本轮真栽过）：
    每等一次新开一条「等待」命令 ⇒ 未终态后台任务只增不减 ⇒ 累积后触发运行时额度闸门「禁止结束本轮」，本轮收不了尾。
    正解：`npm run check` 一条命令跑完；等长任务**只查同一个 task_id**；收工前确认没有未终态任务。
14. **门禁会抓到「上一轮自己改的东西」，先分清是不是产品回归**（2026-12-02）：本轮 `npm run check` 首轮 exit 1，
    报的是我自己改的 `scripts/vitest-run.mjs` 的 eslint 风格错（`@stylistic/arrow-parens`），
    而同一天还发生过一次 `Worker exited unexpectedly`（并行抢资源、非断言失败）—— 两者都不是产品缺陷，但成因完全不同，别混为一谈。
15. **`rustup` 工具链目录名不能写漏后缀**：`1.90.0-x86_64-pc-windows-msvc` 写漏成 `1.90.0-x86_64-pc-windows`
    ⇒ 路径不存在 ⇒ **静默回退到默认工具链（stable，残缺桩）**，于是「明明指定了 1.90 却还是报 std 找不到」。
16. **cargo 的终止行带反引号**（2026-12-02）：原文是 `Finished \`release\` profile [optimized] target(s) in 9m 54s`，
    正则写成 `Finished release profile` 会**漏判** ⇒ 等待器一直等不到。
17. **守日志的等待器别只看 `tail 8` 行**（2026-12-02）：构建后段的 publish 阶段日志会把终止标记挤出窗口 ⇒ 永远等不到；
    本轮白等到超时后手动停掉。**要么守更宽的窗口，要么直接等构建任务自身的退出码**（`FB4_EXIT=0` 才是权威）。
18. **重启应用后别急着抓屏**（2026-12-02）：冷启动到界面渲染完成要几十秒，抓早了得到空白页/转圈；
    本轮第一次抓屏全空白，差点误判成界面缺陷。抓屏前先等渲染，或先确认窗口内容非空。
19. **`PrintWindow` 在 DPI-unaware 进程里按 1:1 逻辑像素绘制**（2026-12-02 最后一段）：
    位图给的是物理尺寸（3864×2100），窗口内容却被按逻辑像素（2208×1200）画进**左上角**，其余留白
    ⇒ 看起来像「应用只渲染了一个角」「底部是空的」。正解：**先 `SetProcessDPIAware()`，再 `GetWindowRect` + 同尺寸位图 `PrintWindow`**，
    一次拿到整窗。取不到设置齿轮时先查这一条，别急着判产品缺陷。
20. **`ShowWindow(h, SW_RESTORE)` 会把最大化窗口还原成小窗**（2026-12-02）：本轮为抢前台焦点顺手调了它，
    窗口从 3864×2100 变成 2208×1200，坐标全变。要最大化用 `SW_MAXIMIZE(3)`，**不要用 RESTORE(9)**。
21. **点击坐标 = 图像物理坐标 + 窗口原点**（2026-12-02）：齿轮在图像 (54, 2035)、窗口原点 (-12,-12)
    ⇒ 屏幕坐标 (42, 2023)。按显示缩放比（1280/3864）直接换算会点空。
22. **别用「亮度扫描」在整条侧栏上定位图标**（2026-12-02）：盘符字母与图标同样亮，扫描区间一旦跨到浅色面板就会连成一大片，
    聚类拿到的「最底簇」是平均值 ⇒ 坐标全错（本轮因此点空了两次）。**正解＝放大裁图人工确认一次位置，之后按已知物理坐标直接点**。
