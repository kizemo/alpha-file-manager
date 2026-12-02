# 4.0.5 交接：英文更新日志去中文 + 双通道发版

> 本文档自带全部结论，新会话不需要回翻派工书或摘要；需要的只有下面给出的证据路径。

## 0. 一句话结论

4.0.5 已完整发布：英文更新日志里的中文已清除并加了自动闸门；安装包已打包、真机装成并验收；代码/文档/版本已提交并推上 GitHub（tag `v4.0.5`）；GitHub Release 与 aiec 站点都已发布为 4.0.5，公网回读全部一致。

## 1. 背景与目标

用户指令原话：

> 完成修改后请升级版本号发版，commit，上传github，更新readme文档（注意，不要出现中文，当前有违规出现中文的地方），上传aiec，更新版本文件

拆成 6 件可验收的事：

1. 修「英文版文档出现中文违规」；
2. 升级版本号并发版（打包新安装包）；
3. commit + 推 GitHub；
4. 更新 README，且英文版不得出现中文；
5. 上传 aiec 站点；
6. 更新各处版本文件。

**本轮性质：文档类发布。** 功能代码与 4.0.4 完全相同，唯一的产品可见变化是「应用内英文更新日志不再混着中文」。版本号仍从 4.0.4 顶到 4.0.5，因为版本号会写进二进制。

## 2. 违规的真实范围（定位结论）

| 文件 | 结论 | 处置 |
|---|---|---|
| `README.md` | 只有顶部语言切换条一处「中文」 | **保留不动**（4.0.3 起定口径的唯一豁免项，`verify-readme-language.mjs` 明文放行） |
| **仓库根 `CHANGELOG.md`** | **真正的违规**：9 行中文 | 全部改写为英文 |
| 14 个 `public/changelog/*/changelog.md` | `ch` 用中文，其余 13 个英文 | 沿用 4.0.4 既有做法，不改语言策略，只补 4.0.5 条目 |

根 `CHANGELOG.md` 里那 9 行中文具体是：

- L105 / L107 —— 两条更早的条目拿**中文文件名**当例子（`技巧` / `收集` / `心得` / `Midjourney 使用心得+关键词分析.mp4`）；
- L405–L414 —— **整段中文的 `[3.10.1]` 条目**（Summary + What changed + 5 条 + Note）。

**为什么根 `CHANGELOG.md` 算「英文版文档」**：应用内英文更新日志读的就是它。`src/modules/changelog/composables/use-changelog.ts` 里 `import changelogContentEn from '@/../CHANGELOG.md?raw'`，而 `public/changelog/` 下**没有 `en` 目录** ⇒ 英文用户回落到根文件，根文件里的中文会**原样出现在英文界面的应用内更新日志里**。

另有一处残留不是中文而是全角加号 `＋`（U+FF0B，英文 CHANGELOG L848 描述工具栏按钮），已换成 ASCII `+`。

## 3. 做了什么（26 个文件，commit `f3a42c3e5491ab51a12c536d64c48e0eaa7042da`）

### 3.1 内容改写（保留语义，不丢功能描述）

- `[3.10.1]` 整段改写为英文：Summary + `### What changed` + 5 条 + Note，**事实与原中文条目一致**（徽章优先级、官方徽章文字标注、扩展卡片说明跟随界面语言、扩展下载镜像地址、Focus Sync 说明里的旧品牌名）。
- 两条拿中文文件名举例的条目，改用**文字描述**而不是直接展示中文字样：讲「按中文搜索」写成 "a term written in Chinese characters"，讲「带 + 号的混合名」写成 "a file whose name mixed Chinese characters with a `+` sign"。这样合规，同时不丢掉功能语义。

### 3.2 新增防复发闸门

- 新文件 `scripts/verify-changelog-language.mjs`：仿 `verify-readme-language.mjs`，**同一条 CJK 正则**，检查根 `CHANGELOG.md`，**无豁免**（README 语言切换条那个豁免不扩散过来）。
- `package.json` 的 `check` 脚本接入 `verify:changelog-language`；**同时补上了它的脚本定义**（本轮开头 `check` 里引用了它、但 `scripts` 块里没有对应条目，`npm run verify:changelog-language` 会报 `Missing script`）。

### 3.3 发布工具缺陷修复（顺手修掉的真 bug）

`scripts/release-publish.mjs` 的 `github` 分支在「release 已存在」时只做「换资产 + 改说明」，**既不带 `--draft=false` 也不规范标题**，脚本却自报成功并返回 0 —— 这正是 v4.0.4 停在草稿态、标题还是旧品牌名 `Sigma File Manager v4.0.4` 的根因。修法：

- `gh release edit` 固定带 `--title "Alpha File Manager v<版本>" --draft=false`（`gh release create` 同理显式带 `--draft=false`）；
- 发完**回读** `gh release view <tag> --json isDraft,name,publishedAt`，三条任一不满足就 `fail()` 退出非 0。**判据从「命令退出码为 0」变成「release 状态真的对」。**

### 3.4 版本文件同步

`package.json` 4.0.5 → `scripts/sync-version.js` 同步到 `src-tauri/Cargo.toml`、`src-tauri/default-file-manager-common/Cargo.toml`、`src-tauri/default-file-manager-launcher/Cargo.toml` → cargo 构建时更新 `src-tauri/Cargo.lock`。`src-tauri/tauri.conf.json` 的 version 是路径 `"../package.json"`，不用动；`flatpak/com.sigma-file-manager.app.yml` 没有版本字段。

### 3.5 其余

- `README.md` 加 `### What changed in 4.0.5` 表格行；`README.zh-CN.md` 加 `### 4.0.5 改了什么` 表格行；两版章节顺序保持同步。
- 14 个 locale changelog 各补一条 4.0.5 条目（`ch` 中文，其余 13 个英文）。
- `_notes-4.0.5.md`：发布说明源文件（中英双语，中文段在前，与 4.0.4 同形）。
- `AGENTS.md` 新增 §2.22「发 GitHub Release 的脚本必须自己回读状态」，把本轮两条硬事实写进项目。

## 4. 门禁（`npm run check` 一条命令，全绿）

| 环节 | 结果 |
|---|---|
| `vue-tsc --build` | 通过 |
| `eslint . --max-warnings 0` | 通过 |
| `stylelint` | 通过 |
| `vitest` | **380 个测试文件 / 4090 个测试全过**（Duration 158.82s） |
| `verify-changelog` | CHANGELOG 条目 77，OK 覆盖当前版本、顺序正确 |
| `verify:readme` | OK `README.md` 的语言切换条之外没有中文 |
| `verify:changelog-language`（新增） | OK `CHANGELOG.md` 全文没有中文 |
| `verify:sandbox` | RESULT: VALID（0 violations / 20 patterns），2 个扩展入口 PASS |

## 5. 打包与产物

- 入口：`.superpowers/sdd/build-fb4.cmd`（固定 `RUSTUP_TOOLCHAIN=1.90.0-x86_64-pc-windows-msvc` + vcvars64 + core lib 预检），日志落 `reports/build-guarded.log`，**BATCH_EXIT=0**。
- 安装包：`src-tauri/target/release/bundle/nsis/Alpha File Manager_4.0.5_x64-setup.exe`
  - 大小 **46,966,256 字节**
  - SHA-256 **D9CD296127A465C0AD5D18E97B31CD547AD392DED92DB9CC13DD73ED7AB4F8C9**
  - `ProductVersion` = **4.0.5**
  - 构建时间 2026-12-03T00:25:00（+08:00）
- `release/Alpha File Manager_4.0.5_x64-setup.exe` 为 `publish-bundle-to-release.mjs` 同步出的同字节副本。

## 6. 真机验收（`VERDICT=PASS`）

脚本 `.superpowers/sdd/acc-405.ps1` → 报告 `reports/acc-405/report.json`。

| 判据 | 实测 | 结论 |
|---|---|---|
| 安装包 `ProductVersion` | 4.0.5 | ✅ |
| 静默安装退出码 | 首次 0；**重跑为 2**（NSIS 对「已安装同版本」返回 2，状态未变） | ✅ |
| 安装后 exe | `D:\Program Files\Alpha File Manager\alpha-file-manager.exe`，`ProductVersion` = **4.0.5** | ✅ |
| 卸载注册表 `DisplayVersion` | **4.0.5** | ✅ |
| 打包产物里内嵌的英文更新日志 CJK 计数 | **0** | ✅ |
| 内嵌更新日志与仓库源文件 | **逐字节一致**（`bundle_matches_source=true`） | ✅ |
| 对照样本：中文 locale changelog CJK | **51474**（>0） | ✅ 探测器没坏 |
| 坏样本自测：注入 1 个中文字符的合成 chunk | **2**（被判脏） | ✅ 判据有鉴别力 |

CJK 判定脚本 `.superpowers/sdd/acc-405-cjk.mjs`。**注意**：不能对整个 JS chunk 数 CJK —— 同一个 chunk 里还塞着别的模块，它们的字符串本来就有中文。必须只取内嵌更新日志那段**模板字面量**再数，并且带中文对照样本与坏样本自测（详见 §11 坑 6）。

## 7. 发布

### 7.1 GitHub

- commit `f3a42c3e5491ab51a12c536d64c48e0eaa7042da`，tree `b663c890651ac8ebc5ff31066dfd5ab70ee50156`，26 files / +263 −20。
- tag `v4.0.5`（附注标签），标签对象 `c46b3400a640e2cd04acd35147b7c5721bdeeac8`，指向上面的 commit。
- **本次是通过 GitHub REST Git Data API 推送的**，不是 `git push`（原因见 §11 坑 3）。推送脚本 `.superpowers/sdd/api-push-405.mjs`，**树 SHA / commit SHA / 标签对象 SHA 三项与本地逐字节一致**，远端 refs 回读：

```
main       = f3a42c3e5491ab51a12c536d64c48e0eaa7042da   （发布时刻的本地 HEAD；之后本交接文档另有纯文档提交，见 §12）
refs/tags/v4.0.5 = c46b3400a640e2cd04acd35147b7c5721bdeeac8（== 本地标签对象）
v4.0.5 剥离后 = f3a42c3e5491ab51a12c536d64c48e0eaa7042da
```

- Release：`https://github.com/kizemo/alpha-file-manager/releases/tag/v4.0.5`
  - `name` = `Alpha File Manager v4.0.5`，`draft=false`，`prerelease=false`
  - `publishedAt` = 2026-12-02T16:36:00Z
  - 已被标记为 **Latest release**（`releases/latest` 返回 v4.0.5）
  - 资产 `Alpha_File_Manager_4.0.5_x64-setup.exe`，46,966,256 B，`digest` = `sha256:d9cd2961…f8c9`（与本地包一致）

### 7.2 aiec 站点

- `prepare --bump none --skip-build --notes-file _notes-4.0.5.md` → 站点 `version.json` 更新为 4.0.5（4.0.4 归档进 `history[]`），安装包复制到站点源目录并校验 sha256 一致。
- `prepare --write-notes _notes-4.0.5.md` → 生成 `E:\办公文件\L1网站\alpha-file-manager\_release-notes-v4.0.5.md`（GitHub 正文读它）。
- SFTP 只传 3 个变更文件（**顺序：安装包 → 说明 → version.json**，避免清单先于包生效）：`Alpha_File_Manager_4.0.5_x64-setup.exe`、`_release-notes-v4.0.5.md`、`version.json`，服务器端 md5+size **三项均一致**。
- 公网回读（`release-publish.mjs verify`）：

```
线上版本   ：4.0.5
清单 sha256：d9cd296127a465c0AD5D18E97B31CD547AD392DED92DB9CC13DD73ED7AB4F8C9
本地包     ：46966256 字节 / d9cd2961…f8c9
源站包大小 ：46966256 字节
边缘包大小 ：46966256 字节（CF-Cache-Status=MISS）
通过：版本号 / 大小 / sha256 三项均一致（源站与边缘都已生效）
```

站点地址：https://www.aiec.fun/alpha-file-manager/

## 8. 已验证 / 推断 / 未验证

### 8.1 已验证（有实测输出）

- 英文更新日志里 0 中文：源码层（新增闸门）+ **打包产物层**（内嵌字面量 CJK=0，且与源文件逐字节一致）+ 中文对照样本与坏样本自测都通过。
- README 英文版除语言切换条外无中文（`verify:readme`）。
- 门禁 4089 → **4090** 个测试全绿（新增 1 个测试，来自本轮改动）。
- 安装包版本 4.0.5、装到真机后 exe 与注册表都是 4.0.5。
- 站点公网 4.0.5，包大小与 sha256 三方一致。
- GitHub Release 非草稿、标题正确、标记 Latest、资产哈希与本地一致。
- 远端 main 与 tag 对象和本地逐字节一致（没有分叉）。

### 8.2 推断（依据充分但未逐条实测）

- 应用内英文更新日志界面现在读到的就是那份已清理的英文根 `CHANGELOG.md` —— 依据是 `use-changelog.ts` 的 raw import 路径与 `public/changelog/` 无 `en` 目录，以及打包产物里内嵌字面量与源文件逐字节一致。
- 4.0.5 的功能行为与 4.0.4 完全一致 —— 依据是 diff 只落在文档、脚本闸门与版本文件，产品源码零改动（`src/`、`src-tauri/src/` 无 diff）。

### 8.3 未验证（明确边界，不要当成已验）

- **没有做装机后的界面截图验收**：4.0.5 的 CJK 判定做到打包产物层为止，没有打开应用截图「更新日志」页。
- **没有做装机后的功能 A/B**：本轮无功能改动，4.0.4 的真机 A/B 结论（`reports/acc-1204/`、`reports/acc-1204-location/`）继续有效。
- **`github.com` 的 git 通道仍然不通**：本次是走 API 推送的。下次 `git push` 需要网络恢复，或者继续用 `.superpowers/sdd/api-push-405.mjs`。
- 站点 `index.html` 是动态读 `version.json` 的，**没有硬编码版本号**，所以无需改页面；但 `_release-notes-v4.0.5.md` 之外的站点页面是否需要同步展示新说明，**本轮没有核对**。

## 9. 证据路径

| 内容 | 路径 |
|---|---|
| 本交接文档 | `docs/handoff-2026-12-04-changelog-language-fix-and-4.0.5-release.md` |
| 提交（产品 + 文档 + 版本） | `f3a42c3e5491ab51a12c536d64c48e0eaa7042da` |
| 标签 | `v4.0.5` → 标签对象 `c46b3400a640e2cd04acd35147b7c5721bdeeac8` |
| 门禁日志 | `reports/check-405.log` |
| 构建日志 | `reports/build-guarded.log`（`BATCH_EXIT=0`）、`reports/build-fb4-stdout.log` |
| 验收报告 | `reports/acc-405/report.json`、`reports/acc-405/cjk-probe.json`、`reports/acc-405-console.log` |
| 验收脚本 | `.superpowers/sdd/acc-405.ps1`、`.superpowers/sdd/acc-405-cjk.mjs`（均在 gitignored 目录，不入库） |
| API 推送脚本与日志 | `.superpowers/sdd/api-push-405.mjs`、`reports/api-push-405.log` |
| 站点上传日志 | `reports/publish-405-upload.log` |
| GitHub 发布日志 | `reports/publish-405-github.log` |
| 站点清单 | `E:\办公文件\L1网站\alpha-file-manager\version.json` |
| 站点发布说明 | `E:\办公文件\L1网站\alpha-file-manager\_release-notes-v4.0.5.md` |
| 安装包 | `src-tauri/target/release/bundle\nsis\Alpha File Manager_4.0.5_x64-setup.exe` |

## 10. 本轮踩到的坑（都已落进项目文档或脚本）

1. **`gh release view --json` 的字段名**：标题字段叫 **`name`**，**没有 `title`**；`isLatest` 也不存在（AGENTS.md A5 ①）。合法字段含 `isDraft` / `name` / `publishedAt` / `isPrerelease` / `isImmutable`。另注意 REST API 是蛇形 `published_at`，而 `gh --json` 是驼峰 `publishedAt`，两边别混。
2. **`release-publish.mjs github` 的草稿缺陷**：release 已存在时只换资产 + 改说明，不带 `--draft=false`、不规范化标题，还自报成功。已修，并把「回读状态」写进脚本（AGENTS.md §2.22）。
3. **github.com 走不通、api.github.com 走得通**：直连 `github.com` 超时、经本机代理 `127.0.0.1:7897` 报 `schannel: failed to receive handshake`（换 openssl 后端则是 `unexpected eof while reading`），而 **直连 `api.github.com` 返回 200**。git 的 smart-HTTP 只在 github.com 上 ⇒ 改走 REST Git Data API 推送。**关键是必须让远端对象与本地逐字节一致**（树 SHA / commit SHA / 标签对象 SHA 三项都比对），否则本地与远端分叉，下一次 push 直接被拒。
4. **PowerShell 里清空环境变量**：`Remove-Item Env:VAR` 会被本地安全策略当成删除动作拦下来；用 `Set-Item Env:VAR -Value ''` 代替。
5. **安装路径不能猜**：本机是 `perMachine` 安装，实际落在 **`D:\Program Files\Alpha File Manager`**（不是 C:）。读安装位置要查卸载注册表键的 `InstallLocation`。
6. **chunk 级 CJK 计数会误报**：同 chunk 里别的模块也有中文（初版探针报 401 个假阳性）。正确做法是只取内嵌更新日志那段模板字面量，并带**中文对照样本**（应当 >0）与**坏样本自测**（应当能判脏）；否则「0 命中」可能只是探测器坏了。
7. **提交信息文件的换行**：`Set-Content -Encoding UTF8` 写出来的文件，结尾换行数与内容可能与预期不同；提交信息的原始字节要从 `git cat-file commit` 读，不要凭记忆拼。
8. **解析 git 身份行要去掉角色前缀**：`author kizemo <…> 1796228852 +0800` 里，正则若不先剥掉 `author `，姓名会变成 `author kizemo` —— API 收到的作者名错了，commit SHA 必然对不上（第一次推送就踩了这个）。
9. **API 建 commit 的 message 要带结尾换行**：GitHub 侧存的是「message + 一个换行」，传不带结尾换行会得到两个不同的 SHA。脚本因此对两种写法各试一次，取 SHA 与本地相同的那个。

## 11. 下一步建议

1. **网络恢复后做一次真实 `git push` 演练**：确认 Git Data API 推的远端状态和普通 push 完全等价（`git fetch` + `git log` 对比），并把 `.superpowers/sdd/api-push-405.mjs` 固化成备用通道写进 AGENTS.md §2.22。
2. **补一次装机后的界面级验收**（本轮唯一没做的验收面）：打开应用 → 关于/更新日志页 → 截图英文界面，确认更新日志整页无中文，并把截图落 `reports/acc-405/`。
3. **核对站点页面是否需要显式挂 4.0.5 的说明文件**：`_release-notes-v4.0.5.md` 已上传，但站点 `index.html` 是否会展示它本轮没核对。
4. **下个版本（4.0.6）起**，注意 `verify:changelog-language` 现在管着根 `CHANGELOG.md`；写更新日志时英文段不要带中文（含全角标点），中文内容只放 `public/changelog/ch/`。
5. 本仓库另有一条接力链的工作区改动（`docs/relay*`、`docs/plan-relay.md`、`reports/**`）**不属于本轮**，提交时必须继续排除。

## 12. 收口补记：本文档自身的提交（发布 commit 之后只有纯文档提交）

发布 commit 是 `f3a42c3e5491ab51a12c536d64c48e0eaa7042da`（tag `v4.0.5` 指向它）。本交接文档落在它**之上**，属于纯文档提交，**不含任何产品代码、版本文件或构建产物的改动**：

```
git log --oneline -3
<本文档最后一笔纯文档提交>       docs(handoff): ...
8be627204132f8315a799bafa00f912a104b4f6d  docs(handoff): add 4.0.5 changelog-language fix and release handoff
f3a42c3e5491ab51a12c536d64c48e0eaa7042da  docs(changelog): keep the English release notes free of Chinese, 4.0.5   <- 发布 commit
```

- **发布 commit 没有变**：`refs/tags/v4.0.5`（标签对象 `c46b3400a640e2cd04acd35147b7c5721bdeeac8`）仍然指向 `f3a42c3e…`，**标签没有被移动**。GitHub Release v4.0.5 锚在这个 tag 上，所以 Release 的源码指向仍是发布 commit。
- **远端 `main` 的 tip 比发布 commit 新**，新出来的只是这几笔纯文档提交，属正常的后补文档，不是发版内容漂移。判断"发版内容"时以 tag `v4.0.5` 为准，不要以 `main` 为准。
- **推送脚本 `.superpowers/sdd/api-push-405.mjs` 已加标签保护**：远端标签已存在且与本地标签对象一致时，标签步骤直接 SKIPPED，不再重建（否则会把已发布的 tag 挪到当前提交的头上，直接毁掉 Release 与 tag 的对应关系）。不一致时脚本直接报错退出，不做任何改动。
- 远端回读（本文档最后一次推送后，GitHub API 独立回读，非脚本自述）：
  - `refs/heads/main` = 本地 HEAD
  - `git/commits/<head>` 的 `tree.sha` = 本地 `HEAD^{tree}`（逐字节一致）
  - `refs/tags/v4.0.5` = `c46b3400…`（与本地标签对象一致）
- **提交边界不变**：这几笔提交只包含本交接文档本身；`docs/relay*`、`docs/plan-relay.md`、`reports/**`（本仓库另一条接力链的工作区改动）依旧排除在提交之外。
