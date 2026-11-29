# 批次 73 · 阶段 2 实施结论文档（implementation）

- 阶段：2 / 6（本环收尾后 `current_stage` 由 2 推进到 3）
- 本环会话：`mvs_2ac903949ed54a168e3dbb5cf68a4e29`
- 日期：2026-11-27
- 上一环产物：`docs/relay/stage-1-inventory.md`（阶段 1 盘点与口径）
- 计划真源：`docs/plan-2026-11-27-batch73-candidates-23.md`
- 协议：`docs/AGENT-RELAY.md`；项目适配：`docs/RELAY-ADAPTATION.md`

## 一、本阶段目标与边界

**目标**：产出「实验 C（全局搜索 commit 窗口）」与「实验 D（单目录病态条目数）」两套可执行装置 —— 一个 CDP 探针 + 一个跑批脚本，并亲自跑出阶段内证据（语法校验、自检、夹具与计划实跑）。

**本阶段不做（属阶段 3）**：

- 不跑实验 C/D 的真机采样（本阶段一次真机 CDP 采样都没有跑过）
- 不改产品代码：`src\` 与 `src-tauri\` 零改动
- 不打 release 包、不升版本号、不发版、调试包不进 `release\`
- 不跑门禁 `npm run check`

**写集**：`.superpowers\sdd\b73\` 与 `docs\relay\`。

## 二、交付物

| 文件 | 字节 | sha16 | 说明 |
| --- | --- | --- | --- |
| `.superpowers/sdd/b73/b73-probe.mjs` | 32,965 | `386420A2151334D9` | CDP 探针，纯 ASCII；`--self-test` 自带好/坏/中间/空窗口四档判据自检 |
| `.superpowers/sdd/b73/b73-run.ps1` | 23,084 | `ABFD500F0E4AF1C6` | 跑批脚本，纯 ASCII；动作 `selftest` / `plan` / `fixture` / `build` / `run-c` / `run-d` / `cleanup` / `all` |
| `.superpowers/sdd/b73/b73-plan.json` | 1,969 | `3462AC105C3BC7C8` | 冻结口径：三档样本 + 红绿阈值 + 禁忌清单 |
| `.superpowers/sdd/b73/b73-fixture.json` | 302 | `4EE3811EB2C41BA6` | 夹具实测条目数快照 |
| `.superpowers/sdd/b73/b73-stage2-run.log` | 1,788 | `79BBD1AD94B0B22C` | 本阶段三条命令的原始输出 |

## 三、阶段 1 三项裁决的执行结果

### 裁决 1：构建形态 = 路径 B（debug 构建 + `SFM_E2E_DATA_DIR` 隔离）

- **落地方式**：`b73-run.ps1 -Action build` 走 `npx tauri build --debug --no-bundle`，产物只在 `src-tauri\target\debug\alpha-file-manager.exe`；**不调用 `npm run tauri:build`**（该 pipeline 末尾 `publish-bundle-to-release.mjs` 会写 `release\`）。
- **为什么必须 debug**：`src-tauri\src\app_dirs.rs:18-24` 的 `SFM_E2E_DATA_DIR` 常量与覆盖逻辑都在 `#[cfg(debug_assertions)]` 下，release 构建会把覆盖整个编译掉。
- **隔离是否真的兜住索引**：`app_dirs.rs:97-110` 把 `AppDir::Data` 重定向到 `<root>\data`；`global_search\index.rs:94` 的索引目录是 `base_dir.join("global-search")`，而 `scan.rs:882-885` 的 `base_dir = crate::app_dirs::app_data_dir(&app)` ⇒ **全局搜索索引落在隔离根内**，不碰用户真实索引。
- **隔离生效的硬证据**：`app_dirs.rs:194` 在隔离模式下写标记文件 `<root>\sfm-e2e-isolated-data-dir.json`；脚本在每次实验启动后强制检查该文件存在，缺失即判「应用未被隔离」并中止，绝不继续采样。
- **每个样本独立隔离根**：commit 窗口只在**全量扫描分支**产生（`scan.rs:1122` 开、`:601-605` 关），第二次扫描会退化成增量而不产生窗口 ⇒ `Start-IsolatedApp` 每次先删干净隔离根再启动。

### 裁决 2：坏样本 = 自造夹具三档（已造完并实测）

| 档 | 路径 | 实测条目数 | 角色 |
| --- | --- | --- | --- |
| 好样本（对照） | `C:\Users\Duanyi\afm-b73-fixture\small` | **200** | 必须判绿 |
| 大档（自然目录） | `C:\Windows\WinSxS\Manifests` | **36,961** | 中间档 |
| 坏档（自造） | `C:\Users\Duanyi\afm-b73-fixture\bad` | **60,000** | 必须判红 |

- 坏档结构 = 200 个子目录 × 299 个文件 = 60,000 个条目（200 + 59,800），精确对齐 `--expect-entries 60000`。
- **两处口径纠偏（阶段 1 的 294 / 576 是浅层计数，实测递归后不成立）**：
  - `F:\b183\boost` 递归实为 **16,965** 条目，不是 294 ⇒ 偏大，不适合当"好样本"，对照档改为夹具内自造的小目录（200 条目）。
  - `C:\evid\node_modules` 递归 36,786，但**根本不能用**：`ignore.rs:27` 的内建忽略项含 `/node_modules`，而 `matches_plain_ignored_path`（`ignore.rs:137-143`）对 `/` 开头的模式做 `path.contains(".../")` 或 `ends_with` ⇒ 整棵子树被剪掉，命中恒为 0。
- 夹具**不落 `%TEMP%`**：`ignore.rs:32` 含 `/AppData/Local/Temp`，落在那儿会被整棵剪掉（阶段 1 已记录的老坑）。
- 对照档/坏档都落在 `C:\Users\Duanyi\afm-b73-fixture\`，路径段不含 `/target`、`/.git`、`/node_modules`，不会被内建忽略规则剪掉。

### 裁决 3：CDP 调试包（脚本内 on → build → off → 盘上回读）

- `b73-run.ps1 -Action build` 顺序固定：`node .superpowers/sdd/b45/patch-cdp.cjs on` → **盘上回读** `src-tauri\tauri.conf.json` 必须命中 `remote-debugging-port=45777`（命中不了直接 exit 2）→ 编译 → `patch-cdp.cjs off` → **再次盘上回读**，`additionalBrowserArgs` / `remote-debugging` 的正则命中数必须为 0（不是 0 则 exit 3）。
- 调试包只落 `src-tauri\target\debug\`，脚本额外统计 `release\` 下 30 分钟内被改写的文件数并打印出来（`release_recent_writes`），供下一环核对"调试包没进 release"。

## 四、已验证 / 推断 / 未验证

### 已验证（本机实测，有命令与输出）

1. `node --check .superpowers/sdd/b73/b73-probe.mjs` ⇒ exit 0。
2. `node .superpowers/sdd/b73/b73-probe.mjs --self-test` ⇒ `ok=true`，6 项检查全绿（ASCII 纯度 / 百分位 / 好样本→GREEN / 坏样本→RED / 中间样本→INCONCLUSIVE / 空窗口→INCONCLUSIVE）。**判据有鉴别力**：0 命中不会被当成生效证据，空窗口判 INCONCLUSIVE 而不是判死。
3. `pwsh -File .superpowers/sdd/b73/b73-run.ps1 -Action selftest` ⇒ `B73_SELFTEST_OK`（0 fails），探针与脚本自身 ASCII 纯度均为 0 个非 ASCII 字节。
4. `pwsh -File .superpowers/sdd/b73/b73-run.ps1 -Action fixture` ⇒ `B73_FIXTURE_OK`，实测 `bad_entries=60000 / control_entries=200 / large_entries=36961`。
5. `pwsh -File .superpowers/sdd/b73/b73-run.ps1 -Action plan` ⇒ `B73_PLAN_OK`，三档与阈值已冻结进 `b73-plan.json`。
6. `src-tauri\tauri.conf.json` 当前是回滚态：`additionalBrowserArgs` / `remote-debugging` **0 命中**（本环没有动过它）。

### 推断（源码级证据成立，但本阶段未真机跑）

1. 路径 B 兜得住用户真实索引：见「裁决 1」的源码链（`app_dirs.rs` → `index.rs:94` → `scan.rs:882-885`）。
2. 隔离标记文件 `<root>\sfm-e2e-isolated-data-dir.json` 会在 debug 构建下生成（`app_dirs.rs:194`）。
3. commit 窗口只有全量分支产生 ⇒ 独立隔离根能保证实验 C 的窗口存在（`scan.rs:1122` / `:601-605` / `:669` / `:1266`）。
4. `drive_roots` 传普通目录（非盘根）应当保留：`index_watcher.rs:365` 只剔除可移动盘根，未对普通目录做过滤。**未实测**。
5. debug 构建下 `SFM_E2E_DATA_DIR` 会经 `CreateProcess` 继承到子进程（脚本先设 `$env:SFM_E2E_DATA_DIR` 再启动，`lpEnvironment=NULL` 走继承）。**未实测**，阶段 3 以隔离标记文件作为实证。

### 未验证（阶段 3 的活）

1. 真机 CDP 采样**一次都还没跑过** —— 实验 C/D 的所有数字都还没有。
2. commit 窗口的真实时长、窗口内 `cancel` 无效的实测（`scan.rs:741`）。
3. 实验 D：单目录 60,000 条目时文件浏览器列表的渲染延迟（口径必须双记 `data-virtual-total-rows` 与 `data-virtual-visible-rows`）。
4. debug 包能否编译成功（Rust release/debug 编译在本机未跑过）。
5. 沙箱启动器在 debug 产物上的行为（`b58-launch-cdp-sandbox.ps1` 硬编码 release 路径，本脚本是自己写的 debug 版）。
6. `scan_depth` 的精确语义（探针用 16，且触发扫描时**不 await** `global_search_start_scan`，改用 `window.__b73scan` 记 pending/resolved/rejected，采样不中断）。

## 五、证据路径

- 探针：`.superpowers/sdd/b73/b73-probe.mjs`
- 跑批脚本：`.superpowers/sdd/b73/b73-run.ps1`
- 冻结口径：`.superpowers/sdd/b73/b73-plan.json`
- 夹具快照：`.superpowers/sdd/b73/b73-fixture.json`
- 本阶段原始输出：`.superpowers/sdd/b73/b73-stage2-run.log`、`b73-selftest.log`、`b73-check.log`
- 夹具实体：`C:\Users\Duanyi\afm-b73-fixture\small`（200）、`C:\Users\Duanyi\afm-b73-fixture\bad`（60,000）
- 隔离根（阶段 3 运行时才生成）：`C:\Users\Duanyi\afm-b73-isolated\c-*`、`d-*`

## 六、本轮踩的坑（对下一环有用）

1. **阶段 1 的目录计数是浅层的**：`F:\b183\boost` 标 294、递归实为 16,965；`C:\evid\node_modules` 标 576、递归实为 36,786 且被内建忽略规则整棵剪掉。**目录普查必须递归数，否则对照样本会选错。**
2. **对照样本不能直接用 `node_modules`**：`ignore.rs:137-143` 的 `ends_with` 分支意味着路径末段是 `/node_modules` 就整棵跳过。
3. **`npm run tauri:build` 不能用于调试包**：它末尾的 `publish-bundle-to-release.mjs` 会写 `release\`。调试包必须走 `tauri build --debug --no-bundle`。
4. **bash 工具里带 `cd` 的命令会被本地安全策略拦**（"write/delete targets cannot be verified safely after a command working directory change"）；直接用工作目录相对路径即可。本机 shell 实为 PowerShell（`$?` 渲染成 `True`），写脚本时按 pwsh 语法来。
5. **写批脚本时"有返回值的函数里混 Write-Output"会污染返回管道**：本脚本 `Say()` 用 `Write-Host`（信息流），需要捕获时用 `*>` 而不是 `>` 重定向。
6. **`Patch-Cdp` 的 on/off 是同一个脚本的两态**：`off` 是删除 `additionalBrowserArgs` 键；本环校验一律以"盘上回读 + 正则命中数"为准，不信脚本自述。

## 七、下一环（阶段 3 = verification）的职责清单

1. `b73-run.ps1 -Action build` —— 打 debug 包并确认 `tauri.conf.json` 回滚（0 命中）、产物只在 `target\debug\`。
2. `b73-run.ps1 -Action run-c` —— 实验 C：好样本（必须绿）+ 坏样本（必须红）**各跑一次**；两跑必须用独立隔离根。若好样本没判绿 ⇒ 判据无鉴别力 ⇒ 报 INCONCLUSIVE，不许把 0 命中写成判死。
3. `b73-run.ps1 -Action run-d` —— 实验 D：先跑好样本正对照（控制目录必须渲染出来），再开 60,000 条目目录，`--expect-entries 60000` 做正对照校验。
4. 跑完 `b73-run.ps1 -Action cleanup` —— 杀进程、删隔离根、确认 `tauri.conf.json` 干净。
5. 本批**不改产品代码**；若实验结论指向产品缺陷，结论落文档、由后续阶段决定是否开新批次改代码。
6. 门禁 `npm run check` 与实验结果一并记录。

## 八、阶段 3 接手须知（脚本用法）

```powershell
pwsh -NoProfile -ExecutionPolicy Bypass -File .superpowers\sdd\b73\b73-run.ps1 -Action build
pwsh -NoProfile -ExecutionPolicy Bypass -File .superpowers\sdd\b73\b73-run.ps1 -Action run-c
pwsh -NoProfile -ExecutionPolicy Bypass -File .superpowers\sdd\b73\b73-run.ps1 -Action run-d
pwsh -NoProfile -ExecutionPolicy Bypass -File .superpowers\sdd\b73\b73-run.ps1 -Action cleanup
```

- 探针本体：`node .superpowers\sdd\b73\b73-probe.mjs --mode C --out b73-probe.c-good.json --label good --drive-root C:/Users/Duanyi/afm-b73-fixture/small`
- 环境变量：`B73_PORT`(45777) `B73_TIMEOUT_MS`(180000) `B73_SAMPLE_INTERVAL_MS`(50) `B73_SCAN_TIMEOUT_MS`(1800000) `B73_OPEN_TIMEOUT_MS`(180000) `B73_MIN_WINDOW_MS`(5000) `B73_SHOT`(0)
- 脚本会先 `Stop-Process` 掉正在运行的 `alpha-file-manager` 实例（单实例守卫，否则沙箱启动会被旧进程吞掉）——这是**终止用户正在运行的程序**，但不写回用户数据（强制结束，不触发退出写回）。
