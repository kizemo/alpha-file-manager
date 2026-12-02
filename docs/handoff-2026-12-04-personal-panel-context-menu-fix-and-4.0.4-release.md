# Handoff — AFM 4.0.4：个人资料悬停面板右键菜单消失修复 + 位置页个人文件夹语义图标与右键自定义 + 双通道发布

- 日期：2026-12-04
- 仓库：`F:\soft\00selfmade\filemanager\sigma-file-manager`（Alpha File Manager，品牌名固定；受保护常量 mDNS 服务名 / legacy 数据目录名 / Tauri `identifier` 未改动）
- 起点 HEAD：`521ed082 docs(handoff): add 4.0.3 updater real-machine re-verification, correct prior root cause`
- 本轮授权（用户原话）：
  - 「左侧栏个人资料按钮，悬停……在鼠标移向『设置指向』时，悬停菜单无法保持，会消失，导致『设置指向』无法点击。请进行修复。修复这个问题后，请升级版本号打包新的安装文件，commit、push，上传到github和aiec，更新readme和升级日志、版本文件等。」
  - 「当前左侧导航栏个人资料右键菜单问题已经解决。补充要求：在导航器的位置页面，底部的 个人资料模块，几个个人资料文件夹，修改对应个人资料的图表和导航部分图标一致（视频、图片等等，设置对应含义图标），添加右键菜单，可以自定义设置个人资料文件夹」
- 本轮产出提交：`b00aa016af33815df0c6c0d6e3c52e67800424ce`（`feat(navigator): semantic icons and customize menu for personal files in locations page`），133 files changed / 9405 insertions / 867 deletions；tag `v4.0.4` → `b00aa016`，已推送 `origin/main` 与 `origin/v4.0.4`。

---

## 1. 本轮做了什么

### 1.1 缺陷一：个人资料悬停面板右键菜单「设置指向」点不到（面板会先消失）

**症状**：左侧栏「个人资料」按钮悬停 → 面板正确弹出 → 右键点击面板内条目 → 弹出右键菜单 → 鼠标移向菜单里的「设置指向」子菜单时，**悬停面板先被卸载**，菜单随之消失，子菜单无法点击。

**根因（已坐实，非推测）**：`TooltipContent` 经 `TooltipPortal` 渲染到 `document.body`，不在触发按钮的 DOM 子树内。reka-ui 的 `TooltipContentHoverable` + `useGraceArea` 在指针离开多边形（polygon）时卸载面板；而面板内的 `ContextMenuContent` 同样 portal 到 `document.body`，**不是 Tooltip 的 DOM 子节点**。于是指针从面板移向「设置指向」（菜单在 body 上、面板在 body 上另一处）时，面板先收到 `pointerleave` 被卸载，菜单随父级一起卸载。

**修法**：沿用仓库 quick-access 已有范式——**右键菜单的开合状态上报外层，外层把它计入受控 `open`**。不改 reka-ui，不把菜单塞回面板 DOM。

| 文件 | 改动 |
|---|---|
| `src/modules/nav-sidebar/components/personal-nav-panel.vue` | 新增 `context-menu-open-change` 事件；维护 `openContextMenuIds: Set`；`<ContextMenu @update:open=...>`；`onBeforeUnmount` 兜底 emit false（避免卸载时状态悬挂） |
| `src/modules/nav-sidebar/nav-sidebar.vue` | 新增 `personalContextMenuOpen` 状态；`personalTooltipOpen = personalPanelOpen \|\| personalKeyboardOpen \|\| personalContextMenuOpen`；`closePersonalPanel()` 一并置 `personalContextMenuOpen = false` |

**刻意不复用** `CONTEXT_MENU_OPEN_COUNT_KEY`——该键是 quick-access 专用，混用会把两套面板的计数搅在一起。

### 1.2 需求二：位置页「个人文件」分区改用语义图标 + 右键菜单自定义

**症状**：导航器「位置」页底部「个人文件」分区里，首页 / 桌面 / 下载 / 文档 / 图片 / 视频 / 音乐 **全是同一个通用文件夹图标**，与侧栏、主页的语义图标（相框、影片、音符…）不一致；且该模块没有右键菜单，无法就地自定义个人资料文件夹。

**根因**：位置页的条目图标是**按路径与扩展名**判出来的，而个人文件夹都是磁盘上的真实目录（`C:\Users\...\Pictures` 等），路径判定天然拿不到语义；侧栏/主页的图标则来自用户配置（`userDirectories`）。

**修法**：把「用户为个人目录指定的图标」沿目录树下传到位置页条目上。

| 文件 | 改动 |
|---|---|
| `src/utils/user-directory-icons.ts`（新建） | 零 pinia 依赖的图标名清单（`userDirectoryIconNames` ~57 项）与 `getUserDirectoryIconComponent` 解析器；未知名回落 `FolderIcon` |
| `src/types/dir-entry.ts` | `DirEntry` 增 `icon_name?: string \| null`、`personal_directory_id?: string \| null` |
| `src/utils/personal-directories.ts` | `createPersonalDirEntry(path, name, { iconName, directoryId })`；`buildPersonalLocationEntries` 的 `pushEntry(path, name, iconName, directoryId)`；内置项 id = 定义名，自定义项 id = `custom:xxx`；新增 `getPersonalDirectoryTitleKey` |
| `src/modules/home/composables/use-user-directories.ts` | 移除本地 lucide 命名空间导入，改为 re-export 图标名单/类型 |
| `src/modules/navigator/components/file-browser/file-browser-entry-icon.vue` | 新增 `semanticIconComponent` computed，`rootComponent` 优先取语义图标 |
| `src/modules/navigator/components/file-browser/composables/use-file-browser-context.ts` | `FileBrowserContext` 增 `openPersonalDirectoryEditor(entry)` |
| `src/modules/navigator/components/file-browser/file-browser-context-menu.vue` | 新增 `personalDirectoryEntry` computed、`handleEditPersonalDirectory()`（**先关菜单再开弹窗**）；菜单顶部加 `personalProfileCustomize` 项 + 分隔线 |
| `src/modules/navigator/components/file-browser/file-browser-personal-directory-editor.vue`（新建） | 常驻挂 `UserDirectoryEditorDialog`；保存/删除走 `updateUserDirectory` / `deleteUserDirectory`；成功后 emit `changed` |
| `src/modules/navigator/components/file-browser/file-browser.vue` | 新增状态、`openPersonalDirectoryEditor()`、`handlePersonalDirectoryChanged()`（`refreshPersonalLocationEntries()` + `fb.refresh()`）、`provideFileBrowserContext`；模板挂编辑器 |

**架构纪律（重要，别回退）**：`src/utils/personal-directories.ts` 被 `virtual-locations.ts` → `use-navigator-item-icon.ts` 广泛引用，**不得 import lucide / pinia**（会引入模块环与体积回退）。因此图标名字面量 `'FolderIcon'` 直接写在该文件里，图标组件解析统一放在 `src/utils/user-directory-icons.ts`。

**弹窗复用**：位置页复用主页/侧栏同一套 `UserDirectoryEditorDialog`（名称 / 指向目录 / 图标 / 删除），改的是全局生效的那一份，侧栏与主页跟着一起变。

**i18n**：17 个语言包各新增 1 个根级键 `personalProfileCustomize`（`ch` = en 语义「自定义个人资料文件夹」）。

### 1.3 单测

`src/utils/__tests__/personal-directories.test.ts` 增 3 例：断言 `icon_name` / `personal_directory_id` 下传；内置项图标与 ID；自定义项图标与 ID。

### 1.4 文档

- `CHANGELOG.md` + `public/changelog/*/changelog.md`（14 个 locale）补 4.0.4 条目。
- `README.md` / `README.zh-CN.md` 同步。
- `_notes-4.0.4.md`（发布说明正文源）。
- `AGENTS.md` 新增 §2.20（悬停面板 portal 与菜单卸载的关系）、§2.21（位置页个人文件夹图标与右键菜单口径）。

---

## 2. 门禁与打包

| 项 | 结果 |
|---|---|
| `npm run check` | **PASS**（vue-tsc / eslint / stylelint 全过；vitest **380 个测试文件 / 4089 个测试全通过**，较上轮 4086 增 3；`verify-changelog` OK（76 条，4.0.4 在首位）；`verify:readme` OK；`verify:sandbox` PASS，2 个扩展入口 0 violations） |
| 打包 | `npm run tauri:build`（走 `.superpowers/sdd/build-fb4.cmd` / `run-build-404.ps1`），`BATCH_EXIT=0` |
| 安装包 | `src-tauri/target/release/bundle/nsis/Alpha File Manager_4.0.4_x64-setup.exe` |
| 大小 | **46,956,665 B** |
| SHA256 | **`7D7A9A34FE62A65A4B754508F36923776318CEEF79367247A41146E282031D38`** |
| 构建时间 | 2026-12-02T23:38:06 |
| 装机验证 | 4.0.3 静默安装 exit 0；4.0.4 静默安装 exit 0；`D:\Program Files\Alpha File Manager\alpha-file-manager.exe` 版本回读 **4.0.4** |

---

## 3. 真机 A/B 验收（好样本 / 坏样本各跑一次，判据有鉴别力）

判据纪律：像素差**单独不足以**判红判绿（旧版同图标因渲染位置抖动可出现 0.064 的假差异）。因此两个需求都以 **UIA 抓 lucide class 键** 为主证据，像素差只作兜底。

### 3.1 悬停面板右键菜单（`reports/acc-1204/`）

- 坏样本 4.0.3 → **FAIL**（面板在指针移向「设置指向」时被卸载，菜单随之消失）。
- 好样本 4.0.4 → **PASS**。
- 决定性截图：`reports/acc-1204/good-after-move-full.png`（指针已移到「设置指向」上，面板与菜单同时在场）。

### 3.2 位置页个人文件夹（`reports/acc-1204-location/`，探针 `.superpowers/sdd/acc-1204-location.ps1`）

判据三要素：`ICON_SEMANTIC`（UIA 抓 lucide svg class 键，image / video / folder）+ `MENU_ITEM_FOUND`（`personalProfileCustomize`）+ `DIALOG_OPEN`（`user-directory-editor-dialog`）。

| 样本 | ICON_KEYS | ICON_DIFF_MEAN | ICON_DIFF_RATIO | MENU_ITEM_FOUND | DIALOG_OPEN | VERDICT |
|---|---|---|---|---|---|---|
| 坏 4.0.3 | `folder` / `folder` | `0` | — | `False` | `False` | **FAIL** |
| 好 4.0.4 | `image` / `video` | `0.176567288985909` | `0.394287109375` | `True` | `True` | **PASS** |

证据文件：`reports/acc-1204-location/bad-report.json`、`good-report.json`、各 PNG 截图、`*-all-nodes.json`。
肉眼复核：`reports/acc-1204-location/good-context-menu.png` 可见菜单顶部「自定义个人资料文件夹」，底部卡片为语义图标（图片 = 相框、文件 = 文稿、下载 = 箭头、音乐 = 音符）。

### 3.3 探针调过的坑（别重犯）

- 网格卡片名带项数（「图片 3项」），需**前缀匹配**；列表视图才是纯名称。
- 网格卡片可能被底部状态栏裁掉，必须**继续滚动到图标完全可见**再右键（`paneBottom = win.Y + win.H - 60`）。
- 纵向过滤线 0.65 会把 43×43 的图标节点整个切掉（已移除该过滤）。
- `[uint32](-120)` 在 PowerShell 7 抛「Value was either too large or too small for a UInt32」；滚轮增量改用 `[uint32]4294967176`。
- 首启未渲染，需重试等就绪。
- `PrintWindow` 不渲染 hover / overlay 层 ⇒ 悬停面板与右键菜单必须走屏幕 DC BitBlt。
- `System.Web` 程序集在 PowerShell 7 不存在，HTML 解码用 `[System.Net.WebUtility]::HtmlDecode`。

---

## 4. 提交与发布

### 4.1 提交边界（重要）

4.0.4 二进制包含**前序会话未提交的源码改动**（sidebar / dashboard / extensions / settings / router / Rust 等），故源码须整体进本次发布提交。**只排除**：`reports/`（大量截图产物）、`docs/relay/**`、`docs/relay.json`、`docs/AGENT-RELAY.md`、`docs/RELAY-ADAPTATION.md`、`docs/RELAY-SOP.md`、`docs/plan-relay.md`（接力链文档，属另一条线）。

- commit：`b00aa016af33815df0c6c0d6e3c52e67800424ce`
- push：`521ed082..b00aa016` → `origin/main` 成功
- tag：`v4.0.4` → `b00aa016`，已推送
- `reports/` 未被 `.gitignore`，须**显式排除在提交外**；`.superpowers/sdd/` 整目录已被 gitignore（内容 `*`），本地工具脚本不入库。

### 4.2 站点（aiec）

站点源目录 `E:\办公文件\L1网站\alpha-file-manager\`；SFTP 通道 `E:\办公文件\L1网站\.venv-sftp\Scripts\python.exe` + `_upload_alpha_files.py`；远端 `/var/www/wordpress/alpha-file-manager`；站点 URL `https://www.aiec.fun/alpha-file-manager`。

- `release-publish.mjs prepare --bump none --skip-build --notes-file _notes-4.0.4.md` → 站点 `version.json` 已更新（4.0.3 归档进 `history`），安装包已复制到站点目录（sha256 与本地包一致）。
- `release-publish.mjs prepare --write-notes _notes-4.0.4.md` → 生成 `E:\办公文件\L1网站\alpha-file-manager\_release-notes-v4.0.4.md`。

### 4.3 站点上传与公网回读

`release-publish.mjs upload`：SFTP 通道 `47.120.26.175:22`，user `kizemo`，远端 `/var/www/wordpress/alpha-file-manager`；本地上传白名单 **54 个文件 / 1537.60 MB**，**54/54 全部 `OK`**，随后进入 `[4/4] 服务器端校验 (md5 + size)`。

`release-publish.mjs verify`（带 cache-busting 绕过 Cloudflare）回读结果：

| 项 | 值 |
|---|---|
| 线上版本 | **4.0.4** |
| 发布日期 | `2026-12-02T15:47:02Z` |
| 清单 sha256 | `7d7a9a34fe62a65a4b754508f36923776318ceef79367247a41146e282031d38` |
| 本地包 | `Alpha File Manager_4.0.4_x64-setup.exe`，46,956,665 字节 |
| 本地 sha256 | `7d7a9a34fe62a65a4b754508f36923776318ceef79367247a41146e282031d38` |
| 源站包大小 | 46,956,665 B（绕过缓存，用户看不到这个） |
| 边缘包大小 | 46,956,665 B（`CF-Cache-Status=MISS` → 复跑时为 `HIT`） |
| 结论 | **版本号 / 大小 / sha256 三项均一致，源站与边缘都已生效** |

### 4.4 GitHub Release

| 项 | 值 |
|---|---|
| 链接 | https://github.com/kizemo/alpha-file-manager/releases/tag/v4.0.4 |
| 标题 | `Alpha File Manager v4.0.4`（列表中标记 `Latest`） |
| 状态 | `isDraft: false`、`isPrerelease: false`、`publishedAt: 2026-12-02T16:02:13Z` |
| 资产 | `Alpha_File_Manager_4.0.4_x64-setup.exe`，46,956,665 B，`digest: sha256:7d7a9a34…D38`（与本地包一致） |
| 正文 | 站点目录 `_release-notes-v4.0.4.md`（中英双语 + 构建信息，含版本号 / 安装包名 / 字节数 / SHA-256） |

> **发布时踩到的坑（重要，下一阶段要修脚本）**
> `v4.0.4` 的 GitHub release 此前是**草稿**（`isDraft: true`、`publishedAt: null`），标题还错写成旧品牌名 `Sigma File Manager v4.0.4`。
> 根因：`release-publish.mjs` 的 `github` 子命令在「release 已存在」时只做「资产替换 + `gh release edit --notes-file`」，**既不带 `--draft=false`，也不规范标题**；草稿已存在 ⇒ 它走替换分支而非新建分支 ⇒ 草稿状态与旧标题都原样留下，而脚本自报「已处理」并返回 0。
> 处置：本轮手工执行 `gh release edit v4.0.4 --repo kizemo/alpha-file-manager --title 'Alpha File Manager v4.0.4' --draft=false`，回读确认 `isDraft: false`、标题正确、标记 Latest。
> 待办：`github` 分支补 `--draft=false` 与标题规范化（标题必须等于 `Alpha File Manager <tag>`），并在结束时回读 `isDraft/publishedAt` 断言发布成功。

---

## 5. 已验证 / 推断 / 未验证

### 5.1 已验证（有实测证据）

- 悬停面板缺陷：4.0.3 复现失败 → 4.0.4 通过（`reports/acc-1204/`）。
- 位置页语义图标 + 右键菜单 + 编辑弹窗：4.0.3 三要素全缺 → 4.0.4 三要素全中（`reports/acc-1204-location/`）。
- 门禁一条命令 `npm run check` 全绿，4089 个前端测试通过。
- 4.0.4 安装包真实安装到 `D:\Program Files\Alpha File Manager\`，版本回读 4.0.4。
- GitHub `origin/main` 已含 `b00aa016`；`v4.0.4` tag 已推远端。
- 站点 `version.json` 顶层已含 4.0.4 条目、4.0.3 已进 `history`。
- **站点已上传并公网生效**：54/54 文件上传 OK，`release-publish.mjs verify` 回读线上版本 4.0.4，源站与边缘包大小均 46,956,665 B、sha256 与本地清单一致（§4.3）。
- **GitHub Release 已正式发布**：`isDraft: false`、`publishedAt: 2026-12-02T16:02:13Z`、标题 `Alpha File Manager v4.0.4`、资产 46,956,665 B 且 sha256 与本地包一致（§4.4）。

### 5.2 推断（未直接实测，但有强支撑）

- 站点 `version.json` 变更对**已安装客户端**的生效时机：客户端走在线更新检查读站点 `version.json`，故上传后新版本才对外可见——推断依据是 4.0.3 的同类链路实测（200 + sha256 一致）。
- 未安装 4.0.4 的旧客户端会自动弹更新提示：推断依据同 5.2 首条 + 站点计数端点在 4.0.3 已上线并实测。

### 5.3 未验证（诚实边界）

- **未做「跨版本升级」真机链路复验**（3.23.0 → 4.0.4 走站点更新的整条装包过程）。4.0.3 那轮做过同类复验（`docs/handoff-2026-12-03-updater-fix-and-4.0.3-release.md`），本轮**未重跑**。
- 未在 macOS / Linux 上验证位置页新入口（仅 Windows 真机）。
- `reports/acc-1204-location/` 的判据基于 UIA 的 lucide class 键；若将来 lucide 换图标库实现，判据需同步改。

---

## 6. 本轮踩过的坑（勿重试）

1. `cd <目录>; <写操作>` 会被本地安全策略拦截（"write/delete targets cannot be verified safely after a command working directory change"）→ 用 `git -C <绝对路径>`、绝对路径调用脚本；`scripts/release-publish.mjs` 用 `import.meta.url` 推导 `repoRoot`，**不依赖 cwd**，可直接 `node "<绝对路径>\scripts\release-publish.mjs" <cmd>`。
2. `Push-Location` 同样触发该拦截。
3. 后台构建不可挂 stdout 管道（会 "Command aborted"），必须文件重定向；看 `BATCH_EXIT=`。
4. `reports/` 下 `*.test.ts` 会被全量单测与 eslint 扫到，诊断 probe 用完必须删。
5. PowerShell `Get-Content -Raw` / `Set-Content` 会读坏无 BOM 的 UTF-8 中文源文件；批量改 JSON / markdown 用 node 脚本按行插入。
6. eslint 规则 `@stylistic/object-curly-newline` / `@stylistic/object-property-newline`：新写的对象字面量属性必须逐行。
7. 调试抓屏前确认在 **Default 桌面**（影刀虚拟桌面上的抓屏结果失真）；脚本会打印 `DESKTOP=`。
8. 可恢复删除只有一条路：`rm -- "<绝对路径>"`。
9. 不读跨项目交接卡 `E:\Users\Duanyi\.minimax\.minimax\maintenance\task-state\LATEST.md`（属 PractiLog，与本项目无关）；结论一律写进本仓库 `docs/`。

---

## 7. 下阶段计划（建议）

1. **补做一次跨版本升级真机复验**：3.23.0（或 4.0.3）→ 4.0.4 全链路（站点 `version.json` → 下载 → sha256 → 安装 → 版本回读），把结论回填 §5.3。
2. **新需求的跨平台验证**：Linux/macOS 上位置页个人文件夹图标与右键菜单（尤其 `FileBrowserContextMenu` 在非 Windows 下的挂载）。
3. **判据加固**：给 `acc-1204-location.ps1` 增加「第 N 个卡片是自定义目录（`custom:` 前缀）」的用例，覆盖自定义目录的图标与编辑弹窗。
4. **交互细节**：位置页右键菜单项文案在窄宽度 / 长本地化文案下的截断表现（17 个语言包已入 `personalProfileCustomize`，但未逐语言目测）。
5. 观察站点下载计数端点 `download-count.php` 在 4.0.4 上线后的数值变化，异常时查 `download-count.json`。
