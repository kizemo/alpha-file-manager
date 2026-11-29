# 批次 79 计划：W-20 取证仪器修复（让真机开口说话）

- 日期：2026-11-28
- 承接：handoff `docs/handoff-2026-11-22-batch38-onedrive-readonly.md` §五十五（批次 78）、
  `docs/plan-2026-11-28-batch78-concurrent-merge-gc-probe.md`、open-items 批次 78 行。
- 性质：**修仪器 + 真机取证**（不再是又一轮合成探针）。

---

## 一、为什么要修「仪器」而不是再跑一轮

批次 75 的机制结论是站得住的：tantivy 受管目录 gc 与段组件写入并发 ⇒ 正在写的
`.fieldnorm` 落在「已登记 `.managed.json`、尚未进入 `meta.json` 存活清单」的窗口被物理删除
⇒ `remap_and_write` 写完立刻读回失败 ⇒ 上层 `Failed to open file for read`。

但批次 75 的**真机两轮都只拿到 `VERDICT: NO CAPTURE FOUND`**。本批盘上核实发现，
「没抓到现场」不能当成「现场没发生」——**是取证仪器自己闭了眼**：

批次 75 把取证点前移到了整个扫描闭包的失败路径（`scan.rs:1314-1336`，在
`remove_dir_force` 清场之前），这一点是对的；但那个位置的守卫是：

```rust
if cleanup_staging_path.exists() { ...拼现场、落日志... } else { Err(error) }
```

也就是说：**staging 目录一旦整体消失，就只回原始错误，既不拼现场、也不落任何日志行。**
而 `describe_staged_index_failure` 里专门写的 `staging_dir_vanished` + `parent_entries`
分支（`index.rs:714-723`）在生产路径上**永远走不到**（只有 `validate_staged_index`
内部 `index.rs:814` 那条错误映射会调它）。

批次 75 的隔离现场佐证了这一点：`c-flat` 的 5 行 `[global-search]` 日志显示
`commit window end: duration_ms=6 indexed_items=30000` 之后紧接着
`scan failed; keeping the index that is already loaded in memory` 与
`scan round timings: mode=Full outcome=Failed`——**失败确实发生了，但没有一行取证输出**。

结论：不修仪器，真机再跑多少轮都是 0 命中。

---

## 二、本批改什么

### 2.1 生产代码（`src-tauri/src/global_search/scan.rs`）

1. 把「取证」抽成可测函数 `staged_index_failure_detail(staging_path, raw_error)`：
   拼现场 + 落 `log::error!("[global-search] staged index failure detail: {detail}")` + 返回现场串。
2. **去掉 `cleanup_staging_path.exists()` 守卫**，无条件取证。
   `describe_staged_index_failure` 对「目录读不到」本来就备了 `staging_dir_vanished` +
   `parent_entries` 分支，正好覆盖这一类现场。

改完后，全量扫描**每一次**失败都会留下一行 `staged index failure detail:`。

### 2.2 判别性单测（同文件 `mod tests`）

| 样 | staging 目录 | 期望现场标记 |
|---|---|---|
| 好样本 | 健在 | `segment_files=`、`staging_files=`、`managed.json=`、`meta.json=`、`0.fieldnorm:2`，且**不含** `staging_dir_vanished` |
| 坏样本 | 已删除 | `staging_dir_vanished`、`parent_entries=`、兄弟目录 `.index.staging.1699999999999.1111/`、原始错误串保留 |

红→绿取证按批次 76 的做法留档：先把守卫原样留在 helper 里跑一次（**红**），
再删掉守卫跑一次（**绿**）。两次之间**唯一变量就是那个守卫**。

### 2.3 不改什么

- 不动 `describe_staged_index_failure` 本身（它的形状与分支都已够用）。
- 不动 `flush_pending_changes`（`scan.rs:524-555`）与 `global_search_index_paths_blocking`
  （`scan.rs:1400-1528`）——这两条路径直接写 live 索引目录、不用 staging，
  与 W-20 的 staging 现场无关；它们的失败确实还没有取证覆盖，登记为遗留项。
- 不升版号、不 commit/push/tag、不对外发布、不改 `docs/relay.json`。

---

## 三、真机取证链

复用批次 75 已验证的装置，顺序按 `b75-chain.cmd` 的proven 顺序（**嵌套 C 档在前**，
两者共用 CDP 端口 45777）：

1. `b75-build-debug.cmd` —— 从**当前工作树**重建带 CDP 的 debug 二进制
   （`b73-run.ps1 -Action build` → `npx tauri build --debug --no-bundle`，
   构建后回读 `tauri.conf.json` 确认 CDP 旗标已回滚）。
2. `b75-run-c.cmd` —— 嵌套档（200 目录 × 299 文件）c-good / c-bad。
3. `b79-collect.mjs` + `b75-classify-w20.mjs` —— 采集并判别 c-bad。
4. `b75-run-flat.cmd` —— 平铺对照档（单目录 30000 直接子项）c-flat。
5. `b79-collect.mjs` + `b75-classify-w20.mjs` —— 采集并判别 c-flat。

`b79-collect.mjs` 是本批新增的采集器：批次 75 的判别器只认「目录健在」的形状，
遇到 `staging_dir_vanished` 会解析不出东西；新采集器两种形状都认。

### 判别口径

| 现场形状 | 判读 |
|---|---|
| `staging_dir_vanished` + `parent_entries` | **目录级删除**。候选①外部删除者（杀毒/同步盘/清理工具）vs 候选④自家 `cleanup_orphan_index_dirs` 误删在飞 staging |
| 目录健在 + `managed.json` 登记但盘上查无 | **组件级删除**（tantivy gc 竞态，即批次 75 的机制） |
| 目录健在 + 盘上有但未登记 | 写到了受管集合之外（另一类） |

---

## 四、诚实边界

- 判据必须有鉴别力：好样本/坏样本各跑一次；**0 命中不能当生效证据**；
  **「未复现 ≠ 安全」**（批次 76 教训）。
- 盘上三个残留 staging 目录（c-good/c-bad/c-flat 各一）里，`.managed.json` 登记的每个
  组件**都还在盘上** ⇒ 那些是「写到一半被中止」的残留，**不能**当作「创建后被删」的证据。
- 真机日志里 tantivy 自己打的 `[tantivy::directory::managed_directory][INFO] Deleted "….fieldnorm"`
  共 38 处 ⇒ **tantivy 的 gc 在真机上确实物理删除过 `.fieldnorm`**，
  这是支持批次 75 机制的新现场证据，但**不能外推**为 W-20 已归因。
- 本批只解决「取证仪器闭眼」这一层；W-20 的**归因**能否闭合，取决于真机是否真的
  再现失败并留下现场行。

---

## 五、产物清单

- 代码：`src-tauri/src/global_search/scan.rs`（+1 辅助函数、+2 判别性用例、−1 守卫）。
- 装置：`.superpowers/sdd/b79/b79-gate.cmd`、`b79-build.cmd`、`b79-run.cmd`、
  `b79-collect.mjs`、`b79-forensics-diff.md`。
- 证据：`b79-forensics-target-red.log` / `-green.log`、`b79-lib-test-red.log` / `-green.log`、
  `b79-collect-bad.txt`、`b79-collect-flat.txt`、`b79-classify-bad.txt`、`b79-classify-flat.txt`。
- 文档：本计划、handoff §五十六、open-items 批次 79 行。
