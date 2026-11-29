# 批次 80 计划与结果 — W-20 取证装置三缺陷修复 + 三档真机取证

日期：2026-11-28
状态：装置已修好并实证跑通；W-20 在三种工作负载下**未复现**（不得记为阴性）

## 1. 背景

批次 79 的真机轮次 0 命中，已定性为「取证装置自己没把夹具扫描跑起来」，而不是「W-20 现场不存在」。批次 79 §6 第 6 条把装置缺陷登记为三条 (a)(b)(c)，列为批次 80 的首要输入。本批目标：先把装置修到「能证明夹具那一枪真的执行过」，再谈 W-20 归因。

## 2. 三条已登记缺陷的修法

### (a) 隔离实例启动即全量扫真实盘

问题：`Start-IsolatedApp` 只设 `SFM_E2E_DATA_DIR`，扫描根仍来自前端真实盘列表 ⇒ 每次启动先扫 C:/ + D:/ 约 121 万文档，探针等 idle 必然耗尽（`idleWaitedMs≈900000`）。

否决的两条路：

- 只改前端 `selectedDriveRoots`：会被 `sharedDrives.some(d => d.path === root)` 过滤成空集。
- 只关掉启动自动扫描：第二次扫描会被判成增量，增量路径（`flush_pending_changes`）没有取证点。

采用：后端 debug-only 覆盖开关。`src-tauri/src/global_search/scan.rs` 新增

- `E2E_SCAN_ROOTS_ENV = "SFM_E2E_SCAN_ROOTS"`
- `parse_e2e_scan_roots(raw) -> Option<Vec<String>>`（纯函数，带 1 条单元测试）
- `e2e_scan_roots_override()`（`#[cfg(debug_assertions)]`，release 恒 `None`）

在 `global_search_start_scan` 内把 `requested_drive_roots` 替换为夹具根（位置在 `existing_drive_roots` 之前），并在 `e2e_scan_roots.is_some()` 时绕过 `decide_scan_route` 强制全量重扫。新日志行：`e2e scan-root override in effect: requested drive roots replaced with [...]`、`e2e scan-root override: forcing a full rescan of [...]`。

### (b) 嵌套 C 档第二腿 CDP 被拒却回 0

`b73-run.ps1` 的 `Action-RunC` 增加 `$runStarted` / `goodOk` / `badOk`，任一腿断言失败即 `exit 5`；`b75-run-flat.ps1` 增加 `$flatStarted` + `Assert-ProbeRound 'flat'` + `B75_FLAT_FAIL` + `exit 5`。「装置失败被吞成成功」不再可能。

### (c) 平铺档删除隔离根遇文件占用

新增 `Remove-IsolatedRoot`，3 次重试，每次先 `Stop-AllAppInstances`。

## 3. 本轮新发现并修掉的两个装置缺陷（不在批次 79 清单里）

### A. `Write-Output` 污染函数返回值

`Invoke-ExperimentC` 里 `Write-Output ('probe_exit_'+$label+'='+$exit)` 混进返回值 ⇒ `$goodExit` 变成 `@('probe_exit_good=0', 0)`，日志实测 `good_exit=probe_exit_good=0 0`；`Assert-ProbeRound` 里 `[int]$probeExit` 抛 `InvalidArgument`，**断言①被整条跳过**（那一轮仍被判 `ROUND_OK`）。

修法：两处（`Invoke-ExperimentC` / `Invoke-ExperimentD`）改 `Write-Host`；`Assert-ProbeRound` 增加数组防御（取末元素）。

### B. CDP 端口竞争导致新实例静默不开调试口

bad 腿 WebView2 全程 `browser_alive=true`、心跳正常，但 45777 从未 LISTEN，`Wait-CdpReady` 等满 180 s 后 `CDP not ready: 由于目标计算机积极拒绝 (127.0.0.1:45777)`，探针未运行（报告仍是上一轮旧档）。

根因：上一轮被 `Stop-Process -Force` 杀掉的 WebView2 浏览器进程仍占着 devtools 端口。

修法：新增 `Wait-CdpPortFree`（TcpClient 探测 127.0.0.1，轮询至空闲）；`Invoke-ExperimentC` 改为最多 2 次尝试，每次先 `Stop-AllAppInstances` + `Wait-CdpPortFree 30`，起不来则记 `CDP_ROUND_RETRY <label> attempt=N` 再来一次。重试不当成功掩盖——端口竞争本身已被预防，重试只挡残余抖动，且必留日志痕迹。

## 4. 判据

三证据齐才算一腿真的跑了：报告 mtime 是本轮 / `preflight.idleReady=true` 且 `scanFired.fired=true` / 隔离根日志里有 `e2e scan-root override in effect` 且点名夹具根。

本轮新增第 6 条：**后端必须有一轮 `reason=Manual` 的扫描**。理由：取证行只在全量扫描走到失败路径时才写，若夹具那一枪根本没执行，`NO CAPTURE` 没有任何解释力。批次 79 的 bad / flat 两腿正是这种情形。

鉴别力自证（本轮实跑，非声称）：

- 绿档：三档真实日志各命中 1 处，命中行就是 `scan round timings ... reason=Manual`；
- 红档：把 good 日志里的该行删掉另存为 `.superpowers/sdd/b80/b80-assert6-red-sample.log`（39 行），断言判红（0 命中）；
- `PARSE_ERRORS=0`。

诚实边界：这条断言在**本次真机链之后**加入，因此本轮绿线**不是**被它保护的；下次运行起受它门禁覆盖。

## 5. 真机执行（盘上结果）

整链 `.superpowers/sdd/b80/b80-run.cmd` 6 步：`b80-run.log` 66 行，末行 `B80_RUN_DONE`，`CHAIN_EXIT=0`，每步 `exit=0`。

| 档 | CDP | 探针 | 环比 | 扫描轮（Startup → Manual） |
| --- | --- | --- | --- | --- |
| good（small 200 条） | ready pages=1（约 1 s） | exit=0 | ROUND_OK | Full/Completed 252 ms / 200 条 → 225 ms / 200 条 |
| bad（200 目录 × 299 = 60,000 条） | ready pages=1 | exit=0 | ROUND_OK | 29,078 ms / 60,000 → 29,063 ms / 60,000 |
| flat（bigflat 30,000 条） | ready pages=1 | exit=0 | ROUND_OK | 14,478 ms / 30,000 → 14,562 ms / 30,000 |

每档两轮都 `mode=Full outcome=Completed`；`commit window end: duration_ms=83/90（good）、641/645（bad）、838/844（flat）`；bad 轮 `scan root timings` 显示 `enumerate_ms=28320` 而 `index_write_ms=67` ⇒ 时间几乎全在枚举，不在索引写入。三档隔离根日志分别 40 / 71 / 68 行，`override` 各 2 行、`reason=Manual` 各 1 行、`staged index failure` 各 0 行。

一个未解释的观测：同一棵树的两轮扫描，`scan root timings` 的 `depth` 分别报 9 与 16（三档一致地都是 9 → 16），而 `elapsed` 差异在噪声内。未查，登记为观测项，不改代码。

## 6. 结论

- 装置已实证跑通：三档都把夹具根的**全量**扫描真正执行完，前端探针与后端日志对得上。
- W-20 **未复现**：三次 collect/classify 全部 `capture lines: 0` / `VERDICT: NO CAPTURE FOUND`。因为两轮扫描都走到 `Completed`，取证行（只在失败路径写）本就不会出现 ⇒ 这三次 0 命中**没有解释力**，**不得记为 W-20 阴性**。
- W-20 归因仍 OPEN：候选①外部删除者（杀毒 / 同步盘 / 清理工具）、③未知、④自家 `cleanup_orphan_index_dirs` 误删在飞 staging 均未排除。

## 7. 下一批输入

1. 让夹具扫描**注定失败**以验证取证链端到端：例如夹具根在扫描中途被删除（外部删除者模拟），或注入一次写失败，观察 `staged index failure detail` 是否落行。这是「判据有鉴别力」的最后一块——现在只证明了「成功路径不写取证行」，尚未证明「失败路径一定会写」。
2. 若要验候选①，需要构造删除者并留时间戳证据；若要验候选④，需要把 `cleanup_orphan_index_dirs` 的 pid / 年龄守卫在真机上打点。
3. 本批新增开关只存在于 debug 构建（release 编译掉），不影响交付包。

## 8. 门禁与家规

- Rust：`cargo test --lib` → `test result: ok. 1779 passed; 0 failed; 5 ignored`（基线 1778 + 5 ⇒ 恰好 +1 = 新增解析用例，无回归），日志 `.superpowers/sdd/b80/b80-lib-test.log`（165,068 B）。
- 前端未改 ⇒ 未重跑（基线 344 files / 3701 tests）。
- debug + CDP 二进制：`BUILD_EXIT=0`；构建后回读 `tauri.conf.json` 命中 0；exe 125,845,504 B @ 2026-11-28 19:44:27。
- 未升版号（仍 3.24.2）、未 commit/push/tag、未对外发布、未改 `docs/relay.json`（仍 blocked）、`release/` 顶层官方 3.24.2 逐字节未动；无本地包（无界面改动，不需装机验收）。