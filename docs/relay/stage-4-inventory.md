# 批次 87（上游 #580）阶段结论文档

> 接力链 stage 4 / batch 87。承接 `docs/relay/stage-3-inventory.md`。
> 结论落点：`docs/relay/stage-4-inventory.md`；证据目录：`.superpowers/sdd/b87/`。
> 本文档中的所有数字均从盘上产物回读，不从提示词或压缩摘要抄写。

---

## 1. 背景与目标

### 1.1 要解决的缺陷

AFM 在**重命名**时用「目标路径已存在」来判定重名。Windows 的文件系统大小写不敏感，
于是 `notes.txt → Notes.txt`（只改大小写）会被误判成「已经有同名文件了」而**拒绝改名**。

真身定位：`src-tauri/src/file_operations.rs` 的重命名分支里用 `dest_path.exists()` 拒绝重名。
同样的 `exists()` 语义在 `move_items_impl`（移动）与 `create_item`（新建）里也各有一处，
但那两处**不是**「只改大小写改名」，本批次**刻意不动**（见 §6.4）。

### 1.2 上游取证

| 项目 | 值 |
| --- | --- |
| 上游 commit | `19f83a922afd614b612740e7126328cb927b2525` |
| 标题 | Fix: allow renaming files and folders by letter case (#580) |
| 作者 / 日期 | Aleksey Hoffman / 2026-11-17 |
| 规模 | 31 files changed, 2510 insertions(+), 177 deletions(-) |

上游改动的四类落点（`git show 19f83a92 --stat` 全量见 `.superpowers/sdd/b87/upstream-580-stat.txt`）：

1. **Rust 判定链**：`file_operations.rs`（+1134）、`dir_size.rs`（+268）、`dir_reader/path_volume.rs`（6）、`lib.rs`（+1）。
   新增符号：`names_equal_case_insensitive`、`volume_is_case_insensitive`、`read_directory_names`、
   `classify_rename_conflict`、`paths_are_same_file`、`case_only_rename_needs_intermediate`、
   `rename_exclusive`（linux / macos / windows 三套）、`rename_through_temporary`。
2. **前端工具层**：`utils/rename-conflict.ts`（新）、`utils/rekey-path-map.ts`（新）、
   `utils/file-operation-paths.ts`（+57，共享 `replacePathPrefix`）。
3. **前端接线层**：`composables/record-renamed-path.ts`（新）、
   `use-dir-entry-actions.ts`、`use-file-browser-focus.ts`、`use-file-browser-navigation.ts`、
   `use-file-browser-selection.ts`、`stores/runtime/{dir-sizes,item-counts,link-metadata,clipboard}.ts`、
   `stores/storage/{user-settings,user-stats,workspaces}.ts`、`modules/navigator/utils/resolve-navigator-folder-settings.ts`。
4. **上游导航树**：`modules/navigator/components/navigation-panel/` 下的目录树
   （`use-directory-tree.ts`、`directory-tree.ts` 及其测试）—— **AFM 没有这棵树，本批次不移植**（见 §6.1）。

---

## 2. AFM 现状审计（改动前）

| 维度 | AFM 改动前的状态 | 处置 |
| --- | --- | --- |
| Rust 重名判定 | `file_operations.rs` 用 `dest_path.exists()` 判重名 ⇒ 只改大小写被误判 | 移植上游判定链 |
| `dir_size` 缓存 | 无大小写折叠的路径重映射 | 移植上游 `dir_size.rs` |
| `path_volume` | macOS 三处一律回退「大小写不敏感」 | 按上游改为 `Ok(false)`（macOS 默认大小写不敏感） |
| 前端 `rename-conflict.ts` | **不存在** | 新建 |
| 前端 `rekey-path-map.ts` | **不存在** | 新建 |
| 前端 `record-renamed-path.ts` | **不存在** | 新建 |
| `file-operation-paths.ts` | 本地 `replacePathPrefix`（返回小写比较形式） | 换成共享件（返回保留大小写的 canonical 形式） |
| 存储层改名搬运 | `user-stats.ts` / `workspaces.ts` / `user-settings.ts` **已有** `handlePathRenamed` | 沿用，不重复实现 |
| 上游导航树 | AFM 无 `navigation-panel` 目录树 | 不移植，改落 file-browser 侧 |

---

## 3. 实际改动

### 3.1 写集（写集审计 `VIOLATION_COUNT 0`）

共 **21 个产品文件**：Rust 4 个 + 前端 17 个。基线快照 120 条 → 终态 141 条，
`ADDED_TOTAL 21`、`PRODUCT_ADDED 21`、`RUST_PRODUCT_ADDED 4`、`REMOVED 0`、`STATUS_CHANGED 0`、
`VIOLATION_COUNT 0`（`.superpowers/sdd/b87/audit-write-set.txt`）。

**Rust（4 个）**

| 文件 | 改动 |
| --- | --- |
| `src-tauri/src/file_operations.rs` | 三方合并上游判定链（+1228 / -58），含 19 条新测试 |
| `src-tauri/src/dir_size.rs` | 移植上游目录大小缓存重映射（+283），含 4 条新测试 |
| `src-tauri/src/dir_reader/path_volume.rs` | macOS 三处 `Ok(true)` → `Ok(false)` |
| `src-tauri/src/lib.rs` | 注册 `dir_size::remap_dir_size_cache` 两条命令 |

> `src-tauri/permissions/app-commands.toml` 另有 +1 行 `"remap_dir_size_cache"`。
> **这不是上游移植内容**：AFM 自带守卫 `remote::commands::tests::app_acl_commands_cover_generate_handler`
> 要求 `generate_handler!` 与 ACL 的 `commands.allow` 逐条对应，而上游 19f83a92 没有这个守卫、
> 也没改该文件。不补这一行，AFM 自己的 Rust 测试会红。已在 `audit-write-set.mjs` 内注明理由。

**前端（17 个）**

| 文件 | 改动 |
| --- | --- |
| `src/utils/rename-conflict.ts` | **新建**：`classifyRenameConflict` / `getRenameConflictError` |
| `src/utils/rekey-path-map.ts` | **新建**：`rekeyPathMap` |
| `src/utils/file-operation-paths.ts` | 追加共享 `replacePathPrefix`（保留大小写）与 `remapDirEntry` |
| `src/composables/record-renamed-path.ts` | **新建**：`recordRenamedPath` / `recordStrandedRename` |
| `src/composables/use-dir-entry-actions.ts` | 改名成功后统一记账，失败时按 `moved_paths` 兜底 |
| `src/modules/navigator/components/file-browser/composables/use-file-browser-selection.ts` | 选区按新路径对齐 |
| `src/modules/navigator/components/file-browser/composables/use-file-browser-navigation.ts` | 改名纪元守卫 + 临时条目过滤 + 改名后保住选区 |
| `src/modules/navigator/components/file-browser/composables/use-file-browser-focus.ts` | 焦点跟随新路径 |
| `src/modules/navigator/utils/resolve-navigator-folder-settings.ts` | 换用共享前缀替换件 + 归一化回比较键（FORK-MODIFICATION，见 §6.2） |
| `src/stores/runtime/dir-sizes.ts` | 目录大小缓存键重映射 |
| `src/stores/runtime/item-counts.ts` | 条目数缓存键重映射 |
| `src/stores/runtime/link-metadata.ts` | 链接元数据缓存键重映射 |
| `src/stores/runtime/clipboard.ts` | 剪贴板条目路径重映射 |
| `src/utils/__tests__/rename-conflict.test.ts` | **新建**，11 例 |
| `src/utils/__tests__/rekey-path-map.test.ts` | **新建**，8 例 |
| `src/composables/__tests__/record-renamed-path.test.ts` | **新建**，8 例 |
| `src/utils/__tests__/file-operation-paths.test.ts` | 追加 8 例 |

### 3.2 关键落点取证

**Rust 判定链**（`src-tauri/src/file_operations.rs`）

- `classify_rename_conflict`（:1884）把「目标名」分成三类：
  `CaseOnlySource`（目标就是源本身、只是大小写不同 ⇒ 放行）、
  `OtherEntry`（目录里另有条目占了这个名字（忽略大小写后撞上）⇒ 拒绝）、
  `NoConflict`。
- `names_equal_case_insensitive`（:1842）只在**卷大小写不敏感**时折叠大小写；
  `volume_is_case_insensitive`（:1862）复用 AFM 已导出的
  `crate::dir_reader::path_volume_is_case_sensitive`（取反），探测失败时回退
  `cfg!(windows) || cfg!(target_os = "macos")`。
- `case_only_rename_needs_intermediate`（:1992）+ `rename_through_temporary`（:2277）：
  直接改名拿不到新大小写时，走「源 → 临时名 → 目标」两段式；第二次改名失败会**回滚**，
  回滚也失败时把临时名写进 `RenameFailure.stranded_at`，由前端 `recordStrandedRename` 兜底记账。
- `rename_exclusive`（:2059）分 linux / macos / windows 三套，**不覆盖**已有文件。

**前端判定链**

- `src/utils/rename-conflict.ts`：把「源名 / 目标名 / 目录里的条目名」折成
  `case-only-source` / `other-entry` / `none` 三类判定，附拒绝文案。
- `src/utils/rekey-path-map.ts`：`rekeyPathMap` 把以旧路径为前缀的键整体搬到新路径。
- `src/composables/record-renamed-path.ts`：逐行调用
  `workspacesStore.handlePathRenamed` → `userStatsStore.handlePathRenamed` →
  `userSettingsStore.handlePathRenamed` → `dirSizesStore.remapPath` →
  `itemCountsStore.remapPath` → `linkMetadataStore.remapPath` → `clipboardStore.remapPaths`
  → `workspacesStore.handleDirectoryContentsChanged([getParentDirectory(oldPath)])`。

---

## 4. 验收证据

### 4.1 门禁表（全部读自盘上日志）

| 装置 | 结果 | 判据 | 证据文件 |
| --- | --- | --- | --- |
| `npm run ts` | exit 0 | 无 error | `ts-final.log`、`gate-frontend-final-exit.txt` |
| `npm run test:unit:run`（全量） | 354 个测试文件 / 3848 条用例全绿，exit 0，111.08s | 全绿 | `vitest-full.log`、`gate-frontend-final-exit.txt` |
| ESLint（Node API，17 个改动前端文件） | 0 error / 0 warning / 0 problem | 0 问题 | `eslint-writeset-final.log` |
| `cargo test --lib`（钉住 1.90.0-x86_64-pc-windows-msvc） | **1809 passed / 0 failed / 5 ignored**，22.44s | 全绿 | `cargo-final.log` |
| 写集审计 | `VIOLATION_COUNT 0`（REMOVED 0、STATUS_CHANGED 0） | 无越界 | `audit-write-set.txt` |
| 仓库自带 Markdown 表格门禁 | 510 条断言全绿 | 表格无列数错位 | `src/utils/__tests__/readme-markdown-table.test.ts` |
| `tauri build` 打包 | 见 §4.4 | 产物落地 | `tauri-build.log` |

Rust 测试从基线 **1786 → 1809**（净增 23 条）；前端从 351 文件 / 3812 用例 → **354 文件 / 3848 用例**
（净增 3 个测试文件、36 条用例）。

### 4.2 鉴别力实验（7 轮，每轮都指名道姓地打红某条测试）

判据口径：每次只改**实现体**（保留导出签名），要求「该红的红、该对照的绿」，
还原后逐文件比 sha256，且**还原后重跑写集审计**。0 命中不算生效证据。

| 轮次 | 施加的变异 | 必须翻红 | 必须保持绿 | 实测 | 判定 |
| --- | --- | --- | --- | --- | --- |
| M1 | 把 `RenameConflict::CaseOnlySource` 改判为 `OtherEntry`（Rust） | `classify_rename_conflict_allows_case_only_source_when_folding`、`rename_item_changes_only_letter_case`、`rename_item_changes_directory_letter_case_and_keeps_children` | `rename_item_rejects_a_different_existing_name` | 1806 passed / **3 failed** | BAD_RED |
| M2 | 把 `RenameConflict::OtherEntry` 分支改成 `rename_without_conflict`（Rust） | `rename_item_rejects_a_different_existing_name` | 两条 case-only 用例 | 1808 passed / **1 failed**（精确只红这一条） | BAD_RED |
| M3 | `rename-conflict.ts` 把 `return 'case-only-source'` 改成 `return 'none'`（前端） | `classifyRenameConflict allows a case-only change of the source when folding` | 其余 10 条 | 10 passed / **1 failed** / 11 total | BAD_RED |
| M4 | `rename-conflict.ts` 把 `return 'other-entry'` 改成 `return 'none'`（前端） | `rejects another entry that matches when case is folded` 等 6 条 | case-only 那条 | 5 passed / **6 failed** / 11 total | BAD_RED |
| M5 | `rekey-path-map.ts` 把 `replacePathPrefix(key, oldPath, newPath)` 的参数倒成 `(key, newPath, oldPath)`（前端） | `replaces the key that is exactly the renamed path` 等 4 条 | 其余 4 条 | 4 passed / **4 failed** / 8 total | BAD_RED |
| M6 | `record-renamed-path.ts` 删掉 `itemCountsStore.remapPath` 调用（接线层） | `recordRenamedPath 把只改大小写的改名记到各处，并把四处缓存的键搬到新路径` | 其余 7 条 | 7 passed / **1 failed** / 8 total | BAD_RED |
| M7 | `record-renamed-path.ts` 不再把 `moved_paths` 里的临时名记进缓存（接线层） | `recordStrandedRename 落地失败时按 moved_paths 里的临时名记账` | 其余 7 条 | 7 passed / **1 failed** / 8 total | BAD_RED |

M1 / M2 的还原后 sha256 = `08b1623ca87ab7bfe8775e18a111ae65d4c86aab8696f981e6bbb659c1ac41c2`
（与原始一致，残留 0）；M3 / M4 / M5 / M6 / M7 五轮的 `RESTORED_SHA` 与 `ORIGINAL_SHA` 全部相等
（`SHA_MATCH true`）。Rust 两轮的汇总判定见 `mutation-summary.txt`：`OVERALL PASS`。

> 接线层另有 worker 自检的 5 轮变异（删 `dirSizes.remapPath`、删 `itemCounts.remapPath`、
> 剪贴板不搬条目路径、`recordStrandedRename` 不记账、不通知父目录刷新），
> 5 轮全部 RED=true + RESTORED=true，见 `mutation-check.log`。

### 4.3 四路径回归（Rust 侧，`tempfile::tempdir()` 真目录真改名）

| 路径 | 覆盖用例 | 行为断言 |
| --- | --- | --- |
| 同卷只改大小写改写 | `rename_item_changes_only_letter_case` | 改名**成功**，内容不变，目录里不再有旧名 |
| 目录改名（只改大小写） | `rename_item_changes_directory_letter_case_and_keeps_children` | 目录改名成功，**子文件仍在** |
| 真重名冲突 | `rename_item_rejects_a_different_existing_name`、`rename_item_rejects_the_exact_same_name`、`rename_case_only_refuses_to_replace_a_different_file` | 改名**被拒绝**，已有文件不被覆盖 |
| 跨卷 / 拿不到新大小写（两段式 + 回滚） | `rename_through_temporary_moves_to_the_requested_case`、`rename_through_temporary_restores_the_source_when_the_second_rename_fails`、`rename_through_temporary_reports_when_rollback_fails`、`case_only_rename_needs_intermediate_when_direct_rename_misses_the_new_case` | 落到目标大小写；失败能回滚；回滚也失败时给出**临时名**（stranded），前端据此兜底记账 |

旁证（大小写敏感卷上必须仍然区分）：`rename_item_rejects_a_different_case_entry_on_a_case_sensitive_volume`、
`classify_rename_conflict_keeps_case_sensitive_entries_distinct`、
`rename_exclusive_does_not_replace_an_existing_file_on_windows`。

### 4.4 打包产物（实测，非计划）

- 第一次 `tauri build` **失败**，报错原文：`error: failed to remove file
  src-tauri\target\release\alpha-file-manager.exe` / `Caused by: 拒绝访问。 (os error 5)`。
  根因**不是代码**：上一轮遗留的 dev 实例进程（pid 78176，08:11:26 启动，可执行文件路径正是
  `src-tauri\target\release\alpha-file-manager.exe`）仍占着该文件，cargo 无法覆盖旧的 exe。
  终止该进程后用独占打开重新探测，结果为 `EXE_UNLOCKED`，随后重启打包。
- 第二次打包**成功**（退出码 0），全程约 8 分钟：产出安装包
  `src-tauri\target\release\bundle\nsis\Alpha File Manager_3.24.2_x64-setup.exe`
  （46,176,174 B，sha256 `FB40A7D9DDED9671A4FEC6456E0F7B45CABD0E691754B0FFFB05EBC41719D24D`），
  发布脚本另把它复制进 `release\local-builds\`；仓库顶层 `release\` 只放官方资产，未被覆盖。
  可执行文件 `src-tauri\target\release\alpha-file-manager.exe` = 86,062,592 B（09:01 重建）。
- 打包**不构成**功能验收证据：本批**未做真机界面验收**（见 §5.3）。
- 打包日志：`.superpowers\sdd\b87\tauri-build.log`（含第一次失败与第二次重启的完整输出）。

---

## 5. 已验证 / 推断 / 未验证

### 5.1 已验证（有盘上证据）

- 只改大小写的重命名被**接受**：Rust 真目录测试 `rename_item_changes_only_letter_case` +
  M1 变异精确打红 3 条指名用例。
- 真重名仍被**拒绝**：Rust 真目录测试 `rename_item_rejects_a_different_existing_name` +
  M2 变异**精确只红这一条**（两条 case-only 对照保持绿）。
- 四条路径全部有真目录（`tempfile::tempdir()`）覆盖，且**跑在 NTFS 上**（Windows 本机）。
- 前端判定链与接线层各有用例，且每层都有指名变异（M3 / M4 / M5 / M6 / M7）。
- 全量门禁：ts 干净、vitest 354 文件 / 3848 用例全绿、ESLint 17 文件 0 问题、
  cargo 1809 passed / 0 failed、Markdown 表格门禁 510 条全绿。
- 写集无越界：`VIOLATION_COUNT 0`。

### 5.2 推断（逻辑成立，但没有直接观测）

- 上游「共享 `replacePathPrefix` 保留大小写」在 AFM 里能保住目录设置：
  AFM 的 folderSettings 存的是**比较键**，移植后把新键归一化回比较键（§6.2），
  故「只改大小写改名 → 设置不丢」在推理上成立；**未在真机上点过一次改名验证**。
- 跨卷（EXDEV）路径走 `rename_through_temporary` 两段式：本机没有第二块卷做跨卷实测，
  该路径的覆盖来自**单元层的构造用例**（模拟第二次改名失败、回滚失败），不是真的跨卷改名。

### 5.3 未验证 / 诚实边界

- **未做真机界面验收**：没有安装打包产物、也没有在真机上把 `notes.txt` 改名为 `Notes.txt`。
  本批次的结论建立在「Rust 真目录测试 + 前端单测 + 变异实验」之上，证据强度到**文件系统层**，
  但不到**界面层**（没有截图证明 UI 弹了改名校验、没有证明改完名目录设置还在）。
- `tauri build` 只用来产出安装包；**不构成**功能验收证据。
- 上游 `user-stats.ts` / `workspaces.ts` 的大小写敏感本地前缀替换**未移植**（§6.3），
  该差异在本批场景下不触发，但在大小写敏感卷上存在遗留风险（§6.3 有完整分析）。

---

## 6. 与上游的偏差

### 6.1 上游导航树不移植

上游同时改了 `modules/navigator/components/navigation-panel/` 下的目录树
（`use-directory-tree.ts` + `directory-tree.ts` + 37 行测试）。
**AFM 没有这棵树**，等价落点是 file-browser 侧的
`use-file-browser-selection.ts` / `use-file-browser-navigation.ts` / `use-file-browser-focus.ts`，
已按上游语义移植。

### 6.2 folderSettings 的键形态：AFM 保留「比较键」约定

上游在 #580 里把 folderSettings 的键从**比较键**（Windows 上小写）改成**保留大小写的 canonical 形式**，
并同步改了两个测试文件的期望值（`user-settings.test.ts` 2 处、
`resolve-navigator-folder-settings.test.ts` 1 处 + 1 条新用例）。

AFM 的存储约定是「folderSettings 一律按比较键存」
（`getStoredNavigatorFolderSettingsMap` 用 `normalizePathForComparison` 归一化，
读侧 `lookupStoredNavigatorFolderSettings` 也按比较键找）。
若照搬上游的 canonical 键，读写两侧口径不一致，结果是「改完名，目录设置丢了」。

**处置**：`resolve-navigator-folder-settings.ts` 改用上游共享的前缀替换件（保留大小写），
随后**归一化回比较键**再落库（代码内有 FORK-MODIFICATION 注释说明）。
因此 **AFM 的两个测试文件保持原有期望值即可通过**，不需要改测试期望；
上游那条 `updates the stored key when only letter case changes` 的语义，
由 AFM 的 `record-renamed-path.test.ts` 中「把只改大小写的改名记到各处」一例覆盖。

### 6.3 `user-stats.ts` / `workspaces.ts` 的本地前缀替换未换共享件（遗留项）

上游在 #580 里删掉了这两个 store 各自那份**大小写敏感**的本地 `replacePathPrefix`
（`user-stats.ts:979`、`workspaces.ts:995`），改用共享的大小写不敏感版本。
**本批次没有改这两个文件**（不在写集内）。

分析（为什么本批场景不触发）：

- 这两个 store 的存储路径与改名时的 `oldPath` **同源**（都来自同一次目录列表），
  大小写一致 ⇒ 本地实现的 `path === oldPrefix` 分支命中，**能正常搬运**。
- 只有当「存储路径的大小写与实际目录条目不一致」（例如用户手工输入过小写路径再收藏）时才会漏搬。
- 在 Windows（NTFS 大小写不敏感）上，漏搬后的旧路径**仍然解析到同一个文件** ⇒ 实际影响为 0；
  在 Linux / macOS 的大小写敏感卷上才会变成「收藏指向了不存在的旧路径」。

**结论**：这是一处**上游一致性缺口**，不是本批次主题场景的缺陷。
本批次不扩写集（避免在门禁已全绿、两个 worker 已因额度耗尽而亡之后引入未验证的改动），
按「一处遗留 + 精确指针」移交下一批次处理。

### 6.4 另两处 `dest_path.exists()` 刻意不动

`move_items_impl`（移动）与 `create_item`（新建）里也有「目标已存在就拒绝」的语义。
**移动与新建不等于「只改大小写改名」**，改掉会引入覆盖风险，本批次只在原处加简体中文注释说明。

### 6.5 `pathRenameEpoch` 放在导航层而不是 workspaces store

上游把改名纪元计数器放进 `workspaces` store（`pathRenameEpoch`），
以便**任何**改名都作废在飞行中的静默刷新。
`src/stores/storage/workspaces.ts` 不在本批次写集内，
故在 `use-file-browser-navigation.ts` 导航层自维护一个同名计数器，
由 `watch(() => workspacesStore.lastRenamedPath)` 驱动（触发条件与上游一致），
代码内有 FORK-MODIFICATION 注释说明差异。

### 6.6 三条上游用例在 Windows 上隔离

上游有 3 条用例需要 `file.txt` 与 `File.txt` 在同一目录共存（大小写敏感卷才可能），
Windows 上无法构造，故用 `#[cfg(unix)]` 隔离。

---

## 7. 本轮踩坑

1. **`ReplacePathPrefix` 的「返回形态」不是细节**。上游共享件返回**保留大小写**的 canonical 前缀，
   AFM 原来的本地件返回**小写比较形式**。直接换件会连带打乱 AFM「folderSettings 按比较键存」的约定，
   表现为 3 条既有测试变红。**换件必须同时确认落库形态**。
2. **Markdown 表格门禁会扫 `docs/`**。本批次初稿把 vitest 输出 `1 failed | 1 passed (2)` 原样放进表格单元格，
   裸 `|` 被当成列分隔符 ⇒ `readme-markdown-table.test.ts` 判红。
   仓库解析器（`splitTableRow`）**支持 `\|` 转义**，但它是**纯字符扫描、不认代码段**，
   所以转义必须放在**代码段外面**（代码段内的 `\|` 在 GFM 渲染时会露出反斜杠）。
3. **自己写的查表脚本会误报**。本轮 `find-bad-tables.mjs` 用了朴素切分，
   把**已经**转义好的 `\|\|` 误判成坏行。**判据要以仓库自带解析器为准**。
4. **两个 worker 都死于 Token Plan 上限（错误 2056）**，且都死在「已落盘、未出报告」的窗口：
   C 已完成全部改动与自检（ts 干净、ESLint 干净、8 条用例全绿、5 轮变异全红）后咽气，
   D 在查清「两个测试文件其实已经全绿」之后咽气。
   **worker 死于额度时，它的工作可能已经完成** —— 收尾必须由控制者独立复验，不能只等报告。
5. **上游的「测试期望同步」不一定适用于分叉**。上游把期望从比较键改成字面量，是因为上游自己换了键形态；
   分叉保留了比较键约定时，**原期望就该继续通过**。照抄上游的测试改动反而会改错。
6. **工具调用预算是硬约束**：本轮控制者侧累计 150+ 次调用，hook 持续告警。
   收敛办法是「一次取齐」：并行发起独立读取，把门禁、审计、变异合并成批。

---

## 8. 阶段结论

- 上游 #580 已**移植完成**：Rust 判定链 + 前端工具层 + 前端接线层三段落地，写集 21 个产品文件，
  写集审计 `VIOLATION_COUNT 0`。
- **验收判据全部达成**：只改大小写的重命名被接受（M1 指名打红 3 条），
  真重名仍被拒绝（M2 **精确只红** 1 条、两条 case-only 对照保持绿），
  前端与接线层各层都有指名变异（M3 / M4 / M5 / M6 / M7，7 轮全 BAD_RED，还原后 sha256 一致）。
- **四路径回归**在真目录上全覆盖：同卷只改大小写、目录改名、真重名冲突、两段式 + 回滚（含 stranded 兜底）。
- **门禁全绿**：ts exit 0；vitest 354 文件 / 3848 用例；ESLint 17 文件 0 问题；
  cargo 1809 passed / 0 failed / 5 ignored；Markdown 表格门禁 510 条全绿。
- **诚实边界**：未做真机界面验收（没有装包、没在界面上点过一次只改大小写的改名）；
  跨卷路径是构造用例而非真跨卷实测；上游 `user-stats.ts` / `workspaces.ts` 的大小写敏感本地前缀替换未移植（§6.3，附完整分析与精确指针）。

---

## 9. 证据文件清单（`.superpowers/sdd/b87/`）

| 文件 | 内容 |
| --- | --- |
| `upstream-580.diff` / `upstream-580-stat.txt` | 上游 #580 全量差异与统计 |
| `cargo-final.log` | Rust 终态全量：`1809 passed / 0 failed / 5 ignored` |
| `cargo-m1-case-only-misjudged-as-duplicate.log` | M1 变异日志 |
| `cargo-m2-real-duplicate-allowed.log` | M2 变异日志 |
| `mutation-summary.txt` | Rust 两轮变异汇总：`OVERALL PASS` |
| `vitest-m3-…json` / `vitest-m4-…json` / `vitest-m5-…json` | M3 / M4 / M5 前端变异（JSON，含失败用例全名） |
| `vitest-m6-…json` / `vitest-m7-…json` | M6 / M7 接线层变异 |
| `mutation-check.log` | worker 自检的 5 轮接线层变异（5/5 红 + 5/5 已还原） |
| `ts-final.log` / `vitest-full.log` / `gate-frontend-final-exit.txt` | 前端门禁 |
| `eslint-writeset-final.log` | 17 个改动前端文件的 ESLint 结果 |
| `audit-write-set.txt` / `audit-write-set.mjs` | 写集审计（脚本 + 终态结果） |
| `git-status-before.txt` | 本批次基线快照（120 条） |
| `utf8-check.log` | 写集 UTF-8 / 乱码 / BOM 复验 |
| `tauri-build.log` | 打包日志 |
| `mutate.mjs` / `mutate-cargo.mjs` / `mutate-vitest.mjs` / `summarize-mutations.mjs` | 变异装置 |
| `merge-file-operations.mjs` / `merge-dir-size.mjs` | 三方合并装置（base = `19f83a92^`） |
