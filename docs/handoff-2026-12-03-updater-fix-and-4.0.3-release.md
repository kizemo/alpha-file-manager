# Handoff — AFM 4.0.3：在线升级「点击无反应」修复 + README 规整 + 站点下载计数

- 日期：2026-12-03
- 仓库：`F:\soft\00selfmade\filemanager\sigma-file-manager`（Alpha File Manager，品牌名固定）
- 起点 HEAD：`bbfb53d6 feat(navigator): add personal files section to locations page`
- 本轮授权（用户原话）：「然后commit，提交到github 和 aiec」「修改完善readme文档……完善升级文件和aiec的版本文件」「在 https://www.aiec.fun/alpha-file-manager/ 页面，下载按钮后，添加 已下载 * 次」——commit / push / tag / 发布分发 / 升级包安装到本机以外的一切对外动作，本轮均获明确授权。

---

## 1. 本轮做了什么

### 1.1 在线升级「检测到新版但点击升级没反应」的根因（三处缺陷叠加）

| # | 缺陷 | 位置 | 症状 | 修法 |
|---|---|---|---|---|
| 1 | **Tauri 权限白名单漏掉更新站点** | `src-tauri/capabilities/default.json` 的 `opener:allow-open-url` 只放行 `https://github.com/**` 与 `ms-settings:*`，而更新通道 `release_url` = `https://www.aiec.fun/alpha-file-manager/` | 所有指向站点的 `openUrl()` 被权限层 reject，**调用点没有 catch** ⇒ 静默失败 = 「点了没反应」 | allow 数组新增 `{"url": "https://www.aiec.fun/**"}` |
| 2 | **异常被吞** | `src/modules/app-updater/composables/use-app-updater.ts`：`await listen('binary-download-progress')` 写在 `try` 之外；Toast 动作 `void runInstallerDownload(...)`；`src/modules/settings/ui/categories/general/app-updates.vue` 的 `@click` 无 catch | 任一环节失败 ⇒ 用户零反馈 | 新增模块级 `safeOpenUrl(url)`（try/catch + `toast.error` 原始错误信息）；`runInstallerDownload` 把 listen / 占位进度条 / invoke 全部收进 `try`，清理移入 `finally`；Toast 动作改 `void runInstallerDownload(...).catch(...)`；`app-updates.vue` 的两个处理器全部包 try/catch |
| 3 | **Rust 侧零日志** | `src-tauri/src/app_updater.rs` 的 `download_release_installer` **一条日志都不打** | 失败时日志里什么都没有，这正是「查不到原因」的原因 | 内部实现改名 `download_release_installer_inner`，新增 `#[tauri::command] pub async fn download_release_installer(...)` 外壳：成功 `log::info!`、失败 `log::error!` |

**修的是「让失败可见」，不是改下载通道**：站点清单、下载直链、sha256、重定向策略本轮实测全部正常，不动。

**已排除的假设**（都有实测证据，不是推测）：
- 站点 version.json 不可达 → 4.0.2 可达（实测 200）。
- 站点 exe 下载失败 / sha256 不符 → 实测 200、`BYTES=46978466`、`SHA256=2361beb6…7bfd7`，与线上 version.json 顶层 sha256 一致。
- `validate_download_url` 白名单缺陷 → `is_allowed_download_host` 已放行 `aiec.fun` / `www.aiec.fun` / `*.github.com` / `*.githubusercontent.com`。
- serde 字段名不匹配 → `UpdateCheckResult`、`BinaryDownloadProgress` 均带 `#[serde(rename_all = "camelCase")]`。
- Rust 命令未注册 / 事件监听权限缺失 → 命令已注册；`core:event:default` 已含 allow-listen。
- 3.23.0→HEAD 的升级代码实质变更 → 131 行 diff 全是 `toast-static.vue` 的 `paths` 展示。

**SSRF 安全网未动**：`validate_download_url` 对 localhost / metadata / 私网 IP 的拒绝全部保留。

### 1.2 README 规整（中英两份）

- **英文版 `README.md` 的文件列表严禁出现中文** —— 唯一例外是顶部语言切换条里的「中文」二字（那是语言名，不是文件名）。清掉了正文里的中文示例（原 L198 的 `` `使用心得+关键词` `` → `` `notes+keyword` ``）。
- **机器校验**：新增 `scripts/verify-readme-language.mjs`（`npm run verify:readme`），扫描 `README.md`，语言切换条以外出现 CJK 即退出码 1。**已并入 `npm run check`**。
- **章节顺序**：「⚖️ Alpha File Manager vs Sigma File Manager vs Windows Explorer」对比章节从「版本升级说明」之后前移到它之前。落点取在 `## 📸 Screenshots`（中文 `## 📸 界面`）之前 —— 这样既满足「排在版本升级说明之前」，又保持 `### What changed in x.y.z` 仍归属于 Screenshots 章节，标题层级不乱。中英两份一起改。

### 1.3 项目文档（AGENTS.md 是唯一权威入口，新约定一律追加进此文件）

在 `### 0.3 验证装置地图` 之前新增 `#### 文档` 小节，三条：
1. 英文版 README 文件列表禁中文 + 机器校验闸门（`npm run verify:readme`，已并入 `npm run check`）。
2. 改 README 章节顺序时中英文两份要一起改；对比章节必须排在版本升级说明之前。
3. 在线升级的失败必须让用户看见：禁止用 `void`、不 await、不 catch 这三种写法吞异常。

同时补记了本轮验证过的工具事实：§2.17（必须用 1.90 工具链、stable 的标准库是残缺桩）、`build-fb4.cmd` 的 preflight 语义、门禁要跑成一条命令、等长任务只查同一个 task_id、收工前不许有未终态后台任务。

### 1.4 站点：下载按钮后加「已下载 N 次」

站点源目录：`E:\办公文件\L1网站\alpha-file-manager\`（非 git 仓库，走既有 SFTP 通道，不新建站点 git 仓库）。

| 文件 | 改动 |
|---|---|
| `count-lib.php`（新增） | 计数读写库。起始值 `AFM_DOWNLOAD_BASELINE = 9`（= GitHub Release 累计下载次数，2026-12-03 回读）。计数落在同目录 `download-count.json`，`fopen('c+')` + `flock` 原子自增；**写不进去不影响下载**（服务器未必允许 PHP 写文件） |
| `download-count.php`（新增） | 返回 `{"count":N,"baseline":9,"updated_at":"…"}`，`Cache-Control: no-store` |
| `download.php` | ① 支持 `?file=<安装包名>`：必须符合命名正则且 `realpath` 确认在 `__DIR__` 下，否则 400/404；② 无参时行为不变（扫目录取版本号最高者，`version_compare` 比较）；③ 只在真正的 GET 时自增计数（HEAD 等探活请求不计），响应头加 `X-Download-Count` |
| `index.html` | 下载按钮后加 `<span class="dlcount" id="dlcount">已下载 … 次</span>`；主下载按钮与历史版本链接都改走 `download.php?file=…`（经 `afm_download_link()` 从 version.json 的 url 反推文件名）；新增 fetch `download-count.php` 填充数字，读不到时显示「已下载次数暂不可用」 |
| `_upload_alpha_files.py` | 上传白名单加 `download-count.php`、`count-lib.php`；**故意不加 `download-count.json`**（服务端状态，每次上传覆盖会打回初始值） |

`version.json` 的对外契约不变（`version` / `notes` / `pub_date` / `sha256` / `release_url` / `platforms` / `history`）—— 新增的计数走独立端点。

### 1.5 版本文件

- 仓库：`package.json` 4.0.2 → **4.0.3**；`src-tauri/Cargo.toml` 随 `npm run sync-version` 同步；`tauri.conf.json` 的 `"version"` 是字符串 `"../package.json"`（路径，非字面版本），不动。
- `CHANGELOG.md` 顶部插入 `## [4.0.3] - December 2026`（Summary + 3 条 What changed）。
- `public/changelog/<locale>/changelog.md` 逐个插入 4.0.3 条目（`ch` 用中文版，其余 16 个 locale 用英文原文，与 3.24.1 既有做法一致）。
- 站点 `version.json`：由 `scripts/release-publish.mjs prepare` 统一写（version / sha256 / pub_date / notes / platforms / history），**sha256 与安装包成对更新**（应用下载后本地比 sha256，不匹配就删文件，只换包不同步清单会反过来挡住正常用户）。
- 发版说明源文件：`_notes-4.0.3.md`（中英双语，中文在前、`---` 分隔、英文在后）。

---

## 2. 验证与证据

### 2.1 已验证

| 判据 | 结果 | 证据 |
|---|---|---|
| 仓库补丁全部落盘 | 通过 | `node %TEMP%\afm-patch-repo.cjs` → `NODE_EXIT=0`，写 9 个仓库文件 + 16 个 locale changelog |
| 站点补丁全部落盘 | 通过 | `node %TEMP%\afm-patch-site.cjs` → 写 `count-lib.php`、`download-count.php`、`download.php`(4562 B)、`index.html`(6848 B)、`_upload_alpha_files.py`(7848 B) |
| CHANGELOG 校验 | 通过 | `npm run verify-changelog` → exit 0，`[4.0.3] - December 2026` 顺序正确 |
| README 语言校验（好样本） | 通过 | `npm run verify:readme` → exit 0，`OK README.md 的语言切换条之外没有中文` |
| README 章节顺序 | 通过 | 英文：对比章节 L168 → `## 📸 Screenshots` L224 → `### What changed in 3.24.1` L231；中文：对比章节 L158 → `## 📸 界面` L204 → `### 3.24.1 改了什么` L211。对比章节确在版本升级说明之前 |
| 打包工具链 | 通过 | `build-fb4.cmd` → `cargo 1.90.0` / `rustc 1.90.0` / `preflight ok` |
| 站点下载通道 | 通过 | 探针实测 `FINAL_STATUS=200`、`BYTES=46978466`、`SHA256=2361beb659c1334a59108b6ffa1c5dec26333b4ceaaa8166b60d32ccb6c7bfd7`，与线上 version.json 一致 |
| GitHub 兜底源可用 | 通过 | `api.github.com/.../releases?per_page=5` → v4.0.2 / v4.0.1 / v3.24.3 / v3.24.2 / v3.24.1 均有资产；累计下载 9 次（= 计数起始值） |

### 2.2 本轮不成立 / 未验证（诚实边界）

- **升级 bug 未经真机复现**：本机装的是 AFM 3.23.0（`D:\Program Files\Alpha File Manager`），HEAD 已是 4.0.2，检查结果 `update_available=false`，走不通「旧版本检测到新版」路径；本机 3.23.0 的历史日志已被 4.0.2 开发版运行覆盖（现存日志仅 2026-12-02 的 4.0.2 记录）。修复依据是**代码级根因**（权限白名单 + 异常吞掉 + 零日志，三处均有源码证据），需靠新包装机验收或用户侧复验确认。
- **站点 PHP 写权限已验证可写**（§6.3 有回读证据）：实测 GET 下载链接后 `download-count.php` 返回的 count 由 9 变 10，`download-count.json` 在服务器落盘成功。best-effort 语义仍保留（计数写入失败不影响 302 下载），失败时页面显示基线 9。
- **计数初始值 9 的口径**：`X-Download-Count` 起点取 GitHub Release 累计下载次数，不含站点历史直链下载（站点无计数能力），故显示值是「GitHub 累计 + 站点上线后计数」。

---

## 3. 流水线（一条命令的看护脚本）

`.superpowers/sdd/watch-403.ps1`（纯 ASCII）按序执行：
1. 等 `release/` 出现 `*4.0.3*setup.exe`（或检测到构建失败）；
2. `npm run check`（**唯一门禁命令**，含 `verify:readme`）；退出码非 0 则**停在发布之前**；
3. `node scripts/release-publish.mjs prepare --bump none --skip-build --notes-file _notes-4.0.3.md`（写站点 version.json + 复制安装包到站点源目录）；
4. `prepare --write-notes _notes-4.0.3.md`（生成 GitHub release 正文）；
5. SFTP 上传（`--only` 白名单：index.html / .htaccess / version.json / download.php / download-count.php / count-lib.php / Alpha_File_Manager_4.0.3_x64-setup.exe）；
6. `node scripts/release-publish.mjs verify`（公网回读：清单 sha256 与本地包比对、源站/边缘大小分别读）；
7. 公网探针：`download-count.php` 取数、`download.php?file=…` 取 HEAD 头（`X-Latest-Version` / `X-Download-Count`）。

日志：`%TEMP%\afm-pipeline.log`；终态标记：`%TEMP%\afm-pipeline-exit.txt`。

---

## 4. 提交范围（工作区接手时就是脏的，必须界定）

接手时工作区已有前序会话（接力链 batch 93-97、侧栏/扩展/网络驱动器等）的大量未提交改动。本轮**只提交本轮相关文件**，不把 `docs/relay/**` 等无关脏改动混进来，也不擅自丢弃它们：

- **本轮提交**：`src-tauri/capabilities/default.json`、`src-tauri/src/app_updater.rs`、`src/modules/app-updater/composables/use-app-updater.ts`、`src/modules/settings/ui/categories/general/app-updates.vue`、`scripts/verify-readme-language.mjs`、`README.md`、`README.zh-CN.md`、`AGENTS.md`、`CHANGELOG.md`、`package.json`、`public/changelog/*/changelog.md`（16 个 locale）、`_notes-4.0.3.md`。
- **不进本次提交**：`docs/relay/**`、`docs/relay.json`、`docs/AGENT-RELAY.md` 等前序会话的台账改动、`reports/` 下的临时截图、`_notes-4.0.1.md` / `_releases-4.0.1.json` 等历史临时文件。它们保持在工作区原样，等它们自己的会话收口。

---

## 5. 遗留与下一步

1. **装机验收**：4.0.3 装好后需在旧版本（3.23.0 / 3.24.x）上走一次「检测到新版 → 点击升级」，确认不再静默失败、且失败时能看到原因（这轮没有真机复现，诚实边界见 §2.2）。
2. ~~**站点计数写入权限**~~ → **已完成（§6.3）**：服务器允许 PHP 写 `download-count.json`，实测计数可自增，无需另找落点。
3. ~~**tag**~~ → **已完成（§6.4）**：`v4.0.3` 已打在发版提交 `4c4b864d` 上并推送，AGENTS.md §2.7 三条核对全部通过。
4. **未提交的前序成果**：`docs/relay/**` 台账与 relay 链状态仍待前序会话收口，本轮没有代它做决定。

---

## 6. 发布结果回填（2026-12-03 · 全部完成）

> 本节是本轮发布的**权威收口记录**；§2 的表格是发布**前**状态，与本节冲突时以本节为准。

### 6.1 提交与推送

| 项 | 值 |
| --- | --- |
| 提交 | `4c4b864d6e03e26a5edc3847fa983955ffdb1965` — `fix(updater): surface online update failures instead of failing silently`（26 files changed, 727 insertions(+), 150 deletions(-)） |
| 分支 | `main` → `origin`（`https://github.com/kizemo/alpha-file-manager.git`） |
| 推送回读 | `8d2a9846..4c4b864d  main -> main`；`git ls-remote origin refs/heads/main` = `4c4b864d6e03e26a5edc3847fa983955ffdb1965` |
| 提交范围 | 与 §4 一致，26 个路径。注意 `public/changelog/*/changelog.md` 实为 **14** 个 locale（`ch` 中文版 + 13 个英文版），`assets` 目录本身没有 changelog.md |

### 6.2 tag 与 GitHub Release

- tag `v4.0.3` 已打在发版提交 `4c4b864d` 上并推送成功。
- GitHub Release：<https://github.com/kizemo/alpha-file-manager/releases/tag/v4.0.3>
- 资产：`Alpha_File_Manager_4.0.3_x64-setup.exe`，46,950,183 字节，sha256 `6fac8a01a68a5c04a4b6c7a6ec3ceaa7b1db2f33812d35dd8140cc7da99b7dfc`（与 `release/` 本地包一致）。
- 正文来源：`E:\办公文件\L1网站\alpha-file-manager\_release-notes-v4.0.3.md`（中英双语）。

### 6.3 站点（aiec.fun）

- **上传通道**：由 node 直拉 `E:\办公文件\L1网站\.venv-sftp\Scripts\python.exe` 跑 `_upload_alpha_files.py`，7 个文件全部上传成功，**服务端 md5 + size 双向校验一致**。
- **公网回读**（`node scripts/release-publish.mjs verify`，exit 0）：线上版本 `4.0.3`；清单 sha256 与本地包一致；源站与边缘包大小均为 46,950,183 字节；`CF-Cache-Status=MISS`。
- **下载链路**：`GET /alpha-file-manager/download.php` → `302`，响应头 `X-Latest-Version: 4.0.3`、`X-Download-Count: <n>`、`Location: ./Alpha_File_Manager_4.0.3_x64-setup.exe`。
- **计数端点**：`GET /alpha-file-manager/download-count.php` → `{"count":<n>,"baseline":9,"updated_at":"…"}`。
- **服务器可写 `download-count.json`（已坐实）**：两次 GET 后 count 由 9 → 10 → 11，文件在服务器落盘。当前线上计数 11 = 基线 9 + 2 次验收探针 GET（探针对服务端与真实下载无法区分，故如实计入，不做人工复位）。
- **下载页「已下载 N 次」已上线**：`index.html` 中 `<span class="dlcount" id="dlcount">`，由 `fetch('download-count.php?_=' + Date.now(), {cache:'no-store'})` 回填，取数失败时显示「已下载次数暂不可用」。
- **发布后补传的加固**：`download.php` 现在会剥掉文件参数后面误接的缓存击穿串（`?file=X?_=123` → 取 `X`）；此前这种拼法会 400。`index.html` 自己生成的链接本就不带缓存参数，此改动为防御性。
- **上传白名单刻意不含 `download-count.json`**：它是服务端状态，例行上传不能把线上计数打回初值；也因此无法通过上传通道做人工复位（实测被脚本按设计拒绝）。

### 6.4 AGENTS.md §2.7 三条核对

| # | 判据 | 结果 |
| --- | --- | --- |
| ① | tag 上 `package.json` 版本 == 4.0.3 | ✅ `"version": "4.0.3"` |
| ② | tag 包含本轮修复提交 | ✅ `git merge-base --is-ancestor 4c4b864d v4.0.3` 退出码 0 |
| ③ | tag 内修复文件可 grep 到新增标识符 | ✅ `safeOpenUrl`、`download_release_installer_inner` 均命中 |

### 6.5 本轮踩到的工具坑（留给下一棒）

1. **后台任务里不能 `stdio: 'inherit'` 跑 Python**：后台 bash 任务的管道另一端已关闭，Python 启动时设置控制台标题失败，进程以 `0xC0000142` 退出，上传**根本没执行**；看护脚本用 `& $py` 调用时因 `&` 失败不置 `$LASTEXITCODE`，还把 `upload-exit 0` 记成成功。修法：由 node 直拉 python，`stdio` 指向真实文件（`%TEMP%\afm-upload.log`），不走 cmd.exe 也不经 PowerShell 5.1 重解析。
2. **PowerShell 5.1 读 UTF-8 无 BOM 的 `.ps1`** 会把脚本里的中文路径解成乱码（`E:\办公文件\...` → `E:\鍔炲叕鏂囦欢\...`）。脚本文件内的中文路径一律改用环境变量或由 node 传参。
3. **`git push` 本轮只有 `http.version=HTTP/1.1` 这一条路通**：`schannel`（默认）报 `failed to receive handshake`，`http.sslBackend=openssl` 报 `unexpected eof while reading`。用 `git -c http.version=HTTP/1.1 push …`，**不要改用户全局 git config**。
4. **含中文的源文件/JSON 只能用 node 改**：`Get-Content -Raw` / `Set-Content` 会读坏无 BOM UTF-8 中文文件。

### 6.6 仍未闭环（诚实边界，不随发布消解）

- **升级 bug 未真机复现**：本机装的是 3.23.0，走不通「旧版本检测到新版」路径。修复依据是代码级根因（§1.1 三处均有源码证据），需装上 4.0.3 后在旧版本上走一次「检测到新版 → 点击升级」，或由用户侧复验。
- **`docs/relay/**` 等前序会话的未提交改动**仍原样留在工作区，本轮未代其做决定，也未丢弃。
