# 批次 83 主体：上游 sigma-file-manager 更新盘点与三档引入建议

- **类型**：盘点批次（**不写产品代码**）
- **日期**：2026-11-28
- **上游快照**：`upstream/main` = `719b2dd3dbe442adc9b10d3355b3df067c4546bd`（2026-11-26）
- **AFM 快照**：HEAD = `d788adf5eab306fa9deae2438b50e249450bd985`（工作树另有批次 74–82 累积未提交改动 42 项）
- **依据**：`docs/handoff-2026-11-22-batch38-onedrive-readonly.md` §六十 第 8 节

---

## 0. 结论摘要

1. 「上次同步以来上游变了什么」= **39 个 commit**（`git log --since=2026-11-11 upstream/main`）。
2. 按 code-only 命中率判定：**6 个已落地**（全是 CI/文档类）、**0 个 60–90% 需人工**、**33 个真落后**。
3. 33 个真落后分三档：

| 档 | commit 数 | commit |
|---|---|---|
| **一档 · 建议直接引入** | 6 | `73014274` `82e15e9d` `01803aeb` `c88a5457` `feaa10a0` `2cfd0d22` |
| **二档 · 需重写移植** | 17 | `19f83a92` `8a67fe82` `420732e4` `c25fcc3c` `fd9dc0a6` `a7e7d05a` `34ca059c` `5bccf209` `a21aab1c` `c8852e74` `440a8b42` `19fa6158` `e6602fcd` `7f7b6e01` `bd28f69f` `5a374462` `f5834c2b` |
| **三档 · 不引入** | 10 | `f0d831bb` `a23df52d` `a54006e0` `702ca782` `4fa62194` `4ab31484` `69c9e633` `2dd2605a` `95dc2bf9` `5b5b45b2` |
| 已落地（无需动作） | 6 | `53f4c16c` `5f5354dc` `a4819776` `44f83b5b` `d0da797f` `719b2dd3` |

4. **三个已坐实的 AFM 现存缺陷**（静态定位到具体代码行，未复现）：
   - **#658 归档解压把多顶层文件夹压平**（`src-tauri/src/archive/extract.rs:135-152`、`:170-177`）
   - **#580 只改大小写的重命名被误判为「重名」**（`src-tauri/src/file_operations.rs:1858`）
   - **#659 文件名里的反斜杠在 Linux/macOS 被当分隔符**（`src/utils/normalize-path.ts:24`）
5. **一处真实安全缺口**：**#654 扩展侧栏页的 iframe 没有 `sandbox` 属性**（`src/modules/extensions/pages/extension-page.vue` 有 iframe/srcdoc、无 sandbox）。
6. **一处「功能写了但没接线」**：**#577 信息面板可见性**——`user-settings.ts` 有 `infoPanel.show` 和 `toggleInfoPanel()`，但**全仓无调用方**；`navigator.vue` 用的是局部 `ref(true)`。
7. **#660 与批次 82 的「失败状态被自动重扫覆盖」不是同一件事**，但同源于同一结构性问题：状态文件是唯一真相源且允许无声覆盖（详见 §4）。

---

## 1. 口径与方法

### 1.1 增量口径：只能按日期切

上游 force-push 重写了历史（`+ a23c0e3c...719b2dd3 main -> upstream/main (forced update)`），旧 tip `a23c0e3c` **不是**新 tip 的祖先 ⇒ `a23c0e3c..719b2dd3` 返回 1456 条，那是两条链的**并集**不是增量 ⇒ 增量只能按**日期切**。

> 旁证：旧链 1424 个 commit、新链 1462 个 commit，**同一批 subject 在新旧链里 sha 几乎全变**（例：`UI: improved external clipboard design (#569)` 旧链 `c65ce05e` / 新链 `4b15fcb2`，committer time 同为 1794381020）。

**#569（`4b15fcb2`）差点被 `--since` 漏掉，已确证为「非新工作」**：它的 committer time 是 `2026-11-11 10:10:20 +0300`，早于 git 认定的 11-11 cutoff，被 `--since=2026-11-11` 过滤掉（`--since=2026-11-10` 才含它）。决定性证据三条：
1. 旧链 `a23c0e3c` 里有**同 committer time、同 subject** 的孪生提交 `c65ce05e`；
2. `merge-base --is-ancestor 4b15fcb2 a23c0e3c` → **非 0**（不在旧链），`… 4b15fcb2 upstream/main` → **0**（在新链）；
3. #569 的 **45 个文件里，28 个非语言包文件在旧链 tip 上与 #569 逐字节相同**，17 处差异**全部是 17 个语言包 JSON**（被后续翻译提交改过）。

⇒ #569 的**代码改动旧链早已包含**，不进本轮清单；**39 个 commit 的窗口是正确的**，无需补审。

### 1.2 判定口径

- ✅ **唯一判定工具**：`node scripts/audit-upstream-port.mjs`
  判据 = 取上游 commit 补丁里的**新增行**（去文件头/空行/纯括号行），逐行到 AFM 对应文件里找；命中率 = 命中新增行 ÷ 新增行总数。
- ❌ **禁用 `git cherry`**：本项目历史是**重写移植不是 cherry-pick**，且上游已 force-push 重写全链 ⇒ cherry 会把上游全判「未移植」。
- ❌ **禁用 GitHub compare 页文件数**：无判别力。
- 分档阈值沿用既有约定：**≥90% ≈ 已落地 / 60–90% 需人工看文件级明细 / <60% ≈ 真落后**。
- **第二口径 code-only（本次新增）**：raw 口径把语言包 JSON / lock 文件 / 文档也算进分母，同一对 fork 天然逐行不一致 ⇒ **结构性稀释**。code-only 剔除 `src/localization/messages/*.json`、`package-lock.json`、`src-tauri/Cargo(.cef).lock`、`public/changelog/**`、`.github/workflows/**`、`README.md`、`CHANGELOG.md` 后再算。
  **实测效果**：6 个已落地 commit 的 raw 只有 0–9%，code 是 100%；raw 口径会把它们全判成「真落后」。
- **工作树口径**：窗口级审计优先读 AFM **工作树**内容（HEAD 未提交的批次 74–82 改动也计入比对），缺失回退 HEAD。

### 1.3 覆盖范围

| 范围 | 口径 | 产物 | 状态 |
|---|---|---|---|
| 39 commit（增量窗口） | raw + code-only 双口径全表 + 每 commit 源码文件级明细 | `.superpowers/sdd/b83/audit-classify.txt`（436 行） | ✅ 完成 |
| 39 commit | 官方脚本定向审计（HEAD / 工作树两版） | `audit-recent-head.txt` / `audit-recent-worktree.txt` | ✅ 完成 |
| 15 个重点候选 | stat + 关键 diff 全文 | `candidate-diffs.txt`（134,679 B / 3955 行） | ✅ 完成 |
| 1459 commit（全量，merge-base `0f723276` 以来） | 官方脚本 | `audit-upstream-port.out.txt` | ⚠️ **官方脚本在本机跑到循环内抛错中止（exit 1），只留下 58 B 头部输出**；不是超时 |
| 1459 commit（全量） | **等价判据的批量化副本** `audit-full-scope.mjs`（批量 `git show` + `git cat-file --batch` + 逐 commit 容错 + 增量落盘）+ **v3 重算** `audit-full-scope-v3.mjs`（不重跑 git，只按修正后的判定规则重算分类） | `audit-full-scope-v3.txt` | ✅ **已完成**：LANDED 569 / REVIEW 151 / BEHIND 739；窗口 39 commit 的 code% 自检 **39/39 一致**；判定口径属**推断**（见 §6 第 3、9 条） |

> 官方脚本与副本**判据完全一致**（同一套新增行抽取与逐行匹配规则、同一份 NOISE 排除列表），差异只在性能与容错。**结论以窗口级 39 commit 的双口径表为准**；全量表（v3 口径）只作存量佐证——1459 个 commit 里有源码变更且 code% < 90% 的共 **890 个**（REVIEW 151 + BEHIND 739），其余 569 个无可移植内容（已落地或只改 CI/文档）。

---

## 2. 第一档 · 建议直接引入（6 个 commit）

> 共同前提：**落点在 AFM 已存在**、改动面小、**与 AFM 自有体系（树侧栏 / 收藏分类 / 远程浏览 / 全局搜索）无冲突**、可独立开批次单独过门禁。

### 2.1 `#658` 归档解压不再压平文件夹 · `73014274` · code 26%
- **理由（真缺陷，已定位到行）**：AFM `src-tauri/src/archive/extract.rs:135-152` 用**首个条目**的首段当 `root_dir`，`:170-177` 对**所有**条目 `strip_prefix(root)`，`root_dir` 一次循环收集后全量套用 ⇒ 压缩包含多个顶层文件夹时目录结构被压平。
- **上游做法**：新增 `shared_root_directory(entries) -> Option<PathBuf>`——只有「所有条目共享同一顶层目录」且「至少有一个嵌套条目」才剥离，否则原样解压；配 3 个测试（`extraction_keeps_folders_when_archive_has_several_top_level_items` / `…_top_level_folders_differ` / `extraction_strips_single_shared_root_folder`）；`archive/mod.rs` 导出、`extensions/archives.rs` 调用点同步。
- **落点**：AFM 三个落点**全在**（`extract.rs` 358 行 / `archive/mod.rs` / `extensions/archives.rs`）。
- **风险**：低。纯 Rust 判定函数 + 3 测试，不碰前端、不碰存储。
- **工作量**：**小**（1 个函数 + 3 测试 + 1 处调用点，半天量级）。

### 2.2 `#659` 文件名里的反斜杠不再被当分隔符 · `82e15e9d` · code 15%
- **理由（真缺陷，已定位到行）**：AFM `src/utils/normalize-path.ts:24` 无条件 `path.replace(/\\/g,'/')`，**没有 `#[cfg(not(windows))]` 分支**（同文件 `:284` 有 `toNativePathSeparators(path, isWindows)`，但 `normalizePath` 本身无条件）⇒ Linux/macOS 上文件名含 `\` 会被误拆。
- **上游做法**：`normalize-path.ts`（+7/-1）+ `file_operations.rs`（+18）+ `utils.rs`（+6）+ 新测试（30 行）。
- **落点**：`normalize-path.ts`（在）、`src-tauri/src/utils.rs`（在，459 行）、`file_operations.rs`（在）；**缺** `src/utils/__tests__/normalize-path.test.ts`（需新建）。
- **风险**：低-中。改的是**路径归一化核心函数**，影响面广 ⇒ 必须补「Windows 路径不受影响 / POSIX 文件名含 `\` 不被拆」的**判别性测试**（好样本 + 坏样本各跑一次）。
- **工作量**：**小**（1 天量级）。

### 2.3 `#577` 记住信息面板可见性 · `01803aeb` · code 16%
- **理由（功能存在但没接线）**：AFM `src/stores/storage/user-settings.ts:150-151` 有 `infoPanel:{show:false,dynamicSize:false}`、`:701-703` 有 `toggleInfoPanel()`，但**全仓唯一引用它的地方就是 user-settings.ts 自身**；`src/modules/navigator/pages/navigator.vue:233-234` 用局部 `const showInfoPanel = ref(true)` / `infoPanelSlideVisible = ref(true)`，`:806-822` 的 `handleToggleInfoPanel` 只改局部 ref，**不读也不写 store** ⇒ 用户关掉面板，下次启动又回来。
- **落点**：`user-settings.ts`（在）、`navigator.vue`（在）；**缺**上游新增的 `src/modules/navigator/components/info-panel/composables/use-info-panel-visibility.ts`（78 行）及其测试（153 行）。
- **AFM 侧更简单的做法**：不必照抄上游 composable，直接把 `navigator.vue` 的局部 ref 换成 store 的 `infoPanel.show`（约 30 行改动）。
- **风险**：低。前端状态接线，不改存储文件格式。
- **工作量**：**小**（1 天量级）。

### 2.4 `#652` 控制哪些信息面板预览自动加载 · `c88a5457` · code 10%
- **理由**：AFM **无** `autoPreviewMaxSizeMb`、**无** `info-panel-preview-gate.ts`、**无** `use-info-panel-preview-gate.ts`；`use-info-panel-layout.ts`（599 行）只管宽度/预览高度/动画 ⇒ 大预览图无条件加载。
- **上游做法**：新增 gate util（33 行）+ composable（90 行）+ 测试（141 行）+ 预览组件接线（82 行）+ 设置 UI（107 行）。
- **落点**：`info-panel-preview.vue`（在）、`src/modules/settings/ui/categories/appearance/info-panel.vue`（在，上游命中 28%）、`user-settings.ts`（在）；缺两个 util/composable。
- **风险**：低。纯前端 + 一个设置项。
- **工作量**：**小-中**（2 天量级）。

### 2.5 `#575` 输入/粘贴的路径展开 `~` · `feaa10a0` · code 20%
- **理由**：AFM **无** `src/utils/expand-leading-tilde.ts`（上游新增 47 行 + 92 行测试）。
- **落点**：AFM **已有** `address-bar-editor-utils.ts`、`address-bar-editor-dialog.vue`、`src/modules/settings/ui/categories/tabs/default-directory.vue` ⇒ 移植落点齐。
- **依赖**：上游 `default-terminal.ts`（#578）也依赖 `expandLeadingTilde` ⇒ 若 #578 要做，**#575 先行**。
- **风险**：低。
- **工作量**：**小**（1 天量级）。

### 2.6 flatpak 托盘图标库在旧 flatpak-builder 下找不到 · `2cfd0d22` · code 0%
- **理由**：上游只改 `flatpak/com.sigma-file-manager.app.yml` **1 文件 2 行**（补托盘图标依赖声明）。AFM **有** `flatpak/` 目录 ⇒ 落点在。
- **风险**：低。只影响 flatpak 构建线，不影响 Windows 发布线。
- **工作量**：**极小**（分钟级）。**价值低但成本同样近乎零 ⇒ 顺手做。**

### 2.7 附：`src/utils/view-filter.ts` 测试补齐（AFM 自有欠账，非上游移植）
- **理由**：AFM **已有** `src/utils/view-filter.ts`（174 行，minimatch）与 `src/types/view-filter.ts`，但 `src/utils/__tests__/view-filter.test.ts` **不存在**（上游在 `#651` 里补了 105 行）⇒ 这是 AFM 自有资产的护栏欠账，**不必等上游**。
- **风险**：低（只加测试）。
- **工作量**：**极小**。

---

## 3. 第二档 · 需重写移植（17 个 commit，分 13 组）

> 共同前提：**价值成立**，但上游落点在 AFM **不存在**或**架构不同**，照抄会破，必须重写。

### 3.1 ★高优先 `#580` 只改大小写的重命名 · `19f83a92` · code 20%
- **理由（真缺陷，已定位到行）**：AFM `src-tauri/src/file_operations.rs:1828-1890` 的 `rename_item` 在 `:1858` 用 `if dest_path.exists()` 直接拒绝 ⇒ Windows 下 `a.txt → A.txt` 被误判为「重名」；另有 `:1580`/`:2036` 另两处 exists 拦截。
- **上游做法**：Rust 侧新增 `names_equal_case_insensitive` / `volume_is_case_insensitive` / `read_directory_names` / `classify_rename_conflict` / `paths_are_same_file` / `case_only_rename_needs_intermediate` / `rename_exclusive` 等判定；前端新增 `rename-conflict.ts`(43) / `rekey-path-map.ts`(23) / `record-renamed-path.ts`(32) / `file-operation-paths.ts`；改动面：`file_operations.rs`(+1134) / `dir_size.rs`(+268) / `dir-sizes.ts`(+146)。
- **落点**：AFM **缺** `src/utils/rename-conflict.ts`、`rekey-path-map.ts`、`src/composables/record-renamed-path.ts`；**缺** `src/modules/navigator/components/navigation-panel/`（上游的目录树那一整套）；AFM 的 `use-file-browser-navigation.ts` / `use-file-browser-selection.ts` / `use-dir-entry-actions.ts` **在**。
- **风险**：**中-高**。前后端大量联动（重命名判定 + 路径映射 + 选中项重键），涉及 `file_operations.rs` 大改；必须覆盖「同盘大小写改写 / 跨盘 / 同名冲突 / 目录改名」四条路径。
- **工作量**：**大**（3–5 天量级）。

### 3.2 ★高优先 `#654` 扩展侧栏页沙箱 + 限制嵌入网络访问 · `8a67fe82` · code 0%
- **理由（真实安全缺口）**：AFM `src/modules/extensions/pages/extension-page.vue` 有 `iframe`/`srcdoc` 但**没有 `sandbox` 属性**（`extension-embed.vue` 有 sandbox + CSP，侧栏页这条路径没有）；AFM **无** `src/modules/extensions/runtime/extension-frame-policy.ts`。
- **上游做法**：新增 `extension-frame-policy.ts`（55 行，含 `EXTENSION_PAGE_CSP`（`default-src 'none'`、`connect-src 'none'`）、`EXTENSION_PAGE_SANDBOX='allow-scripts'`、`REMOTE_PAGE_SANDBOX='allow-scripts allow-same-origin allow-forms'`、`isAllowedRemotePageUrl`（拒绝 `.localhost` 与 app origin））+ `extension-page.vue`(+54) + `extension-embed.vue`(+12) + `sandboxed-worker.ts`(+2) + 测试（64 行）。
- **风险**：**中**（安全价值最高，但改沙箱策略可能**打断现有扩展**）。AFM 扩展生态与上游不同 ⇒ `isAllowedRemotePageUrl` 的白名单/黑名单要按 AFM 实际扩展来源重定。
- **工作量**：**中**（2–3 天量级，含扩展回归）。

### 3.3 `#660` 启动时从备份恢复损坏的设置/工作区 · `420732e4` · code 20%
- **理由**：AFM `src-tauri/src/startup_storage_bootstrap.rs`（409 行）有 `READY/MISSING/INVALID/ERROR` 状态常量（`:17-20`）与 `load_storage_file` 判定，但**无** `recover_storage_file` / `restore_storage_file_from_backup` / `is_valid_storage_content`；`src-tauri/src/utils.rs`（459 行）**无** `write_file_atomically`（仅 `src-tauri/src/default_file_manager/launcher.rs:42,49` 调 Windows 专用的 `windows_installation::write_file_atomically`）。
- **架构差异（决定性）**：上游是**自研存储层** + Rust 侧原子写；**AFM 的设置/工作区由 `@tauri-apps/plugin-store` 的 `LazyStore` 落盘**（`src/stores/storage/user-settings.ts:7,527,547-548`；`src/stores/storage/workspaces.ts:7,1025,1071-1072`；Rust `src-tauri/src/lib.rs:384` 注册 `tauri_plugin_store::Builder::new().build()`）⇒ **上游的修法不能直接搬**。
- **落点**：AFM 需**先设计**一套「文件被写坏 / 被截断」的检测 + 备份 + 恢复方案（备份文件命名、备份时机、恢复后的用户提示），再落地。
- **风险**：**中-高**。改的是**启动路径 + 存储层**，一旦判错会把用户设置恢复成旧值或默认值 ⇒ 必须先写「坏档夹具」测试（好样本/坏样本各一次）。
- **工作量**：**大**（设计 + 实现，3–5 天量级）。

### 3.4 `#662` 文件操作/归档/翻译 review fixes + **通用文件操作撤销** · `c25fcc3c` · code 13%
- **理由**：AFM 的撤销能力**只覆盖批量重命名**（`src/composables/use-batch-rename.ts` 有 `undo`/`history`）；**无** `src/composables/file-operation-undo.ts`（79 行）、**无** `src/utils/operation-toast.ts`（42 行）、**无** `src/composables/record-moved-paths.ts`（11 行）。上游 v2.3.0 的主功能之一就是**通用文件操作撤销**。
- **上游做法**：`archive/extract.rs`(+525) + 新增 `archive/extract_output.rs`(178) + `file_operations.rs`(+122) + `delete_job.rs`(+98) + `system_clipboard/files.rs`(+59) + 前端新增撤销 composable / 通知 util / `copy-move-jobs.ts` / `delete-jobs.ts` 等。
- **风险**：中。撤销语义（哪些操作可撤销、撤销后如何刷新路径映射）需要按 AFM 的作业模型重定。
- **工作量**：**大**（3–5 天量级）。

### 3.5 `#649` 大目录不再每次刷新都重扫 · `fd9dc0a6` · code 0%
- **理由**：AFM `src/stores/runtime/dir-sizes.ts` 已有 `timeoutMs` / `Partial` / `Timeout` / `useCache` / `invalidate_dir_size_cache` / `clear_dir_size_cache` / `invalidateAll` / `clearLocalCache`，**唯独缺** `quickScanGaveUpPaths` 集合与 `QUICK_SCAN_GAVE_UP_STATUSES = {Partial, Timeout, Error}` ⇒ 快速扫描放弃后仍反复重扫。上游只改 `dir-sizes.ts`(+18) + 测试(30)，**改动极小**。
- **落点**：`dir-sizes.ts`（在）；**缺** `src/stores/runtime/__tests__/dir-sizes.test.ts`。
- **风险**：低-中。缓存语义变化，需确认「放弃后重新进入视野」时的清理时机与 `invalidateAll` / 路径重命名的联动。
- **工作量**：**小**（1–2 天量级）—— 落点几乎齐，只缺逻辑和测试。

### 3.6 `#578` 可选默认终端 + `34ca059c` 单一「在终端中打开」子菜单 · `a7e7d05a` + `34ca059c` · code 5% / 24%
- **理由**：AFM `src-tauri/src/terminal/` 只有 `jsonc.rs / linux.rs / macos.rs / mod.rs / types.rs / windows.rs`，**无 `custom.rs`**；`src/stores/runtime/terminals.ts:12-13` 只有 `icon`/`isDefault` 字段。
- **上游做法**：新增 `src/utils/default-terminal.ts`(245，含 `createDefaultTerminalSettings` / `normalizeTerminalProgram` / `splitTerminalArguments` / `buildCustomTerminalLaunch` / `resolveTerminalLaunch`、`TERMINAL_DIRECTORY_PLACEHOLDER='{directory}'`) + `src-tauri/src/terminal/custom.rs`(527，含 `prepare_custom_terminal_launch` / `start_in_user_session` / `contains_control_character` / `windows_custom_command_line` / `escape_cmd_percent`) + 设置页 `default-terminal.vue`(313) + `terminal/types.rs` 新增 `TerminalErrorCode` 与 `OpenTerminalResult.allow_fallback/errorCode`。
- **风险**：**中-高**。**任意命令执行面**（自定义终端程序 ⇒ 启动用户指定的可执行文件）⇒ 必须做输入校验、白名单策略、参数转义（Windows `%` / 引号）与「文件夹占位符」注入防护；这也是攻击面。
- **工作量**：**大**（4–6 天量级）。
- **依赖**：依赖 §2.5 的 `expandLeadingTilde`。

### 3.7 `#579` + `#650` + `#653` 目录大小三件套 · `5bccf209` + `a21aab1c` + `c8852e74` · code 6% / 12% / 0%
- **理由**：AFM **无** `src-tauri/src/dir_size/` 子目录（只有单文件 `dir_size.rs`）、**无** `src/utils/dir-size-display.ts`、**无** `src/modules/navigator/components/file-browser/composables/use-file-browser-dir-sizes.ts`、**无** `src/modules/dashboard/composables/use-dashboard-item-sizes.ts`。
- **上游体量**：`5bccf209` 改 `dir_size.rs`(+1213) + 新增 `dir_size/tests.rs`(854) + `dir_size/walk.rs`(93) + `dir-sizes.ts`(+291) 等共 2699 行；`a21aab1c` 再改 1895 行（`dir_size/walk.rs` +565、`dir-sizes.ts` +372、`info-panel-properties.vue` +315）；`c8852e74` 改 `dir_size/walk.rs`(+10)。
- **风险**：**中**。三步强耦合（先拆 `dir_size` 模块，再做「先算屏幕上的目录」，再做「walk 未结束就先缓存子目录大小」），中途态不可用。
- **工作量**：**很大**（1–2 周量级）。

### 3.8 `#656` 文件操作 / 目录监听 / LAN 分享 review fixes · `440a8b42` · code 27%
- **理由**：上游 30 文件 1456 行，`file_operations.rs`(+1313)、`dir_watcher.rs`(+447)、`lan_share/handlers.rs`(+131)、`app_updater.rs`(+27)、`delete_job.rs`(+6)、`extensions/misc.rs`(+30)、`utils.rs`(+23)、前端 `file-browser-conflict-dialog.vue`(+18)、`file-browser-grid-card.vue`(+8)。
- **落点**：上述文件 AFM **基本都在**（`lan_share/`、`dir_watcher.rs`、`delete_job.rs` 存在）。
- **风险**：中。改动面大但都是「修 bug」性质，需逐条判断 AFM 是否已用别的方式修过。
- **工作量**：**大**（3–5 天量级）。

### 3.9 `#655` pre-release review fixes · `19fa6158` · code 6%
- **理由**：上游 7 文件 107 行：`app_updater.rs`(+38)、`file_operations.rs`(+4)、`app_dirs.rs`(+1)、`extensions/pages/extension-page.vue`(+10) + 测试(+32)。
- **风险**：中。内容分散，需逐条判断适用性；与 #654、#662 有重叠。
- **工作量**：**小-中**（1–2 天量级，逐条过）。

### 3.10 `#661` WebKit 合成关闭时跳过主题过渡 · `e6602fcd` · code 24%
- **理由**：AFM **无** `src-tauri/src/webview_compositing.rs`（上游新增 31 行）；`src/stores/runtime/platform.ts`(+6) 与 `user-settings.ts`(+2) 有部分落点。
- **风险**：低。平台能力探测 + 条件分支；AFM 走 WebView2，**该 bug 的触发条件在 Windows 上不成立** ⇒ 价值主要是「跨平台一致性」。
- **工作量**：**小**（1 天量级）。

### 3.11 拖拽后「抓取」光标卡住不消失 · `7f7b6e01` · code 0%
- **理由**：上游改 3 文件 28 行：新增 `src/utils/smooth-dnd-cursor.ts`(21) + `tab-draggable.vue`(+5) + `file-browser-list-columns-editor.vue`(+2)。AFM **无** `smooth-dnd-cursor.ts`；`src/modules/tab-bar/tab-draggable/tab-draggable.vue` **在**。
- **风险**：中。修的是「拖拽结束后光标仍显示抓取态」这一类交互瑕疵，AFM 是否有同样问题需在真机上确认。
- **工作量**：**小-中**（1 天量级）。

### 3.12 导航面板键盘导航 / 切换面板保留行 · `bd28f69f` + `5a374462` · code 10% / 0%
- **理由**：AFM **无** `src/modules/navigator/components/navigation-panel/`（上游整套新建，444 行）、**无** `nearest-rect.ts`、**无** `navigator-pane-switch.ts`；`src/modules/navigator/utils/blur-focused-dir-entry.ts`、`src/stores/runtime/shortcuts.ts`（上游命中 77%）、`use-file-browser*.ts` **在**。
- **风险**：**中-高**。上游的「导航面板」是它自己的信息架构；AFM 有**自有的树侧栏**（`src/modules/nav-sidebar/`）⇒ 直接搬会与 AFM 的导航体系打架，需要先决定「AFM 要不要第二套面板」。
- **工作量**：**中-大**（3–5 天量级，且含产品决策）。

### 3.13 通知显示受影响路径 · `f5834c2b` · code 11%
- **理由**：AFM **无** `src/utils/shorten-path.ts`(43) / `src/utils/operation-toast.ts`(7) / `src/composables/file-operation-undo.ts`(4)；`src/components/ui/toaster/toast-static.vue` **在**（上游命中 30%）。
- **依赖**：**必须与 #662 同批做**（`operation-toast.ts` / `file-operation-undo.ts` 是 #662 引入的基建，单独做会造出半套）。
- **风险**：中。路径缩短规则要按 AFM 的显示约定（驱动器、UNC、相对路径）重定。
- **工作量**：**小**（并入 #662 后 1 天量级）。

---

## 4. 第三档 · 不引入（10 个 commit，分 8 组）

| commit | 主题 | 不引入理由 | 风险 |
|---|---|---|---|
| `69c9e633` | tabs 分段式 rail + 文件夹图标 + 分屏分隔条 | **与 AFM 自有体系冲突**：AFM 有自己的 `src/modules/tab-bar/`、`src/modules/nav-sidebar/`、`src/modules/dashboard/`。上游这套 rail 是它整套信息架构的一部分，单独搬进来只得到「半套」。沿用 AGENTS.md §2.2 既有结论 | 引入会让标签栏变成两套并存 |
| `2dd2605a` | 分屏分隔线与菱形在任何缩放下对齐 | 依赖 `69c9e633` 的分隔线/菱形元素；AFM `src/modules/tab-bar/tab/tab.vue` **没有** `tab__divider`/`mask`/`diamond` ⇒ 没有可对齐的对象 | 单独做无意义 |
| `95dc2bf9` | 分屏标签分离并滚动到可视区 | 同上，依赖上游 tab 重设计 | 同上 |
| `702ca782` | 文件夹卡片重设计（#648） | 与 AFM 自己的卡片/网格实现冲突（AFM 有 `file-browser-grid-card.vue`，上游命中仅 11%）；属于上游视觉风格，不是能力 | 视觉割裂 |
| `f0d831bb` | Windows portable 构建目标 | 上游 43 文件 1669 行（新增 `tauri.portable.conf.json`、`.signpath/artifact-configurations/windows-signed-portable.xml`）；**AFM 没有 `portable` 目标**（`src-tauri/tauri.conf.json` 无该字段），AFM 的发布形态是**安装器 + 官方资产**，`release/` 顶层资产与签名体系另有约定 | 会破坏既有发布/签名流水线 |
| `a23df52d` | Linux Chromium AppImage + CEF（#571） | 37 文件 **16,745 行**（新增 `Cargo.cef.lock` 9382 行、`cef_launch.rs` 316 行、`appimage/anylinux/*`）；AFM 无 `src-tauri/appimage/`、无 `tauri.cef.conf.json` ⇒ 需引入整个 CEF 运行时分支 | 体量与维护成本远超收益；AFM 主力是 Windows |
| `a54006e0` | 依赖安全补丁（#581） | 只有 `package.json` 1 行 + Cargo.lock ⇒ 是**版本号变更**，不是能力变更 | 无 |
| `4ab31484` | 2.3.0 依赖更新（#651） | 依赖升级必须走 **AFM 自己的流程**（Rust 工具链钉 1.90.0、单独门禁），不能夹在上游盘点里带过。上游同 commit 里的 `view-filter` 测试已单列到 §2.7 | 夹带升级会把不相关风险混进功能批次 |
| `4fa62194` | Rust 编译警告（#582） | 5 文件 7 行，改的是**上游自己的代码**（`process_runner.rs` 100% 命中说明 AFM 已有等价文件），AFM 侧无对应警告 | 无 |
| `5b5b45b2` | v2.3.0 版本号 | 4 处版本号（`package.json` / 3 个 `Cargo.toml`）⇒ 版本体系不同（AFM 3.24.2），由 AFM 发版流程独占 | 无 |

> **已落地（6 个，无需动作）**：`53f4c16c`(CI Node 24)、`5f5354dc`(中文翻译)、`a4819776`(changelog)、`44f83b5b`/`d0da797f`/`719b2dd3`(README 安装说明)。

---

## 5. `#660` 与批次 82「失败状态被自动重扫覆盖」的关系

**结论：不是同一件事，但同源于同一个结构性问题。**

| | 上游 `#660`（`420732e4`） | 批次 82 新登记「失败状态被自动重扫覆盖」 |
|---|---|---|
| 触发时机 | **进程启动时**读存储文件，发现内容损坏/非法 | **运行期**下一次扫描把上一次失败的状态覆盖掉 |
| 数据对象 | **设置 / 工作区**（`settings.json`、`workspaces.json`） | **扫描状态**（`status.json` 的 `last_scan_outcome`） |
| 上游修法 | 原子写 + 备份后缀 + `is_valid_storage_content` + `restore_storage_file_from_backup` + `recover_storage_file`，前端加 `startup-storage-recovery-notice.ts` | — |

**共同点**：两者都把「状态文件」当成**唯一真相源**，且**允许被无声覆盖**。上游 #660 的注释原文就是这个意思——「store plugin 就地写文件，写坏会被替换成默认值，崩溃即丢全部数据」⇒ 修法是「备份每个能加载的文件，加载不了的就恢复」。批次 82 是同一类问题的另一个面：**失败证据被后续正常写入抹掉**。

**对 AFM 的实际影响**：
1. **#660 不能直接搬**。AFM 的设置/工作区由 `@tauri-apps/plugin-store` 的 `LazyStore` 落盘，不是上游那种自研存储层 ⇒ 必须按插件存储的实际形态重做（备份时机、备份文件名、合法性判据、恢复后的用户提示都要重新设计）。见 §3.3。
2. **批次 82 的状态覆盖问题不必等 #660**。它是扫描状态写入路径的问题，可以单独修；修的时候**建议按 #660 的思路做**（写入前校验 / 原子写 / 保留上一次失败证据），这样将来做 #660 时不需要返工。
3. **优先级判断**：#660 的收益是「崩溃后不丢全部设置」，属**韧性**；批次 82 的收益是「失败可被观测」，属**可诊断性**。后者更便宜，可先做。

---

## 6. 诚实边界（未验证 / 不确定项）

1. 本批**未改任何产品代码**；全部结论来自**静态审计 + 源码实读**。
2. **没有一条结论经过真机复现或装机验证**。§2.1 / §2.2 / §3.1 三处「真缺陷」是**定位到具体代码行**的静态判断，不是运行期复现。
3. **官方全量审计脚本 `scripts/audit-upstream-port.mjs` 在本机跑到循环内抛错中止（exit 1）**，只留下 58 B 头部输出（`merge-base = 0f723276` / `upstream commits not in AFM = 1459`）。全量覆盖改由**等价判据的批量化副本** `audit-full-scope.mjs` 补跑——判据一致、批量化实现，但**不是同一个脚本**，属**推断**。副本 v1 曾产出**自相矛盾**的数字（LANDED=0 / BEHIND=1458，与窗口审计的 6 个已落地冲突），已定位为两处实现缺陷（① `git cat-file --batch` 对 `missing` 行无 size 字段，用 `Number(undefined)=NaN` 推进游标导致整个流错位、所有文件内容读空；② 批量 `git show` 用 `'@@@'` 切分补丁正文导致 commit 边界切错）；v2 修复后跑完 1459 commit 的完整产物，但内置自检报 **6/39 不一致**，逐项核对后定位为**唯一成因是退化情形**（只改 CI/文档/语言包的 commit 没有源码文件，v2 记 code%=0% 判 BEHIND，而窗口审计按「无可移植内容 = 已落地」记 100%）。**结论一律以窗口级 39 commit 的双口径表为准。**
4. **code-only 是本次新增的第二口径**，raw 口径存在结构性稀释（实测 6 个已落地 commit 的 raw 为 0–9%、code 为 100%）。分档阈值 90/60 沿用既有约定，**不是本批新定标**。
5. §3.6（#578 自定义终端）引入的是**任意命令执行面**，上游方案的威胁模型未随代码一并移植 ⇒ 必须按 AFM 自己做输入校验与转义，**不能照抄**。
6. §3.12 涉及**产品决策**（AFM 要不要第二套导航面板），不是纯技术判断。
7. §4 的「不引入」是**针对本次盘点时点**的判断，不是永久结论。若 AFM 未来改目录大小实现或标签栏架构，§4 中部分条目需重新评估。
8. **本批未打包 exe**、未升版号（仍 3.24.2）、未 commit / push / tag、未对外发布、`docs/relay.json` 未改（`status=blocked`）、`release/` 顶层官方资产未动。

---

## 7. 证据路径

| 路径 | 内容 |
|---|---|
| `.superpowers/sdd/b83/upstream-since-2026-11-11.txt` | 39 个 commit 清单（增量窗口真源） |
| `.superpowers/sdd/b83/audit-classify.txt` | **39 commit raw% vs code% 对照表 + 分档统计 + 每 commit 源码文件级明细**（436 行） |
| `.superpowers/sdd/b83/audit-recent-head.txt` / `audit-recent-worktree.txt` | 官方脚本定向审计全表（HEAD / 工作树两版口径） |
| `.superpowers/sdd/b83/candidate-diffs.txt` | 15 个重点候选的 stat + 关键 diff 全文（134,679 B / 3955 行） |
| `.superpowers/sdd/b83/audit-full-scope.txt` | 全量 1459 commit 的逐 commit 完成度 + 逐文件明细（等价判据批量化副本 v2 产物，554,472 B） |
| `.superpowers/sdd/b83/audit-full-scope-v3.txt` | **全量覆盖的唯一可引用产物（v3 判定）**：LANDED 569 / REVIEW 151 / BEHIND 739；窗口自检 39/39 一致；含 272 条判定迁移明细 |
| `.superpowers/sdd/b83/audit-full-scope-v3.mjs` | v3 重算脚本（修正「无源码变更 ⇒ 100%」退化判定，不重跑 git） |
| `.superpowers/sdd/b83/probe-round13.txt` | **#569 归属决定性证据**（孪生提交 + blob 逐文件比对） |
| `.superpowers/sdd/b83/probe-round11.txt` | 新旧链 ancestry / 共同祖先 / 窗口计数 |
| `.superpowers/sdd/b83/probe-round3.txt` ~ `probe-round8.txt` | AFM 侧能力/落点存在性逐项核实 |
| `.superpowers/sdd/b83/afm-capability-probe.txt` | AFM A–O 组能力探测（1446 源文件） |
| `.superpowers/sdd/b83/upstream-CHANGELOG.md` | 上游 v2.3.0 CHANGELOG（61,717 B） |
| `.superpowers/sdd/b83/ledger-60.md` / `ledger-open-items-row.md` | 本批依据的台账原文提取 |

---

## 8. 建议的引入批次顺序（**另开批次，每批单独过门禁**）

| 批次 | 内容 | 理由 |
|---|---|---|
| **84** | `#658` + `#659` | 两个已坐实的真缺陷，纯 Rust / 小改，无架构影响，最快见效 |
| **85** | `#577` + `#652` + `#575` | 三个纯前端小功能，落点齐、互不冲突 |
| **86** | `#654` 扩展沙箱 | 安全价值最高，但需审计扩展加载链路 + 扩展回归 |
| **87** | `#580` 大小写重命名 | 前后端联动大，需要设计期 |
| **88** | `#649` 停止重复重扫 **+ 批次 82 的状态覆盖修复** | 两者共用「状态写入要可观测」的设计，一并做 |
| **89** | `#662` 通用文件操作撤销 **+ `f5834c2b` 通知显示路径** | 后者依赖前者的基建，必须同批 |
| **90** | `#660` 设置/工作区损坏恢复 | 需先设计 AFM 版存储恢复方案 + 坏档夹具 |
| **91** | `#579` / `#650` / `#653` 目录大小三件套 | 大重构，最后做 |
| **92** | `#578` 默认终端 + `34ca059c` | 含命令执行面，需威胁建模后再排期 |

> 每个批次都要：**单独开批次号 → 单独过门禁 → 单独出 handoff**。本盘点批次**不写产品代码**。

9. **全量覆盖（v3）已完成，但判定属「推断」级**：v3 脚本 `audit-full-scope-v3.mjs` **不重跑 git、不重新测量**，只用已落盘的逐文件明细按修正后的判定规则重算分类。结果：890 个**源码类** commit 的 code% **逐个复现 v2 测量（0 差异）**，窗口 39 commit **自检 39/39 一致**，重分类得 **LANDED 569 / REVIEW 151 / BEHIND 739**（272 个「无源码变更」的 commit 由 BEHIND 改判 LANDED）。**仍未交叉验证的部分**：2021–2026 年的老 commit 未逐个与独立审计对拍，其测量值沿用同一套机制，属推断。**对 §2/§3/§4 三档清单无影响**——那些结论只依赖窗口级 39 commit 的双口径表。
