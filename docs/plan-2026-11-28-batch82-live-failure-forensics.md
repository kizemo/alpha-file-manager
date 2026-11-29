# 批次 82 计划与结果：W-20 真机失效取证（两条机制各一次 + 成功路径生命周期日志）

- 日期：2026-11-28
- 仓库：`F:\soft\00selfmade\filemanager\sigma-file-manager`（分支 `main`）
- 依据：`docs/handoff-2026-11-22-batch38-onedrive-readonly.md` **§五十八** 第 10 节（批次 82 建议）
- 状态：**已执行完毕**；`W-20` 记为 **已缓解（外部篡改可见）**（用户 2026-11-28 裁决，原文口径；依据与硬边界见 handoff §五十九 §10 第 1 条）
- 家规：未升版号（3.24.2）、未 commit/push/tag、未发布、`docs/relay.json` 未改（`status=blocked`）、`release/` 顶层未动、**不打包 exe**

---

## 1. 要回答的问题

批次 81 只证明了取证串**有鉴别力**（单测用真实坏索引：`managed.json` 读得到、能分清「登记过但查无此文件」）。但**真机上一次都没打出过 `staged index failure detail:` 行** —— 批次 80 三档全 `NO CAPTURE FOUND`，批次 81 才定位到根因是「守卫闭眼 + 该路径不落日志」。

因此本批的问题是：

> 在真机上对外部篡改（① 对 staging 目录施加写入拒绝；② 直接把 staging 目录删掉），`commit` 之后**会不会**暴露成一次可观测的扫描失败？如果会，失败签名长什么样、两条机制能不能区分？

## 2. 非目标（本批明确不做）

1. **执行期间不改 `W-20` 状态**（本批原计划）；**收口时用户已裁决「记为已缓解（外部篡改可见）」**，裁决依据与三条硬边界见 handoff §五十九 §10 第 1 条。
2. 不改任何判定分支、不改 `status.json` 语义、不改前端。
3. 不给生命周期日志加 `cfg` 守卫（release 也带）。
4. 不打包 exe（理由见 §7）。
5. 不动 `describe_staged_index_failure`（批次 81 证据链保持原样）。

## 3. 代码改动

唯一改动文件 `src-tauri/src/global_search/scan.rs`：

| 位置 | 内容 |
|---|---|
| `scan.rs:1636` | 新增 `describe_sidecar_dir(path: &Path) -> String`，把同级目录条目拼成现场串 |
| `scan.rs:1655` | 新增 `log_staged_index_lifecycle(stage, path, detail)`，统一前缀 `staged index lifecycle:`，info 级 |
| `scan.rs:1144` | 取证点 1/4 `staging_created` |
| `scan.rs:1323` | 取证点 2/4 `committed`（带 `indexed_items=`） |
| `scan.rs:1333` | 取证点 3/4 `validated`（带 `doc_count=`） |
| `scan.rs:1364` | 取证点 4/4 `activated`（带 `staging_moved_from=`） |

四个取证点注释统一为 `// FORK-MODIFICATION 2026-11-28（批次 82）：成功路径取证点 N/4`。

## 4. 真机装置

`.superpowers/sdd/b82/b82-run.ps1`：盘上 **21,520 B**，`nonAscii=0`，`parse_errors=0`。

- 复用：dot-source `..\b73\b73-run.ps1 -Action plan` 拿 `Stop-AllAppInstances / Wait-CdpPortFree / Start-IsolatedApp / Wait-CdpReady / Stop-App`（隔离根 + 沙箱桌面 + CDP）。
- 注意：b73 的 `param` 会覆盖同名变量 ⇒ dot-source 后强制重置 `$IsolatedRootBase` / `$CdpPort`，自用变量一律 `B82` 前缀。
- 夹具：**自己造的 flat 30,000 条** `C:\Users\Duanyi\afm-b73-fixture\bigflat`，全量扫实测 `elapsed=14.2–16.1 s`。不用 nested 60,000（太慢且无额外证据）。
- 判定档：`MECHANISM_CONFIRMED` / `FAILURE_DETAIL_STATUS_MISMATCH` / `INDETERMINATE`。

启动命令（可复用）：

```powershell
$repo='F:\soft\00selfmade\filemanager\sigma-file-manager'
pwsh -NoProfile -ExecutionPolicy Bypass -File "$repo\.superpowers\sdd\b82\b82-run.ps1" -B82Action all `
  -FixtureRoot 'C:\Users\Duanyi\afm-b73-fixture' -B82RootBase 'C:\Users\Duanyi\afm-b82-isolated' `
  -B82CdpPort 45777 -CdpWaitSeconds 180 -StagingWaitSeconds 90 -ProbeWaitSeconds 300 2>&1
```

### 4.1 装置迭代（本批累计 5 处修复）

1. 判定加**注入时刻切片**，新增判定档 `FAILURE_DETAIL_STATUS_MISMATCH`：防止拿注入前的旧失败明细冒充本轮证据。
2. **轮询 + 失败即冻结**：400 ms 轮询 `status.json` 记 `statusOutcomesSeen`；`Get-Content -Tail 40` 命中失败明细后 `Start-Sleep 1500 ms` → `Stop-App`，并缩 `$deadline` 25 s。
3. **日志读取改 `Get-Content -Raw` + 8 次重试**：`[System.IO.File]::ReadAllText` 撞「being used by another process」会被 catch 静默清零证据。
4. **`delete` 注入改 5 次重试 + `Rename-Item` 兜底**，并记录实际生效原语（`injectionPrimitive` / `injectionAttempts`）。
5. **切片口径改为「本轮 staging 叶子名首次出现的行」**（`judgeScope=since_staging_mention`）。这是第 4 次运行 `INDETERMINATE` 的根因：应用日志时间戳是 **UTC**（`[2026-11-28][12:41:36]` = 本地 20:41:36），装置用本地 `20:xx` 前缀比较 ⇒ `[12:...` < `[20:...` ⇒ 自证据全被过滤（`judgedLinesKept=1`、`failureDetails=0`）。

> 定性：第 4 次 `INDETERMINATE` 是**装置 bug**，不是应用问题，更不是「故障不存在」。已修并重跑，不作为反面结论。

## 5. 判据（本批采用的鉴别力设计）

| 判据 | 含义 | 防的假绿 |
|---|---|---|
| 失败明细行必须出现在**本轮 staging 叶子名之后** | 排除注入前旧证据 | 时间切片错位 |
| `statusOutcome=failed` **且** `statusOutcomesSeen` 含 `failed` | 同时保留「曾失败」与终值 | 应用自动重扫把 status 覆盖成 `completed` |
| `injectionPrimitive` + `injectionAttempts` 必须记录 | 证明篡改真的生效 | 注入静默失败却判「故障不存在」 |
| 注入前后取样（files / bytes / exists） | 证明篡改改变了现场 | 目标目录不存在仍判 CONFIRMED |
| `commit window end` 与失败行必须**同轮** | 证明失败的时序在 commit 之后 | 跨轮拼接证据 |

## 6. 结果

### 6.1 deny 轮（`icacls /deny` 写拒绝）→ `MECHANISM_CONFIRMED`

- `staging=...\.index.staging.1795869682126.412840`，`ageMs=113`；注入前 9 files / 1919 B；注入后 files=0 且不可读；`icacls /deny` exit=0。
- 应用侧：`commit window end: duration_ms=4 indexed_items=30000` —— **commit 仍报成功**。
- 失败行（节选）：

```
[2026-11-28][12:41:36][ERROR] staged index failure detail: Failed to open file for read:
'IoError { io_error: Os { code: 5, kind: PermissionDenied, message: "拒绝访问。" },
 filepath: "...\\00d61e062dee43c69caf983f50e367ed.fieldnorm" }' | ...
 staging_dir_vanished unreadable: 拒绝访问。 (os error 5)
 parent_entries=[".index.staging.../", "index/"]
```

- `scan round timings: mode=Full outcome=Failed elapsed=14262ms`；`statusOutcome=failed`、`outcomesSeen=[failed]`、`frozen=True`、`probeKilledAfterFreeze=True`。
- 统计：`appLogBytes=9388`、`judgedTotal=51 kept=32`、`stages=[staging_created,staging_created]`、`commitEnd=1`、`cleanupExit=0`。

### 6.2 delete 轮（删掉 staging 目录）→ `MECHANISM_CONFIRMED`

- `staging=...\.index.staging.1795869735246.323776`，`ageMs=75`；注入前 9 files / 1919 B；注入后 **exists=False**；`primitive=remove`、`attempts=1`、`out=removed on attempt 1`。
- 应用侧：`commit window end: duration_ms=6 indexed_items=30000` —— **commit 仍报成功**。
- 失败行（节选）：

```
FileDoesNotExist("...\\4c5c11d79e3843cb845f7d879ff736f0.fieldnorm") ...
unreadable: 系统找不到指定的路径。 (os error 3)
parent_entries=["index/"]
```

- `statusOutcome=failed`、`outcomesSeen=[failed]`、`frozen=True`。
- 统计：`appLogBytes=9877`、`judgedTotal=55 kept=36`、`stages=[staging_created,staging_created]`、`commitEnd=1`、`cleanupExit=-1`。

### 6.3 成功路径四取证点（同批真机打全）

`stage=committed ... indexed_items=30000` → `stage=validated ... doc_count=30000` → `stage=activated path=...\index staging_moved_from=...\.index.staging.<stamp>.360496`，对应 `commit window end: duration_ms=795 / 804`。

## 7. 不打包 exe 的理由

无界面改动、无装机验收对象：唯一改动是 4 行 info 级日志 + 2 个辅助函数；`SFM_E2E_SCAN_ROOTS` 覆盖仅 `#[cfg(debug_assertions)]` 生效；不改判定分支、不改 `status` 语义、不改前端。真机取证已用 debug 二进制完成并拿到判定行，装包不提供额外证据。

## 8. 门禁与构建

- `cargo test --lib` → `test result: ok. 1780 passed; 0 failed; 5 ignored; 0 measured; 0 filtered out; finished in 18.84s`（与基线一致，总数 1785）。
- 构建：`B82_BUILD_EXIT=0`；`src-tauri\target\debug\alpha-file-manager.exe` **125,850,624 B**、mtime **2026-11-28 20:29:58**；`tauri_conf_cdp_hits=0`（CDP 补丁已回滚）、`B73_BUILD_OK`、`release_recent_writes=0`、`app_instances_running=0`。

## 9. 结论与未决

**已坐实的结论**

1. 两条外部篡改在真机上**都能被观测**，且**都可稳定诱导**（delete 轮连续两次 `removed on attempt 1`）。
2. 失败点在**校验阶段读 `.fieldnorm`**，而 `commit` 已报成功 ⇒ 两条日志行不构成「commit 写入失败已复现」的表述依据。
3. 两条机制签名**同类不同码**：`os error 5 (PermissionDenied)` vs `os error 3 (路径不存在)`，可用于区分。
4. 成功路径生命周期四阶段在真机可用。

**未决（需用户或后续批次处理）**

1. ~~`W-20` 口径裁定~~ → **已裁决（2026-11-28，用户）：记为「已缓解（外部篡改可见）」。** 依据：`W-20` 书面定义覆盖 **commit/validate 阶段**（handoff L6329），本批失败落在 validate 阶段。硬边界：只证明「外部篡改可被观测并导致整次扫描作废」，**不**证明自发发生；是「已缓解」**不是**「已修复 / 已闭合」，也**不是**「commit 写入失败已复现」。
2. **新登记的真实问题**：失败后应用会立即自动重扫，把 `status.json` 的 `last_scan_outcome` 覆盖成 `completed` ⇒ 前端若据此提示「上次失败」将永远看不到。需单独开批取证覆盖时序，并决定是否把「最近一次失败」独立持久化。
3. 生命周期日志每轮 4 行 info，量级可接受，暂不加节流。

## 10. 证据路径

| 用途 | 路径 | 盘上事实 |
|---|---|---|
| 真机结果（当前唯一有效） | `.superpowers/sdd/b82/logs/b82-result.json` | 10,378 B；`generatedAt` 2026-11-28 20:43:03 |
| 装置 | `.superpowers/sdd/b82/b82-run.ps1` | 21,520 B；`nonAscii=0`；`parse_errors=0` |
| 探针日志 | `.superpowers/sdd/b82/logs/b82-probe-deny.log` / `.err`、`b82-probe-delete.log` / `.err` | — |
| 代码 | `src-tauri/src/global_search/scan.rs` | 1636 / 1655 / 1144 / 1323 / 1333 / 1364 |
| 二进制 | `src-tauri/target/debug/alpha-file-manager.exe` | 125,850,624 B；mtime 2026-11-28 20:29:58 |