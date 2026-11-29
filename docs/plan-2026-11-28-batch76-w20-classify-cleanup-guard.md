# 批次 76 计划：W-20 机制二分类 + 孤儿清理加固 + 门禁基线 + 口径 B UI 回归

日期：2026-11-28
上一批：`docs/plan-2026-11-28-batch75-w20-rootcause-and-koujing-b.md`（批次 75：W-20 根因「定案」+ 口径 B 落地 + 门禁绿线重标定）
交接：`docs/handoff-2026-11-22-batch38-onedrive-readonly.md` §五十二（批次 75）

## 一、本批要完成的四件事

| # | 事项 | 交付物 | 判据 |
|---|------|--------|------|
| D1 | 孤儿清理加固（我们自己代码里的缺陷） | `index.rs` 的 `cleanup_orphan_index_dirs` 加**新鲜度闸门** + 判别性单测 | 新鲜侧车目录**必须保留**；过期侧车目录照旧清理 |
| D2 | W-20 真机压力判别器（红） | `index.rs` 里 `#[ignore]` 的压力档：重复「commit + 显式 merge + validate」 | 能把 W-20 打成红（复现）或明确判死（造不出） |
| D3 | 门禁绿线基线采集 | 探针 baseline 从 `null` 变成真实数字（落盘） | 基线文件存在且被探针读取 |
| D4 | 口径 B 的 UI 层回归 | 分页/滚动/「加载更多」是否随 N 变化的结论 + 必要测试 | 结论写进台账，行为有测试兜底 |

## 二、本批最重要的发现：批次 75 的「根因定案」有一处未闭合

批次 75 把 W-20 的机制写成「tantivy 受管目录 gc 与段组件写入并发」，并给出确定性单测
`index.rs:1109 managed_directory_gc_deletes_registered_but_not_living_files`。
但批次 75 自己在 §五十二·2 写了诚实边界：「批次 73 那一次失败确实被这条 gc 竞态打中」**仍是推断**。

本批把候选面补成**两类**（两类都能产生同一条错误串）：

- **M1（tantivy 侧）**：`ManagedDirectory::garbage_collect` 删除「已登记 `.managed.json`、
  尚未进入 `meta.json` 存活清单」的文件 ⇒ 写段组件的线程写完立刻 `open_read` 读回失败。
  源码依据：`managed_directory.rs:109-200`（gc 判定在 `:141-144`）、`segment_updater.rs:442-456`
  （`save_metas` 后立刻 gc，`:452`）、`:655-675`（merge 路径 gc，`:672`）、
  `segment_writer.rs:389-419`（写完立刻读回，`:401-403`）。
- **M2（我们侧，批次 75 没查过）**：`index.rs` 的 `cleanup_orphan_index_dirs` **无条件删除**
  所有 `.index.staging.*` / `.index.backup.*` / `.index.trash.*` 目录
  （`index.rs:199-217`，唯一调用点是 `scan.rs:187` 的 `global_search_init`）。
  它删的目录里**可能有一个正在跑的扫描的 staging 目录** ⇒ 扫描写段时
  `open_read` 报 `FileDoesNotExist(.../<staging>/<seg>.fieldnorm)` ⇒
  `writer.commit()` 失败 ⇒ 整次扫描作废 —— **与批次 73 的现场完全一致**。

两条候选给出的错误串一模一样，所以**必须靠现场分类**才能定案。
批次 74/75 已经装好了分类器：`describe_staged_index_failure` 会把
`segment_files` / `staging_files` / `parent_entries` / `managed.json` / `meta.json` 一起打进错误消息，
并在 `scan.rs` 落 `[global-search] staged index failure detail:` 日志行。

- 判别式：`managed.json` 登记了、`staging_files` 里查无此文件 ⇒ **M1（组件被 gc）**；
  `parent_entries` 里连 staging 目录都没有 ⇒ **M2（目录被删）**；两处都没有 ⇒ 从未创建（写本身失败）。

## 三、D1：孤儿清理加固（本批的代码修复）

### 3.1 缺陷

`cleanup_orphan_index_dirs` 现在是「看到前缀就删」：

- **H1（口径 A 被自己拆掉）**：批次 74 落地的「失败后回退旧索引」依赖 `.index.backup.*`。
  但应用**下次启动**的 `global_search_init` 会把这些备份目录**全删掉** ⇒
  跨重启的恢复机会被启动清理直接销毁。
- **H2（在飞 staging 被删）**：只要 `global_search_init` 在一次扫描进行中被调用，
  那一轮扫描的 staging 目录会被删掉 ⇒ 直接产出 W-20 的错误串。

### 3.2 修法

给清理加**新鲜度闸门 + pid 守卫**：只清理「确实是孤儿侧车、且已过期、且不属于本进程」的侧车目录。

- 阈值：`ORPHAN_SIDECAR_MAX_AGE = 6 小时`。
- **创建时刻以目录名里的 13 位毫秒时间戳为准**（rename/改名不会更新 mtime，
  mtime 并不代表「侧车创建于何时」）；只有目录名解析不出时间戳时，才退回 mtime 兜底。
- mtime 兜底判定同时看目录自身与直接子项：tantivy 往 staging 目录里**新建文件**会刷新目录 mtime，
  而「目录 mtime 只在增删条目时变」这个坑由子项 mtime 兜住。
- **pid 守卫**：目录名里带的 pid 等于本进程 pid 时一律不删（自己刚建的侧车不自伤）。
- 未来时间戳视为新鲜（不删）；既无目录名时间戳又读不到 mtime 时视为不删（宁留不删）。
- 边界（诚实记录）：一轮扫描超过 6 小时且期间没有任何文件落盘时仍可能被删；
  典型全量扫描是 22 分钟量级，不在该风险区间。

### 3.3 判别性测试（红 → 绿）

- `cleanup_orphan_index_dirs_removes_stale_staging_and_backup_dirs`：staging/backup 侧车已超过 6 小时阈值 ⇒ 必须被清理。
- `cleanup_orphan_index_dirs_keeps_fresh_sidecar_dirs`：新建侧车（目录名时间戳为当前时刻）⇒ 必须保留。
- `cleanup_orphan_index_dirs_never_deletes_sidecars_owned_by_this_process`：目录名里的 pid 等于本进程 ⇒ 一律不删。

（实现保留 `cleanup_orphan_index_dirs(base_dir)` 原签名，阈值以 `ORPHAN_SIDECAR_MAX_AGE` 常量表达，不引入 `Duration` 参数。）
红档取证：把判定退回旧语义（`is_orphan_sidecar_dir(...) || true`）后，上述后两条判别性用例 FAILED（新鲜 staging 被删、本进程侧车被删），复原后转绿。

## 四、D2：W-20 真机压力判别器

批次 74 的复现档（60,000 条 / 生产同构）**全绿**，且 `segments_before_merge=1` ⇒
**显式 merge 根本没被触发**（`merge_index_segments` 在段数 ≤ 4 时直接返回）。
批次 74 的 7 条文档档触发了 merge，但规模太小。

本批的压力档按生产序列重复跑：

```
create_fresh_index(staging) → create_bulk_index_writer
  → 每批：add_document × N → commit() → merge_index_segments()
  → wait_merging_threads() → drop(index) → validate_staged_index(total)
```

段数会越过 `MAX_INDEX_SEGMENTS(4)` ⇒ 显式 merge 必然发生 ⇒ merge 线程的 gc 与
commit 线程的 gc 都会跑 ⇒ 若 M1 成立，这里应当打出红。

判据：`validate_staged_index` 报错且错误串含 `Failed to open file for read` ⇒ 红（M1 复现）。

## 五、D3 / D4

- D3：探针 `--self-test` 的 `baseline` 至今是 `null`（批次 74 结论：不能用「同机基线分位数」口径）。
  本批从批次 75 的 release 实测产物落一份真实基线文件，并让探针能读它。
- D4：查前端结果列表的分页 / 滚动 / 「加载更多」是否依赖 N（口径 B 把渲染条数从约 2N 收到 N）。

## 六、本轮工具坑（沿用批次 75 的约定）

- `.cmd` / `.ps1` 纯 ASCII；`.cmd` 用 CRLF 行尾（LF 会丢末行）；后台构建内部 `> log 2>&1`，不挂管道。
- 门禁不得与构建/实验并发。
- cargo 一律用 `--manifest-path <绝对路径>`（bash 安全策略拒绝「切目录 + 写文件」组合）。
- 压测档用 `#[ignore]` 标注，避免拖慢默认 `cargo test --lib` 门禁。

## 七、状态

本批已完成：代码修复（D1）、压力档与实跑（D2）、门禁基线（D3）、UI 层回归（D4）均已落盘；门禁数字、打包与台账回填见本文件 §八。注：本批未做真机 UI 验收；D2 为受控环境压力档，其结论边界见 §八。

## 八、本批结果（批次 76）

回填时间：2026-11-28。以下所有数字均由 `.superpowers/sdd/b76/b76-apply-ledger.mjs` 从**盘上产物**回读后写入，不抄会话摘要。

### 8.1 D1 孤儿清理加固（含红→绿取证）

- **缺陷**：`cleanup_orphan_index_dirs`（`src-tauri/src/global_search/index.rs`）旧语义是「看到前缀就删」，无条件删除所有 `.index.staging.*` / `.index.backup.*` / `.index.trash.*`。两个副作用都能在真机上发生：① **口径 A 的跨重启回退窗口被启动清理销毁** —— 批次 74 落地的「扫描失败后回退旧索引」依赖 `.index.backup.*`（`restore_latest_index_backup`），而应用下次启动的 `global_search_init`（`scan.rs:187` 唯一调用点）会把备份目录全删；② **在飞 staging 被删** —— 只要 `global_search_init` 在一次扫描进行中被调用，那一轮扫描的 staging 目录会被删。
- **修法**：新增常量 `ORPHAN_SIDECAR_MAX_AGE = 6 小时`；`cleanup_orphan_index_dirs` 改为只删「孤儿」侧车目录；新增 `is_orphan_sidecar_dir` / `sidecar_creation_time` / `sidecar_name_parts` / `sidecar_latest_modified_at`。判定两条都满足才删：① **不是本进程建的**（目录名末段的 pid 就是创建者；pid == 本进程 ⇒ 一律不删，本进程建的目录可能正在被写）；② **够老**（创建时刻距今 >= 6 小时）。
- **创建时刻优先取目录名里的 13 位毫秒时间戳**（`.index.<label>.<ms>.<pid>`），名字解析不出来才退回 mtime。理由：**rename 不更新 mtime** —— `replace_index_dir` 把在线索引改名成 `.index.backup.*` 之后，备份目录保留的是在线索引的旧 mtime；拿 mtime 当「创建时刻」会把刚建好的回退窗口误判成孤儿。未来时间戳（时钟回拨 / 名字被改过）视为新鲜不删；时间戳完全读不到不删（保守）。
- **订正本计划 §3.2 的措辞**：原文写「目录本身与直接子项里最新 mtime」，实现改为「名字里的创建时刻优先、mtime 仅兜底」，理由如上。
- **测试**：`cleanup_orphan_index_dirs_removes_stale_staging_and_backup_dirs`（旧时间戳 ⇒ 必须删）、`cleanup_orphan_index_dirs_keeps_fresh_sidecar_dirs`（**判别性**）、`cleanup_orphan_index_dirs_never_deletes_sidecars_owned_by_this_process`；原有 `cleanup_orphan_index_dirs_removes_staging_and_backup_dirs` 按新语义改写。
- **红→绿取证（已做）**：把判定临时退回旧语义（无条件删侧车目录）跑定向测试 ⇒ 两条判别性用例 **FAILED**（`1 passed / 2 failed (旧语义下两条判别性用例 FAILED)`），复原后全绿。红档日志 `.superpowers/sdd/b76/b76-cleanup-red.log`，绿档由全量门禁覆盖。
- **诚实边界**：D1 是**独立缺陷**，**不是** W-20 根因（批次 75 交接已写「M2 已排除，勿再试」）。本批不宣称修复了 W-20。

### 8.2 D2 W-20 真机压力判别器

- 新增 `w20_stress_commit_merge_validate_repro`（`#[ignore]`，仓库内、按需手动跑）。反复执行**生产提交序列**：commit → 显式 merge → `wait_merging_threads` → `drop(index)` → `validate_staged_index`（**从盘上重新打开**才算数，复用内存里的 Index 句柄不会因为段文件被 gc 删掉而失败）。
- 三条来自批次 74/75 的教训写进了测试：① 段数必须推过 `MAX_INDEX_SEGMENTS = 4`，否则 `merge_index_segments` 直接返回 0、显式 merge 根本不发生（批次 74 复现档 `segments_before_merge=1` 等于没测）；② 必须从盘上重新打开；③ 必须逼出 tantivy 的「**中途 flush**」—— 那才是 W-20 机制要的竞态窗口。
- **手段与踩坑**：writer 内存预算必须 > tantivy 0.26 的下限 —— `writer_with_num_threads` 直接拒绝 `InvalidArgument("The memory arena in bytes per thread needs to be at least 15000000.")`，首次按 4 MB 跑直接红在参数校验上（已改：下限提到 `15_000_000`，即 tantivy 接受的最arena）；随后把**每 commit 的文档数**调过该 arena（生产预算是 100 MB，要几百万条文档才触发中途 flush）。
- 本批实跑参数：`ROUNDS=3 / DOCS=1200000 / COMMITS=6 / MEMORY_BUDGET=15000000`（写在 `.superpowers/sdd/b76/b76-w20-stress.cmd` 里，可复跑）。
- **实跑结论**：**未复现** —— 3 轮全部通过（每轮都真的把段数推过了 `MAX_INDEX_SEGMENTS` 并发生了显式 merge；压测档的 `test result` = ok. 1 passed / 0 failed）。判据 = `validate_staged_index` 报错且错误串含 `Failed to open file for read`（红 = W-20 复现）；每轮打印 `segments_before` / `merged`，本批 `174/174/174` 段、`171/171/171` 次显式合并。
- **诚实边界**：压测档是「受控环境下有没有自己冒出来」的判别器，**没复现不等于 W-20 不存在**（批次 73 那一次真机失败仍属未解释事件）。本批**未做真机 UI 验收**（release 启动即触发 E:/F:/ 全量重扫，与夹具扫描抢跑的老问题仍在）。

### 8.3 D3 门禁绿线基线采集

- 新增 `.superpowers/sdd/b76/b76-build-baseline.mjs` → 生成 `.superpowers/sdd/b76/b76-baseline.json`，**数字全部来自盘上产物**（批次 73 的 `b73-probe.c-good.json` / `b73-probe.d-good.json`），脚本不做手工填值。
- green line 取 `rebaselinedIn` 最大的那份（批次 75 重标定：`red p95 1000 ms / red max 30000 ms / green p95 100 ms / green replyLag 50 ms / maxRafGap 仅观测（rebaselinedIn=75）`）；批次 73 mode D 那份还带着**改标定前**的旧阈值（green replyLag 10 / rafGap 200），已排除出基线。
- 窗口实测：mode C = `renderer` / `commit` / `scanPhase` / `idle` / `statusChannel`；mode D = `open`。
- 探针接线（`.superpowers/sdd/b73/b73-probe.mjs`）：新增 `--baseline <file>` 参数（默认读 `../b76/b76-baseline.json`）；报告新增 `baselineReference`（路径 / 是否载入 / 原文）与 `baselineDelta`（逐窗口 p95 / max / replyLag 的差值）；**不动** `report.baseline`（运行期 5 次空闲采样）的旧语义，以免破坏批次 73/75 报告的可比性；自检新增 `baseline_reference_is_loaded` 检查作为硬保证。
- 探针自检实测：`ok:true / 7 checks 全绿（含 `baseline_reference_is_loaded`）/ non_ascii_chars=0`，日志 `.superpowers/sdd/b76/b76-probe-selftest.log`。

### 8.4 D4 口径 B 的 UI 层回归

**结论：界面层不存在「随 N 变化」的分页 / 滚动 / 「加载更多」机制。**

- store 层：`src/stores/runtime/global-search.ts:474-476` 合并去重后按 score 降序 `slice(0, limit)` ⇒ N 只决定「**收到多少条**」。
- 组件层：`src/modules/global-search/components/global-search-result-list.vue:332` 对 `props.entries` 直接 `v-for` 渲染 ⇒ 没有分页、没有虚拟滚动、没有「加载更多」。组件里唯一的滚动代码是 `scrollFocusedRowIntoView`（键盘焦点滚进可视区），与条数上限 N 无关。
- 全模块源码扫描 `pagination|loadMore|load-more|pageSize|currentPage|visibleCount|virtual|virtual-list|加载更多|下一页` **零命中**（除新测试文件自身）。
- 守卫型测试（新增）：`src/modules/global-search/components/__tests__/global-search-result-list-pagination.test.ts` 3 条 —— ① 渲染行数 = 传入条目数（虚拟化会被抓出来）；② 换 N 行数跟着变且无任何分页 / 加载更多控件；③ 组件源码里没有分页 / 加载更多的实现。
- **诚实边界**：本项是**源码级**结论 + 守卫型单测，**不是**真机界面证据；结论是「不存在需要随 N 变化的分页行为」，**不是**「界面在任何场景都表现正确」。

### 8.5 D5 门禁与交付

- Rust 全量门禁：`cargo test --lib` = `1774 passed / 0 failed / 4 ignored`（日志 `.superpowers/sdd/b76/b76-lib-test.log`）。
- 前端门禁：`npm run check` = `344 files / 3701 tests / exit 0`（日志 `.superpowers/sdd/b76/b76-npm-check.log`）。
- 交付包：NSIS `46167998` B / sha256 `92dc19f1a14c77c320469ba37c3359ab182f40c315449f5b9184b60f6b4e4408`；主程序 `86246912` B / sha256 `f59b3405ccab7fea5aaad1748c53fb94e698cd4fa74a83ee3302761e4a4486de`；本地包 `release/local-builds/Alpha File Manager_3.24.2_x64-setup.build-20261128-b76.exe` 已登记进 `release/LOCAL-BUILDS.txt`。
- **未做**：不升版号（仍 3.24.2）、不 git commit / push / tag、不对外发布、`docs/relay.json` 仍 `status=blocked`（本批未起链未改它）、`release/` 顶层官方 3.24.2 包逐字节未动。
- **未做**：真机 UI 验收（D1/D2/D3/D4 的结论都不依赖真机界面证据）；release 启动仍走全量重扫（`blocker=WatcherNotReady`）的老问题未处理。

### 8.6 本轮工具坑（可复用）

- **cargo 不在非交互 shell 的 PATH 里**：本机 cargo 在 `C:\Users\Duanyi\.rustup\toolchains\1.90.0-x86_64-pc-windows-msvc\bin`，且 **MSVC 链接必须先调 `vcvars64.bat`** ⇒ 门禁一律走 `.cmd`（`b76-lib-test.cmd` / `b76-cleanup-test.cmd` / `b76-w20-stress.cmd` / `b76-build-release.cmd`，纯 ASCII + CRLF，行尾自检通过），`cargo test` 一律带 `--manifest-path <绝对路径>`。
- **后台 bash 任务同样不加载用户 profile** ⇒ `cargo` 报「术语不被识别」；补 `$env:PATH` 也无效时改走 `.cmd`。
- **`grep` / `glob` 工具跳过点目录** ⇒ `.superpowers/**` 下的文件一律搜不到；盘点该目录必须用 bash `Get-ChildItem -Force -Recurse`。
- **bash 安全策略拒绝「切目录 + 写文件」组合**（老坑，仍有效）⇒ 脚本里不要 `Set-Location` 之后再写相对路径文件；一律用绝对路径。
- **`.cmd` 必须是 CRLF**（LF 会让 cmd.exe 丢掉末行），且纯 ASCII；写 `.cmd` 用 `[System.IO.File]::WriteAllText` + 显式 `"`r`n"` 拼接 + 写完立刻自检 CRLF/LF_ONLY/NON_ASCII。
- **`.cmd` 运行期间不要编辑它**；后台构建**不许挂 stdout 管道**，重定向要写在 `.cmd` 内部。
- **tantivy 0.26 的 writer 内存 arena 下限是 15,000,000 字节/线程**，低于它直接 `InvalidArgument` 报错（不是静默降级）；压测档的预算不能随便调到几 MB。
- **「压测没复现」只能写成负结论**：不能反推 W-20 不存在（批次 73 那一次真机失败仍属未解释事件）。
