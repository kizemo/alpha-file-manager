# 批次 75 计划：W-20 根因取证 + 口径 B 落地 + 门禁绿线重标定

- 日期：2026-11-28
- 仓库：`F:\soft\00selfmade\filemanager\sigma-file-manager`
- 上一批：批次 74（`docs/plan-2026-11-27-batch74-w20-and-rafgap.md`）
- 状态：已完成（2026-11-28 收口，结果见第八节）

## 一、本批要完成的五件事

上一批（批次 74）留了五项未完成事项，本批一次做完：

| # | 事项 | 性质 |
|---|------|------|
| 1 | **W-20 根因定位**：真机重跑 C-bad 档，靠批次 74 新增的 `describe_staged_index_failure` 段文件清单给成因分类 | 取证 |
| 2 | **W-19 残留②**：候选②「commit 阶段」/ 候选③「单目录病态条目数」真机取数与定性 | 取证 |
| 3 | **口径 B 落地**：「结果限制 N 条」实际渲染约 2N 条 ⇒ 夹到 N；后端 limit 夹 500；订正 W-13 旧结论 | 改码 |
| 4 | **门禁绿线重标定**：`maxRafGap` 降级为观测值，主判据改 `p95LatencyMs`，落进门禁装置 | 改码 |
| 5 | **收口**：全量门禁 + `npm run tauri:build` 打包 + 真机验收 + 台账更新 | 交付 |

## 二、口径 B：到底改了什么，为什么这么改

### 2.1 缺陷事实（批次 72 实测）

设置里的「结果条数上限 = N」，界面实际渲染**约 2N 条**：

| 设置 limit | 界面自报「找到」 | 渲染行数 |
|---|---|---|
| 50 | 100 | 100 |
| 500 | 994 | 994 |
| 2000 | 3988 | 3988 |

根因在 `src/stores/runtime/global-search.ts` 的 `executeSearch`：索引路
（`global_search_query`）与优先路径路（`global_search_query_paths`）**各自**按
`limit = N` 取 N 条，合并去重后**没有再按 N 截断**，直接把合并结果塞给
`results.value`。两路各自合法，合起来就是约 2N。

这是**口径不符**（设置承诺 N 条，实际给约 2N 条），不是性能问题 —— 判为明显缺陷，
按「根因明确 + 代价可逆 + 有判别性测试兜底」直接修，不发问卷。

### 2.2 口径的唯一数字来源

仓库里本来就有唯一口径，只是全局搜索这条路没走它：

- `src/constants/index.ts`：`SEARCH_CONSTANTS.MIN_RESULT_LIMIT = 10`、
  `MAX_RESULT_LIMIT = 500`、`DEFAULT_RESULT_LIMIT = 50`。
- 写回侧夹取（已存在）：
  - `src/modules/settings/ui/categories/search/global-search.vue` L284；
  - `src/modules/global-search/global-search-view.vue` L78；
  - `src/modules/navigator/components/file-browser/utils/file-browser-search-options.ts`
    的 `clampFileBrowserSearchResultLimit`（目录内搜索取值口）。
- **漏掉的那一处**：`src/stores/runtime/global-search.ts` L388 读设置时**没有夹**，
  直接把持久化字段 `resultLimit` 交给后端。老版本写进去的值、手改过的配置文件、
  别的客户端写进去的值，都能绕过写回侧 ⇒ 这就是批次 72 能跑出 limit=2000 的路。

### 2.3 本批的三处改动

1. **前端取值口夹取**（`src/stores/runtime/global-search.ts`）：新增
   `clampGlobalSearchResultLimit()`，区间 `[10, 500]`，与写回侧同一组常量。
2. **前端合并后按 N 截断**（同一文件）：合并 + 按 score 降序排完之后再
   `slice(0, limit)`。排序语义一个字不改（仍是 score 降序，优先路径命中与索引
   命中在同一次排序里比大小），只是不再多给。
3. **后端硬上限**（`src-tauri/src/global_search/query.rs`）：新增
   `MAX_SERVER_QUERY_LIMIT = 500` 与 `clamp_query_limit()`，在两条命令入口
   （`global_search_query` / `global_search_query_paths`）各夹一次，
   区间 `[1, 500]`。

### 2.4 W-13 旧结论订正

- **旧结论（W-13）**：「服务端硬上限 500」。
- **事实（批次 74 盘上回读）**：`commands.rs::global_search_query` 原样把
  `options.limit` 透传下去，**服务端当时没有任何硬上限**；那个 500 只存在于
  前端的写回夹取里 ⇒ 旧结论是**假结论**。
- **本批之后**：前端取值口夹 `[10,500]`（客户端行为，可被绕过）+ 服务端夹
  `[1,500]`（真正的服务端硬上限）。两层夹取的口径数字都是 500。

## 三、门禁绿线重标定（任务 4）

### 3.1 批次 73 四档实测数据（重标定的依据）

| 样本 | p95LatencyMs | p95ReplyLagMs | maxRafGapMs | 旧判定 |
|---|---|---|---|---|
| C-good | 55 | 24 | 443.6 | INCONCLUSIVE（reply_lag=24;max_raf_gap=443.6） |
| C-bad | 13 | ≤10 | 522.1 | INCONCLUSIVE（max_raf_gap=522.1） |
| D-good | 50 | 12 | 601.7 | INCONCLUSIVE（reply_lag=12;max_raf_gap=601.7） |
| D-bad | 25 | ≤10 | 368.2 | INCONCLUSIVE（max_raf_gap=368.2） |

### 3.2 新判据

| 指标 | 红线 | 绿线 | 说明 |
|---|---|---|---|
| `p95LatencyMs` | ≥1000ms 判红 | <100ms 才算绿 | **主判据** |
| `maxLatencyMs` | ≥30000ms 判红 | — | 保留（只抓真卡死） |
| `p95ReplyLagMs` | — | ≤50ms | 绿线由 10ms 抬到 50ms |
| `maxRafGapMs` | **无** | **无** | 降级为观测值，只写进判定理由 |

依据：
- `maxRafGapMs` 的方向与样本好坏**相反**（好样本 D-good 601.7 反而最差）⇒ 没有
  鉴别力；旧的 200ms 绿线低于本机噪声底（连好样本都过不了）⇒ 旧门禁在本机
  **永远判不出 GREEN**，那是「结构性不可用」，不是「产品变慢了」。
- `p95ReplyLagMs` 旧绿线 10ms 同样低于噪声底（好样本 12ms / 24ms）⇒ 50ms
  在最差好样本之上留一倍余量。

### 3.3 诚实边界（必须写进台账）

重标定后的门禁只能抓**绝对延迟回归**，**不能区分「好夹具 / 坏夹具」** ——
批次 73 的实测里两者 p95 没有差异。夹具正确性由 W-20 那条线单独管。

### 3.4 落点（两个装置都改了）

- `.superpowers/sdd/b73/b73-probe.mjs`：`classify()` 去掉 raf gap 的判红/判绿，
  阈值块重写，报告里的 `thresholds` 结构同步改（`observation.maxRafGapMs`）。
- `.superpowers/sdd/b73/b73-run.ps1`：同名阈值副本（`$RedP95/$RedMax/
  $GreenP95/$GreenReplyLag`）同步重标定，`-Action plan` 输出的 thresholds 同步。

装置自检（`node .superpowers/sdd/b73/b73-probe.mjs --self-test`）通过：
纯 ASCII 保持、good→GREEN、bad→RED、middle→INCONCLUSIVE。

## 四、取证方案（任务 1 / 任务 2）

### 4.1 车辆

- 构建：`pwsh -File .superpowers/sdd/b73/b73-run.ps1 -Action build`
  （内部 `patch-cdp.cjs on` → `npx tauri build --debug --no-bundle` → `patch-cdp.cjs off`，
  产物 `src-tauri\target\debug\alpha-file-manager.exe`，**绝不写 release/**）。
- 复现：`pwsh -File .superpowers/sdd/b73/b73-run.ps1 -Action run-c`
  （C-good / C-bad 各一个**全新隔离根**、私有桌面、CDP 45777）。
- 隔离：`SFM_E2E_DATA_DIR`（**只在 debug 构建生效**，release 编译掉）。
  绝不用 PATH A（覆盖用户真实索引）。

### 4.2 W-20 取证走「落盘 meta.json」，不走 CDP

批次 74 新增的 `describe_staged_index_failure` 把段文件清单 + `meta.json` 前 1200
字符拼进错误消息，而 `last_scan_error` 会落盘到 `<隔离根>/data/global-search/meta.json`
⇒ 直接读隔离根的盘上文件即可拿到段清单，减少 CDP 依赖。

采集脚本：`.superpowers/sdd/b75/b75-extract-w20.mjs`（一次取齐：meta.json 里的
scan 事实 + `last_scan_error` 全文 + 残留 `.index.staging.*/.index.backup.*/
.index.trash.*` 目录的文件清单 + 正式索引目录文件清单 + 日志里的 commit 窗口行）。

### 4.3 W-19 候选②：commit 窗口的落盘日志（新增可观测性）

批次 73 的 C-bad 整段 73.7s 采样里 `sawCommitting` 恒为 false —— 页面侧
`global_search_get_status` 是秒级轮询，commit 窗口常常比轮询间隔还短 ⇒
候选②在页面通道上**永远抓不到**。

批次 75 新增 `CommitWindowLog` 守卫（`src-tauri/src/global_search/scan.rs`）：
commit 窗口开始时记 `started_ms` 与 `indexed_items`，窗口结束（成功、失败、提前
返回都算）时由 `Drop` 打一条

```
[global-search] commit window end: duration_ms=... indexed_items=...
```

日志落在 app-data/logs，与 CDP 通道**完全独立**。这条只加可观测性，
不改成功/失败判定、不改架构。

### 4.4 已知根因面（批次 74 收窄结果，本批要判定的）

- tantivy 0.26.2 的 `SegmentReader::open_with_custom_alive_set` 打开顺序：
  Terms(.term) → Store(.store) → Postings(.idx) → Positions(.pos) →
  FastFields(.fast) → FieldNorms(.fieldnorm)。报错落在 `.fieldnorm` ⇒
  **目录没被整体删除，只有这一个组件文件消失**（`.term/.store/.idx/.fast` 当时都在）。
- `global_search/index.rs::cleanup_orphan_index_dirs()`（L199-218）**无条件删除**
  所有 `.index.staging.*` / `.index.backup.*` / `.index.trash.*` 目录，且
  `global_search_init` 启动时调用它 ⇒ 存在「运行中扫描的 staging 目录被初始化
  清理误删」的竞态假设。
- `merge_index_segments` 在段数 ≤ 4 时直接返回（**已证伪**，不得再据此改代码）。
- 待确认的一环：`tantivy-0.26.2/src/fieldnorm/writer.rs` 的
  `FieldNormsWriter::serialize(...)` 是否内部 close（决定 `.fieldnorm` 的落盘条件）。

## 五、验收口径

- Rust：`cargo test --lib` 全绿（批次 74 基线 1767 passed / 0 failed / 3 ignored）。
- 前端：`npm run check` 全绿（批次 74 基线 343 files / 3694 tests）。
- 沙箱门禁：`RESULT: VALID (0 violations / 20 patterns)`。
- 交付包：`npm run tauri:build`（**不写 release/ 顶层官方包**，落到
  `release/local-builds/`，登记 `release/LOCAL-BUILDS.txt`）。
- 真机：只用打包产物验收；`tauri dev` 的界面结论作废。

## 六、人工验收点（不得自行执行）

- git commit / push / tag、发版、删除或覆盖用户真实数据。
- 批次 74 的 30 项脏改动仍**未提交**，本批新增改动同样不提交。
- 版本号仍 3.24.2：本批**不升版、不发版**。

## 七、本轮工具坑

- 探针 `b73-probe.mjs` 有**纯 ASCII 自检**（`--self-test` 里的
  `probe_source_is_pure_ascii`）⇒ 改这个文件时注释必须用英文，否则自检直接红。
- `vitest --reporter=basic` 在本仓库的 vitest 4.1.10 上不存在（会被当成自定义
  reporter 去加载并失败）⇒ 用默认 reporter。
- bash 安全策略拒绝「切目录 + 写文件」组合 ⇒ cargo 一律用
  `--manifest-path <绝对路径>`。
- 后台构建不许挂 stdout 管道 ⇒ 一律 `.cmd` 内部 `> log 2>&1`。
- 门禁不得与构建/实验并发（批次 73 教训：rustc 内存压力下门禁会静默 exit 1）。

## 八、本批结果（收口回填 · 2026-11-28）

### 8.1 五项任务结论

| # | 事项 | 结论 | 证据 |
|---|------|------|------|
| 1 | W-20 根因定位 | **已定案**：tantivy 受管目录 gc 与段组件写入并发 ⇒ 正在写的 `.fieldnorm` 落在「已登记 `.managed.json`、尚未进入 `meta.json` 存活清单」的窗口被物理删除 ⇒ `remap_and_write` 立刻读回失败 ⇒ 上层 `Failed to open file for read` | `.superpowers/sdd/b75/b75-w20-rootcause.md`（5,818 B）+ `src-tauri/src/global_search/index.rs:1109` 确定性单测（1 passed） |
| 2 | W-19 残留② | **候选②（commit 阶段）基本证伪**：`commit window end: duration_ms=6 indexed_items=30000`，23.5 s 几乎全在 `enumerate_ms=23469`（`index_write_ms=16`）⇒ 瓶颈不在 commit。**候选③（单目录病态条目数）已定性**：单目录 30000 直接子项即可复现 W-20（23.5 s），比嵌套 60000（73.7 s）更快更省 | `src-tauri/src/global_search/scan.rs` 的 `CommitWindowLog` + 批次 73 四档实测 |
| 3 | 口径 B 落地 | **已落地**：前端合并去重后按 score 降序截 N（原来渲染约 2N）；后端入口夹 500；三层口径统一 500 | `src/stores/runtime/global-search.ts:474-476`、`src-tauri/src/global_search/query.rs:375`、单测 1 file / 11 tests passed |
| 4 | 门禁绿线重标定 | **已重标定**：主判据改 `p95LatencyMs`（红 1000 / 绿 100），`p95ReplyLagMs` 绿线 10→50，`maxLatencyMs` 红线 30000 保留，`maxRafGapMs` 降为**观测值**（只记录不判定） | `.superpowers/sdd/b73/b73-probe.mjs` `--self-test` → `ok:true` / `non_ascii_chars=0` |
| 5 | 收口（门禁 + 打包 + 真机 + 台账） | **已完成**：Rust 1772 passed / 0 failed / 3 ignored；前端 343 files / 3697 tests / exit 0；release 包本地打包并登记；真机 DOM 判别测量 **通过**（release 打包产物上的真机 DOM 判别测量）；三份台账已回填 | 见 8.2 / 8.3 / 8.4 |

### 8.2 门禁（盘上回读）

- Rust 全量：`cargo test --manifest-path <abs>/src-tauri/Cargo.toml --lib` = **1772 passed / 0 failed / 3 ignored**（批次 74 基线 1767，**+5** = `query.rs` 4 条 clamp 用例 + `index.rs` 1 条 gc 用例）。
- Rust 定向：`global_search::index::tests::managed_directory_gc_deletes_registered_but_not_living_files` = **1 passed**。
- 前端全量：`npm run check` = **343 files / 3697 tests / exit 0 / 99.65s**；沙箱门禁 `RESULT: VALID (0 violations / 20 patterns)`；日志 `.superpowers/sdd/b75/b75-npm-check.log`（16,392 B / mtime 2026-11-28 00:50:11）。
- 前端定向：`src/stores/runtime/__tests__/global-search.test.ts` = **1 file / 11 tests passed**。
- 探针自检：`node .superpowers/sdd/b73/b73-probe.mjs --self-test` = **`ok:true`**、`non_ascii_chars=0`。

### 8.3 口径 B 真机判别测量（release 包）

- 装置：`.superpowers/sdd/b75/b75-dom-verify3.mjs`（两段式 probe/measure，v3/v4 验收器）+ `b75-dom-accept4.ps1`（v4 runner）+ `b75-dom-candidates.json`（16 个候选词）+ 测量产物 `b75-dom-measure.json`。全部跑在 **release 打包产物**上（非 dev 构建）。
- 判别原理：后端**索引路**与**优先路径路**各自按 `limit` 封顶，旧代码把两路**直接合并**渲染 ⇒ 旧代码渲染约 2N 只在**两路同时命中**时可见 ⇒ 构造「索引路 ≥N 命中 + 优先路径路 ≥1 命中」。索引路饱和词由 probe 选出（`2026` / `2025` / `图片` 各 500 行，best=`2026`），优先路径路用唯一 token 夹具 `C:\Users\Duanyi\afm-b75-fixture-zqxb75fixture`（300 个 `zqxb75fixture-NNN.txt`，收藏路径）。
- 判据（v4 定稿）：① 主查询 `2026` 渲染行数 **恰好 = N(50)**；② 主查询含**优先路径路**贡献的行（`nonIndexRows>0`，证明两路同表）；③ 控制查询 `zqxb75fixture` 行数 >0 且**全部为非索引行**且 ≥1 行含夹具标记（证明优先路径路确实作答）；④ 负控制 `zzq-no-such-token-zzq` 0 行；⑤ `indexedItemCount>0`（索引路在线）。
- 实测（release 打包产物，非 dev 构建）：主查询 `2026`（limit=50）→ **恰好 50 行**（store.resultsLength=50，其中**优先路径路贡献 8 行**、夹具行 0）⇒ 改前会渲染 58 行、改后界面恰好 50 行；控制查询 `zqxb75fixture` → **4 行**（其中非索引行 4、含夹具标记行 2）⇒ 优先路径路确实作答且其行进同一渲染列表；负控制 `zzq-no-such-token-zzq` → **0 行**；`indexedItemCount=1016254`；五项判据 mainRowsExactlyLimit / mainHasPriorityRouteRow / controlPriorityRouteSaturated / negativeNoHits / indexRouteLive **全部为 true**
- **装置迭代与判据订正（诚实说明）**：v2/v3 预设的「控制查询恰好 N 行且全为夹具行」被**证伪** —— 优先路径路对每个收藏路径**只读一层**并按名称相似度阈值（`name_score < min_score` 过滤）筛选，300 个同前缀文件**全部被滤掉**，只有目录名本身命中 ⇒ 控制查询只回 4 行（其中 2 行含夹具标记）。判据据此降级为上述 ③。另 v2 曾把上一轮结果当本轮（release 控制查询根本没到后端，DOM 却报 50 行）⇒ v3 起**每个词先打哨兵词**逼出 0 行以消除陈旧竞态。
- 诚实边界：此测量证明的是**前端渲染条数封顶**（口径 B 的目标），**不**证明 W-20 的真机复现。

### 8.4 交付包

- NSIS 安装器：`src-tauri/target/release/bundle/nsis/Alpha File Manager_3.24.2_x64-setup.exe` = **46237186 B** / sha256 `5627aa3f4cd7323ed7919c88ccdf21ae66f69ef1b86f75c9dfbe915ae4232a83`。
- 主程序：`src-tauri/target/release/alpha-file-manager.exe` = **86213120 B** / sha256 `5624fe6f597eda675d17366bf076584843c1a8edebc39dbbe7a67647d25d8b87`。
- 本地包登记：`release/local-builds/Alpha File Manager_3.24.2_x64-setup.build-20261128-b75.exe` 与 `release/local-builds/Alpha File Manager_3.24.2_x64-setup.exe`（同 sha），`release/LOCAL-BUILDS.txt` 已追加两行 LOCAL_REBUILD。
- **干净性**：`tauri.conf.json` 的 CDP 旗标已回滚（`additionalBrowserArgs` 不存在），干净二进制内 `remote-debugging-port` / `remote-allow-origins` 均 **False**。
- **未动**：`release/` 顶层官方 3.24.2 包（sha256 `0874fce64af3b974599277927ae277f8aec974ac08690bcfe012c8a172472db6` / 46,274,497 B）逐字节未动。

### 8.5 本批未做 / 遗留

- **W-20 真机判别器仍未命中**：机制已定案（源码级 + 确定性单测），但「那一次失败确实被这条 gc 竞态打中」仍是**推断**，真机捕获降级为批次 76 补充证据（阻塞于应用启动自动全量扫描 E:/F:/ 与夹具扫描抢跑）。
- 未升版号（仍 3.24.2）、未 git commit / push / tag、未对外发布。
- `docs/relay.json` 仍为 `status=blocked`，本批**未起链、未改它**。
- 门禁诚实边界：新绿线只能抓**绝对延迟回归**，不能区分好坏夹具。
- **真机验收对真实 profile 的副作用（已核，未污染）**：release 验收实例的启动全量重扫会在真实 profile 下留下 `.index.staging.<ts>.<pid>` 残留（本批 18.5 MB）；**真实索引本体与 `user-settings.json` 均未被改动**（`globalSearch.selectedDriveRoots` 仍是 `["E:/","F:/"]`，全文无 `afm-b75` / `zqxb75` / `Z:/`），runner 的夹具写入只落在隔离根 `C:\Users\Duanyi\afm-b75-dom`。残留目录与家目录夹具需用户手动清理（沙箱只允许工作区内回收）。
