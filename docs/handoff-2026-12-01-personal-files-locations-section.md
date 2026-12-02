# Handoff · 任务③「位置」页新增「个人文件」分区（2026-12-01）

> 本文档是**自包含交接件**：新会话读完本文即可掌握背景、目标、进度、下阶段计划，
> 不需要回翻派工书或上一轮对话。凡本文出现的数字，均为写稿时**当场从盘上回读**所得。

---

## 0. 元信息

| 项 | 值 |
|---|---|
| 仓库根 | `F:\soft\00selfmade\filemanager\sigma-file-manager` |
| 分支 / HEAD | 工作分支，`e18f8c02 feat(navigator): remove Home from left nav and default startup to Navigator`（任务①提交，已 push 口径见 §7） |
| 写稿时间 | 2026-12-01 11:50 (+08:00) |
| 写稿时工作树 | **未提交**（任务③改动全部在 `src/` 下，24 个已跟踪文件 modified + 1 个未跟踪新文件） |
| 接力链状态 | `docs/relay.json` = `status=done` / `current_stage=9/max_stages=9` ⇒ **接力链已跑完，不能直接再起**（见 §9.3） |
| 相关既有台账 | 任务①：`docs/handoff-2026-12-03-nohome-default-navigator.md`；上游排批：`docs/plan-2026-12-03-batch93-upstream-roadmap.md` |

---

## 1. 背景

Alpha File Manager 4.0.2 的**导航器 → 位置**页当前展示四个分区，自上而下为：
「分区（盘符）」→「设备（手机 / MTP）」→「网盘」→「远程控制」。

用户 2026-12-01 提出补充需求（原文）：

> 补充要求，修改导航器页面的位置页面，在位置页面的底部（当前是在远程连接模块下面），添加个人文件模块，显示包括桌面、document、下载、视频、图片等等个人文件夹

即：**在「远程控制」分区之下新增「个人文件」分区**，列出用户的桌面、文档、下载、图片、视频、音乐等个人文件夹。

项目**已有**「主页」面板展示同类个人文件夹（`src/modules/home/composables/use-user-directories.ts`），
但那是主页模块，不在「位置」页；本任务是让「位置」页也有一份自己的个人文件分区。

---

## 2. 目标（做完即算成功）

1. 「位置」页最底部出现「个人文件」分区，标题带图标，与上面四个分区视觉同源。
2. 分区内列出桌面 / 文档 / 下载 / 图片 / 视频 / 音乐（路径取 Windows Known Folder，**能跟随重定向与 OneDrive 接管**）。
3. 条目可点击进入、可在路径栏显示、可参与现有的分组 / 排序 / 刷新逻辑。
4. 全部 17 个语言包都有「个人文件」标题文案。
5. 三道门禁全绿 → `npm run tauri:build` 出包 → **真机截图证明分区出现在「远程控制」之下** → 提交 → 本台账收口。

---

## 3. 已完成（写稿时盘上回读确认）

### 3.1 新增文件（未跟踪）

| 文件 | 字节 | 行数 | 作用 |
|---|---|---|---|
| `src/utils/personal-directories.ts` | 9,678 | 264 | 个人文件夹唯一取数模块 |

导出清单（写稿时逐行回读确认）：

- `PersonalDirectoryDefinition { name, titleKey, iconName: string, pathFn: () => Promise<string> }`
- `personalDirectoryDefinitions` —— 顺序固定为 **home → desktop → downloads → documents → pictures → videos → music**，
  `iconName` 依次 `HomeIcon / MonitorIcon / DownloadIcon / FileTextIcon / ImageIcon / VideoIcon / MusicIcon`，
  `pathFn` 分别走 Tauri `homeDir / desktopDir / downloadDir / documentDir / pictureDir / videoDir / audioDir`
  （音乐用 `audioDir()`，不是 `musicDir()`）。
- `getPersonalDirectoryDefaultPaths` / `hasPersonalDirectoryDefaultsResolved` / `resetPersonalDirectoryCache`
- `ensurePersonalDirectoryPaths()` —— 增量缓存、逐项 try/catch、失败项下次重试
- `createPersonalDirEntry(path, name)` —— 置 `location_group: 'personal'`，**不带 icon 字段**
- `buildPersonalLocationEntries(customizations, defaultPaths)` —— 纯函数，尊重主页自定义
  （`deleted` 跳过、`title` 覆盖、`path` 覆盖、`custom:*` 追加、按归一化路径去重、`i18n.global.t` 回落末段词）
- `getCachedPersonalLocationEntries()` / `refreshPersonalLocationEntries()`（后者含 store 访问 + 全异常兜底为 `[]`）

> **设计约束（重要）**：本模块**故意不 import** 主页的 `use-user-directories.ts`。
> 原因：那个 composable 在**模块作用域**就调用 `useUserSettingsStore()`，
> 被 `virtual-locations.ts` 静态引用会在无 pinia 实例时直接抛错。
> 代价是「两处口径」需要人工同步 → 已在两处互写 **FORK-CONSISTENCY** 注释指针。
> 主页侧改成 import 复用，留到后续批次（其单测 mock 情况未核实，风险不可控）。

### 3.2 已修改文件（`git diff --stat -- src` 实测：24 files changed, 70 insertions(+), 7 deletions(-)）

| 文件 | 改了什么 |
|---|---|
| `src/types/dir-entry.ts` | `LocationGroup` 加 `'personal'`；文档注释补一行说明该分组含义 |
| `src/modules/navigator/components/file-browser/file-browser-entry-groups.ts` | `FileBrowserLocationGroups` 加 `personal: DirEntry[]`；`groupFileBrowserLocationEntries()` 的 `groups` 初始化加 `personal: []` 并新增 `else if (entry.location_group === 'personal')` 分支；`getFileBrowserSectionEntryOrder()` 的 location 分支在 `...locationGroups.remote,` 之后追加 `...locationGroups.personal,` |
| `src/modules/navigator/components/file-browser/utils/file-browser-virtual-rows.ts` | `FileBrowserSectionKey` 加 `\| 'personal'`；`GRID_SECTION_STICKY_INDEXES` 加 `personal: 18`；`createSectionBuilders()` 的 `locationSections` 在 remote 之后新增 personal 块（`variant: 'dir'` + `entries: locationGroups.personal` + `entryHeight: metrics.gridDirEntryHeight`） |
| `src/modules/navigator/components/file-browser/file-browser-grid-view.vue` | `getSectionLabel` 加 `case 'personal': return t('fileBrowser.personalFiles');`；import 加 `HomeIcon`；`SECTION_ICONS` 加 `personal: HomeIcon,` |
| `src/modules/navigator/components/file-browser/file-browser-list-view.vue` | import 加 `HomeIcon`；`getSectionLabel` 加 personal case；`SECTION_ICONS` 加 `personal: HomeIcon,` |
| `src/utils/virtual-locations.ts` | 新增 import（见 §4）；`buildLocationsDirectoryFromDrives()` 加第 4 参 `personalEntries: DirEntry[] = getCachedPersonalLocationEntries()`；`entries` 数组在 `...remoteEntries,` 后追加 `...personalEntries,`；`readLocationsDirectory()` 的 `Promise.all` 加第 3 项 `refreshPersonalLocationEntries()` 并以第 4 参显式传入；doc 注释「三处生成同口径」补上个人条目 |
| `src/modules/home/composables/use-user-directories.ts` | 只加 **FORK-CONSISTENCY** 指针注释（4 行），**不改任何逻辑** |
| `src/localization/messages/*.json` × 17 | 各加一行 `fileBrowser.personalFiles` |

### 3.3 i18n 实测结果

- 语言包数量 **17**（`ch de en es fa fr he hi hy it ja pt ru sl tr ur vi`），每个包各加 1 行。
- 补丁脚本 `.superpowers/sdd/apply-personal-files-i18n.mjs`：
  第一次跑 `patched=17 skipped=0 total=17`，第二次跑 `patched=0 skipped=17 total=17` ⇒ **幂等**。
- 逐码点校验 `ch / ja / vi / fa` 四个非拉丁语种全部 `codepoints_ok=true`，`BAD=0`。
- 中文取值「个人文件」，日文「個人用ファイル」，越南文「Tệp cá nhân」，波斯文含 ZWNJ（U+200C）。

### 3.4 分区顺序（两视图一致）

`drives` → `devices` → `netdisk` → `remote` → **`personal`（最底部）**。
空分区由既有 `.filter(section => section.entries.length > 0)` 自动隐藏，不需额外判断。

---

## 4. 写稿时刚修掉的一处断裂（已修，需复核）

`src/utils/virtual-locations.ts` 批量打补丁时，**import 那一处锚点写错**（脚本里把源码的单引号写成了反引号），
导致 `getCachedPersonalLocationEntries` / `refreshPersonalLocationEntries` **被使用但未 import**，
`vue-tsc` 必挂。已用 `edit` 工具补齐，写稿时回读确认：

```
37| } from '@/utils/personal-directories';
```

其余 8 处补丁（函数签名 / entries 展开 / `Promise.all` / 实参传递 / 注释 / FORK 指针）均已落盘。

---

## 5. 未完成清单（按顺序做）

| # | 事项 | 状态 |
|---|---|---|
| 1 | 复核 §4 的 import 已修（`vue-tsc` 应不再报 `personal-directories` 未定义） | 待做 |
| 2 | 补/改单测 | 待做（见 §6.1） |
| 3 | 三道门禁：vue-tsc / eslint / vitest | 待做 |
| 4 | 停 AFM 进程 → `tauri:build` 打包 | 待做 |
| 5 | 真机截图取证（证明「个人文件」在「远程控制」之下） | 待做 |
| 6 | 提交（只 add 产品文件，**不要碰 relay 脏改动**） | 待做 |
| 7 | 本台账收口（补写「已完成 / 证据 / 未做项」） | 待做 |

---

## 6. 下阶段计划（可直接执行）

### 6.1 单测

新建 `src/utils/__tests__/personal-directories.test.ts`，覆盖：
`buildPersonalLocationEntries` 的纯函数行为（deleted 跳过 / title 覆盖 / path 覆盖 / custom 追加 / 归一化去重 / i18n 回落）。

扩 `src/modules/navigator/components/file-browser/__tests__/file-browser-location-groups.test.ts`
（现 6,752 B）：断言 `location_group === 'personal'` 的条目落到 `groups.personal`，且
`getFileBrowserSectionEntryOrder()` 把 personal 排在 remote 之后。

视情况扩 `src/utils/__tests__/virtual-locations.test.ts`（现 28,546 B）：
断言 `buildLocationsDirectoryFromDrives()` 传入 personalEntries 时条目出现且顺序在 remote 之后。

> ⚠️ 既有 `buildLocationsDirectoryFromDrives` 的 `personalEntries` 是**默认参数**，
> 默认值读模块缓存、不碰 pinia、不 await —— 这样既有单测与同步调用方行为不变。
> 只有 `readLocationsDirectory()`（本就 async）真正 `await` 解析。

### 6.2 三道门禁

- `vue-tsc`：0 错误
- `eslint`：0 错误 0 警告
- `vitest`：全量（任务①基线：365 文件 / 3942 用例全过）—— 本轮新增用例后应仍全绿

### 6.3 打包与取证

1. **先停进程**：`Stop-Process -Name alpha-file-manager -Force`
   （写稿时该进程在跑，**PID 79424**；exe 被占用会导致 `tauri:build` 失败）
2. `npm run tauri:build`（**只能用打包产物做界面验收**，`tauri dev` 的界面结论一律作废）
3. 启动产物并等存活：

```powershell
$e='F:\soft\00selfmade\filemanager\sigma-file-manager\src-tauri\target\release\alpha-file-manager.exe'
Start-Process -FilePath $e -WorkingDirectory (Split-Path $e)
$t0=Get-Date; do{ Start-Sleep 5; $p=@(Get-Process -Name alpha-file-manager -EA SilentlyContinue); $ms=[int]((Get-Date)-$t0).TotalMilliseconds }while($p.Count -eq 0 -and $ms -lt 25000)
```

4. 截图（唯一可行形态：PS 5.1 + `-EncodedCommand` + 环境变量传参，**不要用 `-参数`**）：

```powershell
$p51=Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$sdd='F:\soft\00selfmade\filemanager\sigma-file-manager\.superpowers\sdd'
$cmd='$env:AFM_SHOT="'+$sdd+'\personal-live.png"; $env:AFM_WDS="90"; $env:AFM_SETTLE="25"; & "'+$sdd+'\afm-capture-only.ps1"; exit $LASTEXITCODE'
& $p51 -NoProfile -EncodedCommand ([Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($cmd))) 1> (Join-Path $sdd 'personal-cap.log') 2> (Join-Path $sdd 'personal-cap.err')
```

5. **判据**：截图里「位置」页自上而下依次是 分区 / 设备 / 网盘 / **远程控制** / **个人文件**，
   且个人文件分区内能看到「桌面」「文档」「下载」「图片」「视频」「音乐」等条目。

> 抓屏纪律：抓屏前确认线程在 **Default 桌面**（本机影刀 RPA 会开虚拟桌面，在那上面抓到的画面不是真实的）。
> 取帧优先 `PrintWindow(hwnd, hdc, 2)`。

### 6.4 提交

只 `git add` 任务③的**产品文件**（24 个 modified + 1 个新文件 `src/utils/personal-directories.ts`），
**不要** `git add -A` / `git add .` —— 工作树里有 **20 条 relay 遗留脏改动**
（`AGENTS.md`、`docs/AGENT-RELAY.md`、`docs/RELAY-ADAPTATION.md`、`docs/RELAY-SOP.md`、
`docs/relay/ACTIVATION-PROMPT.txt`、`docs/relay/adaptation-*` 等），
它们**不提交、也不丢弃**。`.superpowers/sdd/` 下的本轮辅助脚本按既有惯例处理（任务①未提交它们）。

---

## 7. 已验证 / 推断 / 未验证（三分法）

### 7.1 已验证（盘上回读，2026-12-01 11:50 前后）

- `git log --oneline -1` = `e18f8c02 feat(navigator): remove Home from left nav and default startup to Navigator`
- `git status --porcelain -- src`：24 个 modified + `?? src/utils/personal-directories.ts`
- `git diff --stat -- src` = **24 files changed, 70 insertions(+), 7 deletions(-)**
- `src/utils/personal-directories.ts` = **9,678 B / 264 行**
- `src/utils/virtual-locations.ts` 中 personal 相关 9 行全部就位（L37 import、L226/239/252/302/305/312 等），
  `Select-String` 逐行回读确认
- 17 个语言包 `fileBrowser.personalFiles` 均存在；`ch/ja/vi/fa` 逐码点校验通过；补丁脚本两次跑幂等
- `docs/relay.json` = `status=done` / `current_stage=9/9`
- 写稿时 `alpha-file-manager` 进程在跑，PID **79424**

### 7.2 推断（合理但**未实测**，别当已验证）

- `vue-tsc` 现在能通过 —— 推断依据是「缺失 import 已补、类型面只加了一个联合成员」，
  但**未跑过**，必须实跑确认
- 「个人文件」分区会出现在「远程控制」之下 —— 推断依据是 `getFileBrowserSectionEntryOrder()` 与
  `createSectionBuilders()` 都把 personal 排在 remote 之后；**未截图验证**
- Known Folder 路径在本机能正确解析出桌面/文档/下载等 —— 未实测（Windows 上 OneDrive 接管可能把
  「文档/图片」重定向到 OneDrive 目录，属正常现象）
- 17 个语种译文符合本地化书写惯例 —— 未做母语审校

### 7.3 未做 / 未验证

- **三道门禁一次都没跑**（vue-tsc / eslint / vitest）
- **没打过包**（`tauri:build`）
- **没有任何本轮真机截图**
- **没提交**
- 单测一行没写
- 「位置」页在真实运行时的渲染效果、点击进入个人文件夹是否正常、路径栏显示是否正常 —— 全部未验

---

## 8. 证据路径（全路径）

产物 / 脚本：

```
F:\soft\00selfmade\filemanager\sigma-file-manager\src\utils\personal-directories.ts
F:\soft\00selfmade\filemanager\sigma-file-manager\src\utils\virtual-locations.ts
F:\soft\00selfmade\filemanager\sigma-file-manager\src\types\dir-entry.ts
F:\soft\00selfmade\filemanager\sigma-file-manager\src\modules\navigator\components\file-browser\file-browser-entry-groups.ts
F:\soft\00selfmade\filemanager\sigma-file-manager\src\modules\navigator\components\file-browser\file-browser-grid-view.vue
F:\soft\00selfmade\filemanager\sigma-file-manager\src\modules\navigator\components\file-browser\file-browser-list-view.vue
F:\soft\00selfmade\filemanager\sigma-file-manager\src\modules\navigator\components\file-browser\utils\file-browser-virtual-rows.ts
F:\soft\00selfmade\filemanager\sigma-file-manager\src\modules\home\composables\use-user-directories.ts
F:\soft\00selfmade\filemanager\sigma-file-manager\src\localization\messages\{ch,de,en,es,fa,fr,he,hi,hy,it,ja,pt,ru,sl,tr,ur,vi}.json
F:\soft\00selfmade\filemanager\sigma-file-manager\.superpowers\sdd\apply-personal-files-i18n.mjs
F:\soft\00selfmade\filemanager\sigma-file-manager\.superpowers\sdd\apply-personal-files-src3.mjs
F:\soft\00selfmade\filemanager\sigma-file-manager\.superpowers\sdd\afm-capture-only.ps1
```

本轮产出（待生成）：截图建议存 `F:\soft\00selfmade\filemanager\sigma-file-manager\.superpowers\sdd\personal-live.png`；
构建日志 `...\nohome-build.log` 同级；本台账收口后仍留在 `docs/`。

相关既有台账：

```
F:\soft\00selfmade\filemanager\sigma-file-manager\docs\handoff-2026-12-03-nohome-default-navigator.md
F:\soft\00selfmade\filemanager\sigma-file-manager\docs\plan-2026-12-03-batch93-upstream-roadmap.md
F:\soft\00selfmade\filemanager\sigma-file-manager\AGENTS.md
```

---

## 9. 本轮工具坑（照抄，别再踩）

### 9.1 本轮新踩

1. **PowerShell 内联 `node -e` 跑带正则的脚本会被引号规则咬碎**
   （报「参数列表中缺少参数」「表达式或语句中存在意外的标记」）。
   → 一律落盘成 `.mjs` 再 `node <file>` 执行。
2. **`.mjs` 模板字符串里写反引号会自伤**：`` `...` `` 嵌 `` ` `` 需要转义，写坏直接 SyntaxError。
   → 改用普通单引号字符串拼接（`"'" + x + "'"`），或用 `String.fromCharCode(34)`。
3. **`node -e` 里写多行字符串时，真实换行会炸**（`Expected ',', got 'string literal'`）。
   → 用 `\n` 转义。
4. **`edit` 工具的参数必须放在顶层**（`file_path` / `old_string` / `new_string`），
   包成 `{"arguments": "..."}` 会报 `must have required properties`。
5. **`git diff --stat` 不含未跟踪文件** ⇒ `personal-directories.ts` 的体积要单独 `Get-Item` 读。
6. **脚本幂等 marker 要选「只会在成功产物里出现」的字符串**（如 `case 'personal':`），
   别选原文里本来就有的片段，否则会把「没打上」误判成「已完成」。

### 9.2 前几轮已踩、仍然有效

- **用工作区相对路径读本仓库文件会返回与绝对路径不一致的内容** ⇒ 一律绝对路径。
- 假设 sigma 有 `DirEntryIconName` / `DirEntry.icon`：**全仓 0 命中，不存在** ⇒ 条目**不带 icon 字段**。
- `src/localization/messages/zh-cn.json` 不存在，简中是 `ch.json`；`en.json` 里没有 `sections.*` 命名空间。
- 「位置」页分区标题**不是** `FileBrowserTree.vue` 渲染的，是 `file-browser-virtual-rows.ts` + grid/list 两视图。
- `FileBrowserSectionKey` 与 `FileBrowserGridSectionKey` 是**同一个类型**（`file-browser-virtual-rows.ts` 里
  `export type FileBrowserGridSectionKey = FileBrowserSectionKey;`）⇒ 加键必须**同步**两视图的
  `SECTION_ICONS` 与 `getSectionLabel`。
- `.superpowers\sdd\` 下的 `glob` 恒空（点目录被忽略规则屏蔽）⇒ 用 `read` / `Get-ChildItem`。
- `tauri dev` **不能**用于界面验收。
- 不带 rustup toolchain PATH 前置的非交互构建会报 `cargo metadata program not found`。
- PowerShell 重定向跑 eslint CLI 会产空日志 ⇒ eslint 走 node 脚本（`.superpowers/sdd/eslint-nohome.mjs`）。
- `Remove-Item` 删日志会被权限硬拦 ⇒ 走 `mavis-trash`。
- 本机 `GetUserObjectInformationW(UOI_NAME)` 对三种桌面句柄一律失败 ⇒ 桌面判据改信号式
  （`Screen.AllScreens` 主屏 + `GetShellWindow` + `GetForegroundWindow` + `UserInteractive`），已实测 PASS。

---

## 10. 家规约束（改本仓必读）

1. **面向用户的输出一律简体中文**；品牌固定 **Alpha File Manager**。
2. **受保护常量不得改**：mDNS 服务名、legacy 数据目录名、Tauri `identifier`。
3. **真机界面验收只用 `npm run tauri:build` 的打包产物**；`tauri dev` 的界面结论一律作废。
4. **后台构建不挂 stdout 管道**（`.cmd` 内自行 `> log 2>&1`）。
5. `.superpowers/sdd/*.cmd|*.ps1` 必须**纯 ASCII**（本轮的 `.mjs` 是脚本，不受此约束，但其中文已用字面量）。
6. **项目文件只落在 `sigma-file-manager\` 内**。
7. **relay 脏改动一律不碰**：不提交、不丢弃（见 §6.4）。
8. `release/` 顶层只放与官方资产 digest **逐字节一致**的包；任务③新产物**不**复制进 `release/`。
9. 新增用户可见文案要落 `src/localization/messages/` **全部 17 个**语言包（本次已做）。
10. **对外发布（GitHub Release / 站内替换 / tag）须先获用户批准**，本批不在范围内。
11. **结论写进本仓库 `docs/`**；指针用相对仓库根写法；严禁读跨项目目录的交接卡
    （`E:\Users\Duanyi\.minimax\.minimax\maintenance\task-state\LATEST.md` 属**别的项目**，不是本会话上下文）。
12. **明显的 bug 直接按推荐方案修，不要发问卷**；删除/覆盖用户数据、需要付费或对外发布、
    消耗大量时间或显著改变架构方向 —— 这三类才需要先问用户。

---

## 11. 并行事项（不属于本任务，但别重复踩）

### 11.1 任务②问卷**仍未答复**

问卷 `ask_7a579676f481f483d72c8320` 问的是两件事：

1. 上游「导航面板」（`bd28f69f` + `5a374462`）：**只吸收**「面板内键盘导航 + 切换面板保留选中行」两个能力
   （推荐，排 batch 97），还是整套移植（需先出设计稿），还是都不做；
2. batch 93+ 是否**重起自动接力链**（要起需先重置 `docs/relay.json`、修 `docs/relay/ACTIVATION-PROMPT.txt` 三处漂移、
   分类处理 20 条 relay 脏改动），还是本会话手工按批次推进，还是先放着。

**结论未到之前不得假设任何一方。** 本任务③不依赖该答复，可继续推进。

### 11.2 任务①遗留待办（受阻原因已全部排除，脚本就绪未跑）

合成 v34 + `startupPage='home'` 前置态的 A/B 真机取证。
脚本：`F:\soft\00selfmade\filemanager\sigma-file-manager\.superpowers\sdd\nohome-verify.ps1`（含 trap 紧急还原）。

### 11.3 接力链不能直接起

`docs/relay.json` = `status=done` / `current_stage=9/max_stages=9` ⇒ 启动器会以 `exit 3` 退出；
且 `docs/relay/ACTIVATION-PROMPT.txt` 有三处内容漂移。要重起需先修这两样 + 处理脏改动。

---

## 12. 收口要求（做完本任务时）

1. 本文件**追加**收口条目：完成项、门禁数字（**当场回读盘上产物，不许从摘要抄**）、
   产物字节数、截图路径、提交 sha。
2. 未能完成的项写进「未做项」，不得留空。
3. 交接 prompt **写在回答正文**，只给本文与其它必要文档的**全路径**，不复述本文内容。
4. 数字、节号、sha、字节数一律**落盘后独立回读复核**，不信任生成装置自己的断言。

---

*（本文由 2026-12-01 11:50 的会话写盘；所有数字均当场从盘上回读。）*

---

## 13. 收口条目（任务③执行会话追加；数字均当场盘上回读）

### 13.1 结论

**任务③已完成并收口。**「位置」页最底部（「远程连接」分区之下）新增「个人文件」分区，
§2 五条目标全部达成：分区出现且视觉同源、Known Folder 取数跟随重定向、条目可进入/可显示/参与分组排序刷新、
17 语言包齐、三道门禁全绿 → 打包 → 真机截图目验通过 → 已提交。
提交 sha：`bbfb53d66a416c2329b60b1ca684c5ccdace4184`（`feat(navigator): add personal files section to locations page`）。

### 13.2 完成项（对照 §5 清单，7/7）

1. **§4 import 复核** ✓ —— vue-tsc 全绿，`personal-directories` 未定义报错消失。
2. **单测** ✓ —— 新增 `src/utils/__tests__/personal-directories.test.ts`（14 用例）、
   `src/utils/__tests__/virtual-locations-personal.test.ts`（4 用例）；
   `file-browser-location-groups.test.ts` 扩 4 用例。绑定测试竞态修复：beforeAll 串行预热
   `await import('@tauri-apps/api/path')` + 测试内串行 for 循环（不改产品代码）。
3. **三道门禁** ✓ —— 数字见 §13.3。
4. **打包** ✓ —— 先停 AFM 进程（AFM_PROCS_AFTER_KILL=0），`build-fb4.cmd` BUILD_EXIT=0，
   release 编译 9m52s；45 条 Rust warning 均为既有 dead-code 警告，非本批引入。
5. **真机截图取证** ✓ —— Default 桌面信号 PASS（USER_INTERACTIVE=True、SHELL_WINDOW=131486），
   启动打包 exe 后用 `afm-capture-only.ps1`（PrintWindow flag 2，AFM_WDS=90/AFM_SETTLE=25）取帧，
   CAP_EXIT=0、窗口 waited_s=0；目验走 mcode-tools `describe_images`（见 §13.7 坑 1）。
6. **提交** ✓ —— `git add -- src`，STAGED=28 / STAGED_OUTSIDE_SRC=0；提交后 SRC_DIRTY=0、
   TOTAL_DIRTY=21（src 外脏改动原样保留，未提交未丢弃）。
7. **本台账收口** ✓ —— 即本节。

关键实现裁决（补充 §3.1）：`personal-directories.ts` 的三个外部依赖**全部动态 import**
（与 remote-location-refs 同一教训：避免模块图污染既有测试的 mock）；
`buildPersonalLocationEntries` 加可选第三参 `translate` 保持纯函数可测，refresh 传真 t，不传时 key 末段回落；
en.json 补丁后做了缩进规范化。17 语言包 `fileBrowser.personalFiles` 键齐。

### 13.3 门禁数字（当场盘上回读）

全量三跑（后台任务 bg_6dab1553，终态 succeeded）：

- `npm run ts`（vue-tsc --build）：**TS_EXIT=0**（`.superpowers/sdd/personal-ts.log`）。
- `npm run test:unit:run`：**VITEST_EXIT=0** —— **Test Files 367 passed (367) / Tests 3967 passed (3967) /
  Duration 140.10s**（Start at 13:52:03；`.superpowers/sdd/personal-vitest.log` 尾部盘上回读）。
- ESLint（Node API runner，11 个目标文件）：**ESLINT_ERRORS=0 / ESLINT_WARNINGS=0**。

提交后复核（本收口轮复跑，src 无改动）：

- `npm run ts` 复跑 **TS2_EXIT=0**（`.superpowers/sdd/personal-ts2.log`）。
- `eslint-personal.mjs` 复跑 **ESLINT2_EXIT=0 / ESLINT_ERRORS=0 / ESLINT_WARNINGS=0**
  （`.superpowers/sdd/personal-eslint.log`，runner 自写；退出码另存 `personal-closeout-exits.txt`）。
- vitest 未复跑（全量 140s；提交后 SRC_DIRTY=0，全量结果仍有效）。

### 13.4 产物与证据（字节数当场盘上回读）

| 产物 | 全路径（相对仓库根） | 字节 | LastWriteTime |
|---|---|---|---|
| 便携 exe | `src-tauri\target\release\alpha-file-manager.exe` | **89,113,088** | 2026-12-01 14:06:45 |
| NSIS 安装包 | `src-tauri\target\release\bundle\nsis\Alpha File Manager_4.0.2_x64-setup.exe` | **46,980,083** | 2026-12-01 14:06:43 |
| 真机截图 | `.superpowers\sdd\personal-live.png` | **262,726** | 2026-12-01 14:08:02 |

日志：`personal-ts.log` / `personal-ts2.log` / `personal-vitest.log` / `personal-eslint.log` /
`personal-build.log` / `personal-cap.log` / `personal-closeout-exits.txt`（均在 `.superpowers\sdd\`）。
VQA 参数：`.superpowers\sdd\personal-vqa-args.json`。
**未复制进 `release/`**（家规 8）；**未对外发布**（家规 10）。

### 13.5 真机目验结论与口径差异裁决

`describe_images` 目验输出：页面=「位置」（sfm://locations）；主区域分区自上而下为
**分区 5 / 设备 1 / 网盘 3 / 远程连接 3 / 个人文件 7**，「个人文件」在**最底部** ✓。
个人文件分区 7 项齐全：首页、桌面、下载、文档（界面显示「文件」）、图片、视频、音乐。

三处口径差异**均查实为既有产品口径/已裁决设计，不改代码**：

1. 远程分区实际产品文案是「**远程连接**」——本文 §1/§2 写的「远程控制」指同一分区（用户原话即「远程连接模块」）。
2. 「文档」显示为「**文件**」= `ch.json` 既有 `userDirs.documents: "文件"`（与主页同源同口径，Select-String 实测）。
3. **7 项含「首页」**：与盘上代码/测试口径一致（§2 的 6 文件夹口径不含 home，属已裁决差异，按代码 7 定义执行）。

本机 Known Folder 重定向实测：Documents → `F:\Documents`、Desktop → `D:\Users\Duanyi\Desktop`、
Pictures → `F:\pic` ⇒ 跟随重定向能力生效。

### 13.6 未做项（不得留空）

1. **任务②问卷仍未答复**（`ask_7a579676f481f483d72c8320`，见 §11.1：上游导航面板吸收策略 + 是否重起接力链）；
   结论未到，未假设任何一方。
2. **任务①遗留 A/B 真机取证未跑**（§11.2；`nohome-verify.ps1` 就绪，含 trap 紧急还原）。
3. **未对外发布**：无 GitHub Release / 站内替换 / tag（须用户批准）。
4. **接力链未重起**：`docs/relay.json` 顶层 `status=done` / `current_stage=9` / `max_stages=9`（本收口轮盘上回读），
   启动器会 exit 3；`ACTIVATION-PROMPT.txt` 三处漂移未修；20 条 relay 脏改动未分类处理。
5. **`release/` 未动**：新产物只在 `target/release`。
6. **45 条既有 Rust dead-code 警告未清**（非本任务范围）。
7. **src 外 21 条脏改动未提交未丢弃**（20 条 relay 遗留 + 本交接件未跟踪）。
8. **主页侧 import 复用未做**（FORK-CONSISTENCY 收敛留后续批次，§3.1 设计约束）。

### 13.7 本轮新工具坑（续 §9，照抄别再踩）

1. **当前模型不支持直接读图**（read PNG 返回 "model does not support images"）⇒ 目验走 mcode-tools：
   先加载 `mcode-tools-master` skill → `upload_temp_url '<png绝对路径>'`（返回的 temp_url 直接可用，CLI 已传字节）
   → `describe_images`（image_info 数组；args 落 JSON 文件后 `--args-file`）。
2. **`eslint-personal.mjs` 自写 `personal-eslint.log`**（writeFileSync）⇒ 复跑时**不可**再加
   cmd `> personal-eslint.log` 重定向，否则 EBUSY（errno -4082）崩溃；直接跑、读 runner 自写的日志。
3. **额度闸门 ack 必须当轮重写**才生效；上一轮写的 ack 不阻止下一轮闸门再触发。
4. **vitest 并发首次动态 import 撞 mock 竞态**拿真实模块（TypeError invoke）⇒ beforeAll 串行预热 + 测试内串行。
5. **bash 硬安全策略**：`Set-Location` + 写目标同命令会被拦（"write/delete targets cannot be verified safely
   after a command working directory change"）⇒ 用 `git -C` + 纯字面量绝对路径，不改 cwd。

### 13.8 下阶段计划（指针）

- 等任务②问卷答复后再定 batch 97 / 接力链重起；在此之前不假设任何一方（§11.1）。
- 任务① A/B 取证可直接跑（§11.2，脚本就绪）。
- 继续任何新批次前：先读 `AGENTS.md` 与本文，遵守 §10 家规；禁读跨项目交接卡。

---

*（本节由 2026-12-01 任务③执行会话追加写盘；门禁数字、字节数、sha、relay 状态均当场从盘上回读，落盘后独立复核。）*

---

## 14. 后续会话补记（2026-12-01 下午）：§13.6 第 2 项已关闭

**任务①遗留的合成 v34 + `startupPage='home'` A/B 真机取证已跑通**，详见
`F:\soft\00selfmade\filemanager\sigma-file-manager\docs\handoff-2026-12-03-nohome-default-navigator.md` §9（自包含）。

关键结果（当场盘上回读）：pwsh 7 跑 `nohome-verify.ps1` EXITCODE=0；
前置 34/home → 迁移后 **35/navigator**；截图 `.superpowers\sdd\nohome-testA.png`（262,654 B）
目验：左导航无主页、高亮导航器、内容区 `sfm://locations`（分区 5/设备 1/网盘 3/远程连接 3/个人文件 7，
顺带复证任务③分区在位）；恢复后真实设置与备份 SHA256 逐字节一致（8,318 B / schema=35 / startup=last / 84 键），进程清零。

运行前处置了一个隐患：旧备份停留在 schema=34，已另存
`.superpowers\sdd\nohome-user-settings.backup.schema34.json` 后用当前真实设置刷新备份，避免恢复时回退用户设置。

**§13.6 其余未做项状态不变**：任务②问卷仍未答复（不假设任何一方）、未对外发布、接力链未重起、
`release/` 未动、Rust 既有警告未清、src 外脏改动不提交不丢弃、主页侧 FORK-CONSISTENCY 收敛留后续批次。
本轮未改产品代码、未提交。
