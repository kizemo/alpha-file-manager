# 批次 73 计划：验 W-19 残留②的候选②（commit 阶段）与候选③（单目录病态条目数）

> 接力链每环都把本文件当真源读。批次 72 已把候选①「已渲染大结果集布局开销」**判死**（详见 `docs/handoff-2026-11-22-batch38-onedrive-readonly.md` §四十八），残留②的成因**仍未定位**，候选面只剩两个。

## 0. 背景与已验证边界

- W-19 残留② = 「渲染进程 CDP 回包停摆」（批次 56 观测：`Page.enable` / `Runtime.enable` 长时间不回；W-11 记为约 120s 回包延迟）。
- **已判死**（批次 72，勿重跑同一结论）：
  - 截图通路（批次 71）、输入注入（批次 71）、扫描负载（批次 69）、`tauri dev` 开发态（批次 70）。
  - **候选①「已渲染大结果集布局开销」**：产品上限规模（limit 500 ⇒ 实渲染 994 行）下布局开销仅约 450ms 主线程空洞；越界档（limit 2000 ⇒ 3,988 行）空洞 1.83s 时 CDP 通道仍零失败零超时 ⇒ 造不出回包停摆。
- **仍未验的两个候选**：
  - **候选② commit 阶段**：`is_committing=true` 的窗口内渲染进程是否停摆。
  - **候选③ 单目录病态条目数**：打开一个条目数极大的目录时是否停摆。

## 1. 目标与验收判据（先写死，跑完不许改）

- **目标**：分别对候选②、候选③做出「成立 / 判死 / 条件已构造但成因未定」三选一的结论，并把证据写进台账。
- **判红（该候选成立）**：在目标条件窗口内，往返延迟 p95 ≥ 1s **或** 单次往返 ≥ 30s **或** rAF 出现秒级空洞且随规模单调恶化。
- **判绿（该候选判死）**：同窗口内往返 p95 < 100ms、`replyLagMs` ≤ 10ms、`maxRafGapMs` < 200ms。
- **判不出**：只登记「条件已构造、成因未定」，**不许写成判死**（批次 72 的教训：0 命中只能说明判据写错）。
- **判据鉴别力**：每个候选都必须有**好样本 + 坏样本**两次跑（坏样本 = 制造明显更糟的条件），否则该候选的判绿不算数。

## 2. 实验设计

### 实验 C（候选② commit 阶段）

1. 隔离桌面沙箱起应用（复用 `.superpowers/sdd/b58/b58-launch-cdp-sandbox.ps1`），等 CDP 45777 就绪（`B58_LAUNCH_CDP_OK`）。
2. 触发一次会产生索引 commit 的负载：优先「启动后全盘扫描」（批次 69/71 观测扫描期 `scan_indexed_item_count` 持续增长）；若启动扫描已 `completed`，改用 MCP 侧触发一次重建/增量索引（**只读或重建前先确认不覆盖用户索引数据**）。
3. 捕获窗口：高频轮询 `global_search_get_status`（间隔 ≤ 50ms），把 `is_committing=true` 的**起止时刻**记全（`last_scan_started_time` / `last_scan_finished_time` 作为旁证）。
4. 窗口内做密集 CDP 往返采样（每次往返 ≥ 1 条 `Runtime.evaluate`，连续 ≥ 5s），记录 `replyLagMs`、rAF/timer 空洞。
5. **坏样本**：人为拉长 commit 窗口（例如让扫描/索引写入量更大），看指标是否随窗口时长单调恶化。

### 实验 D（候选③ 单目录病态条目数）

1. 先从索引里找出条目数最大的目录（只读查询，产物落 `.superpowers/sdd/b73/`）。
2. 在文件浏览器里打开该目录，等列表渲染完（行数与 DOM 计数双记）。
3. 同样做密集 CDP 往返采样 + rAF 空洞测量。
4. **坏样本**：找**更大**的目录再跑一次，比两档。

### 共同口径（沿用批次 71/72，不要重新发明）

- 探针沿用 `Cdp` 类口径：180s 超时、**超时记数据点不中止**、页面内 rAF + 50ms timer 双心跳、`replyLagMs = clientRecvIso - pageIso`。
- 目标页按 `tauri.localhost` 选（沙箱启动瞬间是 `about:blank`）。
- `Runtime.evaluate` 对 async 表达式**必须**带 `awaitPromise: true`（否则静默读成 0）。
- `fromSurface:true` 与 `false` 的耗时**不可混算**（差约 1.75×）。
- 面板结果行真口径：`.global-search-result-list__row`；文件浏览器列表走 `use-vertical-virtual-list.ts`（**已虚拟化**，与全局搜索不同，注意区分）。

## 3. 阶段拆分与逐阶段验收

1. **scope inventory and acceptance criteria**：只读盘点 —— commit 窗口的真实触发条件（后端命令/时序）、病态目录候选名单（含条目数）、本批判据的最终版。产出 `.superpowers/sdd/b73/b73-scope.md`。
2. **implementation against the declared write set**：写 `.superpowers/sdd/b73/b73-probe.mjs` + `b73-run.ps1`（**纯 ASCII**、`node --check` 通过、写集只落在 `.superpowers\` 与 `docs\`）。不碰 `src\` / `src-tauri\`（本批不改产品代码）。
3. **verification, evidence and gate run**：跑实验 C / D（含好坏样本两跑），产出 `.superpowers/sdd/b73/b73-probe.c.json` / `.d.json` 与截图；跑门禁 `npm run check`，**判绿只看产物里的 `Test Files ... passed`，不看 `$LASTEXITCODE`**。
4. **closeout, handoff and ledger writeback**：写 `docs/handoff-2026-11-22-batch38-onedrive-readonly.md` **§四十九**（新增节，不改旧节）、`docs/open-items-2026-11-24.md` 追加批次 73 末行、按结论更新 W-19 残留②状态（**只有「成因已知」才写闭合**）。

## 4. 夹具与安全

- 本批**不改用户设置**（不需要写 `user-settings.json` 夹具）⇒ 不触发「改设置前先杀实例」的回滚流程；若中途发现必须改设置，按固定顺序：杀实例 → 备份 → 写 → 跑 → 杀 → 逐字节还原。
- 真机验收只在**隔离桌面沙箱**里跑（`CreateDesktop` + `lpDesktop` + `DESKTOP_ALL 0x1FF`，枚举用 `EnumDesktopWindows`）。
- 调试包（带 `--remote-debugging-port=45777`）**不得进 `release\`、不得当发布产物**；`src-tauri\tauri.conf.json` 里的 `additionalBrowserArgs` 用完必须回滚（`node .superpowers/sdd/b45/patch-cdp.cjs off`）。
- git commit / push / tag / 发版 / 发布 = **人工验收点**，命中即停链写 `blocked`。

## 5. 架构级变更评估

- 本批**只加测量装置，不改产品代码** ⇒ **不构成架构级变更**。
- 一旦要「给全局搜索结果列表加虚拟化」（治本方案，项目已有 `use-vertical-virtual-list.ts` 范式），那是**组件级改造**，沿用既有实现、不改数据契约/后端/索引 ⇒ 仍非架构方向变更；但**是否做、何时做属产品口径**，须用户拍板，agent 不得擅自开工。
- 「设置『结果限制 N 条』实际渲染约 2N 条」与「后端不把 limit 夹到 500」两处口径问题**只记录、不在本批修**（属产品口径 + W-13 旧结论订正）。

## 6. 本批不做

- 不做 OS 级键盘注入（§2.8 第 664-668 行）。
- 不改全局搜索结果上限口径、不改虚拟化、不改排序口径。
- 不升版本号、不打包、不发版、不动 `release\`。
- 不重复批次 71/72 已判死的结论（截图通路 / 输入注入 / 扫描负载 / dev 态 / 布局开销）。
