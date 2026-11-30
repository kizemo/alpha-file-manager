# 交接：用户报告三缺陷修复 → 3.24.3 发版

- 时间：2026-11-30（收口轮）
- 仓库：`F:\soft\00selfmade\filemanager\sigma-file-manager`
- 基线 HEAD（本轮开工时）：`21b49058`（`feat(b84-b92): 接力链 9/9 移植成果并通过全量门禁`）
- 本轮主文档：`F:\soft\00selfmade\filemanager\sigma-file-manager\docs\bugreport-2026-11-30-user-reported-3-bugs.md`
- 状态：**三缺陷已修复、门禁通过、真机装包点验通过；已提交并发布 3.24.3（详见 §5）**

> 本文件自带完整背景、目标、进度与下阶段计划，新会话**不需要**回翻派工书或对话摘要。
> 文中所有数字都是盘上回读得到的，不是从压缩摘要抄的。

---

## 1. 背景与目标

用户在 2026-11-29 22:59 报告三个缺陷（逐字原文见主文档 §1）：

1. 右键快捷方式（`.lnk`）→「打开所在目录」，打开的是**快捷方式图标所在目录**，而不是**快捷方式指向的目标所在目录**（Windows 资源管理器是后者）。
2. 删除内部文件、子目录较多的目录，比 Windows 资源管理器**慢很多**。
3. `rar` 等**非 zip** 压缩文件的右键菜单里**没有「解压到」子菜单**。

用户同时授权：「真机点验装包做」「你来决定未提交改动提交与发版时机」。
⇒ 本轮不仅修代码，还要**打包 → 真机装包点验 → 提交 → 发版**全流程做完。

## 2. 本轮做了什么（根因 → 修法 → 判据）

### 2.1 缺陷一：`.lnk` 定位

三条根因叠加（主文档 §2.2 有逐条证据）：

| # | 根因 | 修法 |
|---|---|---|
| R1 | 旧实现对目标无条件 `parent_or_self(target)`：目标是**文件**时恰好正确，目标是**目录**时打开的是目标的**父目录** | 目标=文件 ⇒ 打开其所在目录**并选中**；目标=目录 ⇒ 直接打开**该目录本身**（`RevealMode::OpenDirectory`） |
| R2 | 相对目标解析不出：只做两级 `GetPath`，**从不读 `IShellLinkW::GetWorkingDirectory`** | 候选列表 = 目标本身 + 目标与工作目录的拼接，逐个判存在性取第一个存在的 |
| R3 | 超长路径（>260）被判「不存在」 | 新增 `extended_length_path`（`\\?\`）与 `path_kind_with_long_path_support` / `path_exists_with_long_path_support` |

**明确不做**：绝不调用 `IShellLinkW::Resolve()`（`hwnd = NULL` 会弹系统模态框并永久阻塞）。
断链 / 超时 ⇒ **静默回落**到 `.lnk` 自身目录 + 记 `[reveal]` 日志，不打断用户。

改动文件：`src-tauri\src\utils.rs`、`src-tauri\src\dir_reader\read.rs:724-862`、
`src-tauri\src\dir_reader\reveal.rs:118-296`、`src-tauri\src\dir_reader\commands.rs:91-127`。

### 2.2 缺陷二：大目录删除慢

- 慢在**删除之前的全量串行预扫描**：双遍历 + 每文件 3 次 stat + `ScanReporter` 100ms/500 条节流。
- 用户机实测旧实现：job `489b3ad6`（86473 条目）**光扫描就 28.85 s**。
- 修法：新增 `src-tauri\src\dir_enumerator.rs`（Windows `FindFirstFileW` / `FindNextFileW` / `WIN32_FIND_DATAW`，
  支持 `\\?\` 长路径，一次枚举拿到名字 / 是否目录 / 是否重解析点 / 大小 ⇒ 扫描段 per-file stat 归零）；
  `delete_tree.rs` 删除阶段**复用扫描时已记录的大小**；**junction / symlink 只删链接本身、不递归进去**。
- 顺带修掉数据丢失隐患：旧实现递归进 junction 会把**链接目标里的真实文件**一并删掉。

### 2.3 缺陷三：非 zip「解压到」

- 后端统一格式层 `src-tauri\src\archive\formats.rs`：`ArchiveFormat::from_path()`（**长后缀优先**，`.tar.gz` 不被当 `.gz`）、
  `supports_password()`、统一入口 `extract_archive_to_directory_with_sink()`。
- 前端闸门 `src\utils\archive-formats.ts` 为**前端唯一来源**，与后端扩展名名单逐一对齐。
- 支持矩阵：`.zip` / `.tar` / `.tar.gz` / `.tgz` / `.tar.bz2` / `.tbz2` / `.tar.xz` / `.txz` /
  `.gz` / `.bz2` / `.xz` / `.7z` / `.rar`。
- 依赖：`sevenz-rust2 = "=0.20.2"`（0.21+ 要求 MSRV 1.93，被本项目 1.90 挡在门外）、
  `unrar-rs = "=0.3.1"` + `default-features=false, features=["crypto-rust"]`（0.4+ 依赖 `reedsolomon-rs>=0.3`，
  全系列 MSRV 1.97.1）、`bzip2 = "0.6"`。

## 3. 已验证 / 推断 / 未验证

### 3.1 已验证（有盘上证据）

| 项 | 结论 | 证据 |
|---|---|---|
| 后端单测 | `cargo test --lib --offline` → **1866 passed / 0 failed / 5 ignored**，21.94s，exit 0 | `.superpowers\sdd\test-lib-offline.log` |
| 编译门禁 | `cargo check --lib --tests --offline` exit 0 | 同目录日志 |
| 前端门禁 | `npm run check` exit 0（含 vue-tsc / eslint / stylelint / vitest / verify-changelog / sandbox-gate） | 同目录日志 |
| 缺陷一真机 | 文件型 / 目录型 `.lnk` 均落到**目标所在位置**，不是 `.lnk` 自身目录 | 应用日志 `[reveal] resolve_reveal_entry_target`：`directory=.../target-dir focus=.../target-dir/target-file.txt from_shortcut=true elapsed=2.7721ms`；目录型 `.../target-subdir ... elapsed=2.5399ms`；界面面包屑与详情面板同步变化 |
| 缺陷二真机 | 5201 条目树：移至垃圾箱 **3042.98 ms**（扫描 33.29 ms）、从驱动器中删除 **934.52 ms**（扫描 31.39 ms）；`deleted_items=5201`、`failed=false`、残留 0 | `.superpowers\sdd\vfy-18-app-delete-trash.log`、`vfy-18-app-delete-permanent.log`、`app-delete-timing-{trash,permanent}.json` |
| 缺陷二对照 | Explorer 基线（同一夹具）：SHFileOperation 永久删 **5274 ms**、`rmdir /s /q` **2449 ms**、SendToRecycleBin **4311 ms** | `.superpowers\sdd\explorer-baseline.json` |
| 缺陷三真机 | rar / 7z / tar.gz / zip 四格式「解压到当前文件夹 / 解压到 sample/ / 解压到…」真实解压，四格式两两 **DIFF=0** | `.superpowers\sdd\vfy-17-formats.log` |

### 3.2 推断（有依据，但未端到端点验）

- **新扫描段不再是瓶颈**：扫描 31–33 ms vs 旧实现同一段在 86473 条目上是 28.85 s。**条目数不同，不做外推式对比**，只断言「新扫描段不再主导总耗时」。
- **junction 不再被递归**：由单测 `scan_and_delete_never_follow_a_directory_junction` 判定；**真机上 junction 的端到端表现未点验**。
- `#577 / #662 / #578`（上游移植项）：仅单测覆盖，**未另做界面点验**。

### 3.3 未验证 / 明确不做

- release 版 **WebView2 CDP 不可用** ⇒ 界面取证走 UIA + `PrintWindow`，不是 DevTools 协议。
- 应用列表行**不暴露 `SelectionItemPattern`** ⇒ `selected_nodes=0` 不能证明未选中；唯一可信判据是应用自己的 delete job 日志。
- `IShellLinkW::Resolve()` 未被调用（明令不做）。
- 归档解压口径 = 跟随项目**既有 zip 行为**（剥共享顶层目录，上游 #658）⇒ rar/7z 输出比 7-Zip oracle 少一层，这是口径不是解码错误。

## 4. 证据路径（绝对路径）

- 主文档：`F:\soft\00selfmade\filemanager\sigma-file-manager\docs\bugreport-2026-11-30-user-reported-3-bugs.md`（§6 为真机点验结果）
- 点验脚本与日志：`F:\soft\00selfmade\filemanager\sigma-file-manager\.superpowers\sdd\`
  （`afm-ui.ps1` / `afm-delete-timing.ps1` / `explorer-baseline.ps1` / `vfy-17-formats.log` /
  `vfy-18-app-delete-*.log` / `app-delete-timing-*.json` / `explorer-baseline.json` /
  `test-lib-offline.log` / `tauri-build.log` / `release-prepare.log`）
- 夹具（自造，不得用 %TEMP%）：`F:\soft\00selfmade\filemanager\afm-bug1-fixture`、
  `F:\soft\00selfmade\filemanager\afm-bug2-fixture`、`F:\soft\00selfmade\filemanager\afm-vfy-rar`、
  `F:\soft\00selfmade\filemanager\afm-vfy-7z`、`F:\soft\00selfmade\filemanager\afm-vfy-targz`
- 应用日志：`C:\Users\Duanyi\AppData\Local\com.sigma-file-manager.app\logs\Alpha File Manager.log`（UTC，落后本地 8h）
- release 产物：`F:\soft\00selfmade\filemanager\sigma-file-manager\src-tauri\target\release\`
  与 `...\sigma-file-manager\release\`（顶层＝与官方资产逐字节一致的副本；`local-builds\`＝本地重建隔离区）

## 5. 提交与发版记录（3.24.3，2026-11-30）

### 5.1 为什么必须升版本

应用更新判定 `check_for_updates` 比的是**版本号**（`src-tauri\src\app_updater.rs`）⇒
原地重发 3.24.2 的话，老用户端**不会提示更新** ⇒ 用户可见的修复必须升版本。
用户授权「你来决定未提交改动提交与发版时机」⇒ 本轮取 **3.24.3**
（`release-publish.mjs prepare --bump patch`）。

### 5.2 提交

| 提交 | 内容 | 文件数 |
|---|---|---|
| `912afc58` | `fix(user-reported-3-bugs): 修复快捷方式定位、大目录删除性能、非 zip 解压根菜单` | 15 |
| `149d4353` | `release: 3.24.3（三缺陷修复 + 真机点验记录 + 交接文档）`（版本号 + `CHANGELOG.md` + `public/changelog/ch/changelog.md` + 两份 docs） | 7 |
| `0c904e30` | `release: 同步两个子 crate 的版本号到 3.24.3` | 2 |

基线 `21b49058` → HEAD `0c904e30`；`origin/main` 同为 `0c904e30`（已 push，工作树干净）。
`package.json` / `src-tauri\Cargo.toml` / `src-tauri\Cargo.lock` 的版本 = **3.24.3**。

### 5.3 产物（`npm run tauri:build` ⇒ `release-publish.mjs prepare`）

| 项 | 值 |
|---|---|
| 主程序 `src-tauri\target\release\alpha-file-manager.exe` | 88,894,976 B @ 2026-11-30 10:41:13 |
| 安装包 `bundle\nsis\Alpha File Manager_3.24.3_x64-setup.exe` | 46,848,793 B @ 2026-11-30 10:41:11 |
| 安装包 sha256 | `d58dd12972f2c0d5b4e7a6609a0939d6bf511dd3ef4c2beb05eeb6fec2c84ea8` |

日志：`.superpowers\sdd\release-prepare.log`（Rust release 编译 10m24s）。

### 5.4 双通道发布（均已公网回读）

| 通道 | 盘上/线上事实 | 回读方式 |
|---|---|---|
| 站点 `www.aiec.fun/alpha-file-manager/` | `version.json` = 3.24.3、`pub_date` = 2026-11-30T02:41:23Z、sha256 = `d58dd129…`；3.24.2 自动归档进 `history[]` | `release-publish.mjs verify` exit 0：源站与边缘包大小均 46,848,793（`CF-Cache-Status: MISS`），sha256 三处一致 |
| GitHub Release `v3.24.3` | `prerelease=false`，发布于 2026-11-30T02:45:16Z，资产 `Alpha_File_Manager_3.24.3_x64-setup.exe` 46,848,793 B，digest `sha256:d58dd129…` | `gh api repos/kizemo/alpha-file-manager/releases/tags/v3.24.3` |

站点上传走 `E:\办公文件\L1网站\alpha-file-manager\_upload_alpha_files.py --only …`（限定 5 个文件，
避免全量模式重传约 1.8 GB 历史安装包）；GitHub 侧走 `release-publish.mjs github`
（需把 `C:\Program Files\GitHub CLI` 加进 PATH；`gh` 已登录 `kizemo`）。

### 5.5 台账

- `release\SHA256SUMS.txt` 已追加 `d58dd129… *Alpha File Manager_3.24.3_x64-setup.exe`；
- `release\LOCAL-BUILDS.txt` 已更新 3.24.2 本地重建行（本地 sha256 `6fd63dc0…` / 46,849,552 B）与「最近更新」行；
- `release\` 顶层新增 `Alpha File Manager_3.24.3_x64-setup.exe`（与官方资产逐字节一致）；
- ✅ `release\README.md` 的统计数字**已重算**：脚本输出 `match=13 rebuild=24 no_official=61 total=98 top=37`
  ⇒ 顶层 **37** 个（**13** 个与官方一致）、`release\local-builds\` **61** 个、合计 **98** 个。
  脚本参数 `<repoRoot> <releases.json>`，其中 `releases.json` 是 **GitHub releases 数组**
  （`gh api 'repos/kizemo/alpha-file-manager/releases?per_page=100' --jq '[.[] | {tag_name, assets: [.assets[] | {name, size, digest}]}]'`），
  本轮落在 `.superpowers\sdd\b70\releases.json`。
- `release\` 整个目录被 gitignore ⇒ 上述台账改动**只在盘上**，不进版本库。

## 6. 下一步

1. **接力链继续**：本仓库自带自动接力装置（`docs\relay\`、`docs\relay.json`、`docs\AGENT-RELAY.md`、
   `docs\relay\start-relay.ps1`、`docs\relay\relay-ledger.ps1`）。启动姿势见 `docs\relay\ACTIVATION-PROMPT.txt`；
   **并发防护四闸门**（原子锁 / 台账闸门 / 写集指纹 / 回写 CAS）都在 `docs\relay\relay-ledger.ps1` 里，动手前先读。
2. **上游移植盘点未做完**：批次 83 的命中率审计与三档清单仍是半成品（见 `docs\plan-2026-11-28-batch83-upstream-inventory.md`）。
3. **winget 清单未提**：本仓库的 `winget.yml` 从未跑起来（public fork 的 Actions 不启用），每次发版都要**手工**开 PR；
   清单目录 `docs\winget\manifests\k\`，校验脚本 `docs\winget\check-manifest.mjs`。
4. **junction 端到端点验**、**#577/#662/#578 的界面点验**仍挂在待办里。
5. **本地化 changelog 缺口**：`public/changelog/` 只有 `ch`（中文）跟到 3.24.3，其余 15 个语种仍停在 3.22.0。
6. ~~`release\README.md` 统计数字待重算~~ → **已在本轮重算完成**（§5.5）：13 / 24 / 61 / 98 / 顶层 37。
   该目录被 gitignore ⇒ 刷新结果只在盘上，不进版本库。

## 7. 本轮工具坑（别再踩）

1. **release 版 WebView2 CDP 不可用** ⇒ 界面取证只能走 UIA 无障碍树 + 真鼠标事件（`SetCursorPos` + `mouse_event`），取证用 `PrintWindow(hwnd, hdc, 2)`。
2. **UIA 列表行不暴露 `SelectionItemPattern`** ⇒ `selected_nodes=0` 不等于没选中；列表行 **Button 名 = `<名字> <条目数> <大小> <时间>`**，
   标题/面包屑 Text 名 = `<名字>` ⇒ 行匹配必须带 `\s+\d` 或 `-Type Button`，否则会误命中标题。
3. **应用窗口 3864×2100 > 屏幕 2194×1234** ⇒ `IsOffscreen=false` 不足以判定可见，必须与 VirtualScreen 求交。
4. **菜单点击前切前台会把 radix 菜单关掉** ⇒ 点击菜单项时绝不 `SetForegroundWindow`。
5. **UIA 需先有交互才激活**：窗口起来后 `named_nodes` ≈ 175–179 才算就绪。
6. **回收站 `$I` 文件 v2 布局**：`pathLen @ 24`、`path @ 28`（按 16/20 读会静默不命中）。
7. **删除入口有两处**：状态栏垃圾桶下拉（`file-browser-actions-menu.vue:388-422`：`shortcuts.moveSelectedItemsToTrash`＝「移至垃圾箱」、
   `shortcuts.deleteSelectedItemsFromDrive`＝「从驱动器中删除」）与右键菜单顶部图标条；**永久删有确认弹窗**（「从驱动器中删除」，确认按钮「删除」）。
   右键目录菜单里的「彻底删除」是 `fileBrowserActions.forceDelete`，**不是**本任务入口。
8. **应用日志是 UTC**（落后本地 8h），算耗时只能用日志里的 `scan finished in` / `finished in`，不要用墙钟。
9. **`osString::from_wide` 不在 NUL 处截断** ⇒ 读 `WIN32_FIND_DATAW.cFileName` 必须自己找第一个 NUL 截断，否则 `.` / `..` 过滤失效 ⇒ 无限递归 ⇒ 栈溢出。
10. **`tar` 的 `unpack` 与 `unpack_in` 语义不同**：`unpack(dst)` 的 dst 是**目标文件路径**，`unpack_in(dst)` 的 dst 是**根目录**；传根目录必须用 `unpack_in`。
11. **`release-publish.mjs` 的 `latestInstaller()` 同时扫 `release/` 与 `release/local-builds/`** ⇒ 它可能挑中**旧的本地重建**而不是新包；prepare 前必须自己确认它挑的是哪一份（按 mtime）。
12. **`prepare` 会先改 `package.json` 的版本号再打包** ⇒ **`CHANGELOG.md` 必须提前写好对应版本条目**，否则 `verify-changelog` 会红（更新弹窗会回退显示旧条目）。
13. **Node 的 `fetch` 不读 git 的代理配置** ⇒ `release-publish.mjs verify` / `upload` 需要 `NODE_USE_ENV_PROXY=1` + `HTTPS_PROXY=http://127.0.0.1:7897`（本机 git 代理就是这个）。
14. **push 两条路都要试**：先走默认代理（`git push origin main`），失败再退回 `git -c http.proxy= push origin main`；历史上两条路各自成功过，别把结论写死。
15. **`publish-bundle-to-release.mjs` 会覆盖 `release\local-builds\` 下的同名文件** ⇒ 本轮它把 `local-builds\Alpha File Manager_3.24.2_x64-setup.exe` 换成了新构建（旧的仍在 `...build-20261129-b87.exe`）；登记台账 `release\LOCAL-BUILDS.txt` 必须同步改，否则台账指向的 sha256 与盘上文件不符。
16. **站点上传脚本全量模式会重传所有历史安装包**（约 1.8 GB）⇒ 本轮用 `_upload_alpha_files.py --only <文件>` 只传页面 + `version.json` + 新安装包，再单独跑 `release-publish.mjs verify` 做公网回读。
17. **`gh` 不在 PATH**，实际路径 `C:\Program Files\GitHub CLI\gh.exe`；本机已登录 `kizemo`（`repo` scope 具备）。
18. **`.cmd` / `.ps1` 脚本必须纯 ASCII**；`.cmd` 的 `echo` 里不能出现 `>`（会被当重定向符，仓库根会多出垃圾文件）；**`.cmd` 运行期间绝对不能编辑它**（cmd 按字节偏移逐行读）。
19. **可恢复删除只有一条路**：`mavis-trash.cmd -- "<绝对路径>"`；`Remove-Item` 被硬拦。
20. **永久删除的真机验收不要依赖 `Shift+Delete`**：单修饰键 + 非字母主键的注入会在 webview 里丢 `shiftKey`（Edge 隔离复现）。本轮改用状态栏垃圾桶下拉里的「从驱动器中删除」入口。
21. **`mirror-readme-sync.mjs` 的 `startMarker` 与它自己写出的标题不一致**：脚本找 `当前状态：`（全角冒号），
    写进 README 的却是 `当前状态（盘上实测重算…）：` ⇒ `indexOf` 返回 -1 ⇒ 退出码 4 `ANCHOR_MISSING start=-1`。
    本轮已把 `startMarker` 改成 `当前状态（盘上实测重算`（`.superpowers\sdd\b70\mirror-readme-sync.mjs:126`）。
    另：`releases.json` 必须是 **GitHub releases 数组**（元素含 `assets[]`），
    站点 `version.json`（对象）会被拒：`releases json is not an array`。

## 8. 下一会话该读什么

1. 本文件（自带全部上下文）。
2. `F:\soft\00selfmade\filemanager\sigma-file-manager\docs\bugreport-2026-11-30-user-reported-3-bugs.md` —— 三缺陷的逐条根因、改动文件、点验数据。
3. `F:\soft\00selfmade\filemanager\sigma-file-manager\AGENTS.md` §0 / §2 / §5 —— 家规与历史坑位。
4. `F:\soft\00selfmade\filemanager\sigma-file-manager\docs\relay\ACTIVATION-PROMPT.txt` 与 `docs\relay\chain-context.md` —— 接力链启动姿势与并发闸门。
5. 需要继续发版时：`F:\soft\00selfmade\filemanager\sigma-file-manager\scripts\release-publish.mjs` + `release\README.md` + `release\LOCAL-BUILDS.txt`。
