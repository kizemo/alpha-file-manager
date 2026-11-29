# 批次 89（上游 #662 通用文件操作撤销 + 上游 f5834c2b 通知显示受影响路径）阶段结论文档

- 阶段：stage 6（接力链 relay-06of09）
- 会话：`mvs_829d9dc737a1468dac058e9250ad7cea`
- 证据目录：`.superpowers/sdd/b89/`
- 真源计划：`docs/plan-2026-11-28-batch83-upstream-inventory.md` §3.4、§3.13、批次表第 89 行

---

## 1. 背景与目标

本阶段做两件**有依赖关系**的事：

1. 上游 `#662`（commit `c25fcc3c2788d064e17222309fad7f870be6b232`，57 files / +2337 / -519）—— **通用文件操作撤销**。
2. 上游 `f5834c2b5e9ab6a4cbbcc293b2b82eb098e32184`（8 files / +246 / -3）—— **通知显示受影响路径**。

**为什么必须同批做**：上游 `f5834c2b` 的「通知显示受影响路径」不是独立功能，它建立在 `#662` 引入的基建之上 —— 通知里的路径区块要靠 `#662` 新增的 `shortenPath` 工具函数与 `OperationToastPaths` 类型才成立。单独移植 `f5834c2b` 会得到一个引用不存在符号的半成品。

**AFM 的取舍**：上游 `#662` 一次提交里混了撤销基建、归档/解压重写、UI 组件重构等一大堆内容。AFM 只移植「撤销 + 通知路径」这条主线，**不整体照搬**。详见 §5.3。

---

## 2. 上游取证

| 项 | 值 |
| --- | --- |
| 上游 commit A | `c25fcc3c2788d064e17222309fad7f870be6b232`（#662） |
| 改动规模 A | 57 files changed, 2337 insertions(+), 519 deletions(-) |
| 原始 diff A | `.superpowers/sdd/b89/upstream-662.diff` |
| 原始 stat A | `.superpowers/sdd/b89/upstream-662-stat.txt` |
| 上游 commit B | `f5834c2b5e9ab6a4cbbcc293b2b82eb098e32184` |
| 改动规模 B | 8 files changed, 246 insertions(+), 3 deletions(-) |
| 原始 diff B | `.superpowers/sdd/b89/upstream-f5834c2b.diff` |
| 原始 stat B | `.superpowers/sdd/b89/upstream-f5834c2b-stat.txt` |

上游最终态已落盘到 `.superpowers/sdd/b89/upstream/frontend/`（7 个前端最终态文件 + 5 个测试文件）与 `.superpowers/sdd/b89/upstream/rust/`（`delete_job.rs` / `user-stats.ts` / `user-settings.ts` / `workspaces.ts` / `upstream-Cargo.toml`），供逐字对照。

---

## 3. AFM 现状审计（改动前）

### 3.1 前端

- AFM 有 `src/stores/runtime/copy-move-jobs.ts`（复制/移动作业队列）与 `src/stores/runtime/delete-jobs.ts`（删除作业队列），但**作业完成后只发一条「完成」通知，没有任何回退手段**。
- AFM 已有 `src/stores/storage/workspaces.ts` 的 `handlePathRenamed`（按前缀重映射标签页路径），但**没有移动路径的重映射** —— 移动过的目录，其下已打开的标签页仍指向旧路径。
- AFM 已有 `src/stores/storage/user-stats.ts`（收藏/统计）与 `src/stores/storage/user-settings.ts`（目录级设置），两者都按**精确路径**记账。移动或删除条目后，这些账不会跟着走，也没有「快照 → 回退」的通路。
- 通知组件 `src/components/ui/toaster/toast-static.vue` 只有标题与描述，**没有路径区块**。
- AFM **没有**上游的 `shortenPath` 之类的路径压缩工具。

### 3.2 Rust

- `src-tauri/src/delete_job.rs` 有删除作业与回收站条目管理，但没有「按原始路径从回收站取回」的对外命令。
- 回收站同一路径可能有多条历史条目（删了又删），**取回哪一条没有规则**。

### 3.3 与上游的架构差异（决定了不能逐字移植）

| 差异点 | 上游 | AFM | 后果 |
| --- | --- | --- | --- |
| 路径重映射 | 自建 `createMovedPathResolver` | 已有 `handlePathRenamed` 前缀重映射体系 | 直接复用 AFM 自有体系，不移植上游 resolver |
| 撤销基建 | 新增 `operation-toast.ts` 等 | 无 | 需要新建，但接口按 AFM 现有 store 形状裁剪 |
| 归档/解压重写 | `#662` 内含 `archive/extract.rs` +525 | AFM 另有实现 | 延后，不扩大本批写集 |
| 回收站恢复 | 上游命令 | AFM 用 `trash` crate 5.2.9 | 按 `os_limited::list` + `restore_all` 实现；macOS 直接返回不支持 |

---

## 4. 实际改动

### 4.1 写集（39 个声明文件，写集审计 `VIOLATION_COUNT 0`）

| 文件 | 状态 | sha256（前 16 位） | 字节 |
| --- | --- | --- | --- |
| `src/utils/shorten-path.ts` | **新增** | `83FCAB053A1B03A3` | 2376 |
| `src/utils/operation-toast.ts` | **新增** | `5FB4104D3AAB4CF2` | 1838 |
| `src/composables/record-moved-paths.ts` | **新增** | `135204CDF1F1C6B3` | 1462 |
| `src/composables/file-operation-undo.ts` | **新增** | `C6DC6D3E4C548A1F` | 5073 |
| `src/components/ui/toaster/toast-static.vue` | 修改 | `7341C35D90FC3CB1` | 5627 |
| `src/stores/runtime/copy-move-jobs.ts` | 修改 | `7151A335B8D94389` | 9138 |
| `src/stores/runtime/delete-jobs.ts` | 修改 | `C98D9D73FC87CB52` | 15605 |
| `src/stores/storage/workspaces.ts` | 修改 | `66E826C07DF6ADAC` | 38029 |
| `src/stores/storage/user-stats.ts` | 修改 | `1519CB7548537C27` | 38317 |
| `src/stores/storage/user-settings.ts` | 修改 | `5E2E8EEA1D58822F` | 33410 |
| `src/composables/use-dir-entry-actions.ts` | 修改 | `5750268304F8CDA9` | 28621 |
| `src/composables/use-copy-move-with-conflicts.ts` | 修改 | `377167773D6C6DF6` | 7080 |
| `src/stores/runtime/global-search.ts` | 修改 | `E49F96F8131135EC` | 26126 |
| `src/localization/messages/ch.json` | 修改 | `76B31BAB726A6B41` | 95451 |
| `src/localization/messages/de.json` | 修改 | `26C0A5E564626CC0` | 105464 |
| `src/localization/messages/en.json` | 修改 | `0CA057E2B1AEEAD4` | 97664 |
| `src/localization/messages/es.json` | 修改 | `EBA5A1FCA3B8A568` | 105593 |
| `src/localization/messages/fa.json` | 修改 | `27D9742413177AF3` | 122052 |
| `src/localization/messages/fr.json` | 修改 | `E72D0C825C6B39BF` | 107572 |
| `src/localization/messages/he.json` | 修改 | `EE9A037B18302CDB` | 113810 |
| `src/localization/messages/hi.json` | 修改 | `55557C8D54F7892A` | 152272 |
| `src/localization/messages/hy.json` | 修改 | `7A0459026A392B68` | 130330 |
| `src/localization/messages/it.json` | 修改 | `E7910D435CE3EA37` | 104435 |
| `src/localization/messages/ja.json` | 修改 | `2B6DA6E1A0D9183F` | 115524 |
| `src/localization/messages/pt.json` | 修改 | `C73DC36956D1731C` | 104526 |
| `src/localization/messages/ru.json` | 修改 | `7A692EBDDA66E4F3` | 132705 |
| `src/localization/messages/sl.json` | 修改 | `51FF233A62CE7932` | 101429 |
| `src/localization/messages/tr.json` | 修改 | `592D8158D8E63548` | 102854 |
| `src/localization/messages/ur.json` | 修改 | `88736CE1367F74E7` | 117978 |
| `src/localization/messages/vi.json` | 修改 | `B0D5C70611608651` | 111150 |
| `src/utils/__tests__/shorten-path.test.ts` | **新增** | `81F6B5BA768D3622` | 1894 |
| `src/composables/__tests__/file-operation-undo.test.ts` | **新增** | `43C3795894C9E187` | 5571 |
| `src/composables/__tests__/record-moved-paths.test.ts` | **新增** | `55ECC670C49BF03D` | 2151 |
| `src/stores/runtime/__tests__/copy-move-jobs.test.ts` | **新增** | `1724E15EDD5DFB78` | 1435 |
| `src/stores/storage/__tests__/file-operation-undo-stores.test.ts` | **新增** | `3F24CE294A53B7FA` | 8342 |
| `src/stores/storage/__tests__/workspaces-moved-paths.test.ts` | **新增** | `7555D47A1F78D5EA` | 5923 |
| `src-tauri/src/delete_job.rs` | 修改 | `CCD0D205D89663B8` | 30813 |
| `src-tauri/src/lib.rs` | 修改 | `53B96F7592156204` | 42516 |
| `src-tauri/permissions/app-commands.toml` | 修改 | `121F9B4F1FC34E9F` | 8224 |

写集审计脚本：`.superpowers/sdd/b89/write-set-audit.mjs`；输出：`.superpowers/sdd/b89/write-set-audit.log`。
审计口径：39 个声明文件全部命中预期标记；阶段前后 `git status --porcelain -uall` 对比里，状态发生变化的产品路径**全部落在声明写集内**（17 条 `CHANGED_DECLARED`，0 条 `VIOLATION`）；`docs/relay/` 未被 git 跟踪，按家规不计入产品写集。审计基线取上一环收尾快照 `.superpowers/sdd/b88/git-status-after.txt`（期间无 git 写操作、无其他会话改动，差集即本阶段改动）。

> `src/stores/runtime/global-search.ts` 属批次 72 遗留改动，本阶段只修掉了其中 2 处 U+FFFD 乱码（「直进 store」→「直接进 store」），其余不动。

### 4.2 前端落点

**`src/utils/shorten-path.ts`（新增）**

- 常量 `ELLIPSIS = '…'`、`DEFAULT_MAX_LENGTH = 44`、`MAX_ROOT_LENGTH = 16`。
- `shortenPath(path, maxLength = DEFAULT_MAX_LENGTH)`：保留扩展名与根段（UNC 根占 2 段），中段用 `…` 折叠，总长不超过 `maxLength`。

**`src/utils/operation-toast.ts`（新增）**

- 类型 `UndoAction`（撤销回调）、`OperationToastPaths`（路径区块载荷）。
- 常量 `UNDO_TOAST_DURATION_MS = 8000`。
- `runUndo(action)`：执行撤销动作并把 toast 关掉。

**`src/composables/file-operation-undo.ts`（新增）**

- `createRenameUndo`：改名后回退改名。
- `showRenamedToast`：改名完成的 toast（带受影响路径）。
- `createMoveUndo`：移动后回退移动；**守卫 `movedPaths.length === 0 || someItemWasRenamed`** —— 移动过程中若有条目被改名，则**不给撤销**（回退语义不可靠，宁可不给）。
- `createTrashUndo`：回收站撤销（快照 + 回填）。
- `refreshDirectories`：撤销后刷新目录视图。

**`src/composables/record-moved-paths.ts`（新增）**

- `recordMovedPaths(movedPaths)`：把「移动」事件同时播给三个存储账 —— `workspaces`（同步调用）、`userStats` / `userSettings`（`await` 调用）。

**`src/stores/runtime/copy-move-jobs.ts`（修改）**

- 新增 `getUndo`（返回 `createMoveUndo`）。
- 新增 `getMovedPathsForToast`：空 ⇒ `undefined`；单条 ⇒ `firstMovedPath.to`；多条 ⇒ `getParentDirectory(firstMovedPath.to)`。
- 新增 `showOperationToast`。

**`src/stores/runtime/delete-jobs.ts`（修改）**

- 新增 `getUndo`（返回 `createTrashUndo`）。
- toast 载荷改为 `paths: { sources }`。

**`src/stores/storage/workspaces.ts`（修改）**

- 新增 `handlePathsMoved`：遍历 `workspace.tabGroups` 与 `closedTabGroupHistory`，调用既有的 `updateTabGroupPathsAfterRename` 做前缀重映射。
- **刻意不写 `lastRenamedPath`**：移动不是改名；写了会让导航层跳目录。

**`src/stores/storage/user-stats.ts`（修改）**

- 新增 `getItemsUnderPaths`（@1001）、`restoreMissingItems`（@1014）、`restoreItems`（@1022）、`handlePathsMoved`（@1044）。
- `restoreMissingItems` 用 `[...currentItems, ...items.filter(item => !currentPaths.has(item.path))]` ⇒ **已存在的条目不被重复恢复**。

**`src/stores/storage/user-settings.ts`（修改）**

- 新增 `handlePathsMoved`（@902）、`getFolderSettingsUnderPaths`（@914）、`restoreFolderSettings`（@928）。
- 目录设置按**比较键**存储（Windows 下小写），恢复时 `{...folderSettings, ...currentMap}` ⇒ 现存优先。

**`src/components/ui/toaster/toast-static.vue`（修改）**

- 新增路径区块，调用 `shortenPath` 压缩超长路径。

**接线**

- `src/composables/use-dir-entry-actions.ts`：删除 ⇒ `createTrashUndo` + `showRenamedToast`。
- `src/composables/use-copy-move-with-conflicts.ts`：移动 ⇒ `createMoveUndo` + `recordMovedPaths`。

### 4.3 Rust 落点

**`src-tauri/src/delete_job.rs`**

- 新增 `path_entry_exists`（@626 附近）、`trashed_item_order`、`original_path_key`、`select_trashed_items`（@641）、`restore_trashed_items_blocking`（@678）。
- 新增 `#[tauri::command] pub async fn restore_trashed_items`（@696）：按**原始路径**从回收站取回。
- **取哪一条有规则**：同一路径可能有多条历史条目，`select_trashed_items` 取**最近一次删除**的那条（`is_newest` 比较 `trashed_item_order`）。
- 新增测试 `restore_selects_the_newest_trashed_item_for_each_path`。

**`src-tauri/src/lib.rs`**：注册 `delete_job::restore_trashed_items`。
**`src-tauri/permissions/app-commands.toml`**：新增 `"restore_trashed_items"` 权限项。

### 4.4 i18n（17 语）

`src/localization/messages/*.json` 全部重写（`JSON.stringify(parsed, null, 2) + '\n'`，UTF-8 无 BOM，LF 行尾），在 **`notifications`** 段追加 `undo` 与 `undoFailed` 两个键。脚本：`.superpowers/sdd/b89/i18n-undo.mjs`，日志：`LOCALES_UPDATED=17`。

> **与上游的一处键位差异（已查实，非笔误）**：上游 `f5834c2b` 把 `undo` / `undoFailed` 放在 **`storage`** 段，但上游自己的代码读的是 **`notifications.undo`** / `notifications.undoFailed`**。**上游两处对不上**。AFM 按**代码实际读取的路径**放进 `notifications` 段，保证运行时不出现 `undefined`。17 语的叶子 key 集合因此完全一致（`messages-key-alignment.test.ts` 通过）。

---

## 5. 验收证据

### 5.1 门禁表（全部读自盘上日志）

| 装置 | 结果 | 证据 |
| --- | --- | --- |
| `npm run ts`（`vue-tsc --build`） | exit 0，无 error | `.superpowers/sdd/b89/ts-03.log` |
| ESLint（Node API，19 个触碰文件） | 0 error / 0 warning（0 problems） | `.superpowers/sdd/b89/eslint-after.log`、`.superpowers/sdd/b89/eslint-detail.log` |
| 新增 6 个测试文件（定向） | 6 files / 22 tests 全绿 | `.superpowers/sdd/b89/vitest-new7.log` |
| `npm run test:unit:run`（全量，默认 reporter） | 361 files / 3881 tests / 0 failed | `.superpowers/sdd/b89/vitest-final3.log` |
| `npm run test:unit:run`（全量，JSON reporter 复跑） | 360 files / 3868 tests / 0 failed（**少报 1 个文件**，见 §5.6） | `.superpowers/sdd/b89/vitest-final2.json` |
| `cargo test --lib`（1.90.0-x86_64-pc-windows-msvc，`src-tauri` 内） | 1813 passed / 0 failed / 5 ignored | `.superpowers/sdd/b89/cargo-test.log` |
| 写集审计 | `VIOLATION_COUNT 0` | `.superpowers/sdd/b89/write-set-audit.log` |
| 突变验收轮 | `MUTATION_PASS=7/7` | `.superpowers/sdd/b89/mutation-round.log`、`.superpowers/sdd/b89/mutation-round.json` |

### 5.2 鉴别力实验（7 轮突变，每轮都指名道姓打红**恰好一条**测试）

装置：`.superpowers/sdd/b89/mutation-round.mjs`。每轮做三件事：① 备份原文件 → 施加单点突变；② 跑目标测试文件，**必须恰好红 1 条**且红的那一条就是预期测试；③ 按字节恢复并校验 sha256 一致，再跑一次确认绿。

| 轮次 | 落点 | 预期红的具名测试 | 实测 |
| --- | --- | --- | --- |
| M1 | `shorten-path.ts` 长度上限 44 改 43 | `shortenPath shortens long names but keeps the extension and the length limit` | 恰好 1 条红（4 条用例中 1 条） |
| M2 | `file-operation-undo.ts` 去掉「改名过就不给撤销」守卫 | `move undo is not offered when a move had to rename an item` | 恰好 1 条红（6 条用例中 1 条） |
| M3 | `copy-move-jobs.ts` 多条目时不取父目录 | `getMovedPathsForToast shows the destination folder of several moved items` | 恰好 1 条红（3 条用例中 1 条） |
| M4 | `user-stats.ts` 恢复时不再去重 | `user stats snapshot and restore around the trash undo does not restore an item that is already there` | 恰好 1 条红（4 条用例中 1 条） |
| M5 | `workspaces.ts` 移动时写 `lastRenamedPath` | `workspaces handlePathsMoved does not report a move as a rename` | 恰好 1 条红（3 条用例中 1 条） |
| M6 | `ch.json` 删掉 `notifications.undo` | `localization key alignment ch has exactly the same leaf keys as en` | 恰好 1 条红（`messages-key-alignment.test.ts`） |
| M7 | `delete_job.rs` 取最旧条目而非最新 | `cargo:restore_selects_the_newest_trashed_item_for_each_path#1` | 恰好 1 条红（Rust 1 条用例） |

**恢复逐字节一致**：7 轮的 `restoredShaOk` 全部为 `true`。例如 M7 恢复后 `src-tauri/src/delete_job.rs` 的 sha256 前 16 位仍为 `CCD0D205D89663B8`，与 §4.1 表格一致。

**好样本绿**：每轮恢复后都重跑了目标测试文件（`green` 阶段失败数 0），且全量 `cargo test --lib` 与全量 vitest 在恢复后复跑均全绿（见 §5.1）。

**为什么 0 命中不算证据**：本轮不接受「跑完没报错」作为判据 —— 每轮都要求**目标测试文件里恰好 1 条红、且红的那一条就是预期具名测试**（`redNames[0]` 与设计的 `testFile`/用例名逐字比对），红名单为空即判 FAIL。

### 5.3 与上游的偏差（都是有意为之）

1. **不逐字移植上游**。AFM 没有上游的 `createMovedPathResolver`，移动路径的重映射直接复用 AFM 自有的 `handlePathRenamed` 前缀重映射体系（跨目录移动同样适用）。
2. **上游的归档/解压重写延后**。`#662` 里含 `archive/extract.rs`（+525 等），与撤销主线无关，不扩大本批写集。
3. **上游 i18n 键位有错位**（§4.4）。AFM 按代码读取路径落键，而不是照抄上游的段落位置。
4. **回收站恢复按 AFM 的 `trash` crate 实现**，`os_limited::list` + `restore_all`；macOS 直接返回不支持。
5. **移动不写 `lastRenamedPath`**（§4.2）。这是刻意的产品判断，不是遗漏。

### 5.4 偏离与未做（如实记录）

1. **本阶段没有派 worker 子会话**。stage 6 的 acceptance 要求「若无额度余量证据则不派 worker」，而运行时未报告任何 limit / remaining / quota 字段，无法证明有额度余量 ⇒ 按条款不派 worker，改由控制器在本会话内实现并**自己跑完全部门禁**（未采信任何 worker 报告）。
2. **没有做真机（packaged exe）验收**。本阶段的行为全部落在**自动化可判定**的层面：toast 路径区块是组件内渲染、撤销是 store/composable 层逻辑、存储账重映射是 store 层数据变换、回收站取回是 Rust 侧文件系统操作。没有「只有截图能确认」的界面缺陷，也没碰安装器 / 打包脚本 ⇒ 按家规的判定条件，不构成必须打包的情形。
3. **上游 `#662` 的其余部分没有做**（归档/解压重写、其它 UI 组件重构）。见 §5.3 第 2 条。
4. **没有提交、未推送、未升版号**。工作树里仍有批次 74-82 的遗留改动，git 写操作是人工检查点，本阶段一律没做。

### 5.5 与上一环（stage 5）的基线对账

| 项 | stage 5 | stage 6 | 差 |
| --- | --- | --- | --- |
| Rust 用例（`cargo test --lib`） | 1812 passed | 1813 passed | +1（新增 `restore_selects_the_newest_trashed_item_for_each_path`） |
| vitest 用例（全量） | 3858 | 3881 | +23 = 新增 6 个测试文件贡献 +22 条用例，加上 `docs/relay/stage-6-inventory.md` 落盘后 `readme-markdown-table.test.ts` 动态生成的 +1 条 |

### 5.6 一处 reporter 层的门禁缺口（如实记录，已用第二口径交叉验证）

`vitest --reporter=json` 产出的 JSON 报告里只有 **360 个文件 / 3868 条用例**，而默认 reporter 给出的是 **361 个文件 / 3881 条用例**（`vitest-final3.log`）。差的那一个文件是 `src/utils/__tests__/expand-leading-tilde.test.ts`（13 条用例）。

**这不是执行缺口，是 reporter 缺口**，判定过程是三步：

1. `vitest list --filesOnly` 收集到 **361 个**测试文件（`vitest-list-files.txt`），该文件在收集结果里。
2. 该文件**单跑通过**（1 file / 13 tests passed），文件内容与 mtime（2026-11-28）都不是本阶段改动 —— 它是批次 74–82 的遗留 untracked 文件。
3. 默认 reporter 的全量摘要明确写着 `Test Files 361 passed (361)` / `Tests 3881 passed (3881)` ⇒ **361 个文件全部真的跑了**，且 3881 = 3858（stage 5 基线）+ 22（本批 6 个新测试文件）+ 1（本文档落盘后 `readme-markdown-table.test.ts` 动态生成）。

⇒ **门禁数字取默认 reporter 的 361 / 3881**。JSON reporter 的 360 / 3868 不作为门禁依据 —— 若下一环只看 JSON 报告，会误判成「少了 13 条用例」或「少跑了一个文件」。

---

## 6. 已验证 / 推断 / 未验证

### 6.1 已验证（有盘上证据）

- 改名可撤销、移动可撤销、回收站可撤销；三者的撤销入口都挂在既有作业 store 的 `getUndo` 上。
- 移动多条目时通知显示的是**目标目录**；单条目时显示完整目标路径；空集合不显示路径区块。
- 通知里的超长路径被压到 44 字符以内且保留扩展名。
- 移动后：已打开标签页路径与已关闭标签页历史**按前缀重映射**；**不**写 `lastRenamedPath`。
- 收藏/统计与目录设置在删除撤销后能恢复，且**不重复恢复已存在的条目**、**现存目录设置优先**。
- 回收站取回时，同一路径取**最近一次删除**的那条。
- 17 个语言包都带 `notifications.undo` / `notifications.undoFailed`，叶子 key 集合完全一致。
- 门禁：`npm run ts` exit 0；ESLint 19 个触碰文件 0 problems；新增 6 文件 / 22 用例全绿；全量 vitest 见 §5.1；`cargo test --lib` 1813 passed / 0 failed / 5 ignored；写集审计 `VIOLATION_COUNT 0`。
- 7 轮突变全部「好样本绿、坏样本红恰好一条、恢复后逐字节一致」。

### 6.2 推断（逻辑成立，但没有直接观测）

- `shortenPath` 在超长中文路径与 UNC 路径下的观感 —— 只在单元用例里断言了长度与扩展名，没有在真实目录树上目视确认过。
- 撤销后 `refreshDirectories` 能立刻刷新出被回退的条目 —— 只在 store/composable 层验证了调用发生，没有在真实 UI 上目视确认。
- 回收站里同一路径的多条历史条目在真实使用中足够罕见 ⇒ 「取最新一条」的规则对用户几乎无感 —— 这是对使用频率的推断。

### 6.3 未验证 / 诚实边界

- **未做真机界面验收**（见 §5.4 第 2 条）。打包产物在本阶段没有重新生成，`release/` 下仍是上一环的包。
- **未验证真实回收站目录下的取回行为** —— Rust 用例用的是 `trash` crate 的接口层，真实 `Trash` 目录（`$Recycle.Bin`）没有端到端跑过。
- **未验证跨卷移动**（把文件从 C 盘挪到 D 盘）的撤销：跨卷移动可能触发跨卷复制，回退语义与同卷移动不同，本阶段没有专门处理也没有专门测试。
- **未提交、未推送、未升版号**。

---

## 7. 本轮踩坑（留给下一环）

1. **突变脚本首版从 `node:fs` 导入 `createHash`** ⇒ 导入阶段就崩。正确来源是 `node:crypto`。崩溃发生在导入阶段，**未产生残留突变**（用 `git status` / `git diff --stat` 核对 7 个突变目标文件均为本批正常改动）。
2. **`.superpowers/` 被 gitignore** ⇒ `glob` 工具看不到 `.superpowers/sdd/b89/*`，必须用 `cmd /c dir /b` 查看。
3. **`.cmd` 脚本必须纯 ASCII**，`>>` 前留空格，先 `set "RC=%ERRORLEVEL%"` 再 `echo`。
4. **Rust 扫描测试共用一把 Mutex**：判定「只红一条」必须再跑一次 `-- --skip <目标测试>`，否则目标测试 panic 会把锁毒化，后续抢锁的测试全部以 `PoisonError` 炸掉，看起来像「打红七条」。
5. **`window.matchMedia` 桩要用 `Object.defineProperty`**：直接写 `const matchMedia = (...) =>` 会触发 `func-style` 规则；仓库 house pattern 是 `Object.defineProperty(window, 'matchMedia', { configurable: true, writable: true, value: vi.fn(...) })`。
6. **ESLint `@stylistic/object-property-newline`** 要求多属性对象每个属性单独一行；本批 9 处违规由 `npx eslint --fix` 清理，无副作用。
7. **`locale-json-format.test.ts` 钉死「文件必须逐字等于 `JSON.stringify(parsed,null,2)+'\n'`」**，且 `messages-key-alignment.test.ts` 要求 17 语叶子 key 集合完全一致 ⇒ 批量改语言包必须**整体重写 JSON**，不能做局部文本替换。
8. **目录设置按比较键存储**（Windows 下小写），存储测试的断言键要用小写比较键（如 `c:/users/aleks/old`），不能用原始大小写。
9. **`docs/` 下每个 markdown 都会给 `readme-markdown-table.test.ts` 贡献 1 条动态用例** ⇒ 新增 stage 文档会 +1 用例，**文档必须先落盘再跑最终全量 vitest**，否则数字对不上。文档里所有 markdown 表格的**表头与分隔行列数必须一致**，且数据行**不得比表头多列**。
10. **`vitest --reporter=json` 的报告可能少报一个测试文件**：本轮 JSON 报 360 文件 / 3868 用例，默认 reporter 报 361 文件 / 3881 用例，差额是 `src/utils/__tests__/expand-leading-tilde.test.ts` 的 13 条。**判定门禁数字要用默认 reporter 的摘要，或用 `vitest list --filesOnly` 对一下收集数** —— 只看 JSON 的 `testResults.length` 会误判成「少跑了一个文件」。
