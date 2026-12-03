# 4.0.5 发布链路核查 + awesome 榜单反馈 + 曝光渠道盘点（2026-12-04）

> **本文自带全部结论与实测数字**，新会话不需要回翻派工书或摘要。
> **本轮主体是只读核查**：未提新 PR、未改 README、未改版本号、未发版、未 tag。
> **唯一的对外动作**：经用户当轮授权，给两个停滞的 awesome PR（#429 / #36）各发了一条跟进评论（见 §4.1）。除此之外没有任何对外动作。
> 唯一写盘是本文档本身 + `docs/open-items-2026-11-24.md` 追加一行；两份文档已随 commit `304944d5` 提交并推送（远端 `refs/heads/main` 回读一致，ahead/behind = 0/0）。

## 0. 一句话结论

**发布四项全部成功**：commit / push / GitHub Release / aiec 站点，逐项远端回读一致，无一处需要补救。

**awesome 榜单收到 1 个反馈**：3 个 PR 里 `thechampagne/awesome-windows` #114 已于 2026-11-20 合并，两份 README 都已收录我们；另 2 个（`awesome-free-apps` #429、`awesome-tauri-apps` #36）**提交 40 天零评论零 review**，仍 OPEN。**2026-12-03 已按用户授权给这 2 个 PR 各补一条跟进评论**（§4.1，含评论直链）；截至本轮结束，两条 PR 都还没有版主回复。

**winget 仍未落地**：新 PR #467381 仍 OPEN，上游 master 上没有我们的清单目录；12 天无版主回应。

**真正的曝光瓶颈是 star 数**：本仓 **4 stars**，而 `0PandaDEV/awesome-windows` 这类榜单的硬门槛写明「至少 50 GitHub stars」⇒ 现在去投也过不了。star 数不解决，榜单这条路整体封死。

**本仓零用户反馈**：issues 与 PR 列表**全空**，没有任何用户报过问题或提过需求。

## 1. 背景与本轮范围

用户指令三问：

1. 核查 commit、push、提交 GitHub、aiec 是否成功；
2. 之前提交给几个 awesome 榜单的项目，有没有得到反馈？
3. 还有没有其它推荐我们这个项目的方法？

背景见 `docs/handoff-2026-12-04-changelog-language-fix-and-4.0.5-release.md`（4.0.5 发版交接）。
历史推广背景见 `docs/handoff-2026-10-24-public-presence-and-winget-release.md`（3 个 awesome PR + winget 的由来）。

**本轮不做的事（明确边界）**：不评论 PR、不重开 PR、不改 README 徽章、不动版本号、不发版、不 tag、不删推广 fork。这些都需要当轮单独授权。

## 2. 核查方法与判据

判据一律是「**远端状态真的对**」，不是「命令退出码为 0」（沿用 AGENTS.md §2.22 那条家规）。

| 核查项 | 判据 | 工具 |
|---|---|---|
| commit / push | `refs/heads/main` 与本地 HEAD 逐字节相等；`git fetch` 后无 ahead/behind | `git ls-remote origin` + `git fetch origin` + `git push --dry-run` |
| tag 完整性 | 远端标签**对象** SHA = 本地标签对象 SHA；剥离后都指向发布 commit | `git ls-remote origin refs/tags/v4.0.5` + `git rev-parse` |
| GitHub Release | `isDraft=false` / `isPrerelease=false` / 标题正确 / 资产 digest 与本地包 sha256 一致 / 挂在 latest | `gh release view --json` + `api.github.com` 独立回读 |
| aiec 站点 | 公网 `version.json` 的 version 与 sha256 与本地包一致 | `web_fetch https://www.aiec.fun/alpha-file-manager/version.json` |
| 榜单反馈 | PR 的 `state` / `mergedAt` / 评论 / review 全量 | `gh pr view --json` + `gh api issues/…/comments` + `pulls/…/reviews` |
| 收录现状 | 榜单正文里是否真有我们 | `gh api …/contents/README.md -H 'Accept: application/vnd.github.raw'` 全文搜 |

## 3. 逐项结果

### 3.1 commit / push —— 成功

| 读数 | 值 |
|---|---|
| 本地 HEAD | `2ef19d07fb8491b3908b7692a3bddfb8f283eef3` |
| 远端 `refs/heads/main` | `2ef19d07fb8491b3908b7692a3bddfb8f283eef3` |
| 是否相等 | **是**（`git ls-remote` 直读 + `git fetch` 后 `origin/main` = HEAD，无 ahead/behind） |
| tag `v4.0.5` 标签对象（远端 / 本地） | `c46b3400a640e2cd04acd35147b7c5721bdeeac8` / 同值 ⇒ **逐字节一致** |
| tag 剥离后（远端 / 本地） | `f3a42c3e5491ab51a12c536d64c48e0eaa7042da` / 同值 ⇒ 都指向发布 commit |

`git push --dry-run origin main` → `Everything up-to-date`，EXIT=0。

### 3.2 GitHub Release —— 成功

- `v4.0.5`：`name` = `Alpha File Manager v4.0.5`，`isDraft=false`，`isPrerelease=false`，`publishedAt` = 2026-12-02T16:36:00Z；
- 资产 `Alpha_File_Manager_4.0.5_x64-setup.exe`，46,966,256 B，`digest` = `sha256:d9cd296127a465c0ad5d18e97b31cd547ad392ded92db9cc13dd73ed7ab4f8c9`；
- 本地包 `src-tauri/target/release/bundle/nsis/Alpha File Manager_4.0.5_x64-setup.exe` = 46,966,256 B / `D9CD2961…F8C9` ⇒ **与资产 digest 逐字节一致**；
- `release/Alpha File Manager_4.0.5_x64-setup.exe` 副本同尺寸同哈希；
- `releases/latest` = v4.0.5 ⇒ **已被标记为 Latest**；
- 历史 29 个 Release **全部** `draft=false`（v3.7.0 … v4.0.5）。

### 3.3 aiec 站点 —— 成功

公网回读 `https://www.aiec.fun/alpha-file-manager/version.json`：

```
version   : 4.0.5
sha256    : d9cd296127a465c0ad5d18e97b31cd547ad392ded92db9cc13dd73ed7ab4f8c9
platform  : windows-x86_64 → https://www.aiec.fun/alpha-file-manager/Alpha_File_Manager_4.0.5_x64-setup.exe
pub_date  : 2026-12-02T16:29:13Z
history[] : 含 4.0.4 / 4.0.3 / 4.0.2 / 4.0.1 / 3.24.3 …（4.0.4 已正确归档进历史）
```

站点首页 `https://www.aiec.fun/alpha-file-manager/` 正常渲染（标题「Alpha File Manager 下载」，含「更新说明」「历史版本」区块）。

### 3.4 附带结案：交接文档 §11 第 3 条可以关掉

交接文档 §11 第 3 条问「站点页面是否需要显式挂 4.0.5 的说明文件」。实测站点源目录 `E:\办公文件\L1网站\alpha-file-manager\index.html` **只引用 `version.json`**（动态读，不硬编码版本号），**没有**引用 `_release-notes-v4.0.5.md`；而 `version.json` 的 `notes` 字段本身就带 4.0.5 的中英文说明 ⇒ 页面已经能显示 4.0.5 说明。`_release-notes-v4.0.5.md` 的用途是 **GitHub Release 正文的来源文件**，不需要挂到页面。⇒ **无需任何改动，此条结案。**

### 3.5 附带发现：github.com 的 git 通道已经恢复（推翻旧结论）

交接文档 §8.3 与 §11 第 1 条把「github.com 的 git 通道仍然不通、下次 push 需要继续走 REST API」记为未验证项。本轮实测：

- `git ls-remote origin` 成功；
- `git fetch origin` 成功（拉回 6 个新分支 + 5 个新 tag，`13a91b1a..2ef19d07 main`）；
- `git push --dry-run origin main` → `Everything up-to-date`，EXIT=0。

⇒ **git 通道现在可用**，后续发版不必再走 `.superpowers/sdd/api-push-405.mjs` 那条 API 备用通道。API 通道脚本保留备用即可。
（对照 AGENTS.md §2.15 记的历史事实：push 走默认代理、失败再退回 `-c http.proxy=`，两条路都要试。）

### 3.6 附带观察：`release/` 顶层有 42 个 exe

`release/` 顶层 42 个 exe **全部是历次官方发布包**（3.6.x … 4.0.5），符合 AGENTS.md §2.15「`release/` 顶层只放官方资产」；本地构建产物另在 `release/local-builds/`。**不是违规，仅记录**。

## 4. awesome 榜单反馈 —— 1 个已合并，2 个停滞

| 榜单 | PR | 状态 | 实测细节 |
|---|---|---|---|
| `thechampagne/awesome-windows` | [#114](https://github.com/thechampagne/awesome-windows/pull/114) | ✅ **MERGED**（2026-11-20T19:58:37Z） | 零评论零 review 直接合并；`README.md` 与 `README-cn.md` **两份都已收录**我们，条目链接指向 `https://www.aiec.fun/alpha-file-manager/`，描述含「permanent folder tree / recursive folder comparison and sync / SFTP·FTP·FTPS / MCP server for AI assistants」 |
| `Axorax/awesome-free-apps` | [#429](https://github.com/Axorax/awesome-free-apps/pull/429) | ⏸ **OPEN**，`mergeStateStatus=CLEAN` | `updatedAt` 仍是 **2026-10-24T03:24:04Z**（提交当天，之后 40 天**零评论、零 review、零 review comment**）；正文 README 里**没有**我们 |
| `chrysler-stone/awesome-tauri-apps` | [#36](https://github.com/chrysler-stone/awesome-tauri-apps/pull/36) | ⏸ **OPEN**，`mergeStateStatus=UNKNOWN` | `updatedAt` = `createdAt` = **2026-10-24T03:21:07Z**（从未被任何一方动过）；正文 README 里**没有**我们 |

**三个榜都在正常维护，不是死榜**：

| 榜 | stars | open PR | 最近推送 |
|---|---|---|---|
| `Axorax/awesome-free-apps` | 8,142 | 295 | 2026-11-11 |
| `chrysler-stone/awesome-tauri-apps` | 65 | 58 | 2026-12-02 |
| `thechampagne/awesome-windows` | 314 | 85 | 2026-11-20（合并我们那一次） |

⇒ 结论是「**排队没轮到**」，不是「维护者不看 PR」。PR 页面零动静 = 永远不会被翻到，补一条有信息量的跟进评论是必要动作。

**`0PandaDEV/awesome-windows` 的门槛现在有明文数字**（CONTRIBUTING 原文回读）：

> - The project must have at least **50 GitHub stars** and either be at least a month old (30+ days since the first commit) or have had a commit within the last 30 days.
> - Vibecoded slop and tools that don't fall in the category of "awesome" are not welcomed on this list and PR's will be rejected.

且该仓有 `.claude/feat: block ai agents` 目录。⇒ **我们 4 stars，且明文拒 AI 生成的 PR ⇒ 现在去投也过不了。** 这条从「主动跳过」升级为「**有量化门槛的暂不可投**」。

### 4.1 已执行：两个停滞 PR 各补一条跟进评论（2026-12-03，经用户当轮授权）

| PR | 评论直链 | 时间 | 长度 | 发后 PR 状态 |
|---|---|---|---|---|
| `Axorax/awesome-free-apps` #429 | https://github.com/Axorax/awesome-free-apps/pull/429#issuecomment-7365219461 | 2026-12-03T02:13:24Z | 1,777 字符 | 仍 OPEN，`mergeStateStatus=CLEAN` |
| `chrysler-stone/awesome-tauri-apps` #36 | https://github.com/chrysler-stone/awesome-tauri-apps/pull/36#issuecomment-7365220377 | 2026-12-03T02:13:27Z | 1,656 字符 | 仍 OPEN，`mergeStateStatus` 由 `UNKNOWN` 变为 **`CLEAN`**（评论后重新计算可合并性） |

两条评论**不是同一段话复制两遍**，措辞按各自榜单的读者调整（#429 面向全体免费软件读者，#36 面向 Tauri 开发者，保留 Tauri v2 / Rust / Vue 3 技术栈描述）。共同结构：

1. **开头点明现状**：当前版本 **4.0.5（2026-12-02 发布）**，并声明原 PR 描述依然成立；
2. **给出 4–5 条自 2026-10-24 提交以来新增的、CHANGELOG 可逐条查证的事实**：
   - 4.0.1「Add network drive」自动扫描局域网 SMB 共享，点击即填服务器与共享路径，盘符仍自动分配；
   - 3.24.3 删除整个目录比 Windows Explorer 快（5201 条目：回收站约 3.0 s / 彻底删约 0.9 s，Explorer 约 4.3 s / 5.3 s）；
   - 3.24.3「解压到…」不再只支持 zip（tar / tar.gz / tar.bz2 / tar.xz / gz / bz2 / xz / 7z / rar）；
   - 4.0.3 应用内「查看更新」按钮恢复可用，下载失败会显示原因并写进 app log；
   - 4.0.2 扫描到的共享显示提供方计算机名，终端列表不再在慢机器上卡顿；4.0.4 Locations 页个人文件夹带真实图标且可就地改名 / 改指向 / 改图标；
3. **信任信号**：安装包在 GitHub Releases 发布，每个资产带 SHA-256 校验值，并给出 v4.0.5 直链；
4. **重申 fork 关系与 GPL-3.0 归属**（上游 Sigma File Manager 的功能与品牌归上游）；
5. **降低维护者成本**：明确表示措辞或分区可随时调整；#429 里额外放了一句克制的 star 引导（star 数正是当前真实瓶颈）。

**为什么这么写**：两个 PR 的正文停留在 2026-10-24 的版本认知。若跟进评论只是「ping 一下请合并」，只会再被忽略；必须带**新信息 + 可核验数字 + 现成下载入口**，才可能被翻到并当作候选。

**未验证**：评论发出后维护者是否回应无法预测（截至本轮结束两条 PR 均无版主回复）。

## 5. winget —— 仍未落地

| 项 | 实测 |
|---|---|
| 旧 PR #460744（3.5.1） | **已关闭**（2026-11-01）。关闭留言是我们自己写的："Superseded by the 3.9.0 submission" |
| 新 PR #467381（3.23.0） | **仍 OPEN**，`reviewDecision=REVIEW_REQUIRED`，`mergeStateStatus=UNKNOWN` |
| 2026-11-26 03:34 | 校验机器人报 `PullRequest-Error: The pull request contains more than one manifest` |
| 2026-11-26 03:58 | 我们已回复：已清理成单一版本目录 `manifests/k/kizemo/AlphaFileManager/3.23.0`，自动校验全过，请版主合并 |
| 2026-11-26 04:27 至今 | 机器人只重复「需版主批准」，**12 天无版主回应** |
| 上游 master | `manifests/k/kizemo/AlphaFileManager` → **HTTP 404 ⇒ 尚未合并进 winget** |

另：PR 里是 **3.23.0**，当前 HEAD 是 **4.0.5** ⇒ 即使 #467381 合并，仍需再提一个 4.0.5 版本目录。

## 6. 其它渠道现状（实测）

### 6.1 已经在的曝光

| 渠道 | 实测 |
|---|---|
| aiec.fun 中文博客长文 | `https://www.aiec.fun/?p=11168`（2026-10-22，作者 kizemo），带 5 张截图，已被搜索引擎收录；另有永久链接页 `https://www.aiec.fun/alpha-file-manager/用了就离不开的文件管理器/` |
| HelloGitHub | 2026-10-24 以账号 Kizemo 提交，贡献值 5/64 |
| 外部自动收录 | `undercodenews.com` 有一篇 3.5.1 的自动生成报道 ⇒ 有自动化抓取器在跟踪我们的 Release，**不需要我们做任何动作** |
| `awesome-windows` | 已合并（见 §4） |

### 6.2 确认还没有的

- **包管理器**：全站代码搜索 `AlphaFileManager` 在 winget / scoop / chocolatey 里**没有任何我们的清单**（只命中一个无关的 macOS Objective-C 项目 `Legoless/Alpha`）。scoop、chocolatey 均未做。
- **代码搜索覆盖面**：`gh search code "alpha-file-manager"` 全网只有 2 个仓库提到我们 —— 已合并的 `thechampagne/awesome-windows` 和 `j-c-fstk-dev/MyDevPortfolio`。
- **产品目录型站点**：`ExeAtlas`（Windows 文件管理器分类 148 个应用）、`OpenToolsHub`（Windows Explorer 替代品）、`open-awesome.com`（Tauri 技术栈 69 个项目）、`LibHunt` —— 我们**都不在**。注意 `OpenToolsHub` 的「Windows Explorer 替代品 #1」现在挂的是**上游 Sigma File Manager（7,091 stars）**，不是我们的 fork。
- **AlternativeTo**：有 Sigma File Manager 条目，我们没有；该站被 Cloudflare 反爬挡住，**自动化提交走不通，需要人工用浏览器提交**。

### 6.3 撞名风险（真实存在）

| 项目 | 撞的是哪一点 |
|---|---|
| `j-c-fstk-dev/alpha-file-manager` | **仓库名完全相同**（葡萄牙语 / Linux + GTK / AGPL / 2 stars）——GitHub 搜索 "alpha-file-manager" 时它排在前面 |
| `j-c-fstk-dev/alpha-file-manager` 同仓的 `MyDevPortfolio` | 是全网除榜单外**唯一**提到我们仓库名的代码位置 |
| LibHunt 上的 "A File Manager" | 独立第三方项目（描述：Windows+macOS / Tauri 2+Vue 3 / TypeScript / GPL-3.0 / rclone 虚拟盘），**不是我们**，但名字与定位接近 |

⇒ 品牌名「Alpha File Manager」在搜索层面已被至少两个项目稀释。**这会直接影响 star 增长速度**（用户搜到的是别人）。

### 6.4 本仓 issue / PR：全空

`gh issue list --state all` → `[]`；`gh pr list --state all` → `[]`；`openIssues=0`。
⇒ **没有任何用户反馈**。仓库指标：stars 4 / forks 0 / watchers 0。

## 7. 还能走哪些推荐渠道（按投入产出排序）

| # | 渠道 | 现状 | 需要什么 | 代价 | 判断 |
|---|---|---|---|---|---|
| 1 | **给两个停滞 PR 补跟进评论** | ✅ **2026-12-03 已完成**（§4.1，含评论直链） | — | 极低 | 已做；接下来只需等回音，7 天无回应可再补一条更短的提醒，不连发刷屏 |
| 2 | **中文社区实测文**（少数派 / 掘金 / V2EX / 知乎） | 未做（台账 §4 第 6 项一直挂着） | **弹药现成** —— aiec.fun 那篇长文直接改写分发即可 | 低 | **性价比最高**。各站规则不同，发前先读规则 |
| 3 | **把 star 数推上去** | 4 stars（榜单硬门槛 50） | README star 引导、博客放 star 链接、中文社区文带链接；上游 7,108 stars 的流量也会带来曝光 | 低但慢 | **所有榜单的前置条件**，必须做 |
| 4 | **winget PR 跟进 + 版本升级** | #467381 OPEN 12 天；版本落后 3 个小版本 | 版主回应；合并后补 4.0.5 版本目录 | 低 | 该做；**但版主是社区志愿者，只能等 + 定期 ping** |
| 5 | **MCP server 抽成独立可发布包 → 进 MCP 目录** | 我们有**内置** MCP server（`src-tauri/src/mcp/`：`server.rs` / `tools.rs` / `audit.rs` / `auth.rs` / `permission.rs`），但它是**应用内本地 stdio 服务**，不是可远程发布的独立 server | 产品决策：拆出独立 npm/pypi 包或远程 HTTP endpoint（Smithery 要求 Streamable HTTP；mcp.so 扫 GitHub；glama 抓 npm/pypi；pulsemcp 只收邮件请求） | **中—高**（要动产品形态） | **差异化最强的一条**。AFM 独有的能力，且 MCP 目录受众正是 AI 工具用户 |
| 6 | **Scoop bucket / Chocolatey** | 未做 | 自建 bucket 或上游 PR；都要求提供安装脚本 + 哈希 | 中 | 可做，量小 |
| 7 | **AlternativeTo / ExeAtlas / OpenToolsHub / open-awesome / LibHunt** | 我们都不在 | 人工提交（自动化被 Cloudflare 挡） | 中（人工） | 长尾搜索流量，值得排 |
| 8 | **代码签名** | `NotSigned` | 用户自备证书 | 用户 | winget 评审常问；也是最容易被拒的原因 |
| 9 | **`0PandaDEV/awesome-windows`** | 不在 | **50 stars** + 人工写 PR（且该榜封 AI 生成 PR） | — | **暂不可投**，等 star 数 |

## 8. 已验证 / 推断 / 未验证

### 8.1 已验证（每条都有本次实测输出）

- 本地 HEAD 与远端 `refs/heads/main` 逐字节相等；`git fetch` 后无分叉；`git push --dry-run` EXIT=0。
- 远端 tag 对象与本地 tag 对象逐字节一致；剥离后都指向发布 commit `f3a42c3e…`。
- GitHub Release v4.0.5 非草稿、非预发布、标题正确、挂在 latest；资产 digest 与本地包 sha256 一致。
- aiec 公网 `version.json` = 4.0.5，sha256 与本地包一致，history 含 4.0.4。
- `awesome-windows` #114 已合并，两份 README 正文均已收录我们。
- `awesome-free-apps` #429 与 `awesome-tauri-apps` #36 仍 OPEN 且评论/review 全空。
- 三个榜单仓库本身都在活跃维护。
- `0PandaDEV/awesome-windows` 的 50-star 门槛原文（CONTRIBUTING 回读）。
- winget #467381 仍 OPEN、master 无我们的清单目录、机器人报过多 manifest 错误且我们已回复。
- 本仓 stars=4 / forks=0 / watchers=0 / issues 空 / PR 空。
- winget、scoop、chocolatey 全网无我们的清单。

### 8.2 推断（依据充分但未逐条实测）

- **GitHub 的 git 通道已恢复** —— 依据是本轮 fetch / ls-remote / push --dry-run 三条都成功；但只覆盖此刻的网络状态，不能保证长期稳定。
- **两个停滞 PR 是「排队没轮到」而非「被拒」** —— 依据是三个榜都活跃、PR 无冲突（#429 `CLEAN`）、零负面评论；没有维护者的明确拒绝记录。
- **`_release-notes-v4.0.5.md` 不需要挂到站点页面** —— 依据是 `index.html` 只读 `version.json`，而 `version.json.notes` 已含 4.0.5 说明；页面实抓也显示「更新说明」区块存在。

### 8.3 未验证（明确边界，不要当成已验）

- **没有做任何安装包的实际下载验证**（GitHub 资产 `download_count=0`，站点包未做端到端下载跑完）。
- **没有做装机后的界面级验收**（4.0.5 的 CJK 判定做到打包产物层为止，仍未打开应用截图「更新日志」页）。
- **两个停滞 PR 的跟进评论已发（2026-12-03，见 §4.1），但维护者会不会回应无法预测** —— 评论发出至本轮结束，两条 PR 均无版主回复；#36 的 `mergeStateStatus` 由 `UNKNOWN` 变 `CLEAN`，只是评论后重算可合并性，**不代表已被审阅**。
- **没有验证 MCP server 拆包的可行性** —— §7 第 5 条只做了「现状是本地 stdio 形态、与 Smithery/mcp.so 的收录前提不匹配」的对照，没有做技术预研。
- **没有核对 `ExeAtlas` / `OpenToolsHub` / `open-awesome` / `LibHunt` 的收录规则原文** —— 只确认了「我们不在里面」，提交条件与是否接受 fork 未知。
- **`0PandaDEV` 是否真会因 AI 身份拒收** 属推断（依据是 `.claude/feat: block ai agents` 与 README 的措辞），未实测投一次。

## 9. 证据路径

| 内容 | 路径 / 命令 |
|---|---|
| 4.0.5 发版交接（本轮背景） | `docs/handoff-2026-12-04-changelog-language-fix-and-4.0.5-release.md` |
| 推广历史（3 个 awesome PR + winget 的由来） | `docs/handoff-2026-10-24-public-presence-and-winget-release.md`、`docs/handoff-2026-10-24-github-presence.md` |
| 未完成事项台账（本轮追加了一行） | `docs/open-items-2026-11-24.md` |
| 站点源目录 | `E:\办公文件\L1网站\alpha-file-manager\index.html`、`version.json`、`_release-notes-v4.0.5.md` |
| 安装包 | `src-tauri/target/release/bundle/nsis/Alpha File Manager_4.0.5_x64-setup.exe` |
| 复现命令 | `git ls-remote origin`；`git fetch origin`；`git push --dry-run origin main`；`gh release view v4.0.5 --repo kizemo/alpha-file-manager --json name,isDraft,isPrerelease,publishedAt,assets`；`gh api repos/kizemo/alpha-file-manager/releases/latest`；`gh pr view <n> --repo <repo> --json state,mergedAt,updatedAt`；`gh api repos/<repo>/issues/<n>/comments`；`gh api repos/<repo>/contents/README.md -H 'Accept: application/vnd.github.raw'`；`gh search code "alpha-file-manager" --limit 40`；`web_fetch https://www.aiec.fun/alpha-file-manager/version.json` |

## 10. 下一阶段建议

1. ~~给 #429 与 #36 各补一条跟进评论~~ —— **已于 2026-12-03 完成**（§4.1，含评论直链与内容结构）。接下来只需**等回音**；若 7 天内仍无回应，可再补一条更短的提醒，但不要连发刷屏。
2. **再推 star**：README 的 star 引导 + 中文社区文里带 star 链接。**50 stars 是榜单门槛的最低刻度**，先量化再谈投榜。
3. **中文社区文**：以 aiec.fun 那篇长文为底稿改写分发到少数派 / 掘金 / V2EX / 知乎；各站先读规则再发。
4. **winget**：定期 ping #467381；合并后补 4.0.5 版本目录。代码签名是评审常见卡点，需要用户自备证书。
5. **MCP 方向立项**（差异化最强）：评估把内置 MCP server 拆成可独立发布的形态，先出技术结论再谈收录目录。
6. **下一个版本（4.0.6）**：注意 `verify:changelog-language` 现在管着根 `CHANGELOG.md`；英文段不要带中文（含全角标点），中文内容只放 `public/changelog/ch/`。
7. **提交边界**：本仓库另有接力链的工作区改动（`docs/relay*`、`docs/plan-relay.md`、`reports/**`）**不属于本轮**，提交时必须继续排除。

## 11. 本轮踩到的坑

1. **本机 shell 是 PowerShell，不是 bash** —— `Set-Location` 之后要用 PowerShell 语法（`Get-FileHash`、`Get-ChildItem`）；`/f/soft/...` 这种 git-bash 风格路径在 PowerShell 里不存在。
2. **`gh --jq` 的字符串里含 `$(...)` 会先被 PowerShell 展开** —— 写成 `"kizemo/$f exists=\(.fork)"` 会被 PowerShell 当成子表达式，报「术语 '.fork' 不会被识别为 cmdlet」。正解：用**单引号**包住整个 `--jq` 参数（`--jq '"\(.full_name) fork=\(.fork)"'`），或在双引号里写 `\$(...)`。本轮第一次踩了。
3. **站点 `version.json` 的 `history[]` 很长** —— 直接打印会把输出撑爆。按需用 `--jq` 过滤。
4. **`_release-notes-v4.0.5.md` 用 `web_fetch` 会返回 `application/octet-stream`** —— 不是文件缺失，是该路径没有正确 Content-Type，别据此判「文件不存在」。
5. **AlternativeTo / LibHunt 挡在 Cloudflare 后面** —— `web_fetch` 只能拿到「请稍候…」验证页 ⇒ 这类站点的收录状态**无法用工具核实**，只能人工浏览器确认。凡是据此得出的结论都要标注为未验证。
6. **`gh search code` 的语法** —— 多词 OR 要写成 `"A OR B"` 整体带引号；裸 `A OR B` 会被当成字面量，查不到东西。
