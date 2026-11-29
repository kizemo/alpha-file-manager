# 批次 73 · 阶段 1 结论落盘（scope inventory and acceptance criteria）

> 链：批次 73 —— 收口 W-19 残留②「渲染进程 CDP 回包停摆」的两个剩余候选（②commit 阶段窗口 / ③打开单目录病态条目数）。
> 本环：`relay-01of06`，阶段 1 / 6。本阶段性质：**只读盘点**，未改任何产品代码（`src\`、`src-tauri\` 未触碰），未打包、未发版、未动 `release\`。
> 权威盘点正文：`.superpowers/sdd/b73/b73-scope.md`（14,104 B，sha256 前 16 位 `ea757c67501a0735`，尾 4 位 `2f68`）。
> 采集时间：2026-11-27，下列数字全部为**盘上回读值**，不是转述。

---

## 一、阶段目标与交付对照

计划 `docs/plan-2026-11-27-batch73-candidates-23.md` 要求阶段 1 交出三样，本阶段全部交付：

| 计划要求的交付 | 落点 | 状态 |
|---|---|---|
| commit 窗口的真实触发条件（后端命令 / 时序） | 本文第二节 + `b73-scope.md` §1 | 完成 |
| 病态目录候选名单（含条目数） | 本文第三节 + `b73-dir-census*.json` | 完成（14 档实测） |
| 本批判据的最终版 | 本文第四节 + `b73-scope.md` §3 | 完成 |
| 留给下一环的决策点 | 本文第六节 | 完成（3 点，未擅自拍板） |

---

## 二、commit 窗口（候选②）的真实触发条件

### 2.1 后端命令与调用链

| 层 | 位置 | 事实 | 产生 commit 窗口？ |
|---|---|---|---|
| Tauri 命令 | `src-tauri/src/global_search/commands.rs:41` | `global_search_start_scan(app, settings)`，`async` + `spawn_blocking` | 走全量分支时才产生 |
| 路由决策 | `scan.rs:854` → `decide_scan_route` | 决定增量 / 全量 | — |
| 状态查询 | `commands.rs:27` → `scan.rs:730` | `global_search_get_status()`，`async` + `spawn_blocking` | 不占主线程（R2 已修） |
| 取消 | `commands.rs:34` → `scan.rs:737` | `is_committing` 为真时**取消无效**（`scan.rs:741`） | — |
| 单路径索引 | `commands.rs:49` → `scan.rs:1239/1266` | 内部 `writer.commit()`（`scan.rs:1356`） | **否**：全程不置 `is_committing` |
| 增量扫描 | `scan.rs:669` `run_incremental_pass` | 只 `flush_pending_changes` 后 `finalize_scan_state` | **否**：全程不置 `is_committing` |

前端触发点（`src/stores/runtime/global-search.ts`）：`startScan()` → `invoke('global_search_start_scan')`（`:306`，自动重建路径另有一处 `:657`）；轮询 `POLL_INTERVAL_ACTIVE_MS = 300` / `POLL_INTERVAL_IDLE_MS = 5000`（`:63-64`），`isActive = isScanInProgress || isCommitting`（`:262-264`）。

### 2.2 `is_committing = true` 窗口的精确时序（唯一产生者 = 全量扫描分支）

| 序 | 位置（`src-tauri/src/global_search/scan.rs`） | 动作 | 在窗口内 |
|---|---|---|---|
| 1 | `:1122-1123` | 置 `is_committing = true`、`scan_phase = Committing` | **窗口开** |
| 2 | `:1126` | `writer.commit()` | 是 |
| 3 | `:1132` | `merge_index_segments` | 是 |
| 4 | `:1138` | `writer.wait_merging_threads()` | 是 |
| 5 | `:1159-1166` | 清 `index` / `reader` / `fields`（状态写锁内，瞬时） | 是 |
| 6 | `:1168` | `replace_index_dir(&staging_path, &index_path)` | 是（IO 已移出状态写锁，**仍在窗口内**） |
| 7 | `:1169` | `open_or_create_index(&index_path)` | 是 |
| 8 | `:1174` | `flush_pending_changes(...)`（补写扫描期变化） | 是 |
| 9 | `:1191-1192` | `calculate_dir_size` + `searcher().num_docs()` | 是 |
| 10 | `:601-605`（`finalize_scan_state`） | `is_committing = false`、`scan_phase = Idle` | **窗口关** |

旁证字段（`types.rs:99-105`）：`last_scan_started_time` / `last_scan_finished_time` / `last_scan_duration_ms` / `last_scan_indexed_item_count` / `last_scan_mode`。

### 2.3 三条盘点结论（直接影响实验设计）

1. **增量扫描产生不了 commit 窗口。** 「反复增量扫描」这条最省事的负载**抓不到窗口**，判据必须改绑到全量分支。
2. **全量分支会 `replace_index_dir`（`:1168`）替换真实索引目录** ⇒ 在 release 构建上直接触发全量扫描会**覆盖用户真实索引**（本机实测 100 万条 / 136 MB）。这是「删除或覆盖用户数据」的人工验收点（`RELAY-ADAPTATION.md` §6）⇒ 两条合规路径（择一，交 stage 2 裁决）：
   - **路径 A（release + 备份还原）**：release 打包产物 + 隔离桌面沙箱，把 `global-search\index` 整目录备份 → 全量扫描（小根目录）→ **先杀进程 → 再逐字节还原**（AGENTS.md §0.2「先杀后 restore」顺序不可颠倒）。
   - **路径 B（debug + 隔离数据目录）**：`SFM_E2E_DATA_DIR` 只在 debug 构建生效（`app_dirs.rs:18-24` 的 `#[cfg(debug_assertions)]`）⇒ 索引写隔离目录，完全不碰用户数据；但 `tauri build` 默认出 release，CDP 路线历史上用的是 release exe（`.superpowers/sdd/b58/b58-launch-cdp-sandbox.ps1` 指向 `target\release\alpha-file-manager.exe`）⇒ 需额外产出 debug 包，**不得进 `release\`**（计划 §4）。
3. **坏样本与「不覆盖用户数据」存在天然张力。** 窗口长度主要由「索引规模 × segment 数」决定；既有 100 万条索引上做增量**不产生窗口**（见第 1 条），要拉长窗口只能做**更大规模的全量扫描**——而那正是第 2 条的覆盖风险来源。stage 2 开工前必须把这点裁决清楚，不得靠猜。

### 2.4 索引现状（盘上回读，2026-11-27）

路径：`%APPDATA%\com.sigma-file-manager.app\global-search\index`

| 项 | 值 |
|---|---|
| 目录内文件数 / 总字节 | **43** 个文件 / **136,065,042** B（≈129.8 MB） |
| `status.json` | 465 B |
| `indexed_item_count` | **1,008,638** |
| `indexed_drive_roots` | `["E:/","F:/"]`（**C:/ 完全不在索引内**） |
| `last_scan_mode` / `last_scan_reason` / `last_scan_outcome` | `full` / `startup` / `completed` |
| `last_scan_duration_ms` | **612,446** ms（≈10.2 分钟） |
| `last_scan_started_time` / `last_scan_finished_time` | 1795744387591 / 1795745000037 |
| `incremental_ready` / `incremental_watcher_generation` | `true` / `1` |
| `schema_version` | 1 |

---

## 三、病态目录候选名单（候选③）

### 3.1 采集口径（与计划不同，已记理由）

计划 §2 实验 D 第 1 步写的是「先从索引里找出条目数最大的目录（只读查询）」。**实际执行改为文件系统只读枚举**，理由三条：

1. 索引只覆盖 `E:/`、`F:/` 两个根，**C:/ 完全不在索引内**，而本机条目数最大的目录全在 C:/。
2. 索引里存的是**文件路径文档**，要得到「某目录下条目数」需按路径前缀聚合 tantivy 文档（需写 Rust 侧只读工具）；而候选③测的是**文件浏览器打开目录**这条链路，走目录列举，**不经过全局搜索索引** ⇒ 索引口径与被测对象不对齐。
3. 文件系统枚举直接给出被测链路的真实输入量，成本低、可复现。

枚举方式：`[System.IO.Directory]::EnumerateFileSystemEntries` 逐目录计数（直接子项数 = 文件 + 子目录），**只读**。

### 3.2 名单（直接子项数降序）

| 目录 | 直接子项数 | 用途 |
|---|---|---|
| `C:\Windows\WinSxS\Manifests` | **36,961** | **大样本（坏档候选）** |
| `C:\Windows\WinSxS` | 25,004 | 大档（好样本候选） |
| `C:\TEMP\ecclaw-verify` | 7,052 | 中档参考 |
| `C:\Windows\System32` | 4,941 | 中档参考 |
| `C:\TempShadowCopy\TEMP` | 4,252 | 中档参考 |
| `C:\ShadowAccess\TEMP` | 4,252 | 中档参考 |
| `C:\Windows\SysWOW64` | 2,944 | 小档对照 |
| `C:\Windows\INF` | 1,074 | 小档对照 |
| `C:\$Recycle.Bin\S-1-5-21-485535000-4071386851-89427845-1001` | 1,017 | 小档对照 |
| `C:\evid\node_modules\date-fns` | 1,014 | 小档对照 |
| `C:\evid\node_modules` | 576 | 小档对照 |
| `F:\resourse_study\AI大模型知识点` | 378 | 小档对照 |
| `F:\b183\boost` | 294 | 小档对照 |
| `E:\办公文件\L1网站` | 181 | 小档对照 |

**两档建议**：好样本（大）`C:\Windows\WinSxS` = 25,004 或 `C:\Windows\WinSxS\Manifests` = 36,961；对照（小）`C:\evid\node_modules` = 576 或 `F:\b183\boost` = 294。**坏样本（更大）本机自然目录已到顶（36,961）⇒ 须造夹具。**

### 3.3 夹具约束

- **不得放 `%TEMP%` 下**：`builtin_ignored_paths()` 含 `/AppData/Local/Temp`，且 `matches_plain_ignored_path` 对 `/` 开头模式做 `path.contains(...)` ⇒ 整棵子树被剪掉、命中恒为 0（AGENTS.md 已记坑）。
- 建议落 `C:\Users\Duanyi\` 下的普通目录（与 b15 等历史验收一致）。
- 候选③测文件浏览器列举、**不经过全局搜索索引** ⇒ 忽略规则不剪这条链路；但若同一夹具还要供实验 C（索引侧）用，则必须避开被忽略路径。
- 写集约束：接力链允许写 `.superpowers\`、`docs\` 等（`RELAY-ADAPTATION.md` §3）；**夹具目录本身是运行期产物**，stage 2 需在派工里明确其落点与清理策略。

### 3.4 关键口径修正：DOM 行数 ≠ 条目数

文件浏览器列表**已虚拟化**（`use-vertical-virtual-list.ts`；`file-browser-list-view.vue:551-566`），列表容器直接暴露两个数据属性：

- `data-virtual-total-rows` = 该目录总行数（= 条目数口径）
- `data-virtual-visible-rows` = 实际渲染的 DOM 行数（虚拟化后远小于总数）

⇒ 候选③的真实暴露面**不是「渲染行数」**，而是「后端列举 + 前端为 N 个条目建模 + 虚拟窗口计算」。判据必须**同时记 total-rows 与 visible-rows**；只记 DOM 数量会把「36,961 条目录」误读成「36,961 个 DOM 节点」。

对比：全局搜索结果列表**未虚拟化**，行真口径是 `.global-search-result-list__row`（批次 72 已坐实；`[data-testid="global-search-result-row"]` 全仓 0 命中，是批次 71 的判据缺陷）。两套列表**不可混算**。

---

## 四、本批判据的最终版

### 4.1 判定口径（承接计划 §1，不新增口径）

- **判红（候选成立）**：目标条件窗口内，往返延迟 **p95 ≥ 1s**，**或** 单次往返 **≥ 30s**，**或** rAF 出现**秒级空洞且随规模单调恶化**。
- **判绿（候选判死）**：同窗口内往返 **p95 < 100ms**、`replyLagMs ≤ 10ms`、`maxRafGapMs < 200ms`。
- **判不出**：只登记「条件已构造、成因未定」，**不许写成判死**（批次 72 教训：0 命中只能说明判据写错）。
- **鉴别力**：每个候选必须有**好样本 + 坏样本**两次跑（坏样本 = 明显更糟的条件），否则判绿不算数。

### 4.2 候选②（commit 阶段）判据

| 项 | 定稿 |
|---|---|
| 窗口定义 | `is_committing == true` 的**起止时刻**（`global_search_get_status` 轮询捕获），旁证 `last_scan_started_time` / `last_scan_finished_time` |
| 窗口触发 | **只能走全量分支**（`scan.rs:1122`）⇒ 增量扫描作废 |
| 采样 | 窗口内连续 ≥ 5s 密集 CDP 往返，每次往返 ≥ 1 条 `Runtime.evaluate`；采样间隔 ≤ 50ms |
| 必记字段 | 往返延迟分布（p50/p95/max）、`replyLagMs = clientRecvIso - pageIso`、`maxRafGapMs`、`maxTimerGapMs`、`is_committing` 起止 |
| 坏样本 | 拉长 commit 窗口（更大规模全量扫描）⇒ **与「不覆盖用户索引」冲突，见 §2.3 第 3 条，stage 2 须先裁决** |
| 安全前置 | release 路线：备份 `global-search\index` → 跑 → **先杀进程 → 再 restore** → 核对文件数与字节数 |

### 4.3 候选③（单目录病态条目数）判据

| 项 | 定稿 |
|---|---|
| 目录 | 好样本 `C:\Windows\WinSxS\Manifests`（36,961）；对照 `C:\evid\node_modules`（576）；坏样本 = 自造夹具（>36,961） |
| 计数双记 | `data-virtual-total-rows`（总行数）+ `data-virtual-visible-rows`（DOM 行数）+ DOM `.file-browser-list-view__entry` 计数 |
| 打开方式 | 文件浏览器内打开该目录，等列表渲染完（total-rows 稳定）再采样 |
| 采样 | 同 §4.2（密集 CDP 往返 + rAF/timer 双心跳） |
| 坏样本 | 更大条目数目录 ⇒ 判「指标是否随规模单调恶化」 |

### 4.4 沿用不重新发明的共同口径（计划 §2）

- 探针沿用 `Cdp` 类口径：**180s 超时、超时记数据点不中止**、页面内 rAF + 50ms timer 双心跳、`replyLagMs = clientRecvIso - pageIso`。
- 目标页按 `tauri.localhost` 选（沙箱启动瞬间是 `about:blank`）。
- `Runtime.evaluate` 对 async 表达式**必须**带 `awaitPromise: true`。
- `fromSurface:true` 与 `false` 的耗时**不可混算**（差约 1.75×）。
- 探针脚本**纯 ASCII**、`node --check` 通过；写集只落 `.superpowers\` 与 `docs\`（不改 `src\` / `src-tauri\`）。

---

## 五、已验证 / 推断 / 未验证（三档）

### 5.1 已验证（源码行级坐实 或 盘上回读）

- commit 窗口唯一产生者是全量扫描分支：开 `scan.rs:1122-1123`、关 `:601-605`，中间 9 步全在窗口内（见 §2.2）。
- 增量扫描 `run_incremental_pass`（`scan.rs:669`）与单路径索引 `global_search_index_paths`（`scan.rs:1266`，`writer.commit()` 在 `:1356`）**全程不置 `is_committing`** ⇒ 增量负载抓不到窗口。
- `global_search_cancel_scan`（`scan.rs:741`）在 `is_committing` 期间取消无效。
- `global_search_get_status`（`commands.rs:27`）为 `async` + `spawn_blocking` ⇒ 不占主线程。
- 索引现状：43 文件 / 136,065,042 B / 1,008,638 条 / 根 `E:/`,`F:/` / `last_scan_mode=full` / 612,446 ms / `incremental_ready=true`。
- 病态目录 14 档实测条目数（§3.2）。
- 文件浏览器列表已虚拟化，容器带 `data-virtual-total-rows` / `data-virtual-visible-rows`（`file-browser-list-view.vue:551-566`）。
- 全局搜索结果列表**未**虚拟化，真口径 `.global-search-result-list__row`；`[data-testid="global-search-result-row"]` 全仓 0 命中。
- `src-tauri/tauri.conf.json` 当前**不含** `additionalBrowserArgs` / `remote-debugging`（盘上回读 0 命中，已是回滚态）。

### 5.2 推断（有源码/接口依据，但未在真机复现）

- commit 窗口长度主要由「索引规模 × segment 数」决定 ⇒ 更大规模全量扫描会拉长窗口（**时长未实测**）。
- release 上触发全量扫描会经 `replace_index_dir`（`:1168`）覆盖用户真实索引（源码级确定，风险路径未实测）。
- 候选③的暴露面是「后端列举 + 前端为 N 条目建模 + 虚拟窗口计算」而非「渲染行数」（源码级推断，**未量化**）。

### 5.3 未验证（属 stage 2 及以后，本阶段未做）

- commit 窗口的真实时长、窗口内 CDP 往返延迟分布（p50/p95/max、`replyLagMs`、`maxRafGapMs`、`maxTimerGapMs`）—— **一次都没跑**。
- 坏样本（更大条目数目录 / 更大规模全量扫描）未构造。
- 隔离桌面沙箱内的真机采样未做；CDP 调试包未打包。
- 「设置结果限制 N 条实际渲染约 2N 条」「后端不把 limit 夹到 500」两条口径问题**只记录不修**（属产品口径，须用户拍板；虚拟化治本方案同样须拍板）。

---

## 六、留给 stage 2 的三个决策点与 stage 1 的建议裁决

1. **实验 C 的构建形态**：路径 A（release + 索引目录备份还原）vs 路径 B（debug + `SFM_E2E_DATA_DIR` 隔离）。两者在「不覆盖用户索引」上都合规，但产出物与耗时不同；路径 B 的 debug 包**不得进 `release\`**。
2. **坏样本的构造方式**：自造超大批量目录（>36,961）vs 接受「自然最大档 + 对照小档」两档。判据要求「明显更糟」，需 stage 2 给出可执行的量化差。
3. **CDP 调试包现状**：`additionalBrowserArgs` 当前不在 `tauri.conf.json` 里 ⇒ 走 CDP 需先 `node .superpowers/sdd/b45/patch-cdp.cjs on` 再打包，**用完必须回滚**（`patch-cdp.cjs off`）。

### 6.1 stage 1 的建议裁决（stage 2 直接执行；只有命中人工验收点才停链）

三点都能在链内权限内裁决，**不必打断人工**，stage 2 按下述执行即可：

1. **实验 C 的构建形态 → 取路径 B**（debug 构建 + `SFM_E2E_DATA_DIR` 隔离数据目录）。
   - 理由：路径 B 全程不触碰用户真实索引 ⇒ 不命中「删除或覆盖用户数据」人工验收点；debug 产物只落 `target\debug\`，**不进 `release\`**（计划 §4）。
   - 前置核验（stage 2 必须先做）：`SFM_E2E_DATA_DIR` 覆盖的目录须是 `app_dirs.rs:18-24` 指定的 app data 根，且**全局搜索索引目录 `global-search\index` 必须派生自同一根**（落在隔离目录内）。
   - **禁止**退到路径 A：在 release 上跑全量扫描 = 中途覆盖用户真实索引 = 人工验收点。若隔离不可行 ⇒ 写 `blocked` 停链交人工裁决，**不得**自行改跑路径 A。
   - 同效备选（stage 2 自行判断是否启用）：release 构建下用子进程 `APPDATA` 环境变量重定向（若索引路径由 Tauri `app_data_dir()` 解析）。仅当 `SFM_E2E_DATA_DIR` 不覆盖索引路径时启用。
2. **坏样本 → 自造夹具，三档规模**（对照 / 大档 / 坏档）：
   - 对照档：自然小目录 `F:\b183\boost`（294）或 `C:\evid\node_modules`（576）；
   - 大档：自然 `C:\Windows\WinSxS\Manifests`（36,961）；
   - 坏档：自造 ≈60,000 条目目录。
   - 夹具落 `C:\Users\Duanyi\afm-b73-fixture\`（**不得落 `%TEMP%`**：会被 `builtin_ignored_paths()` 整棵剪掉，命中恒为 0），跑完清理。
   - 理由：计划 §2 实验 D 第 4 步要求「找更大的目录再跑一次」，而自然最大档已到顶 36,961 ⇒ 必须自造；且「明显更糟」需可量化差（60,000 vs 36,961 ≈ 1.6×；对照档 294 与之差两个数量级）。
3. **CDP 调试包 → 重新 patch + 打 debug 包，用完回滚**：
   - `node .superpowers\sdd\b45\patch-cdp.cjs on` → 用 `.superpowers\sdd\b71\build-debug-b71.cmd` 打 debug 包（**先读它**，确认产物落 `target\debug\`、不碰 `release\`）→ 跑完 `patch-cdp.cjs off` 回滚 → **盘上回读** `src-tauri\tauri.conf.json` 确认 `additionalBrowserArgs` / `remote-debugging` 0 命中。
   - 该包**不得进 `release\`、不得当发布产物**；本批不升版本号、不发版。
   - 候选②的坏样本随之解锁：隔离数据目录下可对**不同规模的夹具树做全量扫描**（好=小树、坏=大树），commit 窗口长度随写入量变化 ⇒ §2.3 第 3 条的张力消失。

### 6.2 更正（由阶段 2 实测回填，2026-11-27；来源 `docs\relay\stage-2-implementation.md`）

阶段 2 实测纠正了 §3.2 / §6.1 里的两处**「对照档」推荐**。注意：**§3.2 表里的数字本身没错**（294 / 576 是**直接子项数**，测法正确），**错的是把它们当成了可用的对照档**。

1. **`F:\b183\boost` 不可用作对照档**：阶段 2 实测其**递归**条目数为 **16,965**（§3.2 的 294 只是浅层直接子项数）⇒ 它本身是大档量级。**对照档改用自造小档** `C:\Users\Duanyi\afm-b73-fixture\small`（**200** 条）。
2. **`C:\evid\node_modules` 不可用**：`/node_modules` 是内置忽略路径（`src-tauri/src/global_search/ignore.rs:27`）⇒ 整棵子树被剪掉、命中恒为 0（与 `%TEMP%` 同类坑，AGENTS.md 已记）。
3. **三档夹具定稿**（阶段 2 `-Action fixture` 实测 `B73_FIXTURE_OK`）：对照 = 自造 small（200）／大档 = 自然 `C:\Windows\WinSxS\Manifests`（36,961）／坏档 = 自造 bad（**60,000**）。
4. **构建形态仍取路径 B**（debug 构建 + `SFM_E2E_DATA_DIR` 隔离根）。**绝不跑 `npm run tauri:build`** —— 它会写 `release\`，本批明令禁止（调试包也不得进 `release\`）。
5. 上述两条更正**不影响** §2.2 的 commit 窗口时序表、§2.4 的索引现状、§4 的判据口径（那三处未被推翻）。

---

## 七、证据路径（全部在盘上）

| 证据 | 路径 |
|---|---|
| 本阶段权威盘点正文 | `.superpowers/sdd/b73/b73-scope.md`（14,104 B，sha16 `ea757c67501a0735`，尾 4 `2f68`） |
| 目录普查（一级） | `.superpowers/sdd/b73/b73-dir-census.json`（953 B） |
| 目录普查（二级） | `.superpowers/sdd/b73/b73-dir-census2.json`（1,903 B） |
| 目录普查（三级） | `.superpowers/sdd/b73/b73-dir-census3.json`（3,068 B） |
| 索引与状态 | `%APPDATA%\com.sigma-file-manager.app\global-search\{index,status.json}` |
| 后端源码依据 | `src-tauri/src/global_search/scan.rs`（`:669`、`:854`、`:1122-1192`、`:1266`、`:1356`）、`commands.rs`（`:27`、`:41`、`:49`）、`types.rs`（`:92-125`）、`src-tauri/src/app_dirs.rs`（`:18-24`） |
| 前端源码依据 | `src/stores/runtime/global-search.ts`（`:63-64`、`:262-264`、`:306`）、`src/modules/navigator/components/file-browser/file-browser-list-view.vue`（`:551-566`、`:601-604`） |
| 装置参考 | `.superpowers/sdd/b58/b58-launch-cdp-sandbox.ps1`（判据 `B58_LAUNCH_CDP_OK`）、`.superpowers/sdd/b71/`、`.superpowers/sdd/b72/b72-probe.mjs`、`.superpowers/sdd/b45/patch-cdp.cjs` |
| 计划与台账 | `docs/plan-2026-11-27-batch73-candidates-23.md`、`docs/relay.json`、`docs/AGENT-RELAY.md`、`docs/RELAY-ADAPTATION.md` |
