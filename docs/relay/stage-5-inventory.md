# 批次 88（上游 #649 + 批次 82 状态覆盖修复）阶段结论文档

- 阶段：stage 5（接力链 relay-05of09）
- 会话：`mvs_4dd83acbc5a54e59b8a97cee7aa7ea2c`
- 证据目录：`.superpowers/sdd/b88/`
- 真源计划：`docs/plan-2026-11-28-batch83-upstream-inventory.md` §3.5
- 批次 82 根因：`docs/handoff-2026-11-22-batch38-onedrive-readonly.md` §五十九（第 10 节第 2 条）

---

## 1. 背景与目标

本阶段做两件互不冲突的事，共享同一个设计想法：**一次「放弃」或「失败」必须留下可观测的状态，而不是被下一轮无脑覆盖。**

### 1.1 缺陷 A：上游 #649 —— 大目录快速扫描放弃后仍每次刷新都重扫

AFM 的目录大小扫描有「快速扫描」（带超时，默认 500ms）与「完整扫描」两种模式。一个太大的目录，快速扫描必然返回 `Partial` / `Timeout` / `Error`；但下一轮刷新时它又被当成「还没算过」重新发起一次完整遍历 —— 后端每次都要重走一遍目录树，结果几乎总是同样的超时。这是一条纯粹浪费的循环。

上游 #649（commit `fd9dc0a6fc30bcc4ded010b1815818c4439466b4`，标题 *Fix: stop re-scanning large folders on every directory refresh*）的修法是：记住「哪些路径的快速扫描已经放弃过」，后续快速扫描直接跳过；路径重新进入视野、或用户显式要求完整大小时，再清掉这个标记重算。

### 1.2 缺陷 B：批次 82 —— 扫描失败现场被下一轮覆盖

AFM 的全局搜索扫描每轮结束都会把 `GlobalSearchStatus` 整份写回 `status.json`。其中 `last_scan_outcome` / `last_scan_error` 描述的是**最近一轮**；于是「上一轮扫描失败了」这件事在下一轮开始后立刻不可观测 —— 失败证据被整体顶掉。批次 82 的交接文档把这记成缺陷（§五十九 第 10 节第 2 条）。

本阶段的设计方向（来自计划 §3.5）：**写前校验、原子写入、保留上一轮失败证据而不是覆盖它。**

---

## 2. 上游取证

| 项 | 值 |
| --- | --- |
| 上游 commit | `fd9dc0a6fc30bcc4ded010b1815818c4439466b4` |
| 标题 | Fix: stop re-scanning large folders on every directory refresh (#649) |
| 改动 | `src/stores/runtime/dir-sizes.ts`（+24 / -2）、新增 `src/stores/runtime/__tests__/dir-sizes.test.ts`（42 行） |
| 合计 | 2 files changed, 64 insertions(+), 2 deletions(-) |
| 原始 diff | `.superpowers/sdd/b88/upstream-649.diff` |
| 原始 stat | `.superpowers/sdd/b88/upstream-649-stat.txt` |

上游的具体做法（逐条对照 diff）：

1. 新增常量 `QUICK_SCAN_GAVE_UP_STATUSES = new Set(['Partial', 'Timeout', 'Error'])`。
2. 新增模块级 `quickScanGaveUpPaths` 集合。
3. 批量请求过滤条件加一条 `const quickScanGaveUp = isQuickScan && quickScanGaveUpPaths.has(path)`，命中就不发请求。
4. 快速扫描返回 `Partial` / `Timeout` / `Error` 时把路径记进放弃集合。
5. 清除点：`setSize` 成功时、显式 `requestSize` 时、`invalidate` / `invalidateAll` / `clearLocalCache`、以及目录「重新进入视野」时（`added` 列表）。
6. `remapPath` 时重映射放弃集合（路径改名后标记不能对不上）。
7. 顺带把重试语义收窄：`shouldRetry` 从 `Cancelled || Partial` 改成只 `Cancelled`。

上游没有动的部分：上游靠 `createDirectorySizeWatch` 的 `sync()` 增量维护「当前在显示哪些路径」，`added` 就是「重新进入视野」的路径。**AFM 没有这套 watch 架构**（无 `createDirectorySizeWatch` / `directoryPins` / `batchRequestIds` / `explicitPaths` / `DIR_SIZE_RESULT_EVENT`），所以上游的「视野」概念在 AFM 里必须另找载体 —— 见 §3.2。

---

## 3. AFM 现状审计（改动前）

### 3.1 前端

- `src/stores/runtime/dir-sizes.ts` **已有** `timeoutMs` / `Partial` / `Timeout` / `useCache` / `invalidate_dir_size_cache` / `clear_dir_size_cache` / `invalidateAll` / `clearLocalCache`。
- **缺** `quickScanGaveUpPaths` 集合与 `QUICK_SCAN_GAVE_UP_STATUSES`（计划 §3.5 判定为 code 0% 的原因）。
- `src/stores/runtime/__tests__/dir-sizes.test.ts` **不存在**（上游新增文件）。
- 既有语义缺陷：`timeoutMs` 用 `??` 取默认值，**显式传 `null`（完整扫描）会被吞成 500ms（快速扫描）**。当前没有调用方传 `null`，改动安全，但顺手修正。
- 调用方只有两处：`src/modules/navigator/components/file-browser/composables/use-file-browser-navigation.ts`（两处 `requestSizesBatch(dirPaths)`）与 `src/modules/dashboard/composables/use-dashboard-item-sizes.ts`（一处 `requestSizesBatch(limitedFolderPaths)`）。

### 3.2 Rust

- `src-tauri/src/global_search/scan.rs`：`finalize_scan_state` 每轮把 `state.status` 整份 `write_meta` 落盘，`last_scan_outcome` 被下一轮覆盖；失败现场没有任何独立字段。
- `src-tauri/src/global_search/index.rs`：`write_meta` 的旧实现有一条**非原子降级路径** —— `fs::rename` 失败时先 `fs::remove_file(旧文件)` 再 rename。两次调用之间有一个「旧文件已删、新文件还没就位」的窗口，此时状态文件对读方**不存在**。
- `scan.rs` 里两处 `let _ = write_meta(...)` **静默吞掉写盘失败**，日志里什么都不留。
- 上游 #660（设置/工作区损坏恢复）**不能照搬**：AFM 通过 `tauri-plugin-store` 的 `LazyStore` 持久化，不是上游那套机制。计划 §3.5 明确写了这一点。

---

## 4. 实际改动

### 4.1 写集（9 个产品文件，写集审计 `VIOLATION_COUNT 0`）

| 文件 | 状态 | sha256（前 16 位） | 字节 |
| --- | --- | --- | --- |
| `src/stores/runtime/dir-sizes.ts` | 修改 | `7F11BBD0CB8E39EF` | 23518 |
| `src/stores/runtime/global-search.ts` | 修改 | `422B472FEC08FA64` | 26129 |
| `src/stores/runtime/__tests__/dir-sizes.test.ts` | **新增** | `8DF42044F57C7F86` | 6482 |
| `src/modules/dashboard/composables/use-dashboard-item-sizes.ts` | 修改 | `6D617045B1CAB19E` | 3337 |
| `src/modules/navigator/components/file-browser/composables/use-file-browser-navigation.ts` | 修改 | `7C64BAA211916FD4` | 47236 |
| `src-tauri/src/global_search/types.rs` | 修改 | `4F9C1672A468B9E2` | 6114 |
| `src-tauri/src/global_search/index.rs` | 修改 | `A5827222DFA956FE` | 81000 |
| `src-tauri/src/global_search/scan.rs` | 修改 | `D36BB636119C38D9` | 95721 |
| `src-tauri/src/global_search/state.rs` | 修改 | `AFBE18E5C8C34753` | 7823 |

写集审计脚本：`.superpowers/sdd/b88/write-set-audit.mjs`；输出：`.superpowers/sdd/b88/write-set-audit.log`。
审计口径：9 个声明文件全部命中预期标记；阶段前后 `git status --porcelain -uall` 对比里，状态发生变化的产品路径**全部落在声明写集内**；`docs/relay/` 未被 git 跟踪，按家规不计入产品写集。

### 4.2 前端落点

**`src/stores/runtime/dir-sizes.ts`**

- 新增常量 `QUICK_SCAN_GAVE_UP_STATUSES: ReadonlySet<DirSizeResult['status']> = new Set(['Partial', 'Timeout', 'Error'])`。
- store 内新增两个模块级分桶容器：
  - `quickScanGaveUpPaths: Map<string, Set<string>>` —— 按**视野**记住哪些路径的快速扫描已放弃；
  - `quickScanVisiblePaths: Map<string, Set<string>>` —— 每个视野当前在显示哪些路径，用来判断「重新进入视野」。
- 新增三个内部函数：`getGaveUpPaths(viewKey)`、`clearGaveUpMarks(path)`（清**所有**视野）、`recordQuickScanOutcome(path, result, isQuickScan, viewKey?)`。
- `requestSizesBatch` 新增可选 `viewKey`（默认 `'default'`）；过滤条件加入 `isQuickScan && gaveUpPaths.has(path)` ⇒ 放弃过的路径本轮不再发起 invoke。
- **视野进出检测**：把本次请求的路径集与上一轮视野集比对，`reenteredPaths`（本轮出现、上一轮没有）清掉放弃标记 ⇒ 「离开视野再回来 = 重新进入，允许再算一次」。
- `timeoutMs` 语义修正：`options?.timeoutMs === undefined ? 500 : options.timeoutMs`，**显式 `null` 才表示完整扫描**。
- 完整扫描（`timeoutMs === null`）不进入放弃集合，并清掉该路径的标记。
- 逃生口：`requestSize`（强制重算）与 `requestSizeFull`（属性面板「获取大小」）都会清标记 —— 用户显式要求 ⇒ 永远真算。
- `remapPath` 同时重映射放弃集合与视野集合；`invalidate` / `invalidateAll` / `clearLocalCache` 清标记。

**接线（两处调用方）**

- 文件浏览器：`requestSizesBatch(dirPaths, { viewKey: 'file-browser' })`（导航与刷新各一处）。
- 仪表盘：`requestSizesBatch(limitedFolderPaths, { viewKey: 'dashboard' })`。

**`src/stores/runtime/global-search.ts`**

新增前端镜像字段 `lastFailedScan`（类型 `GlobalSearchScanFailure`），`updateStatusFromResponse` 里从后端回填。**成功轮不主动清零** —— 与 Rust 侧语义一致：失败现场要保留到下一轮失败为止。

### 4.3 Rust 落点

**`types.rs`**

- 新增 `pub struct GlobalSearchScanFailure { error, started_time, finished_time, duration_ms, mode, reason }`（`Serialize` / `Deserialize` / `PartialEq`）。
- `GlobalSearchStatus` 新增 `#[serde(default)] pub last_failed_scan: Option<GlobalSearchScanFailure>`。`#[serde(default)]` 保证旧 `status.json` 读得回来。

**`index.rs`（写盘路径改成真原子）**

- 新增 `validate_meta_for_write`：`schema_version` 必须等于 `SCHEMA_VERSION`，且序列化结果**必须能自己读回来**（解析不回去就是坏文件，写进去只会把旧的好文件顶掉）。
- 新增 `replace_file_atomically`：只走 `fs::rename`（Windows 上 `MoveFileEx(REPLACE_EXISTING)` 本身就是原子的：成功则整份就位，失败则旧文件原封不动），有限重试 `META_RENAME_MAX_ATTEMPTS = 5` 次、每次间隔 `META_RENAME_RETRY_DELAY = 50ms`；重试耗尽后**保留旧文件**并清掉 tmp。
- `write_meta` 重写为「写前校验 → 写 tmp → 原子替换」，**删掉了**旧的「rename 失败 ⇒ `remove_file(旧)` ⇒ 再 rename」非原子降级路径。

**`scan.rs`（失败现场留存）**

- `finalize_scan_state`：`scan_outcome == Failed` 时写入 `state.status.last_failed_scan`（错误文本、起止时间、耗时、模式、原因）；`Completed` / `Canceled` **保留**上一次失败现场 —— 两个字段语义不同（一个是「上一轮结果」，一个是「最近一次失败」），不能混。
- `meta_from_status` 把 `last_failed_scan` 带进落盘内容。
- 两处 `let _ = write_meta(...)` 改成 `log::warn!` 记错，不再静默吞掉。

**`state.rs`**：默认 `GlobalSearchStatus` 补 `last_failed_scan: None`。

### 4.4 新增用例

**`src/stores/runtime/__tests__/dir-sizes.test.ts`**（8 条，用 `vi.hoisted` + mock `@tauri-apps/api/core` 与 `status-center`）：

1. 放弃之后，同一视野内再次刷新不再发起扫描
2. 路径重新进入视野后允许再算一次
3. 显式完整扫描照算
4. 不同视野互不干扰
5. invalidate 之后允许重新算
6. 强制重算是逃生口
7. Complete 正常进缓存
8. Complete 之后二次刷新不发起 invoke

**`src-tauri/src/global_search/scan.rs`**（3 条）：

1. `a_failed_scan_keeps_its_evidence_after_the_next_successful_scan` —— 失败轮有现场且落盘；**下一轮成功后现场仍在**，而 `last_scan_outcome` 变成 Completed。
2. `write_meta_refuses_an_invalid_meta_and_keeps_the_previous_file_intact` —— 非法 schema 被拒，且旧文件逐字节不变。
3. `write_meta_replaces_the_status_file_and_leaves_no_temporary_behind` —— 反复替换后内容完整、无 tmp 残留。

---

## 5. 验收证据

### 5.1 门禁表（全部读自盘上日志）

| 装置 | 结果 | 证据 |
| --- | --- | --- |
| `npm run ts` | exit 0 | `ts.log` |
| ESLint（Node API，5 个前端触碰文件） | 0 error / 0 warning | `eslint-changed.log` |
| `npm run test:unit:run`（全量，JSON reporter） | 355 files / 3858 tests / 0 failed (3858 passed) | `vitest-full4.json`、`vitest-full4.log` |
| `cargo test --lib`（1.90.0-x86_64-pc-windows-msvc，`src-tauri` 内） | 1812 passed / 0 failed / 5 ignored / 0 filtered out | `cargo-test.log` |
| 写集审计 | `VIOLATION_COUNT 0` | `write-set-audit.log` |

### 5.2 鉴别力实验（4 轮突变，每轮都指名道姓打红一条测试）

装置：`.superpowers/sdd/b88/mutate.mjs`（`apply` 打突变并打印前后 sha256；`restore` 从备份恢复、校验 sha256 一致、刷新 mtime 防止 cargo 复用旧产物）。

| 轮次 | 落点 | 预期红的那一条 | 实测 |
| --- | --- | --- | --- |
| M1 | `dir-sizes.ts` 去掉「放弃过的路径不再重扫」过滤 | 放弃之后，同一视野内再次刷新不再发起扫描 | 全量 355 文件，**恰好 1 条**变红（invoke 期望 1 次实得 2 次），其余 3851 条全绿 |
| M2 | `dir-sizes.ts` 去掉「重新进入视野 ⇒ 清放弃标记」 | 路径重新进入视野后允许再算一次 | 全量 355 文件，**恰好 1 条**变红（invoke 期望 3 次实得 2 次），其余 3856 条全绿 |
| M3 | `scan.rs` 让成功轮清掉失败现场 | `a_failed_scan_keeps_its_evidence_after_the_next_successful_scan` | 目标测试红且断言信息正确（`left: None` / `right: Some("staged index validation failed")`）；另有 6 条报 `PoisonError` |
| M4 | `index.rs` 去掉写盘前的 schema 校验 | `write_meta_refuses_an_invalid_meta_and_keeps_the_previous_file_intact` | 目标测试单跑红（0 passed / 1 failed / 1816 filtered out）；全量跑时测试进程异常退出 |

**M3 / M4 的「多红」已查清并被证明是连锁，不是独立缺陷**：Rust 的扫描测试共用一把测试锁，目标测试 panic 时把锁**毒化**（poison），其后抢同一把锁的测试全部以 `PoisonError` 炸掉。证据是「排除目标测试再跑一遍」：

- M3：`cargo test --lib -- --skip a_failed_scan_keeps_its_evidence_after_the_next_successful_scan` ⇒ **1811 passed / 0 failed / 1 filtered out**（日志 `cargo-m3-skip.log`）。
- M4：`cargo test --lib -- --skip write_meta_refuses_an_invalid_meta_and_keeps_the_previous_file_intact` ⇒ **1811 passed / 0 failed / 1 filtered out**（日志 `cargo-m4-skip.log`）。

也就是说：**每轮突变的真实伤亡都只有那一具名测试**。

**恢复逐字节一致**（`restore` 每次都打印 sha256 对比，全部 `match=true`）：

- M1：`7F11BBD0CB8E39EF5D90E96021D62334F0F9F704831D2E85842A64028D137E47`
- M2：同上
- M3：`D36BB636119C38D9B9BD67ED2C444136C930507598D4AC0FB1D65DCD28ABC3EA`
- M4：`A5827222DFA956FEB688C5F867CD92AD3AF4D2E45E8AE6A098190F5DDA17E919`

恢复后重跑写集审计，9 个文件的 sha256 与突变前快照**逐字节相同**（§4.1 表格即最终值）。

### 5.3 与上游的偏差（都是有意为之）

1. **不逐字移植上游**。AFM 没有上游的 watch 架构，「视野」这个概念必须自己找载体。本阶段用「按 viewKey 分桶的放弃集合 + 视野进出检测」复刻上游语义。
2. **viewKey 的语义是「界面表面」而不是目录路径**。文件浏览器统一用 `'file-browser'`（导航与刷新都传当前目录的路径集合，切目录即视野切换，离开再回来 = 重新进入），仪表盘用 `'dashboard'`。放弃集合按 viewKey 分桶 ⇒ 仪表盘不会替文件浏览器放弃路径，反之亦然。
3. **上游的 `shouldRetry` 收窄没有跟**。上游把 `Cancelled || Partial` 改成只 `Cancelled`，这是上游 watch 架构下的配套调整；AFM 没有那套重试模型，照抄会改变既有行为，本阶段不动。
4. **上游的 `setSize` 里清标记没有照抄**。AFM 的 `setSize` 也会被**完整扫描**结果调用，若在 `setSize` 里清标记，会把「显式完整扫描」与「快速扫描恰好成功」两种语义混在一起。本阶段改成在 `recordQuickScanOutcome` 里按「是否快速扫描 + 状态是否属于放弃集」判定。
5. **Rust 半边不用上游 #660**（如 §3.2 所述），自建「写前校验 + 原子替换 + 失败证据独立字段」三件套。

### 5.4 偏离与未做（如实记录）

1. **本阶段没有派 worker 子会话**。stage 5 的 acceptance 明文写着「Do not dispatch worker sub-sessions unless the runtime reports quota headroom」，而运行时 `usage_get` 的返回里没有任何 limit / remaining / quota 字段，无法证明有额度余量 ⇒ 按条款不派 worker，改由控制器在本会话内实现并**自己跑完全部门禁**（没有采信任何 worker 报告）。这是对「控制器不直接改产品代码」通则的明文覆盖。
2. **没有做真机（packaged exe）验收**。本阶段改的两处行为都在自动化可判定的层面：目录大小的「放弃后不再重扫」是 store 层的请求过滤（前端单测用 mock invoke 判定调用次数），全局搜索状态写盘是 Rust 侧的文件写入（用 `tempfile::tempdir()` 真目录真文件判定）。两处都不是「只有截图能确认」的界面缺陷，也没碰安装器 / 打包脚本 ⇒ 按家规的判定条件，本阶段不构成必须打包的情形。
3. **没有新增界面提示**。失败现场现在可以从 `status.json` 和前端 store 读到，但**没有**新增 toast / 状态栏展示 —— 界面呈现不在本阶段 acceptance 内，留在后续批次。这也是「可观测」与「已呈现」的区别，本文档不混为一谈。

### 5.5 一处环境级 flake（如实记录，不计为回归）

第一次全量 `npm run test:unit:run`（默认 reporter）与 cargo 编译并发时出现 2 次 `[vitest-pool]: Worker forks emitted error` / `Worker exited unexpectedly`，计数为 353 文件 / 3843 用例。随后**独占**重跑（JSON reporter）得到 355 文件 / 3857 用例、**0 失败、0 个文件未通过**。结论：那是 worker fork 的 IPC 通道抖动，不是断言失败，也不是本阶段引入的回归 —— 同期代码字节完全相同（见 §4.1 的 sha256）。

与上一环基线对账：stage 4 记的是 354 文件 / 3848 用例，本阶段是 355 文件 / 3857 用例，差 **+1 文件 / +9 用例**：新增的 `dir-sizes.test.ts` 贡献 +1 文件 / +8 用例；另外 +1 用例来自 `src/utils/__tests__/readme-markdown-table.test.ts` —— 它按 `docs/` 下的**每个 markdown 文件**动态生成一条用例，而 stage 4 的基线是在 `docs/relay/stage-4-inventory.md` 落盘**之前**量的。

---

## 6. 已验证 / 推断 / 未验证

### 6.1 已验证（有盘上证据）

- 目录大小：快速扫描放弃后，同一视野内**不再发起**扫描；路径重新进入视野后**允许**再算一次；显式完整扫描与强制重算照算；不同视野互不干扰；`invalidate` / `invalidateAll` / `clearLocalCache` 后可重算；路径改名后标记跟着重映射。
- 全局搜索：失败扫描的现场落盘且**下一轮成功后仍在**；写盘前校验会拒绝非法 schema 且**旧文件逐字节不变**；写盘不留 tmp 残留。
- 写盘路径不再有「先删旧文件再 rename」的非原子窗口：替换失败时旧文件原封不动。
- 门禁：`npm run ts` exit 0；ESLint 5 个触碰文件 0 error 0 warning；全量 vitest 355 files / 3858 tests / 0 failed；`cargo test --lib` 1812 passed / 0 failed / 5 ignored；写集审计 `VIOLATION_COUNT 0`。
- 4 轮突变全部「好样本绿、坏样本红、恢复后逐字节一致」。

### 6.2 推断（逻辑成立，但没有直接观测）

- 「不同视野互不干扰」在真实 UI 上的实际收益（仪表盘与文件浏览器同时打开时少发起多少 invoke）没有实测 —— 只在 store 层验证了集合互不串。
- `replace_file_atomically` 的重试窗口（5 次 × 50ms ≈ 250ms）足以覆盖大部分「文件被杀毒软件短暂占用」场景 —— 没有在真实占用场景下测过。
- 失败现场现在能从 `status.json` 读到 ⇒ 将来做界面提示时不用再改 Rust 侧 —— 属于对接口形状的推断。

### 6.3 未验证 / 诚实边界

- **未做真机界面验收**（见 §5.4 第 2 条）。打包产物在本阶段没有重新生成，`release/` 下仍是 stage 4 的包。
- **没有验证「后端真的更快了」**。本阶段消掉的是**重复发起**的扫描请求；单次扫描本身的耗时没变（后端快速扫描逻辑未动）。
- **未验证旧的 `status.json` 兼容读取在真实用户数据上的表现** —— 只在 Rust 用例里用临时目录构造了旧格式文件。
- **未提交、未推送、未升版号**。工作树里仍有批次 74-82 的遗留改动，git 写操作是人工检查点，本阶段一律没做。

---

## 7. 本轮踩坑（留给下一环）

1. **`.cmd` 里 `echo [x] exit code: %ERRORLEVEL%>> file` 的 `0>>` 陷阱**：cmd 会把 `0>>` 解析成「重定向句柄 0（stdin）」，于是标记文本根本没进日志，exit code 也丢了。必须写成 `%ERRORLEVEL% >> file`（`>>` 前留空格）。本轮据此重写了 `cargo-mut.cmd`。
2. **cmd 的 `%ERRORLEVEL%` 在同一行里会被提前展开**：`cmd /c "node x.mjs > log 2>&1 & echo EXIT=%ERRORLEVEL% >> log"` 报的是 `cmd` 自己的错误码，不是 node 的。跨进程取退出码必须写进 `.cmd` 里分两步 `set "RC=%ERRORLEVEL%"` 再 `echo`。
3. **Rust 测试锁中毒的连锁会让「打红一条」看起来像「打红七条」**：目标测试 panic 时把共享 `Mutex` 毒化，后续抢锁的测试全部 `PoisonError`。判定「突变只打红一条」的正确姿势是**再跑一遍 `-- --skip <目标测试>`**，看其余是否全绿。
4. **cargo test 的测试进程可能「异常退出」而不是给出汇总**：目标测试 panic 后连锁崩溃时，日志里只有 `test exited abnormally`，没有 `test result:` 行，也没有任何 panic 文本。判定要靠「排除目标后重跑」。
5. **PowerShell 读正在被写的日志会报「文件被另一进程占用」**：`Get-Content` / `ReadAllText` 都会失败。要用 `File.Open(..., FileShare::ReadWrite)` 才能读到进行中的日志。
6. **vitest 的 worker fork 会偶发 `ERR_IPC_CHANNEL_CLOSED`**：同一份代码两次全量跑，一次 355/3857 全绿、一次掉一个文件。**「0 命中 / 少几个文件」不等于回归**，必须独占重跑并用 JSON reporter 逐文件核对。
7. **`npm run test:unit:run` 的用例数是动态的**：`readme-markdown-table.test.ts` 按 `docs/` 下每个 markdown 文件生成一条用例 ⇒ **每写一份新的 `docs/` 文档，全量用例数就会变**。跨批次比较用例数时必须把这一项算进去，否则会误判成「多跑了/少跑了测试」。
8. **`docs/relay/` 整个目录未被 git 跟踪**：做写集审计时它里面的文件不能算进产品写集，但 `git status --porcelain -uall` 会逐个列出它们，别误判成越权改动。
9. **vitest JSON reporter 的 `numTotalTestSuites` 是「suite 数」不是「文件数」**：本轮它给的是 **1037**，而真实测试文件数是 **355**（要用 `testResults.length` 取）。把 1037 当成文件数写进结论会直接写错台账的 `result` 字段。写「N 文件 / M 用例」时，两个数要分别从 `testResults.length` 和 `numTotalTests` 取。
10. **落盘含中文的 markdown 后必须回读校验 U+FFFD**：本轮这份 inventory 落盘后有两处中文变成了替换字符（「默认」的「默」变成 3 个 U+FFFD、「已有」的「有」变成 2 个），肉眼扫过去几乎发现不了。收尾脚本里加一条 `s.includes('\uFFFD')` 的断言，命中就按码点修复再重跑 markdown 表格门禁（`src/utils/__tests__/readme-markdown-table.test.ts`）——它只查表格结构，查不出字符损坏。

---

## 8. 阶段结论

批次 88（stage 5）完成。

- **上游 #649 半边**：AFM 的目录大小扫描现在会记住「哪些路径的快速扫描已经放弃过」，同一视野内不再重复发起；路径重新进入视野、或用户显式要求完整大小时，清标记重算。落地在 `src/stores/runtime/dir-sizes.ts` + 两处接线 + 新增 `src/stores/runtime/__tests__/dir-sizes.test.ts`（8 条）。
- **批次 82 半边**：全局搜索扫描的失败现场有了独立字段 `last_failed_scan`，下一轮成功**不会**把它顶掉；状态文件改成「写前校验 + 原子替换」，失败时旧文件原封不动，写盘失败不再静默吞掉。落地在 `src-tauri/src/global_search/{types,index,scan,state}.rs` + 前端镜像 `src/stores/runtime/global-search.ts`。
- **验收**：好样本绿、坏样本红，4 轮突变每轮只打红一具名测试（Rust 两轮的额外变红已用「排除目标重跑」证明是锁中毒连锁），恢复后 9 个文件逐字节一致；写集审计 `VIOLATION_COUNT 0`；ts exit 0；ESLint 0/0；全量 vitest 355 files / 3858 tests / 0 failed；`cargo test --lib` 1812 passed / 0 failed / 5 ignored。
- **偏离**：按 stage 5 条款不派 worker（运行时无可观测额度余量），门禁全部由控制器自跑；未做真机打包验收（两处行为都可由自动化判定，且未碰安装器）；未做界面呈现（不在本阶段 acceptance 内）。
- **未提交、未推送、未升版**：git 写操作是人工检查点。

---

## 9. 证据文件清单（`.superpowers/sdd/b88/`）

| 文件 | 内容 |
| --- | --- |
| `git-status-before.txt` | 阶段开始前的 `git status --porcelain -uall` 基线（144 行） |
| `git-status-after.txt` | 阶段中期的同一快照（150 行） |
| `upstream-649.diff` / `upstream-649-stat.txt` | 上游 #649 原始 diff 与 stat |
| `lock-status.txt` / `ledger-status.txt` | 链锁与台账状态快照 |
| `ts.log` | `npm run ts` 输出（TS_EXIT=0） |
| `eslint-changed.log` | 5 个前端触碰文件的 ESLint 结果（0/0） |
| `eslint-api.mjs` | ESLint Node API 调用器（shell 重定向会产出 0 字节日志，必须走它） |
| `vitest-full.log` / `vitest-full2.log` / `vitest-full3.log` | 三次全量 vitest（第三次为 JSON reporter 的干净基线） |
| `vitest-full3.json` | 全量逐文件逐用例结果（355 文件 / 3857 用例） |
| `vitest-m1-full.json` / `vitest-m2-full.json` | M1 / M2 突变下的全量 JSON（各 1 条失败） |
| `cargo-test.cmd` / `cargo-test.log` | Rust lib 测试装置与终态日志 |
| `cargo-mut.cmd` / `cargo-mut-one.cmd` / `cargo-mut-skip.cmd` | 突变轮次的三个 Rust 装置（全量 / 单测 / 排除目标） |
| `cargo-m3.log` / `cargo-m3-skip.log` | M3 全量跑与「排除目标重跑」的对照 |
| `cargo-m4.log` / `cargo-m4-one.log` / `cargo-m4-skip.log` | M4 的全量跑 / 单跑 / 排除目标跑 |
| `cargo-summary.ps1` | Rust 测试日志汇总器（支持共享读正在写的日志） |
| `mutate.mjs` | 突变装置（apply / restore，带 sha256 校验与 mtime 刷新） |
| `write-set-audit.mjs` / `write-set-audit.log` | 写集审计脚本与输出 |
| `write-set-sha256.json` | 9 个写集文件的 sha256 与字节数快照 |
| `vitest-json-summary.mjs` | Vitest JSON 结果汇总器 |
