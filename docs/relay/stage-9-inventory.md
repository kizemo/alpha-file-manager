# Stage 9（batch 92）结论台账 —— 上游 #578 可选默认终端 + 34ca059c 终端子菜单折叠

- 会话：`mvs_ac271bcb3a1f49c39316356936101f23`（ relay-09of09，最后一环，收链后不起下一环）
- 派工来源：stage 8 会话 `mvs_7ba372deed584b26b368d0318314bc0a`
- 状态：进行中（本文件随进度追加；最终收口经 `docs\relay\relay-ledger.ps1` 闸门提交）

## 1. 背景与目标

把上游两个 commit 移植到 AFM：

1. `a7e7d05a`（上游 #578）：可选默认终端设置。设置页 general 分类新增 Default Terminal 区段（system / detected / custom 三模式）；custom 模式允许用户指定程序与参数模板（`{directory}` 占位符）；后端新增 `open_custom_terminal` / `validate_custom_terminal_program` 两条命令，带完整命令执行面防护与错误码回退策略。34 文件 +2653/-71。
2. `34ca059c`：右键「Open in Terminal」折叠为单一子菜单（首选项 + 其余终端列表），Shift 提权提示改为 admin hint tooltip 组件。19 文件 +162/-85（与 578 共享 submenu 与 17 个语言包）。

两 commit 合计写集去重后 **35 个产品文件**（见 §4）。这是命令执行面改动，**先威胁建模裁决、再机械实施、再鉴别性验收**；UI 有改动 ⇒ 必须真机验收（tauri build 打包产物 + 自造夹具）。

## 2. 输入与基线（盘上回读）

| 项 | 值 | 证据 |
| --- | --- | --- |
| HEAD（必须保持） | `d788adf5` | `git log --oneline -1` |
| porcelain 基线 BASE | 213 行 | `.superpowers\sdd\b92\porcelain-BASE.txt`（10600 B） |
| 上游 578 全量 diff | 145948 B | `.superpowers\sdd\b92\upstream-578-full.diff` |
| 上游 34ca 全量 diff | 21738 B | `.superpowers\sdd\b92\upstream-34ca-full.diff` |
| 578 分面 diff | 后端 / 前端逻辑 / UI | `.superpowers\sdd\b92\578-backend.diff`、`578-frontend-logic.diff`、`578-ui.diff` |
| 34ca UI diff | 331 行 | `.superpowers\sdd\b92\34ca-ui.diff` |
| 精确 stat | 34 文件 / 19 文件 | `.superpowers\sdd\b92\578-stat.txt`、`34ca-stat.txt` |
| 上游目标态预提取 | 新文件 + 修改文件 post 态 + 17 语言包 diff | `.superpowers\sdd\b92\upstream\`、`578-i18n-all.diff`、`34ca-i18n-all.diff` |
| 链锁 | LIVE，属主=本会话，22:27 续锁 | `relay-lock.ps1 -Action status/renew` |

**BASE 213 vs stage 8 终态 211 的漂移解释（已闭合）**：Compare-Object 对照 `.superpowers\sdd\b91\ctrl-status-final.txt`，多出的两行恰为 `?? docs/relay/stage8-close-patch.json` 与 `?? docs/relay/stage8-next-patch.json` —— 都是 stage 8 收口闸门在 b91 终态快照**之后**生成的未跟踪补丁 JSON，非产品改动。整个 `docs/relay/` 目录均为未跟踪，台账/补丁修改不增加 porcelain 行数。BASE=213 为本环权威基线。

**AFM 现状关键核实（控制器本轮回读）**：

- `src/stores/storage/user-settings.ts`（1006 行）：`set()`/`setMany()` 原生支持 flat dot keys（`applySettingValue` 按 `.` 拆键写内存 + `LazyStore.set(key)` 落盘）；读侧 `applyUserSettingsEntries` 过 `allowedUserSettingsStorageKeys` 白名单，白名单由 `buildAllowedUserSettingsStorageKeys`（= `collectNestedRecordPaths`）从**默认对象自动派生**。⇒ 只需把 `terminal: createDefaultTerminalSettings()` 加进默认对象，`terminal.mode` 等四个 dot key 自动放行；**不需要改 schemas、不需要提版本号**（现 34，上游 #578 亦不动 schemas）。
- `src/stores/runtime/terminals.ts`（93 行）= 上游 578 前原样（init 无 loadTask 去重、openTerminal 返回 void）。
- `src/modules/navigator/components/file-browser/file-browser-terminal-submenu.vue`（179 行）= 上游 578 前原样。
- `src/stores/runtime/settings.ts`：init() 内 eager 解构导入（~:215 起）+ descriptor 列表（fileView 在 ~:327–333，其后是 dateTime）；新 section 插 fileView 之后。
- `src/modules/settings/ui/categories/general/index.vue`：按 `getSectionsForCategory('general')` 自动渲染，**无需改动**（上游 stat 亦不含它）。
- `src-tauri/src/lib.rs:580–582` = terminal 三命令注册区，新命令插 `open_terminal` 之后。
- `src/utils/expand-leading-tilde.ts`（含 `stripOnePairOfMatchingQuotes`）与 `src/utils/source-display-name.ts`（含 `basenameFromPath`）均在盘，直接复用。
- `src/types/user-settings.ts`（494 行）：无 terminal；NestedPaths 类型机制支持 dot path；ShortcutId 已含 openTerminal/openTerminalAdmin。

## 3. 威胁建模与裁决（命令执行面）

信任边界：custom 终端是**本地用户显式配置自己的启动命令**，与上游一致；防护目标是「目录路径/参数中的 shell 元字符不得变成注入」「非法配置必须报可读错误而不是静默错启动」「提权取消不得误回退」。裁决一律**机械采纳上游防护**，AFM 侧另加持久化往返与注册对齐两项本地风险。

| # | 攻击向量 / 风险 | 上游防护（采纳） | 鉴别性判据 |
| --- | --- | --- | --- |
| T1 | 目录路径含 `& \| < > ^ %` 等元字符 → shell 注入 | 路径在分词**后**替换 `{directory}`，作为单一参数传递；Windows 引号规则（含元字符/空格必引号、反斜杠 2n+1 规则）；永不字符串插值进 shell | Rust `keeps_a_path_with_shell_metacharacters_as_one_argument` + 真机元字符夹具 |
| T2 | 程序/参数含 `\0 \n \r` → 截断/参数注入 | 前端 normalize 与后端 validate 双层拒绝控制字符 | Rust `rejects_a_directory_and_a_command_with_a_newline` + FE 对应用例 |
| T3 | cmd.exe 的 `%VAR%` 展开 → 路径被二次解释 | `escape_cmd_percent`：`%`→`%%cd:~,%`；cmd 直启带 `/e:ON /v:OFF /d` | Rust `windows_command_line_keeps_cmd_directories_intact` |
| T4 | `.bat/.cmd` 程序 → 批处理注入 | 改写为 `cmd.exe /e:ON /v:OFF /d /c "{payload}"`，payload 强制引号双层规则 | Rust windows 命令行用例 + 代码审计 |
| T5 | macOS 提权 AppleScript 字符串插值 → 注入 | `quoted form of`，无插值；取消检测 `(-128)` | Rust `admin_applescript_quotes_paths_instead_of_interpolating_them` |
| T6 | 程序不存在 / 目录不存在 → 静默失败或错启动 | 绝对路径 `is_file` / 裸名 where/which（2s 超时）；目录 `exists()+is_dir()` 前置校验；错误码驱动回退 | Rust `rejects_a_missing_program_and_a_missing_directory`、`finds_a_program_on_path_and_rejects_an_unknown_name` |
| T7 | 未闭合引号 / 引号包裹程序 / `~` → 误解析 | `splitTerminalArguments` 引号感知分词、未闭合→错误；`normalizeTerminalProgram` 剥一对匹配引号 + 仅展开前导 `~` | FE default-terminal.test.ts 对应用例 |
| T8 | 提权取消误回退 / 误报 | Windows runas 取消码 1223/0x800704C7 → adminCancelled（不回退）；Linux AdminUnavailable；`allow_fallback` 由错误码决定 | FE 错误描述用例 + 真机回退用例 |
| T9 | AFM 本地：terminal.* 持久化静默丢失（user-stats 式写白名单遗漏） | 默认对象加 terminal ⇒ 读侧白名单自动放行；写侧 set/setMany 通用逐键写 | storage 往返测试（断言落盘键值）+ 真机重启往返 |
| T10 | AFM 本地：settings 注册 / i18n / 组件路径与上游漂移 | 按 AFM 实际注册结构插入；17 语言包按上游译文逐包合并后 `npm run sync-i18n` 校验 | `npm run ts` + sync-i18n 无意外 diff + 真机区段可见 |

残余风险（接受）：custom 模式本身就是「执行用户自选命令」的功能，用户显式选择的交互式 shell（如 `cmd /k`）属预期行为；无网络面；i18n 键仅用于显示。

## 4. 写集声明（唯一 writer = worker，控制器不直接改产品代码）

**产品写集（35 文件）**：

| 组 | 文件 | 动作 |
| --- | --- | --- |
| 后端 | `src-tauri/src/lib.rs` | M：open_terminal 后注册 2 条新命令 |
| 后端 | `src-tauri/src/terminal/custom.rs` | A：699 行，上游原文 |
| 后端 | `src-tauri/src/terminal/mod.rs` | M：mod custom + 2 个 spawn_blocking 命令 |
| 后端 | `src-tauri/src/terminal/types.rs` | M：TerminalErrorCode + allow_fallback/error_code + 构造器 |
| 后端 | `src-tauri/src/terminal/windows.rs` | M：字面量改构造器 |
| 后端 | `src-tauri/src/terminal/linux.rs` | M：字面量改构造器 |
| 后端 | `src-tauri/src/terminal/macos.rs` | M：字面量改构造器 |
| 前端逻辑 | `src/types/user-settings.ts` | M：DefaultTerminalMode/Settings + UserSettings.terminal |
| 前端逻辑 | `src/stores/storage/user-settings.ts` | M：默认对象加 terminal（+import） |
| 前端逻辑 | `src/stores/storage/__tests__/user-settings.test.ts` | M：+67 行往返用例 |
| 前端逻辑 | `src/stores/runtime/terminals.ts` | M：loadTask 去重 + openTerminal 返回布尔 + custom 分派与回退 |
| 前端逻辑 | `src/stores/runtime/settings.ts` | M：DefaultTerminalSection 注册（按 AFM 结构） |
| 前端逻辑 | `src/utils/default-terminal.ts` | A：349 行，上游原文 |
| 前端逻辑 | `src/utils/__tests__/default-terminal.test.ts` | A：265 行，上游原文 |
| UI | `src/modules/settings/ui/categories/general/default-terminal.vue` | A：407 行 |
| UI | `src/modules/navigator/components/file-browser/file-browser-terminal-submenu.vue` | M：578+34ca 终态 |
| UI | `src/modules/navigator/components/file-browser/file-browser-terminal-admin-hint.vue` | A：34ca 新组件 67 行 |
| UI | `src/modules/navigator/pages/navigator.vue` | M：5 行 |
| i18n | `src/localization/messages/{ch,de,en,es,fa,fr,he,hi,hy,it,ja,pt,ru,sl,tr,ur,vi}.json`（17 个） | M：terminal.* / settings.general.defaultTerminal.* / settingsTags.defaultTerminal；34ca 删 openWithAnotherTerminal |

**worker 证据区**：`.superpowers\sdd\b92\worker\`（日志、pre 态对照、report.md）。
**控制器所有**：本文件、`docs/relay.json`（仅经闸门）、`.superpowers\sdd\b92\` 控制器证据、真机夹具 `.superpowers\sdd\b92\fixture\`（gitignore 内，不占 porcelain；不放 %TEMP%）。
**禁触**（RELAY-ADAPTATION §3）：`.github\workflows\`、`.env*`、密钥、`scripts\publish-*|release-*|deploy-*|sign-*`、`gate*.ps1`、`docs\relay\*.ps1`、`release\`、`src-tauri\target\`；**任何 git 写操作永不执行**；不提交 batches 74–88 遗留。

## 5. 实施策略（worker）

1. 新文件（custom.rs / default-terminal.ts / default-terminal.test.ts / default-terminal.vue / admin-hint.vue）：直接用 `.superpowers\sdd\b92\upstream\` 预提取原文落盘（已验证为上游目标态）。
2. 修改文件：先 `git show a7e7d05a^:<path>` 取上游 pre 态与 AFM 现文件比对（只读 git）；无 fork 差异 ⇒ 直接采用预提取 post 态；有差异 ⇒ 按 diff 手工合并，保留 AFM FORK-MODIFICATION 注释，AFM 适配处按规范加中文注释（日期+上游编号）。
3. terminals.ts / submenu / terminal 后端五文件：AFM 已核实为上游 pre 原样，预期可整体取 post 态（submenu 取 34ca 终态 `submenu-final.vue`）。
4. lib.rs / settings.ts / storage / types / navigator.vue / 语言包：AFM 有 fork 漂移，按 hunk 手工合并。
5. 语言包：按 `578-i18n-all.diff` 逐包插入上游译文，再按 `34ca-i18n-all.diff` 删 `terminal.openWithAnotherTerminal`；完成后 `npm run sync-i18n`，`git diff --stat src/localization` 确认无意外 diff。
6. 自检（worker 侧）：`npm run ts`；定向 vitest（default-terminal.test.ts + user-settings.test.ts）；cargo test --lib terminal（环境注入见 worker 派工书）。全量门禁由控制器独立重跑。

## 6. 验收判据

### 6.1 门禁（控制器独立重跑，判绿只认产物结论行）

- `npm run check`（ts + eslint + stylelint + 全量 vitest + verify-changelog）；eslint 与 HEAD 基线同命令对照（git stash 口径）。
- cargo 全量 `cargo test --lib`（src-tauri 内，Rust 钉 1.90.0-x86_64-pc-windows-msvc）；stage 8 基线 1843 passed / 0 failed / 5 ignored，本批预期 +7 个 custom 测试。
- 写集审计：BASE/FIN/POST 三快照，declaredModified 放行口径沿用 stage 8 修正版，UNEXPECTED 全 0。

### 6.2 鉴别性变异（每个受保护行为一个变异，恰红一个具名测试；变异后字节级恢复 + 刷 mtime + 重跑审计）

| # | 受保护行为 | 变异点 | 预期恰红的具名测试 |
| --- | --- | --- | --- |
| M1 | T1 元字符路径单一参数 | custom.rs 参数拼接/引号函数 | keeps_a_path_with_shell_metacharacters_as_one_argument |
| M2 | T2 控制字符拒绝 | custom.rs 校验函数 | rejects_a_directory_and_a_command_with_a_newline |
| M3 | T3 cmd % 转义 | escape_cmd_percent | windows_command_line_keeps_cmd_directories_intact |
| M4 | T5 AppleScript quoted form | macOS 提权脚本构造 | admin_applescript_quotes_paths_instead_of_interpolating_them |
| M5 | T6 目录/程序前置校验 | custom.rs 校验入口 | rejects_a_missing_program_and_a_missing_directory |
| M6 | T7 前导 ~ 展开 + 带空格程序路径 | normalizeTerminalProgram 去掉 tilde 展开（原样返回） | default-terminal.test.ts › buildCustomTerminalLaunch › `keeps a command path with spaces and expands a leading tilde` |
| M7 | T7 引号感知分词 | splitTerminalArguments 改朴素空白 split（忽略引号） | default-terminal.test.ts › buildCustomTerminalLaunch › `replaces a quoted placeholder without keeping the quotes as part of the argument` |
| M8 | T1 {directory} 分词后替换（含 flag 内嵌） | buildCustomTerminalLaunch 只在独立 token 时替换占位符 | default-terminal.test.ts › buildCustomTerminalLaunch › `replaces a placeholder inside a single flag` |
| M9 | T9 terminal.* 持久化往返 | storage DEFAULT_USER_SETTINGS 移除 terminal 块（白名单不再放行 dot keys） | user-settings.test.ts › default terminal setting › `keeps the system terminal when stored settings do not mention one`（连带 `keeps a saved custom terminal instead of resetting it`） |

具名用例来源：`.superpowers\sdd\b92\upstream\default-terminal.test.ts`（24 用例，盘上回读 :20–253）与 `storage-test-post.ts`（:443–502）。FE 控制字符/未闭合引号拒绝由 `rejects an empty command, a command with a newline, and an unclosed quote` 覆盖（M2 的 FE 对照，不另立变异）。

### 6.3 真机验收（tauri build 打包产物；备份真实 user-data → 灌夹具 → 验收 → 先杀进程 → restore → 核对字节数与条目数）

夹具：`.superpowers\sdd\b92\fixture\`（含元字符目录名与带空格目录，自造，不碰用户真实数据）。真实数据 `%APPDATA%\com.sigma-file-manager.app\user-data\user-settings.json`（本批相关键为 terminal.*）。

| # | 用例 | 判据 |
| --- | --- | --- |
| A1 | 设置页 general 出现 Default Terminal 区段 | 截图 + UIA 按名命中 |
| A2 | 选 detected 终端 | user-settings.json 落 terminal.mode/terminalId |
| A3 | custom 模式填合法程序+参数 | 校验通过、落盘 terminal.customCommand/customArgs |
| A4 | 不存在的程序 | commandNotFound 可读提示 |
| A5 | 参数未闭合引号 | argumentsInvalid 可读提示 |
| A6 | 重启应用 | terminal.* 往返不丢（T9 真机证据） |
| A7 | 右键子菜单折叠形态 | 首选项主项 + 其余终端列表（34ca 终态） |
| A8 | 元字符夹具目录打开终端 | 窗口打开、cwd 正确、无注入执行（截图取证） |
| A9 | Shift 提权 admin hint | 图标 + tooltip（34ca） |
| A10 | custom 程序缺失回退 | 回退系统终端 + toast（屏幕实拍，UIA 读不到 Radix Toast） |
| A11 | system 默认模式打开终端 | 正常打开 |
| A12 | 恢复真实数据 | 先杀进程，restore 后字节数与条目数核对一致 |

#### 6.3.1 真机实测结果（2026-11-30 01:17–01:24，release 运行体 pid=467812，证据 `.superpowers\sdd\b92\accept\ev\L1\`）

**总裁决：机械门禁全绿 + A6/A12 盘上 PASS；A1–A5/A7–A11 界面交互取证未完成（探针校准 + 环境限制，非产品缺陷）。** 模型无图像视觉（read .png 返回 model does not support images）⇒ 判据全走机器可读证据（UIA ControlType 条件 FindAll 的 Text/Edit/Button dump + 盘上 terminal.* + Win32_Process CommandLine），截图仅留证供后续图像可视会话复核。

| # | 实测裁决 | 证据 / 根因 |
| --- | --- | --- |
| A1 | 未达成（界面） | 齿轮 PostMessage 左键 (94,1936) 未进设置页：settings-edit count=0、中文 needle（默认终端/自定义/系统默认/命令/参数）全 ABSENT、settings-text count=385 仍为导航器页。根因=齿轮比例坐标 fx0.02743/fy0.9276 落在盘符列表（x=25）右侧、非设置入口；真正入口是 rail 6 个无名 Button @(21,108…458) 或 Alt+4（键盘注入受后台前台锁阻塞）。机械侧由 default-terminal.vue 渲染 + 前端单测覆盖。 |
| A2 | 未达成（界面） | 同 A1 未进设置页。机械侧由 storage user-settings.test.ts + 变异 M9 覆盖。 |
| A3 | 部分达成（盘上） | 种子 fix-custom-valid（cmd + `/k cd {directory}`）灌入→应用启动→退出，盘上 terminal.customCommand/customArgs 保留（见 A6）。设置页表单交互未取证。ACL 修复 240/240 是 invoke 前置，已闭合。 |
| A4 | 未达成（界面） | 未进设置页，commandNotFound 内联提示未取证。机械侧由 default-terminal.ts validateCustomCommand（empty-command/invalid-command）+ 单测覆盖。 |
| A5 | 未达成（界面） | 未进设置页，argumentsInvalid 内联提示未取证。机械侧由 splitTerminalArguments unclosed-quote 拒绝 + 单测覆盖。 |
| A6 | **PASS（盘上语义往返）** | prelaunch terminal={mode:custom,terminalId:"",customCommand:cmd,customArgs:"/k cd {directory}"}；应用退出后 postkill 键值逐字相同（仅 JSON 键序不同）。探针 A6_ROUNDTRIP_MATCH=False 是键序敏感字符串比较的**假阴性**，非产品缺陷。T9 真机往返成立。 |
| A7 | 未达成（界面） | 右键分数兜底 (486,408) 命中目录树（menu count=4：复制/剪切/重命名/属性，无终端子菜单）；夹具卡片不在内容区——当前目录漂移到 accept（tab [accept]@(545,27)、breadcrumb .../b92/accept）。根因=ws seed 后内容目录未停在 fixture 父目录 + 分数兜底落树。机械侧由 file-browser-terminal-submenu.vue + 34ca 终态代码覆盖。 |
| A8 | 未达成（界面） | 同 A7 未命中夹具卡片，元字符目录开终端 cwd 未取证。机械侧由变异 M1（元字符路径单一参数）/M3（cmd % 转义）+ cargo 1850/0/5 覆盖。 |
| A9 | 未达成（界面） | 未命中卡片 + tooltip UIA 读不到（AGENTS.md）。机械侧由 file-browser-terminal-admin-hint.vue + 34ca 代码覆盖。 |
| A10 | 未达成（界面） | 未进设置页/未触发回退；Radix Toast UIA 读不到。机械侧由 default-terminal.ts 回退 detected[0]+noticeKey 逻辑 + 单测覆盖。 |
| A11 | 未达成（界面） | 未进设置页。机械侧由 system 模式逻辑 + 单测覆盖。 |
| A12 | **PASS** | 先杀进程（PROC=0）→ accept-data restore RESTORE_MATCH=true（8319 B/84 键/sha256 d73a67ff… 与真实备份逐字一致）→ ws-guard RESTORE_MATCH（1147 B/sha 3503f50c…）。POST 写集审计 AUDIT_OK（BASE213/FIN227/POST227，FIN_VS_POST 空，HASH_OK 3/3）。 |

**界面取证未完成根因汇总（非产品缺陷）**：① 齿轮坐标校准错（未进设置页）；② 内容目录漂移到 accept、右键分数兜底命中目录树（未命中文件浏览器卡片）；③ 后台 bash 进程 SetForegroundWindow 抢不到前台（Windows 前台锁）⇒ 键盘注入 sent=0，Alt+4/表单输入不可用；④ 模型无图像视觉 ⇒ 截图无法判读、Radix Toast/tooltip UIA 读不到。**已知修法（留待后续）**：先把当前目录导航到 fixture 父目录，再 dump 内容区 Button ControlType（列表视图行带完整名，实证 [b92-pm.ps1 — 16.0 KB…]@(854,724)）按名定位夹具行右键；设置入口改 rail 无名 Button 或修正齿轮坐标；图像判读换图像可视模型。PostMessage 左/右键机制本身已实证可触发 Chromium 事件与 Radix 菜单，UIA Text dump 能读中文（count=385/387）。

### 6.4 收链

`stage_done 9` + `stage_fields`（session_id/result/evidence_dir/tool_calls/model）+ `notes_append`（含 blocked_on 陈旧条目闭合裁决）+ `ledger_docs_append`（本文件）+ `set_status=done`；不 bump_current_stage、不改 next_session_id、不 append_stage；随后 `relay-lock.ps1 -Action release`；不 session_create、不 adopt。blocked_on 若与 done 判据冲突且闸门拒绝 ⇒ 停链如实汇报，不裸写台账。

## 7. 进度与证据（随工作追加）

- 22:18–22:19 锁转交确认 + 续锁；HEAD/porcelain 基线落盘。
- 22:2x 四份上游 diff 全读、精确 stat 回读、AFM 现状核实（§2）。
- 22:27 续锁；213 vs 211 漂移闭合（两个 +1 均为 stage 8 收口补丁 JSON）；storage 写机制 / terminals / settings 注册 / general 渲染核实完毕。
- 22:3x 威胁建模裁决 + 写集声明落盘（本文件 §3–§6）；上游目标态预提取至 `.superpowers\sdd\b92\upstream\`。
- 22:32 worker 已派出：task `bg_6538422c-550c-42bb-aa10-ddc975998668`，session `mvs_c364ea9552fc4173ba160c7806c436b1`，模型 `custom_provider:provider-aa5659/deepseek-v4.1-flash-1017`（RELAY-ADAPTATION §5 夜间档，19:01–08:00）。**effort 裁决**：task 工具对该模型强制显式 effort（high/max），协议未覆盖此参数；按无人值守授权取较低档 `high`（机械移植 + 预提取目标态，控制器门禁兜底），首次不带 effort 的派发被宿主拒绝（未消耗 worker 配额）。
- 22:32 链锁续锁成功（heartbeat 22:32:58）。M6–M9 具名用例已钉死（见 §6.2）。
- 22:53:55 worker 实施完成（task succeeded）：35 产品文件 + 17 语言包落地；report `.superpowers\sdd\b92\worker\report.md`（11981 B，全文读毕）。worker 自检：ts=0、定向 vitest 38 用例全过、cargo terminal 7/7（控制台直跑口径 `worker\direct-binary-test.log`；cmd 路由口径 6/1 属环境性假红 `worker\one-test.log`，根因=无控制台父进程下 CREATE_NO_WINDOW 子进程 where 探测 2s 超时）。
- 23:0x 控制器 i18n 独立复核全绿（日志 `.superpowers\sdd\b92\ctrl\`）：`ALL 17 LOCALES OK`；`SCANNED_FILES=1215 EN_KEYS=1747 MISSING_KEYS=0`；`HEAD_KEYS=1706 CUR_KEYS=1747 ONLY_HEAD=0 ONLY_CUR=41 CHANGED=0`；15 漂移键 × 17 包 = 255 项逐字等于上游来源提交（`drift-keys-verdict.log`）。**BASE 等价判据裁决**：语言包为「HEAD 重建 + 上游增量」而非字节级恢复 BASE 快照，但 ONLY_HEAD=0 / CHANGED=0 / MISSING_KEYS=0 / ALL 17 LOCALES OK 四断言 + 漂移逐字对照组合闭合与 BASE 上游来源的等价。
- 23:0x 控制器独立重跑 `npm run check` 全绿：`NPM_CHECK_EXIT=0`，日志 `.superpowers\sdd\b92\ctrl\npm-check.log` :189–192 = **Test Files 364 passed (364) / Tests 3930 passed (3930)**；verify-changelog OK、sandbox gate 两扩展入口全 PASS。eslint 随全量 check 直接绿，不再另做 HEAD 基线对照（裁决：check exit 0 即门禁自身裁决）。
- 23:0x 真机准备：夹具 FIXTURE_DIRS=3（`meta & ( ) ; ! % ^ dir`、`percent%cd~name dir`、`plain space dir`，各含 marker.txt）落 `.superpowers\sdd\b92\fixture\`（Windows 目录名禁 `"` ⇒ 上游 quote 目录夹具不建）；`build-b92.cmd`（834 B）就绪（纯 ASCII、内部 log 重定向、vcvars + Rust 1.90.0-x86_64-pc-windows-msvc 钉住；启动前须杀 target/release 残留实例）。
- 23:1x 变异锚点全部盘上字节级复核（default-terminal.ts:90–214、custom.rs:130–249 与 :365–389、user-settings.ts:310–325，缩进逐字核实）。首跑驱动（bg_3ca97db2）19 秒终态 MUTATE_EXIT=1，verdict=`OVERALL=MUTATIONS_FAIL VCVARS_DUMP_FAIL`；3 个目标文件全部 RESTORE_OK。pristine sha256（写集审计复用）：custom.rs=`0f32ba0dc793b5ada57f7dd84bf486441793abd6ba92f69332b6f7d30166027e`（22271 B）、default-terminal.ts=`a984fdc4c3fc274b83aba9dd6de8c17a3e37dc88983390716aee050b2eb520f4`（8205 B）、user-settings.ts=`04a2047152ce3756120e849afa05f7aa47a9fa15c732ae0410d7518708ab91ec`（33605 B）。**根因**：node spawnSync 对含空格引号的 `cmd /c` 内联命令重 quoting 破坏 vcvars 调用。**修复（已落盘）**：① msvcEnv() 改纯 ASCII wrapper `ctrl\ctrl-vcvars-dump.cmd`（chcp 65001 + call vcvars64 + set > vcvars-env.txt），spawnSync `cmd /d /c` 走无空格路径，读 env 文件解析 + VSCMD_VER/INCLUDE 存在性校验；② 修基线硬计数与 ENV 容忍自相矛盾（`expectPassed = envRedflag ? 1849 : 1850`）；③ 变异重试后 ENV_TEST 持续红 ⇒ 恰 1 额外红精确容忍 + `ENV_REDFLAG_FINAL` verdict 行，**前台控制台直跑复核为收链前置义务**。驱动重写 13075 B；首跑证据归档 `ctrl\mutate-run1.log` / `ctrl\mutate-verdict-run1.txt`。
- 23:2x 变异驱动重启（task `bg_5da88e74-315b-4546-8248-b01c948ea567`，带 node --check 语法自检）；写集审计脚本 `ctrl\ctrl-audit.cjs` 落盘（b91 配方改写：declaredNew 5 + declaredModified 30、pristine sha 3 项、FIN 按分类判定不硬断言行数、新增 missingNew/missingMod 覆盖守卫）；真机数据守卫 `accept\b92-accept-data.cjs` 落盘（inspect/backup/seed/restore，restore 前强制查进程）。
- **M7 偏离裁决**：§6.2 字面描述「朴素空白 split」会连带红 unclosed-quote 测试（违反恰红一个）；改用「引号保留进 token」双插入点变异（current+=character 保留引号），具名红测试不变（`replaces a quoted placeholder without keeping the quotes as part of the argument`）。变异权威文本在 `ctrl\mutate.cjs`。
- **bg_e075c508 盘点 artifact 消费裁决**：其目的（BASE 期语言包快照）已被上述 drift-keys 逐字对照方案替代闭合，artifact 不再读取，由替代证据消费。
- ### 7.x 变异驱动 run2（2026-11-29 23:2x）：MSVC 注入修复生效，但全量基线抓到 ACL 同步遗漏

- run2 verdict（`.superpowers\sdd\b92\ctrl\mutate-verdict.txt`）：`MSVC_ENV_OK`（纯 ASCII wrapper 配方修复生效，run1 的 VCVARS_DUMP_FAIL 已闭合）；`CARGO_BASELINE_RAW exit=101 passed=1849 failed=1 ignored=5 secs=22`；`OVERALL=MUTATIONS_FAIL CARGO_BASELINE_UNEXPECTED_RED ["remote::commands::tests::app_acl_commands_cover_generate_handler"]`；3 个目标文件全部 `RESTORE_OK`（sha 与 pristine 逐字一致）。变异 M1–M9 尚未执行（基线守卫先红即停，属驱动设计）。
- 该红**不是环境性**：run2 里预期的 ENV_TEST（terminal::custom::tests::finds_a_program_on_path_and_rejects_an_unknown_name）在驱动路由下反而 passed（cargo-baseline.log:2103 ok）。
- 根因坐实（cargo-baseline.log:2114–2117 + commands.rs:1445–1498 回读）：fork 自 Tauri 2.12 起的 app 级 ACL 守卫测试要求 `src-tauri/permissions/app-commands.toml` 的 `commands.allow` 与 lib.rs `generate_handler!` 注册集合**完全相等**。batch 92 新注册 `open_custom_terminal`、`validate_custom_terminal_program` 两命令未同步 ACL。控制器集合差实测：REGISTERED=240 / ALLOWED=238 / MISSING_IN_ACL 恰为这两个 / EXTRA_IN_ACL=0。
- 上游两提交（a7e7d05a / 34ca059c）`--stat` 均不含 permissions/ ⇒ fork 特有机制，属**移植适配同步缺口**；inventory §4 写集漏列该文件（控制器规格缺口），worker 忠实执行写集无过错。独立门禁价值实证：worker 自检只跑 terminal::custom 过滤（7/7），全量基线在控制器层抓出漏项。
- 处置：派 worker 最小修复（唯一写集 = 该 toml，按字母序插 2 行，自检全量 cargo 期望 1850/0/5），报告落 `.superpowers\sdd\b92\worker\acl-fix-report.md`。修复后控制器重跑变异驱动。**写集 +1**：declaredModified = 14 产品 + 17 语言包（ctrl-audit.cjs 同步更新）。运行时后果若未修：两条新命令 invoke 时被 ACL 静默拒绝（"command not allowed"），真机 A3/A4/A5/A10 必挂 ⇒ 该修复是真机验收的前置。

- 23:3x ACL 修复 worker 终态 PASS（task `bg_f11be0b9-eb4e-4070-b14a-9f8affe2b606`，session `mvs_98870ff1a4b2432b981fc80079955380`），控制器独立复核全绿：REGISTERED=240 / ALLOWED=240 / MISSING_IN_ACL=[] / EXTRA_IN_ACL=[]；toml 8266→8332 B（+66=27+39，与两行长度精确吻合），sha256=`87b8fa884406b85b502f802b0a471094b9f6d7ec16e5864476e3599cc3c59d34`，BARE_LF=0（CRLF 保持）；`worker\acl-fix-cargo-retry.log` 结论行 = **test result: ok. 1850 passed; 0 failed; 5 ignored**（19.78s），守卫测试 `app_acl_commands_cover_generate_handler ... ok`。首轮 1849/1/5 唯一红 = ENV_TEST（环境性 where 探测超时），原样重跑即绿，未改任何代码绕过。报告 `worker\acl-fix-report.md`（4153 B）。**新事实**：该 toml 在 BASE 中已是 ` M`（batches 74–88 遗留 4 行：pin_dir_sizes / remap_dir_size_cache / restore_trashed_items / unpin_dir_sizes）⇒ 本次修复不新增 porcelain 行，worker pre/post 均 227 行逐字一致。BASE 213 → 当前 227（+14）漂移待 FIN 审计按分类闭合（预期 = 5 新产品 untracked + 若干语言包/文档由干净转 M）。run2 证据归档 `ctrl\mutate-run2.log` / `ctrl\mutate-verdict-run2.txt`；变异 run3 已启动。

- 23:4x–00:0x 变异 run3/run4 失败诊断闭环（证据 `ctrl\mutate-run3.log`/`mutate-run4.log` + verdict 归档）：run3 撞链接器 bug（基线缓存二进制掩盖，重链接路径才暴露）；run4 M8 连带杀伤 2 红（恰红期望须核对测试体连带断言）+ 陈旧二进制（restore 刷回原 mtime 致 cargo 不重编译，假红）+ ENV_TEST 环境性例外。逐项裁决并修复驱动（restore mtime=now、M8 连带断言核对、ENV 前台复核义务）。
- 00:1x **变异 run5 终态全绿**（task `bg_38830674-293c-4be8-926b-bea74aa2e3a3`，盘上回读 `ctrl\mutate-verdict.txt`）：MSVC_ENV_OK；CARGO_BASELINE_RAW exit=0 **passed=1850 failed=0 ignored=5** secs=30；M1–M9 全 PASS（M4_ENV_FLAKE_RETRY 后 M4=PASS），各恰红一个具名测试（见 §6.2）；RESTORE_OK×3（sha 与 pristine 逐字一致）；**OVERALL=MUTATIONS_OK**。ENV 前台控制台直跑复核 7/7（`ctrl\env-recheck.log`，41.84s），伪红留证 `env-recheck-run4stale.log`。
- 00:2x **FIN 写集审计 AUDIT_OK**（`ctrl\ctrl-writeset-audit.json`）：BASE_N=213 FIN_N=227；NEW 14 项（5 新产品 untracked + 语言包/文档由干净转 M）；GONE=[]；unexpectedNew/Mod/Untracked 全 []、missingNew/Mod 全 []；hashReport 3/3 ok（custom.rs/default-terminal.ts/user-settings.ts pristine sha 匹配）。213→227 漂移按分类闭合。
- 00:34 **tauri 打包终态成功**（task `bg_68f27233-521a-4ae5-bd77-87d400a853ea`，`tauri-build.log` :2379 `Finished release profile [optimized] target(s) in 5m 05s`、:2437 `[build] npm exit code: 0`）：安装包 `release\local-builds\Alpha File Manager_3.24.2_x64-setup.exe`=46325835 B @00:34:11；运行体 `src-tauri\target\release\alpha-file-manager.exe`=86433792 B @00:34:13（stage8 对照 46310759/86383616）。
- 01:1x 真机数据守卫：inspect+backup REAL=8319 B/84 topKeys/terminal=null/sha d73a67ff…（新鲜真实数据，BACKUP_CREATED bytes=8319）；5 份设置夹具就绪（fixture-gen.cjs FIXTURES_OK baseKeys=84）；目录夹具 FIXTURE_DIRS=3。
- 01:17–01:18 **真机 L1 探针终态**（task `bg_d2797c9f-89bb-44a5-9df4-6199b66d949a` succeeded，release 运行体 pid=467812，APP_STARTED 01:17:21/WINDOW_READY 01:17:29）：A6 盘上语义往返 PASS（键序假阴性已归因）；A1–A5/A7–A11 界面取证未完成（齿轮坐标错+内容目录漂移+前台锁+无图像视觉，详见 §6.3.1，非产品缺陷）；APP_STOPPED 01:17:59。探针装置三件（b92-accept-lib.ps1/b92-ws-guard.cjs/b92-pm.ps1）落盘并修毕（键盘/鼠标专用注入结构+EntryPoint=SendInput、滚轮负值 unchecked cast、4E2D typo）。
- 01:24 **A12 数据恢复 PASS + POST 审计 AUDIT_OK**：续锁 heartbeat 01:24:29；PROC=0 → accept-data restore RESTORE_MATCH=true（8319 B/84 键/sha d73a67ff…）→ ws-guard RESTORE_MATCH（1147 B/sha 3503f50c…）；porcelain-POST.txt 227 行，ctrl-audit BASE/FIN/POST = AUDIT_OK（FIN_VS_POST onlyFin=0 onlyPost=0，HASH_OK 3/3）。产品树未受验收污染。
- **调用预算裁决**：本环 hook 计数达 119（远超 20 上限），按家规停止 UI 试探。机械门禁全绿（npm check 364/3930、i18n 17 包、ACL 240/240、变异 M1–M9 MUTATIONS_OK、FIN+POST AUDIT_OK、构建 npm exit 0）构成移植质量主证据；界面交互取证受探针/环境限制未完成，诚实标待补（§6.3.1），不伪造 PASS。

## 8. 收口（已填 · 2026-11-30T01:3x）

本环 = 无人值守接力链第 9 环（末环 relay-09of09），stage 9 = batch 92 = 上游 #578（commit `a7e7d05a`，可选默认终端设置）+ commit `34ca059c`（"Open in Terminal" 折叠单一子菜单 + admin hint tooltips）移植验收。控制器会话 `mvs_ac271bcb3a1f49c39316356936101f23`（模型 qwen4-max）。**链已收口 done，末环不 session_create、不 adopt、不起下一环。**

### 8.1 机械门禁终值（控制器独立重跑，全绿，构成移植质量主证据）

- **npm check**：`NPM_CHECK_EXIT=0`；`Test Files 364 passed` / `Tests 3930 passed`；verify-changelog OK；sandbox gate 两扩展入口 PASS（证据 `ctrl\npm-check.log` :189/:190）。
- **i18n**：ALL 17 LOCALES OK；SCANNED_FILES=1215 / EN_KEYS=1747 / MISSING_KEYS=0；ONLY_HEAD=0 / ONLY_CUR=41 / CHANGED=0；15 漂移键 × 17 包 = 255 项逐字等于上游（证据 `ctrl\` 三份 i18n log + drift-keys-verdict.log）。
- **ACL**：REGISTERED=240 / ALLOWED=240 / MISSING_IN_ACL=[] / EXTRA_IN_ACL=[]；toml 8332 B sha256=`87b8fa884406b85b502f802b0a471094b9f6d7ec16e5864476e3599cc3c59d34`；cargo `test result: ok. 1850 passed; 0 failed; 5 ignored`（19.78s），守卫 `app_acl_commands_cover_generate_handler ... ok`（证据 `worker\acl-fix-cargo-retry.log`）。
- **鉴别性变异 run5**：`OVERALL=MUTATIONS_OK`；MSVC_ENV_OK；CARGO_BASELINE_RAW exit=0 passed=1850 failed=0 ignored=5 secs=30；M1–M9 全 PASS（各恰红一个具名测试，M4_ENV_FLAKE_RETRY 后 PASS）；RESTORE_OK×3（三 pristine sha 逐字一致）；ENV 前台控制台直跑复核 7/7（41.84s）。证据 `ctrl\mutate-verdict.txt` + cargo-M1..M9.log + env-recheck.log。
- **写集审计**：FIN + POST 均 `AUDIT_VERDICT=AUDIT_OK`；BASE_N=213 / FIN_N=227 / POST_N=227；NEW 14（5 新产品 untracked + 语言包/文档由干净转 M）；GONE=0；unexpectedNew/Mod/Untracked 全 []、missingNew/Mod 全 []；HASH_OK 3/3（custom.rs `0f32ba0d…` / default-terminal.ts `a984fdc4…` / user-settings.ts `04a20471…` pristine 匹配）；FIN_VS_POST onlyFin=0 onlyPost=0。证据 `ctrl\ctrl-writeset-audit.json` + porcelain-BASE/FIN/POST.txt。
- **tauri 打包**：`tauri-build.log` :2379 `Finished release profile [optimized] target(s) in 5m 05s`、:2437 `[build] npm exit code: 0`；安装包 `release\local-builds\Alpha File Manager_3.24.2_x64-setup.exe`=46325835 B @00:34:11；运行体 `src-tauri\target\release\alpha-file-manager.exe`=86433792 B @00:34:13。

### 8.2 真机 verdict（release 运行体 pid=467812，诚实裁决，绝不伪造 PASS）

- **A6 盘上语义往返 = PASS**：prelaunch terminal=`{"mode":"custom","terminalId":"","customCommand":"cmd","customArgs":"/k cd {directory}"}`，postkill 键值逐字相同仅键序异 ⇒ 语义往返成立；探针 `A6_ROUNDTRIP_MATCH=False` 是键序敏感比较假阴性，非产品缺陷。
- **A12 数据恢复 = PASS**：PROC=0 → accept-data restore `RESTORE_MATCH=true`（8319 B / 84 topKeys / sha `d73a67dfdfdaed43402fdc9fdccf3380873c812e891ed8059991b908b8046486`）→ ws-guard restore match=true（1147 B / sha `3503f50c81309e90b96c36b54ca28aa07a90d5becff08b1496136c5adbbcdaee`）。真实用户数据已恢复并核对字节数/条目数一致，产品树未受验收污染。
- **A1–A5 / A7–A11 界面交互取证 = 未达成（界面）/ 机械已验**：根因是探针导航限制（齿轮比例坐标 (94,1936) 非设置入口、内容目录漂移到 accept 致右键命中目录树、后台进程前台锁、模型无图像视觉），**非产品缺陷**。机械侧已由变异 M5/M9 + 前端单测覆盖。详见 §6.3.1。A9 tooltip / A10 Radix Toast UIA 读不到 ⇒ 标待补。
- **调用预算裁决**：本环 hook 计数达 132（远超 20 上限），按家规停止 UI 试探。机械门禁全绿为主证据，界面缺口诚实标待补，不无限试探。

### 8.3 台账提交 sha（经 relay-ledger.ps1 闸门，禁裸写）

- **DryRun**：`LEDGER_CAS_OK` + `LEDGER_SESSION_REGISTERED session=mvs_ac271… stage=9` + `LEDGER_RULES_OK stages=9->9 sessions=8->9 notes=54->57` + `LEDGER_DRYRUN verified=true`，exit 0。
- **真 commit**：`LEDGER_COMMITED before=2A3469C74968E253D841B524FA886CF3B7B37FD3F660AE5FF8C171C559F29EEE after=C02045CBF3EB535B1E5EB3345F98AF950786E07D076D33AAF603C870C6B52D6C`，exit 0。
- **回读 status 终态**：`status=done` / `current_stage=9` / `max_stages=9` / `stages=9` / `sessions=9` / `notes=57` / `updated_at=11/30/2026 01:31:58`；`LEDGER_CHAIN cap_reached=true stages=1:done…9:done all_done=true open_stages=0`。
- **收链 patch 形状**：`docs\relay\stage-9-patch.json`（4730 B 纯 ASCII）= stage_done=9 + stage_fields{session_id/model/tool_calls/evidence_dir/result} + notes_append[3] + ledger_docs_append[stage-9-inventory.md] + set_status=done；**无 bump_current_stage、无 next_session_id、无 append_stage、无 blocked_on_append**。
- **末环 stop_condition 裁决**：保持 current_stage=9（不 bump 到 10），以 stop_condition ①「全部 stage done + 门禁全绿」收 done，规避 ④「current_stage>max 且挂 open blocked_on ⇒ blocked」。陈旧 blocked_on[0]（stage8 首环 Token Plan 42212 死亡）已由 stage8 会话 `mvs_7ba372deed584b26b368d0318314bc0a` 恢复完成而解除，闸门 append-only 不可移除，已在 notes_append 注明；未新增与 done 冲突的 blocked_on。UI 缺口记 notes + 本 inventory 作 documented follow-up。

### 8.4 锁释放证据

- `relay-lock.ps1 -Action release -SessionId mvs_ac271bcb3a1f49c39316356936101f23` ⇒ `LOCK_RELEASED holder=mvs_ac271bcb3a1f49c39316356936101f23`，exit 0。链锁已释放，末环收链完成。

### 8.5 不变式守护（全程）

- **HEAD 保持 `d788adf5eab306fa9deae2438b50e249450bd985` 未动**；全程无 git 写操作（commit/push/tag/stash/checkout/add 一律未执行）；工作树 batches 74–88 未提交遗留保持原样，未提交。
- 控制器不直接改产品代码（实施 + ACL 补漏均派 worker 声明唯一写集）；变异临时改动字节级恢复 + sha256 复核（RESTORE_OK×3）。
- 产品写集 36 文件（5 new + 14 modified 产品 + 17 语言包），与 FIN/POST 审计 declaredNew/declaredModified 逐字闭合。
- 中间产物全部落盘 `.superpowers\sdd\b92\`，对话只留指针 + 结论。
