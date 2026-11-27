# 接力链 · 批次 73 · 父会话状态快照（已收口 · blocked）

- 快照时间：2026-11-27 15:26 +08:00
- 快照来源会话：`mvs_2eca2812a43d420a9e8885300acfed8d`（父会话 / 监控者，不持锁、不裸写台账）
- **链的当前状态：`docs\relay.json` 的 `status = blocked`（不是 `running`）⇒ 本链已按用户裁决收口，不再自转。**
- 本次快照动作：① 核对「台账 + session 链」两证据；② 发现链未自转而是**被收口**；③ 撤销一次越界的重投；④ 清理副作用；⑤ 不再监控自转。

---

## 一、装置（relay-port）安装结果（沿用 11:26 快照，未变）

- 安装器：`E:\Users\Duanyi\.minimax\.minimax\skills\relay-port\scripts\install-relay.ps1`
- 首次安装 `INSTALL_VERDICT=PASS`；带 `-AnswersFile` 重跑后 `ADAPTATION_STATUS=confirmed` / `ADAPTATION_SOURCE=answers` / `INSTALL_VERDICT=PASS` / exit 0。
- 装置产物（均在仓内）：`docs/AGENT-RELAY.md`（协议全文）、`docs/RELAY-SOP.md`、`docs/RELAY-ADAPTATION.md`、`docs/relay/start-relay.ps1`、`docs/relay/relay-lock.ps1`、`docs/relay/relay-ledger.ps1`、`docs/relay/relay-spawn.ps1`、`docs/relay/next-relay-prompt.txt`、`docs/relay/adaptation-answers.json`、`AGENTS.md` 托管块。
- **裁决来源**：用户三项问卷（写集 / 门禁 / 模型）始终未回 ⇒ 按装置探测默认值落地，`confirmed_by` 标注为「默认落地、可覆盖」。覆盖方式：编辑 `docs/relay/adaptation-answers.json` → 带 `-AnswersFile` 重跑安装器。

## 二、起环参数（已生效过一次）

```powershell
pwsh -NoProfile -ExecutionPolicy Bypass -File docs\relay\start-relay.ps1 `
  -Target "批次 73" -PlanDoc "docs\plan-2026-11-27-batch73-candidates-23.md" -MaxStages 6
```

- 计划真源：`docs/plan-2026-11-27-batch73-candidates-23.md`（**§3 只定义了 4 个阶段**；`-MaxStages 6` 是上限，不是职责清单 ⇒ 第 4 环完成后不应再起第 5/6 环）
- 台账真源：`docs/relay.json`；锁文件：`docs/relay/.relay.lock`（**已释放，文件不存在**）

## 三、链拓扑与最终进度（盘上回读，2026-11-27 15:25）

| 环 | 会话 | 阶段 | 结果 |
|---|---|---|---|
| 01 | `mvs_15c3adda39274d099b04bcf8108ea2de` | 1 scope inventory | **done**（`.superpowers/sdd/b73/b73-scope.md` 14,104 B sha16 `ea757c67501a0735`；doc `docs/relay/stage-1-inventory.md`） |
| 02 | `mvs_2ac903949ed54a168e3dbb5cf68a4e29` | 2 implementation（探针 + 跑批脚本） | **done**（`b73-probe.mjs` 32,965 B sha16 `386420A2151334D9`；`b73-run.ps1` 23,084 B sha16 `ABFD500F0E4AF1C6`；doc `docs/relay/stage-2-implementation.md` 11,997 B sha16 `40125979BFFB4EEF`）；收尾回执轮撞配额后带 `status=error` 归档 |
| 03 | `mvs_5b72f5a424a04bec8a763ba8b10893ab` | 3 verification（跑实验 C/D） | **done**（`b73-probe.mjs` 48,519 B sha16 `393413384FF373B2`；`b73-run.ps1` 24,760 B sha16 `8A1B65CF20572A34`；doc `docs/relay/stage-3-verification.md` 25,794 B sha16 `646E6BABECA96F6A`） |
| 04 | `mvs_d7ac457eaf5b43d7b679020246343887` | 4 closeout / handoff / ledger writeback | **未完成**：12:43:57 起链即死于 `status=error`（`已达到 Token Plan 用量上限 (2056)`，errorCode 42212），零产出、已归档；**阶段 4 的台账条目从未写入** |
| 04-r2 | `mvs_d8de4950f001439ab03cbae029aa24ce` | 同上（父会话越界重投，见 §六） | **已中断（aborted）+ 已归档**，全程只读、零写入、零台账改动 |

- 台账（盘上回读）：`docs/relay.json`，sha256 `E78B45E66932B0597D67B0267BA25F36AEEEEEF94F3E0FEB53E80EEABFBFE1C4`，**12,716 B**；`status=blocked` / `current_stage=4` / `max_stages=6` / `stages=3`（1..3 done，**无第 4 条**）/ `sessions=3` / `notes=8` / `ledger_docs=3` / `blocked_on=1`。
- `blocked_on[0]` = `stage_4_link_session_error session=mvs_d7ac457eaf5b43d7b679020246343887 status=error no_stage4_record_written chain_cannot_advance decision_needed=resume_stage4_or_close_chain … user_approved=close_as_blocked`。
- `notes` 末条（`blocked_closure 2026-11-27`）记录：根因是第 4 环实例带配额错误死掉；该台账早于 B24（无 `chain_id`/`host_project`/`initiator_session`）；`next_session_id` **无法经闸门清空**（该键只在非空时写入）⇒ 权威信号是 `status=blocked`，`next_session_id=mvs_d7ac457e…` 是**残留指针，须忽略**；`docs/relay.json` 未被 git 跟踪。

## 四、收口裁决与证据（链为何是 blocked）

- 15:16:48 用户在会话 `mvs_6405169d8e7e4630a15a3d7b177591f6`（workspace=agentask-relay）就那张「filemanager 链第 4 环 error 要怎么处置？」的卡片**逐字回复「收口为 blocked」**。
- 该会话据此走 `docs\relay\relay-ledger.ps1` 闸门提交：`LEDGER_COMMITED before=C75D26C7…C4C69BC after=E78B45E6…BFBFE1C4`，exit 0；独立回读的 sha256 与回执 `after` 逐字一致；`status=blocked`、`blocked_on` 1 条、`notes` 7→8、`current_stage` 不动。
- 提交时刻：台账 `updated_at = 2026-11-27T15:18:35+08:00`。
- 该会话同时报出两处自纠：① 写前 `notes` 实为 7 条；② `blocked_on` 文本里的 `recorded=15:20` 比真实写入时间超前约 2 分钟（台账只追加，未为此掩盖）。
- **父会话 15:17:22 收到的「继续监控并接管批次 73 链」指令与该收口裁决来自不同窗口、相差 34 秒**；链的真源（台账）为准 ⇒ 以「收口为 blocked」为准。

## 五、监控口径（沿用 + 本次实测结论）

- **两证据判活**：`docs/relay.json` 的 `status`/`current_stage` **且** session 链上 `createdBySessionId` 有下一环 —— **两个证据齐**才算链在走；单看一边会误判。
- 本次实测：台账停在 `current_stage=4`；session 链上第 3 环的 `createdBySessionId` 指向第 4 环 `mvs_d7ac…`，但**第 4 环是 error 态、全链没有第 5 环** ⇒ 链**没有自转**，而是断在第 4 环。
- `maintenance/task-state/LATEST.md` 是 agent 级共享文件（任意会话 Stop Hook 都会覆写），**不可作为链进度依据**；`docs/relay.json` + session 链才是。
- 父会话**不代起链**（起环权归项目内会话）；本链已收口，父会话只保留「核对两证据 + 命中人工验收点时接手处理」的职责。

## 六、2026-11-27 15:17~15:26 父会话的越界与纠正（如实留档）

1. **15:17:22 读到的是过期快照**：`status=running`、`current_stage=4`、`notes=7`、无 `blocked_on`；**收口提交发生在 15:18:35**，比这次读取晚约 1 分钟。
2. **15:21:37 越界重投**：据该旧快照创建了第 4 环替代实例 `mvs_d8de4950f001439ab03cbae029aa24ce`（模型 `custom_provider:provider-aa5659/deepseek-v4.1-flash-1017`，因 `minimax/MiniMax-M3` 当天两次撞 42212 配额上限），并 `relay-lock.ps1 -Action adopt -SessionId … -Stage 4` 把锁转给它 —— **违反了协议 §1「`status != running` ⇒ 不得开新会话」**。
3. **15:2x 发现台账已被收口**（`status=blocked` + `user_approved=close_as_blocked`）⇒ 立即 `session_interrupt` 该实例（`outcome=aborted`）。
4. **该实例零副作用**：全程只读（`stage-3-verification.md` / `RELAY-ADAPTATION.md` / `relay-ledger.ps1` / `AGENT-RELAY.md` / `handoff-*.md` / `open-items-*.md`），未写任何文件、未碰台账、未动 `docs\relay\`；`.superpowers/sdd/b73` 48 个文件全为第 2/3 环产物。
5. **锁已清**：`relay-lock.ps1 -Action release` → `LOCK_RELEASED holder=mvs_d8de4950f001439ab03cbae029aa24ce`；回读 `docs\relay\.relay.lock` **不存在**。
6. **台账零改动**：父会话未做任何台账写入；盘上 sha256 仍 `E78B45E6…BFBFE1C4` / 12,716 B，与收口提交后的哈希逐字一致。
7. **教训（可复用）**：跨会话改同一个项目的台账时，**旧快照比"证据不足"更危险** —— 读到 `running` 之后到动手之间可能有另一个窗口提交了 `blocked`。接手前应**再回读一次台账并比对 sha256**（或直接问用户该链是否已被裁决），而不是信任会话开头读到的状态。

## 七、仍未验证 / 仍待人工拍板（链收口后的残留）

- **W-19 残留②「渲染进程 CDP 回包停摆」仍未定位**：第 3 环实验 C/D 两候选均 **INCONCLUSIVE**（C-good=扫描未被状态通道观测到；C-bad=渲染进程侧读不到 `is_committing`，后端 outcome=Failed/indexed=0；D-good/D-bad 均未破 RED 阈值，D-bad 30,000 直接子项、虚拟列表 visibleRows=23）。门禁绿（Test Files 343 passed；Tests 3692 passed；Duration 167.25s）。**只有「成因已知」才允许写闭合，本批不得闭合。**
- **第 4 环职责已由项目外监督会话人工补写完成（只写 `docs/`，未碰 `relay.json`）**：`docs\handoff-2026-11-22-batch38-onedrive-readonly.md` §四十九 在 L6213，14 小节（其中 §14「收口后补正」为本轮二次盘上回读所加，止于文件末 L6311）；`docs/open-items-2026-11-24.md` 批次 73 主行在 L425，其前 L424 是同日期「批次 73 收口补正」行（登记未编号缺陷）；W-19 主行（L120）尾部已追加批次 73 段。**台账（`docs/relay.json`）仍无第 4 阶段条目** —— 因为本链 `status=blocked`，会话提交 `running`/阶段追加会被闸门判死，这是**故意留白**，不是遗漏。
- **两处产品口径未拍板（只记录、不在本批修）**：①「结果限制 N 条」实际渲染约 2N 条（`src/stores/runtime/global-search.ts:386-394,425-431,468-487`）；② 后端**不**把 limit 夹到 500 ⇒ W-13「服务端硬上限 500」旧结论需订正。
- **`%TEMP%` 下的 `relay-*` 夹具目录未删**（约 43 个 / 13.5 MB，另 `relay-port-selftest` 证据根须保留）：沙箱恢复站通道只认工作区内目标，跨到 `%TEMP%` 被拒 ⇒ 需用户自行在终端执行。
- **本仓 `docs\relay\start-relay.ps1` 是 35,754 B 的旧版（早于 B24）**。旧记录写「对 `status=blocked` 只 `WARN` 不硬拒（`:269-271`）」——**该断语已作废**：回读脚本原文，`:269` 判 `status -eq 'blocked'`、`:270-271` 打 `WARN`/`HINT`，紧接着 `:272` 就是 `exit 3`，即 **blocked 实为硬拒，只有日志标签错，标签与行为相反**（见 `docs\bugreport-2026-11-27-relay-port.md` R2）。`chain_already_running` 硬闸同样要求 `status=running` ⇒ **在换用 B24 版脚本前，不要在本仓跑这个启动器**，但理由要改成「装置版本落后」而不是「它会放行 blocked」：R1 `next_session_id` 清不空且静默（回落取死指针）、R3 `set_status` 无 allowlist、R4 缺悬空态检测、R5 spawn 不读 status、R6 装置早于 B24。
- **门禁绿线 `maxRafGap<200ms` 需重标定**：批次 73 的 d-good（10 条目小目录）`601.7 ms` 比 d-bad（30,000 条目）`368.2 ms` **更差 1.6 倍**，而两者 `p95ReplyLag` 仅 12 / 7 ms、`entriesMatch=true` ⇒ 该阈值在本机无鉴别力，不重标定则后续每一批都会稳定得到 `between_thresholds`。
- **新登记一条未编号缺陷（批次 74 须先编号 + 单变量复现）**：全局搜索在 commit 阶段读不到自己刚写的 staging `.fieldnorm`（`FileDoesNotExist`），扫描跑满 73.7 s、分段写入 6 万条后整次作废（`last_scan_outcome=failed`、`indexed_item_count=0`、`index_is_valid=false`）。装置侧已排除（`b73-run.ps1` 全文无 `staging`、四样本独立 root）。成因未定，**属产品侧 commit 路径**，详见 handoff §四十九 §14。
- **git 写操作是人工验收点**：HEAD 仍 `ea275b57`，本轮改动全部未提交（脏文件 11 项）。

## 八、若将来要重开本链（按协议的唯一正确路径）

1. **只有人能把 `status` 改回 `running`**：闸门 `set_status` 只接受 `idle`/`awaiting_user`/`blocked`/`done`，会话提交 `running` 会被判死 ⇒ 需人工改 `docs/relay.json`（或升级到 B24 闸门后再议）。
2. 起新环：`session_create` 必须显式传 `workspace_dir=F:\soft\00selfmade\filemanager\sigma-file-manager`（反斜杠绝对路径），模型用 `custom_provider:provider-aa5659/deepseek-v4.1-flash-1017`（**`minimax/MiniMax-M3` 当天已两次撞 42212 配额上限**）；`session_create` **无 effort 字段，永不传**。
3. 新环第 4 阶段台账回写**必须两次独立 commit**：① `append_stage`（`id=4`、`title=...`、`session_id=` 本环会话 ID 本身）⇒ ② `stage_done=4` + `stage_fields` + `notes_append` + `ledger_docs_append`。**`append_stage` 里必须显式写自己的 session_id**：闸门登记会话流水时先取 `stages[N].session_id`，取不到才退回 `next_session_id`（那会误登记成已死的 `mvs_d7ac…`）。
4. 闸门 `-Patch` 参数收的是**纯 ASCII JSON 文件的路径**，不是内联 JSON（脚本 `:224-225` 会 `Test-Path` 校验）—— 补丁先落文件再 DryRun。
5. 第 4 阶段完成、stages 1..4 全 done 后 ⇒ `set_status=done` 收尾（**不要**再起第 5/6 环，计划 §3 只有 4 个阶段）。
6. 命中人工验收点（git 写操作/发版/删改用户数据/改门禁阈值/改用户级 hook 或 provider 配置/付费账号决策）⇒ 立即写 `blocked` + `blocked_on_append`，不得自接力。

## 九、父会话监控口径（收口后仍然有效）

- 链已 `blocked` ⇒ **不做自转监控**，不代起链，不裸写台账。
- 若用户后续要恢复本链：按 §八 执行；恢复前**必须再回读台账 sha256 并与用户确认裁决**，不要凭旧快照动作。
- 本仓所有结论只写进本仓 `docs\`；不读、不引用其它项目的交接卡（如 `maintenance/task-state/LATEST.md`）。
