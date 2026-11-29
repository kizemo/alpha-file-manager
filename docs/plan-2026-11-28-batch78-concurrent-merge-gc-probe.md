# 批次 78 计划与执行记录：W-20 并发 merge-gc 探针（有鉴别力的阴性）

> 性质说明（补记）：本批实验由上一会话（mvs_6b12c913e20741aeb3dcb4574d474c0e）于 2026-11-28 14:23–14:35 执行完毕，代码与运行证据已落盘，但该会话在写文档前结束（交接卡 14:41:20）。本会话（mvs_36613e199ee7413cb64b46ca920ee0d3）逐项盘上回读核实证据后，补写本计划/执行记录、handoff §五十五与 open-items 批次 78 行，完成收口。本文所有数字均为本会话盘上回读值，非转述。

## 一、背景与目标

W-20 现行定义（open-items-2026-11-24.md 变更记录批次 74 行，行 426）：全量扫描 commit/validate 读不到自己刚写的 staging .fieldnorm，整次扫描作废。

已知进展：
- 批次 75（open-items 行 436）：根因定案为受管目录 gc 竞态（真机归因仍属推断）。
- 批次 76（open-items 行 438）：D1 加固 + 压测未复现 + 门禁 1774/0/4；确立「未复现 ≠ 安全」口径。
- 批次 77（handoff §五十四）：W-20 可达性裁决 + 判别器结构性更正 + 串行免疫守卫；门禁 1775 passed / 0 failed / 4 ignored（handoff 行 6673）；生产路径对 M1 结构性免疫（单 writer 串行、merge().wait() 同步、merge 期间无并发 add）。

批次 78 目标：对候选②「merge 期间存在未识别的并发 add 路径」做有鉴别力的受控实验——要么复现丢失（判红），要么在窗口真实打开的前提下证明零丢失（有鉴别力的阴性）。禁止把「窗口没打开的 0 丢失」当安全证据。

## 二、实验设计（已实现于工作树）

代码位置：`src-tauri/src/global_search/index.rs`（本会话逐行回读 1520–1785，文件止于 1785）。

1. 阳性对照 `w20_validator_flags_missing_segment_component`（行 1535，非 ignore，恒跑门禁）：5000 文档好样本 validate 必绿 → 删一个段组件 → validate 必红且失败描述非空。作用：证明校验器本身有鉴别力（好样本绿/坏样本红），阴性结论才有意义。
2. 并发探针 `w20_concurrent_add_during_merge_race_probe`（行 1619，#[ignore]，仅 --ignored 跑；doc 注释 1595–1616 含形态/见证/判红语义全文）：
   - 形态：单 writer 1 线程 / 15MB arena / NoMergePolicy；6 次 commit × 100k 文档 → 段数必须 >4（实测 segments=90）；随后 merge 全部段且不 wait（有意偏离生产取最小 needed 的做法，最大化合并耗时）；合并进行中并发 add 120k 文档 → 对 merge 计时 wait → commit → 盘上 validate。与生产的差异是有意构造的：生产为 100MB arena、取最小 needed 段合并、merge().wait() 同步阻塞、扫描全串行（merge 期间不可能有 add，见批次 77 裁决）；探针去掉 wait 并注入并发 add，才能把窗口打开。
   - 窗口见证：`new_files` 非空 且 `wait_ms>0`（merge-task 的 gc 与在飞 flush 登记真实重叠）。
   - 判红语义：任何文档丢失 ⇒ panic「M1 REPRODUCED (or probe fault)」；窗口从未打开 ⇒ panic「no discrimination」（拒绝无鉴别力阴性）。
   - 参数（env 默认）：SFM_W20_CONCURRENT_ROUNDS=3 / SFM_W20_MERGE_DOCS=100_000 / SFM_W20_CONCURRENT_DOCS=120_000。
   - 依据（tantivy 0.26.1 源码，上一会话读盘、本节转述）：index_writer.rs:618 prepare_commit join workers、:664 commit；merge-task gc 在 segment_updater::end_merge 末尾（探针 doc 注释引用）。

## 三、门禁装置

`.superpowers/sdd/b78/b78-gate.cmd`（783 B，2026-11-28 14:23:48，纯 ASCII + CRLF）：先 call vcvars64，再把钉住的 1.90.0 工具链 bin 置 PATH 首位；`cargo test --manifest-path src-tauri/Cargo.toml --lib` → b78-lib-test.log；`cargo test ... --lib -- --ignored --nocapture w20_concurrent` → b78-concurrent-probe.log；各自追加 EXIT 标记。

## 四、执行记录（全部本会话盘上回读）

### 4.1 门禁日志 `.superpowers/sdd/b78/b78-lib-test.log`（162,823 B，14:31:19）
- 行 732：并发探针 ignored（符合设计，门禁不跑 220s 探针）。
- 行 734：压测档 ignored。
- 行 834：阳性对照 `w20_validator_flags_missing_segment_component ... ok`。
- 行 2035：串行守卫 ok（批次 77 遗产）。
- 行 2037：`test result: ok. 1776 passed; 0 failed; 5 ignored; 0 measured; 0 filtered out; finished in 17.99s`。
- GATE_EXIT 标记缺失：日志止于 2037 行（2038 为空行即文件尾），gate.cmd 理应追加的 GATE_EXIT 未落盘，原因未明。处置：不重跑；沿批次 57 先例（open-items 行 397「EXIT 标记可缺失/失真，判绿只认 test result: 行」），以 `test result: ok. 1776 passed; 0 failed` 本身为判绿依据。探针日志的 PROBE_EXIT=0 正常落盘（见 4.2）。

### 4.2 探针日志 `.superpowers/sdd/b78/b78-concurrent-probe.log`（9,556 B，14:35:02）
- 行 255–257：3 轮各一行 `segments=90 new_files=108 window_opened=true`，wait_ms 分别为 16670 / 16508 / 16527。
- 行 258：`b78 probe negative: rounds=3 windows_opened=3 losses=0`。
- 行 261：`test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 1780 filtered out; finished in 220.21s`。
- 行 263：`PROBE_EXIT=0`。
- 交叉核对：index.rs 行 1741–1744、1781–1783 的 eprintln 格式串与日志逐字吻合 ⇒ 日志确由当前工作树代码产出。

### 4.3 测试数守恒（全部盘上值）
- b77 基线：1775 passed + 4 ignored = 1779 总（handoff 行 6673）。
- b78：1776 passed + 5 ignored = 1781 总 = 探针 1 passed + 1780 filtered out（探针日志行 261）。
- 增量恰为 +2：阳性对照（非 ignore）+ 并发探针（ignore）。无既有用例丢失。
- 前端未改（基线 344 files / 3701 tests，handoff 行 6674）⇒ 不重跑前端。

## 五、裁决

有鉴别力的阴性：窗口 3/3 轮真实打开（new_files=108 非空、wait_ms≈16.5s>0，merge-task gc 与在飞 flush 登记重叠），零丢失；阳性对照证明校验器好样本绿/坏样本红。候选②（未识别的 merge 期间并发 add 路径）在受控合成形态下已测 = 阴性。

真机 W-20 归因不因本批阴性闭合：探针有意构造了生产不存在的并发形态（merge 期间并发 add、merge 全部段不 wait、15MB 小 arena 造 90 段；生产为 100MB arena、取最小 needed 合并、merge().wait() 同步、扫描全串行），阴性只覆盖受控形态；候选①外部删除者（杀毒/同步盘/清理工具）与候选③未知机制仍 OPEN。b76 D1 已加固已知受管目录 gc 竞态（M2），压测未复现。「未复现 = 安全」口径永久作废（b76 教训）。

## 六、诚实边界与遗留

1. GATE_EXIT 标记缺失原因未明（见 4.1）；判绿依据是 test result 行本身，沿批次 57 先例。
2. 探针的并发形态在生产路径不存在（见二.2 与五），阴性只覆盖受控形态，不外推真机。
3. 真机 W-20 取证（候选①方向）需要打包真机实测，本批未做。
4. 批次 74–78 改动全部留在工作树未提交（家规）；HEAD=d788adf5eab306fa9deae2438b50e249450bd985（本会话 git 实测）。

## 七、家规遵守

未升版号（仍 3.24.2）、未 git commit/push/tag、未对外发布、未改 `docs/relay.json`（status=blocked）、`release/` 顶层官方 3.24.2 包逐字节未动；本批纯测试/文档，不打包 exe、无本地包。

## 八、下一批（79）方向建议（留给用户/下一会话裁决，本轮不启动）

- 首选：真机 W-20 取证，候选①外部删除者方向（杀毒/同步盘/清理工具），需 `npm run tauri:build` 打包真机实测（用户长期偏好：需要装机实测就直接打包，不等要求）。
- 或：open-items 其他高优先条目。
