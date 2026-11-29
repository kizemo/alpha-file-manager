# 批次 81 · W-20 取证链鉴别力证明 + 候选④静态排除 + depth 观测收口

- 日期：2026-11-28
- 分支状态：未升版号（仍 3.24.2）、未 commit / push / tag、未对外发布、`docs/relay.json` 仍 `status=blocked`
- 唯一代码改动：`src-tauri/src/global_search/index.rs` 的 `#[cfg(test)] mod tests` 内新增 1 条 `#[test]`（零生产行为变化、零界面变化）
- 对应 handoff：**§五十八**；open-items：批次 81 行

## 1. 本批要回答的三个问题（来自 §五十七 第 12 节）

1. **W-20 取证链「失败路径」端到端可证吗？** —— 即：全量扫描真失败时，`staged index failure detail:` 到底会不会落进日志。
2. **候选④** —— `cleanup_orphan_index_dirs` 会不会把正在飞的 staging 目录当孤儿删掉。
3. **顺手项** —— 同一棵树两轮扫描 `depth` 报 9 → 16，是扫描逻辑异常还是别的。

## 2. 问题 1 的拆解：这一步到底缺什么

批次 79/80 的既有事实（盘上）：

- 取证行只在失败路径写：`scan.rs:1613-1617` 的 `staged_index_failure_detail` → `log::error!("[global-search] staged index failure detail: {detail}")`；生产路径 `scan.rs:1321` 的 `validate_staged_index(...)?` 失败时经 `scan.rs:1304-1413` 的闭包把 Err 交给它，**无条件**取证。
- 批次 80 真机三档两轮全部 `mode=Full outcome=Completed` ⇒ 成功路径不写取证行是**必然**，`NO CAPTURE` 不能记阴性。

但还有一个更基础的问题当时没人证明过：**取证串本身有没有鉴别力**。批次 79 的 2 条单测（`scan.rs:2123` / `scan.rs:2170`）喂的都是**手造假现场**（手工 `create_dir_all` + 手写 `0.fieldnorm` + 手工 `remove_dir_all`），它们证明的是「格式化函数会拼串」，**没有**证明「真实索引坏掉时，取证串真的点名坏在哪」。

⇒ 本批先补这一块，因为它是**离线、确定性、可反复跑**的，不需要真机。

## 3. 本批改动（唯一一处）

`src-tauri/src/global_search/index.rs` 的 `mod tests`，紧随 `validate_staged_index_rejects_doc_count_mismatch`（index.rs:922-930）之后新增：

```
validate_staged_index_reports_deleted_component_with_managed_discriminator
```

做法（走真实失败类，不拼假串）：

1. 用既有测试助手 `write_single_doc(&staged_path, "/indexed")` 造一份**真实 commit 成功**的 tantivy staging 索引（1 篇文档）；
2. 扫目录，把**全部段组件**（后缀 `.term` / `.idx` / `.pos` / `.store` / `.fast` / `.fieldnorm`）物理删除，只留 `meta.json` 与 `.managed.json` —— 目录健在、段已不可读，等价于「commit 成功之后组件被删」；
3. 调 `validate_staged_index(&staged_path, 1)`，它必然在 `IndexReader` 构建处失败，从而走 `index.rs:814` 的 `map_err(|error| describe_staged_index_failure(index_path, ...))` —— 这是**唯一的取证入口**。

断言（缺一不可）：

| # | 断言 | 防的是什么 |
|---|---|---|
| 1 | 返回 Err，且含 `segment_files=` / `staging_files=` / `managed.json=` | 防「格式函数没被真实失败触发」 |
| 2 | 不含 `staging_dir_vanished` | 防把「目录还在」误报成目录级删除 |
| 3 | 每个被删组件名**仍在 `managed.json=` 摘录里** | 证明 `managed.json` 登记过（曾打算创建） |
| 4 | 同一名字**不在 `staging_files=[...]` 清单里** | 证明盘上确实已消失 |

断言 3 + 4 合起来就是 `index.rs:690-700` 文档写下的判别器：**「`managed.json` 登记了、但 `staging_files` 里查无此文件 ⇒ 文件曾被创建、事后被删；两处都没有 ⇒ 从未创建（写本身失败）」**。本批第一次用真实坏索引把这条判别器锁进门禁。

## 4. 实测结果（盘上回读）

编译/运行方式（本会话实际用的命令）：

```powershell
$env:PATH = 'C:\Users\Duanyi\.rustup\toolchains\1.90.0-x86_64-pc-windows-msvc\bin;' + $env:PATH
cd src-tauri
cargo test --lib validate_staged_index_reports_deleted_component -- --nocapture
cargo test --lib
```

- 定向运行：`running 1 test` / `test global_search::index::tests::validate_staged_index_reports_deleted_component_with_managed_discriminator ... ok` / `test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 1784 filtered out; finished in 0.12s`（编译 `Finished test profile ... in 2m 57s`）⇒ 总数 1785。
- 全量门禁：`test result: ok. 1780 passed; 0 failed; 5 ignored; 0 measured; 0 filtered out; finished in 19.97s`
- 与批次 80 基线对账：基线 `1779 passed; 0 failed; 5 ignored` ⇒ **+1，恰为本批新增用例，无既有用例丢失**。

**结论（本批已坐实）**：W-20 的真实失败类会让 `validate_staged_index` 进入唯一取证入口，并产出**能区分「创建后被删」与「从未创建」**的现场串 ⇒ 取证串有鉴别力，不再是「只会拼固定字段」。

## 5. 诚实边界：本批证明了什么、没证明什么

- **证明了**：错误串层面的取证内容有鉴别力（真实坏索引触发）。
- **没证明**：真机**日志文件**里真的出现过 `staged index failure detail:`。这一段目前是「代码路径可推」：`scan.rs:1304-1413` 的 `?` 会把该 Err 交给 `staged_index_failure_detail`，而它是无条件 `log::error!`。
- **推理链的剩余风险**：`scan.rs:1304-1316` 的 `writer.commit()` / `wait_merging_threads()` 失败走的是 `.map_err(|error| error.to_string())?`，**不**经 `describe_staged_index_failure`；也就是说「commit 阶段失败」与「commit 成功但段不可读」是两条不同的现场，只有后者会带 `segment_files=` 清单。下一批的真机判据必须把这两类分开算。
- 本测试删的是**全部**段组件（比真机观察到的「单个 `.fieldnorm` 被删」更强）。单删 `.fieldnorm` 是否必然让 reader 构建失败，取决于 fieldnorm 读取器是否急切加载，本批未验证 —— 不写进判据。

## 6. 问题 2：候选④ 静态排除（不新增代码）

问题：`cleanup_orphan_index_dirs` 会不会误删**正在飞**的 staging 目录。

论据（盘上回读）：

1. **唯一调用点**：`scan.rs:187`，在 `global_search_init` 内，即扫描**开始之前**；扫描期间不再调用。
2. **删除条件四重收紧**（`index.rs:218-249` + `is_orphan_sidecar_dir` `index.rs:262-287`）：
   - pid 与本进程相同 ⇒ 保留；
   - 时间戳在未来 ⇒ 保留；
   - 时间戳读不到 ⇒ 保留；
   - 年龄 < `ORPHAN_SIDECAR_MAX_AGE`（`index.rs:210`，6 小时）⇒ 保留。
3. ⇒ **同一实例、同一次扫描内，结构性不可能**删到自己的 staging（pid 相同 + 年龄远小于 6h，两个守卫各自独立就够）。

残余风险（登记、不修）：

- ① **另一进程**留下的 staging 且年龄 ≥ 6h ⇒ 会被本进程清掉；但那份目录不属于任何在飞扫描（在飞扫描的 pid 是活着的另一个进程，pid 守卫会保住它）。
- ② **pid 复用 + 该目录 ≥ 6h**：需要「旧进程已死、新进程恰好复用同一 pid、且目录已躺了 6 小时以上」三件事同时成立。
- 两者都需要「跨进程 / 跨 6 小时」前提，与本批 W-20 的真机现场（单实例、两轮、每轮 ≤ 数分钟、`elapsed=252~29,078 ms`）不符。

**结论**：候选④ 排除。既有 3 条单测（`index.rs:1130` / `1150` / `1175`）继续守门，无需新增。

## 7. 问题 3：`depth 9 → 16` 收口

- **字段语义**：`scan root timings: ... depth={}`（`scan.rs:927-932`）里的 `depth` 实参是 `scan_depth`（`scan.rs:932`），而 `scan_depth` 同时就是 `WalkDir::max_depth(scan_depth.max(1))` 的**配置上限**（`scan.rs:375` / `876`；另一处 `scan.rs:1529` 用 `scan_depth`）。它打印的是**配置值 / 上限**，不是实测树深 ⇒ 同一棵树不会因树深变化而 9→16。
- **两个值的来源（盘上回读）**：
  - 9 = 前端默认值 `DEFAULT_SCAN_DEPTH = 9`（`src/stores/schemas/user-settings.ts:32`；另有 `LEGACY_DEFAULT_SCAN_DEPTH = 7` 在 :33），Startup 轮读到的就是它；
  - 16 = CDP 探针**硬编码** `scan_depth: 16`（`.superpowers/sdd/b73/b73-probe.mjs:654`），Manual 轮由探针发起。
- **结论**：9→16 是「两轮由不同调用方给了不同设置值」，不是扫描逻辑差异，也不是树深变化。不扫、不改扫描逻辑；已在台账订正表述，观测项关闭。

## 8. 本批没做的（批次 82 的输入）

1. **真机诱导失败一轮**：需新建 `.superpowers/sdd/b81/` 装置，复用 b73/b75 的隔离实例 + `SFM_E2E_SCAN_ROOTS` + 探针，在 Manual 全量扫描进行中对 `.index.staging.*` 注入真实故障：
   - 首选 `icacls <staging> /deny "<user>:(OI)(CI)(W)"`，让 `writer.commit()` 写段失败；
   - 备选：删除 staging 目录触发 `staging_dir_vanished`（Windows 句柄共享可能拒绝删除，需如实记录失败）；
   - 断言：app 日志出现 `staged index failure detail:` + `status.json` 的 `last_scan_outcome=failed`。
   - 代价：必须先重建 debug 二进制（`src-tauri` 改动后），一次重建 ~3 分钟起。
2. **成功路径生命周期标记**：在 staging 创建 / commit 后（文件数 + 字节）/ validate / activate 四处补 info 级行，让成功扫描也留可追溯证据，避免以后再把「0 命中」误当仪器失灵。与第 1 项**同批落地**可省一次重建。
3. **判据升级**：把「日志出现取证行」+「`managed.json` 登记但盘上缺失」组合成真机判据，直接对应本批单测锁住的判别器。

## 9. 为什么本批不打包 exe

唯一改动在 `#[cfg(test)]` 模块内，生产二进制与界面**逐字节不受影响** ⇒ 没有真机验收对象，打包只会得到一份与批次 80 相同的 exe。家规要求不打包时在台账写清理由，此节即为理由。

## 10. 家规核对

- 版本号仍 3.24.2；未 commit / push / tag；未对外发布；`docs/relay.json` 未改（仍 `status=blocked`）；`release/` 顶层官方 3.24.2 资产逐字节未动。
- 台账（handoff / open-items）本身是 LF 行尾（实测 `CRLF=0`），本批追加沿用 LF。