# 交接文档 · GitHub 仓库页「文件列表」第二列中文的根因、历史改写与常设闸门

- 日期：2026-12-04
- 仓库：`kizemo/alpha-file-manager`（本地 `F:\soft\00selfmade\filemanager\sigma-file-manager`）
- 触发人：用户（2026-12-04）
- 状态：**已完成并推送**（main = `5e17053a157e2395f9cf925788987e51d393a2b7`）

---

## 一、用户诉求（原文要点）

1. 在项目 GitHub 仓库首页的「文件列表」**第二列**又看到中文，要求改成英文；
2. 把「英文版 README 文档严禁出现中文」写进项目文档，后续严格遵守。

## 二、根因（一句话）

**GitHub 仓库页「文件列表」的第二列不是 README 正文的表格，而是每个路径「最后一次 commit 的标题（subject）」。**
全历史共有 **18 条中文提交标题**落在**最近 34 个提交**内，其中 3 条恰好是根目录文件的最后一次提交 —— `.gitignore`、`eslint.config.ts`、`vitest.config.ts` —— 于是首页根目录渲染出中文（用户看到的「两处中文」即其中之二）。
README 正文当时是干净的（`npm run verify:readme` 通过），所以「去改 README 表格」是**错的方向**，改了也会被下一次提交标题覆盖。

## 三、诊断方法与证据

| 判据 | 方法 | 结果 |
| --- | --- | --- |
| 第二列的取值来源 | GitHub API `repos/kizemo/alpha-file-manager/commits?path=<p>&per_page=1` 返回的 sha/subject 与本地 `git log -1 -- <p>` 逐字比对 | `matches: true` ⇒ 第二列 = 该路径最后一次 commit 的 subject |
| 历史里有多少中文标题 | 一次取齐的 node 探针（`git log --format=%H%x09%s` 全量 + CJK 正则） | 1967 commits / **18 条 CJK subject** / 全部落在最近 34 个提交内 |
| 首页渲染了多少中文行 | 脚本按 GitHub 文件列表结构枚举根目录 + 二级目录 + 文件行 | 根目录 **3 行**（`.gitignore` / `eslint.config.ts` / `vitest.config.ts`），其余目录行全是英文；子目录另有 214 行 |
| README 正文有没有中文 | `npm run verify:readme` | OK（语言切换条除外） |

探针留在 `.superpowers/sdd/cjk-facts.mjs`（一次取齐：提交数 / CJK 数 / 受影响路径 / tag 范围 / upstream 合并基线 / open PR / GitHub API 交叉核对）与 `.superpowers/sdd/cjk-file-list-scan.ps1`（渲染层扫描）。
**注意**：`.superpowers/sdd/` 被 `.superpowers/sdd/.gitignore` 的 `*` 忽略，**不入库**；本文件正文已自带全部结论数据，不依赖这两个脚本。

## 四、方案与用户拍板

用户当轮在问卷中**明确拍板「重写历史」**（不是追加提交、不是只修首页 3 行）：

- 18 条中文提交标题改写为英文；
- 重指 6 个已发布 tag（`v3.24.3` / `v4.0.1` / `v4.0.2` / `v4.0.3` / `v4.0.4` / `v4.0.5`）；
- force-push 到 GitHub。

执行方式（避免污染工作区）：在**独立临时克隆** `.superpowers/sdd/rewrite-clone`（`git clone --no-hardlinks` 自本仓）里用 `git filter-repo --message-callback` 改写，**改完再以 `git update-ref` 同步本地仓**。原因：filter-repo 会 `reset --hard`，而本仓工作区有接力链的 240 项未提交改动，直接在本仓跑必被拒且会毁掉别人在做的活。

回退保险：改写前的 tip 已先推 origin 分支 **`archive/pre-cjk-subject-rewrite-2026-12-04` = `8469cc04daea5fa03509570d3423ff43af419100`**。

## 五、改写结果（新旧 SHA 对照）

### 5.1 分支

| 对象 | SHA |
| --- | --- |
| 改写前 main tip | `8469cc04daea5fa03509570d3423ff43af419100` |
| 改写后 main tip（历史改写落地） | `d08d867b29b6573defd8bf22f2b7646b6c5ca008`（forced update） |
| 再叠加「常设闸门」提交 | `5e17053a157e2395f9cf925788987e51d393a2b7`（fast-forward push） |
| 回退备份分支 | `origin/archive/pre-cjk-subject-rewrite-2026-12-04` → `8469cc04daea5fa03509570d3423ff43af419100` |

改写**共 34 个提交**（含被 CJK 标题 commit 及其后续祖先链上的重写），**文件内容逐字节不变**（`git diff --stat <old> <new>` 为空）。

### 5.2 tag（6 个，全部 forced update）

| tag | 改写前 | 改写后 | 类型 |
| --- | --- | --- | --- |
| `v3.24.3` | `0c904e30d59937fd4bc5857e045dfcad40705272` | `60a91657ce3fd7292ded2635ee7e9c34711247f6` | 轻量 tag（SHA 即 commit） |
| `v4.0.1` | `5429ae2864c396984f42a7c3e2261d1c3a2c85db` | `d4043baf09b5c90273e42812c38830e1c16b231b` | 轻量 tag |
| `v4.0.2` | `64c3befc970990c94f65cef89d4814728583003f` | `810b4b3bb7641e4ebe8f6bed724be98aec107f8c` | 轻量 tag |
| `v4.0.3` | tag obj `aed954889e34c5560c38b8b4836ff330a4b4acf5` → commit `4c4b864d6e03e26a5edc3847fa983955ffdb1965` | tag obj `61315df67f1bac78cb4b86e90af50797fcde7bba` → commit `e87be1c23fea715e29d7f3520dda3715a61422e4` | 附注 tag（tagger / message 保留） |
| `v4.0.4` | `b00aa016af33815df0c6c0d6e3c52e67800424ce` | `40e97858f54340f7256de68f1964e37f380283e1` | 轻量 tag |
| `v4.0.5` | tag obj `c46b3400a640e2cd04acd35147b7c5721bdeeac8` → commit `f3a42c3e5491ab51a12c536d64c48e0eaa7042da` | tag obj `ec8b91bb76d4ede3e894f333a8a872c6d9cafcc9` → commit `48c4c0863413af452a6d1ce31f57b02fc0b402de` | 附注 tag（tagger / message 保留） |

### 5.3 18 条标题改写全表（旧标题 → 新标题）

| # | 旧 SHA | 旧标题 | 新标题 |
| --- | --- | --- | --- |
| 1 | `1ed53af5` | `docs(handoff): 补记夹具归档与可恢复删源结果（§9.7/§9.8）` | `docs(handoff): record the fixture archive and recoverable source removal results (sections 9.7/9.8)` |
| 2 | `92694b2b` | `docs(handoff): 回填 §9.1-§9.8（局域网扫描显示计算机名称）` | `docs(handoff): backfill sections 9.1-9.8 (LAN scan shows the computer name)` |
| 3 | `1c6c3f58` | `chore(lint): eslint/vitest 忽略名单补 fixtures-archive/**` | `chore(lint): add fixtures-archive/** to the eslint/vitest ignore lists` |
| 4 | `4716d7f9` | `feat(lan-share): 扫描结果改显示计算机名称，不再显示「仅主机」` | `feat(lan-share): show the computer name in scan results instead of 'host only'` |
| 5 | `6741359c` | `docs(release): 回填 4.0.1 handoff——afm-* 归档核对表与可恢复删源结果` | `docs(release): backfill the 4.0.1 handoff with the afm-* archive checklist and recoverable source removal results` |
| 6 | `5429ae28` | `release: 同步两个子 crate 的版本号到 4.0.1` | `release: sync the version numbers of the two sub-crates to 4.0.1` |
| 7 | `0c49edd5` | `release: 4.0.1（局域网共享扫描 + 自动盘符 NUL 修复；版本号同步 + changelog + handoff + 真机截图 + fixtures-archive gitignore）` | `release: 4.0.1 (LAN share scan + automatic drive letter NUL fix; version sync + changelog + handoff + real-machine screenshot + fixtures-archive gitignore)` |
| 8 | `a7119016` | `fix(network-drive): 自动分配盘符的 WNet 本地名补 NUL 结尾，修复挂载报「找不到网络名」` | `fix(network-drive): terminate the WNet local name with NUL for automatic drive letter assignment to fix the 'network name not found' mount error` |
| 9 | `711b1a6e` | `feat(network-drive): 「添加网络驱动器」支持局域网扫描，点选条目自动填写服务器/共享名` | `feat(network-drive): add LAN scanning to 'add network drive' and auto-fill the server and share name from the selected entry` |
| 10 | `351c7d13` | `docs(release): 补记 release/README 重算结果与重算脚本锚点缺陷` | `docs(release): record the release/README recompute results and the recompute script anchor defect` |
| 11 | `f84d1e39` | `docs(release): 回填 3.24.3 发版记录与交接台账` | `docs(release): backfill the 3.24.3 release record and the handoff ledger` |
| 12 | `0c904e30` | `release: 同步两个子 crate 的版本号到 3.24.3` | `release: sync the version numbers of the two sub-crates to 3.24.3` |
| 13 | `149d4353` | `release: 3.24.3（三缺陷修复 + 真机点验记录 + 交接文档）` | `release: 3.24.3 (three bug fixes + real-machine verification records + handoff document)` |
| 14 | `912afc58` | `fix(user-reported-3-bugs): 修复快捷方式定位、大目录删除性能、非 zip 解压根菜单` | `fix(user-reported-3-bugs): fix shortcut resolution, large-directory delete performance, and the root menu for non-zip archives` |
| 15 | `21b49058` | `feat(b84-b92): 接力链 9/9 移植成果并通过全量门禁` | `feat(b84-b92): port the 9/9 relay chain results and pass the full gate suite` |
| 16 | `13291b1f` | `feat(b74-b83): 批次 74-83 移植成果与过程台账` | `feat(b74-b83): port the batch 74-83 results and the process ledger` |
| 17 | `d788adf5` | `docs(b73): 补正 C-bad 真实根因与 D 档判据鉴别力，登记一条未编号缺陷` | `docs(b73): correct the true root cause of C-bad and the discriminating power of the tier-D criterion, and register one unnumbered defect` |
| 18 | `ea275b57` | `docs(b71): 判死残留②的截图通路与输入注入两条成因` | `docs(b71): diagnose the two causes of residual issue 2 (screenshot path and input injection)` |

> 英文标题由 agent 拟定（保留 conventional-commit 前缀、保留版本号与关键专名）。用户未逐条审阅措辞；若不满意，可按上表重跑一次同款改写流程（§十一第 2 条给了可复用命令）。

## 六、常设闸门（防止复发）

新增 `scripts/verify-commit-subject-language.mjs`：

- 扫 `HEAD` **全历史**的 commit subject，命中 CJK 即 `exit 1`；
- 同时扫暂存区 `.git/COMMIT_EDITMSG`（**待提交标题**），所以「还没提交就写中文标题」也会当场拦下；
- `LEGACY` 放行名单**已清空**（那 18 个旧 SHA 改写后已不在历史里）⇒ 现在是最严格状态，任何新中文标题都判红；
- 已并入 `npm run check`，链序：`ts` → `lint:check` → `test:unit:run` → `verify-changelog` → `verify:readme` → `verify:changelog-language` → **`verify:commit-subject-language`** → `verify:sandbox`。

规则落点（`AGENTS.md`）：

- **§0.2 文档节**：原条目扩写为「英文版 `README.md` 与一切对外英文文档严禁出现中文」；**新增一条**「GitHub 仓库页『文件列表』第二列严禁出现中文 ⇒ 提交信息标题必须英文」，并指向 `npm run verify:commit-subject-language`；
- **§0.3 验证装置地图**：新增 `verify:readme` / `verify:changelog-language` / `verify:commit-subject-language` 三行，并把 `npm run check` 行的闸门链补全。

## 七、影响边界（这次动了什么、没动什么）

**动了**：`main` 历史（34 个提交的 subject）、6 个已发布 tag 的指向、AGENTS.md 规则、`package.json` 闸门链、新增 1 个脚本。

**没动**：任何**文件内容**（`git diff --stat` 为空）；作者 / 提交者身份与日期；附注 tag 的 tagger 与 message；版本号与 CHANGELOG；发布产物；upstream 合并基线（仍 `0f7232764cb1b2f33d10389bf2ad37bd40f967ef`，mergeBaseDist 1965 / upstreamDist 1456 / mergeCommits 45）；`origin` 无 open PR。

**未做**：未升版号、未发新 Release、未打包 exe、未改 README 正文（当时无中文，唯一豁免是语言切换条的「中文」二字）；**接力链的 240 项未提交改动一律未提交、未混入**（本任务提交逐路径精确 `git add`，只含 3 个文件）。

## 八、已验证 / 推断 / 未验证

**已验证（盘上 / 线上回读）**

1. 改写后本地全历史 **CJK subject = 0 条**，受影响路径 **0 条**（探针 `totalCommits=1968 / cjkCommitCount=0 / affectedCount=0 / rootAffected=[] / tagsInRewriteRange=[] / errors=[]`）；
2. **GitHub 渲染层终检**：`ROOT ROWS WITH CJK: 0 of 50`，二级目录 0 行，文件行 0 行；
3. GitHub API 交叉核对：`.gitignore` → `release: 4.0.1 (LAN share scan + automatic drive letter NUL fix; …)`；`eslint.config.ts` / `vitest.config.ts` → `chore(lint): add fixtures-archive/** to the eslint/vitest ignore lists`；
4. `npm run check` **全绿、退出码 0**：`ts` + `lint:check` + **380 files / 4092 tests passed** + `verify-changelog` + `verify:readme` + `verify:changelog-language` + `verify:commit-subject-language`（`OK HEAD 全历史 + 待提交标题都没有中文。`）+ `verify:sandbox`（`RESULT: VALID (0 violations / 20 patterns)`）；
5. `git ls-remote origin` 回读：main = `5e17053a…`，6 个 tag = §5.2 新值；备份分支 = `8469cc04…`；
6. 本地仓 `HEAD` = `origin/main` = `5e17053a…`（fast-forward，无分叉）。

**推断（未直接观测，但有强证据）**

- 「第二列 = 最后一次 commit 的 subject」是由 GitHub API 返回值与本地 `git log -1 -- <path>` 逐字一致**推断**的机制，不是读过 GitHub 官方文档；
- 用户所说的「两处中文」本轮命中 3 个根目录行（`.gitignore` / `eslint.config.ts` / `vitest.config.ts`），**多出的那一行**是否也在用户视野内属推断。

**未验证**

- 未做真机安装验收（本任务不涉及程序行为，代码内容逐字节未变）；
- 未在 GitHub 网页上肉眼截图留证（用的是 API + 结构化扫描两条通道）；
- 18 条英文标题的**措辞风格**未经用户审阅；
- 上游（Sigma File Manager）后续若再 force-push，合并基线可能再次前移（与本任务无关，但合并时需注意）。

## 九、证据路径

| 内容 | 路径 / 命令 |
| --- | --- |
| 本交接文档 | `docs/handoff-2026-12-04-cjk-commit-subject-rewrite-and-language-gate.md` |
| 台账条目 | `docs/open-items-2026-11-24.md` 末行（2026-12-04） |
| 规则落点 | `AGENTS.md` §0.2 文档节、§0.3 验证装置地图 |
| 新闸门脚本 | `scripts/verify-commit-subject-language.mjs` |
| 闸门接线 | `package.json`（`scripts.verify:commit-subject-language` + `scripts.check`） |
| 事实探针（不入库） | `.superpowers/sdd/cjk-facts.mjs`、`.superpowers/sdd/cjk-file-list-scan.ps1` |
| 改写映射表（不入库） | `.superpowers/sdd/cjk-subject-rewrite.json`（本文件 §5.3 已收录全表） |
| filter-repo 回调体（不入库） | `.superpowers/sdd/filter-callback.py` |

回读命令：

```powershell
# 门禁
node .\scripts\verify-commit-subject-language.mjs

# 线上渲染层
gh api "repos/kizemo/alpha-file-manager/commits?path=.gitignore&per_page=1" --jq '.[0] | .sha + " :: " + (.commit.message | split("\n")[0])'

# 新旧 SHA 对照
git ls-remote origin refs/heads/main refs/tags/v3.24.3 refs/tags/v4.0.1 refs/tags/v4.0.2 refs/tags/v4.0.3 refs/tags/v4.0.4 refs/tags/v4.0.5
```

## 十、回退预案（若用户改主意要撤回改写）

```powershell
git push --force-with-lease="refs/heads/main:<当前 main sha>" origin 8469cc04daea5fa03509570d3423ff43af419100:refs/heads/main
# 6 个 tag 同样 force 指回 §5.2 的旧值
```

回退会**再次作废**所有基于旧 SHA 的 clone / PR 引用，且 18 条中文标题会重新出现在首页第二列 —— 只在用户明确要求时执行。

## 十一、本轮踩的坑（勿重试）

1. **filter-repo `--message-callback` 传文件路径是允许的，但回调体必须有 `return message`**，否则报 `--message-callback should have a return statement`。
2. **PowerShell 单引号里反引号不转义**：`git log --format='%H`t%s'` 会把 `` `t `` 当字面量 ⇒ 用 `%x09`；`for-each-ref` 用 `%09`（不是 `%x09`）。
3. **改历史必须在干净仓 + 独立克隆里做**：filter-repo 会 `reset --hard`，本仓有 240 项他人在做的未提交改动。
4. **`git status --porcelain` 的未跟踪目录只算 1 行**，跨轮比较计数会「莫名其妙变少」——要比就比同一口径（本轮：243 → 提交后 122，接力链 240 项）。
5. **PowerShell 的 `Get-Content -Raw` / `Set-Content` 会读坏无 BOM 的 UTF-8 中文文件** ⇒ 批量改文件一律用 node 脚本读写。
6. **`web_fetch` 抓 github.com / raw.githubusercontent.com 超时**；`api.github.com` / `gh api` / git 通道正常。
7. 本机 git 输出会带 `/usr/bin/sh: warning: setlocale: LC_ALL ...` 噪声，忽略即可。
8. 项目 eslint 规则为 stroustrup 大括号 + `arrow-parens` as-needed，新脚本要照此写（首版就吃了 3 处）。

## 十二、下一阶段建议

1. **常规**：任何提交前跑 `npm run check`（已含新闸门）；若闸门拦下中文标题，改英文即可，不要用 `LEGACY` 名单开洞。
2. **可选收尾**：`v4.0.3` / `v4.0.5` 两个附注 tag 的 tagger 时间戳沿用改写前，无需处理；但若日后要重新发版，**先跑新闸门**再打 tag（tag 名本身不是提交标题，但 tag 所指 commit 的标题会被渲染）。
3. **与上游**：upstream merge base 仍是 `0f723276…`；若要合入上游最新改动，合并前先跑 `npm run check`，并注意工作区里接力链的 240 项未提交改动**不要**随手 `git add -A`。
