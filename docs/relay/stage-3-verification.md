# 批次 73 · 阶段 3（验证）交付

- 批次：73（接力链 03of06）
- 阶段：3 / 6 · 验证
- 日期：2026-11-27
- 工作区：`F:\soft\00selfmade\filemanager\sigma-file-manager`
- 计划真源：`docs/plan-2026-11-27-batch73-candidates-23.md`
- 本阶段写集：`docs/relay/stage-3-verification.md`、`.superpowers/sdd/b73/**`、`docs/relay/**`（**未改 `src/`、`src-tauri/`**）
- 目标：对 W-19 残留②「渲染进程 CDP 回包停摆」的两个剩余候选各做一次**有鉴别力**的真机实验
  - 候选② = 实验 C：全局搜索 commit 窗口（`is_committing = true` 区间）
  - 候选③ = 实验 D：单目录病态条目数（文件浏览器打开大目录）

---

## 0. 一句话结论

**两个候选都没有拿到「成立」的证据，也都不能判「证否」**：实验 C 的 commit 窗口从页面侧**不可读**（主判定 `INCONCLUSIVE / commit_window_not_observable_from_render_process`），实验 D 在 30000 直接子项下**没有任何 RED 阈值迹象**（`entriesMatch=true`、`p95ReplyLag=7ms`、`maxLatency=256ms`），但按冻结阈值两端样本都落在中间档（`INCONCLUSIVE`）。⇒ **W-19 残留② 在本阶段既未闭合、也未排除**，阶段 4 需要按 §8 换测量手段或收敛范围。

---

## 1. 冻结阈值（探针与脚本一字未动）

| 判定 | 条件 |
| --- | --- |
| RED | `p95 >= 1000 ms` **或** `max >= 30000 ms` **或** `maxRafGap >= 1000 ms` |
| GREEN | `p95 < 100 ms` **且** `p95ReplyLag <= 10 ms` **且** `maxRafGap < 200 ms` |
| 中间档 | 以上都不满足 ⇒ `INCONCLUSIVE`，**不得记作判绿，也不得记作判红** |

三个原始阈值在 `b73-probe.mjs` 的常量里保持原值；本轮只改**测量装置**（见 §2），阈值零改动。

---

## 2. 测量装置与本次修正（5 类装置缺陷，阈值不动）

装置文件：`.superpowers\sdd\b73\b73-probe.mjs`（sha16=`393413384FF373B2`，48519 bytes）、`.superpowers\sdd\b73\b73-run.ps1`（sha16=`8A1B65CF20572A34`，24760 bytes）。

采用**双通道**方法论，两通道数据**不得混算**：

- **渲染通道**：纯页面 JS（`requestAnimationFrame` + 50 ms `setInterval`），**不走 IPC**，测「渲染进程是否停摆」。
- **状态通道**：独立 CDP 连接 + 每样本 5 s 超时，调 `global_search_get_status`，测「状态命令能否被读到 / commit 标志是否出现」。

本轮修正的装置缺陷（每条都有对应证据，均在 `.superpowers\sdd\b73\b73-selftest.log` 与两轮作废运行里坐实）：

1. **采样间隔过粗**：`STATUS_INTERVAL_MS` 原默认 100 ms，抓不住 46 ms 级窗口 ⇒ 改 20 ms（`B73_STATUS_INTERVAL_MS=20` 运行时显式传入）。
2. **心跳非自愈**：页面启动初期会重载，只注入一次心跳的对象随后消失（基线第 3 样本 `latencyMs=1194`，此后 `hb=NO_HB`）⇒ 新增 `ENSURE_JS` 自愈块（对象版本 `v3 → v4`，检测 `maxRafGapMs/maxTimerGapMs` 非 number 即重建并重挂 rAF + `setInterval`，`window.__b73Reinstalls` 计数）。
3. **退出信号用错源**：`global_search_start_scan` 的 invoke **在扫描启动时就 resolve**，不能当「扫描结束」信号 ⇒ 改为由状态通道观测（`last_scan_finished_time_changed` / `status_idle_after_running` 两条完成判据），并保留 `render_sample_cap` / `deadline_reached` 兜底。
4. **渲染循环无上限且每轮求值**：原先每轮 `SCAN_STATE` 求值会抖动 CPU、且长窗口会无限增长 ⇒ 删掉每轮求值、新增 `MAX_RENDER_SAMPLES`（默认 6000）兜底与末尾 `scan-tail` 样本。
5. **就绪门太弱**：原 `READY_CHECK` 只判 `#app` + `__TAURI_INTERNALS__` + `tauri.localhost`，实测在 **Vue 实例尚未挂载**时就返回 ready，导致 D 首轮 control 报 `no-breadcrumbs` 并空转满 240 s（作废运行，见 §7 坑 2）⇒ 升级为「`hasVueApp`（`#app.__vue_app__` 或 `window.__vue_app__`）**且**（Pinia store 中存在带 `openPathInCurrentTab` 的 store **或** `.address-bar__breadcrumbs` 存在）」。

另新增一条**反向保护**：若状态通道**从未观测到扫描在跑**（`!scanDone && !everSawRunning`），主判定强制为 `INCONCLUSIVE / scan_not_observed_by_status_channel`，扫描窗口判定标注 `secondary and unusable` —— **扫描没被观测到就不许判绿**。

装置自检（`b73-selftest.log`，813 bytes，sha16=`AD513F6BC33339B9`）：`node_check_exit=0`、`self_test_exit=0`、6 项 check 全 ok（`probe_source_is_pure_ascii non_ascii_chars=0`、百分位算法、`good_sample_is_green`→GREEN、`bad_sample_is_red`→RED、`middle_sample_is_inconclusive_not_green`→INCONCLUSIVE、`empty_window_is_inconclusive`→INCONCLUSIVE）。

### 构建形态

`npm run tauri:build` **未运行**（明确禁止，会写 `release/`）。本轮走 **debug 构建 + `SFM_E2E_DATA_DIR` 隔离根**：

- 构建日志 `b73-build.log`（292351 bytes，sha16=`FD078384A39B6D5E`），`build exit=0`、`PATCH_OK mode=off`、`tauri_conf_cdp_hits=0`、`release_recent_writes=0`、`B73_BUILD_OK`
- 产物 `src-tauri\target\debug\alpha-file-manager.exe`，**125788672 bytes**（Rust 编译 10m33s）
- 依据：`src-tauri/src/app_dirs.rs` 的 `SFM_E2E_DATA_DIR` 覆盖是 `#[cfg(debug_assertions)]`；debug 构建可以隔离数据根而不碰用户真实索引（路径 A 在 release 上全量扫描会覆盖用户真实 `user-data` = 人工验收点）

### 夹具（**不用 `%TEMP%`**，避开 `/node_modules` 内建忽略）

| 夹具 | 直接子项 | 递归 | 用途 |
| --- | --- | --- | --- |
| `C:\Users\Duanyi\afm-b73-fixture\small` | **10** | 200 | 好样本 / D 的 control |
| `C:\Users\Duanyi\afm-b73-fixture\bad` | 200 | **60000** | C 的坏样本 |
| `C:\Users\Duanyi\afm-b73-fixture\bigflat` | **30000** | 30000 | D 的坏样本 |

`bigflat` 建库脚本 `mk-flat-fixture.cjs`（sha16=`09D9AD3C9CEE273E`），断点续建，耗时 45.8 s，日志 `mk-flat-fixture.log`（274 bytes，sha16=`ED81896706B5B777`）。

---

## 3. 实验 C —— 候选②：commit 窗口

### 3.1 方法与口径

好样本驱动根 `small`（递归 200），坏样本驱动根 `bad`（递归 60000），各用**全新隔离根**保证全量扫描。运行日志 `b73-run-c.log`（35970 bytes，sha16=`2E0EC2A137A57B01`），汇总 `b73-run-c.json`（409 bytes，sha16=`E28A3C076A0C2BAD`），`RUN_C_EXIT=0`、`good_exit=0`、`bad_exit=0`。

**主判定只认 commit 窗口**；扫描窗口判定明确标注 `secondary`。

### 3.2 好样本 `b73-probe.c-good.json`

- 字节：**21537477**，sha16=`6C42067F71E6D61E`；截图 `b73-c-good.png` 748643 bytes / sha16=`122A7EF9FE3D2904`
- `appReady=true`、`readinessAttempts=1`、`fatal=null`、`targetUrl={url:http://tauri.localhost/, title:Alpha File Manager, pages:1}`
- **主判定 `verdict` = `INCONCLUSIVE / scan_not_observed_by_status_channel`**
  - note 原文：`the status channel never reported is_scan_in_progress and never saw the finished timestamp move (0 timeout(s) of 5057 sample(s)), so the renderer window measured here cannot be attributed to the fired scan`
- `statusChannel = {samples:5057, ok:5057, timedOut:0, intervalMs:20, timeoutMs:5000, sawScanInProgress:false, sawCommitting:false, everSawRunning:false, scanDone:false, scanDoneSource:"render_sample_cap"}`
- `windows.commit` 全 `null`（`n=0`）；`windows.scanPhase` 全 `null`（`n=0`，扫描从未被观测）；`windows.idle` 与 `windows.statusChannel` 数字相同：`{n:5057, p95LatencyMs:69, maxLatencyMs:1481, p95ReplyLagMs:29, maxReplyLagMs:1455, maxRafGapMs:443.6}`
- `windows.renderer = {n:6001, okCount:6001, timeoutCount:0, errorCount:0, p50LatencyMs:8, p95LatencyMs:55, maxLatencyMs:1440, p50ReplyLagMs:2, p95ReplyLagMs:24, maxReplyLagMs:624, maxRafGapMs:443.6, maxTimerGapMs:491.9}`
- `scanWindowVerdict = INCONCLUSIVE / between_thresholds:p95_reply_lag=24;max_raf_gap=443.6`，`scanWindowNote = secondary and unusable: the fired scan was never observed`
- `timeOrigin = {distinct:[1795753015339.8], count:1, pageReloaded:false}`
- 同机后端日志：`scan root timings: root=.../small elapsed=279ms indexed=200 enumerate_ms=266 index_write_ms=13`；`Preparing commit` → `Prepared commit 201` → `committing 201` → `save metas` → `Running garbage collection` → `scan round timings: mode=Full outcome=Completed elapsed=431ms indexed=200 reason=Manual`

### 3.3 坏样本 `b73-probe.c-bad.json`

- 字节：**7865218**，sha16=`FF9F61719A049CD5`；截图 `b73-c-bad.png` 748638 bytes / sha16=`757DF920F886230B`
- `appReady=true`、`readinessAttempts=3`、`fatal=null`
- **主判定 `verdict` = `INCONCLUSIVE / commit_window_not_observable_from_render_process`**
  - note 原文：`is_committing was never readable from the page during the scan; the backend status channel reports 0 timeout(s) of 1864 sample(s). The scan window verdict is a secondary result only.`
- `statusChannel = {samples:1864, ok:1864, timedOut:0, intervalMs:20, timeoutMs:5000, sawScanInProgress:true, sawCommitting:false, everSawRunning:true, scanDone:true, scanDoneSource:"status_idle_after_running"}`
- `windows.renderer = {n:2286, okCount:2286, timeoutCount:0, errorCount:0, p50LatencyMs:3, p95LatencyMs:13, maxLatencyMs:340, p50ReplyLagMs:1, p95ReplyLagMs:6, maxReplyLagMs:207, maxRafGapMs:522.1, maxTimerGapMs:509.4}`
- `windows.commit` 全 `null`（`n=0`）；`windows.scanPhase = {n:1863, p95LatencyMs:30, maxLatencyMs:393, p95ReplyLagMs:6, maxReplyLagMs:149, maxRafGapMs:522.1, maxTimerGapMs:509.4}`
- `scanWindowVerdict = INCONCLUSIVE / between_thresholds:max_raf_gap=522.1`，`scanWindowNote = secondary: measured over the whole scan window on the renderer channel (no IPC), not over the commit window`
- `timeOrigin = {distinct:[1795753290560.4], count:1, pageReloaded:false}`
- 同机后端日志：`scan root timings: root=.../bad elapsed=73709ms indexed=60000 enumerate_ms=67469 index_write_ms=6240`；`Preparing commit` → **`scan round timings: mode=Full outcome=Failed elapsed=73754ms indexed=0 reason=Manual`**（**未见** `Prepared commit` / `committing`）

### 3.4 判定与鉴别力

- 主判定两样本均 `INCONCLUSIVE`，**无 RED 迹象**。
- **状态通道 0 超时**（good 5057 样本、bad 1864 样本，`timedOut=0`）**反证**「后端占住状态命令 / CDP 回包被阻塞」这一假设在扫描期间不成立；但状态通道**从未读到 `sawCommitting=true`**，说明 `is_committing` 在页面侧根本读不到 ⇒ **候选②在本装置的测量面上不可达**，不是被证否。
- 好样本**无鉴别力**：全量扫描仅 279/431 ms，且 invoke 在扫描启动时就 resolve，渲染进程窗口完全落在扫描结束后 ⇒ 它不能用来支持或反驳任何东西。
- ⚠️ **代表性风险（必须由阶段 4 复核）**：坏样本后端 `outcome=Failed`、`indexed=0`，提交阶段异常未完成。这意味着 73.7 s 窗口测到的是「枚举 + 索引写入」阶段，**不是**「commit 阶段」。因此即使 `sawCommitting` 曾被观测到，本样本也不能代表正常的 commit 窗口。
- 5 次 `webview guard: WebView2 child process(es) vanished`（good 阶段 PID 519500 / 527664 / 505428 / 527724，bad 阶段 522696），**均伴随 `browser_alive=true` 且 `timeOrigin.pageReloaded=false`** ⇒ 判定为 WebView2 非主渲染子进程轮换，**不构成渲染停摆证据**（渲染通道 6001 / 2286 样本零 timeout、零 error 与之互证）。

---

## 4. 实验 D —— 候选③：单目录病态条目数

### 4.1 口径修正（关键）

文件浏览器渲染的是**直接子项**（`data-virtual-total-rows == ctx.virtualRows.length`），因此 `--expect-entries` **必须用直接子项数**。原 runner 传的是**递归数**（60000），与实际渲染行数错配 ⇒ 首轮与第 1 次重跑全部作废。本轮改为自造扁平目录 `bigflat`（30000 直接子项 = 30000 递归），并**好/坏各独立跑一次**：

- 好样本：`target = control = small`，`--expect-entries 10`
- 坏样本：`target = bigflat`，`control = small`，`--expect-entries 30000`

运行日志 `b73-run-d.log`（19535 bytes，sha16=`E4C6780B9BC601FB`），汇总 `b73-run-d.json`（600 bytes，sha16=`BD0A5A1B8240ADBC`，`expectedDirectEntries=30000`、`controlDirectEntries=10`），`RUND_EXIT=0`、`B73_RUND_DONE`。

### 4.2 好样本 `b73-probe.d-good.json`

- 字节：**94639**，sha16=`A973757F718AD7CE`；截图 `b73-d-good.png` 537836 bytes / sha16=`598C4656C11FE83B`
- `target_found.url = http://tauri.localhost/`；`app_ready = {ready:true, attempts:6, hasApp:true, hasVueApp:true, hasStore:true, hasBreadcrumbs:false, hasInternals:true, readyState:"interactive"}`
- `control = {dir:small, via:"pinia-workspaces-store", totalRows:10, visibleRows:10, currentPath:"C:/Users/Duanyi/afm-b73-fixture/small", ok:true}`
- `listState = {totalRows:10, visibleRows:10, expectedEntries:10, entriesMatch:true, listEntryCount:10}`
- `windows.open = {n:79, okCount:79, timeoutCount:0, errorCount:0, p50LatencyMs:6, p95LatencyMs:50, maxLatencyMs:131, p50ReplyLagMs:2, p95ReplyLagMs:12, maxReplyLagMs:34, maxRafGapMs:601.7, maxTimerGapMs:192.8}`
- `verdict = INCONCLUSIVE / between_thresholds:p95_reply_lag=12;max_raf_gap=601.7`

### 4.3 坏样本 `b73-probe.d-bad.json`

- 字节：**498390**，sha16=`7D24658B61C37F3B`；截图 `b73-d-bad.png` 558282 bytes / sha16=`A40E755E96AEFA0C`
- `target_found.url = http://tauri.localhost/`、`title=Alpha File Manager`；`app_ready = {ready:true, attempts:2}`
- `control = {totalRows:10, visibleRows:10, ok:true, via:"pinia-workspaces-store"}`
- `open_result = {target:bigflat, via:"pinia-workspaces-store", error:null, routerPush:true}`（04:31:12.639Z）
- `listState = {totalRows:30000, visibleRows:23, currentPath:"C:/Users/Duanyi/afm-b73-fixture/bigflat", expectedEntries:30000, entriesMatch:true, listEntryCount:23}` ⇒ **30000 个直接子项确实全部进入虚拟列表**（不是加载失败、不是截断）
- `windows.open = {n:512, okCount:512, timeoutCount:0, errorCount:0, p50LatencyMs:8, p95LatencyMs:25, maxLatencyMs:256, p50ReplyLagMs:1, p95ReplyLagMs:7, maxReplyLagMs:33, maxRafGapMs:368.2, maxTimerGapMs:357.6}`
- `verdict = INCONCLUSIVE / between_thresholds:max_raf_gap=368.2`

### 4.4 判定与鉴别力

- 坏样本在 30000 直接子项下**无任何 RED 阈值迹象**：`p95ReplyLag=7 ms`、`maxLatency=256 ms`（阈值 30000 ms）、`maxRafGap=368.2 ms`（阈值 1000 ms）、512 样本零 timeout 零 error。
- 机制解释（**推断**）：虚拟列表只渲染 `visibleRows=23` 行，渲染与布局开销随**可见行数**而非总条目数增长 ⇒ 候选③（单目录病态条目数导致渲染停摆）在 30000 直接子项这一规模下**不被支持**。
- 但 `maxRafGap` 两端样本都 > 200 ms，按冻结阈值**都只能记 `INCONCLUSIVE`**，**不得写成判绿**。
- ⚠️ **窗口位置不对称（必须标注，不许拿来做反向论证）**：好样本的 `windows.open` 紧接就绪之后（页面仍在 warm-up），坏样本的窗口在 control 之后（应用已热）。好样本 `maxRafGap=601.7` 反而**大于**坏样本 `368.2`，这是**窗口位置差异**的结果，**不能**据此说「大目录更流畅」。

---

## 5. 三档结论

### 5.1 已验证（有真机产物与落盘证据）

| 编号 | 结论 | 证据 |
| --- | --- | --- |
| V-1 | 实验 C 好/坏样本各完成一次真机运行，产物落盘 | `b73-probe.c-good.json`(21537477) / `b73-probe.c-bad.json`(7865218) |
| V-2 | 实验 C 坏样本状态通道 1864 样本 **0 超时**，覆盖 73.7 s 扫描窗口，但 `sawCommitting=false` | `b73-probe.c-bad.json` 的 `statusChannel` |
| V-3 | 扫描期间**不存在**「后端占住状态命令」：good 5057 / bad 1864 样本均 `timedOut=0` | 同上 |
| V-4 | 实验 D 好/坏样本各完成一次真机运行；30000 直接子项全部进入虚拟列表（`entriesMatch=true`），实际渲染 23 行 | `b73-probe.d-bad.json` 的 `listState` |
| V-5 | 实验 D 两样本**无任何 RED 阈值越界** | `windows.open` 两处 |
| V-6 | 两实验期间无渲染停摆：渲染通道 good 6001 / bad 2286 样本零 timeout、零 error | `windows.renderer` |
| V-7 | 5 次 `WebView2 child process vanished` 均伴 `pageReloaded=false`，非页面重载 | `timeOrigin.count=1` |
| V-8 | 探针自检 6 项全 ok（含 GREEN/RED/INCONCLUSIVE/空窗口四类样本判别） | `b73-selftest.log`(813) |
| V-9 | debug 构建成功，`release\` 零写入、`tauri.conf.json` 的 `remote-debugging` 命中 = 0 | `b73-build.log`(292351) |

### 5.2 推断（有机制解释，未被单独隔离验证）

| 编号 | 推断 | 依据 |
| --- | --- | --- |
| I-1 | 虚拟列表使渲染开销随可见行数（23 行）而非总条目数（30000）增长 | `visibleRows=23` 与 `p95ReplyLag=7 ms` 同时成立 |
| I-2 | `is_committing` 在页面侧不可读，因为它不是页面轮询的字段，只存在于后端扫描状态 | 1864 样本 `sawScanInProgress=true` 而 `sawCommitting=false` |
| I-3 | WebView2 子进程 vanished 是渲染子进程轮换，不构成停摆 | 与 V-6、V-7 互证 |
| I-4 | 坏样本 `outcome=Failed(indexed=0)` 使该样本测到的窗口落在「枚举 + 索引写入」而非「commit」 | 后端日志未见 `Prepared commit` / `committing` |

### 5.3 未验证（本阶段无法下结论）

| 编号 | 未验证项 | 原因 / 下一步 |
| --- | --- | --- |
| U-1 | 候选②（commit 窗口）成立与否 | **测量面不可达**：不是被证否，是页面侧读不到 `is_committing`。需换手段（见 §8） |
| U-2 | 坏样本能否代表正常 commit 窗口 | 该样本 `outcome=Failed`；需先查清 Failed 根因 |
| U-3 | 候选③在更大规模（>30000 直接子项、含缩略图/大文件）下的表现 | 本轮只覆盖 30000 纯空文件 |
| U-4 | release 产物上的同口径复现 | 本轮仅 debug；`SFM_E2E_DATA_DIR` 在 release 被编译掉 |
| U-5 | 原 W-19 现象（30 s 级 UI 卡死）是否发生 | 两实验均未观测到任何停摆 |
| U-6 | 两实验结论对「真机用户数据规模」的可迁移性 | 夹具远小于真实用户索引 |

---

## 6. 门禁（`npm run check`）

判绿口径按 `RELAY-ADAPTATION.md` §4：**只认产物里的 `Test Files` 字段**。

- 命令：`npm run check`（= `ts` + `lint:check` + `test:unit:run` + `verify-changelog` + `verify:sandbox`）
- 日志：`.superpowers\sdd\b73\b73-check.log` —— **16403 bytes**，sha16 = `6DE1DFC05ED1F89E`
- 结论：**全绿**
- 与实验不并发：门禁排在实验 C、实验 D 全部结束之后单独执行（延迟百分位对 CPU 争用敏感，构建/实验并发会污染测量）。

逐字结果（原样摘录，未改写空格与括号）：

```text
Test Files  343 passed (343)
Tests  3692 passed (3692)
Duration  167.25s (transform 324.02s, setup 79.43s, import 573.44s, tests 384.26s, environment 1650.13s)
CHANGELOG 条目 : 71
OK    CHANGELOG.md 覆盖当前版本，条目顺序正确。
[sandbox-gate] 扩展入口 2 个，规则来源 src\modules\extensions\runtime\sandbox.ts
[sandbox-gate] PASS  extensions/kizemo.focus-sync/dist  (extensions\kizemo.focus-sync\dist\index.js)
[sandbox-gate] PASS  extensions/kizemo.git/dist  (extensions\kizemo.git\dist\index.js)
[sandbox-gate] OK  全部扩展入口通过
```

| 项 | 判据 | 结果 |
| --- | --- | --- |
| `ts`（`vue-tsc --build`） | 无 error | 通过 |
| `lint:check` | eslint `--max-warnings 0`、stylelint `--max-warnings 0` 均 0 problem | 通过 |
| `test:unit:run` | `Test Files` 全 passed | 通过（343/343，3692/3692） |
| `verify-changelog` | 输出 `OK` | 通过 |
| `verify:sandbox` | 输出 `OK 全部扩展入口通过` | 通过（2/2 扩展入口） |

日志中无 `ELIFECYCLE`、无 `Command failed`。

**关于 13 个语言包**：`verify-changelog` 打出 13 条 `public/changelog/<locale>/changelog.md 停在 3.22.0` 的提示（`use-changelog.ts` 会回退到英文条目）。这是**既有状态**、非本轮引入，脚本随后仍输出 `OK`，不构成失败。

**首跑假失败（留档，供后续排查）**：第一次 `b73-check.log` 只有 17 行，`ts` 通过后 `lint:eslint:check` **零输出 exit 1**；当时 debug 构建的 rustc 正占约 2.25 GB 内存。机器空闲后原样重跑即全绿（即上面这份 16403 bytes 的日志）。⇒ **门禁期间不要并发构建**；遇到「静默 exit 1」先看机器负载，别据此判代码回归。

---

## 7. 踩坑清单（本轮新增，供后续复用）

1. **`--expect-entries` 必须用「直接子项数」，不是递归数**：文件浏览器渲染 `data-virtual-total-rows == ctx.virtualRows.length`。用递归数 60000 去等 200 个直接子项，会一直等到超时并误判成产品缺陷。这是本轮最贵的一次口径错配（作废两轮运行）。
2. **弱就绪门会让 control 空转满超时**：只看 `#app` + `__TAURI_INTERNALS__` 时，Vue 实例/Pinia 尚未挂载就返回 ready，control 报 `{"via":null,"error":"no-breadcrumbs"}`，随后 240 s 空转。必须判 `hasVueApp && (hasStore || hasBreadcrumbs)`。**注意：同一次运行里 1 秒后的 target open 却成功了**（走 `pinia-workspaces-store`）—— 所以「control 失败」不等于「应用坏了」，先怀疑就绪门。
3. **不要把 `global_search_start_scan` 的 invoke resolve 当扫描结束**：它在扫描**启动**时 resolve。
4. **不要只注入一次心跳**：页面启动初期会重载，心跳对象会消失；必须每次采样自愈重装。
5. **`STATUS_INTERVAL_MS=100` 抓不住 46 ms 级窗口**，且主循环不能 < 200 ms 就停。
6. **不要用「jsonl 长时间无新行」判探针卡死**：渲染循环每样本不写 jsonl，只有 `commit_window_*` / `scan_done` / `report_written` 才写。
7. **不要在采样期间解析 21.5 MB 的 good JSON**：短暂 CPU 抖动会污染延迟百分位。
8. **不要用 `tail` / `Select-Object -Last N` 读 run 日志找探针行**：应用自身 stdout 会灌满尾部，必须按关键词 `Select-String`。
9. **`ENSURE_JS` / `READY_CHECK` 里不许出现 backtick 与 `${`**：它们会被内插进模板字面量。
10. **`deadline` 必须在 status 循环之前声明**（TDZ），故 status 循环保持在「fire 之后、deadline 之后」。
11. **日志文件在构建/门禁运行期间被独占**：`Get-FileHash b73-check.log` 会报「being used by another process」，回读要在任务结束后做。
12. **前台跑长脚本可能被掐断**：首版 `mk-flat-fixture.cjs` 前台跑到 2931 个文件异常退出；改「断点续建 + 后台 + 日志落文件」后成功。

---

## 8. 给阶段 4 的裁决建议

1. **候选③（单目录病态条目数）建议在 W-19 残留② 中降级或关闭**：30000 直接子项下无任何 RED 迹象，且机制解释清晰（虚拟列表只渲 23 行）。**但不得写「已证否」**——按冻结阈值仍是 `INCONCLUSIVE`，且 U-3 的更大规模未覆盖。
2. **候选②（commit 窗口）不要再用「页面侧读 `is_committing`」这条路**：1864 样本证明该标志在页面侧不可读，继续用同一装置只会重复产出 `INCONCLUSIVE`。可选替代：
   - (a) 用**后端日志时间戳**对齐 `Preparing commit` → `Prepared commit` / `committing` → commit 完成行，取这段时间窗，再把渲染通道的时间序列**按时间戳截取**（渲染通道本身不需要 IPC，时间戳可对齐）；
   - (b) 在 **release 产物**上直接观测（代价：会碰用户真实数据，须走「备份 → 灌夹具 → 验收 → 恢复」流程，且恢复前必须先杀进程）；
   - (c) 在页面侧主动轮询任何能反映 commit 阶段的字段（需先确认前端 store 是否真的暴露该字段，本轮未见）。
3. **先查清坏样本 `outcome=Failed(indexed=0)` 的根因**（U-2），否则任何 commit 窗口测量都建立在异常路径上。
4. **W-19 残留② 不得因本阶段而闭合**：两个候选都是 `INCONCLUSIVE`，既没拿到成立证据也没拿到证否证据。
5. **阈值零改动的口径必须继承**：本轮只修测量装置，三个阈值一字未动；阶段 4 若继续用该探针，仍不得改阈值。
6. **不要并发跑门禁与实验**：延迟百分位对 CPU 争用敏感，本轮已按「先实验、后门禁」的顺序执行。

---

## 9. 证据清单（真实字节数 + sha16，均为本轮盘上回读）

| 文件 | bytes | sha16 |
| --- | --- | --- |
| `b73-probe.mjs` | 48519 | `393413384FF373B2` |
| `b73-run.ps1` | 24760 | `8A1B65CF20572A34` |
| `b73-build.log` | 292351 | `FD078384A39B6D5E` |
| `b73-selftest.log` | 813 | `AD513F6BC33339B9` |
| `b73-runselftest.log` | 828 | `A4F7CD8050B4BB6E` |
| `b73-run-c.log` | 35970 | `2E0EC2A137A57B01` |
| `b73-run-c.json` | 409 | `E28A3C076A0C2BAD` |
| `b73-probe.c-good.json` | 21537477 | `6C42067F71E6D61E` |
| `b73-probe.c-bad.json` | 7865218 | `FF9F61719A049CD5` |
| `b73-c-good.png` | 748643 | `122A7EF9FE3D2904` |
| `b73-c-bad.png` | 748638 | `757DF920F886230B` |
| `b73-run-d.log` | 19535 | `E4C6780B9BC601FB` |
| `b73-run-d.json` | 600 | `BD0A5A1B8240ADBC` |
| `b73-probe.d-good.json` | 94639 | `A973757F718AD7CE` |
| `b73-probe.d-bad.json` | 498390 | `7D24658B61C37F3B` |
| `b73-d-good.png` | 537836 | `598C4656C11FE83B` |
| `b73-d-bad.png` | 558282 | `A40E755E96AEFA0C` |
| `mk-flat-fixture.cjs` | 1877 | `09D9AD3C9CEE273E` |
| `mk-flat-fixture.log` | 274 | `ED81896706B5B777` |

夹具实体：`C:\Users\Duanyi\afm-b73-fixture\{small(10/200), bad(200/60000), bigflat(30000/30000)}`。
隔离根：`C:\Users\Duanyi\afm-b73-isolated\{c-good, c-bad, d-good, d-bad}`（收尾经 `b73-run.ps1 -Action cleanup` 删除，删除后回读确认）。