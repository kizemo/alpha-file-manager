# 接力链起环记录 —— 批次 84–92（2026-11-28）

本文件是「批次 84–92 上游引入」接力链的起环事实快照，供后续任何会话（人或 agent）快速核对链的身份、进度与口径。
所有数值均为当场从盘上回读，非从摘要转抄。

## 1. 链身份

| 项 | 值 |
|---|---|
| 目标 | `batch84-92 upstream port`（计划文档 §8 的 84→92 共 9 批） |
| 计划文档（唯一真源） | `docs\plan-2026-11-28-batch83-upstream-inventory.md`（35060 B） |
| 项目裁决 | `docs\RELAY-ADAPTATION.md`（写集 / 门禁 / 模型策略 / 人工验收点 / 停链条件） |
| 通用协议 | `docs\AGENT-RELAY.md` |
| 家规 | `AGENTS.md`（§「自动接力（Relay）—— 硬规则」行 1129–1151） |
| 运行时 | `mcode`（下一环用内置 `session_create` 起，不用 `sessions_spawn`） |
| 台账 | `docs\relay.json`，sha256 `FAE18F3055232DA26A896C2CD8BDC4EF0E2DC215D070185A1CA768C7E4329359` |
| 台账状态 | `status=running`，`current_stage=1`，`max_stages=9`，`stages=0`，`sessions=0`，`notes=0` |
| 锁 | `docs\relay\.relay.lock`，`holder=mvs_943352f199e14bf2b8f82e2c5e8b302b`，`stage=1`，`ttl_s=1800` |
| 环 prompt | `docs\relay\next-relay-prompt.txt`（7317 B，含 CONTEXT 段；CONTEXT 源文件 `docs\relay\chain-context.md`） |
| 第一环 | session `mvs_943352f199e14bf2b8f82e2c5e8b302b`，title `relay-01of09-batch84`，cwd `F:\soft\00selfmade\filemanager\sigma-file-manager`，model `minimax/MiniMax-M3`，turn 已激活 |
| 侧栏项目 | `project_id=2565`，name `sigma-file-manager` = 仓库根（本次**显式登记**，此前侧栏无该行；不新建第二个项目） |

## 2. 旧台账为什么归档（不是删除）

批次 73 链已按用户明确授权收口为 `blocked`（死因：Token Plan 42212 配额，第 4 环无台账记录）。
启动器对 `status=blocked` 一律 `FAIL reason=chain_blocked`（退出码 3），不允许静默续跑；其 HINT 给出的合法出路是「归档旧台账后另起新链」。

- 归档件：`docs\relay\archive\relay-2026-11-27-batch73-blocked.json`
- 字节数 12716，sha256 `E78B45E66932B0597D67B0267BA25F36AEEEEEF94F3E0FEB53E80EEABFBFE1C4`（与归档前盘上完全一致，逐字节未改）
- 处置方式：先复制留证，再用可恢复删除移除原文件（`rm --`），随后由启动器自举新台账
- 台账写入仍只走 `docs\relay\relay-ledger.ps1` 闸门，未裸写 `docs\relay.json`

## 3. 阶段表（9 环，每环一阶段）

| 环 | 标题 | 内容 |
|---|---|---|
| 01 | batch84 | #658 归档解压不压平 + #659 反斜杠路径 |
| 02 | batch85 | #577 信息面板可见性 + #652 预览自动加载闸门 + #575 `~` 展开 |
| 03 | batch86 | #654 扩展侧栏页沙箱 |
| 04 | batch87 | #580 仅大小写变更的重命名 |
| 05 | batch88 | #649 停止重复重扫 + 批次 82 状态覆盖修复 |
| 06 | batch89 | #662 通用文件操作撤销 + `f5834c2b` 通知显示路径 |
| 07 | batch90 | #660 设置 / 工作区损坏恢复 |
| 08 | batch91 | #579 / #650 / #653 目录大小三件套 |
| 09 | batch92 | #578 默认终端 + `34ca059c` |

阶段号一律以台账 `current_stage` 为准；prompt 里的「relay stage 1」是模板默认文案。

## 4. 判定与验收口径（各环共用）

- **落地判定唯一工具**：`node scripts\audit-upstream-port.mjs`。双口径：≥90% 已落地 / 60–90% 需人工 / <60% 真落后；code-only 为第二口径。禁用 `git cherry`，禁用 GitHub compare 文件数。
- **真机验收**：只认 `npm run tauri:build` 打包产物；`tauri dev` 的界面结论作废。
- **Rust 工具链**：钉 `1.90.0-x86_64-pc-windows-msvc`；cargo 不在 PATH，按 `.superpowers\sdd\b63-build.cmd` 注入 vcvars64 + rustup 路径。
- **中间产物**：落 `.\superpowers\sdd\<batchN>\`（实为 `.superpowers\sdd\<batchN>\`）；对话只留路径 + 结论。
- **破坏性靶子**：自造夹具，不落 `%TEMP%`（会被 ignore 规则剪掉，命中恒 0）；判据需鉴别力（好样本 + 坏样本各跑一次），0 命中不算生效证据。

## 5. 已知边界与风险（诚实登记）

1. **仓内装置是旧版**：仓内 `docs\relay\relay-ledger.ps1` 只有 `status`/`commit` 两个动作、`relay-lock.ps1` 只有 5 个动作（无 `prespawn`/`verify`/`stop-mark`/`gate-status`），而全局 skill 已到 B37（含 B24 宿主项目、B25 交接闸门、B31 nonce、B32 台账兼容解析、B33 目标确认轮）。本次**未重装装置**：重装会覆盖 `AGENTS.md` 的接力家规块并重写 `docs\RELAY-ADAPTATION.md` 的 §3/§4/§5，风险高于收益。代价是：交接靠 `adopt` 转交锁（无一次性 permit / 无停止哨兵），台账阶段键只按 `id` 匹配（新台账由启动器自举，键形自洽，可正常关闭阶段）。
2. **工作树未提交**：仓内已有 **43 项未提交改动**（批次 74–82 累积）。git 写操作属人工验收点，链内不得 commit / push / tag。
3. **批次 88 与 #660 同源但已拆开**：批次 82 的状态覆盖按 #660 思路单独修（写入前校验 / 原子写 / 保留失败证据），将来做 #660 不返工。
4. **#660 不能照搬上游修法**：AFM 的设置 / 工作区由 `@tauri-apps/plugin-store` 的 `LazyStore` 落盘，必须按插件存储形态重做（备份时机 / 命名 / 合法性判据 / 恢复提示），并先造坏档夹具、好坏样本各跑一次。
5. **#578（含批次 92）引入任意命令执行面**：必须自做输入校验 / 白名单 / 参数转义（Windows `%`、引号、文件夹占位符注入），不能照抄上游；依赖 #575（批次 85）先行。
6. **#654 沙箱的 URL 白/黑名单**：按 AFM 实际扩展来源重定，不照抄上游。
7. **#580 属前后端大联动**（3–5 天，需设计期），排在批次 87；**#579/#650/#653 目录大小三件套体量最大**（1–2 周），排最后（批次 91）。
8. **上游判定窗口**：39 个上游 commit 的双口径表为准；plan §4 的 10 个「不引入」commit 保持不引入。

## 6. 停链条件（命中即写 `status=blocked`，不起新会话）

git commit / push / tag / stash / checkout、发布或分发产物、删除或覆盖用户数据、改用户级 hook 或 provider 配置、
付费 / 配额 / 账号决策、验收判据自相矛盾、写集冲突、同一验收连续失败两次、连续两环超出工具调用预算。

## 7. 本次工具坑

- 安全策略拦截 `Move-Item -Force`（判为不可验证的递归删除）：改为「`Copy-Item` 留证 + `rm --` 可恢复删除」。
- PowerShell 双引号串里 `$(...)` 内嵌带括号的正则会解析失败（`缺少右括号`），导致整段脚本不执行：核对命令改用 `-SimpleMatch` 且正则不含括号。
- 仓内旧 kit 与全局 skill 版本不一致是事实，不是推断：以 `docs\relay\relay-ledger.ps1 -Action` 的 ValidateSet 与 `docs\relay\relay-lock.ps1` 的动作数为准。
