# 批次 77 计划与结果：W-20 可达性裁决 + 判别器结构性更正

- 日期：2026-11-28
- 版本：不升版号（仍 3.24.2）
- 性质：**纯测试 / 文档改动，不改任何产品行为** ⇒ 本批无需打包 exe（装机实测才打包；本批没有需要真机才能成立的结论）。
- 家规沿用：不 git commit/push/tag、不对外发布、不改 `docs/relay.json`（status=blocked）、`release/` 顶层官方包逐字节不动。

## 一、背景

批次 74/75 把 W-20（`Failed to open file for read` / `FileDoesNotExist`）的机制定案为 M1：
tantivy 受管目录 gc 删掉「已登记 `.managed.json`、但未进 `meta.json` 存活清单」的段组件，
随后 `remap_and_write` 读回失败。批次 75 已明确：**真机归因仍是推断**（b74/b75 取证链均
NO CAPTURE FOUND，启动自动全量扫与夹具扫描抢跑 + `is_scan_in_progress` 守卫）。

批次 76 加了 `#[ignore]` 压测档 `w20_stress_commit_merge_validate_repro`
（`src-tauri/src/global_search/index.rs`），声称用 15 MB 下限 arena + 大文档数打开
「中途 flush 的段组件写入 vs 上一次 commit 的 gc」并发窗口；多轮运行**未复现**，
当时把负结论解释为「竞态窗口极窄」。

## 二、本批核心裁决（已坐实，源码证据）

**M1 所描述的那个窗口，在单 writer 串行序列里结构性不可达；b76 压测档的「未复现」是无鉴别力的负结论，不是「窗口窄」的证据。**

证据链（tantivy 0.26.1，`C:\Users\Duanyi\.cargo\registry\src\index.crates.io-1949cf8c6b5b557f\tantivy-0.26.1\src`）：

1. `IndexWriter::commit()`（`indexer/index_writer.rs:664`）= `self.prepare_commit()?.commit()`。
2. `prepare_commit()`（`indexer/index_writer.rs:618`）在返回前 **join 全部 indexing worker**：
   源码注释原文 "because we join all of the worker threads, all of the segment update for
   this commit have been sent"；实现里 `recreate_document_channel()` + 逐个
   `worker_handle.join()`。⇒ `prepare_commit` 返回时，没有任何 worker 还在 flush。
3. 之后 `PreparedCommit::commit()` 才做 `save_metas` + `garbage_collect`。gc 在 META_LOCK 下
   按存活清单删「登记未存活」文件——但此刻所有中途 flush 出的段都已进入**本次** commit 的
   `meta.json`（存活），不会被收。
4. 结论与线程数无关：即便 `num_threads>1`，`prepare_commit` 也 join 全部 worker。
   生产路径 `create_bulk_index_writer`（`index.rs:463`，`writer_with_num_threads(1, 100_000_000)`
   + `NoMergePolicy`）+ `merge_index_segments`（`index.rs:488`，单次 `writer.merge(&ids).wait()`
   同步阻塞 + 再 commit）+ scan 全量/增量循环 commit→merge→wait_merging_threads **全串行**，
   merge 期间没有并发 `add_document` ⇒ 生产路径对 M1 **结构性免疫**。

**真正能打开 gc-vs-flush 窗口的形态**：merge 任务结束时的 gc（跑在 merge 线程池）与一个
**正在并发 add_document 的 indexing worker 的 flush 登记**重叠。当前串行扫描没有这种并发，
b76 压测档也是先全部 commit 再 merge（无并发 add）⇒ 两者都打不开窗口。

## 三、对既有台账的修正

- b75「根因定案」中**真机 W-20 归因**进一步降级：M1 这条具体机制已被证明在生产串行路径里
  结构性 blocked。真机 W-20 归因**仍 OPEN**，候选收窄为：① 外部删除者（杀毒/清理/另一进程，
  M2 已被 b76 D1 加固）；② 某条尚未识别的「merge 期间并发 add」路径；③ 未知因素。
- b76 压测档「未复现 = 窗口窄」的措辞**作废**，改判为「判别器无鉴别力（窗口根本没打开）」。
  这正是用户记忆「判据必须有鉴别力：0 命中不能当生效证据」的实例。

## 四、本批改动清单（test-only）

文件：`src-tauri/src/global_search/index.rs`

1. 更正 `w20_stress_commit_merge_validate_repro` 的中文引子注释：明确本档**不是**竞态复现器，
   调大 env 只是压多段串行稳定性。
2. 更正其英文「memory budget」长注释块：写入完整裁决（`prepare_commit` join worker ⇒ gc 碰不到
   在飞 flush），把本档重新定性为 SERIAL commit→merge→validate 稳定性探针，并指明真正判别性
   探针需「merge 期间并发 add」，留待后续批次。
3. 更正 writer-shape 短注释：小 arena 只是走多段串行路径，不开 gc 竞态。
4. 新增**特征化守卫**单测 `w20_serial_commit_merge_preserves_all_segment_files`（非 ignore）：
   15 MB 下限 arena + 120000 文档单次 commit（flush 多段）→ merge → wait → validate，
   断言文档数守恒、不丢文件。 doc 注释明确它**恒绿是预期**，锚定「串行路径结构性安全」，
   不是判别性竞态用例。

> 压测档测试体本身保留（它仍验证多段串行 commit→merge→validate 稳定性），只更正其误导性注释。

## 五、门禁（数字盘上回读后回填）

- cargo `test --lib`（盘上回读）：**1775 passed / 0 failed / 4 ignored**（基线 1774，+1 =
  `w20_serial_commit_merge_preserves_all_segment_files`，该用例 `... ok`），finished in 20.32s。
  脚本 `.superpowers/sdd/b77/b77-lib-test.cmd`，日志 `.superpowers/sdd/b77/b77-lib-test.log`（162,647 B）。
  日志中 3 条 warning（`commit_window_log` / `reader` unused、unused Result）均为既有代码、非本批引入。
- npm `run check`：本批未改任何前端/JS 文件 ⇒ 基线不变（344 files / 3701 tests），不重跑。

## 六、遗留与下一批建议

- **批次 78（判别性竞态探针）**：构造「merge 期间并发 add_document」的探针，让 merge-task gc
  真正与在飞 flush 登记重叠，验证 M1 在并发形态下是否可复现；好/坏样本各跑一次以确立鉴别力。
  这是研究性工作，可能仍只得到负结论（如实登记）。
- 真机 W-20 取证（CDP 补丁构建 + 改启动扫描路由让 release 不抢跑）仍是独立遗留，风险较高，
  不与本批混做。
- 口径 A 真机验收、D4 真机 DOM 证据：沿用 handoff §8 既有遗留。

## 七、证据路径

- tantivy 源码：`...\tantivy-0.26.1\src\indexer\index_writer.rs:618`（prepare_commit join）、`:664`（commit）。
- 生产代码：`src-tauri/src/global_search/index.rs:463`（writer）、`:488`（merge）、压测档与新增守卫单测。
- 门禁日志：`.superpowers/sdd/b77/b77-lib-test.log`。
- 上游台账：`docs/handoff-2026-11-22-batch38-onedrive-readonly.md` §五十三（批次 76）、
  `docs/plan-2026-11-28-batch76-w20-classify-cleanup-guard.md` §八、`docs/open-items-2026-11-24.md` 批次 76 行。