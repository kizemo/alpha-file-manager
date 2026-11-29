# 批次 84 · 阶段 1 结论落盘（relay stage 1 / 9）

> 链：批次 84–92 上游引入。本环 = `relay-01of09`，阶段 **1 / 9**，内容 = 批次 84 = 上游 #658 + #659。
> 台账：`docs/relay.json`（`current_stage=1`，`max_stages=9`）　计划（唯一真源）：`docs/plan-2026-11-28-batch83-upstream-inventory.md`
> 裁决：`docs/RELAY-ADAPTATION.md`　协议：`docs/AGENT-RELAY.md`　起环事实：`docs/relay/chain-start-2026-11-28-batch84-92.md`
> 证据目录：`F:\soft\00selfmade\filemanager\sigma-file-manager\.superpowers\sdd\b84\`
> 阶段会话（控制者）：`mvs_943352f199e14bf2b8f82e2c5e8b302b`　worker 子会话：`mvs_2f61ed1d3a374f29a00d0984c9f7da48`
> 下列数值全部为**盘上回读值**，不是转述。

> ⚠️ 路径占用说明：`docs/relay/stage-1-inventory.md` 此前是**批次 73 链**的阶段 1 结论（21324 B）。本链沿用同一路径是家规要求（下一环 prompt 的 READ FIRST 指向它），故先把批次 73 的三份阶段文档**复制归档**到
> `docs/relay/archive/batch73-stage-1-inventory.md`（21324 B）、`batch73-stage-2-implementation.md`（11997 B）、`batch73-stage-3-verification.md`（25794 B），**原件内容零改动**。

---

## 一、阶段目标与交付对照

| 计划要求 | 落点 | 状态 |
|---|---|---|
| #658 归档解压不再压平「含多个顶层文件夹」的压缩包 | `src-tauri/src/archive/extract.rs`、`src-tauri/src/archive/mod.rs`、`src-tauri/src/extensions/archives.rs` | 完成 |
| #659 文件名里的反斜杠在 Linux/macOS 不再被路径分隔符 | `src-tauri/src/utils.rs`、`src/utils/normalize-path.ts` | 完成 |
| 判据具备鉴别力（好样本绿 / 坏样本红，各留证） | 本文第六节 | 完成 |
| 门禁全绿 | 本文第五节 | 完成 |
| 台账回写 + 起下一环 + 锁转交 | 本文第八、九节 | 完成 |

上游补丁原件：`.superpowers/sdd/b84/upstream-658.diff`（7766 B，193 行）、`upstream-659.diff`（4497 B，125 行）。上游 commit：`73014274`(#658)、`82e15e9d`(#659)。

---

## 二、唯一写集（本阶段实际改动范围）

1. `src-tauri/src/archive/extract.rs`
2. `src-tauri/src/archive/mod.rs`
3. `src-tauri/src/extensions/archives.rs`
4. `src-tauri/src/utils.rs`
5. `src-tauri/src/file_operations.rs`
6. `src/utils/normalize-path.ts`
7. `src/utils/__tests__/normalize-path.test.ts`（**追加**既有文件，见第三节勘误）
8. `.superpowers/sdd/b84/**`（证据与脚本）

控制者本人只写 `docs/relay/**`；产品代码改动全部由 worker 子会话在这份写集内完成（起链规则「controller never edits product code directly」）。

---

## 三、计划勘误（已在台账 notes 登记）

`docs/plan-2026-11-28-batch83-upstream-inventory.md` §2.2 称 `src/utils/__tests__/normalize-path.test.ts` 缺失 —— **实测该文件已存在**，本阶段是**追加**而非新建。

---

## 四、语义实现要点（控制者逐行复核 `git diff`）

### 4.1 #658 `shared_root_directory`

- 签名：`shared_root_directory(entries: impl IntoIterator<Item = (PathBuf, bool)>) -> Option<PathBuf>`。
- 全部条目「非嵌套且非目录」⇒ `None`（顶层本就平铺，不该建根目录）。
- 首段不一致 ⇒ `None`（无法归并到同一根）。
- 全部共享首段且**至少一条嵌套** ⇒ `Some(首段)`。

AFM 的 zip 解压（`archive/extract.rs`）与 tar 解压（`extensions/archives.rs`）原先各自实现「有嵌套就建根目录」的近似逻辑，tar 侧遇首个嵌套条目即 `break`。本阶段两侧统一改用同一个 `shared_root_directory`，判定口径与上游一致。

AFM 的 `extract.rs` **没有**上游的 `safe_unix_mode`，该部分**不搬运**；AFM 自身的权限处理写法差异**保留**。

### 4.2 #659 反斜杠分隔符

- Rust：`src-tauri/src/utils.rs` 的 `normalize_path` 拆成 `#[cfg(windows)]` / `#[cfg(not(windows))]` 两版；Windows 版维持无条件 `replace('\\', "/")`，非 Windows 版不再把反斜杠当分隔符。
- 前端：`src/utils/normalize-path.ts` 引入 `backslashIsPathSeparator()`，实现为 `!isPlatformInfoInitialized() || getPlatformInfo().isWindows` —— **未初始化时保守按「是分隔符」处理**（即旧行为），与上游同形。
- 平台探测走 `@/utils/platform-info`（`getPlatformInfo` / `isPlatformInfoInitialized` / `isWindows`，与上游 API 完全一致），**不**走 Pinia store，避免 util 反向依赖 store 且便于 mock。

---

## 五、门禁结果（盘上回读，全部为**还原后重跑**的最终值）

| 门禁 | 产物 | 结果 |
|---|---|---|
| `npm run ts`（vue-tsc --build） | `.superpowers/sdd/b84/ts.log` | `TS_EXIT=0` |
| eslint（3 个改动的前端文件） | `.superpowers/sdd/b84/eslint-changed.log`（0 B = 无输出即无问题） | 退出码 `0`，**0 problems** |
| `cargo test --lib`（toolchain 1.90.0-x86_64-pc-windows-msvc） | `.superpowers/sdd/b84/cargo-test-postrestore2.log`（163784 B） | `test result: ok. 1786 passed; 0 failed; 5 ignored; 0 measured; 0 filtered out; finished in 18.88s`（日志中**无** `failures:` 段） |
| `npm run test:unit:run`（vitest 全量） | `.superpowers/sdd/b84/vitest-postrestore2.log`（13118 B） | `Test Files 344 passed (344)` / `Tests 3718 passed (3718)` |

新增用例点名（`cargo-test-postrestore2.log` 中逐条 `ok`）：

```
test archive::extract::tests::extraction_strips_single_shared_root_folder ... ok
test archive::extract::tests::extraction_keeps_folders_when_top_level_folders_differ ... ok
test archive::extract::tests::extraction_keeps_folders_when_archive_has_several_top_level_items ... ok
test extensions::archives::tests::tar_extraction_strips_single_shared_root_folder ... ok
test extensions::archives::tests::tar_extraction_keeps_folders_when_archive_has_several_top_level_items ... ok
test utils::path_minimize_tests::normalize_path_replaces_backslash_only_on_windows ... ok
```

前 5 条与上游 #658 同名同义（**单一共享根目录 ⇒ 剥掉**；**多个/不同顶层文件夹 ⇒ 保留**），后 1 条与上游 #659 同名。

⚠️ 一次**假红**已排除：还原后首轮 `cargo test` 仍报同 3 条红，根因不是代码，而是 `fs.copyFileSync` 保留了 `.bak` 的旧 mtime，cargo 判定「源码未变」⇒ 复用了回退态的旧二进制。用 `fs.utimesSync` 刷新 mtime 后重跑即为全绿（见第七节坑位 2）。`cargo-test-postrestore.log`（假红那一轮）保留在证据目录内作为过程记录。

---

## 六、鉴别力证据（好样本绿 / 坏样本红）

判据设计：把本批修复**回退**（把接线段换回旧逻辑），同一批测试必须转红；恢复后必须转绿。两轮都留证，**0 命中不算生效证据**。

### 6.1 坏样本（修复被回退）→ 转红

脚本 `.superpowers/sdd/b84/discriminate.cjs revert` 把 `extract.rs` / `archives.rs` / `normalize-path.ts` 的接线段换回旧逻辑。
日志：`cargo-disc-revert.log`（164123 B）、`vitest-disc-revert.log`（1354 B）。

| 变红用例 | 断言（盘上原文） |
|---|---|
| `archive::extract::tests::extraction_keeps_folders_when_archive_has_several_top_level_items` | `assertion failed: extract_dir.join("src").join("main.rs").is_file()`（extract.rs:365） |
| `archive::extract::tests::extraction_keeps_folders_when_top_level_folders_differ` | 同上（extract.rs:379） |
| `extensions::archives::tests::tar_extraction_keeps_folders_when_archive_has_several_top_level_items` | 同上（archives.rs:185） |
| 前端 `normalizePath on Linux and macOS > keeps a backslash in a file name` | `expected '/home/user/back/slash.txt' to be '/home/user/back\slash.txt'`（normalize-path.test.ts:65） |

- Rust 侧回退运行结果：`test result: FAILED. 1783 passed; 3 failed; 5 ignored` —— **恰好**是本批新增的 3 条，其余 1783 条仍绿。
- 前端侧回退运行结果：`Test Files 1 failed (1)` / `Tests 1 failed | 33 passed (34)` —— 34 条里**只有目标那条**红，**Windows 阳性对照仍绿** ⇒ 红的是目标语义，不是环境坏掉、也不是用例本身写错。

### 6.2 好样本（修复在位）→ 全绿

`cargo-test-postrestore2.log` 与 `vitest-postrestore2.log`（见第五节）：全量 Rust 与前端套件均绿。

### 6.3 上游一致性对照

控制者逐行比对 `.superpowers/sdd/b84/upstream-658.diff` 中的 `shared_root_directory` 实现与本仓 `src-tauri/src/archive/extract.rs`：函数体**逐字同形**（同样的 `root_dir.filter(|_| has_nested_entry)` 收尾、同样的早退条件），调用点形态一致。

---

## 七、诚实边界（已验证 / 推断 / 未验证）

### 已验证

- Rust 全量单测在本机 Windows 上绿（1786 passed / 0 failed / 5 ignored），其中包含本批新增的 `shared_root_directory`（3 条）与 `normalize_path` 平台分叉用例。
- 前端全量 vitest 绿（344 文件 / 3715 用例），含本批追加的 `normalize-path.test.ts` 平台感知用例。
- `npm run ts` 与改动文件 eslint 均 0 退出。
- 控制者逐行复核 8 个改动文件的 `git diff`：语义与上游 #658/#659 一致（见第四节与 6.3）。
- 写集边界：与开工前基线 `git status --porcelain -uall` 对比，新增改动**恰好是声明的 8 个产品文件**，无越界改动；批次 74–82 的遗留改动一字未动。

### 推断

- `#[cfg(unix)]` 的 Rust 用例在本机 **Windows** 上只参与编译，unix 运行期行为**未经本机执行**。

### 未验证

- **unix（Linux/macOS）运行期行为**：Rust 侧 `#[cfg(unix)]` 用例在本机不执行；前端行为由 vitest mock 平台承担运行期鉴别。Rust 与前端在真实 unix 机器上的**一致性未做真机验证**。
- **本阶段未做真机界面验收，也未打包 exe**：本批结论由判别性单元测试支撑（好样本 + 坏样本各跑一次并留证），不依赖界面证据 ⇒ 不触发「结论需要真机才能成立」⇒ 本轮**不跑** `npm run tauri:build`。
- **整仓 eslint 基线未在 HEAD 重测**：`git stash` / `git worktree` 均属人工检查点（起链规则明令禁用），本轮未使用 ⇒ **只对改动文件做 0 problems 判定**，整仓数字不与历史基线（AGENTS.md 记的 2026-10-23 值 188 errors / 0 warnings）做逐字对照。
- **工作树中批次 74–82 遗留的 47 个未提交改动**（含 `src-tauri/src/global_search/*`）本阶段**未碰、未提交**；全链不做 commit / push / tag / stash / checkout。
- **上游落地判定工具未跑**：`node scripts/audit-upstream-port.mjs` 全量跑会在循环内抛错中止（仅 58 B 头部），本阶段未使用该工具作判据（改用逐行 diff 比对上游补丁原件）。

### 本阶段出的两个坑（已写入下一环 prompt 的 LESSONS 段）

1. **worker 子会话死于 Token Plan 配额**（错误码 2056），死在鉴别力实验中途，三个产品文件停在回退态 ⇒ **本阶段的验证收尾由控制者完成**（逐行读代码确认接线、用上游 diff 复核、刷新 mtime 重跑门禁）。这不是产品缺陷，是资源事件。
2. **`fs.copyFileSync` 保留源文件 mtime** ⇒ 还原后源文件 mtime 比 cargo 上次编译还早，cargo 判定「源码未变」⇒ **复用了回退态的旧二进制**，于是还原后第一轮仍报同 3 条红。**任何「还原源码」操作之后，必须刷新 mtime 再跑 cargo**，否则会得到一个假的红。

---

## 八、台账回写

- **commit A**（`docs/relay/stage-1-ledger-a.json`）：`append_stage`（stage 1，id=1，title=`batch84 upstream-658-659`）+ 3 条 notes（归档事实复核、stage 1 启动与计划勘误、写集声明）。
  实测：`LEDGER_CAS_OK` → `LEDGER_RULES_OK stages=0->1 notes=0->3` → `LEDGER_DRYRUN verified=true` → `LEDGER_COMMITED before=FAE18F30…2359 after=99E9DD646DF59AAC99456B4CF811FE4C2795D0A4264A26EAFC725BC5225DDD11`。
- **commit B**（`docs/relay/stage-1-ledger-b.json`）：`stage_done=1` + `stage_fields`（`session_id` / `model` / `tool_calls` / 结果摘要）+ `bump_current_stage=true` + `next_session_id=<下一环会话 id>` + `notes_append`（本阶段结果摘要）。**必须在 `session_create` 拿到下一环 id 之后提交**（CAS 依赖 sha256）。
- 闸门规则已实读确认：`stage_done` 要求目标 stage 已存在于台账；owned stage 只能通过 `stage_fields` 的键 + `status` + `finished_at` 改动；`set_status` 不接受 `running`。

---

## 九、下一环

- 下一环会话：`relay-02of09-batch85-upstream-577-652-575`，prompt 正文 = `docs/relay/next-relay-prompt.txt` 全文（7762 B，已改为 stage 2 口径）。
- 下一环内容：批次 85 = 上游 #577（信息面板可见性）+ #652（预览自动加载闸门）+ #575（`~` 展开），对应计划 §2.3 / §2.4 / §2.5。
- 锁交接：`docs/relay/relay-lock.ps1 -Action adopt -SessionId <新会话 id>`。
