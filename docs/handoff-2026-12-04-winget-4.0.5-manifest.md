# 交接 · winget 4.0.5 清单补齐 + `check:winget` 由红转绿（2026-12-04）

> 本文自带全部结论与真值，接手者**不需要**回翻派工书或历史摘要。
> 盘上时钟：本文撰写时本地时间 **2026-12-03 12:1x（+08:00）**，UTC 2026-12-03 04:1x。
> 文件名沿用本链既有的 **2026-12-04** 命名约定（见台账行 448 的同类说明），不是笔误。
> 仓库根：`F:\soft\00selfmade\filemanager\sigma-file-manager`，远端 `kizemo/alpha-file-manager`。

---

## 一、本批做了什么（一句话）

`package.json` 已到 **4.0.5**，但 `docs/winget/manifests/` 最新只有 **3.23.0**，
导致 `npm run check:winget`（`node ./docs/winget/check-manifest.mjs`，缺省取 `package.json` 的 version）
**判红 EXIT=1 / 4 条 `missing file`**。本批以 3.23.0 四文件为模板补齐 **4.0.5** 四份清单，
该专项门禁**转绿 EXIT=0**，主门禁 `npm run check` 八道全绿。

**本批零产品代码改动、零界面改动、零对外动作。**

---

## 二、为什么选这个工作面（盘点结论，避免下一棒重做）

1. **台账 §6 的「纯代码、不依赖用户」项已清空**。
   `docs/open-items-2026-11-24.md` §5「已拍板不做」在行 124–134、§6「下批次建议顺序」在行 135–171，
   §6 原文明写「到此 §6 里『纯代码、不依赖用户』的项已全部清空」。
   剩余项全部卡用户侧：B-3/B-5/B-6 界面验收须用户在场解锁、W-4 360 误报复验、
   B-2 等用户提供阿里云盘 400 日志、本机 `rustup stable` 修复许可、版本号/CHANGELOG/云盘配额口径。
2. **「CHANGELOG 英文化」不是缺口，别另立批次**。
   旧 CJK 交接文档 §十二「CHANGELOG 仍为中文」**已过时**：`CHANGELOG.md` 现已全英文，
   且已有常设闸门 `scripts/verify-changelog-language.mjs`（2,151 B），
   其注释记着「实测事故（2026-12-04）：[3.10.1] 整段条目还留在中文」⇒ 当日已修完并挂进主门禁。
3. **对外英文面语言闸门无覆盖缺口**（探针实测，不是推断）。
   探针 `.superpowers/sdd/b98-probe.mjs`（4,051 B）/ 输出 `.superpowers/sdd/b98-probe.txt`：
   对外英文面 **44 个清单文件全部零中文**。
   `docs/winget/README.md` 有 **250 处中文**，但它是**内部中文工作文档、不对外投递** ⇒ 不算违规，本批不动。
4. **winget 落差是真实、本地可修、有现成门禁可验、不需任何对外授权的缺口**，
   且 `docs/verify-2026-12-04-publish-status-and-awesome-feedback.md` §10 第 4 条
   已把「补 4.0.5 清单」列为下一阶段建议。故选它。

---

## 三、落盘产物（4 个新文件，本批唯一的产品面改动）

目录：`docs/winget/manifests/k/kizemo/AlphaFileManager/4.0.5/`

| 文件 | 字节 | ManifestType |
|---|---|---|
| `kizemo.AlphaFileManager.yaml` | 292 | `version` |
| `kizemo.AlphaFileManager.installer.yaml` | 700 | `installer` |
| `kizemo.AlphaFileManager.locale.en-US.yaml` | 3,413 | `defaultLocale` |
| `kizemo.AlphaFileManager.locale.zh-CN.yaml` | 2,450 | `locale` |

模板来源：同名四文件在 `.../AlphaFileManager/3.23.0/`（en-US 52 行 / zh-CN 37 行，逐字结构照搬）。

相对模板的**全部**改动：

- `PackageVersion: 4.0.5`（四文件一致）
- `ReleaseDate: 2026-12-02`
- `InstallerUrl` → `https://github.com/kizemo/alpha-file-manager/releases/download/v4.0.5/Alpha_File_Manager_4.0.5_x64-setup.exe`
- `InstallerSha256: D9CD296127A465C0AD5D18E97B31CD547AD392DED92DB9CC13DD73ED7AB4F8C9`
- `ReleaseNotesUrl` → v4.0.5 的 release 页
- 两份 locale 的 `Description` 末段按 4.0.x / 3.24.x 的**真实变更**改写
  （事实来源：`CHANGELOG.md` 行 1–95，非编造）

其余字段（`PackageIdentifier: kizemo.AlphaFileManager`、`Publisher: kizemo`、
`ManifestVersion: 1.12.0`、`InstallerType: nullsoft`、`Scope: machine`、
`ProductCode: Alpha File Manager`、`UpgradeBehavior: install`、`ElevationRequirement: elevatesSelf`、
`DefaultInstallLocation: '%ProgramFiles%\Alpha File Manager'`、`DefaultLocale: en-US`、
Copyright / Tags / Documentations）**与 3.23.0 逐字一致**。

### 只补 4.0.5，不补 3.24.x / 4.0.1–4.0.4（口径，别下一棒又去补）

建档口径是「**只给真正投递过的版本建档**」（现状 69 tag / 14 个版本目录），
门禁也只校验 `package.json` 的当前版本。补中间版本属无意义膨胀。
**版本落差本身不是缺陷**；当时真正的问题是「上游投递停在 3.23.0」（见 §六；已由 §十二 闭合）。

---

## 四、红 → 绿 证据（可复现）

### 4.1 专项门禁 `check:winget`

```powershell
$repo='F:\soft\00selfmade\filemanager\sigma-file-manager'
$PSNativeCommandUseErrorActionPreference=$false
$o = node "$repo\docs\winget\check-manifest.mjs" 2>&1; $code=$LASTEXITCODE
$o | Set-Content -Path "$repo\.superpowers\sdd\b98-winget-gate.txt" -Encoding utf8
"GATE_EXIT=$code"
```

- **补之前**：`EXIT=1`，4 条 `missing file`（四个 4.0.5 文件全缺）。
- **补之后**：**`GATE_EXIT=0`**，13 行输出，落盘 `.superpowers/sdd/b98-winget-gate.txt`。
- **判绿有鉴别力的关键一行**（点名具体被测对象，不是空跑）：

  ```
  + installer: InstallerSha256 matches release\Alpha File Manager_4.0.5_x64-setup.exe (46966256 bytes)
  ```

  ⇒ sha256 校验**真的读到了那个 46,966,256 B 的安装包**并逐字节算过。

### 4.2 字节层独立探针（不信任门禁自证）

```
kizemo.AlphaFileManager.yaml                 bytes=292   bom=false crlf=false endsLF=true trailWS=false fffd=false
kizemo.AlphaFileManager.installer.yaml       bytes=700   bom=false crlf=false endsLF=true trailWS=false fffd=false
kizemo.AlphaFileManager.locale.en-US.yaml    bytes=3413  bom=false crlf=false endsLF=true trailWS=false fffd=false
kizemo.AlphaFileManager.locale.zh-CN.yaml    bytes=2450  bom=false crlf=false endsLF=true trailWS=false fffd=false
```

字节数与写入回执一致；无 BOM / 无 CRLF / 以 LF 结尾 / 无行尾空白 / 无 U+FFFD。

### 4.3 主门禁 `npm run check`（八道全绿）

链序（`package.json`）：
`ts` → `lint:check` → `test:unit:run` → `verify-changelog` → `verify:readme`
→ `verify:changelog-language` → `verify:commit-subject-language` → `verify:sandbox`

**`NPM_CHECK_EXIT=0`**，原始输出 `.superpowers/sdd/b98-npm-check.txt`（18,327 B，有效行 60）。逐道：

| 门禁 | 结果 |
|---|---|
| `vue-tsc --build` | 通过 |
| `eslint . --max-warnings 0` | 通过 |
| `stylelint "src/**/*.{css,vue}" --max-warnings 0` | 通过 |
| `test:unit:run` | **Test Files 380 passed (380) / Tests 4093 passed (4093)**，Duration 143.49s，vitest v4.1.10，cpus=20 maxWorkers=8 |
| `verify-changelog` | OK，应用版本 4.0.5 / CHANGELOG 条目 77 / 覆盖当前版本、顺序正确 |
| `verify:readme` | OK，README.md 语言切换条之外没有中文 |
| `verify:changelog-language` | OK，CHANGELOG.md 全文没有中文 |
| `verify:commit-subject-language` | OK，HEAD 全历史 + 待提交标题都没有中文 |
| `verify:sandbox` | 2 个扩展入口，20 条规则动态提取，`kizemo.focus-sync` / `kizemo.git` 均 **VALID (0 violations)** ⇒ OK |

**诚实差异登记**：台账上一条批次记的基线是 **380 files / 4092 tests**，本次实测 **4093**。
本批**没有新增任何测试**，且 `grep` 全仓 `*.test.*` / `*.spec.*` 对 `winget|manifests` **0 命中**
⇒ 这 +1 **不是本批造成的**，成因未查（超出本批范围）。
下一棒若要引用测试数，**以 4093 为当前盘上真值**，别照抄 4092。

### 4.4 `check:winget` 未接入 `npm run check`（现状，本批刻意不改）

`check:winget` 是独立脚本，**不在** `check` 链里 ⇒ 会出现「主门禁绿而它红」。
不接入的理由：该脚本要求本地 `release/` 存在对应安装包，
接入后会在**无构建产物的环境**（CI / 干净克隆）里误红。
是否常设化（例如加「产物存在才校验」的开关）留作建议，**本批不擅自改门禁链序**。

---

## 五、`check-manifest.mjs` 的全部判据（452 行 / 12,906 B，已读全）

- 目录 = `docs/winget/manifests/k/kizemo/AlphaFileManager/<version>`；
  version 取 `process.argv[2]`，缺省读 `package.json`.version。
- 常量：`PACKAGE_ID=kizemo.AlphaFileManager`、`PUBLISHER=kizemo`、`MANIFEST_VERSION=1.12.0`、
  `PRODUCT_CODE=Alpha File Manager`、`INSTALL_LOCATION=%ProgramFiles%\Alpha File Manager`、`TAG_LIMIT=16`。
- 字节层：无 UTF-8 BOM、无 CRLF、必须以换行结尾、无 U+FFFD、无行尾空白。
- 每文件 `PackageIdentifier` / `PackageVersion` / `ManifestVersion` 必须匹配；
  `ManifestType` 分别 = `version` / `installer` / `defaultLocale` / `locale`。
- `version.DefaultLocale` == `defaultLocale.PackageLocale`（en-US）；
  `locale.PackageLocale` 必须**不等于** defaultLocale。
- defaultLocale：`Publisher` 必须 = `kizemo`；`ShortDescription` 3..256；`Description` ≤10000；
  `Tags` ≤16、不重复、每条 1..40。
- `InstallerSha256` 必须 64 位**大写** hex，且与本地
  `release/Alpha File Manager_<v>_x64-setup.exe` 或 `release/local-builds/` 同名文件之一的
  **实际 sha256** 相等（按 sha 找命中者）。
- `InstallerUrl` 必须**逐字**等于
  `https://github.com/kizemo/alpha-file-manager/releases/download/v<v>/Alpha_File_Manager_<v>_x64-setup.exe`；
  `ReleaseDate` 匹配 `^\d{4}-\d{2}-\d{2}$`。

**该脚本自身两处弱点（本批只登记，未改）**：

1. `ok('all four files parse as YAML')` 与
   `ok('ShortDescription / Description / Tags within ...')` 在**文件全缺时照样输出**
   （空 texts 循环 no-op）⇒ 这两行**不能单独当判绿依据**，要看 `missing file` 与 sha 那行。
2. 头注释写 `check-manifest.cjs`，实际文件是 `.mjs`。**一行订正，下一棒可顺手做。**

---

## 六、对外投递现状（清单批次当时未做对外动作；PR 已于续批更新，见 §十二）

- ⚠️ **本条已被续批推翻，见 §十二**：用户随后当轮明确授权「更新上游PR到4.0.5」，
  PR **#467381 已更新到 4.0.5**，fork 分支 head = `0f1a306f9b65a02993169fa767d3dbaef036ffa0`。
  **投递 / 更新上游 PR 属对外动作，须用户当轮明确授权**（AGENTS.md 铁律）——该授权本轮已取得。
- `0PandaDEV/awesome-windows` 要求 **≥50 stars** 且明文拒 AI 生成 PR；
  本仓 **stars=4 / forks=0** ⇒ 暂不可投。
- AlternativeTo / LibHunt 被 Cloudflare 挡（只返回验证页）。
- 当前发布版本 **4.0.5**，GitHub Release 与 aiec 站点均已核对一致；
  `release/` 顶层官方 4.0.5 安装包**逐字节未动**。

---

## 七、诚实边界（本批没做的事，别当成做过了）

1. **没有装机实测、没有跑 `tauri build`**：本批零产品代码、零界面改动 ⇒ 不需要装机验收。
2. **没有升版号、没有打 tag、没有发 Release、没有改站点。**
3. ~~没有真的把 4.0.5 投给 winget 上游~~ ⇒ **已被续批推翻**：用户当轮授权后已把 PR #467381 更新到 4.0.5，见 §十二。
4. **没有验证「winget 客户端能按这份清单装上」**：清单批次只验证了格式与 sha/URL 一致性。
   续批已补做 **`winget validate --manifest`（只读校验）并通过**（winget v1.29.380，
   输出 `Manifest validation succeeded.`、`VALIDATE_EXIT=0`，见 §十二.3）；
   但 **`winget install --manifest` 的本地安装实测仍未做**——它会改动本机已装的
   Alpha File Manager，超出「更新上游 PR」的授权范围。**这仍是最大的未验证面。**
5. **ORPHAN `3.14.1` 只记录不修**：远端只有 `v3.14.0`（`git ls-remote --tags origin 'refs/tags/v3.14*'` 实测），
   该目录清单的 `InstallerUrl` 指向**死 URL**。属历史本地未投递产物，超出本批最小修复范围。
6. **测试数 4092→4093 的成因未查**（见 §4.3）。
7. **`docs/winget/README.md` 的 250 处中文未改**（内部中文文档，合规）。

---

## 八、写集纪律（本批严格遵守，下一棒照做）

工作区另有**接力链**的未提交改动，**不属本任务**：
`docs/relay/**`、`docs/AGENT-RELAY.md`、`docs/RELAY-*`、`docs/plan-relay.md`、`docs/relay.json`、`reports/**`。

- **严禁 `git add -A` / `git add .`**，必须逐路径 add。
- 本批探针 / 日志一律写 `.superpowers/sdd/`（被其内 `.gitignore` 的 `*` 忽略）⇒ 不入库、不污染接力链写集。
- 实测分离核对（`git status --porcelain -uall` 口径）：
  `DIRTY_TOTAL=244`、`MINE=4`（全在 4.0.5 目录）、`OTHER_TOTAL=240`、**`OTHER_NON_RELAY=0`**
  ⇒ 与接力链**完全可分离**。
- 接力链状态：`docs/relay.json` 的 `chain_id=relay-chain-20261201-151519`、
  `goal=batch93-97 upstream roadmap`、**`status=done`**、`current_stage=5`、`max_stages=5`、
  `blocked_on=[]`、`updated_at=2026-12-02T00:16:54`
  ⇒ **已完整收口，不是活跃并发会话**；那 240 项是遗留物，本批全程不碰。
  ⚠️ 历史摘要里「status=running / stage 5/9 / batch 88 / sessions=4 / notes=36」属**更早那条链**，
  已被盘上真值推翻，**不可引用**。

---

## 九、下一棒建议（按可执行性排序）

1. ~~（需用户授权）把 winget 上游 PR #467381 更新到 4.0.5~~ ⇒ **已完成，见 §十二**。
   接下来是**等待**：上游 Azure 校验流水线跑完 + **microsoft/winget-pkgs 版主（社区志愿者）审批**。
   两者都不在本地可控范围内；**不要**为了催审而重复发评论。
2. **（需用户授权/在场）本地 `winget install --manifest` 实测**，闭合 §七.4 的未验证面。
3. **（纯本地、无风险）顺手项**：`check-manifest.mjs` 头注释 `.cjs` → `.mjs`；
   给该脚本的两处「空集合照样 ok」弱点加 `texts.length === 4` 前置断言，让判绿更有鉴别力。
4. **（需用户拍板）是否把 `check:winget` 常设化**进主门禁（须先解决「无产物环境误红」）。
5. **（需用户决定）本机 `stable` Rust 工具链损坏**：1.97.1 编译炸数百条假错误、
   cargo 缓存 `file is not a database`（code 26），门禁只能借 **1.90.0**。
   是否允许 `rustup` 修复属**仓库外系统状态**，须用户决定（AGENTS.md §2.17）。
6. **仓库其余 OPEN 项仍卡用户侧，本批未碰**：
   阿里云盘 refresh 400 `InvalidParameter.ClientId`（B-2，需用户提供 `afm-aliyun-login.log`，
   写点 `src-tauri/src/remote/aliyun_auth.rs:880`）；B-5 需一次真实下载；
   B-6 需重新授权后三家网盘界面验收；云盘配额问卷 `ask_568ca9f9c963d964b59cdb27` 未答复；
   W-14 同分排序口径 / W-18 云盘目录递归检索 / W-17 其余 15 个外语包代笔翻译，均明文等用户拍板。

**不要重开的已决事项**：上一棒用户已拍板「重写历史」并执行完毕推送，本批不重开、不回退。
回退预案见 `docs/handoff-2026-12-04-cjk-commit-subject-rewrite-and-language-gate.md` §十，
仅在用户明确要求时执行；备份分支
`origin/archive/pre-cjk-subject-rewrite-2026-12-04` = `8469cc04daea5fa03509570d3423ff43af419100`。

---

## 十、本轮工具坑（实测，别再踩）

1. **`cd '<repo>'` 之后再用 `2>$null` 会被安全策略拦**：
   报 `Permission denied for bash: ... write/delete targets cannot be verified safely after a command working directory change.`
   ⇒ 用**绝对路径 + `git -C`**、去掉 `2>$null`；需要仓库 cwd 时用 node `spawnSync({cwd})`。
2. **`... | Measure-Object -Line` 在本环境输出为空行**（两次实测）⇒ 计数一律用 `@(...).Count`。
3. **`read` 台账尾部一次返回 30,454 B 且长行被截到 2000 字符** ⇒ 只取 3–4 行拿格式与最新批次号。
4. **PowerShell `Get-Content -Raw` / `Set-Content` 会读坏无 BOM 的 UTF-8 中文文件**
   ⇒ 批量改文件一律用 node 读写（写 yaml 尤其注意 LF / 无 BOM）。
5. `web_fetch` 抓 `github.com` / `raw.githubusercontent.com` **超时**；
   `api.github.com` / `gh api` / git 通道正常。
6. `gh --jq` 参数用双引号时 `$(...)` / `\(.fork)` 会被 PowerShell 当子表达式展开报错
   ⇒ 整个 `--jq` 用**单引号**。
7. PowerShell 单引号里反引号不转义：`git log --format='%H`t%s'` 失效 ⇒ 用 `%x09`；
   `for-each-ref` 用 `%09`。
8. `git filter-repo` 会 `reset --hard`，本仓有 240 项他人未提交改动
   ⇒ 改历史必须在 `git clone --no-hardlinks` 的独立干净克隆里做，再 `git update-ref` 同步；
   `--message-callback` 回调体必须含 `return message`。
9. `git status --porcelain` 未跟踪目录只算 1 行，跨轮比计数须同口径（统一 `-uall`）。
10. 本机 git 输出带 `/usr/bin/sh: warning: setlocale: LC_ALL ...` 噪声，忽略即可。
11. 项目 eslint 为 stroustrup 大括号 + `arrow-parens` as-needed。
12. `.superpowers/sdd` 下脚本须**纯 ASCII**；正在运行的 `.cmd` 不可编辑；
    后台构建不得走 stdout 管道。

---

## 十一、跨项目纪律（本批已遵守）

- **严禁读跨项目交接卡** `E:\Users\Duanyi\.minimax\.minimax\maintenance\task-state\LATEST.md`
  （属 PractiLog）。本批按用户长期偏好**跳过**它，只认本仓库 `docs/` 台账。
- 结论只写进本仓库 `docs/`；指针用相对仓库根或全路径写法。
- 判断「还有哪些没做完」**只认** `docs/open-items-2026-11-24.md`。
## 十二、续批 · 上游 PR #467381 已更新到 4.0.5（用户当轮授权；本节推翻 §六 / §七.3 / §九.1）

> **授权来源**：用户本轮原话「授权更新上游PR到4.0.5」。这就是 AGENTS.md 铁律要求的「当轮明确授权」。
> 授权范围**仅限更新该上游 PR**；**未**授权升版号 / 打 tag / 发 Release / 改站点 / 在本机安装软件。
> 本节自带全部真值，下一棒无需回翻对话或摘要。

### 12.1 裁决：原地更新，不另开 PR、不关旧 PR

写前只读核实（`gh api`，凭据来自本机已登录的 `gh` CLI，账号 **kizemo**，对话中不出现任何 token）：

- `repos/microsoft/winget-pkgs/pulls/467381`：`state=open`、`merged=false`、`user=kizemo`、
  `head_repo=kizemo/winget-pkgs`、`head_ref=new-package-kizemo-alphafilemanager-3.9.0`、
  `base_ref=master`、推送前 `head_sha=97dbe988e35661b28872204a23721fae172019cc`、
  `commits=20`、`changed_files=4`、`created_at=2026-11-01T02:18:33Z`、`mergeable_state=blocked`。
- 推送前标签 = **`Azure-Pipeline-Passed` / `Validation-Completed` / `New-Package`**。
  `New-Package` ⇒ 这是**首次提交**，包还没进 winget。
- `search/issues?q=repo:microsoft/winget-pkgs+is:pr+author:kizemo+is:open` ⇒ **total_count=1**，就是 467381。
- `pulls/467381/reviews?per_page=100` ⇒ **空**，无人工评审。
- 最近评论显示：11-26 曾因「more than one manifest」被 bot 判错、已由用户修掉；
  最后一条 bot 说 check-in policies require a moderator to approve PRs from the community
  ⇒ **自 11-26 起就在等版主审批**。

⇒ 正确姿势是**替换版本目录、保持恰好一个版本目录**。分支名里的 `3.9.0` 是历史遗留字符串，
**不影响内容**，刻意不改名（改 head 分支名会断开 PR）。

### 12.2 通道：GitHub Git Data API，不 clone

winget-pkgs 体量巨大，clone 既慢又可能污染 sigma 仓库写集。改用
**blobs → tree → commit → update ref** 四步，一次提交同时「删 4 个 3.23.0 文件 + 加 4 个 4.0.5 文件」，
`force=false`（快进，非强推）。脚本 `.superpowers/sdd/b99-winget-pr.mjs`（7,319 B，纯 ASCII，`check` / `push` 双模式）。

`check` 模式（只读）实测：`BASE_TREE=41a80a208c26d3229b633420b5c3b77a09fa463a`、
推送前 `HEAD_SUBJECT=Drop superseded 3.9.1 manifest in favour of 3.23.0`、
`BRANCH_VERSION_DIRS=["3.23.0"]`、`TO_DELETE=4`、`URL_MATCH=true`；
远端资产 `Alpha_File_Manager_4.0.5_x64-setup.exe` 的 `size=46966256`、
`digest=sha256:d9cd296127a465c0ad5d18e97b31cd547ad392ded92db9cc13dd73ed7ab4f8c9`、`state=uploaded`。

**落盘时从盘上重新回读的字节层真值**（不抄摘要）：

- `kizemo.AlphaFileManager.yaml` = **292 B**, sha256 `5b747c2a103e933fceaa77d30bf2ff022dd887d07904e2e17b7346e028d16384`
- `kizemo.AlphaFileManager.installer.yaml` = **700 B**, sha256 `d7c87216468473ec32657037793f7c4ad59ed789649c7c43d942015e1668f509`
- `kizemo.AlphaFileManager.locale.en-US.yaml` = **3413 B**, sha256 `54d55ae388b35e5b5602c70b465603ad7411748554238b9a6f6cfddf3af75bb1`
- `kizemo.AlphaFileManager.locale.zh-CN.yaml` = **2450 B**, sha256 `e99474aefa39edf9f08de306766eec05ac0390789bdc1c5300313e7b3845ae24`
- `release/Alpha File Manager_4.0.5_x64-setup.exe` = **46966256 B**, sha256 `D9CD296127A465C0AD5D18E97B31CD547AD392DED92DB9CC13DD73ED7AB4F8C9`

清单 `InstallerSha256` 与本地 exe 实际 sha **逐字相符**（脚本内断言，不符即抛）。

### 12.3 本地 `winget validate` 通过（只读，不安装）

- 本机 winget **可用**：`C:\Users\Duanyi\AppData\Local\Microsoft\WindowsApps\winget.exe`，
  **v1.29.380**；`Get-AppxPackage Microsoft.DesktopAppInstaller` ⇒ `1.29.379.0 Status=Ok`。
  ⇒ **推翻旧 PR 正文里「winget alias 未注册」的说法**。
- `winget validate --manifest <4.0.5 目录> --disable-interactivity` ⇒
  **`VALIDATE_EXIT=0`**、输出 **`Manifest validation succeeded.`**，
  日志落盘 `.superpowers/sdd/b99-winget-validate.txt`（不入库）。
- **刻意不跑 `winget install --manifest`**：它会改动本机已装的 Alpha File Manager，
  超出「更新上游 PR」的授权范围。PR checklist 的 install 项**保持未勾**并写明原因。

### 12.4 推送结果（`push` 模式，`PUSH_EXIT=0`）

| 对象 | sha |
| --- | --- |
| blob · installer | `01c4546dd6f62c5b06a27ab14993dbde895dcee9` |
| blob · locale.en-US | `247db03377a439d577e57749388dba82c1bf08df` |
| blob · locale.zh-CN | `d025532bcf1d244a8189eb7f3089a83165620078` |
| blob · version | `d8bb65743158305581725910a3290670ccc3ff61` |
| new tree | `25a7dcc6fcef1a146a67e710a50dd8b72d8abe76` |
| **new commit** | **`0f1a306f9b65a02993169fa767d3dbaef036ffa0`** |

`REF_NOW=0f1a306f9b65a02993169fa767d3dbaef036ffa0`（分支 `new-package-kizemo-alphafilemanager-3.9.0`）。
提交标题 `New package: kizemo.AlphaFileManager version 4.0.5`（英文，符合本仓提交标题语言闸门）。

**推送后独立回读上游**（`gh api`，非脚本自证）：
`state=open`、`merged=false`、`mergeable_state=blocked`、`head_sha=0f1a306f…`、
`commits=21`（20→21）、`changed_files=4`、`FILE_COUNT=4`，四个文件全部 `added` 且路径均为
`manifests/k/kizemo/AlphaFileManager/4.0.5/`；**3.23.0 四个文件已从 PR 消失**。

### 12.5 PR 正文与版主说明评论（同属「更新该 PR」授权范围）

写前发现**正文严重过时**：仍写 Version **3.9.0**、Installer `Alpha_File_Manager_3.9.0_x64-setup.exe`、
SHA `EC0EDA4D305A0CD2A4E1E002DDA045DF9D3BDFF0D31D1388AF010F81535FEB05`，
且自指「supersedes the earlier 3.5.1 pull request (#467381), which is closed in favour of this one」
（**自己引用自己**，明显错误）；checklist 的 validate / install 两项均未勾。

⇒ 一并订正。脚本 `.superpowers/sdd/b99-pr-body.mjs`（3,134 B，纯 ASCII）+
UTF-8 载荷 `.superpowers/sdd/b99-pr-body.md`（**4,825 B**，全英文，脚本内置 CJK 断言）。
执行结果 `BODY_SCRIPT_EXIT=0`：

- `BODY_BYTES=4825`、`TITLE_NOW=New package: kizemo.AlphaFileManager version 4.0.5`
- `BODY_HAS_405=true`、**`BODY_HAS_OLD_SHA=false`**、**`BODY_HAS_390=false`**（旧版本与旧 SHA 已彻底清除）
- 版主说明评论已发：**https://github.com/microsoft/winget-pkgs/pull/467381#issuecomment-7368107309**
  （内容：本次刷新到 4.0.5、仍恰好一个版本目录、SHA 与已发布资产 digest 相符、
  本地 validate 通过而 install 刻意未跑、正文已订正、安装包未签名、请版主有空时看一下）
- 新正文如实写明：**安装包未代码签名**（fork 无签名证书），若上游要求签名须发布方先解决。

### 12.6 上游校验流水线与标签真值（⚠️ 旧标签不可引用）

**采样时刻 `2026-12-03T04:58:42Z`（盘上时钟；本链文档命名沿用 2026-12-04 约定）。**
针对新 head `0f1a306f9b65a02993169fa767d3dbaef036ffa0` 的 `check-runs` 真值（`gh api repos/microsoft/winget-pkgs/commits/<sha>/check-runs`，只取编号项与 `license/cla`，其余为 skipped 的内部子步骤）：

| 检查项 | status | conclusion |
| --- | --- | --- |
| `license/cla` | completed | success |
| `01. Pull Request Validation` | completed | success |
| `02. Manifest Validation` | completed | success |
| `03. URLs Validation` | completed | success |
| `04. URL Domain Validation` | completed | success |
| `05. Manifest Policy Validation` | completed | success |
| `06. Catalog Content Verification` | completed | success |
| `07. Installers Scan` | in_progress | null |
| `08. Installation Validation` | queued | null |
| `09. Installer Metadata Validation` | queued | null |
| `10. Validation Completed` | queued | null |

PR 标签此刻只有 `New-Package`。**推送新提交后，旧的 `Azure-Pipeline-Passed` 与 `Validation-Completed` 已被上游清空**（那两个标签是针对 3.23.0 的旧 head，不能拿来当 4.0.5 的通过凭据）。

**因此本轮的诚实结论是：4.0.5 的清单已通过上游前六道校验（含 Manifest / URLs / Policy / Catalog），但安装包扫描、安装验证、元数据验证与总校验尚未跑完，`Azure-Pipeline-Passed` / `Validation-Completed` 尚未回来 ⇒ 不能声称「4.0.5 已通过上游全部校验」，更不能声称已合并。** `mergeable_state` 仍为 `blocked`，最终合并须 microsoft/winget-pkgs 版主（社区志愿者）审批，非本地可控。

下一棒复跑这一条即可拿到最新真值（不要引用本表的旧采样）：

```powershell
gh api 'repos/microsoft/winget-pkgs/commits/0f1a306f9b65a02993169fa767d3dbaef036ffa0/check-runs?per_page=100' --jq '.check_runs[] | select(.name | test("^[0-9][0-9]\\.|^license")) | .name + " | " + .status + " | " + (.conclusion // "null")'
gh api repos/microsoft/winget-pkgs/pulls/467381 --jq '.labels[].name'
```

### 12.7 诚实边界（续批没做的事）

1. **`winget install --manifest` 本地安装实测仍未做**（理由见 12.3）⇒ 最大未验证面未闭合。
2. **没有升版号、没有打 tag、没有发 Release、没有改站点、没有动 `release/` 顶层安装包**。
3. **没有合并 PR、也无法合并**：`mergeable_state=blocked`，最终须 microsoft/winget-pkgs
   **版主（社区志愿者）审批**，非本地可控。
4. **没有 clone winget-pkgs**，全程走 API；sigma 仓库写集未被污染。
5. 上一批登记的 **测试数 4092→4093 成因未查**、**ORPHAN `3.14.1` 死 URL**、
   **`check-manifest.mjs` 头注释 `.cjs` 与两处「空集合照样 ok」弱点** —— 续批**均未碰**，仍留下一棒。

### 12.8 复现命令（PowerShell 7；`--jq` 一律单引号）

```powershell
$repo='F:\soft\00selfmade\filemanager\sigma-file-manager'
gh api repos/microsoft/winget-pkgs/pulls/467381 --jq '{state,title,merged,mergeable_state,head_sha:.head.sha,changed_files,commits}'
gh api 'repos/microsoft/winget-pkgs/pulls/467381/files?per_page=100' --jq '.[] | .status + " " + .filename'
gh api repos/microsoft/winget-pkgs/pulls/467381 --jq '.labels[].name'
gh api 'repos/microsoft/winget-pkgs/commits/0f1a306f9b65a02993169fa767d3dbaef036ffa0/check-runs?per_page=100' --jq '.check_runs[] | .name + " | " + .status + " | " + (.conclusion // "null")'
$mdir="$repo\docs\winget\manifests\k\kizemo\AlphaFileManager\4.0.5"
winget validate --manifest $mdir --disable-interactivity
node "$repo\.superpowers\sdd\b99-winget-pr.mjs" check   # 只读；push 模式会真的写上游，须当轮授权
```

### 12.9 下一棒（续批之后）

1. **等待 + 回读**：流水线跑完后回读 `check-runs` 与 PR 标签；若判错，按 bot 给出的具体原因修清单再推。
   **不要**重复发催审评论。
2. **（需用户授权/在场）`winget install --manifest` 实测**，闭合 12.7.1。
3. 其余仍卡用户侧的 OPEN 项见 §九.3–§九.6，续批未碰。
