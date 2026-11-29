# relay-port 缺陷报告（2026-11-27）

> **报告对象**：`relay-port` 接力装置（外部项目产出，非本仓源码）。
> **产生方式**：本项目（Alpha File Manager）在批次 73 接力链收口过程中，由**项目外监督会话人工核对盘上产物**后撰写，**不是接力链的产出**，也不经 `relay-ledger.ps1` 提交。
> **用途**：移交 relay-port 维护方修复。本仓只做记录，不改动装置代码。

---

## 0. 摘要

| 编号 | 标题 | 严重度 | 类型 |
| --- | --- | --- | --- |
| **R1** | `next_session_id` 无法清空，且失败是静默的（附：可把已归档会话登记成执行者） | **高** | 协议与实现不一致 |
| **R2** | `status=blocked` 的日志标签是 `WARN`，行为却是 `exit 3` 硬拒 | 中 | 可观测性反向 |
| **R3** | 闸门对 `set_status` 无 allowlist，除 `running` 外任意字符串直写 | 中高 | 校验缺口 |
| **R4** | 无悬空态检测（`current_stage` 指向不存在的 stage + `next_session_id` 指向已归档会话） | 中 | 能力缺失 |
| **R5** | spawn 驱动完全不读台账 `status`，`blocked` 时照常起下一环 | 中 | 校验缺口 |
| **R6** | （附注，低）本仓装置版本早于 B24，缺 `chain_id` / `host_project` / `initiator_session` | 低 | 版本陈旧，非缺陷 |

**修复优先建议**：R1 → R5 → R3 → R2 → R4。理由见 §3。

> **重要前提**：本报告给出的**行号与代码引文**取自本仓安装的那一份装置（指纹见 §5），该版本**早于 B24**。因此**不能断言 B24 是否已修**其中任何一条。请维护方**按代码引文而非行号**在 B24 基线上逐条核对；行号仅用于在同版本内快速定位。

---

## 1. 装置清单（本仓实际安装的版本）

| 文件 | 字节 | 行数 | 换行 / BOM |
| --- | --- | --- | --- |
| `docs\relay\start-relay.ps1` | 35,754 | 581 | LF / 无 BOM |
| `docs\relay\relay-ledger.ps1` | 19,826 | 421 | LF / 无 BOM |
| `docs\relay\relay-spawn.ps1` | 16,484 | 362 | LF / 无 BOM |
| `docs\relay\relay-lock.ps1` | 存在 | — | LF / 无 BOM |

台账 `docs\relay.json`：12,716 B / SHA256 `E78B45E66932B0597D67B0267BA25F36AEEEEEF94F3E0FEB53E80EEABFBFE1C4`，`status=blocked`、`current_stage=4`、`max_stages=6`。该台账**缺少** `chain_id` / `host_project` / `initiator_session` 三个键，其自身注释亦声明早于 B24（见 R6）。

---

## 2. 缺陷详情

### R1（高）`next_session_id` 无法清空，失败静默

**协议要求**（`start-relay.ps1:503`，工具运行时同一句在 `:513`）：

```text
If the chain must stop: commit status=blocked with what is missing through the ledger gate
(blocked_on_append plus set_status=blocked and an empty next_session_id), release the lock ...
```

即「停链时必须把 `next_session_id` 写空」。

**实现**（`relay-ledger.ps1:356-358`）：

```powershell
if ($null -ne $p.next_session_id -and -not [string]::IsNullOrWhiteSpace([string]$p.next_session_id)) {
  Set-NoteProp -Target $new -Name 'next_session_id' -Value ([string]$p.next_session_id)
}
```

空串满足 `$null -ne` 但**不满足** `-not IsNullOrWhiteSpace` ⇒ 整块被跳过。`next_session_id` 在 `$patchKeys` 允许列表内，因此**不报错、不告警、退出码 0**，台账原值原样保留。协议要求的动作在实现层**无法达成，且失败无声**。

**现网后果（本仓实例）**：`docs\relay.json:115` 的 `next_session_id` 仍指向 `mvs_d7ac457eaf5b43d7b679020246343887` —— 该会话已归档、且正是 2026-11-27T15:21:37 那次**越界重投**的实例。台账 `:124` 的 notes 自述：

> `next_session_id cannot be cleared through relay-ledger.ps1 because that key is only written when non-empty`

即装置自己记录了这条限制，但**没有把它变成协议的一部分**（停止规则仍要求写空）。

**二次伤害（更危险）**：`relay-ledger.ps1:288-298` 在做 `stage_done` 登记时，若 `stages[N].session_id` 为空，会**回落取 `$old.next_session_id`** 当作本环执行者：

```powershell
$sessionId = [string]$doneStage.session_id
$sessionSource = 'stage_field'
if ([string]::IsNullOrWhiteSpace($sessionId)) {
  $sessionId = [string]$old.next_session_id
  $sessionSource = 'ledger_next_session_id'
}
```

叠加 R1 ⇒ 一条 `blocked` 的链上，任意一环若未显式写自己的 `session_id`，就会把**已归档的死会话**登记进 `sessions[]`，审计链被静默污染（`LEDGER_SESSION_REGISTERED ... source=ledger_next_session_id` 只记来源，不判该会话是否可执行）。

**最小复现**

```powershell
# 夹具：复制 docs/relay.json 为临时台账
$sha = (Get-FileHash $tmp -Algorithm SHA256).Hash.ToLower()
'{"set_status":"blocked","next_session_id":""}' | Set-Content -Encoding utf8 -NoNewline $patch
pwsh -NoProfile -File docs/relay/relay-ledger.ps1 -Action commit -LedgerPath $tmp -ExpectSha256 $sha -Patch $patch
# 实际：exit 0；next_session_id 仍是原值；无 WARN / 无 LEDGER_FAIL
```

**期望**：`next_session_id` 显式给空串时应当**清空该键**（或新增 `clear_next_session_id: true` 语义），并在清空成功后输出一行可核对的回执。

**建议修法**：把 `:356` 的判断拆成两条路径——键**存在**即视为意图（空串 ⇒ 删除键或写 `null`），键**不存在**才跳过；同时把 `:292-298` 的回落加上前置条件（目标会话不得是已归档/已中断会话；`status=blocked` 时不走回落）。

---

### R2（中）`blocked` 的日志标签与行为相反

**位置**：`start-relay.ps1:264-273`，相邻两个分支：

```powershell
if ($ledger.status -eq 'done' -and [int]$ledger.current_stage -ge [int]$ledger.max_stages) {
  Say "FAIL reason=chain_exhausted current_stage=$($ledger.current_stage) max_stages=$($ledger.max_stages)"
  Say 'HINT=...'
  exit 3
}
if ($ledger.status -eq 'blocked') {
  Say "WARN reason=ledger_blocked blocked_on=$($ledger.blocked_on -join ',')"
  Say 'HINT=blocked chains need a human decision first; do not silently resume.'
  exit 3
}
```

**问题**：两个分支**同一个退出码 3（硬拒）**，但上一个打印 `FAIL`、下一个打印 `WARN`。按惯例 `WARN` 表示「继续但注意」，`exit 3` 表示「拒绝执行」。日志读者会得到**相反结论**。

**这是实测踩过的坑**：撰写本报告的一轮里，读日志的人（本会话）先据 `WARN` 判定「启动器对 blocked 只告警不硬拦、存在被误启动风险」，回读 `:272` 的 `exit 3` 后**结论完全翻转**——启动器本身是对的，是标签错了。

**期望**：`blocked` 分支改为 `FAIL reason=chain_blocked`（或至少 `STOP`），并可考虑与 `chain_exhausted` 区分退出码，便于脚本判读。

---

### R3（中高）闸门对 `set_status` 无 allowlist、无一致性校验

**位置**：`relay-ledger.ps1:348-352`：

```powershell
if ($null -ne $p.set_status) {
  $want = [string]$p.set_status
  if ($want -eq 'running') { Fail 'status_running_is_human_only' 'hint=AGENT-RELAY.md_only_a_human_starts_a_chain_use_done_or_blocked' }
  Set-NoteProp -Target $new -Name 'status' -Value $want
}
```

- **只拒 `running`**，其余任意字符串（含拼写错误如 `bloked`、`BlOcKeD`、`stoped`）**直写**。
- **无 allowlist**：合法集合至少应含 `pending` / `running` / `done` / `blocked`。
- **无与 `stages[]` / `current_stage` 的交叉校验**：`done` 可以在 0 个 stage 完成、`current_stage=0` 时被写入；`blocked` 可以在 `blocked_on` 为空时被写入（虽 `blocked_on_append` 有独立闸门，但 `set_status` 自身不校验）。

**后果不是理论风险**：`start-relay.ps1` 的判读只识别三种形态 —— `done` 且阶段耗尽（`:264`）、`blocked`（`:269`）、以及 `:262` 之前的一个 in_progress 分支；**其余任何值一律落进默认分支继续起环**。⇒ 一次拼写错误即可让「本应停下」的台账被当成「可以继续」。

**旁证**：`start-relay.ps1:235` 的 `auto_finalize` 直接写 `{"set_status":"done"}`：

```powershell
[IO.File]::WriteAllText($patchFile, '{"set_status":"done"}', [Text.UTF8Encoding]::new($false))
```

说明写 `done` 的一方**自己不做一致性判断**，把责任全推给闸门，而闸门当前也没做。

**建议修法**：`set_status` 加 allowlist 并做状态机校验 —— `done` 要求所有 `stages[].status` 均为 `done`（或 `current_stage >= max_stages`）；`blocked` 要求 `blocked_on` 非空；不满足则 `Fail 'status_inconsistent_*'` 并给 `hint`。

---

### R4（中）缺悬空态检测

**现状**：没有任何只读动作能回答「这台账是不是自相矛盾」。本仓实例同时具备三个悬空特征：

| 特征 | 实际值 | 应然 |
| --- | --- | --- |
| `current_stage` | `4` | 应存在 `stages[]` 中 `id=4` 的条目 |
| `stages[]` | 只有 `1..3`（全 `done`） | 与 `current_stage` 一致 |
| `next_session_id` | 指向已归档会话 | 指向可执行会话，或为空 |

三者**只能靠人读快照发现**（本仓是靠 `docs/relay/PARENT-STATUS.md` 的人工记录发现的），装置自身不报。

**建议**：新增只读 `-Action doctor`（不改台账、不取锁），输出结构化结论，例如

```text
DANGLING current_stage=4 stage_missing=4
DANGLING next_session_id=mvs_... reason=session_archived
DANGLING status=blocked blocked_on_present=true
```

并**非零退出**，便于 CI / 人工在一眼看出。这条是**新增能力**，不是修 bug，但对「链停下来以后没人知道停在哪」这一常见困境收益最高。

---

### R5（中）spawn 驱动不校验台账 `status`

**取证**：`relay-spawn.ps1`（362 行）全文检索 `blocked` / `running`，**仅命中 `:243-247` 一处注释**（讲锁的交接语义）：

```text
# --- 3. hand the lock over BEFORE the child starts -----------------------------
# Only claude-code can do this: its session id is known up front, so the lock can
# name the new owner before the new owner exists. ...
```

**没有任何一处读取台账 `status`**。⇒ `status=blocked` 时，spawn 驱动**照常起下一环**。

**为什么这条重要**：`AGENTS.md` agent relay 家规的核心约束是「`status` 改成 `running` 只有人能做」。R3 保证了闸门不放行 `running`，但**这条约束只在 `relay-ledger.ps1` 这条写路径上成立**；一旦链走 spawn 驱动（cli 运行时），下一环会被直接拉起，**根本不经过 status 判读**。这正是 2026-11-27T15:21:37 那次越界重投在**工具侧**的可乘之机——人不该重投，但工具也不拦。

**建议修法**：spawn 起子进程**之前**读一次台账（用 `relay-ledger.ps1 -Action status` 的机器可读输出或直读 JSON），`status -ne 'running'` 时打印 `FAIL reason=chain_not_running status=<v>` 并退出，不再 spawn。

---

### R6（附注，低）装置版本早于 B24

本仓装置的台账 schema **没有** `chain_id` / `host_project` / `initiator_session`，台账自身 notes 亦声明早于 B24。这不属缺陷，但会带来两个移交问题：

1. 本报告的行号可能对不上 B24 之后的重构版本（故请按**代码引文**核对）。
2. 需要维护方给一条**旧台账迁移路径**：已有 `docs/relay.json`（旧 schema、含 `blocked_on`、`next_session_id` 残留、`stages` 与 `current_stage` 悬空）如何升级到新 schema 而不破坏 append-only 审计链。特别是 R1 的死指针，升级脚本应当**能清空**它，否则新版本会继承同一个坑。

---

## 3. 交叉影响与建议修复顺序

```text
R1 ──清空能力缺失──┐
                   ├──> R4 悬空态本就存在，但 R1 让它无法自救
R1 ──回落取死指针──┘

R3 ──任意 status 可写──┐
                       ├──> R5 不读 status ⇒ 前面写什么都拦不住 spawn 路径
R5 ──spawn 不判 status─┘

R2 ──标签反向──> 只影响人读日志，不影响行为（可最后修，但成本最低）
```

1. **R1**：不修则「停链」这个动作在实现层做不到，其余改进都会继承死指针。
2. **R5**：不修则 status 的所有约束在 cli 运行时路径上形同虚设，是「越界重投」的唯一工具侧缺口。
3. **R3**：与 R5 配对，先把「合法状态集合」钉死，否则 R5 无从判读。
4. **R2**：改一行字符串，建议顺手带进同一批。
5. **R4**：新增能力，可独立排期；若 R1/R3 修好，doctor 的判别力会更高。

---

## 4. 本报告未覆盖 / 未验证

- **未在 B24 基线上复核**：本仓只有旧版装置，无 B24 副本可 diff（全盘检索 `start-relay.ps1` 仅命中本仓一份）。所有结论**基于代码引文**，请维护方按条核对。
- **未做端到端阻塞链复现**：完整复现需要人工把 `status` 改回 `running`（家规只允许人做），本会话未做，故 R1 的「二次伤害」路径（死会话被登记进 `sessions[]`）是**代码级推演**，未取得运行日志实证。
- **未实测 `codex` / `openclaw` 运行时**：本仓链只跑过 claude-code / 工具 两类运行时的分支判断，spawn 驱动的实际起环行为未在本机验证（R5 的结论来自**源码零命中**，不是运行观测）。
- **未修改装置任何文件**：`docs/relay/*` 本轮零改动，`docs/relay.json` 逐字节未动（SHA256 见 §5，可复核）。

---

## 5. 复现环境与指纹

- 平台：Windows 10.0.26300 x64，PowerShell 7.7.0。
- 装置根：`<repo>\docs\relay\`；台账：`<repo>\docs\relay.json`（未跟踪文件）。
- 台账 SHA256：`E78B45E66932B0597D67B0267BA25F36AEEEEEF94F3E0FEB53E80EEABFBFE1C4`，12,716 B。
- 锁：`docs\relay\.relay.lock` **不存在**（撰写时链已收口、无 owner）。
- 参考快照：`<repo>\docs\relay\PARENT-STATUS.md`（收口事实、越界重投留档、重开步骤）。该文件是**人工记录**，不是装置产出，引用它时请注意这一点。

---

## 6. 给维护方的三条具体请求

1. **按代码引文核对 B24 状态**：R1 的 `IsNullOrWhiteSpace` 守卫、R3 的 `-eq 'running'` 单点拒绝、R5 的「spawn 全文无 status 读取」三条，各自在新版里**存在 / 已修 / 语义已变**三选一，回执即可。
2. **给旧台账迁移方案**（R6）：存量 `relay.json` 含死指针与悬空 `current_stage`，升级路径需明确「清空 `next_session_id`」的合法入口。
3. **R2 的建议是顺手修**：一个字符串的成本，但不修会让每个接手的人重复同一次误判（本报告作者已经踩过一次）。