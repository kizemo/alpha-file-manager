# Batch 93+ · 上游剩余项评估与排期（2026-12-03）

- **文档性质**：规划文档。本批次**不写产品代码**、不改接力装置、不发版、不 commit。
- **承接**：`docs/plan-2026-11-28-batch83-upstream-inventory.md`（下称「盘点台账」）的 §8 只排到批次 **92**（84–92 已在接力链 9 个阶段中跑完）。本文补齐**台账点名的 5 个剩余上游项**、§2.6/§2.7 两个欠账，并把 4.0.2 收口挂账与 2026-12-03 未发版改动合并进同一条排期。
- **测量基准**：HEAD = `8d2a9846`（`docs(handoff): record 4.0.2 dual-channel publish results`）；上游本地快照 `upstream/main` = `719b2dd3`（本轮**未 fetch**，见 §9）。

---

## 0. 结论速览（先给人看的版本）

| 项 | 上游 commit | 一句话结论 | 建议批次 | 要你拍板？ |
|---|---|---|---|---|
| `#656` 文件操作/目录监听/LAN 分享 review fixes | `440a8b42` | 命中 29%，但命中率低 ≠ 缺陷还在（AFM 是深度分叉的 fork）⇒ **不做整包移植，改为逐条缺陷复核** | **95** | 否 |
| `#655` pre-release review fixes | `19fa6158` | 命中 9%、7 文件 107 行、与已落地的 #654/#662 重叠 ⇒ 与 #656 **合批逐条过** | **95** | 否 |
| `#661` WebKit 合成关闭时跳过主题过渡 | `e6602fcd` | 命中 24%、AFM 无 `src-tauri/src/webview_compositing.rs`；Windows/WebView2 上触发条件不成立 ⇒ **降级为观察位** | **97（条件位）** | 否 |
| 拖拽后「抓取」光标卡住 | `7f7b6e01` | 命中 **0%**、28 行 3 文件、两个落点文件 AFM **都在**，且 AFM 用的正是上游判定「不充分」的旧 CSS 做法 ⇒ **5 项里性价比最高，真机复现后优先做** | **94** | 否 |
| 导航面板键盘导航 / 切换面板保留行 | `bd28f69f` + `5a374462` | 命中 10% / 0%，上游整套新建目录 AFM **不存在**；AFM 已有自有侧栏信息架构 ⇒ **建议不整体移植，只吸收两个能力**；这是产品决策 | **不默认排期**（拍板后进 97） | **是** |
| `view-filter.ts` 测试补齐（AFM 自有欠账） | 无（上游在 `#651` 补过 105 行） | 只加测试、零回归风险、不占上游移植窗口 ⇒ **排最早** | **93** | 否 |
| flatpak 托盘图标依赖声明 | `2cfd0d22` | 命中 **0%**（0/2），2 行分钟级，台账 §2.6 自评「顺手做」但 84–92 一直没顺手 | **93** | 否 |
| 4.0.2 / 3.24.3 收口挂账（winget、真机点验、本地化 changelog） | — | 全是发布/真机侧欠账，不能靠单测收口 ⇒ **集中到一个必须打包验收的批次** | **96** | 否 |
| 2026-12-03 未发版产品改动（侧栏去「主页」+ 默认导航器，schema 34→35） | — | 已在工作树、未提交未发版 ⇒ 留「随下一次发版收口」位置 | **96** | 否 |
| 接力链能否直接用于 93+ | — | **不能直接起**：台账 `status=done` 且 9/9 阶段已耗尽，且工作树 30 条脏改动未提交。两步人工前置后可用 | — | **是** |

---

## 1. 评估口径（唯一可信的那把尺）

**只用** `scripts/audit-upstream-port.mjs` 的「**新增行命中率**」口径，且只统计源码文件（排除 `src/localization/messages/`、`package-lock.json`、`Cargo(.cef)?.lock`、`public/changelog/`、`.github/workflows/`、`README.md`、`CHANGELOG.md`）。

- 为什么不能用别的：AFM 与上游 merge base 在 2026-08-27，历史移植是**重写移植而非 cherry-pick**，`git cherry` 会把所有上游 commit 判成「未移植」，GitHub compare 同理 ⇒ 盘点台账 §1.2 已证伪，本文沿用该结论。
- 脚本自述的能力边界（`scripts/audit-upstream-port.mjs:1-15`）：100% **不代表逐字节一致**；它只能可靠区分「完全没做」和「做了但改写过」。所以本文对所有 <90% 的项都**不直接判定「缺陷仍在」**，而是给出「需条目化复裁」的下一步动作。
- 脚本头部用法注释写的是 `.cjs`，实际文件是 `scripts/audit-upstream-port.mjs`；且它没有「只测指定 commit」的入参。要取单项数字得用等价口径的单发 node 内联脚本（口径、NOISE 规则、逐行匹配与脚本一致），本文数字即由此取得。
- **本文自定的经验分档线**（盘点台账未定义分档线）：≥90% 视为「基本已落地」、40–89% 视为「落地但需复裁」、<40% 视为「明显未落地」。使用前请知悉这是本文的约定，不是台账的约定。

### 1.1 五个点名项在 HEAD 的实测

| 上游 commit | 台账 §3.x | 台账记录 | **HEAD 实测** | 核心新增文件在 HEAD | 判定 |
|---|---|---|---|---|---|
| `440a8b42` #656 | §3.8 | code 27% | **29%**（318/1113，缺文件 0） | AFM 侧落点文件齐全 | 明显未落地（整包） |
| `19fa6158` #655 | §3.9 | code 6% | **9%**（8/85） | 7 文件小改，无新增文件 | 明显未落地 |
| `e6602fcd` #661 | §3.10 | code 24% | **24%**（19/80） | `src-tauri/src/webview_compositing.rs` **不存在** | 未落地 |
| `7f7b6e01` 拖拽光标 | §3.11 | code 0% | **0%**（0/28） | `src/utils/smooth-dnd-cursor.ts` **不存在** | 未落地 |
| `bd28f69f` 导航面板 | §3.12 | code 10% | **10%**（31/310，缺 9 个文件） | `src/modules/navigator/components/navigation-panel/` **不存在** | 未落地 |
| `5a374462` 切换面板保留行 | §3.12 | code 0% | **0%**（0/111） | `nearest-rect.ts`、`navigator-pane-switch.ts` **不存在** | 未落地 |
| `2cfd0d22` flatpak 托盘图标 | §2.6 | code 0% | **0%**（0/2） | 落点 `flatpak/com.sigma-file-manager.app.yml` **在** | 未落地 |

台账数字与本文数字的差（#656 27→29、#655 6→9）来自 84–92 移植新增的行，**差值未逐行归因**，见 §9。

### 1.2 顺带复测：84–92 已排批项在 HEAD 的命中率

用来确认「接力链那 9 个阶段确实落了地」，同时暴露 4 个未复裁项（→ §7）。

| commit | 对应项 | 台账 | HEAD | 结论 |
|---|---|---|---|---|
| `73014274` | #658 归档解压 | 26% | **96%** | 已落地 |
| `82e15e9d` | #659 反斜杠 | 15% | **93%** | 已落地 |
| `01803aeb` | #577 面板可见性 | 16% | **100%** | 已落地 |
| `c88a5457` | #652 预览自动加载 | 10% | **100%** | 已落地 |
| `feaa10a0` | #575 展开 `~` | 20% | **98%** | 已落地 |
| `8a67fe82` | #654 扩展沙箱 | 0% | **100%** | 已落地 |
| `19f83a92` | #580 大小写重命名 | 20% | **85%** | **待复裁** |
| `420732e4` | #660 损坏恢复 | 20% | **86%** | **待复裁** |
| `c25fcc3c` | #662 操作撤销 | 13% | **39%** | 待复裁（符号级已见等价，见 §7） |
| `fd9dc0a6` | #649 停止重复重扫 | 0% | **48%** | 待复裁（符号级已见等价，见 §7） |
| `f5834c2b` | 通知显示受影响路径 | 11% | **100%** | 已落地 |
| `a7e7d05a` | #578 默认终端 | 5% | **99%** | 已落地 |
| `34ca059c` | 单一终端子菜单 | 24% | **100%** | 已落地 |
| `5bccf209` | #579 | 6% | **94%** | 已落地 |
| `a21aab1c` | #650 | 12% | **92%** | 已落地 |
| `c8852e74` | #653 | 0% | **100%** | 已落地 |

已核实存在、支撑上述判定的 AFM 侧基建（逐个 `Test-Path` 回读为 True）：`src/modules/extensions/runtime/extension-frame-policy.ts`、`src/utils/expand-leading-tilde.ts`、`src/utils/rename-conflict.ts`、`src/utils/shorten-path.ts`、`src/utils/operation-toast.ts`、`src/utils/default-terminal.ts`、`src/composables/file-operation-undo.ts`、`src/stores/runtime/dir-sizes.ts`、`src/stores/runtime/platform.ts`、`src-tauri/src/dir_size/`、`src-tauri/src/dir_enumerator.rs`、`src-tauri/src/terminal/custom.rs`、`src-tauri/src/terminal/windows_path.rs`。

> 注意：上面这些文件与具体批次的对应关系**未在盘上逐条核对**（无 commit→批次映射记录），本文不主张「某文件属于某批次」，只主张「这些能力在 HEAD 确实存在」。

---

## 2. 五项逐项评估

格式统一为：**AFM 现状对照 → 成本 / 风险 / 价值 → 建议批次 → 是否需拍板**。

### 2.1 `#656` 文件操作 / 目录监听 / LAN 分享 review fixes · `440a8b42`

- **AFM 现状对照**：上游 30 文件 1456 行，重心在 Rust（`src-tauri/src/file_operations.rs` +1313、`src-tauri/src/dir_watcher.rs` +447、`src-tauri/src/lan_share/handlers.rs` +131、`src-tauri/src/app_updater.rs` +27、`src-tauri/src/delete_job.rs` +6、`src-tauri/src/extensions/misc.rs` +30、`src-tauri/src/utils.rs` +23）与前端 `src/modules/navigator/components/file-browser/file-browser-conflict-dialog.vue`(+18)、`src/modules/navigator/components/file-browser/file-browser-grid-card.vue`(+8)（台账 §3.8）。HEAD 实测命中 **29%**（318/1113），**缺文件数 0** —— 上述落点文件在 AFM **全部存在**（本轮逐个 `Test-Path` = True），但绝大多数新增行不在。AFM 有自有的 `src/utils/rename-conflict.ts`，说明冲突处理这条线 AFM 早已自行改写。
- **成本**：**大**（台账估 3–5 天）。整包移植不现实（同一文件 AFM 已大幅分叉）；正确做法是**把上游这 1456 行拆成「缺陷条目清单」，逐条判定 AFM 是否已用别的方式修过**。
- **风险**：**中**。Rust 侧涉及文件操作与目录监听，是回归最敏感的区域；且 4.0.2 前后刚做过大目录删除 / junction 相关改动（见 `docs/handoff-2026-11-30-user-reported-3-bugs-release.md` §2.2）。
- **价值**：**中，且不确定**。价值高低取决于复裁结果——如果 AFM 已各自修过，则整批价值趋近于零。
- **建议批次**：**95**（与 #655 合批做条目化复核）。
- **需用户拍板**：否（纯工程判断）。

### 2.2 `#655` pre-release review fixes · `19fa6158`

- **AFM 现状对照**：上游 7 文件 107 行（`src-tauri/src/app_updater.rs` +38、`src-tauri/src/file_operations.rs` +4、`src-tauri/src/app_dirs.rs` +1、`src/modules/extensions/pages/extension-page.vue` +10、测试 +32；台账 §3.9）。HEAD 命中 **9%**（8/85），无新增文件；上述落点在 AFM 均存在（`src/modules/extensions/pages/extension-page.vue` 本轮 `Test-Path` = True）。台账已指出与 **#654 / #662 有重叠**——这两项在 HEAD 分别是 100% 和 39%，重叠部分很可能已经跟着落地。
- **成本**：**小-中**（台账估 1–2 天逐条过）。
- **风险**：**中**。条目分散（更新器、路径、扩展页各一），逐条判定适用性即可，无架构影响。
- **价值**：**小-中**，属于「别人发版前踩出来的坑，看一眼我们有没有」。
- **建议批次**：**95**（与 #656 同一批，共用「review-fixes 条目化复裁」这套动作，省一次上下文切换）。
- **需用户拍板**：否。

### 2.3 `#661` WebKit 合成关闭时跳过主题过渡 · `e6602fcd`

- **AFM 现状对照**：HEAD 命中 **24%**（19/80）；上游新增的 `src-tauri/src/webview_compositing.rs`（31 行）在 AFM **不存在**（`git ls-files` 全仓 0 命中）；台账记的部分落点（`src/stores/runtime/platform.ts` +6、`src/stores/schemas/user-settings.ts` +2）在 AFM 有对应文件。
- **成本**：**小**（台账估 1 天）。
- **风险**：**低**（平台能力探测 + 条件分支）。
- **价值**：**低——在 Windows 上几乎为零**。台账 §3.10 已判定「AFM 走 WebView2，该 bug 的触发条件在 Windows 上不成立 ⇒ 价值主要是跨平台一致性」。AFM 确有 flatpak 发布线（`flatpak/com.sigma-file-manager.app.yml` 存在），所以 Linux/WebKitGTK 侧**可能**受影响，但**未真机验证**（§9 第 6 条）。
- **建议批次**：**97 条件位**——只有在 batch 96 之后确认「AFM Linux 包在合成关闭时确实掉帧」才做；否则长期挂观察，不投入。
- **需用户拍板**：否。

### 2.4 拖拽后「抓取」光标卡住不消失 · `7f7b6e01`

- **AFM 现状对照**：HEAD 命中 **0%**（0/28）。上游只动 3 文件 28 行：新增 `src/utils/smooth-dnd-cursor.ts`(21)，改 `src/modules/tab-bar/tab-draggable/tab-draggable.vue`(+5) 与 `src/modules/navigator/components/file-browser/file-browser-list-columns-editor.vue`(+2)（台账 §3.11）。盘上核实：`src/utils/smooth-dnd-cursor.ts` **不存在**（`git ls-files` 全仓 0 命中），而**两个落点文件都在**。
- **关键证据**：AFM 现在用的是**上游当初判定不充分的那套做法**——`tab-draggable.vue:85` 与 `:93` 靠 CSS 给被拖元素 `.draggable-list__item--drag-active` 加 `cursor: grabbing`。上游后来的结论是「光标样式必须加在 document 上，因为指针其实悬在拖拽幽灵图上」，于是改用 JS 在 `documentElement` 上设置/清理。⇒ **AFM 大概率带着同一个瑕疵**（拖拽结束后光标卡在抓取态）。
- **成本**：**小-中**（台账估 1 天；新增 21 行工具 + 两处各 5/2 行接入）。
- **风险**：**中偏低**（交互层、可回滚），但**前置条件是真机复现**——台账 §3.11 自己写了「AFM 是否有同样问题需在真机上确认」。
- **价值**：**中-高**。用户每天拖标签页/拖列宽，看得见摸得着；且这是 5 项里**唯一「落点齐全 + 0% 命中 + 有缺陷证据」**的项。
- **建议批次**：**94**（先真机复现，复现即移植；若复现不了，把结论写进 handoff 并关闭该项）。
- **需用户拍板**：否。

### 2.5 导航面板键盘导航 / 切换面板保留行 · `bd28f69f` + `5a374462`　**← 需用户拍板**

- **AFM 现状对照**：HEAD 命中 **10%**（31/310，缺 9 个文件）与 **0%**（0/111，缺 `nearest-rect.ts` 及其测试）。上游整套新建目录 `src/modules/navigator/components/navigation-panel/`（444 行）在 AFM **不存在**，`navigator-pane-switch.ts` 同样不存在。AFM 的对应物是**自有侧栏**：`src/modules/nav-sidebar/nav-sidebar.vue`（挂 `src/modules/nav-sidebar/components/quick-access-panel.vue` 与 `src/modules/nav-sidebar/components/remote-nav-panel.vue`，配 `src/modules/nav-sidebar/utils/group-favorites-by-category.ts`、`src/modules/nav-sidebar/utils/quick-access-section-order.ts`），另有 `src/stores/runtime/navigator.ts`、`src/stores/runtime/navigator-selection.ts`、`src/stores/runtime/navigator-icons.ts`。盘上核实：AFM 代码里**没有** `openFolders` 面板实现（只在上游翻译残留 json 里出现该词）。
- **产品决策建议（我的判断）**：**不要引入第二套面板。** 理由三条：
  1. AFM 的侧栏已经是一套独立信息架构（快速访问按类别分组 + 自定义顺序 + 远程面板），再叠上游那套「导航面板」等于同一个屏幕两个真相，用户不知道哪个是入口；
  2. 上游 `bd28f69f` 是一次**面板重构**（新建整套组件目录），不是补丁；搬过来等于替换 AFM 自有侧栏的一部分，回归面覆盖「找不到盘符/快速访问丢失」这类高危投诉；
  3. 真正有价值的其实只是两个**能力**，而不是那套面板：① 面板内**键盘导航**（上下键、回车进入）② **切换面板时保留选中行/滚动位置**。这两条可以在 AFM 的 `nav-sidebar` 上嫁接（借鉴 `nearest-rect.ts` 的矩形最近邻思路，但不搬组件树）。
- **成本**：整体移植 3–5 天（台账估），且含产品决策；**只吸收两个能力**估 2–3 天。
- **风险**：**中-高**（信息架构改动 + 侧栏是高频入口）。
- **价值**：**中**（对键盘用户和长列表用户明显，对普通用户弱）。
- **建议**：**默认不排期**。若你拍板「吸收两个能力」，插到 **97**；若拍板「整套移植」，需要单独出一份设计稿再开批次号（不属于本文排期范围）。
- **需用户拍板**：**是**——「AFM 要不要第二套面板 / 还是只吸收键盘导航 + 保留行这两个能力」。

---

## 3. `view-filter.test.ts` 欠账排在哪个 batch、为什么

- **事实**：`src/utils/view-filter.ts` **存在**、`src/types/view-filter.ts` **存在**（台账 §2.7 记 174 行、基于 minimatch），而 `src/utils/__tests__/view-filter.test.ts` 在 HEAD **确实不存在**（本轮 Test-Path 回读 = False）。上游在 `#651` 里补了 105 行测试。
- **排期**：**batch 93**（最早一批）。
- **为什么排最早，三条理由**：
  1. **不占上游移植窗口**：这是 AFM 自有资产的护栏欠账（台账原话「不必等上游」），与任何上游 commit 无依赖关系，可以在等待真机/打包的空档做；
  2. **零回归风险**：只加测试文件，不改被测代码，不可能引入用户可见缺陷；
  3. **收益前置**：过滤规则（`view-filter`）后续批次可能被间接触碰（文件浏览相关改动），护栏先立起来，后面的批次才敢动。
- **风险级别**：**低**。

---

## 4. 4.0.2 / 3.24.3 收口挂账，怎么和 93+ 合并

挂账项来自 `docs/handoff-2026-11-30-user-reported-3-bugs-release.md` §6（第 3、4、5 条）与 `docs/handoff-2026-11-30-release-4.0.2.md` §七。合并原则：**凡是要靠「装上包点一下」才算收口的，不许散落在上游移植批次里，集中到一个必须 `npm run tauri:build` 的批次**（家规：`tauri dev` 不得用于界面验收）。

| 挂账项 | 盘上现状（本轮核实） | 归属 |
|---|---|---|
| junction 删除的端到端真机点验 | 仅有单测 `scan_and_delete_never_follow_a_directory_junction` 判定，真机未点验（3.24.3 台账 §3.2 自评「推断」） | **96** |
| `#577` / `#662` / `#578` 界面点验 | 三项命中率分别 100% / 39% / 99%，但都只有单测覆盖 | **96** |
| winget 清单每次都要手工开 PR | `docs/winget/manifests/k/` 与 `docs/winget/check-manifest.mjs` 均存在；`winget.yml` 因 public fork 不跑 Actions 而从未启用 | **96**（固化「发版即产出清单 + 手工 PR 检查单」，不改 CI 不动 release 流程） |
| 本地化 changelog 缺口 | **本轮实测**：`public/changelog/` 下 15 个子目录（`assets` + 14 语种）；`ch/changelog.md:3` 最新条目是 **`[4.0.1]`**（缺 4.0.2），其余 **13 个语种停在 `[3.22.0]`**（抽样 de/es/ja/ru 一致）。根 `CHANGELOG.md:3` 已是 `[4.0.2]`。`scripts/verify-changelog.mjs:103-145` 把这当作**非阻断警告**（回退英文条目），所以门禁没拦 | **96**（补齐或明确「有意只留英文」并写进发布 SOP） |
| terminal 列表实机观感 | 4.0.2 台账 §七第 3 条：以 Rust 单测覆盖，未新造 GUI 判据 | **96**（若要观感证据，需要另开一条 GUI 判据） |
| 2026-12-03 未发版改动：侧栏去「主页」+ 默认导航器 | 工作树里未提交：`src/router/routes.ts`、`src/router/index.ts`、`src/composables/use-init.ts`、`src/modules/settings/ui/categories/general/startup-page.vue`、`src/utils/last-route.ts` 等；`src/stores/schemas/user-settings.ts:28` 已是 `USER_SETTINGS_SCHEMA_VERSION = 35`（schema 34→35）；`git diff --stat -- src/` = 10 文件 +133/−25 | **随下一次发版收口**：进 **96** 做真机点验 + 迁移夹具复核；**本任务不发版、不 commit** |

> **发版收口占位（必须保留）**：schema 34→35 属于**用户设置结构变更**，一旦提交就必须跟着一个版本号走，并在 handoff 里记录「旧版本用户升级后默认导航器/启动页的实际表现」。在下一版发布前，这批改动不得被后续批次覆盖或回退。

---

## 5. Batch 93 → 97+ 排期（沿用盘点台账 §8 表格形式，扩展列）

> 家规不变：**每个批次单独开批次号 → 单独过门禁 → 单独出 handoff**。批次内不夹带无关重构。

| 批次 | 主题 | 涉及上游 commit / PR | 内容 | 预估规模 | 验收口径 | 风险 |
|---|---|---|---|---|---|---|
| **93** | 护栏与分钟级顺手项 | 无（上游参考 `#651` 测试 / `2cfd0d22`） | ① 新增 `src/utils/__tests__/view-filter.test.ts`；② `flatpak/com.sigma-file-manager.app.yml` 补托盘图标依赖声明（2 行）；③ 顺带做 §7 四项的**符号级复裁（只读，不改代码）**并把裁决写进本文件 §7 | 小（0.5–1 天） | `npm run check` 全绿（含 vitest / verify-changelog / sandbox-gate）；flatpak 侧只做静态声明核对 | **低** |
| **94** | 可感知的交互瑕疵 | `7f7b6e01` | 先真机复现「拖拽后抓取光标卡住」；复现则新增 `src/utils/smooth-dnd-cursor.ts` 并接入 `tab-draggable.vue` / `file-browser-list-columns-editor.vue`；不复现则记录证据关闭该项 | 小（1 天） | `npm run check` + `npm run tauri:build` 装包点验（拖标签页、拖列宽，看光标释放）；复测 `7f7b6e01` 命中率应从 0% 抬到 ≥90% | **低-中** |
| **95** | review-fixes 条目化复裁 | `440a8b42`（#656）、`19fa6158`（#655） | 把两个 commit 拆成缺陷条目清单 → 逐条判定 AFM 是否已另行修复 → **只补真缺的**（Rust 为主，前端两处冲突对话框/网格卡片） | 大（3–5 天，含复裁） | `cargo test --lib --offline` + `npm run check`；每条缺陷在 handoff 里留下「已修 / 不适用 / 本轮补」三态之一 | **中-高** |
| **96** | 真机与发布侧收口（含 12-03 改动随发版收口） | 无（收口既有已提交/待提交改动） | junction 端到端点验、`#577`/`#662`/`#578` 界面点验、terminal 列表观感判据、本地化 changelog 补齐（`ch` 缺 4.0.2 + 13 语种停在 3.22.0）、winget 手工 PR 检查单固化、**12-03 侧栏去「主页」+ 默认导航器（schema 35）随发版收口** | 中（2–3 天，主要是构建与点验等待） | 一次 `npm run tauri:build` 产物覆盖全部点验项，逐条留截图/日志路径；发版须先获用户批准 | **低**（发布动作本身受闸门约束） |
| **97** | 条件位 / 待拍板池 | `e6602fcd`（#661）、`bd28f69f`+`5a374462`（导航面板）、上游 fetch 后的新 commit | 只在条件满足时进入：① 用户拍板「吸收导航面板两个能力」；② 确认 AFM Linux/flatpak 线受 #661 影响；③ fetch 后新出现的上游增量需重新盘点 | 视选择而定（导航面板能力吸收约 2–3 天） | 对应能力真机点验；新增项按 §1 口径重新测命中率 | **中-高**（含未定项） |
| **97+** | 常态位 | — | 每累计 2–3 个上游窗口做一次 §1 口径的增量盘点（复用 `.superpowers/sdd/b83/` 下的 `audit-full-scope-v3.mjs` / `audit-classify.mjs` 思路），产出新的三档清单 | 小-中 | 新盘点文档 + 本文件追加一节收口 | 低 |

**排序依据**：① 零风险护栏先行（93）→ ② 落点齐全、缺陷有证据、成本最低的优先（94）→ ③ 工作量大且价值不确定的延后并改成条目化（95）→ ④ 所有真机/发布欠账集中一次打包（96）→ ⑤ 需拍板与条件项单列不占主线（97）。

---

## 6. 明确不做 / 从排期里剔除

- **`#656`、`#655` 整包 cherry-pick 式移植**：AFM 与上游深度分叉，整包搬运在技术上不可行、在评审上不可判定。改为条目化复裁（batch 95）。
- **上游整套导航面板组件树**：见 §2.5 产品建议，默认剔除，只保留「能力吸收」作为可选。
- **`#661` 在 Windows 线投入**：触发条件不成立，剔除，降级为 97 观察位。

---

## 7. 待复裁（84–92 里 4 个低于分档线的项）

命中率 <90% 有两种可能：**重写移植导致行不匹配**（好事），或**真没做完**（坏事）。本文只做了符号级抽查，因此如实标注裁决强度。

| commit | 项 | HEAD | 已做的抽查 | 裁决强度 |
|---|---|---|---|---|
| `fd9dc0a6` | #649 大目录停止重复重扫 | **48%** | `src/stores/runtime/dir-sizes.ts` 有 `QUICK_SCAN_GAVE_UP_STATUSES:51`、`QUICK_SCAN_TIMEOUT_MS:64`、`quickScanGaveUpPaths:101`、`clearGaveUpMarks:232`、`getGaveUpPaths:300`；`src-tauri/src/dir_enumerator.rs` 存在 | 倾向「功能等价已落地」，**未逐项对拍** |
| `c25fcc3c` | #662 通用文件操作撤销 | **39%** | `src/composables/file-operation-undo.ts` 导出 `createRenameUndo` / `showRenamedToast` / `createMoveUndo` / `createTrashUndo`（撤销面**比上游更宽**） | 倾向「已落地且超出」，**未逐项对拍** |
| `19f83a92` | #580 只改大小写的重命名 | **85%** | 仅确认 `src/utils/rename-conflict.ts` 存在 | **未复裁**，batch 93 第 ③ 项处理 |
| `420732e4` | #660 损坏设置/工作区恢复 | **86%** | 无 | **未复裁**，batch 93 第 ③ 项处理 |

⇒ **batch 93 的第 ③ 项动作**：对 #580 / #660 做符号级 + 行为级复裁（只读），把裁决结果写回本节，避免下一个人重复怀疑。

### 7.1 batch 93 第 ③ 项复裁裁决（2026-12-01，只读复裁，未改产品代码）

复裁对象为 §7 表中裁决强度为「未复裁」的两项：`19f83a92`（#580）与 `420732e4`（#660）。
两项都已落地，**低命中率来自重写移植的行不匹配，不是缺陷仍在**。裁决强度：**符号级 + 行为级**（行为级＝跑通仓库内既有单测）。

#### 7.1.1 `19f83a92` #580 只改大小写的重命名 ⇒ 裁决：**已落地，且部分实现超出上游**

AFM 侧对应物（逐个 `Test-Path` / 符号检索回读）：

| 上游 #580 落点 | AFM 侧 | 备注 |
|---|---|---|
| `src-tauri/src/file_operations.rs` +1134（`RenameConflict` 枚举、`names_equal_case_insensitive`、`volume_is_case_insensitive`、`classify_rename_conflict`） | `src-tauri/src/file_operations.rs:1831-1918` | 枚举与三个函数的**签名与语义逐条对齐**，AFM 侧多了中文文档注释；`volume_is_case_insensitive` 注释明写「FORK-MODIFICATION（批次 87，上游 #580）」 |
| `src-tauri/src/dir_reader/path_volume.rs`（`resolve_path_volume_case_sensitive` 的错误分支由 `Ok(true)` 改为 `Ok(false)`） | `src-tauri/src/dir_reader/path_volume.rs:65-77` | 三处错误分支均为 `Ok(false)`，与上游修法一致 |
| `src-tauri/src/dir_size.rs` +268（`PATH_ALIASES` 别名表 + 缓存键重映射） | `src-tauri/src/dir_size.rs:156`（`PATH_ALIASES`）、`:188`（`canonical_cache_path`）、`:1052`（`remap_cached_path`）、`:1085`（`remap_size_cache_keys`） | 四个关键符号齐全，并带 `src-tauri/src/dir_size/tests.rs:936-961` 的专属单测 |
| `src/composables/record-renamed-path.ts`（新增 41 行） | `src/composables/record-renamed-path.ts` + ` `src/composables/__tests__/record-renamed-path.test.ts` | AFM 侧为**新增文件 + 专门单测**，上游无该测试文件 |
| `src/utils/rename-conflict.ts`（新增 65 行） | `src/utils/rename-conflict.ts` + `src/utils/__tests__/rename-conflict.test.ts` | 齐全 |
| `src/composables/use-dir-entry-actions.ts`、`use-file-browser-selection.ts` | `src/composables/use-dir-entry-actions.ts`、`src/modules/navigator/components/file-browser/composables/use-file-browser-selection.ts` | 齐全 |
| `src/modules/navigator/components/tree-view/**`（`use-directory-tree.ts`、`directory-tree.ts`、`use-directory-tree.test.ts`） | **AFM 无 `tree-view` 目录**（`src/**/tree-view/**` 0 命中） | AFM 侧栏无「目录树视图」这套结构 ⇒ 该落点**不适用**，非缺陷 |
| `src/stores/runtime/{dir-sizes,item-counts,link-metadata,clipboard}.ts`、`src/stores/storage/{user-settings,user-stats,workspaces}.ts`、`src/utils/{file-operation-paths,rekey-path-map}.ts` | 同名文件全部存在 | 「改名后把各处缓存的键搬到新路径」这条链路的接收端齐全 |

行为级证据（`.superpowers/sdd/b93/cargo-test-lib.log`，`cargo test --lib --offline`，**1883 passed / 0 failed / 6 ignored**，exit 0）：

```
test file_operations::tests::classify_rename_conflict_allows_case_only_source_when_folding ... ok
test file_operations::tests::classify_rename_conflict_does_not_treat_the_same_name_as_case_only ... ok
test file_operations::tests::case_only_listing_treats_a_single_stored_name_as_the_same_file ... ok
test file_operations::tests::case_only_listing_rejects_a_separate_exact_name ... ok
test file_operations::tests::case_only_listing_allows_the_stored_name_when_it_is_already_the_target_case ... ok
test file_operations::tests::case_only_listing_refuses_when_the_directory_cannot_be_read ... ok
test file_operations::tests::case_only_rename_needs_intermediate_when_direct_rename_misses_the_new_case ... ok
test batch_rename::conflict::tests::pure_case_only_rename_stays_allowed ... ok
test batch_rename::conflict::tests::case_only_target_hitting_unchanged_sibling_is_blocked ... ok
```

⇒ 上游 #580 的行为契约（「只改大小写要放行、撞上同名兄弟要拦、大小写不敏感卷要折叠比较、两步改名失败要记账」）在 AFM 侧**有单测逐条覆盖且全绿**。AFM 还多出上游没有的 `batch_rename` 套件与 `record-renamed-path` 前端单测。
**未验证**：真机（Windows 卷）实际改名行为未点验；AFM 的 `tree-view` 落点因该结构不存在而无从对拍。

#### 7.1.2 `420732e4` #660 损坏设置/工作区恢复 ⇒ 裁决：**已落地，且覆盖面超出上游**

AFM 侧对应物：

| 上游 #660 落点 | AFM 侧 | 备注 |
|---|---|---|
| `src-tauri/src/startup_storage_bootstrap.rs` +259（`StorageFileRecovery` 枚举、`recover_user_storage_files`、`recover_storage_file`、`.backup` / `.corrupt` 后缀） | `src-tauri/src/startup_storage_bootstrap.rs:92`（`restore_storage_file_from_backup`）、`:121`（`archive_damaged_storage_file`）、`:152`（`recover_storage_file`）、`:197`（`recover_user_storage_files_in_user_data_dir`）、`:484`（`recover_user_storage_files`） | 齐全，且 `StorageFileRecovery` 语义相同（`RestoredFromBackup` / `ResetToDefaults`） |
| 存储文件槽位数 | 上游 `UserStorageFileRecoveries = [Option<...>; 4]` | **AFM 是 `[Option<...>; 5]`**（`user_storage_file_paths` 返回 5 个路径，多出 `remote_connections`）⇒ **覆盖面比上游更宽** |
| `src-tauri/src/utils.rs`（`write_file_atomically` 上移） | `src-tauri/src/utils.rs:340`（`write_file_atomically`），`src-tauri/src/windows_installation.rs:33` 改为 `pub use crate::utils::write_file_atomically;` | **与上游同一改法**（把原子写从 windows_installation 提到 utils 供共用） |
| `src-tauri/src/lib.rs`（`setup_handler` 里调 `recover_user_storage_files`） | `src-tauri/src/lib.rs:793-796` | 齐全 |
| `src/composables/use-init.ts` + `src/localization/messages/*.json` | `src/composables/use-init.ts:66`（`showStartupStorageRecoveryNotice`）+ `src/stores/storage/utils/startup-storage-{bootstrap,recovery-notice}.ts` + 17 个语言包 | 前端通知链齐全；AFM 另有两份**专属前端单测**（`src/stores/storage/__tests__/startup-storage-bootstrap.test.ts`、`startup-storage-recovery-notice.test.ts`），上游无 |

AFM 与上游的一处**刻意分歧**（AFM 侧注释已写明，非缺陷）：上游在「把坏档挪到 `.corrupt`」失败时直接 `ResetToDefaults` 收场；AFM 改成「存档失败也不中断恢复流程，后面照样尝试从备份恢复」，且只保留最近一份坏档存档（Windows 上 `fs::rename` 目标已存在会失败，而这是常态）。

行为级证据（同一次 `cargo test --lib --offline`，1883 passed / 0 failed）：

```
test startup_storage_bootstrap::tests::recovers_every_user_storage_file_including_remote_connections ... ok
test startup_storage_bootstrap::tests::restores_truncated_storage_file_from_backup ... ok
test startup_storage_bootstrap::tests::resets_empty_storage_file_without_backup_and_keeps_damaged_copy ... ok
test startup_storage_bootstrap::tests::does_not_restore_from_damaged_backup ... ok
```

⇒ 上游 #660 的行为契约（坏档检出、备份恢复、无备份则重置并留 `.corrupt` 存档、坏备份不得用于恢复、全部存储文件都覆盖）在 AFM 侧**有单测逐条覆盖且全绿**。
**未验证**：真机启动时损坏 `user-settings.json` 的端到端恢复未点验（该场景会动用户真实数据，属 batch 96 真机点验范围）。

#### 7.1.3 本次复裁的诚实边界

1. 行为级证据全部来自**仓库内既有单测**，AFM 侧本次**未新增**任何 #580/#660 相关测试；本轮是只读复裁。
2. 真机行为（Windows 卷上的大小写改名、损坏设置启动恢复）**未点验**。
3. 上游快照仍是 `upstream/main` = `719b2dd3`，**未 fetch**；上游若在此之后改了 #580/#660 的语义，本裁决不覆盖那部分。
4. §7 表中另两项（`fd9dc0a6` #649 48%、`c25fcc3c` #662 39%）本轮**未做逐项对拍**，裁决强度维持「倾向已落地 / 未逐项对拍」不变。

---

## 8. 接力链（`docs/relay/`）能否直接用于 93+

**只给结论，不改装置文件**（装置属另一会话写集：`docs/relay/*` 与 `AGENTS.md` 当前都是未提交的 `M` 状态）。

### 8.1 四闸门现状

装置与闸门实现位置：`docs/relay/relay-ledger.ps1`（原子锁 / 台账闸门 / 写集指纹 / 回写 CAS）、`docs/relay/relay-lock.ps1`、`docs/relay/start-relay.ps1`、`docs/relay/relay-spawn.ps1`；规则说明在 `docs/AGENT-RELAY.md`、`docs/RELAY-SOP.md`、`docs/RELAY-ADAPTATION.md`。台账 append-only 保护见 `docs/relay/relay-ledger.ps1:25`、`:115`（`stages`/`sessions`/`notes`/`ledger_docs`/`blocked_on`/`human_checkpoints`/`stop_conditions` 只追加）、`:119`（允许的写动作含 `set_status`、`bump_current_stage`、`next_session_id`）；阶段上限校验见同文件 `:351-358`（`current_stage` 超出 `max_stages` 判 DANGLING）。

| 闸门 | 93+ 场景是否仍满足 | 说明 |
|---|---|---|
| 原子锁（`FileMode.CreateNew`） | **满足** | 与批次号无关；`docs/relay/` 下留有 `.relay.lock.stale.1795930231229` 陈旧锁文件，需确认启动器会清理/改名而不是把新链挡死 |
| 台账闸门（有 `in_progress` / running+`next_session_id` / `blocked` / **阶段耗尽** ⇒ 拒起链） | **不满足 → 挡** | `docs/relay.json` 现状：`goal = "batch84-92 upstream port"`、`status = "done"`、`current_stage = 9`、`max_stages = 9`、9 条 stages 全 `done` ⇒ 阶段已耗尽。`blocked_on[0]` 是历史残留（append-only 闸门使人都删不掉），**不是活跃阻塞**，勿据此误判 |
| 写集指纹 | **有风险** | 工作树当前 **30 条脏**（25 个 `M` + 5 个 `??`）：`AGENTS.md`、`docs/AGENT-RELAY.md`、`docs/RELAY-*.md`、`docs/relay/*` 整套装置、`src/` 下 12-03 产品改动 10 文件 +133/−25、`_notes-4.0.1.md`、`_releases-4.0.1.json`、`docs/plan-relay.md`、`src/router/__tests__/`。指纹是「起链时快照」，脏本身不硬挡起链，但装置自改/外部会话同改交叠文件时会判外部改动而中止 |
| 回写 CAS（重读盘比对 sha256，只追加） | **满足** | 机制与批次无关；前提同上——先提交，让基线干净 |

### 8.2 起链指令（现状，勿凭记忆改写）

用户指令原文来自 `docs/relay/ACTIVATION-PROMPT.txt`：

```
follow docs\relay\ACTIVATION-PROMPT.txt to start the relay chain
```

启动器退出码：`0` 可起链 / `2` 工作区或 host 闸门拒 / `3` 已有链、台账 blocked 或**阶段耗尽** / `4` 锁被别的会话持有。

### 8.3 结论与前置动作

**结论：接力链可以直接服务于 93+ 批次，但现在按下去会 `exit 3`（阶段耗尽 + `status=done`），不能直接起。需要两步人工前置：**

1. **人工重置台账**——按 SOP 只有人能把 `docs/relay.json` 的 `status` 改回 `running`，并把 `goal` 换成 batch 93+ 目标、`current_stage` 归零、`max_stages` 与 `stages` 按 §5 的 93→97 重列（5 条），同时给每阶段挂新的 `ledger_docs`（上一链的阶段台账是 `docs/relay/stage-1-inventory.md` … `docs/relay/stage-9-inventory.md`，**按阶段号命名** ⇒ 93+ 链若沿用同号会与上一链撞名，起链前需决定命名策略）。
2. **先提交脏工作树，分两簇**：`docs/relay/*` + `AGENTS.md` 等接力装置簇、`src/` 下 12-03 产品改动簇（含 schema 35）。否则链上任何阶段的写集指纹/CAS 都可能因这些交叠改动而中止。

另外 `docs/relay/ACTIVATION-PROMPT.txt` 当前仍指向 `docs/plan-relay.md` 并写着 **max stages 6**，与 `docs/relay.json` 的 9 阶段、以及本文的 5 阶段计划**三处不一致**——这是上一链留下的文档漂移，属于必须人工修的项，但**本任务不动它**（装置写集归另一会话）。

**需用户拍板**：93+ 是否重新起接力链（含上面两步是否本轮就交给人工执行）。

---

## 9. 未验证 / 推断清单

1. **上游快照滞后**：本轮**禁止 `git fetch`**，「剩余项」只在本地快照 `upstream/main` = `719b2dd3`（2026-11-26 前后）内成立；该快照之后上游新 commit 一律未知 ⇒ §5 的 97+ 常态位就是为此预留。
2. **命中率低 ≠ 缺陷仍在**：AFM 是深度分叉的 fork，`<40%` 只能说明「上游新增行不在 AFM」，不能说明「上游修的 bug 我们还有」。§2.1 / §2.2 的条目化复裁才是判据，本文未做。
3. **#580 / #660 未复裁**（§7）：85% / 86% 落在灰区，本文不下结论。
4. **台账全量数字未重跑**：LANDED 569 / REVIEW 151 / BEHIND 739 这三个数取自盘点台账 §9 正文转述，**台账自评属「推断」级**（v3 脚本只重算分类、不重新测量）。本文未全文读取 `.superpowers/sdd/b83/audit-classify.txt`、`.superpowers/sdd/b83/audit-full-scope-v3.txt` 复核 ⇒ **以台账原文与这两个产物为准**。
5. **`7f7b6e01` 的瑕疵未真机复现**：§2.4 的「AFM 大概率带同一缺陷」是从 CSS 实现方式推断的（`tab-draggable.vue:85`、`:93`），实际观感需 batch 94 装包点验。
6. **AFM Linux/flatpak 线是否受 `#661` 影响未验证**：只核实了 flatpak 清单存在。
7. **「吸收导航面板两个能力」的成本 2–3 天是估算**，未做嫁接点勘察；嫁接会与 `src/modules/nav-sidebar/` 现有排序/分组逻辑产生交互，风险未量化。
8. **本文命中率与台账记录的小差值未逐行归因**（#656 27→29、#655 6→9）；归因假设是「84–92 移植新增行」，未验证。
9. **文件→批次映射未核对**：§1.2 末尾列出的 AFM 基建文件只证明「能力在 HEAD 存在」，不证明「由哪个批次落地」。
10. **本轮未运行 cargo / `tauri build` / vitest 全量**（控制器另有构建在跑）⇒ 本文不含任何新的测试结果证据；门禁数字沿用 4.0.2 收口台账（`docs/handoff-2026-11-30-release-4.0.2.md` §四：Test Files 364 passed、Tests 3934 passed、`cargo test --lib --offline` 1883 passed / 0 failed / 6 ignored）。
11. **本地化 changelog 的「有意为之」还是「漏同步」未确认**：§4 里 `ch` 缺 4.0.2 条目是盘上实测事实，但 4.0.2 发版当时是否刻意只更新根 `CHANGELOG.md`（靠 `use-changelog.ts` 回退英文），未与发布记录逐条核对。

---

## 10. 证据路径（仓库相对根，均可回读）

- 盘点与三档清单：`docs/plan-2026-11-28-batch83-upstream-inventory.md`（§2.6 / §2.7 / §3.8–§3.13 / §8 / §9）
- 发版与挂账：`docs/handoff-2026-11-30-release-4.0.2.md`（§四 门禁、§七 待办）、`docs/handoff-2026-11-30-user-reported-3-bugs-release.md`（§3.2 推断、§6 下一步）
- 口径脚本：`scripts/audit-upstream-port.mjs`、`scripts/verify-changelog.mjs`；批量审计产物：`.superpowers/sdd/b83/`（`audit-full-scope-v3.mjs`、`audit-classify.mjs`、`audit-recent.mjs` 及同名 `.txt`/`.log`）
- 接力装置：`docs/AGENT-RELAY.md`、`docs/RELAY-SOP.md`、`docs/RELAY-ADAPTATION.md`、`docs/plan-relay.md`、`docs/relay.json`、`docs/relay/ACTIVATION-PROMPT.txt`、`docs/relay/start-relay.ps1`、`docs/relay/relay-ledger.ps1`、`docs/relay/relay-lock.ps1`、`docs/relay/relay-spawn.ps1`、`docs/relay/chain-context.md`、`docs/relay/next-relay-prompt.txt`、`docs/relay/stage-1-inventory.md` … `docs/relay/stage-9-inventory.md`
- 本文引用的代码落点：`src/modules/tab-bar/tab-draggable/tab-draggable.vue`、`src/modules/navigator/components/file-browser/file-browser-list-columns-editor.vue`、`src/modules/nav-sidebar/nav-sidebar.vue`、`src/modules/nav-sidebar/components/quick-access-panel.vue`、`src/modules/nav-sidebar/components/remote-nav-panel.vue`、`src/utils/view-filter.ts`、`src/utils/rename-conflict.ts`、`src/composables/file-operation-undo.ts`、`src/stores/runtime/dir-sizes.ts`、`src/stores/schemas/user-settings.ts`、`flatpak/com.sigma-file-manager.app.yml`、`docs/winget/manifests/k/`、`docs/winget/check-manifest.mjs`、`public/changelog/`

---

## 11. 目标确认（B33）

- 确认时间：2026-12-01T15:10:05+08:00。来源：问卷 ask_58f59fc99f4b8222ee1b9259 的用户答复（取代旧问卷 ask_7a579676f481f483d72c8320）。
- 用户裁决（问卷答复内容）：① 上游导航面板（`bd28f69f` + `5a374462`）**只吸收「面板内键盘导航 + 切换面板保留选中行/滚动位置」两个能力**，嫁接到 AFM 自有 nav-sidebar，不引入第二套面板组件树，排 batch 97；② **重起自动接力链**推进 batch 93+。
- 确认后目标句（启动器 `-Target`）：`batch93-97 upstream roadmap`。
- §8.3 前置动作的执行姿势（沿用 batch84-92 既定做法，见 `docs/relay/chain-start-2026-11-28-batch84-92.md`）：
  1. 旧台账归档留证：`docs/relay/archive/relay-2026-12-01-batch84-92-done.json`（101,119 B，sha256 `C02045CBF3EB535B1E5EB3345F98AF950786E07D076D33AAF603C870C6B52D6C`，Copy-Item 后哈希比对一致），原件经可恢复删除移走，由启动器自举新台账（`max_stages=5`，stages 按 §5 重列）。
  2. 阶段台账撞名按归档解决：旧链 29 件 stage 产物移入 `docs/relay/archive/batch84-92/`（逐件 sha256 见该目录 `MANIFEST.txt`），新链沿用 `stage-<N>-inventory.md` 命名。
  3. `ACTIVATION-PROMPT.txt` 三处漂移（target / plan doc / max stages）已修为新链值。
  4. 工作树 22 条脏改动（16 M + 6 ??，HEAD=`bbfb53d66a416c2329b60b1ca684c5ccdace4184`）**只分类登记、不提交不丢弃**（git 写操作仍属人工验收点）；登记见 `docs/relay/chain-start-2026-12-01-batch93-97.md`。§8.3 第 2 条「先提交脏工作树」不执行，以既定「脏改动登记不提交」姿势替代——上一链同样带脏起链并跑完 9 环。
- 本节只追加，未改写以上任何既有内容。
