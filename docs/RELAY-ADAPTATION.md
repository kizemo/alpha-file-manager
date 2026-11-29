# RELAY-ADAPTATION.md —— 本项目接力裁决

> 通用协议见 `docs/AGENT-RELAY.md`（自包含、全部仓库相对路径）。
> 本文件是**本项目专属裁决**：优先级高于通用协议，低于 `AGENTS.md` 其余家规。
> 由 relay-port 安装器生成：§3/§4/§5 的取值由安装器**首次运行即自动探测**，或在托管 agent 提问后按
> `-AnswersFile` 直接落盘，本文件**不保留待填占位**。来源标成 `defaults` 时，起链前必须与用户确认。

## 1. 项目身份

- 项目名：sigma-file-manager
- 运行时：mcode
- 仓库根（绝对路径，反斜杠，用于 `session_create.workspace_dir`）：F:\soft\00selfmade\filemanager\sigma-file-manager
- 计划文档（仓库相对）：docs\plan-2026-11-27-batch73-candidates-23.md
- 本轮目标：批次 73
- 计划阶段数：6
- 安装日期：2026-11-27

## 2. 阶段拆分

1. scope inventory and acceptance criteria
2. implementation against the declared write set
3. verification, evidence and gate run
4. closeout, handoff and ledger writeback

> 每阶段的 acceptance 判据写进计划文档（`docs\plan-2026-11-27-batch72-large-result-set.md`）；接力链每一环都把计划文档当真源读。

## 3. 写集与并发检测（source: answers）

- 允许被 agent 修改的目录 / 文件（逐条列全，写死）：
  - `.signpath\`
  - `.superpowers\`
  - `docs\`
  - `e2e-webdriver\`
  - `extensions\`
  - `flatpak\`
  - `packages\`
  - `public\`
  - `scripts\`
  - `snap\`
  - `src\`
  - `src-shared\`
  - `src-tauri\`
- 禁止触碰（发布脚本、CI、签名、密钥、用户数据、门禁阈值）：
  - `.github\workflows\`
  - `**\.env*`
  - `**\*.key`
  - `**\*.pem`
  - `**\*.pfx`
  - `scripts\publish-*`
  - `scripts\release-*`
  - `scripts\deploy-*`
  - `scripts\sign-*`
  - `**\gate*.ps1`
  - `docs\relay\*.ps1`
  - `release\`
  - `release\local-builds\`
  - `src-tauri\target\`
- 并发检测口径（先跑什么命令，看到什么就停）：
  - `pwsh -NoProfile -ExecutionPolicy Bypass -File docs\relay\relay-lock.ps1 -Action status`
  - 退出码 4 或输出含 `LOCK_HELD` ⇒ 立刻停链回写 `blocked`，**不要抢锁**。

> `source=defaults` 表示本节三段是安装器的**探测值**，不是用户确认值：起链前必须按
> `docs/relay/adaptation-questions.md` 向用户逐项发问，拿到答案后用 `-AnswersFile` 重跑安装器。

## 4. 验收门禁（source: answers）

- 门禁命令：`npm run check`
- 判绿口径：**只认产物文件里的结论字段，不认管道末端的 `$LASTEXITCODE`**。当前口径：`Test Files`
- 核数口径：`git status --porcelain` 一律带 `--untracked-files=all`。
- 门禁脚本的阈值与白名单属**人工验收点**，agent 不得自行修改。

## 5. 模型与额度策略（source: answers）

- 首选：`minimax/MiniMax-M3`
- 日间回退：`custom_provider:provider-aa5659/auto`（08:00-19:00 Asia/Shanghai）
- 夜间回退：`custom_provider:provider-aa5659/deepseek-v4.1-flash-1017`（19:01-08:00 Asia/Shanghai）
- 上面两条 `custom_provider:provider-*` 是**本机 provider 注册 id**，属 device-specific, refill 项：换机器或换
  profile 必须重填，否则回退那一环会指向不存在的 provider，白烧一轮才暴露。`tool\scripts\install-relay.ps1`
  不会替你校验它（静态审计见 `tool\references\portability-audit-2026-11-25.md`）。
- `session_create` **没有** `effort` 字段，任何情况下都不传；同样禁传 `defer_first_turn` / `parent_session_id`。
- 建环即开跑（`turn.mode=activated`）：建环后立刻 `session get` 回读 `workspace_dir` / `effective_model` / `status` 三要素再登记。
- 判活看 `session messages` 末条 timestamp，**不看** `session get.updatedAt`。

## 6. 人工验收点（命中即停链写 blocked）

- git commit / push / tag / stash / checkout
- 发布 / 部署 / 分发产物
- 删除或覆盖用户数据
- 付费、配额、账号、权限
- 改用户级 hook / provider 配置
- 改门禁脚本阈值与白名单
- 与其它会话的写集冲突

## 7. 停链条件

- 全部验收判据成立且门禁绿 → `status=done`
- 命中人工验收点 → `status=blocked`（写明缺什么）
- `current_stage >= max_stages` → `status=blocked`
- 同一验收连续两次失败 → `status=blocked`
- 连续两阶段超出工具调用预算（单环 >40 次）→ `status=blocked`

## 8. 起链与交接

- 起链只能由**用户在本项目会话内**明确指令触发；启动器：`docs\relay\start-relay.ps1`。
- 激活包：`docs\relay\ACTIVATION-PROMPT.txt`（用户一句话即可起链）。
- 每环落盘：`docs\relay\stage-<N>-<短名>.md`，编号逐字续编，不新建跨项目指针。
- 台账：`docs\relay.json`，回写只许追加，回写前必须重读盘。

## 9. 运行时与起环方式（安装器自动填，装完核对）

- 运行时：`mcode`。**换运行时必须重装**（`-Force`）或手工改本节，否则家规块与本文件会各说各话。
- 起环方式：Start the next link with the built-in `session_create` tool: pass only `agent_name` / `title` / `workspace_dir` (backslash absolute path) / `model` / `content`; never pass `effort` / `defer_first_turn` / `parent_session_id`.
- 家规落点：`AGENTS.md`
  - `AGENTS.md`：Codex CLI / OpenClaw / MCode 原生读取。
  - `CLAUDE.md`：Claude Code 只在没有 `CLAUDE.md` 时才回退读 `AGENTS.md`；装了 `CLAUDE.md` 就会遮蔽 `AGENTS.md`，所以两种运行时都要写。
- 运行时约束（人工核对）：
  - `mcode`：起环用内置 `session_create` 工具；`workspace_dir` 必须反斜杠绝对路径。
  - `claude-code`：下一环是无头 `claude -p` 进程，子进程跑完即结束，靠 `relay-spawn.ps1` 再起下一环。
  - `codex`：下一环是无头 `codex exec` 进程，退出码即成败。
  - `openclaw`：下一环用 `sessions_spawn` 工具；**OpenClaw 只注入它 workspace 根目录的 `AGENTS.md`**，仓库不是 workspace 时必须先把家规块复制过去。
