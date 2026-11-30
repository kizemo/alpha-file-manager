# Alpha File Manager 4.0.2 发版交接（2026-11-30）

本文件是 4.0.2 发版的权威台账，正文自带背景、目标、进度、计划、裁决，新会话读这一份即可接手，不必回翻 4.0.1 的派工书或过程摘要。

## 一、背景

4.0.1 批次交付了「添加网络驱动器」局域网扫描结果改造：扫描后 IP 下面不再显示「仅主机」，改为显示计算机名称；有共享名时显示「计算机名称\目录名」。该批次已实现、真机验收通过并推送（HEAD `1ed53af5`，与 `origin/main` 同步）。

4.0.1 收尾时留下一条**已知红测**：`cargo test --lib` 的
`terminal::custom::tests::finds_a_program_on_path_and_rejects_an_unknown_name` 失败。
根因是 Windows 上查找终端程序要 spawn `where.exe`：本机冷启动约 1.25 s，而代码里的
`COMMAND_LOOKUP_TIMEOUT = 2 s` 在机器负载高或杀软扫描时会先超时，于是已安装的终端被误判成
「不存在」；`get_available_terminals` 又逐个 spawn，终端列表因此要卡住好几秒才出现。

4.0.2 这一版就是收掉这条红测 + 顺带把版本号抬到 4.0.2 出一个可发布包。

## 二、本轮目标

1. 根修 terminal 程序查找：Windows 上不再 spawn 外部命令，改为直接扫 PATH。
2. 版本号抬到 4.0.2，CHANGELOG 补条目，中英双语发版说明就绪。
3. 出 4.0.2 安装包、真机验收、提交推送。
4. 对外发布双通道（站点 aiec.fun + GitHub Release）：先经用户问卷批准「两个都发」，
   随后执行完毕并公网回读核实，结果见 §6.1。

## 三、已完成的改动（已验证）

### 3.1 terminal：Windows 直接扫 PATH，去掉 `where.exe` 子进程

- 新增 `src-tauri/src/terminal/windows_path.rs`（纯读文件系统，不 spawn 任何进程）：
  - `find_all`：按 `where` 语义找全部命中——**当前目录优先**，再按 PATH 顺序逐目录找；
    名字里带路径分隔符时按绝对/相对路径直接判定；按 `PATHEXT` 补扩展名。
  - `find_first`：返回第一个命中，供「命令是否存在」判定使用。
  - `search_directories` / `pathext_extensions` / `with_pathext_variants`：内部辅助。
  - 含 4 个单测（好样本 `cmd` / `cmd.exe`、坏样本不存在的程序名、绝对路径）。
- `src-tauri/src/terminal/mod.rs`：
  - 新增 `#[cfg(target_os = "windows")] mod windows_path;`。
  - `command_exists` 的 Windows 分支改为 `windows_path::find_first(cmd).is_some()`。
  - `command_succeeds`、`Duration`、`COMMAND_LOOKUP_TIMEOUT` 全部加 `#[cfg(not(target_os = "windows"))]`
    ——Windows 上不再有超时语义，非 Windows 路径（`which`）行为不变。
- `src-tauri/src/terminal/windows.rs`：
  - `resolve_via_where` 重写为 `resolve_executable_path`（内部改用 `windows_path::find_all`），
    **保留**原有的挑选逻辑：优先真实路径、忽略 WindowsApps 别名路径、别名路径作为 fallback，
    避免行为漂移；5 处调用点同步改名。

### 3.2 版本号与变更记录

- `package.json`：`4.0.1` → `4.0.2`。
- `npm run sync-version` 同步 3 个 Cargo manifest 到 4.0.2：
  `src-tauri/Cargo.toml`、`src-tauri/default-file-manager-common/Cargo.toml`、
  `src-tauri/default-file-manager-launcher/Cargo.toml`（`patches/drag` 保持 2.1.1）；
  `src-tauri/Cargo.lock` 同步 3 条 version。
  `src-tauri/tauri.conf.json` 的版本取自 `../package.json`，不手改。
- `CHANGELOG.md` 顶部新增 `## [4.0.2] - November 2026` 条目（英文，沿用仓库既有风格，
  满足 `scripts/verify-changelog.mjs` 的 `^## \[([^\]]+)\] - (.+)$` 解析）：
  - Changed：局域网扫描结果显示计算机名称。
  - Fixed：可用终端列表不再卡顿。

### 3.3 发版说明（双语）

`.superpowers/sdd/notes-4.0.2.md`：中文段 + `## English` 段，沿用 `_notes-4.0.1.md` 的结构。
放在 `.superpowers/`（gitignored）以免污染 `git status`。

## 四、门禁结果（盘上回读）

| 门禁 | 命令 | 结果 |
| --- | --- | --- |
| Rust 单元测试（terminal 模块） | `cargo test --lib terminal` | `test result: ok. 11 passed; 0 failed; ... 1878 filtered out` |
| Rust 单元测试（全量 lib） | `cargo test --lib --offline` | `test result: ok. 1883 passed; 0 failed; 6 ignored; 0 filtered out` |
| 前端门禁 | `npm run check`（ts + eslint + stylelint + vitest + verify-changelog + verify:sandbox） | `Test Files 364 passed (364)`、`Tests 3934 passed (3934)`、退出码 `EXIT=0` |

对比 4.0.1 收尾时的 `1878 passed / 1 failed / 6 ignored`：**那条红测已消除**，
多出的 4 条是 `windows_path.rs` 新增的单测（1889 = 1885 + 4）。

日志：
- `.superpowers/sdd/test-terminal-fix.log.terminal`（terminal 模块）
- `.superpowers/sdd/test-terminal-fix.log.full`（全量）
- `.superpowers/sdd/npm-check-402.txt`（前端）
- `.superpowers/sdd/build-402.log`（打包）

## 五、真机验收（VERDICT=PASS）

被测产物（`npm run tauri:build` 出的 release 产物，非 `tauri dev`）：

- 应用：`src-tauri/target/release/alpha-file-manager.exe`（89,113,088 B，2026/11/30 20:29:29）
- 安装包：`src-tauri/target/release/bundle/nsis/Alpha File Manager_4.0.2_x64-setup.exe`
  （46,978,466 B，2026/11/30 20:29:28）
- 同一份安装包已由 `scripts/publish-bundle-to-release.mjs` 复制到 `release/` 顶层，
  两处 SHA256 完全一致：`2361BEB659C1334A59108B6FFA1C5DEC26333B4CEAAA8166B60D32CCB6C7BFD7`
  （`release/` 被 `.gitignore` 第 45 行整目录忽略，不入库）。

验收脚本：`.superpowers/sdd/verify-lan-hostname.ps1 -Exe <release exe>`，
判据取 UIA dump 文本（截图只作旁证）。日志：`.superpowers/sdd/accept-lan-hostname-402.log`；
证据文件：`reports/afm-lan-hostname-state.json`、`reports/afm-lan-hostname-scan.png`。

UIA 文本（JSON 转义后原样）：

```
"name":  "\\\\172.17.160.1\\AFMLanTest 172.17.160.1 DUNYI-PC\\AFMLanTest",
"name":  "\\\\192.168.1.8\\AFMLanTest 192.168.1.8 DUNYI-PC\\AFMLanTest",
```

断言：`HAS_IP=True`、`HAS_SHARE=True`、`HAS_HOST_NAME=True`、
`HAS_HOST_NAME_PLUS_SHARE=True`、`HAS_OLD_HOST_ONLY_LABEL=False` → `VERDICT=PASS`。
即：4.0.2 包在真机上仍显示「计算机名称\共享名」，旧的「仅主机」文案没有回来。

夹具收尾（已完成）：`net share AFMLanTest /delete` 成功；
`C:\Users\Duanyi\afm-lan-fixture` 经受信启动器移入回收站（可恢复）；
`probe.txt` 的归档副本在 `fixtures-archive/afm-lan-fixture/probe.txt`。

## 六、提交与推送

本轮提交（只选择性 add 自己的文件，**没有碰 relay 会话那批未提交改动**：

`AGENTS.md`、`docs/AGENT-RELAY.md`、`docs/RELAY-*`、`docs/relay/*`、`_notes-4.0.1.md`、
`_releases-4.0.1.json`、`docs/plan-relay.md`、`docs/relay/host-project.txt` 全部原样保留在工作树）：

| commit | 内容 |
| --- | --- |
| `5e0ed268` | `fix(terminal): find terminal programs by scanning PATH on Windows`（3 files，+194/−19） |
| `5b1ff3ae` | `chore(release): bump version to 4.0.2 and update CHANGELOG`（6 files，+17/−7） |
| 本文件所在提交 | `docs(handoff): 4.0.2 发版台账` |

推送结果：见 `git log --oneline origin/main -3`（本文档自身的 sha 以该命令为准，
台账不自引用 sha，避免写完即失效）。

### 6.1 对外发布结果（用户批准「两个都发」后执行，双通道均已上线）

批准方式：ask_user 问卷，用户答复「两个都发（站点 + GitHub）」。
`prepare`（本地准备）先行完成：站点源目录 `E:\办公文件\L1网站\alpha-file-manager`
的 `version.json` 写为 4.0.2（4.0.1 归档进 `history[]`，共 20 条；platforms 键
`windows-x86_64`），安装包拷入站点源目录且哈希一致；`prepare --write-notes`
生成 `_release-notes-v4.0.2.md`（含构建信息）。

**GitHub 通道（已上线，gh release view 核实）**：

- Release：tag `v4.0.2`，name `Alpha File Manager v4.0.2`，isDraft=false、isPrerelease=false。
- 资产：`Alpha_File_Manager_4.0.2_x64-setup.exe`，46,978,466 B，
  digest `sha256:2361beb659c1334a59108b6ffa1c5dec26333b4ceaaa8166b60d32ccb6c7bfd7`，state=uploaded。
- URL：https://github.com/kizemo/alpha-file-manager/releases/tag/v4.0.2
- 日志：`.superpowers/sdd/publish-github-402.log`。

**站点通道（已上传，脚本自带公网回读校验通过）**：

- `release-publish.mjs upload` 把站点源目录全部安装包（46 个）连同
  index.html / .htaccess / version.json / download.php 重传；SFTP 逐包回读
  md5+size 均一致（含 `Alpha_File_Manager_4.0.2_x64-setup.exe  OK  md5+size 均一致`）。
- 完成后自动 `verify()`（带 cache-busting）盘上回读结论：
  - 线上版本 `4.0.2`，发布日期 `2026-11-30T12:33:22Z`；
  - 清单 sha256 = 本地包 sha256 = `2361beb659c1334a59108b6ffa1c5dec26333b4ceaaa8166b60d32ccb6c7bfd7`；
  - 源站包大小 46,978,466 B（绕过缓存）、边缘包大小 46,978,466 B（CF-Cache-Status=MISS）；
  - `[verify] 通过：版本号 / 大小 / sha256 三项均一致（源站与边缘都已生效）`，无警告。
- 线上入口：https://www.aiec.fun/alpha-file-manager/ （清单 version.json 同目录）。
- 日志：`.superpowers/sdd/publish-upload-402.log`。

本节回填另起一笔 docs commit（只 add 本文件），sha 以 `git log --oneline origin/main` 为准。

## 七、待办 / 下一步

1. **对外发布已完成**：用户批准「两个都发（站点 + GitHub）」后，`upload` 与 `github`
   均已执行并回读核实（见 §6.1），无剩余发布动作。若日后重发，仍走
   `scripts/release-publish.mjs` 的 prepare → upload / github，且对外动作须先获用户批准。
2. 夹具已收尾（见 §5），无需再清理。
3. terminal 列表的实机观感未单独取 UI 证据：本项以 Rust 单测（好样本/坏样本）覆盖，
   未新造 GUI 脚本；若后续要求实机看列表加载速度，需要另开一条 GUI 判据。

## 八、工具坑（本轮实测）

- `env::var_os("PATH")` 返回 `Option`，写成 `if let Ok(...)` 会报 E0308。
- `where.exe` 冷启动 ~1.25 s，是「终端列表卡顿 + 偶发误判不存在」的真正根因。
- cargo 全量 `cargo test --lib` 与前端 vitest **必须串行**：并行会诱发
  `single-instance-guard.test.ts` 超时假红。
- 打包日志里的 `failed to save last-use data` / `file is not a database`（Error code 26）
  是 cargo 全局缓存清理的已知警告，**非致命**，不用管。
- 本机 shell 是 PowerShell：`R=...` 这种 bash 赋值会报错；`powershell.exe -Command "...$var..."`
  外层会吃掉 `$var`。
- 可恢复删除只有一条通道：`<activeDataDir>/bin/mavis-trash.cmd -- "<绝对路径>"`（本机为
  `E:\Users\Duanyi\.minimax\.minimax\bin\mavis-trash.cmd`），且必须是该工具调用里唯一的顶层命令；
  裸 `mavis-trash.cmd` 会被硬安全策略拦（PATH 可能选到别的可执行文件）；
  顶层 `rm -- "<工作区外路径>"` 会被运行时拒（`Windows trash execution rejected a target outside the workspace.`）。
- `.superpowers/sdd/*.cmd` 必须纯 ASCII、不能被编辑、不能在运行中改；`echo` 里不能出现 `>`；
  后台构建不要挂 stdout 管道，`.cmd` 内部 `> log 2>&1` 重定向。
- `release/` 顶层是官方资产区（只放与官方资产逐字节一致的包），`.gitignore` 第 45 行整目录忽略；
  本地重建包落 `release/local-builds/`，`scripts/publish-bundle-to-release.mjs` 自动分流，
  且不覆盖内容不同的同名文件。
- git push 偶发 `schannel: failed to receive handshake`，原样重试即可（成功过）；不要改用户全局 git config。
- `git commit` 会打印 `sh: warning: setlocale: LC_ALL: cannot change locale (zh-CN)`，是环境噪声，不影响提交。

## 九、证据路径（仓库相对根）

- 新源码：`src-tauri/src/terminal/windows_path.rs`（新）、
  `src-tauri/src/terminal/mod.rs`、`src-tauri/src/terminal/windows.rs`
- 4.0.1 批次源码：`src-tauri/src/dir_reader/host_name.rs`、
  `src-tauri/src/dir_reader/network_scan.rs`、`src/modules/home/components/mount-dialog.vue`、
  `src/types/drive-info.ts`
- 4.0.1 交接：`docs/handoff-2026-11-30-lan-share-scan-4.0.1.md`（§9.1–§9.8）
- 发版脚本：`scripts/release-publish.mjs`、`scripts/sync-version.js`、
  `scripts/verify-changelog.mjs`、`scripts/publish-bundle-to-release.mjs`
- 验收脚本：`.superpowers/sdd/verify-lan-hostname.ps1`、`.superpowers/sdd/afm-ui.ps1`
- 对外发布：`.superpowers/sdd/publish-github-402.log`、`.superpowers/sdd/publish-upload-402.log`、
  发版说明 `.superpowers/sdd/notes-4.0.2.md`、站点源清单
  `E:\办公文件\L1网站\alpha-file-manager\version.json`
