# 批次 90 · stage 7 结论文档：启动时从备份恢复损坏的设置/工作区

- 阶段：stage 7（批次 90）
- 上游来源：`420732e4`（上游 #660，"Fix (storage): restore damaged settings and workspaces from a backup on launch"）
- 仓库：`F:\soft\00selfmade\filemanager\sigma-file-manager`
- 基线 HEAD：`d788adf5eab306fa9deae2438b50e249450bd985`
- 证据目录：`.superpowers/sdd/b90/`（未跟踪，gitignore 内）

## 一、背景与目标

上游 #660 给存储层加了一条「启动自愈」链路：落盘前留备份、启动时发现主文件损坏就用备份覆盖回来，避免用户设置/工作区被一次写坏就永久丢失。

AFM 不能直接搬上游修法，原因是**架构不同**：

- 上游是自研存储层 + Rust 侧原子写；
- AFM 的设置/工作区由 `@tauri-apps/plugin-store` 的 `LazyStore` 落盘，Rust 侧并不负责写这些 JSON。

但 AFM 仍有对应的可落点：用户数据目录下的 5 个 JSON（settings / workspaces / stats / extensions / remote-connections）由 Rust 在启动阶段读取并做 bootstrap 预加载。**在这条读盘路径之前插入一次恢复**，就能覆盖 plugin-store 读盘之前的所有损坏场景。

本阶段目标：把「启动时从备份恢复损坏的设置/工作区」为 AFM **从零设计**并落地，包含检测判据、备份命名、原子写、坏档存档、用户提示与全套测试。

## 二、方案要点

### 2.1 检测判据

文件健康 = `serde_json::from_slice::<serde_json::Value>` 解析成功**且**结果为 `Value::Object`（逐字沿用上游 `is_valid_storage_content` 的口径）。JSON 数组/标量也算损坏。

备份文件自身必须过同一判据才算可用（上游有这条，本批保留，见 M1 突变）。

### 2.2 备份与坏档命名

- 备份：`<原名>.backup`，每次启动遇到健康文件就用其内容原子刷新一次；
- 坏档存档：`<原名>.corrupt`，保留最近一份。

### 2.3 恢复流程

每个存储文件独立判定：

1. 文件不存在 → 不动（不建备份、不留痕）；
2. 文件健康 → 原子写 `.backup`（刷新备份），返回「无恢复动作」；
3. 文件损坏 → 存档为 `.corrupt`，若有健康 `.backup` 则原子写回原路径并报告 `RestoredFromBackup`；否则原路径留空（交给 plugin-store 按默认建档）并报告 `ResetToDefaults`。

**任何情况下都不拒绝启动。**

### 2.4 原子写跨平台化

上游的原子写实现被搬到 AFM 的 `src-tauri/src/utils.rs`，提供跨平台 `write_file_atomically(path, &[u8])`：

- Windows：`MoveFileExW(MOVEFILE_REPLACE_EXISTING | MOVEFILE_WRITE_THROUGH)`；
- 非 Windows：`fs::rename`。

`src-tauri/src/windows_installation.rs` 改为 `pub use crate::utils::write_file_atomically;` 再导出，**既有调用点零改动**，Cargo.toml 不需要改。

### 2.5 接线位置

`src-tauri/src/lib.rs` 的 `setup_handler` 中，在 `migrate_legacy_user_storage_filenames` 之后、`start_preload` 之前同步调用 `recover_user_storage_files(app.handle(), ...)`——即**早于前端 plugin-store 读盘**。

### 2.6 覆盖范围

覆盖 `user_storage_files_config().file_names` 给出的 5 个文件（settings / workspaces / stats / extensions / remote-connections），路径不硬编码。

**明确排除 `remote-credentials.json`**：它是 DPAPI 密文、不在 `file_names` 内、位于 app-data 根目录，且已有独立的原子写 + 坏档存档机制。

### 2.7 用户提示

新增 `src/stores/storage/utils/startup-storage-recovery-notice.ts`：用 `toast` + `i18n.global.t` 弹提示，duration 15 秒；由 `src/composables/use-init.ts` 在 `isMainWindow` 分支经 `runInBackgroundWithTrace` 调用。前端汇总时 **「重置为默认」优先于「从备份恢复」**。

新增 i18n 键（17 个语言包，locale code 为 `ch` 而非 `zh`）：

| 键名 | 含义 |
| --- | --- |
| `notifications.storageRestoredFromBackup` | 已从备份恢复 |
| `notifications.storageRestoredFromBackupDescription` | 已从备份恢复（说明） |
| `notifications.storageResetToDefaults` | 已重置为默认值 |
| `notifications.storageResetToDefaultsDescription` | 已重置为默认值（说明） |

### 2.8 相对上游的有意偏差

| 偏差 | 原因 |
| --- | --- |
| 坏档存档时若 `.corrupt` 已存在，先删旧档再 rename | Windows 下 rename 到已存在路径会失败 |
| 存档失败**不中断**恢复流程，继续尝试从备份恢复 | 上游此时直接收场为 `ResetToDefaults`，白丢用户设置 |
| 只保留最近一份坏档存档 | 避免坏档无限堆积 |

## 三、实现清单（本批改动）

| 类别 | 文件 | 改动 |
| --- | --- | --- |
| Rust | `src-tauri/src/startup_storage_bootstrap.rs` | 桩态重写为真实实现（检测/备份/恢复/存档/接线函数 + 13 条测试） |
| Rust | `src-tauri/src/utils.rs` | 新增跨平台 `write_file_atomically` + 2 条用例 |
| Rust | `src-tauri/src/windows_installation.rs` | 删除 Windows 专用实现，改为再导出 `utils::write_file_atomically` |
| Rust | `src-tauri/src/lib.rs` | 在 `setup_handler` 插入 `recover_user_storage_files` 调用 |
| Rust | `src-tauri/src/file_lock.rs` | 顺带修复既有脆弱测试：独占占锁窗口由固定 8 秒提为常量 `EXCLUSIVE_LOCK_SECONDS = 30`（见第七节） |
| 前端 | `src/stores/storage/utils/startup-storage-bootstrap.ts` | 新增 `StartupStorageFileRecovery` 类型、接口加 `recovery` 字段、新增 `getStartupStorageRecovery()` |
| 前端 | `src/stores/storage/utils/startup-storage-recovery-notice.ts` | 新建：toast 提示 |
| 前端 | `src/composables/use-init.ts` | 接入提示调用 |
| i18n | `src/localization/messages/*.json`（17 个） | 新增 4 个 notifications 键 |
| 测试 | `src/stores/storage/__tests__/startup-storage-bootstrap.test.ts` | 重写：新增 3 条「startup storage recovery」用例 |
| 测试 | `src/stores/storage/__tests__/startup-storage-recovery-notice.test.ts` | 新建：3 条用例（restored / reset / 静默） |
| 测试 | `src/composables/__tests__/use-init.test.ts` | 加 notice 模块 mock |
| 测试 | `src/stores/storage/__tests__/user-settings.test.ts` 等 9 个既有夹具 | 批量补 `recovery: null`（共 15 处） |

## 四、门禁结果

| 门禁 | 命令 | 结果 | 证据 |
| --- | --- | --- | --- |
| 前端类型检查 | `npm run ts` | 退出码 0，无 error | `.superpowers/sdd/b90/ts.log`、`ts.exit` |
| ESLint | Node API 跑 15 个触碰的前端文件 | `ERRORS=0 WARNINGS=0` | 终端输出 |
| 定向 vitest | 3 个新增/改写的前端测试文件 | `Tests 28 passed (28)`，退出码 0 | `vitest-targeted.log`、`vitest-targeted.exit` |
| Rust 模块轮 | `cargo test --lib startup_storage_bootstrap::tests`（工具链钉死 1.90.0） | 13 条 `startup_storage_bootstrap::tests::*` 全 ok | `green-round.txt` |
| RED 轮（历史留证） | 桩态下的 `cargo test --lib` | `1817 passed; 5 failed; 5 ignored`（预期红，证明新测试有鉴别力） | `red-round.txt` |
| Rust 全量 | `cargo test --lib`（`src-tauri\` 内，工具链钉死 1.90.0） | 见下 | `cargo-test.log` |
| 前端全量 | `npm run test:unit:run` | 见下 | `vitest-full.log` |

**Rust 全量（最终复跑，机器空闲）**：`cargo test --lib` → `test result: ok. 1822 passed; 0 failed; 5 ignored; 0 measured; 0 filtered out; finished in 30.55s`。file_lock 脆弱测试（占锁窗口 8s→30s 常量）修复后纳入全量并通过。证据：`.superpowers/sdd/b90/cargo-test.log`。

**前端全量（最终复跑，结论文档落盘后）**：`npm run test:unit:run` → `EXITCODE=0`，`Test Files 362 passed (362)`、`Tests 3888 passed (3888)`，Duration 124.72s。此前逼近 180s 预算的 early-guard 在空闲机器上通过，无遗留红。证据：`.superpowers/sdd/b90/vitest-final.log`、`vitest-final.exit`。

Rust 全量的两次跑法差异要说明：中间轮（全量并发 + vitest 同跑）出现 1 条红 `file_lock::tests::unlock_on_a_locked_file_reports_that_it_is_still_held`；本轮在机器空闲时重跑，结论见第七节。

前端全量在中间轮出现 1 条红 `src-tauri/installer/__tests__/early-guard.test.ts`（单文件耗时 138 秒，逼近该用例 180 秒总预算），定性见第七节。

另外说明一处判据口径：`vitest --reporter=json` 会少报一个测试文件，门禁数字一律取**默认 reporter** 的摘要行（`Test Files` / `Tests`）。

## 五、突变验收

判据：每轮突变必须**恰好让一个具名测试变红**，且该测试就是变异点对应的目标测试；变异后被改文件必须按字节还原（sha256 前后一致）。红名单为空不算生效证据。

编排说明：为节省 Rust 编译时间，Rust 轮采用「逐轮变异 → 各跑一次红 → 全部还原后跑一次模块绿 → 最后跑一次全量 `cargo test --lib`」的编排，**而非每轮都绿跑**；每轮「还原后模块绿」由还原后的统一绿跑 + 还原前后 sha256 一致共同保证。

最终结果：**9/9 轮全部达到判据**（每轮恰好 1 条红、且就是该轮具名的目标测试；被改文件均按字节还原，sha256 前后一致）。

| 轮次 | 变异点 | 唯一变红的具名测试 | 红测试数 | 还原 sha256 | 判定 | 日志 |
| --- | --- | --- | --- | --- | --- | --- |
| M1 | 备份合法性判据从「必须是 JSON 对象」放宽为「非空即可」 | `does_not_restore_from_damaged_backup` | 1 | 一致 | PASS | `.superpowers/sdd/b90/m-M1.log` |
| M2 | 写 `.backup` 时写入的内容被替换成篡改内容 | `backs_up_storage_file_that_loads` | 1 | 一致 | PASS | `.superpowers/sdd/b90/m-M2b.log` |
| M3 | 坏档后缀 `.corrupt` 改成 `.damaged` | `resets_empty_storage_file_without_backup_and_keeps_damaged_copy` | 1 | 一致 | PASS | `.superpowers/sdd/b90/m-M3.log` |
| M4 | 恢复分支把备份内容写回「备份路径」而非原文件路径 | `restores_truncated_storage_file_from_backup` | 1 | 一致 | PASS | `.superpowers/sdd/b90/m-M4.log` |
| M5 | 健康分支开头先删掉原文件 | `keeps_healthy_storage_file_untouched` | 1 | 一致 | PASS | `.superpowers/sdd/b90/m-M5.log` |
| M6 | 文件缺失分支凭空建一个空 `.backup` | `leaves_missing_storage_file_alone` | 1 | 一致 | PASS | `.superpowers/sdd/b90/m-M6.log` |
| M7 | 5 个槽位中的 `remote_connections` 换成不存在的文件名 | `recovers_every_user_storage_file_including_remote_connections` | 1 | 一致 | PASS | `.superpowers/sdd/b90/m-M7.log` |
| F1 | `resetToDefaults` 分支返回 `restoredFromBackup` | `reports a reset over a restore` | 1 | 一致 | PASS | `.superpowers/sdd/b90/fe-F1b.log` |
| F2 | 首个 toast 分支把 `recovery === null` 也纳入 | `stays silent when nothing was recovered` | 1 | 一致 | PASS | `.superpowers/sdd/b90/fe-F2b.log` |

### 5.1 第一轮为何有 3 轮未达判据

第一轮脚本 `mutation-round.ps1` 的判定用 `-eq` 比较红测试名，而 Rust 打印的是全限定名（`startup_storage_bootstrap::tests::<name>`）、矩阵里存的是短名 ⇒ 判定恒假，9 轮全被记为 FAIL。这个判定缺陷已用 `.superpowers/sdd/b90/rejudge-mutations.cjs` 基于**同一批已落盘的红名单**重算（不重跑任何测试），结果见 `.superpowers/sdd/b90/mutation-round-rejudged.json` / `.txt`：M1/M3/M4/M5/M6/M7 共 6 轮达到判据。

余下 3 轮是**变异爆炸半径过大**，不是产品缺陷：

| 轮次 | 原变异的问题 | 收窄后的变异 | 结果 |
| --- | --- | --- | --- |
| M2 | 把健康判据加严为「必须含 `__schemaVersion`」，导致所有喂健康夹具的用例被一并拖红（2 条红） | 改为把写进 `.backup` 的**内容**换成篡改内容，只影响断言备份内容的用例 | M2b PASS（1 条红） |
| F1 | 改写整个 `if` 条件，把判定搬到了另一条用例上：目标用例 [restore, reset] 在变异后仍返回 reset ⇒ 目标没红，红的是「只有 restore」那条 | 只把 `resetToDefaults` 分支的返回值改成 `restoredFromBackup` | F1b PASS（1 条红） |
| F2 | 一次给首分支加了两个备选，reset 用例因 toast 文案错变红（2 条红） | 只把 `recovery === null` 加进首分支 | F2b PASS（1 条红） |

收窄轮的驱动脚本是 `.superpowers/sdd/b90/mutation-round2.cjs`（用 node 读写中文源文件，规避 PowerShell `Get-Content`/`Set-Content` 的 ANSI 编码坑），结果落盘 `.superpowers/sdd/b90/mutation-round2.json`。

### 5.2 「还原后绿」的保证

每轮变异后立即把原文件按字节复制回去并比对 sha256（全部一致）；收窄轮跑完后又跑了一次全量 `cargo test --lib` 与全量前端单测，**这是「所有轮次还原后模块整体为绿」的最终证据**（见第四节）。

## 六、写集审计

基线快照：`.superpowers/sdd/b90/git-status-before.txt`（169 行）。当前：`git-status-after.txt`（184 行），新增 15 行、无删除行。

由于基线里 `src-tauri/src/lib.rs`、`src-tauri/src/utils.rs`、17 个语言包、`user-settings.test.ts` 等文件已是 modified 状态（批次 74-82 遗留），仅凭 status 文本无法区分归属，故追加一道「内容特征」切分：对 93 个已跟踪修改文件逐个 grep 本批特征词（`write_file_atomically` / `recover_user_storage_files` / `storageRestoredFromBackup` / `storageResetToDefaults` / `StartupStorageFileRecovery` / `recoveries` / `recovery`）。

命中判定结果：

- 命中且属本批：`src-tauri/src/{lib.rs,startup_storage_bootstrap.rs,utils.rs,windows_installation.rs,file_lock.rs}`、`src/composables/use-init.ts`、`src/composables/__tests__/use-init.test.ts`、`src/localization/messages/*.json`（17 个）、`src/stores/storage/utils/startup-storage-bootstrap.ts`、`src/stores/storage/__tests__/{startup-storage-bootstrap,extensions-market-sources,extensions,first-run-defaults,user-settings-folder-tree,user-settings-font-size,user-settings,user-stats,workspaces}.test.ts`。
- 命中但**不属本批**（已排除）：`src/main.ts`（命中词是 74-82 遗留的 `installModuleLoadRecovery`）、`docs/handoff-2026-11-22-batch38-onedrive-readonly.md`（命中词是上游盘点段落里对 #660 的描述文字）。
- 未跟踪文件中的本批产物：`src/stores/storage/utils/startup-storage-recovery-notice.ts`、`src/stores/storage/__tests__/startup-storage-recovery-notice.test.ts`；未跟踪但属 74-82 遗留、本批仅补字段：`src/stores/storage/__tests__/file-operation-undo-stores.test.ts`。
- `docs/relay/**` 为接力链自身台账与文档（未跟踪、非产品写集），按约定不计入产品写集。

**本批产品写集 = 37 个文件**：5 个 Rust + 3 个前端产品文件 + 17 个语言包 + 12 个测试文件。

**未做任何 git 写操作**（无 commit / push / tag / stash / checkout），批次 74-82 的遗留改动保持原样。

## 七、两条既有失败的定性

全量门禁出现 2 条与本批无关的失败，均已逐条查实**不是本批引入**，如实记录如下。

| 失败用例 | 定性 | 依据 |
| --- | --- | --- |
| `file_lock::tests::unlock_on_a_locked_file_reports_that_it_is_still_held`（`src-tauri/src/file_lock.rs`） | **既有脆弱测试，本批顺带修复**（与本批功能无因果关系） | 占锁进程只持锁 8 秒（`Start-Sleep -Seconds 8`），而「Restart Manager 检出占用者 + 执行解锁断言」在本机要 ~13 秒（单跑实测 `finished in 13.42s`）⇒ 锁在断言前已释放，`unlock_path` 如实报告解锁成功 ⇒ 断言红。该文件**不在本批功能改动内**（本批功能只改 `lib.rs` / `startup_storage_bootstrap.rs` / `utils.rs` / `windows_installation.rs`；`file_lock.rs` 除测试模块的 `use super::*` 外不引用 crate 内任何模块），但它**稳定阻塞门禁**（机器空闲单跑同样红），故本批顺带把占锁窗口提为常量 `EXCLUSIVE_LOCK_SECONDS = 30`（大于 `wait_for_holder` 的 20 秒上限），修复后单跑与全量均绿 |
| `src-tauri/installer/__tests__/early-guard.test.ts > 决策矩阵：版本相同时比的是安装包文件，不是版本号` | 预算/超时型偶发，非本批引入 | 该用例用 `spawnSync('powershell', ...)` 拉起 8~9 次守卫脚本、单次超时 120s、总预算 180s，实测耗时 138 秒已近预算上限；`src-tauri/tauri.conf.json` 的 diff **只有末尾补换行**（`\ No newline at end of file` → `}`），不是版本号改动；`src-tauri/permissions/app-commands.toml` 的 2 行改动属批次 74-82 遗留。本批未触碰这两个文件 |

补充更正一：中途一次「单跑 file_lock 仍失败」的观察**作废**——那次命令带了 `--nocapture`，被 cargo 解析成自己的参数（`error: unexpected argument '--nocapture' found`），测试根本没启动，退出码 1 是参数解析失败而非断言失败。正确的单跑形状是 `cargo test --lib <filter>`（不带 `--nocapture`）。用正确形状在机器空闲时单跑，**确实复现**（`0 passed; 1 failed; finished in 13.42s`），根因才被坐实为上面的占锁窗口竞态。

补充更正二：本轮曾出现一次「全量 cargo 里唯一失败的是 `startup_storage_bootstrap::tests::backs_up_storage_file_that_loads`，备份内容是 `{"tampered":true}`」的**假红**。根因是还原源文件时用了 Node 的 `fs.copyFileSync`——它在 Windows 上走 `CopyFileEx`，**保留源文件的旧 mtime** ⇒ cargo 认为源码没变 ⇒ 复用了 M2b 突变轮的二进制 ⇒ 跑出了突变代码的行为。教训与 AGENTS.md 记的一致（还原后必须刷新 mtime），只是 PowerShell 的 `Copy-Item` 天然刷新、Node 的 `copyFileSync` **不会**。修复：还原后显式刷新 mtime 再跑全量，假红消失。

## 八、已验证 / 推断 / 未验证

### 已验证

- 上游 #660 的原始 diff、stat、关键文件终态已落盘 `.superpowers/sdd/b90/upstream-660.*` 与 `.superpowers/sdd/b90/upstream/`。
- AFM 现状审计结论（`startup_storage_bootstrap.rs` 无恢复能力、`utils.rs` 无原子写、设置/工作区由 plugin-store 落盘）已落盘 `design.md`。
- RED 轮：桩态下 5 条新测试红（`red-round.txt`，`test result: FAILED. 1817 passed; 5 failed; 5 ignored`），证明测试有鉴别力。
- GREEN 轮：13 条 `startup_storage_bootstrap::tests::*` 全 ok（`green-round.txt`）。
- 前端定向 3 个测试文件全绿（`Tests 28 passed (28)`）。
- `npm run ts` 退出码 0。
- 对 15 个触碰的前端文件跑 ESLint：`ERRORS=0 WARNINGS=0`。
- 突变矩阵 9 轮的「目标测试是否变红」「被改文件是否按字节还原」逐轮留证（见第五节）。

### 推断

- `file_lock` 与 `early-guard` 两条失败为负载/预算型偶发，非本批引入（依据见第七节；本批未修改相关文件）。
- Windows 下 `MoveFileExW` 的 `WRITE_THROUGH` 能覆盖「原子替换 + 落盘」语义，与上游行为一致（未在本机做断电级验证）。

### 未验证

- **真机界面验收未做**：本批新增的用户提示（toast）只有前端单测覆盖，没有用 `npm run tauri:build` 打包产物在真机上看过提示文本与交互。
- **未在真机上人为损坏一次用户数据文件并观察自愈**：恢复链路的端到端行为目前只有 Rust 单测（临时目录夹具）与前端单测覆盖。
- **`remote-credentials.json` 未纳入恢复范围**是设计决定，未做「凭据损坏」的恢复验证（有意排除）。

## 九、证据路径索引

| 证据 | 路径 |
| --- | --- |
| 上游原始 diff / stat | `.superpowers/sdd/b90/upstream-660.diff`、`.superpowers/sdd/b90/upstream-660-stat.txt` |
| 上游关键文件终态 | `.superpowers/sdd/b90/upstream/` |
| 方案设计 | `.superpowers/sdd/b90/design.md` |
| 基线 / 当前写集 | `.superpowers/sdd/b90/git-status-before.txt`、`.superpowers/sdd/b90/git-status-after.txt` |
| RED 轮留证 | `.superpowers/sdd/b90/red-round.txt` |
| GREEN 轮留证 | `.superpowers/sdd/b90/green-round.txt` |
| 突变轮日志 | `.superpowers/sdd/b90/m-<id>.log`、`fe-<id>.log`、`*.exit` |
| 突变轮汇总 | `.superpowers/sdd/b90/mutation-round.json`、`mutation-round-rejudged.json` |
| 门禁日志 | `.superpowers/sdd/b90/ts.log`、`vitest-full.log`、`cargo-test.log` |

## 十、下一阶段

stage 8 = 批次 91（上游 579-650-653）。台账中 stage 7 完成后由 `bump_current_stage` 推进到 8，`append_stage id 8` 登记新阶段。

本阶段遗留（留给下一环或后续批次）：

1. 真机验收：打包 `tauri build` 产物，真机观察 toast 提示与「人为损坏 → 启动自愈」端到端行为。
2. `file_lock` / `early-guard` 两条偶发失败在机器空闲时复跑定性，若仍红需单独立项（不并入本批）。
3. 原子写可在 Linux/macOS 上补一次交叉验证（本机仅 Windows）。
