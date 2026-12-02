# Handoff 2026-12-03 · 侧栏去「主页」+ 默认打开「导航器」（schema 34→35）

## 1. 背景与目标

用户指令原文：「从软件界面左侧导航中，去除"主页"这个链接，默认打开"导航器"页面。」

拆解为三条可验收目标：

1. 左侧导航（`src/router/routes.ts` 驱动的侧栏）不再出现「主页 / Home」条目；
2. 全新安装与默认设置下，应用启动落在「导航器」（navigator）；
3. 老用户已有的自选启动页不被粗暴改写 —— 需要一次带条件的设置迁移。

## 2. 方案与口径

- **不删除 home 页面模块**。`routes` 数组（侧栏数据源）里摘除 home；home 路由注册为**隐藏路由 `/home`**，书签 / 深链 / 快捷键 / 历史标签仍可到达；`/` 的 redirect 指向 `navigator`，且 redirect 项不进 routes 数组。
- **启动页下拉保留 `home` 选项**（`src/modules/settings/ui/categories/general/startup-page.vue`），用户仍可主动选择主页 —— 去除的是「默认」与「侧栏入口」，不是功能。
- **迁移口径（`USER_SETTINGS_SCHEMA_VERSION` 34 → 35）**：**仅当 `startupPage` 当前值恰好等于旧默认 `'home'` 时**才改写为 `'navigator'`；键缺失不写；`'last'` / `'dashboard'` 等用户自选值一律不动；`lastRoute` 不参与迁移。`resolveStartupRouteLocation('home')` 不再返回 null。
- 未改动：window-toolbar、shortcuts、类型定义、17 个语言包。

## 3. 改动清单（11 个文件）

产品/测试：

- `src/composables/use-init.ts`
- `src/composables/__tests__/use-init.test.ts`
- `src/modules/settings/ui/categories/general/startup-page.vue`
- `src/router/index.ts`
- `src/router/routes.ts`
- `src/router/__tests__/routes.test.ts`（新增）
- `src/stores/schemas/user-settings.ts`（`:28` `USER_SETTINGS_SCHEMA_VERSION = 35`）
- `src/stores/schemas/__tests__/user-settings.test.ts`
- `src/stores/storage/user-settings.ts`
- `src/utils/last-route.ts`
- `src/utils/__tests__/last-route.test.ts`

`git diff --shortstat -- src` = **10 files changed, 133 insertions(+), 25 deletions(-)**（+ 1 个未跟踪新测试文件 = 11）。每个 hunk 均带 `FORK-MODIFICATION 2026-12-03` 注释。

## 4. 门禁（全部盘上回读）

| 门禁 | 结果 |
|---|---|
| `vue-tsc --noEmit` | 0 error |
| eslint（`node .superpowers/sdd/eslint-nohome.mjs`） | 0 error / 0 warning |
| 全量单测 | 365 文件 / 3942 用例 全过（`.superpowers/sdd/nohome-vitest-full.log`） |
| 定向单测（4 文件） | 70 用例 全过 |
| `npm run tauri:build` | exit 0，日志出现 `Running makensis`（`.superpowers/sdd/nohome-build.log`） |

构建产物（盘上回读）：

- `src-tauri/target/release/alpha-file-manager.exe` = 89,124,864 B / 2026-11-30 22:41:00
- `src-tauri/target/release/bundle/nsis/Alpha File Manager_4.0.2_x64_setup.exe` = 46,969,983 B / 22:40:58

> 构建第一次失败的原因是 `error: failed to remove file ...alpha-file-manager.exe`（旧实例 PID 占用），`Stop-Process -Force` 后重跑成功。

## 5. 真机取证（本条是结论级证据）

**取证方式**：直接运行 `tauri:build` 产物（家规：`tauri dev` 的界面结论一律作废），用 PrintWindow 抓窗口。

- 截图：`.superpowers/sdd/nohome-live.png`（240,249 B / 2026-12-03 23:15:02，窗口 3864×2100）
- 双帧留证：`.superpowers/sdd/nohome-live-a.png`（同尺寸）
- 抓取日志：`.superpowers/sdd/nohome-cap2.log`（`window found pid=402740 area=8114400 waited_s=0`）

**画面判据（已核对）**：左侧导航栏自上而下为 应用 logo、导航器（高亮，当前页）、快速访问、面板、设置、扩展、网盘 —— **房子图标（主页）不存在**。内容区为文件列表类页面，非主页。

对照坏样本（旧 4.0.2，左侧含房子图标）：`.superpowers/sdd/afm-after-reveal.png`（355,941 B）。该对照在更早轮次已核对。

**迁移真机实证**：新包在用户**真实设置**上启动并存活（`afm_procs=1`），设置回读为

```
schema=35 startup=last lastRoute={"fullPageId":"","name":"navigator"}
```

即：`__schemaVersion` 由 34 升到 35，用户自选的 `startupPage='last'` **未被误改写** —— 正好验证了「仅旧默认值才改写」这条口径。

## 6. 未做 / 待办（诚实边界）

1. **合成前置态 A/B 取证未跑通**：原计划用「v34 + `startupPage='home'`」的合成设置验证「旧默认被改写」这一支。取证脚本 `.superpowers/sdd/nohome-verify.ps1` 的桌面闸门与截图器已修好（见 §7），但整轮 A/B 未成功执行；该分支目前**只有单测证据（70 用例）+ 代码走查**，没有真机截图。
2. 用户环境无损：该脚本带 `trap` 紧急还原，历轮失败均打印 `VERDICT emergency_restore=done`；设置备份在 `.superpowers/sdd/nohome-user-settings.backup.json`（8,318 B），盘上回读 `schema=35` 正常。
3. **15 语种 changelog 与 winget 更新未做** —— 属发版动作，留待下一次发版收口（见 `docs/plan-2026-12-03-batch93-upstream-roadmap.md` batch 96）。
4. 新产物**未复制**到 `release/` 顶层（该目录只放与官方资产 digest 逐字节一致的包）。
5. 本次提交**不含** relay 会话遗留的其它脏改动，只提交 §3 的 11 个文件。

## 7. 本轮工具坑（务必避开）

1. `docs` 与既往台账里写的「已验证」不可轻信：`nohome-verify.cmd` **在盘上根本不存在**，用它「后台启动」的轮次实际什么都没跑，只是复读了旧日志。凡是跨轮引用的脚本，动手前先 `Test-Path`。
2. `afm-capture-only.ps1` 原版逻辑是「先找窗口、找不到就 throw，找到之后才 `ShowWindow` + 等 `WarmupSeconds`」—— 所以**冷启动窗口迟迟不出现时，任何 WarmupSeconds 都无效**。已改为「在预算内轮询等窗口出现」（`AFM_WDS`）。
3. 取证脚本的 `$capturer` 指针必须与截图器改动**同步回读**：改完截图器忘了改指针，日志里出现的就是旧截图器的报错。
4. 新写截图器 `nohome-capture2.ps1` 在 PS 5.1 下 `Add-Type -TypeDefinition @'...'@` 报 `Parameter set cannot be resolved`（here-string 与 5.1 的 binder 相互作用）。**结论：不要重写已验证可用的 P/Invoke 脚本，改在它上面打最小补丁。**
5. 跨 `powershell.exe -File` 边界给带 `param()` 的脚本传参会触发 `AmbiguousParameterSet`；改用**环境变量**（`AFM_SHOT` / `AFM_WDS` / `AFM_SETTLE`）传参可靠。
6. 截图必须在 **Windows PowerShell 5.1** 下跑：PS 7 的 `Add-Type -AssemblyName System.Drawing` 报 `CS1069`（Bitmap 已转发到 System.Drawing.Common）。
7. 桌面名探针在本机（Windows 10.0.26300）是**死路**：`GetUserObjectInformationW(UOI_NAME)` 对 `GetThreadDesktop` / `GetProcessWindowStation` / `OpenDesktopW('Default')` 三种句柄一律失败。已改为**信号式闸门**（`Screen.AllScreens` 主屏 + `GetShellWindow` + `GetForegroundWindow` + `UserInteractive`），本轮实测 PASS。
8. `bash` 工具里 `cd` 之后用相对路径写文件会被安全策略硬拦；一律绝对路径。
9. 改完脚本必须回读：`([regex]::Matches($t,'[^\x00-\x7F]')).Count` = 0（纯 ASCII 家规）+ `Parser::ParseFile` 语法 0 错。
10. `Get-Content -TotalCount 3` 取 changelog 首条会命中空行，用 `Select-String -Pattern '^#+\s*\[' | Select -First 1`。

## 8. 证据路径索引

| 用途 | 路径 |
|---|---|
| 真机截图（新） | `.superpowers/sdd/nohome-live.png` |
| 真机截图（旧对照） | `.superpowers/sdd/afm-after-reveal.png` |
| 构建日志 | `.superpowers/sdd/nohome-build.log` |
| 全量单测日志 | `.superpowers/sdd/nohome-vitest-full.log` |
| 取证脚本（含 trap 还原） | `.superpowers/sdd/nohome-verify.ps1` |
| 截图器（已打等待补丁） | `.superpowers/sdd/afm-capture-only.ps1` |
| 用户设置备份 | `.superpowers/sdd/nohome-user-settings.backup.json` |
| 上游排批文档 | `docs/plan-2026-12-03-batch93-upstream-roadmap.md` |

---

## 9. 收口补记（2026-12-01 下午会话）：§6.1 合成前置态 A/B 真机取证已跑通

**结论：A 支（旧默认 `home` 被迁移改写）真机证据成立，§6.1 未做项关闭。**
B 支（用户自选值不被改写）已有 §5 的真实设置实证，两支合起来覆盖迁移口径全部分支。

### 9.1 运行方式与结果（数字均当场盘上回读）

- 运行器：**pwsh 7**（`C:\Users\Duanyi\AppData\Local\Microsoft\WindowsApps\Microsoft.PowerShell_8wekyb3d8bbwe\pwsh.exe`）
  `-NoProfile -ExecutionPolicy Bypass -File .superpowers\sdd\nohome-verify.ps1`，**EXITCODE=0**。
  日志：`.superpowers/sdd/nohome-ab-run.log`（stderr 文件 `nohome-ab-run.err` 为空）。
- 桌面闸门：`desktop_gate=PASS signal-based`（screens=1、主屏 2194×1234、shell_window=131486、
  foreground_window=590578、UserInteractive=True）；桌面名 API 在本机依旧不可用（已知坑，§7.7）。
- 被测 exe：`src-tauri\target\release\alpha-file-manager.exe` = **89,113,088 B / 2026-12-01 14:06:45**
  （任务③的构建，已含任务①全部改动，无需重打包）。
- 前置态写入：`pre_schemaVersion=34 / pre_startupPage=home / pre_lastRoute_name=navigator`。
- 启动与截图：app_pid=273992，窗口 area=8114400、waited_s=0，`capturer_exit=0`。
- **迁移回读：`post_schemaVersion=35 / post_startupPage=navigator / post_lastRoute_name=navigator`**
  ⇒ 「仅旧默认值 home 才改写为 navigator」在真机成立。
- 恢复：脚本内 `restored_schemaVersion=35 / restored_startupPage=last / DONE=ok`；
  **独立复核**（脚本外重读盘）：进程数=0、真实设置与备份均 **8,318 B**、
  `RESTORE_HASH_EQUAL=True`（SHA256 逐字节一致）、schema=35 / startup=last / lastRoute=navigator、顶层键 84 个。

### 9.2 截图目验（describe_images，本模型不能直接读图）

- 截图：`.superpowers/sdd/nohome-testA.png` = **262,654 B / 2026-12-01 14:56:11**。
- VQA 参数：`.superpowers/sdd/nohome-ab-vqa-args.json`。
- 目验结论：左侧导航自上而下为 logo、导航器（文件夹图标，**高亮**）、快速访问、设置、扩展、网盘 + 底部盘符；
  **左导航无「主页 / Home」条目**（房子图标只出现在内容区顶部路径工具栏，属工具栏控件，不是侧栏入口，不影响判据）；
  内容区为「位置」页（标签页「位置」、路径 `sfm://locations`），分区自上而下：
  分区 5 / 设备 1 / 网盘 3 / 远程连接 3 / 个人文件 7（顺带复证任务③分区在位）。
  ⇒ 合成旧默认用户启动后**落在导航器而非主页**，界面判据通过。

### 9.3 运行前修掉的一个真实隐患：备份过期

- 旧备份 `nohome-user-settings.backup.json`（2026-11-30 22:23:03）还是 **schema=34**，
  而真实设置已被应用迁到 **schema=35**（2026-12-01 14:07:37）——直接跑脚本会把用户设置**回退到旧 schema**。
- 处置：确认 AFM 进程为 0 后，把旧备份另存为 `.superpowers/sdd/nohome-user-settings.backup.schema34.json`，
  再用当前真实设置刷新备份（刷新后哈希一致=True），然后才跑脚本。恢复终态即用户最新真实状态。

### 9.4 本轮工具坑（续 §7）

1. **`nohome-verify.ps1` 必须用 pwsh 7 跑**：脚本第 144 行 `-Encoding utf8NoBOM` 是 PS7 专属枚举，
   PS 5.1 会在参数绑定直接失败（历轮 A/B 未跑通的具体原因未逐一复盘，此为本轮确认的硬约束）。
   截图子步骤仍由脚本内部切到 PS 5.1 执行，不受影响。
2. **跑任何「备份→灌夹具→恢复」脚本前，先比对备份与真实文件**（哈希/schema/字节数）：
   备份可能落后于真实状态（本轮落后一个 schema 版本）。刷新备份必须在杀净应用进程之后。
3. 脚本 `backup_bytes` verdict 打印的是 `Get-Content -Raw` 的**字符数**（8056），不是文件字节数（8318），
   回读核对时别把两者混用。

### 9.5 证据路径（全路径）

```
F:\soft\00selfmade\filemanager\sigma-file-manager\.superpowers\sdd\nohome-ab-run.log
F:\soft\00selfmade\filemanager\sigma-file-manager\.superpowers\sdd\nohome-ab-run.err
F:\soft\00selfmade\filemanager\sigma-file-manager\.superpowers\sdd\nohome-testA.png
F:\soft\00selfmade\filemanager\sigma-file-manager\.superpowers\sdd\nohome-ab-vqa-args.json
F:\soft\00selfmade\filemanager\sigma-file-manager\.superpowers\sdd\nohome-user-settings.backup.json
F:\soft\00selfmade\filemanager\sigma-file-manager\.superpowers\sdd\nohome-user-settings.backup.schema34.json
```

本轮未改任何产品代码、未提交（docs 按既有惯例留盘未提交）；relay 脏改动未触碰。
