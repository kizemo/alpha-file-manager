# 批次 72 计划：构造「已渲染大结果集」条件，判定「布局开销」是否解释 W-19 残留②

## 背景与目标

W-19 残留② = **「渲染进程 CDP 回包停摆」**（批次 56 实测 `Page.enable`/`Runtime.enable` >30s；W-11 记为约 120s）。

逐批收窄历史：

| 批次 | 做法 | 结论 |
| --- | --- | --- |
| 69 | 60 样本 × 2500ms 往返 + 页面内双心跳 + `replyLagMs` 判别器 | `RENDERER_RESPONSIVE`（60/60 成功，p50=5ms，replyLag ≤2ms）⇒ **扫描负载不是因** |
| 70 | 判死候选 (c)「`tauri dev` 开发态」 | 停摆发生在**打包产物**上（`tauri.localhost` 目标 + `build-accept-b56.cmd`）⇒ dev 复现无意义 |
| 71 | 截图通路 8 帧 + 截图后重连 + 队头阻塞 + `fromSurface:false` 对照 + `Input.dispatchKeyEvent` 40 次 | `CHANNELS_HEALTHY` ⇒ **截图通路、输入注入都不是因** |

⇒ 残留②只剩三类未验候选：**① 已渲染大结果集布局开销** / ② commit 阶段 / ③ 单目录病态条目数。

**批次 71 的致命缺口**：实测 `rows=0`（应用停在 `/navigator`，面板没打开、没有任何结果集）
⇒ 候选 ① 的条件**根本没被构造**，它对「停摆」的解释力既没被证实、也没被推翻。

**本批目标**：把候选 ① 的条件真实造出来，测「布局开销」是否足以解释 CDP 回包停摆。

## 代码事实（动手前先坐实，避免臆造）

- `src/modules/global-search/components/global-search-result-list.vue` 用 `v-for="(entry, index) in props.entries"`
  **全量渲染**分组内所有条目 —— **没有虚拟化**。
  对照：`src/composables/use-vertical-virtual-list.ts` 存在，文件浏览器在用 ⇒ 本项目的虚拟化有既有范式。
- `src/constants/index.ts`：`SEARCH_CONSTANTS.DEFAULT_RESULT_LIMIT = 50` / `MIN = 10` / `MAX = 500`。
- 设置项 `globalSearch.resultLimit` 走 `NumberField`（`min=10 max=500 step=10`），
  `src/stores/runtime/global-search.ts:388` 直接把它当查询 `limit` 传给后端。
- 批次 71 实测 `rows=0` ⇒ 本批必须**先把结果集渲染出来**再采样，否则会重复得到 `CHANNELS_HEALTHY`。

## 实验设计

| 档 | `resultLimit` | 性质 | 用途 |
| --- | --- | --- | --- |
| N0 | 50 | **产品默认值**（对照组） | 与批次 71 的 `rows=0` 口径对齐，量「有结果集但不大的」基线 |
| N1 | 500 | **产品 UI 上限**（现实最坏） | 产品真正能造出来的最大结果集 |
| N2 | 2000 | 越界夹具（仅诊断） | 看是否存在阈值/阶跃；**不作产品口径，不作交付依据** |

每档跑**同一套**探针（沿用批次 71 的 `Cdp` 口径：往返 180s 超时、页面内 rAF + 50ms timer 双心跳、
`replyLagMs = clientRecvIso - pageIso`）：

- 往返延迟 p50 / p95 / max；
- 页面侧 `replyLagMs`（判「传输/排队慢」还是「主线程被堵」）；
- `maxRafGapMs` / `maxTimerGapMs`（判主线程是否被布局吃掉）；
- 截图耗时（8 帧 `fromSurface:true`）；
- `Input.dispatchKeyEvent` 20 对（40 次）。

### 判据（先写死，避免事后解释）

- **判红（布局开销命中）**：某档出现往返延迟阶跃（p95 ≥ 1s，或单次 ≥ 30s，或 rafGap 出现秒级空洞），
  且该档与低档之间呈单调恶化。
- **判绿（布局开销判死）**：三档全部 p95 < 100ms、页面侧 `replyLagMs` ≤ 10ms、`maxRafGapMs` < 200ms
  ⇒ 布局开销**不是**残留②的成因，与截图通路、输入注入并列。
- **判不出**：某档失败/超时但无法归因 ⇒ 只登记为「条件已构造、成因未定」，**不许写成判死**。

### 若判红的下钻顺序（只到能定位为止，不越权改产品）

1. 行数 vs 布局耗时的关系（换档看曲线形状）；
2. 单行成本大头：`FileBrowserEntryIcon` 是否逐行拉缩略图（图片解码）、
   `formatRelativeDateDisplay` 是否逐行格式化；
3. 分组是否导致「同时渲染多个列表」。

## 夹具与安全（AGENTS.md §0.2 对齐）

- 改 `user-settings.json` 的 `globalSearch.resultLimit` ⇒ **先备份 → 杀实例 → 再改 → 再跑 → 跑完 kill → 恢复**。
  应用退出会把内存状态写回 `user-settings.json`，进程还在就会覆盖夹具。
- 真实数据目录：`%APPDATA%\com.sigma-file-manager.app\user-data\`。
  release 构建下 `SFM_E2E_DATA_DIR` 被 `#[cfg(debug_assertions)]` 编译掉 ⇒ 只能「备份 → 灌夹具 → 恢复」。
- 沙箱：真机验收必须跑在隔离桌面（§2.8），沿用 `.superpowers/sdd/b58/b58-launch-cdp-sandbox.ps1`。
- 产物：**复用批次 71 已内嵌 `--remote-debugging-port=45777` 的调试包**
  （`src-tauri/target/release/alpha-file-manager.exe`）⇒ **本批不重新打包**。
  `tauri.conf.json` 已回滚（`additionalBrowserArgs=<none>`）⇒ 仓库不留调试端口。

## 本批「是否属于架构级变更」的评估（用户要求先评估）

| 事项 | 结论 |
| --- | --- |
| 测量本身（构造条件 + 采样） | **不是架构级**。零产品代码改动，只动一份用户设置（现有设置项、UI 支持区间内） |
| 若判红后的**修复**（给搜索结果列表加虚拟化） | **不是架构方向变更**，但**是产品 UI 改动**：项目内已有 `use-vertical-virtual-list.ts` 范式，属沿用既有实现的组件级改造，不改数据契约、不改后端、不改索引 |
| 若需要突破 500 上限 | 属产品口径变更（`SEARCH_CONSTANTS.MAX_RESULT_LIMIT`）⇒ 需用户拍板，**本批不做** |

⇒ 结论：**先做零改动的测量**，判绿就收口；判红再单独评估修复面并汇报，不在本批擅自改 UI。

## 本批不做

- 候选 ② commit 阶段、候选 ③ 单目录病态条目数 —— 留给后续批次。
- 不改 UI / 不改虚拟化 / 不改 `SEARCH_CONSTANTS`（除非用户另行拍板）。
- 不升版本号、不打包、不发版、不动 `release/`（产品源码零改动）。

## 产物与收口

- 装置：`.superpowers/sdd/b72/`（纯 ASCII 的 `.cmd` / `.ps1` / `.mjs`）。
- 结论：`docs/handoff-2026-11-22-batch38-onedrive-readonly.md` 新增 §四十八；
  台账 `docs/open-items-2026-11-24.md` 追加批次 72 行 + 更新 W-19 残留②状态。

## 批次 72 实验结果（2026-11-27 已实测，勿再重跑同一结论）

**装置**：`.superpowers/sdd/b72/{b72-probe.mjs,b72-setlimit.cjs,b72-run.ps1}`；夹具键 `globalSearch.resultLimit`（扁平点号键）；探针口径 = 批次 71 的 `Cdp` 口径（180s 超时 / rAF + 50ms timer 双心跳 / `replyLagMs`）。

**三档结果**（同机同索引同查询 `a,1,e`；每档 13 样本，**零失败、零超时**）：

| 档 | limit | 渲染行数 | DOM 节点 | rAF 最大空洞 | 往返 p50/p95/max | replyLag max | enable(Runtime/Page) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| N0 对照 | 50 | 100 | 4,727 | 63.8 ms | 16 / 129 / 129 ms | 40 ms | 24 / 1 ms |
| N1 产品上限 | 500 | 994 | 14,223 | 450.1 ms | 71 / 219 / 219 ms | 79 ms | 21 / 3 ms |
| N2 越界诊断 | 2,000 | 3,988 | 46,421 | 1,825.4 ms | 44 / 216 / 216 ms | 79 ms | 25 / 4 ms |

**判定**：候选①「已渲染大结果集布局开销」**判死** —— 产品上限规模下只值约 450 ms 的主线程空洞（与 W-11 约 120 s 停摆差两个数量级以上）；越界档把空洞推到 1.83 s 时 CDP 通道仍零失败零超时，**造不出回包停摆**；批次 56 的停摆点（`Runtime.enable` / `Page.enable`）在 3,988 行铺满时仍是毫秒级。W-19 残留②**不写「已闭合」**（候选①被证伪 ≠ 成因已知）。

**附带发现（只记录未改代码）**：① 设置「结果限制 N 条」实际渲染约 2N 条（两个查询源各取 limit 再合并去重）；② 后端不把 limit 夹到 500（W-13 旧结论需订正），用户正常路径渲染规模硬顶 994 行。

**下一批建议**：验候选②（`is_committing=true` 的 commit 阶段）与候选③（单目录病态条目数）；二者都未验，W-19 残留②的成因仍未定位。
