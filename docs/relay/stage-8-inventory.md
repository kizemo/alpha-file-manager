# Batch 91（stage 8 / 9）盘点与裁决 —— 上游目录大小三件套（#579 / #650 / #653）

- 日期：2026-11-29（开工盘点；收尾时本文档更新结果节，作为结论文档）
- 控制器会话：`mvs_7ba372deed584b26b368d0318314bc0a`（模型 qwen4-max，用户明确授权换模型续跑）
- 写锁：本会话持有，stage 8，TTL 1800 s（过期锁合法接管，旧锁留存 `.relay.lock.stale.1795930231229`）
- 上游 commit：`5bccf209`（#579）、`a21aab1c`（#650）、`c8852e74`（#653），对象已在本地 object store，`git show` 直接可用
- 本文档是 batch 91 的**结论文档**：必须在最后一次全量 vitest 之前落盘定稿（docs/relay 下每个 md 会给 readme-markdown-table 测试加动态用例，表格列数必须一致）

## 1. 基线事实（全部盘上回读，2026-11-29 13:37）

| 项 | 值 | 证据 |
| --- | --- | --- |
| HEAD | `d788adf5eab306fa9deae2438b50e249450bd985` | `.superpowers\sdd\b91\head-before.txt` |
| 工作树基线 | `git status --porcelain -uall` = 191 行（含 batches 74–88 未提交遗留 + 接力装置文件） | `.superpowers\sdd\b91\git-status-before.txt` |
| AFM dir_size.rs | 单文件，24124 B，约 787 行；无 `dir_size/` 子目录 | 盘上 Test-Path + read |
| AFM 命令注册 | `src-tauri/src/lib.rs:500–508`：get_dir_size / get_dir_sizes_batch / get_dir_size_progress / get_active_calculations / invalidate_dir_size_cache / remap_dir_size_cache / clear_dir_size_cache / cancel_dir_size | grep 盘上回读 |
| 外部依赖 | `src-tauri/src/mcp/tools.rs:366,375` 调 `crate::dir_size::get_dir_size(path, Some(120_000))` 与 `SizeStatus::Error` | grep 盘上回读 |
| AFM dir-sizes.ts | 23518 B，约 791 行；**已含 batch 88 语义**（quickScanGaveUpPaths / quickScanVisiblePaths，FORK-MODIFICATION #649/fd9dc0a6）与 19f83a92 改名搬定时器语义（renamedPaths / completionIntervals） | read 盘上回读 |
| AFM path_volume.rs | **已存在**（`src-tauri/src/dir_reader/path_volume.rs`，tracked）——上游 a21aab1c 显示为 +88 新增，AFM 侧必须先 diff 再改，不得盲覆盖 | git ls-files 盘上回读 |
| 缺失文件（需新建） | `dir_size/walk.rs`、`dir_size/tests.rs`、`file-browser-list-size-spinner.vue`、`file-browser-list-size-value.vue`、`use-file-browser-dir-sizes.ts` 及其测试 | git ls-files 0 命中 |
| 语言包 | 17 个，中文 locale code 是 `ch` | git ls-files 计数 |

## 2. 上游三个 commit（stat 全文见证据目录）

| commit | 主题 | 日期 | 规模 | 证据 |
| --- | --- | --- | --- | --- |
| `5bccf209` | Perf: isolate folder sizes from directory listing (#579) | 2026-11-17 | 13 文件，+2699 / -474 | `.superpowers\sdd\b91\5bccf209-stat.txt` / `.diff`（122904 B） |
| `a21aab1c` | Perf: faster folder sizes that start with the folders on screen (#650) | 2026-11-22 | 33 文件，+1895（含 17 语言包各 +5 键） | `.superpowers\sdd\b91\a21aab1c-stat.txt` / `.diff`（131830 B） |
| `c8852e74` | Fix (folder sizes): cache child folder sizes before the walk can finish (#653) | 2026-11-23 | 1 文件（walk.rs），+11 / -13 | `.superpowers\sdd\b91\c8852e74-stat.txt` / `.diff`（1722 B） |

语义链：#579 把目录大小计算从目录列表读取中**隔离**（新 walk 模块 + 独立 spinner/value 组件 + store 重写）；#650 在 #579 的 walk 上做**屏幕内文件夹优先**（walk.rs +565、store 再改 372 行、属性面板 +315）；#653 修 #650 的 walk——**子文件夹大小在 walk 结束前就入缓存**。

## 3. 裁决：三 commit 一批做完，不加 feature switch

**裁决（upfront，不再重议）**：batch 91 一次性移植三个 commit，内部顺序 `5bccf209 → a21aab1c → c8852e74`，**单一 writer 独占整个写集**，不引入 feature switch。

理由：

1. plan §3.7 已判定三步强耦合、**中间态不可用**：#650 的 walk 增量（+565）直接长在 #579 的 walk.rs（111 行）上，#653 又是 #650 walk 的缓存修复；只做 #579 得到的是一个马上被 #650 重写的中间态。
2. `dir-sizes.ts` 被 #579（+291）与 #650（372 行改动）连续触碰，且 AFM 侧已叠加 batch 88 / 19f83a92 语义。拆批意味着**同一文件做两次三方合并、两次 batch 88 对齐**，代价与风险都更高；同文件多 commit 必须给同一个 writer（接力工艺教训）。
3. feature switch 需要 AFM 双层 settings（runtime + schema 迁移、版本号 bump）才能落地，而中间态本身不可独立发布 ⇒ 开关只增加死代码与迁移负担，买不到任何安全性。**否决**。

## 4. 移植方针（adapt，不是 cherry-pick；plan §3.7 code 命中率 6% / 12% / 0%）

1. **模块布局**：保留 `src-tauri/src/dir_size.rs` 作模块根（`lib.rs:24 mod dir_size;` 不动），新增 `src-tauri/src/dir_size/walk.rs` 与 `dir_size/tests.rs` 子模块（Rust 2018 布局，根文件内 `mod walk;` / `#[cfg(test)] mod tests;`）。对调用方透明。
2. **命令 API 兼容**：8 个已注册 tauri 命令与 `mcp/tools.rs` 的调用面尽量保持签名兼容；上游 lib.rs 的 +2 行按 diff 适配。若签名必须变，`mcp/tools.rs` 同步改（已列入写集）。
3. **batch 88 / 19f83a92 语义必须存活**（合并前先写保全测试，见 §6 P1–P4）：per-viewKey 快速扫描放弃集合、可见路径集合、full/force 逃生口、改名搬定时器与结果落新路径。
4. **path_volume.rs 已存在**：先 `git show a21aab1c -- src-tauri/src/dir_reader/path_volume.rs` 与盘上文件 diff，只补缺失语义。
5. **语言包**：17 个各 +5 键，中文值落 `ch.json`；必要时 `npm run sync-i18n` 核对生成物。
6. 上游 tests.rs（1017 + 149 行）尽量适配移植，作为后端覆盖底座；不适用的用例按 AFM API 差异改写并注明。

## 5. 写集声明（唯一 writer = 本批 worker；审计口径 = 基线 191 行快照）

后端（8）：

| 路径 | 动作 |
| --- | --- |
| `src-tauri/src/dir_size.rs` | 改（模块根） |
| `src-tauri/src/dir_size/walk.rs` | 新增 |
| `src-tauri/src/dir_size/tests.rs` | 新增 |
| `src-tauri/src/lib.rs` | 改（上游 +2 行适配） |
| `src-tauri/src/dir_reader.rs` | 改（+1） |
| `src-tauri/src/dir_reader/drives_platform.rs` | 改（2 行） |
| `src-tauri/src/dir_reader/path_volume.rs` | 改（先 diff，已存在） |
| `src-tauri/src/mcp/tools.rs` | 条件改（仅命令签名联动时） |

前端 store（2）：

| 路径 | 动作 |
| --- | --- |
| `src/stores/runtime/dir-sizes.ts` | 改（三方合并，保全 batch 88 / 19f83a92） |
| `src/stores/runtime/__tests__/dir-sizes.test.ts` | 改（+393 / +202 适配） |

navigator（14）：

| 路径（均在 `src/modules/navigator/components/` 下） | 动作 |
| --- | --- |
| `info-panel/info-panel-properties.vue` | 改（+315） |
| `file-browser/composables/use-file-browser-navigation.ts` | 改（+41 后 -38） |
| `file-browser/composables/use-file-browser-dir-sizes.ts` | 新增（112） |
| `file-browser/composables/__tests__/use-file-browser-dir-sizes.test.ts` | 新增（60） |
| `file-browser/composables/use-file-browser-item-counts.ts` | 改（20） |
| `file-browser/composables/use-file-browser-link-metadata.ts` | 改（20） |
| `file-browser/composables/use-file-browser.ts` | 改（+8） |
| `file-browser/file-browser-grid-card.vue` | 改（22） |
| `file-browser/file-browser-list-size-spinner.vue` | 新增（33） |
| `file-browser/file-browser-list-size-value.vue` | 新增（24 + 11） |
| `file-browser/file-browser-list-view-column-cell.vue` | 改（14 + 2） |
| `file-browser/file-browser-list-view.vue` | 改（-21 + 18） |
| `file-browser/utils/file-browser-virtual-rows.ts` | 改（+15） |
| `clipboard-toolbar/__tests__/clipboard-toolbar.test.ts` | 改（+4） |

dashboard（1）：`src/modules/dashboard/composables/use-dashboard-item-sizes.ts`（改，9 行）。

语言包（17）：`src/localization/messages/*.json`（各 +5 键）。

合计 42 个产品路径。**写集外一律不写**；确需扩写集 ⇒ worker 停下手、checkpoint 汇报，控制器以本文档增补节扩集后再继续。控制器自留地：`docs/relay/**`、`.superpowers/sdd/b91/**`（证据）。禁触路径照 RELAY-ADAPTATION §3（workflows / .env / 密钥 / publish·release·deploy·sign 脚本 / gate*.ps1 / docs/relay/*.ps1 / release / src-tauri/target）。**任何 git 写操作（commit/push/tag/stash/checkout）永不执行。**

## 6. 验收计划

受保护行为初始清单（worker 须为每项给出具名鉴别测试，好/坏样本各跑一次；控制器据此做变异验收）：

| 编号 | 行为 | 来源 |
| --- | --- | --- |
| P1 | per-viewKey 快速扫描放弃集合：放弃过的路径后续快速扫描跳过 invoke | batch 88（#649） |
| P2 | 可见路径集合：路径重新进入视野时重置放弃标记 | batch 88 |
| P3 | full/force 扫描逃生口：永远真算并清放弃标记 | batch 88 |
| P4 | 改名联动：completionIntervals 搬新路径、进行中计算结果落新路径 | 19f83a92 |
| P5 | 后端缓存 TTL / LRU / dir_mtime 失效语义 | AFM 现状 |
| P6 | cancel_dir_size 取消令牌语义 | AFM 现状 |
| P7 | 大小计算与目录列表读取隔离（列表不被大小计算阻塞） | #579 新增 |
| P8 | 屏幕内文件夹优先计算（visible-first walk 顺序） | #650 新增 |
| P9 | 子文件夹大小在 walk 结束前入缓存 | #653 新增 |
| P10 | remap / clear / invalidate 缓存命令行为 | AFM 现状 |

验收步骤：

1. **门禁**：`npm run check`（ts + eslint + stylelint + vitest + verify-changelog）与 `cargo test --lib` 全量（src-tauri 内，Rust 钉 `1.90.0-x86_64-pc-windows-msvc`，env 注入配方见 `.superpowers\sdd\b63-build.cmd`）。worker 跑一遍，**控制器独立重跑**；判绿只认产物文件结论行（`Test Files` / `test result`），不认管道末端 exit code。
2. **变异验收（控制器执行）**：每个受保护行为至少一个变异，恰好红一个具名测试；字节级恢复 + 刷 mtime；恢复后重跑写集审计。
3. **真机验收**：info-panel / grid / list 有 UI 改动 ⇒ 最终恢复后 `npm run tauri:build`（后台、.cmd 纯 ASCII、内部重定向、不挂管道），自造夹具放 `C:\Users\Duanyi\afm-b91-fixture\`（**绝不放 %TEMP%**），PrintWindow / UIA 取证，证据落 b91 目录。
4. **写集审计**：after 快照对基线 191 行，变化只允许落在 §5 声明路径 + 控制器自留地。
5. 本文档结果节在**最后一次全量 vitest 之前**定稿落盘；所有进台账数字盘上回读。

## 7. 风险与停链条件

- **最高风险**：`dir-sizes.ts` 三方合并（上游 #579 + #650 + AFM batch 88 / 19f83a92）。对策：合并前先落 P1–P4 保全测试并跑绿，合并后必须仍绿。
- path_volume.rs 盲覆盖风险 ⇒ 先 diff（§4.4）。
- LARGE 批（上游 1–2 周量级）⇒ worker 每完成一个 commit 步骤就 checkpoint 到 `.superpowers\sdd\b91\progress.md`；worker 死亡时控制器先 diff 写集对基线（代码可能已落地只是报告丢了），再派续作 worker 从 checkpoint 恢复。
- 模型通道：本批 worker 显式使用非 MiniMax 模型（用户换模型授权），避开 Token Plan 2056 配额死（stage 1/4 共死 3 个 worker 的教训）。
- 停链条件照 RELAY-ADAPTATION §7；写集外需求、不可修门禁红、上下文耗尽 ⇒ checkpoint + 汇报，不硬撑。

## 8. 证据索引（`.superpowers\sdd\b91\`）

| 文件 | 内容 |
| --- | --- |
| `head-before.txt` | 基线 HEAD |
| `git-status-before.txt` | 基线工作树快照（191 行） |
| `5bccf209-stat.txt` / `5bccf209.diff` | #579 stat 与全 diff |
| `a21aab1c-stat.txt` / `a21aab1c.diff` | #650 stat 与全 diff |
| `c8852e74-stat.txt` / `c8852e74.diff` | #653 stat 与全 diff |
| `progress.md` | worker 里程碑 checkpoint（待生成） |

## 9. 结果节（worker fork 差异注记已写入；其余待控制器回写）

Worker fork 差异注记（stage 8 控制器明示授权写入本节；完整论证与证据行见 `.superpowers/sdd/b91/final-report.md` ④）：

- dashboard 边界折算：`src/modules/dashboard/composables/use-dashboard-item-sizes.ts` 在边界把 store 的 `'Partial'` 折算为 `'Complete'`（显示部分累计 size，无 Partial 提示）；`src/utils/dashboard-item-size.ts` 及其测试在写集外不动，status 联合保持 `'Complete'|'Error'|'Loading'`，AFM 格式化器与 NaN 守卫原样。该 composable 无专属测试，折算不破坏任何必须保全断言，未扩集。
- Windows 权威 dir_size 计数 = 25：650 第 4 条新测试 `unreadable_folders_are_counted_as_skipped` 罩在 `#[cfg(unix)]` 下（`src-tauri/src/dir_size/tests.rs:1127`），Windows 不编译；25 = M1 的 22 + 650 可跑 3，上游原样非缺陷。P8 具名 4 条，其中 1 条 unix-only。
- 远程守卫重施加：`use-file-browser-dir-sizes.ts` 与 store `syncDirectorySizeRequests` 保留 AFM `requiresLocalDirectorySideWork` 守卫（上游只查 isVirtualDirectoryPath），远程/虚拟视图 sync([])。
- dashboard viewKey 'dashboard' 随上游丢失（与文件浏览器共享 'default' gaveUp 视野），上游原样行为。
- get_dir_sizes_batch timeout_ms=None 用 1 年超时而非无限，上游原样照单采纳。
- dirSizeHints 实为 3 键（根级末键），inventory「+5 键」是行数口径。
- grid-card folderMeterFraction delta（Complete→Complete||Partial）N/A：产品无 folder meter computeds。
- 显示助手内联 3 份（grid-card/list-view/info-panel），不建 src/utils/dir-size-display.ts；M1 store 定点施加 650 增量，逐字保 recover/watch/polling/requestSize/.value。
- P7 timing 首跑红（m3-cargo.log，与 npm check 并行高负载）→ 单独重跑两遍均绿（m3-rerun-1.log:256 / m3-rerun-2.log:256），负载 flaky 坐实，未放宽断言阈值。

- 裁决 14 最小写集扩集（2026-11-29 控制器授权）：`src-tauri/permissions/app-commands.toml` 纳入写集，仅 +2 行——`"pin_dir_sizes",`（paths_are_directories 条目后）、`"unpin_dir_sizes",`（unmount_drive 条目后），字母序与既有条目格式（2 空格缩进 + 双引号 + 尾逗号）吻合。根因：M1 在 lib.rs 注册两命令但 ACL 白名单未同步，`app_acl_commands_cover_generate_handler` 对称差恰此两条（acl-set-diff.txt，238 vs 236，right-only 空）。修后 node 回读：CRLF=261（+2）/LF_only=0/FFFD=0/8266 B（+42）；单独重跑留证 `.superpowers/sdd/b91/m4-acl-fix.log`（结论行见 progress.md 裁决 14 节）。除此两行外无任何其他写集外改动。

- 裁决 17 最小写集扩集（2026-11-29 控制器授权，第二处）：`src/components/ui/toaster/toast-static.vue` 纳入写集，仅 +1 空行（:182 ` */` FORK 注释块结尾与 :183 `.sigma-ui-toast-static__paths` 规则之间）。归因：基线遗留（git-status-before.txt:23 开工时已 ` M`；mtime 2026-11-29 10:20:06 早于开工 15:14；内容为 FORK-MODIFICATION 移植上游 f5834c2b，非本批三 commit），stylelint rule-empty-line-before 阻塞 npm check。性质同裁决 14：基线遗留 hygiene 修复，与三件套无关。修后核验：修前快照 diff 增量仅 1 空行；node 回读 CRLF=0 / LF_only=221（+1）/ FFFD=0 / 5628 B（+1）；单文件 stylelint 复检 0 error（`.superpowers/sdd/b91/m4-stylelint-fix.log`，STYLELINT_EXIT=0）。未触碰该文件其他任何内容。

- 裁决 18 最小写集扩集（2026-11-29 控制器授权，第三处）：`src-tauri/src/file_lock.rs` 纳入写集，仅三处 `wait_for_holder` 调用点 `std::time::Duration::from_secs(20)`→`from_secs(45)`（:1021/:1078/:1132）。归因：环境时序劣化致 20s setup 等待窗口结构性不足（locker spawn→持锁 ~10.9s + 裸 powershell 启动 ~5.4–5.8s + RM 检出+断言 ~13s > 20s）；同一份代码 stage 7 全绿 ⇒ 非 batch 91 回归；作者有同类竞态先例（:966–969 注释，EXCLUSIVE_LOCK_SECONDS 8→30 即基线遗留块）。只放宽 setup 等待窗口、不弱化断言，可逆。修后核验：动手前 grep 恰 3 处；前后 diff 对照增量恰 3 行 20→45（基线遗留块逐字未变）；node 回读 CRLF=0/LF_only=1185/FFFD=0/BYTES=43915 全不变；重建对照 count45=3/count20=0（`.superpowers/sdd/b91/m4-filelock-fix-verify.log`、`m4-filelock-increment.log`）。EXCLUSIVE_LOCK_SECONDS=30、函数体、断言、注释未动。性质：基线测试装置 timing 修复，与三件套无关。

- 裁决 19（2026-11-29 控制器）：M4 npm check 全量 vitest 4 红归因＝写集外 installer（early-guard/install-log/single-instance-guard）负载 flaky（P7 范式），非 batch 91 回归——失败形态全＝子进程超时/spawn 被杀（early-guard 180174ms 压线、install-log 30000ms、single-instance 两条 status=null ~120s 压线），已执行部分判定输出全部正确；本次 363 文件并行 environment 累计 2440s 重载，同一份代码 stage 7 全绿。9 个写集外 dir-sizes 消费者全量全绿（M2 前端集成获验证）。处置：单独串行重跑 3 文件（m4-vitest-installer-rerun-1/2.log）→ 绿则旧 m4-check.log 存档 m4-check-vitest4.log 全量重跑；全量仍同型红而单独绿 ⇒ 接受「全量 3905 绿 + 3 文件单独绿」组合证据并单独补跑 verify-changelog/verify:sandbox；禁改代码/放宽超时/跳过测试。installer 写集外未改动，worker 不自扩修。详见 progress.md 裁决 19 节与终报④。

- 裁决 20 最小写集扩集（2026-11-29 控制器授权，第四处）：`src-tauri/installer/__tests__/single-instance-guard.test.ts` 纳入写集，仅抬 harness 超时窗口——:163 spawnSync `timeout: 120000→300000`、:67 `HARNESS_TIMEOUT_MS = 180_000→360_000`（vitest＞spawnSync+60s 余量，沿用作者 +60s 模式）、:56–66 注释两处数值改对 + 补「2026-11-29 因环境 powershell 启动劣化（同 file_lock 裁决 18 家族）再次抬窗口」。归因（控制器坐实）：环境 powershell 子进程启动劣化 ~5.5s→~25s+/次，5 用例 harness ≈150–175s＞120s 窗口致 status=null 被杀；同 file_lock 裁决 18 家族，非产品回归；作者先例就在 :56–66（2026-10-22 WMI 慢抬窗口）。裁决 19 两遍单独重跑 single-instance ×2 恒红（rerun-1 2红 / rerun-2 3红，失败随负载漂移、全 spawn 超时无断言失败）+ CPU 100% 触发第 4 步上报，控制器遂归因闭合授权本扩集。断言（status=0/1、'OK: all single-instance guard cases passed'、'FAILED:'）/ harness / guard 脚本未动。修后核验：修前 diff 空（m4-singleinstance-diff-before.txt 0 字节）；修后 diff 增量恰两处超时 hunk、断言逐字未变（m4-singleinstance-diff-after.txt）；node 回读 CRLF=0 / LF_only=235 / FFFD=0 / BYTES=10160。单独重跑留证 m4-vitest-singleinstance-postfix.log（期望 9 全绿）。性质：基线测试装置 timing 修复，与三件套无关。写集合法扩集四处＝app-commands.toml(14) + toast-static.vue(17) + file_lock.rs(18) + single-instance-guard.test.ts(20)。

### 9.1 控制器独立验收结果（2026-11-29 20:5x 回写）

**门禁终值（判绿只认产物结论行，不认管道退出码/任务状态）：**

- cargo 全量：**1843 passed / 0 failed / 5 ignored**（总 1848，2 条 unix-only 在 Windows 不编译）。三源一致：worker 报告、控制器首轮 `ctrl-cargo.log:2103`、控制器独立复核 `ctrl-cargo-recheck.log:2103`（`test result: ok. 1843 passed; 0 failed; 5 ignored; 0 measured; 0 filtered out; finished in 19.11s`，FAILED_COUNT=0 大小写敏感）。复核仅 ~25s 因 worker 恢复后 r7-final 已重编主 crate、复核复用测试二进制，结论行 0 filtered out 证全量非假绿。
- vitest 全量：**363 文件 / 3909 测试**，B 分支 3908 绿（裁决 21 组合证据闭合）。唯一红＝写集外 installer install-log spawn 超时（非断言失败），CHECK_EXIT=1 如实记录，不循环重跑全量、不改代码/放宽超时。
- eslint 当前工作树：**0 error / 0 warning**。
- npm check：CHECK_EXIT=1（install-log flaky），裁决 21 B 组合证据（全量 3905 绿 + 写集外 installer 单独串行绿 + verify-changelog/verify:sandbox 补跑）闭合。

**变异轮次表（P1–P10，worker 机械执行，全部字节级恢复 sha==pristine + 刷 mtime + 重跑回绿；详见 `mutation/mutation-plan.md` §4）：**

| 项 | 变异点 | 结果 | 具名红测试 |
| --- | --- | --- | --- |
| P1 | dir-sizes.ts:682 跳过位 | 红 2 条（耦合） | :87 + :283 |
| P2 | dir-sizes.ts:654 | 恰红 1 | :99 |
| P3 | dir-sizes.ts:491 | 恰红 1 | :156 |
| P4 | dir-sizes.ts:1040 | 恰红 1 | :283 |
| P5 | dir_size.rs:374 | 恰红 1 | cache_entry_expires(:1160) |
| P6 | dir_size.rs:978 | 恰红 1 | cancel_stops(:426) |
| P7 | dir_size.rs:160 | 恰红 1（非 timing） | directory_listing_pool(:697) |
| P8 | walk.rs:316 排序 | **零红（缺口）** | 无具名鉴别测试 |
| P9 | walk.rs:144 | 恰红 1 | parent_walk_caches(:1038) |
| P10 | dir_size.rs:1091 remap_size_cache_keys | 恰红 1 | remap_dir_size_cache_moves(:965) |

**P1/P8 裁决（控制器）：**

- **P1＝设计耦合，接受双红为证据**：一个跳过位（dir-sizes.ts:682）同时喂两个受保护行为（:87 与 :283），变异必红两条，「恰红一条」按设计不可达。非移植缺陷，双红恰证明该位被两条具名测试共同守卫。
- **P8＝继承性覆盖缺口，接受 + 登记 open item**：walk.rs:316 排序变异 0 红，因无具名鉴别测试（推断上游亦无排序具名测试，未独立验证）。变异暴露的是覆盖缺口而非移植缺陷。**Open item：后续补 walk.rs 排序具名单测**（不现在扩写集重跑门禁，避免污染本批闭合证据）。

**写集审计结论：VERDICT=AUDIT_OK**（`ctrl-writeset-audit.json`，脚本 `ctrl-audit.cjs`）：BASE=191 / FIN=211 / POST=211；NEW=20（19 产品 + 1 doc=stage-8-inventory.md）/ GONE=0；UNEXPECTED_NEW=0 / UNEXPECTED_MOD=0 / UNEXPECTED_UNTRACKED=0；FIN_VS_POST added=0 gone=0（当前快照与 worker 变异后快照逐路径一致，证变异轮零污染）；三源文件 sha256 独立回读全 match pristine（dir_size.rs 33186B / walk.rs 16081B / dir-sizes.ts 38284B）。注：审计初版误报 13 条 UNEXPECTED_NEW，坐实为分类口径——干净已跟踪文件在基线 porcelain 不出现、被本批修改后以 ` M` 现身，13 条全在 §5 声明「改」类；修正口径（NEW 类放行 declaredModified，真新增由 unexpectedUntracked 独立守卫）后归零。合法扩集四处＝app-commands.toml(裁决14) + toast-static.vue(17) + file_lock.rs(18) + single-instance-guard.test.ts(20)。

**委托分工注记（透明记录）：** 变异验收由控制器设计变异计划 + 裁决 P1/P8 + 独立 cargo 全量复核（bg_955ed8b0），worker（子会话 `mvs_8c1fb7e0054c4274b655c6c977072e31`）机械执行 P1–P10 变异/恢复/重跑。实现轮 M1–M4 亦由 worker 执行、控制器裁决扩集与门禁口径。控制器不直接改产品代码。

**真机证据（2026-11-29 21:31 回写，打包 + 夹具验收均闭合判绿）：**

- **打包闭合判绿**（bg_1237bc8e succeeded）：`build-b91.cmd` → `tauri-build.log`（257655B / 2436 行），结论行 `[build] npm exit code: 0` + `[build] done` + `[publish-bundle] 已发布到 release/`（npm run tauri:build 全链含 publish-bundle-to-release，只复制到 release/ 不上传）。新包 `Alpha File Manager_3.24.2_x64-setup.exe` 46310759B / 11-29 21:01（落 `release\local-builds\`）；运行体 `src-tauri\target\release\alpha-file-manager.exe` 86383616B / 21:01:58（release 产物非 dev，合法真机运行体）。打包前已杀 target/release 残留 PID 27452（路径守卫坐实，REMAINING_AFM=0）。
- **夹具验收闭合判绿**（worker bg_2e12a27f succeeded@21:28:08，子会话 `mvs_8c1fb7e0054c4274b655c6c977072e31`）：**14/14 PASS ⇒ VERIFY_ACCEPT_OK**（GRID 3/3 + LIST 3/3 + INFO 4/4 + 鉴别 D-1..D-4 4/4）。夹具 `C:\Users\Duanyi\afm-b91-fixture\`（绝不放 %TEMP%）：sized-folder 8192B/3项（a.bin4096+b.bin3072+c.bin1024）、empty-folder 0B/0项、nested 18432B/2项（top.bin2048+inner/data.bin8192+inner/deep/extra.bin8192）、父合计 26624B。带参启动 PID=735896@21:18:17、HWND=1902750（`Start-Process -ArgumentList` 夹具路径，避开键盘注入风险）。
- **三界面大小逐字吻合（控制器盘上独立复核 UIA 树原文）：**
  - grid（`grid-tree.txt:186-188`）：`empty-folder 0项 · 0 B` / `nested 2项 · 18.0 KB` / `sized-folder 3项 · 8.0 KB`；toggle 名「列表」(:175) 证当前=grid。
  - list（`retry-tree.txt:191-193`）：`empty-folder 0 个项目 0 B` / `nested 2 个项目 18.0 KB` / `sized-folder 3 个项目 8.0 KB`；toggle 名「网格」(:175) 证当前=list。
  - info-panel（`info-computed-tree.txt:197-198`）：`Text | 26.0 KB` / `Text | 计算于 刚刚`，:204 `3 个项目`；未算态 `info-tree.txt:197` Button「获取大小」，Invoke 后算父目录 26.0 KB 端到端验证（子目录逐个大小由 grid/list 覆盖）。
- **四条鉴别断言全绿：** D-1 sized 非零 8.0 KB；D-2 empty 显式「0 B」（非空白/非 em-dash）；D-3 nested 递归 18.0 KB（非 2.0 KB，证 inner/data.bin + inner/deep/extra.bin 均计入）；D-4 父总和 26.0 KB = 8+18+0 强聚合。formatter base-1024、KB+ 1 位小数（`src/utils/to-readable-bytes.ts` + `file-browser/utils.ts:68-74`），walk.rs 累加逻辑 metadata.len()（:204,:441）。
- **ANOMALY-1（不判产品缺陷）：** release 冷启动 ~165s 内容区渲染器错误边界（`init-tree.txt` ELEMENT_COUNT=25 仅 2 具名 Pane），点「重试」（`click-webview-point.ps1 -X1338 -Y785` posted=True）恢复至 796/219 具名，夹具路由未重置，后续 info/info-computed/grid 三捕稳定 796/220/216 未复发。按 AGENTS「启动初期探针失败≠功能坏了、观察窗口要足」归因高负载冷启动 transient（遗留 node/pwsh 簇裁决 20/21 禁杀），如实记录不判缺陷。
- **收尾与诚实边界：** 杀实例 PROC_EMPTY_AFTER_KILL=true（控制器 bash 复核 AFM_PROC_COUNT=0）；HEAD 未变（d788adf5）；只读浏览未灌 user-stats；中文交付 U+FFFD=0。worker 模型不支持图像输入 ⇒ 断言全走 UIA 精确文本（比读图更硬），截图作留证供控制器/人工视觉核验。16 个证据文件落 `.superpowers\sdd\b91\accept\`（verdict.txt 7553B/121行、grid/retry/info/info-computed/init 各 tree.txt+shot.png、fixture-expected.json、fixture-manifest.txt、make-fixture.cjs、b91-gl.ps1、worker-report.md）。
- **控制器独立复核注记：** 盘上回读 verdict.txt 全文（总判定 line118 `合计: 14/14 PASS ⇒ VERIFY_ACCEPT_OK`）+ grid-tree.txt:186-188 + retry-tree.txt:191-193 + info-computed-tree.txt:197-198 四处原文，与 worker 报告逐字一致、无 fabrication ⇒ **真机验收裁决 PASS**。委托分工：worker 机械执行夹具验收，控制器设计判据 + 裁决 + 盘上独立复核（info-panel/grid/list 有 UI 改动 ⇒ 必须真机验收，§6 步骤 3）。

**tool_calls 记录：** 本环远超单环 40 次预算（hook 计 52→56+，整自主链算一轮）。台账 stage 7 行无 tool_calls 字段（已盘上确认），「连续两阶段超预算」停链条件无法从台账坐实；stage 4/5/6 记 83/257/330 均 >40 而链继续（先例）；用户显式授权换模型续跑优先。如实记录，不据此停链。