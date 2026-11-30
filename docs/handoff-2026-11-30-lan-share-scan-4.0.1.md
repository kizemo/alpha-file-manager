# Handoff：局域网共享扫描 + 4.0.1 发版（2026-11-30）

> 本文档自带完整背景、目标、进度与下一步，新会话无需回翻派工书。
> 仓库：`F:\soft\00selfmade\filemanager\sigma-file-manager`（Alpha File Manager）。
> 状态标记：【已验证】= 盘上回读过证据；【待回填】= 本轮收口前补齐。

## 1. 背景与目标

用户指令：界面左下角「添加网络驱动器」点开后应当**扫描局域网**，列出可识别、可添加的
网络共享，点击条目即可选择并自动填写表单。完成后**升版本号到 4.0.1 双通道发版**
（站点 aiec.fun + GitHub Release），**commit 并 push**，落盘 handoff + 回答正文给接力 prompt。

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

## 4. 版本与发版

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
- 注意：`latestInstaller` 同时看 `release/` 与 `release/local-builds/`，按 mtime 取最新；
  build-fb4 末步 publish-bundle-to-release.mjs 会把新包放进 release/，prepare --skip-build 才挑得到。

### 发版流水线（scripts/release-publish.mjs）
  1. `node scripts/release-publish.mjs prepare --bump none --skip-build --notes-file ./_notes-4.0.1.md`
     （**必须 --bump none**，默认 patch 会顶高版本号；--skip-build 前提是新包已在 release/。
     更新站点源 version.json、归档旧版进 history[]、复制安装包进站点源并 sha256 复核）
  2. `node scripts/release-publish.mjs prepare --write-notes ./_notes-4.0.1.md`
     （生成站点源目录 `_release-notes-v4.0.1.md`，github 子命令只读它、从不生成）
  3. `node scripts/release-publish.mjs upload`（SFTP 上传 + 自动 verify 回读）
  4. `node scripts/release-publish.mjs github`（gh 已登录 kizemo，仓库 kizemo/alpha-file-manager）
  5. `node scripts/release-publish.mjs verify`（公网回读；Cloudflare 边缘缓存未过期只警告不 fail）
- Node fetch 公网需 `NODE_USE_ENV_PROXY=1` + `HTTPS_PROXY=http://127.0.0.1:7897`（upload/verify/github 涉网时）。
- **旧包数字作废**：第一版 4.0.1 包 46,933,819 B / SHA256 49D736E3…（mtime 14:26:38）**不含 NUL 修复**，
  不得沿用；新包 sha/大小以重打后盘上回读为准。
- 新安装包名 / 大小 / sha256 / commit hash：【待回填】
- 站点与 GitHub Release 公网回读结果：【待回填】

## 5. 真机点验

- 夹具：`net share AFMLanTest` = `C:\Users\Duanyi\afm-lan-fixture`，Everyone READ，
  remark "AFM 4.0.1 acceptance fixture"。**验收后必须 `net share AFMLanTest /delete` 清理。**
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

### 新包复验（含 NUL 修复）【待回填】
- 判据：clickrow 添加网络驱动器 → 等 14s 扫描 → 点 `192\.168\.1\.8\\AFMLanTest` → 点 `^连接$`
  → 期望 `net use` 出现 Z: 且对话框**无「找不到」错误**。截图 + UIA 文本判据。
- 本模型不支持看图（read png 返回 model does not support images）⇒ 截图只作交付证据，
  判据必须走 UIA 文本 / ValuePattern / net use / 日志。
- 复验命令与结果：【待回填】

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

## 7. 提交与收尾

- 提交结构参照 3.24.3：feat（功能）→ fix（NUL 修复）→ release（版本/CHANGELOG）→ 子 crate 同步；
  只 add 本任务文件（含 17 语言包、ACL toml、双语 CHANGELOG、package.json、3 个 Cargo.toml、
  Cargo.lock、network_scan.rs、network_shares.rs、use-network-share-scan.ts、mount-dialog.vue、
  composables/index.ts、drive-info.ts、dir_reader.rs、commands.rs、lib.rs）。
  relay 文件与 _notes-4.0.1.md 不入库；handoff 与两张验收 png 按惯例入库。
- commit hash / push 结果：【待回填】
- 夹具清理结果：【待回填】

## 8. 下一步

收口前：build-fb4 出新包 → 盘上回读新包 sha/大小 → 新包真机复验全流程 → 发版五步
（prepare --skip-build / write-notes / upload / github / verify）→ commit + push → 删夹具
→ 回填本文档所有【待回填】。
收口后：本任务即闭环；工作树仅剩另一会话的 relay 改动，由其属主会话处置。