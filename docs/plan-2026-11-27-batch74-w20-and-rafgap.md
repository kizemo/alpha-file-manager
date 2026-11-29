# 批次 74：W-20 编号与单变量复现 + 门禁绿线 `maxRafGap` 重标定

- 日期：2026-11-27
- 仓库：`F:\soft\00selfmade\filemanager\sigma-file-manager`
- 上游：`docs/relay/PARENT-STATUS.md` §七、`docs/handoff-2026-11-22-batch38-onedrive-readonly.md` §四十九 §14、`docs/open-items-2026-11-24.md` L424
- 链状态：`docs/relay.json` 为 `status=blocked`。**本批未起链、未改台账**；改回 `running` 只有人能做。

---

## 一、本批结论（先看这里）

1. **缺陷已编号：W-20**（W-19 之后的第 20 号书面缺陷）。
2. **原根因假设已被两次实测证伪**：`.fieldnorm` 缺失与 tantivy 的 merge / GC / 过期 meta 缓存**无关**。真机那次 6 万条扫描**根本没有执行 merge**。
3. **W-20 成因仍未定**，因此**不写「已定位」「已修复」「已闭合」**（遵循 W-19 残留②的同一口径：只有成因已知才允许写闭合）。
4. **已补足取证能力**（不是修复）：`validate_staged_index` 失败时会带上「磁盘真实存在的段文件清单 + meta.json 摘录」，下次复现一眼可判「整个段没了」还是「只缺一个组件」。
5. **门禁绿线 `maxRafGap<200ms` 判为无鉴别力**，建议降级为观测值；主判据改用 `p95LatencyMs`。

---

## 二、W-20 定义

**名称**：全局搜索全量扫描在 commit/validate 阶段读不到自己刚写的 staging `.fieldnorm`，整次扫描作废。

**现场（批次 73 C-bad 档，`b73-probe.c-bad.json` → `lastStatus.raw`）**：

| 字段 | 值 |
| --- | --- |
| `last_scan_outcome` | `failed` |
| `last_scan_duration_ms` | `73754` |
| `last_scan_indexed_item_count` | `60000` |
| `last_scan_mode` | `full` |
| `indexed_item_count` | `0` |
| `index_size_bytes` | `1675` |
| `index_is_valid` | `false` |
| `drive_scan_errors` | `[]`（空） |
| `scanned_drives_count` / `total_drives_count` | `1` / `1` |
| `last_scan_error` | `Failed to open file for read: 'FileDoesNotExist(...\.index.staging.1795753292719.527272\2c640be353d6400187e02c2e82c80d3c.fieldnorm)'` |

**两条已确认的现场推论**：
- `last_scan_started_time` 与 staging 目录名里的 epoch（`1795753292719`）**完全一致** ⇒ staging 目录在扫描开始时创建、中途未重建。
- `drive_scan_errors=[]` 且 `scanned_drives_count=1` ⇒ 扫描本身没报错，失败**只发生在 commit/validate 段**。

---

## 三、单变量复现（唯一变量＝是否发生 merge）

### 装置

新增两个测试，写在 `src-tauri/src/global_search/index.rs` 的 `mod tests`：

1. `staged_index_survives_merge_and_garbage_collection`
   - 7 条文档 / 7 次 `commit()`，**真正触发 merge**，然后 `merge_index_segments` → `drop(index)` → `validate_staged_index`。
2. `full_scale_commit_then_merge_keeps_staging_index_readable`
   - **生产同构路径**：`create_fresh_index(&staging_path)` → `create_bulk_index_writer` → 60,000 条 `add_document` → **一次** `commit()` → `merge_index_segments` → `wait_merging_threads()` → 列举 staging 目录文件 → `drop(index)` → `validate_staged_index(&staging_path, 60000)`。

### 结果：两次复跑**全绿**（即根因假设未获复现）

| 档 | 结果 | 关键输出 |
| --- | --- | --- |
| 7 条 / 7 次 commit | `1 passed`，`0.86s`，exit 0 | — |
| 60,000 条 / 一次 commit | `1 passed`，`4.04s`，exit 0 | `segments_before_merge=1`、`merged_segments=0`、`staging_file_count=10`、`fieldnorm_file_count=1`、`validate_ok=60000` |

6 万条档的 staging 目录实际文件：
`.managed.json`、`.tantivy-meta.lock`、`.tantivy-writer.lock`、`412f42b25a8d430ebbbc5e072d1df4a6.{fast,fieldnorm,idx,pos,store,term}`、`meta.json`。

### 为什么假设被证伪（代码依据）

- `BULK_INDEX_MEMORY_BUDGET_BYTES = 100_000_000`（`index.rs:166`）+ `writer_with_num_threads(1, ...)`（`index.rs:334-340`）⇒ 6 万条文档只产生 **1 个 segment**。
- `merge_index_segments` 在 `segment_metas.len() <= MAX_INDEX_SEGMENTS(4)` 时**直接 `return Ok(0)`**（`index.rs:370-372`）。
- ⇒ 真机那次 6 万条扫描**根本没有进入 `writer.merge()`**，`.fieldnorm` 缺失不可能由 merge + GC 产生。

**原假设「段数 > 4 ⇒ merge ⇒ GC 用过期 meta 缓存删掉新合并段」作废，不得再据此改生产代码。**

### 一个必须记住的编译坑

`IndexWriter::wait_merging_threads(mut self)` **按值接收 self**（tantivy 0.26 `indexer/index_writer.rs:354`）。在它之后不能再 `drop(writer)`，否则 `E0382`（use of moved value）。第一轮复跑就是这样编译失败的（exit 101）。

---

## 四、取证盲点（已修，但不是修复）

**问题**：`validate_staged_index` 是全流程里**唯一**会真正打开每个 segment 全部组件的环节（`Index::open_in_dir` 只读 `meta.json`，不碰段文件）；它一失败，`scan.rs:1204-1206` 立刻 `remove_dir_force` 掉 staging 目录 ⇒ **现场当场消失**。批次 73 只剩一条 tantivy 原始报错，无法判断是「整个 segment 都没了」还是「只有 `.fieldnorm` 这一个组件缺失」——这两者的根因完全不同。

**改动**：`src-tauri/src/global_search/index.rs` 新增 `describe_staged_index_failure(index_path, raw_error)`，在 reader 打开失败时把：

- 磁盘上真实存在的段文件清单（按 7 个组件扩展名 `fieldnorm/idx/pos/term/store/fast/temp` 过滤，上限 40 条，超出截断）
- `meta.json` 前 1200 字符

拼进错误消息。**只在失败路径执行，成功路径零额外 IO，不改变任何成功/失败判定。**

**用途**：W-20 下一次复现时，`last_scan_error` 里直接能看到「meta 声明了哪些段 / 磁盘上有哪些文件 / 差在哪」，不必再靠猜。

---

## 五、门禁绿线 `maxRafGap<200ms` 重标定

### 结论：该指标在现有实现下**没有鉴别力**，不得再当判红/判绿依据

**依据一：基线从未采集。** `b73-probe.d-good.json` 的 `baseline` 字段为 `null`，所以「同机基线分位数」这个口径**不成立**。

**依据二：好样本比坏样本更差。**

| 档 | 性质 | `maxRafGap` | `p95LatencyMs` |
| --- | --- | --- | --- |
| D-good | 好样本 | **601.7 ms** | 50 ms |
| C-bad | 坏样本 | 522.1 ms | 13 ms |
| C-good | 好样本 | 443.6 ms | 55 ms |
| D-bad | 坏样本 | 368.2 ms | 25 ms |

好样本最差、坏样本最好，**方向相反**（1.6 倍差）。200 ms 绿线在这个分布下必然误判。

**依据三：口径本身有问题。** `maxRafGap` 取的是**整段采样期的最大值**，单次 GC/布局抖动就顶到几百毫秒，与「停摆」不是同一量纲；而 `p95LatencyMs` 反映的是持续往返能力，四档有区分。

### 建议（待用户确认后由后续批次实施）

1. **`maxRafGap` 降级为观测值**：报告里照旧记录，但不参与 `classify()` 的判红/判绿。
2. **主判据改用 `p95LatencyMs`**，同时保留 `p95ReplyLagMs` 与超时计数（这两项在批次 73 的四档里都稳定）。
3. 若仍想保留一个「卡顿」判据，应改成**分位数**（如 `p99RafGap`）而不是 `max`，且必须先采基线再定阈值。

> 注：`.superpowers/sdd/b73/b73-probe.mjs:46` 的 `GREEN_RAF_GAP_MS=200` 属批次 73 的历史装置，本批**未改**——它已经跑完，改它不产生持久价值。新口径应落到下一批门禁装置的设计里。

---

## 六、仍未做 / 未验（不得当成已做）

1. **W-20 根因未定**。未排除的候选（按验证成本排序）：
   - 真机文档**体积与词项分布**（真实磁盘遍历含长路径、Unicode、大 `size`），单测用的是均匀短串；
   - **watcher 与 `flush_pending_changes` 并发**（真机有 watcher 线程在全量扫描期间持续产事件，单测没有）；
   - **`is_committing` 全局状态锁 + `spawn_blocking`**（真机 commit 段持 `GLOBAL_SEARCH_STATE` 写锁，单测完全没有这个全局状态）；
   - **Windows 文件句柄竞争**（杀软/索引服务瞬时占用，`INDEX_RENAME_MAX_ATTEMPTS=100` 的重试逻辑就是为此存在的）。
2. **盘上物证不可回溯**：批次 73 隔离根目录 `C:\Users\Duanyi\afm-b73-isolated` 已被清理。
3. **未在真机上再触发 W-20**，因此新增的取证信息还没有被真实失败样本验证过。
4. **未跑全量门禁** `npm run check`（本批只跑了 Rust 模块单测）。
5. **未打包 exe**：本批不产生界面行为变化，不需要装机验收。

---

## 七、待用户拍板的口径（不要自行决定）

### 口径 A：扫描 validate 失败后，旧索引是否还应该可用？

现状：`validate_staged_index` 失败 ⇒ `finalize_scan_state` 把 `index_is_valid` 置 `false`、`indexed_item_count` 归零 ⇒ **用户失去全部搜索能力**，尽管旧索引文件与内存句柄其实还在（`state.index` 是在 validate **之后**才被清空的，`scan.rs:1159-1166`）。

两种改法：
- **保守（现状）**：失败即失效，避免用户看到可能不一致的结果。
- **可用优先**：失败时保留旧索引继续可查，只在状态里标记「最近一次扫描失败，索引为上一次成功的结果」。

这是产品行为口径，本批**未改**。

### 口径 B：「结果限制 N 条」实际渲染约 2N 条

批次 72 已记录（`global-search.ts:386-394,425-431,468-487`：索引查询与优先路径查询各取 limit 再合并去重），本批未重复验证，也未改。

---

## 八、证据路径

| 用途 | 路径 |
| --- | --- |
| W-20 现场（失败状态原文） | `.superpowers/sdd/b73/b73-probe.c-bad.json`（7,865,218 B） |
| `maxRafGap` 基线缺失 + 四档数据 | `.superpowers/sdd/b73/b73-probe.{c-good,c-bad,d-good,d-bad}.json` |
| 复现测试源码 | `src-tauri/src/global_search/index.rs`（`mod tests`：`staged_index_survives_merge_and_garbage_collection`、`full_scale_commit_then_merge_keeps_staging_index_readable`） |
| 取证补强源码 | `src-tauri/src/global_search/index.rs`（`describe_staged_index_failure`） |
| 复跑脚本 | `.superpowers/sdd/b74/b74-red-test.cmd`（纯 ASCII） |
| 复跑日志 | `.superpowers/sdd/b74/b74-red-test.log` |
| 批次 73 门禁基线 | `.superpowers/sdd/b73/b73-check.log`（`Test Files 343 passed` / `Tests 3692 passed`） |

---

## 九、一句话接力 prompt

```text
读 F:\soft\00selfmade\filemanager\sigma-file-manager\docs\plan-2026-11-27-batch74-w20-and-rafgap.md
（批次 74 收口：W-20 已编号、原假设证伪、取证补强已落、rafGap 绿线重标定结论、三项未验与两项待拍板），
再读 AGENTS.md 与 docs/relay/PARENT-STATUS.md 掌握家规与链状态（status=blocked，改回 running 只有人能做），
然后按该文档第六、七节继续推进 W-20 根因定位。
```
---

### 补记（2026-11-27 收口后回读）

第六节第 4 条「未跑全量门禁 `npm run check`」已被实测作废：本批已跑并通过 —— `Test Files 343 passed (343)` / `Tests 3694 passed (3694)` / `Duration 173.12s` / `EXIT_CODE=0`。日志 `.superpowers/sdd/b74/b74-check.log`（16,175 B / mtime `2026-11-27 22:37:06`）。五步 `ts → lint:check → test:unit:run → verify-changelog → verify:sandbox` 全过。

### 口径 A 实施补记（2026-11-27，收口后）

裁决：用户拍板**口径 A（回退旧索引）**，否决「失败即失效」的保守口径。

诚实定位（先纠正一句容易说过头的话）：**原实现并非完全不可用** —— 失败路径上的 `open_or_create_index` 本来就能打开既有目录，所以「旧索引目录完好且 schema 匹配」时用户仍可搜索。真正缺口是四条：
1. 目录不存在时**新建空索引**，把「没有索引」伪装成「索引有效但 0 条」；
2. schema 不匹配时**删掉整个目录**，丢掉最后一次可用索引；
3. `.index.backup.*` 备份**从不被回退利用**；
4. 失败路径**无日志、无测试护栏**。

改动（3 处源码，均不新建 / 不删除索引目录）：
- `index.rs:438` `open_existing_index()`：目录不存在即 `Err`，schema 不匹配即 `Err`，全程只读。
- `index.rs:474` `restore_latest_index_backup()`：仅当 `index_path` **不存在**时，从 `global-search/` 收集 `.index.backup.` 前缀目录，`sort()` 取最后一个（13 位毫秒时间戳定长 ⇒ 字典序即时间序），`rename_dir_with_retry` 搬回 + `log::warn!`；`index_path` 存在则直接 `Ok(None)`，**绝不拿备份覆盖可能只是打不开的目录**。
- `scan.rs:587` `fallback_to_previous_index()`：① 内存 reader 还在 ⇒ 留用 + INFO；② `open_existing_index` 成功 ⇒ 安装；③ 失败 ⇒ 从备份恢复后再试一次；④ 都没有 ⇒ WARN 且保持 invalid。
- `scan.rs:654` `finalize_scan_state` 的 `Err(_)` 分支：删掉 `open_or_create_index` 调用，改调 `fallback_to_previous_index`；`committed_doc_count` / `index_size_bytes` / `is_index_valid = count > 0` / `write_meta` 原样保留 ⇒ 失败后 `is_index_valid` 由**真实可查条数**决定。`open_or_create_index` 仍服务于首次建索引与正常路径（`scan.rs:172/679/1169`），未删。

测试 8 条（index.rs 4 + scan.rs 4）：缺目录不创建、schema 不符不删且不动 `meta.json`、备份取最新、已有索引不被备份覆盖、旧索引可重开、从备份恢复、无旧索引时什么也不建、schema 不符时不删不动。

门禁（盘上回读）：定向 `global_search::` = `157 passed; 0 failed; 1612 filtered out`；`failed_full_scan` = `5 passed; 0 failed`；全量 `cargo test --lib` = `1767 passed; 0 failed; 3 ignored`、`CARGO_EXIT=0`（三次独立运行 10.20s / 9.84s / 9.56s 一致，日志 `.superpowers/sdd/b74/b74-lib-test{,2,3}.log`）；`npm run check` = `Test Files 343 passed (343)` / `Tests 3694 passed (3694)` / `Duration 137.56s` / `EXIT_CODE=0`、沙箱门禁 `RESULT: VALID (0 violations / 20 patterns)`（日志 `.superpowers/sdd/b74/b74-check.log`，16,182 B / mtime `2026-11-27 23:23:59`）。

未做：口径 B 未改（仍待裁决）；W-20 成因仍未定（需新包重跑 C-bad 档，本批已产出可复现包）。**已打包（本地）**：
`npm run tauri:build` 于 `2026-11-27 23:34:35` 产出 exe（86,093,312 B / sha256 `3c24f244e1e8c592b27f0a9639823830f35b7618a7187a9ef9e34db7e9f0e15c`）与 NSIS
（46,234,382 B / sha256 `cfb15b520b3b03e6c5b975bfae0e5bf225538ed0c8c30013149307ded8d1b471`），按家规落
`release/local-builds/Alpha File Manager_3.24.2_x64-setup.build-20261127-b74.exe` 并登记 `release/LOCAL-BUILDS.txt`
（70 行）；`release/` 顶层官方 3.24.2 未动（sha256 `0874fce64af3b974599277927ae277f8aec974ac08690bcfe012c8a172472db6` / 46,274,497 B）。
未升版号、未提交、未推送、未发版。详见 handoff §五十一。
