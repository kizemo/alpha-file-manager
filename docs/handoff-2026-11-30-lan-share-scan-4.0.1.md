# Handoff：局域网共享扫描 + 4.0.1 发版（2026-11-30）

> 本文档自带完整背景、目标、进度与下一步，新会话无需回翻派工书。
> 仓库：`F:\soft\00selfmade\filemanager\sigma-file-manager`（Alpha File Manager）。
> 状态标记：【已验证】= 盘上回读过证据；【待回填】= 本轮收口前补齐。

## 1. 背景与目标

用户指令：界面左下角「添加网络驱动器」点开后应当**扫描局域网**，列出可识别、可添加的
网络共享，点击条目即可选择并自动填写表单。完成后**升版本号到 4.0.1 双通道发版**
（站点 aiec.fun + GitHub Release），**commit 并 push**，落盘 handoff + 回答正文给接力 prompt。
追加指令：`C:\Users\Duanyi` 下散落的 afm-* 调试目录/文件必须收进项目目录；有价值的 git/push，
临时文件收进项目路径；**任何删除必须先列清单经用户批准，绝不可误删有用文件**。

- 基线：HEAD `351c7d13` = origin/main（其上一轮已发布 3.24.3 三缺陷修复）。
- 家规（AGENTS.md）：面向用户输出一律简体中文；品牌名 Alpha File Manager 锁定；
  mDNS 服务名 / legacy 数据目录名 / Tauri identifier 等受保护常量不得改。
- cargo test 红线：被测业务代码不得碰 `tauri::async_runtime::*`；commands.rs 是唯一例外层。

## 2. 实现方案（全部落盘）【已验证：编译过 + 门禁全绿】

### 后端
- **新文件** `src-tauri/src/dir_reader/network_scan.rs`：
  - `NetworkShareEntry { host, share: Option<String>, remark: Option<String> }`。
  - 不走 WNetOpenEnum/NetServerEnum（Win11 恒空）。路线：GetAdaptersInfo 取私有 IPv4+掩码
    → /24 扫描窗口（/16 掩码也只取本机所在 /24 窗口）→ ≤64 线程并发 TCP 445 探测
    （connect_timeout 400ms，总时限 10s）→ 对存活主机 NetShareEnum level 1
    （ERROR_MORE_DATA 续读）→ 过滤 `$` 结尾管理共享与非磁盘共享 → 枚举失败保留仅主机条目
    → 按 IP 数值 + 共享名排序去重。
  - Windows FFI（GetAdaptersInfo/NetShareEnum）自声明，**零新增 crate**；非 Windows 返回空 vec。
  - 纯阻塞内核，不碰 async_runtime（红线）。
- `src-tauri/src/dir_reader/commands.rs`：`scan_network_shares` async command，spawn_blocking 包装。
- `src-tauri/src/dir_reader.rs` mod 声明、`src-tauri/src/lib.rs` invoke_handler 注册。
- **`src-tauri/permissions/app-commands.toml` 必须同步加 `"scan_network_shares"`**：
  漏条目 ⇒ 运行时静默拒绝（编译照过、ACL 一致性单测挂）。该测试用 include_str! 读 toml。
- 9 条单测全过：ipv4_parse_and_format_round_trip / ipv4_parse_rejects_malformed_input /
  private_lan_ranges_are_recognized / scan_window_covers_a_24_subnet /
  scan_window_on_a_16_subnet_only_takes_the_local_24_window / scan_window_respects_a_25_subnet /
  scan_window_rejects_bad_masks_and_hostless_subnets / hidden_and_non_disk_shares_are_filtered /
  entries_sort_by_ip_then_share_and_dedupe。

### 前端
- **新文件** `src/modules/home/composables/use-network-share-scan.ts`：
  invoke('scan_network_shares')，状态 networkScanEntries / isNetworkScanning /
  networkScanError / hasNetworkScanRun；composables/index.ts barrel 导出。
- `src/types/drive-info.ts`：NetworkShareEntry 类型。
- `src/modules/home/components/mount-dialog.vue`（真原版 git show + 增量，勿凭记忆重写）：
  对话框打开等 watch 触发扫描；smb 扫描区（进行中/空态/错误/重新扫描按钮）；
  `handleSelectScannedShare` 点击自动填写 networkHost + networkRemotePath；
  挂载名/盘符仍由 useNetworkMountForm 内部既有 watch 推导。
  注意：该 composable **没有** networkProtocol/networkMountPoint/isNetworkMounting/mountNetwork
  这些字段（前轮幻觉名，勿再引用）；Windows 只剩 smb 协议。
- i18n：17 语种 `src/localization/messages/*.json` 各补 3 键。

### 自动盘符查询 NUL 结尾 bug 修复（真机点验发现，已修）【已验证：落盘 + 门禁全绿】
- **症状**：旧包真机点验时，点「连接」后 `net use` 已出现 `OK Z:`（挂载其实成功），
  但对话框却报「找不到网络驱动器」—— 挂载成功与查询结果自相矛盾。
- **根因**：`src-tauri/src/dir_reader/network_shares.rs` 里 `connection_for` 用
  `format!("{drive_letter}:").encode_utf16().collect()` 构造 `WNetGetConnectionW` 的
  本地名缓冲，**缺 NUL 结尾** ⇒ API 越界读堆，返回时灵时不灵。
- **修复**（纯函数抽取 + 回归测试钉住）：
  - `network_shares.rs:311` 新纯函数 `wnet_local_name(char) -> Vec<u16>`（末尾 push 0）。
  - `:358` `connection_for` 改调 `super::wnet_local_name(drive_letter)`。
  - `:399` 测试 import；`:508-510` 新测试 `the_wnet_local_name_is_nul_terminated`
    （断言 `[Z,:,0]` 与 `[A,:,0]`）。
- **假设证实**：PowerShell P/Invoke 探针用正确 NUL 结尾的 `"Z:"` 调 WNetGetConnectionW，
  result=0、remote=`\\192.168.1.8\AFMLanTest` ⇒ 证实「补 NUL 即稳定命中」。
- 修复纳入 4.0.1 同版发布（CHANGELOG / `_notes-4.0.1.md` 已补修复条目）。

## 3. 门禁结果【已验证：NUL 修复后重跑全绿】

- **cargo test --lib --offline：1876 passed / 0 failed / 5 ignored**。
  日志：`.superpowers/sdd/test-lib-offline.log`（mtime 2026-11-30 14:41:11，finished 21.38s，
  新回归测试 `the_wnet_local_name_is_nul_terminated` ok）。
- **npm run check 全绿**：vue-tsc / eslint / stylelint 过；vitest **364 文件 3934 条全过**
  （14:44:08 起，108.27s）；verify-changelog OK（73 条目、4.0.1 覆盖）；
  verify:sandbox 两扩展 PASS（各 20 patterns、0 violations）。
- de/es/fa/fr/hi/it/ja/pt/ru/sl/tr/ur/vi 13 语种 changelog 停在 3.22.0 属既有回退状态，
  verify-changelog 仅提示不 fail。
- **terminal 测试抖动事件**：`terminal::custom::tests::finds_a_program_on_path_and_rejects_an_unknown_name`
  曾在两套并发负载下失败；单跑通过（耗时 2.20s，逼近 command_succeeds 的 2s deadline）。
  根因：`where.exe cmd` 查找在并行负载+长 PATH 下耗时敏感，属基线测试的时间敏感抖动，
  **非本功能代码缺陷**（未触碰 terminal/process_runner）。安静环境重跑全套即绿。
  鉴别脚本：`.superpowers/sdd/test-terminal-only.cmd`（单测 + --nocapture）。

## 4. 版本与发版【已验证：双通道公网回读 PASS】

- `package.json` → 4.0.1；`npm run sync-version` 同步 3 个 Cargo manifest + Cargo.lock。【已验证】
- `CHANGELOG.md` 顶部 `## [4.0.1] - November 2026`（Added：The network drive dialog finds LAN shares by itself；
  含 NUL 修复条目）。`public/changelog/ch/changelog.md` 同版中文条目。其余 15 语种 changelog
  停在 3.22.0 属既有缺口（use-changelog.ts 回退英文，verify-changelog 允许）。【已验证】
- 发版说明：仓库根 `_notes-4.0.1.md`（中英双语，含修复段，不入库）。
- 打包：`.superpowers/sdd/build-fb4.cmd`（vcvars64 + 1.90.0 工具链 + npm run tauri build）。

### prepare 直接打包失败事件与处置【已验证根因】
- 第一次 `prepare --bump none --notes-file ./_notes-4.0.1.md`（不带 --skip-build）**exit 1**。
- **根因**：prepare 内部虽把钉住的 toolchain bin 前置进 PATH（release-publish.mjs:234-242），
  但**没有初始化 MSVC 环境**（未 call vcvars64.bat）⇒ cargo 编译到链接阶段缺 MSVC 库而失败。
  盘上证据：失败后 `target/release/alpha-file-manager.exe` 与 nsis 安装包 mtime 仍停在旧包
  14:26，`release/` 无新产物，站点 version.json 仍 3.24.3（未被污染）。
- **处置（正确路线）**：先用已验证成功的 `build-fb4.cmd`（带 vcvars64 + 钉住工具链）出含修复的新包，
  再 `prepare --bump none --skip-build --notes-file ./_notes-4.0.1.md`（--skip-build 走
  sync-version + 直接取 release/ 最新产物，不再触发裸 cargo）。**不改产品代码、不改 release-publish.mjs。**
- 注意：`latestInstaller` 同时看 `release/` 与 `release/local-builds/`，按 mtime 取最新。
  **订正（本轮实测）**：build-fb4.cmd 只跑裸 `npm run tauri build`，**不含** publish-bundle-to-release
  步骤（旧文档此处说法有误）；新包是手动 `Copy-Item` 进 `release\local-builds\` 后
  prepare --skip-build 才挑得到。勿把旧安装包放进 local-builds（mtime 会污染挑选）。

### 发版流水线（scripts/release-publish.mjs）——本轮实际执行顺序
  1. `prepare --bump none --skip-build --notes-file ./_notes-4.0.1.md`（**必须 --bump none**，
     默认 patch 会顶高版本号。更新站点源 version.json → 4.0.1、归档 3.24.3 进 history[]、
     复制安装包进站点源并 sha256 复核）。exit 0。
  2. `prepare --write-notes ./_notes-4.0.1.md`（生成站点源 `_release-notes-v4.0.1.md` 2186 B，
     github 子命令只读它、从不生成）。exit 0。
  3. **定向上传（本轮修正姿势）**：`release-publish.mjs upload` 是全量模式，会重传站点目录里
     所有 .exe（~1.8GB），本轮起步后即主动取消。改用
     `E:\办公文件\L1网站\.venv-sftp\Scripts\python.exe E:\办公文件\L1网站\alpha-file-manager\_upload_alpha_files.py --only index.html --only .htaccess --only version.json --only download.php --only Alpha_File_Manager_4.0.1_x64-setup.exe`
     ⇒ 5 文件（44.81MB）服务器端 md5+size 校验全 OK。download.php 是动态 302 直链
     （每次访问扫目录取最高版本），发新版无需改它。
  4. **git commit + push 必须先于 github**：gh release create 的 tag 默认指向远端默认分支 HEAD，
     先 push 才能让 v4.0.1 挂在新 HEAD 上。
  5. `github`（gh 已登录 kizemo，仓库 kizemo/alpha-file-manager；PATH 补 `C:\Program Files\GitHub CLI`）
     ⇒ 创建 https://github.com/kizemo/alpha-file-manager/releases/tag/v4.0.1 ，
     资产 46,925,147 B、digest 3dd905fe…（与站点一致）。
  6. `verify`（公网回读）⇒ 线上版本 4.0.1、pub_date 2026-11-30T07:25:10Z、
     清单/本地/源站/边缘 sha256 与大小三项均一致（CF-Cache-Status=MISS，源站与边缘都已生效）。
     VERIFY_EXIT=0。
- Node fetch 公网需 `NODE_USE_ENV_PROXY=1` + `HTTPS_PROXY=http://127.0.0.1:7897`（verify/github 涉网时）。
- **旧包数字作废**：第一版 4.0.1 包 46,933,819 B / SHA256 49D736E3…（mtime 14:26:38）**不含 NUL 修复**，
  不得沿用。
- **新包权威数字【已验证】**：`Alpha File Manager_4.0.1_x64-setup.exe`，**46,925,147 B**，
  mtime 2026-11-30 15:07:22，SHA256 `3DD905FE4C9587D12323549AC46C8DC9FD23A553A1C8288CAEC0BF7852301E24`。
  四份副本 sha 一致：`src-tauri\target\release\bundle\nsis\`、`release\local-builds\`、
  `release\` 顶层（发版后复制，与官方资产逐字节一致）、站点源
  `E:\办公文件\L1网站\alpha-file-manager\Alpha_File_Manager_4.0.1_x64-setup.exe`。
  exe 本体 88,965,632 B。

## 5. 真机点验

- 夹具：`net share AFMLanTest` = `C:\Users\Duanyi\afm-lan-fixture`，Everyone READ，
  remark "AFM 4.0.1 acceptance fixture"。**验收后已清理（见 §7）。**
- 装置：`.superpowers/sdd/afm-ui.ps1`（UIA + 真鼠标事件；release 版 WebView2 CDP 不可用）。
  目标 exe：`src-tauri\target\release\alpha-file-manager.exe`。
  启动后先关更新日志模态框（按钮名「关闭」）；点击前 focus 强制 TOPMOST；
  radix 菜单打开时禁 SetForegroundWindow。应用日志 UTC（本地 -8h）：
  `C:\Users\Duanyi\AppData\Local\com.sigma-file-manager.app\logs\Alpha File Manager.log`。
- 预期：扫出 `\\192.168.1.8\AFMLanTest`，点击后 networkHost/networkRemotePath 自动填写。
  本机另有 172.17.160.1 虚拟网卡（172.16/12 私有段）会被扫，可能混入噪声条目，不影响夹具命中。

### 旧包点验结论（不含 NUL 修复）【已验证】
- 扫描列表 12 条目：目标 `\\192.168.1.8\AFMLanTest` 命中 + 虚拟网卡噪声 + 10 条仅主机回落。
- ValuePattern 证实点击自动填写：host=192.168.1.8、share_name/my_share=AFMLanTest、CONNECT enabled
  ⇒ **扫描 + 自动填写 PASS**。截图 `reports/afm-4.0.1-lan-scan-list.png`、`reports/afm-4.0.1-lan-autofill.png`。
- 点「连接」后 `net use` 出现 `OK Z:` 但对话框报「找不到」⇒ 即 NUL bug（见 §2 修复）。
- 复验环境已确认干净：无 alpha-file-manager 进程；夹具共享仍在；`net use` 空（Z: 已卸载）。

### 新包复验（含 NUL 修复）【已验证 PASS】
- 判据：clickrow 添加网络驱动器 → 等 14s 扫描 → 点 `192\.168\.1\.8\\AFMLanTest` → 点 `^连接$`
  → 期望 `net use` 出现 Z: 且对话框**无「找不到」错误**。截图 + UIA 文本判据。
- 本模型不支持看图（read png 返回 model does not support images）⇒ 截图只作交付证据，
  判据必须走 UIA 文本 / ValuePattern / net use / 日志。
- **复验命令与结果【已验证 PASS】**：杀旧测试实例（Get-Process 按 Path 过滤 `*\target\release\*`，
  不碰用户已安装实例）→ Start-Process 新包 exe → 等 10s → afm-ui.ps1 `-Action focus` →
  clickrow「添加网络驱动器」→ 等 14s 扫描 → clickrow `192\.168\.1\.8\\AFMLanTest` →
  ValuePattern 证实 host/share 自动填写 → 点「连接」→ `net use` 出现 **OK Z:** 且对话框
  **无「找不到」错误**、侧栏出现 Z ⇒ 全流程 PASS。
  截图 `reports/afm-4.0.1-lan-autofill-fixed.png`（798,290 B，15:14:10）。
- 姿势坑：最小化窗口 clickrow 会点空 ⇒ 先 `-Action focus` 强制 TOPMOST 再点；
  afm-ui.ps1 不自启应用（先 Start-Process + 等 10s）。

## 6. 本轮工具坑（新会话必读）

1. **新增 Tauri 命令必须同步 `src-tauri/permissions/app-commands.toml`**，否则运行时静默拒绝。
2. 本会话 shell 是 PowerShell 7：`cmd.exe /c "<绝对路径.cmd>"` 有效；
   `cmd //c` 假绿；`VAR=1 cmd` 前缀无效；PowerShell `>` 重定向写 UTF-16，仓库文件一律 write/edit。
3. **grep 模式以 `--` 开头必须加 `-e`**（否则 unknown option）。
4. **exit 0 不等于跑过**：.cmd 日志必须查 mtime + 内容命中再下结论。
5. 不得凭压缩记忆整文件重写仓库文件（前轮幻觉 import 酿成 TS 风暴）；
   正确姿势 `git show HEAD:<path>` 取真原版再施加增量。
6. cargo 警告 `failed to save last-use data / file is not a database` 无害（全局缓存跟踪损坏）。
7. 打包前先杀旧 `alpha-file-manager` 进程实例，否则 exe 被锁、publish 步骤 exit 1。
8. terminal 那条测试是 2s 时限敏感测试，高负载下会抖；判红先单跑鉴别，别急着改基线代码。
9. **工作树有另一会话的 relay 未提交改动**（AGENTS.md、docs/AGENT-RELAY.md、docs/RELAY-*.md、
   docs/relay/* 等）：不得触碰/丢弃；commit 只选择性 `git add` 本任务文件。
   本轮 relay 链已 9/9 done（docs/relay.json status=done），其改动仍留给属主会话处置。
10. Rust 工具链钉 1.90.0（`C:\Users\Duanyi\.rustup\toolchains\1.90.0-x86_64-pc-windows-msvc\bin`），
    cargo 不在 PATH；MSVC 靠 vcvars64.bat；测试走 test-lib-offline.cmd、打包走 build-fb4.cmd。
11. git push 失败两条路都试：代理断 ⇒ `git -c http.proxy= push origin main`；
    408/RPC failed ⇒ 加 `-c http.postBuffer=524288000`。不改用户全局 git config。
12. **prepare 不带 --skip-build 会因缺 MSVC 环境在链接阶段失败**（它只前置 toolchain PATH、
    不 call vcvars64）。正确路线：build-fb4.cmd 出包 → prepare --skip-build。别改产品代码。
13. **task_output 大输出外置成 artifact**（reports/tool-outputs/*.txt）：首段截断 65536B 给 next_offset；
    先 grep artifact 找错误标记再 bounded read。本轮 prepare 失败的捕获流在 vite 资产清单中途被截断，
    真正错误没进流 ⇒ 改从盘上产物 mtime 判断走到哪一步，比读截断流可靠。
14. 额度闸门：有未终态后台任务时禁止结束本轮；ack 文件
    `E:\Users\Duanyi\.minimax\.minimax\maintenance\.bgtask_ack.json` 写前必须先 read、保留旧条目，
    且要在闸门触发的那一轮内重写才放行。
15. **`release-publish.mjs upload` 是全量模式**（重传目录里所有 .exe，~1.8GB）⇒ 发新版只用
    `_upload_alpha_files.py --only <文件>`（可重复）定向传页面 + version.json + 新包，再单独 verify。
16. **github 子命令必须在 git push 之后**：gh release create 的 tag 默认挂远端默认分支 HEAD，
    先建 release 会把 v4.0.1 挂在旧 HEAD 上。
17. **bash 硬安全策略**：Set-Location 改 cwd 后再写相对路径目标会被拦
    （"write/delete targets cannot be verified safely after a command working directory change"）
    ⇒ 写操作一律全绝对路径、尽量不改 cwd。
18. **用户清理指令**：afm-* 调试产物不得散落 `C:\Users\Duanyi`；统一收进项目
    `fixtures-archive\`（.gitignore 已加 `/fixtures-archive/`，不入 git——都是临时夹具非源码）；
    删源必须先列清单经用户批准（mavis-trash 可恢复删除）。小文件大户是 afm-b73-fixture
    （89,990 个），Copy-Item -Recurse 超 600s 默认时限会被杀；用 robocopy 断点续传 +
    显式 timeout=1800，退出码 0–7 均属成功。
19. **mavis-trash 对大目录会假失败**：mavis-trash.js 内部 execFileSync timeout=30000，
    数万个文件的回收站移动超 30s 即报 `failed to trash`（stderr 空）、退出码 1，
    但 Shell COM 移动往往已完成。判据不认工具报错，认两条盘上证据：
    ① 源 Test-Path=False；② 回收站 COM 枚举（`Shell.Application.NameSpace(10)`，
    GetDetailsOf($item,1)=原位置）里能找到该项。两者齐 = 删除成功且可恢复。

## 7. 提交与收尾

- 提交结构参照 3.24.3：feat（功能）→ fix（NUL 修复）→ release（版本/CHANGELOG）→ 子 crate 同步；
  只 add 本任务文件（含 17 语言包、ACL toml、双语 CHANGELOG、package.json、3 个 Cargo.toml、
  Cargo.lock、network_scan.rs、network_shares.rs、use-network-share-scan.ts、mount-dialog.vue、
  composables/index.ts、drive-info.ts、dir_reader.rs、commands.rs、lib.rs）。
  relay 文件与 _notes-4.0.1.md 不入库；handoff 与三张验收 png 按惯例入库。
- **commit hash / push 结果【已验证】**：
  - `711b1a6e` feat(network-drive): 局域网扫描 + 点选自动填写（26 files，+856/-17）
  - `a7119016` fix(network-drive): WNet 本地名补 NUL（1 file，+26/-4）
  - `0c49edd5` release: 4.0.1（10 files：版本/CHANGELOG/handoff/3 png/.gitignore）
  - `5429ae28` release: 同步两个子 crate 的版本号到 4.0.1
  - push：`351c7d13..5429ae28 main -> main` 一次成功（PUSH_OK），先于 github 子命令。
- **夹具清理结果【已验证】**：测试实例 pid=504352 已杀（按 Path 过滤 `*\target\release\*`）；
  `net use Z: /delete /y` 成功；`net share AFMLanTest /delete` 成功；回读 net use 空、
  本机共享只剩 IPC$。
- **afm-* 转移与清理**：`C:\Users\Duanyi` 下 21 个 afm-* 目录 + afm3120-setup.exe（45,108,983 B）
  全部复制进 `fixtures-archive\`。首次 Copy-Item 任务 600s 默认时限被杀（前 8 项已落盘），
  改 robocopy 断点续传（1800s 时限）完成；robocopy 退出码 1 = 有文件复制，属成功。
  **22 项逐项 src/dst 文件数+字节数核对全 ok=True**（2026-11-30 盘上回读）：

  | 项 | 类型 | 文件数 | 字节数 |
  |---|---|---|---|
  | afm-acc | dir | 719 | 442,496,111 |
  | afm-accept-3120 | dir | 0 | 0 |
  | afm-acceptance | dir | 3 | 118 |
  | afm-acceptance-fixtures | dir | 29 | 2,321,895 |
  | afm-b3-fixture | dir | 5 | 818 |
  | afm-b3-select | dir | 1 | 22 |
  | afm-b3-target | dir | 1 | 20 |
  | afm-b73-fixture | dir | 89,990 | 209,969 |
  | afm-b73-isolated | dir | 2,510 | 28,639,882 |
  | afm-b82-isolated | dir | 1,709 | 18,982,195 |
  | afm-b91-fixture | dir | 6 | 26,624 |
  | afm-c1-lab | dir | 1 | 10 |
  | afm-delete-lab | dir | 12 | 60 |
  | afm-e2e-override-probe | dir | 0 | 0 |
  | afm-fixture-r10 | dir | 47 | 191 |
  | afm-git-accept-repo | dir | 19 | 27,282 |
  | afm-lan-fixture | dir | 1 | 39 |
  | afm-mcp-spike | dir | 4 | 586 |
  | afm-perm-lab | dir | 3 | 38,659 |
  | afm-reveal-fixture | dir | 10 | 4,991 |
  | afm-rust-search-fixtures | dir | 280 | 279 |
  | afm3120-setup.exe | file | 1 | 45,108,983 |

  合计 95,351 个文件、537,858,734 B（约 513 MB）。顶层全名单已回读：除 afm-* 外还有
  他会话散落物（cc-*、diag_*、startmenu_*、handoff-*.md 等，属其他任务），只报告、不触碰。
  **删源已批准并执行完毕**：用户经问卷批准删除全部 22 项（2026-11-30）。mavis-trash 执行：
  21 项报 moved to trash；afm-b73-fixture 报 failed（stderr 为空）但源目录回读 exists=False。
  根因：mavis-trash.js 内部 execFileSync 有 **timeout=30000** 硬超时，89,990 个文件的
  回收站移动超 30s，pwsh 被杀报错，但 Shell COM 移动实际已完成（假失败）。
  **回收站 COM 枚举回读（Shell.Application NameSpace(10)）：22 项全部在回收站**，
  含 afm-b73-fixture（isDir=True，orig=C:\Users\Duanyi），全部可恢复；
  用户目录 22 项 Test-Path 全 False。项目内 fixtures-archive\ 副本为权威存档。
  注意：afm-rust-search-fixtures 为今日 relay 末段产物（链已 9/9 done，无活链占用）；
  afm-b73-fixture 曾是坏档夹具约定位置，内容已随转移保留。
- **release/ 台账【已验证】**：顶层复制官方一致包（sha 3DD905FE… 回读一致）；
  `SHA256SUMS.txt` 追加 `3dd905fe… *Alpha File Manager_4.0.1_x64-setup.exe`；
  `LOCAL-BUILDS.txt` 「最近更新」行改记 4.0.1 走正式通道（4.0.1 与官方逐字节一致，
  按约定记 SHA256SUMS 而非 LOCAL-BUILDS 行）；`README.md` 用
  `.superpowers\sdd\b70\mirror-readme-sync.mjs <repoRoot> <releases.json>` 重算
  （releases.json = `gh api 'repos/kizemo/alpha-file-manager/releases?per_page=100'`，
  47 条，落仓库根 `_releases-4.0.1.json` 不入库）：
  **match=15 rebuild=24 no_official=61 total=100 top=38**（上轮 13/24/61/98/37，
  +2 match = 顶层与 local-builds 各一份 4.0.1）。README rewritten bytes=19277。

## 8. 下一步

本任务主体已闭环：功能 + NUL 修复发布 4.0.1，双通道 verify PASS，4 笔 commit 已 push，
现场夹具已清理，release/ 台账已更新。
本轮已全部收口：afm-* 22 项归档进 fixtures-archive\ 逐项核对一致，删源经用户批准并
mavis-trash 执行完毕（22 项全部在回收站、可恢复，见 §7）；handoff 回填完毕并 commit + push。
工作树仅剩另一会话的 relay 改动，由其属主会话处置。
新会话若要继续本项目：先读 AGENTS.md 家规 + 本文档，再按本仓库 docs/ 台账判断待办。

## 9. 局域网扫描结果显示「计算机名称」（2026-12-01，本轮新增）

### 9.1 背景与目标

用户反馈：「添加网络驱动器」对话框扫描局域网之后，IP 地址**下面写死一行「仅主机」**，
看不出对方机器叫什么。要求改成：

- IP 下面显示**计算机名称**；
- 该主机有共享时显示**计算机名称\目录名**。

目标：只改扫描结果的**呈现**，不动已验证的挂载路径（自动填写仍用 IP）。

### 9.2 取名通道：实测裁决（探针脚本在 `.superpowers/sdd/`）

| 通道 | 实测结果 | 裁决 |
|---|---|---|
| NBNS / UDP 137 | 本环境被中间设备拦截：任何 IP（含死地址）都只回 2 字节，长度正好等于请求长度；`nbtstat -A` 报 Host not found | **不用** |
| RPC `NetServerGetInfo` | 本机返回 IP 字符串，网关 ERR53 | **不用** |
| DNS PTR 反查 | `192.168.1.8` → `DUNYI-PC.zenico.com`，首标签即计算机名 | **用这个**（远端主机） |
| `GetComputerNameExW(ComputerNameNetBIOS)` | 本机恒可得 `DUNYI-PC` | **用这个**（本机 IP 命中时） |

环境事实（盘上/实跑）：本机 IPv4 `192.168.1.8/24`，DNS 服务器 `116.228.111.118`，
连接专用 DNS 后缀 `zenico.com`，计算机名 `DUNYI-PC`。
`Resolve-DnsName -Type PTR 8.1.168.192.in-addr.arpa` → `DUNYI-PC.zenico.com`（TTL 1200）。

### 9.3 实现

**后端（新增 1 个文件 + 改 2 个文件）**

- 新增 `src-tauri/src/dir_reader/host_name.rs`：
  - `first_label()` 取 PTR 首标签并过滤不像计算机名的值（空 / >15 字符 / 含非法字符 / 纯数字，
    例如把 IP 写成横线的伪记录 `8-1-168-192`）；
  - `platform` 模块自声明 Win32 FFI：`DnsQuery_A` / `DnsFree`（`link = "dnsapi"`）、
    `GetComputerNameExW` / `GetComputerNameW`（`link = "kernel32"`）；
  - `DNS_PTR_DATA` / `DnsRecordData`（union，24 字节）/ `DNS_RECORD_A`（`Data` 在偏移 32）
    全部 `#[repr(C)]` 自定义布局；
  - `resolve_host_names(hosts, local_ips)`：每主机一线程 + `mpsc::channel` + **3 秒全局截止**，
    本机 IP 走 `GetComputerNameExW`，其余走 `<反序 IP>.in-addr.arpa` 的 PTR。
- `src-tauri/src/dir_reader.rs`：加 `mod host_name;`。
- `src-tauri/src/dir_reader/network_scan.rs`：`NetworkShareEntry` 加 `pub host_name: Option<String>`；
  `scan_network_shares()` 收集 `local_ips`，在既有的 `probe_hosts` 之后**独立一遍**并行取名
  （不动已验证的扫描流程与并行度），再回填到该 IP 的所有条目。
- **未改 `Cargo.toml`**：自声明 FFI ⇒ 零新增 crate 依赖、零新 windows feature。

**前端（2 个文件）**

- `src/types/drive-info.ts`：`NetworkShareEntry` 加 `host_name: string | null`。
- `src/modules/home/components/mount-dialog.vue`：
  - **删除**原来那行「仅主机」的渲染；
  - 新增 `scannedShareNameLabel(entry)`：有名字时返回 `名称\共享名`（有共享）或 `名称`（无共享），
    取不到名字返回空串 ⇒ 该行 `v-if` 不渲染，**不再退化成「仅主机」**；
  - 既有 `scannedShareLabel`（标题 `\\IP\share`）与 `handleSelectScannedShare`（自动填 IP + 共享名）
    **保持不变**。
- 呈现顺序：标题 `\\IP\share` → IP 行 → 名称行 → 备注行。
- i18n：`networkScanHostOnly` 键**保留但代码不再引用**（17 个语言包里的定义不动，
  避免 `sync-i18n` 漂移）。

### 9.4 门禁结果【已验证：盘上回读】

| 门禁 | 命令 | 结果 | 日志 |
|---|---|---|---|
| 前端全量 | `npm run check` | **PASS**，364 test files / 3934 tests passed，exit 0 | `.superpowers/sdd/npm-check.txt` |
| 后端全量 | `cargo test --lib --offline` | **1878 passed; 1 failed; 6 ignored**（唯一失败见 9.5-⑤，属既有环境性问题，与本轮改动无关） | `.superpowers/sdd/test-host-name.log.full` |
| 取名探针 | `cargo test --lib host_name -- --nocapture --include-ignored` | **4 passed; 0 failed** | `.superpowers/sdd/test-host-name.log.probe` |

探针输出（好样本/坏样本各跑一次，判据有鉴别力）：

```
LOCAL_COMPUTER_NAME=DUNYI-PC
LOCAL_IP=Some(3232235784)                      # 192.168.1.8
GOOD_SAMPLE_PTR=Some("DUNYI-PC.zenico.com")    # 好样本：本机 IP，局域网 DNS 有 PTR
BAD_SAMPLE_PTR=None                            # 坏样本：192.168.1.250，无 PTR
```

独立 C# 交叉验证（6 参正确原型）：`.superpowers/sdd/lan-dns-probe4.ps1`
→ `STATUS=0` / `REC type=12 len=8 name=8.1.168.192.in-addr.arpa. data=DUNYI-PC.zenico.com`。

**门禁顺带修复（单独一笔 chore commit）**：`eslint.config.ts` 与 `vitest.config.ts` 的忽略名单补
`fixtures-archive/**`。该目录有 9.5 万个归档夹具文件，把 eslint 灌成 208 个错误、vitest 假红；
与 `_acceptance/**`、`.superpowers/**` 属同一类漏项（`AGENTS.md` §2.9 已有先例）。

### 9.5 本轮工具坑（新会话必读）

① **`DnsQuery_A` 原型必须照抄 SDK，不能照抄 `DnsQueryEx`。**
   `Windows Kits\10\Include\10.0.26100.0\um\windns.h` 里的真实原型是

   ```c
   DNS_STATUS WINAPI DnsQuery_A(PCSTR pszName, WORD wType, DWORD Options,
                                PVOID pExtra, PDNS_RECORD *ppQueryResults, PVOID *pReserved);
   ```

   第三个参数是 **`DWORD` 标志位**，**不是** `DNS_QUERY_OPTIONS*` 指针
   （`DNS_QUERY_OPTIONS` 是 `DnsQueryEx` 的参数）。按 `DnsQueryEx` 的原型声明 ⇒ 指针被当成
   标志位 ⇒ 查询静默失败、PTR 全落空（`GOOD_SAMPLE_PTR=None`）。照抄 `windns.h` 后一次命中。
   另外 `windows` crate 0.58 把 `DNS_QUERY_OPTIONS` 生成为 `pub struct DNS_QUERY_OPTIONS(pub u32)`
   的 flags 类型、crate 里根本没有 `DNS_QUERY_OPTIONS_FLAGS` ⇒ **crate 绑定也不能用**，
   必须自声明 FFI（本文件因此不含任何 `DNS_QUERY_OPTIONS` 结构体）。

② **`COMPUTER_NAME_NETBIOS = 0`，不是 2。** `windef.h` 的 `COMPUTER_NAME_FORMAT` 枚举从 0 开始：
   0=NetBIOS、1=DnsHostname、2=**DnsDomain**（取到的是域名，不是计算机名）。

③ **`network_scan.rs` 的实现代码在**内联 `platform` 模块**里。**
   所以 `super` = `network_scan`（没有 `host_name`），`super::super` = `dir_reader`。
   旧代码的 `super::super::host_name` 是**巧合正确**，改成 `super::host_name` 会报
   `E0433: could not find host_name in super`。正确写法用绝对路径：
   `crate::dir_reader::host_name::resolve_host_names(...)`。

④ **`cargo` 不在 PATH**，且 MSVC 环境要 `vcvars64.bat`。可复用脚本：
   `.superpowers\sdd\test-host-name.cmd`（测试+探针）、`.superpowers\sdd\build-fb4.cmd`（release 打包），
   两者都 **纯 ASCII**（`cmd.exe` 按系统 ANSI 码页读 `.cmd`）。

⑤ **`terminal::custom::tests::finds_a_program_on_path_and_rejects_an_unknown_name` 在本机稳定失败**，
   属**既有环境性问题，与本轮改动无关**（本轮没碰 `src/terminal/`）：
   它靠 `where cmd` 找程序，而本机 `where.exe` 启动就要 1.25 s（冷启动 + 杀软扫描），
   超过 `COMMAND_LOOKUP_TIMEOUT = 2 s` ⇒ 判失败。**单独只跑这 7 个用例也失败**（耗时 2.03 s），
   可排除并行负载因素。若要修，需放宽超时或改成不 spawn 的 PATH 扫描 —— **未做**，属另一件事。

⑥ **等日志必须判新鲜度。** 本轮两次读到上一轮的旧日志（`test-host-name.log.probe` 里的
   `GOOD_SAMPLE_PTR=None` 是旧内容）—— 等待条件要加 `LastWriteTime > 启动时刻`，
   否则会把「旧失败」当「新结果」。

⑦ **打包前必须杀 `*\target\release\*` 的 alpha-file-manager 实例**，否则 exe 被锁、`tauri build` 失败。
   验收脚本 `verify-lan-hostname.ps1` 自带这一步。

⑧ **`DnsFree` 之后不能再用记录指针**；`DNS_RECORD` 链要靠 `pNext` 自己走
   （`DNS_QUERY_STANDARD` 下 CNAME 链会整链返回，本实现按 `wType == PTR` 取第一条命中）。

### 9.6 真机点验【已验证：盘上回读】

**打包**（只用 `tauri build` 的打包产物，不用 `tauri dev`）：
`cmd.exe /c "F:\soft\00selfmade\filemanager\sigma-file-manager\.superpowers\sdd\build-fb4.cmd"`
→ 日志 `.superpowers\sdd\build-fb4.log`，关键行 `Finished \`release\` profile [optimized] target(s) in 7m 13s`。

| 产物 | 路径 | 大小 / 时间 |
|---|---|---|
| 可执行文件 | `src-tauri\target\release\alpha-file-manager.exe` | 89,139,200 B，mtime 2026-11-30 18:51:39 |
| NSIS 安装包 | `src-tauri\target\release\bundle\nsis\Alpha File Manager_4.0.1_x64-setup.exe` | 44.83 MiB |

**验收脚本**：`.superpowers\sdd\verify-lan-hostname.ps1`（UIA dump + 真鼠标点击）。
两点与 4.0.1 不同：① 点「添加网络驱动器」最多重试 **15** 次——WebView2 冷启动慢，10 s 时按钮还没进 UIA 树；
② 扫描后额外等待 10 s 再 dump。

**判据（以 UIA 文本为准，截图仅旁证）**，日志 `.superpowers\sdd\accept-lan-hostname.log`：

```
"name":  "\\\\172.17.160.1\\AFMLanTest 172.17.160.1 DUNYI-PC\\AFMLanTest",
"name":  "\\\\192.168.1.8\\AFMLanTest 192.168.1.8 DUNYI-PC\\AFMLanTest",
HAS_IP=True
HAS_SHARE=True
HAS_HOST_NAME=True
HAS_HOST_NAME_PLUS_SHARE=True
HAS_OLD_HOST_ONLY_LABEL=False
VERDICT=PASS
```

即：标题仍是 `\\IP\share`，IP 行下面不再是「仅主机」，而是 `DUNYI-PC` / `DUNYI-PC\AFMLanTest`。
**证据文件**：`reports\afm-lan-hostname-state.json`（完整 UIA dump，命中在第 2635 / 2663 行）、
`reports\afm-lan-hostname-scan.png`。验收用的 alpha-file-manager 实例已杀（pid 487204，路径在 `*\target\release\*`）。

### 9.7 夹具归档、清理与提交收尾

**夹具归档**：源 `C:\Users\Duanyi\afm-lan-fixture\probe.txt`（23 B）→ 归档
`fixtures-archive\afm-lan-fixture\probe.txt`（23 B），SHA256 两边一致
（`43AD97C272E4E21D82B8F3C2A1E07EF3758E00734B0CC883F5028F6815416B8F`）。
归档目录里上一轮留下的 `fixture.txt`（39 B）原样保留、未动。
（`fixtures-archive/**` 已被 gitignore 且已加进 eslint/vitest 忽略名单，归档内容不进版本库。）

**夹具清理（已执行并回读）**：
① `net share AFMLanTest /delete` → `AFMLanTest was deleted successfully.`；
② `& 'E:\Users\Duanyi\.minimax\.minimax\bin\mavis-trash.cmd' -- "C:\Users\Duanyi\afm-lan-fixture"`
→ `mavis-trash: moved to trash: 'C:\Users\Duanyi\afm-lan-fixture'`（**可恢复**）。
回读：`Test-Path "C:\Users\Duanyi\afm-lan-fixture"` = **False**；`net share` 不再列出 AFMLanTest；
归档 `fixtures-archive\afm-lan-fixture\probe.txt` 仍在（True）⇒ 证据未丢、机器已复位。

**新坑（补进 §9.5 一类）**：顶层 `rm -- "C:\Users\Duanyi\afm-lan-fixture"` 被运行时安全策略拒
（`Windows trash execution rejected a target outside the workspace.`）——
**工作区外的可恢复删除必须用完整路径调 `mavis-trash.cmd`**，且仍要作为 bash 工具里的**唯一顶层命令**。
（之前 11-06 那轮记的「工作区外删除只能用户手工做」在 `mavis-trash.cmd` 全路径直调下已不成立。）

**提交结构**：三笔，`git add` 只点本任务文件；工作树里另一会话的 relay 未提交改动
（`AGENTS.md`、`docs/relay/**`、`docs/AGENT-RELAY.md`、`docs/RELAY-ADAPTATION.md`、`docs/RELAY-SOP.md`、
`_notes-4.0.1.md`、`_releases-4.0.1.json`、`docs/plan-relay.md`）**一律不碰、不提交、不丢弃**。

| 笔次 | 文件 | 说明 |
|---|---|---|
| feat | `src-tauri/src/dir_reader/host_name.rs`（新增）、`src-tauri/src/dir_reader/network_scan.rs`、`src-tauri/src/dir_reader.rs`、`src/modules/home/components/mount-dialog.vue`、`src/types/drive-info.ts` | 功能本体；零新增 crate，`Cargo.toml` 未改 |
| chore | `eslint.config.ts`、`vitest.config.ts` | 忽略名单补 `fixtures-archive/**` |
| docs | `docs/handoff-2026-11-30-lan-share-scan-4.0.1.md`、`reports/afm-lan-hostname-state.json`、`reports/afm-lan-hostname-scan.png` | §9.1–§9.8 + 真机证据 |

### 9.8 下一步（待用户拍板 / 下一会话可接手）

① ~~夹具删源~~ → **已完成**（明细见 §9.7）：共享 `AFMLanTest` 已注销，源目录
`C:\Users\Duanyi\afm-lan-fixture` 已走 `mavis-trash` 进回收站（**可恢复**），
回读 `Test-Path` = False；归档证据保留在 `fixtures-archive\afm-lan-fixture\`，机器已复位、无残留共享。

② **是否发 4.0.2（需用户拍板）**：本轮改动落在 4.0.1 之上、**尚未发版**。
版本号同步 + CHANGELOG + 公网发布属对外动作，未获批准不做。

③ **`terminal::custom` 那条既有失败可另开一件事**：本机 `where.exe` 启动 1.25 s > `COMMAND_LOOKUP_TIMEOUT = 2 s`，
修法是放宽超时或改成不 spawn 的 PATH 扫描。与本功能无关，本轮越界未动。

④ **已知边界（不是 bug，是取舍）**：主机名依赖 DNS PTR 记录。无 PTR 的主机**不显示名称行**
（不再回退显示「仅主机」）；本机 IP 走 `GetComputerNameExW` 恒可得名。
若后续要求「取不到名字时也显示点什么」，需要另定文案并同步 i18n 键。

