# 复盘：2026-12-02 任务中断

> 范围：2026-12-02 上午「侧栏改动 + 扩展合并 + 打包验收」这一轮里，Agent 一轮回复被强制截断（未收口、无法交付）的原因、证据与修复。
> 结论一句话：**中断不是产品代码缺陷，也不是打包失败，而是「长任务等待方式」与「打包工具链选择」两个操作层缺陷叠加**。

---

## 一、发生了什么

- 现象：单轮回复在「跑门禁 + 打包 + 真机取证」阶段被系统判定为「本轮禁止结束」，会话无法收口交付。
- 表面症状：门禁里出现过一次 `Worker exited unexpectedly`（373/374 文件、4023 用例通过），看起来像代码回归。
- 实际定性：**该 worker 崩溃是资源争抢（与 cargo 编译并行）导致的运行期故障，不是断言失败**。独占复跑后 374 文件 / 4027 用例全绿。

---

## 二、直接原因：等待方式错了，任务数只增不减

系统的硬性机制（本次踩到）：

| 机制 | 后果 |
| --- | --- |
| 前台命令等待超过 60 秒 | 运行时**自动把它转成一个新的后台任务**，并把原任务挂起 |
| 每等一次就新开一条「等待」命令 | 每等一次多一个未终态任务 |

当时的做法是「门禁拆成多个后台任务 + 每等一次再开一个等待任务」。于是：

1. 拆成多个后台任务 ⇒ 同时在跑的任务数变多；
2. 每等一次新开一个等待任务 ⇒ 未终态任务**只增不减**；
3. 累积到 2 个以上未终态任务 ⇒ 命中运行时额度闸门「禁止结束本轮」。

⇒ **中断发生在「会话收口」这一步，不是发生在「干活」这一步。** 活其实已经干完了（代码落盘、门禁跑通、exe 与安装包都打好），但收不��尾。

### 修复（已落盘）

| # | 修复 | 位置 |
| --- | --- | --- |
| F1 | 门禁**一条命令**跑完：`npm run check`（= `ts` + `lint:check` + `test:unit:run` + `verify-changelog` + `verify:sandbox`），**不再拆成多个后台任务** | `package.json` scripts（本就存在），AGENTS.md §0.2 已写死 |
| F2 | 等长任务**只查同一个 task_id**（反复 `task_output`），不再每等一次新开一条等待命令 | AGENTS.md §0.2 已写死 |
| F3 | **有后台任务没到终态就不许收工这一轮**；真要挂长任务，先按运行时的 ack 机制登记 task_id 与截止时间 | AGENTS.md §0.2 已写死 |
| F4 | 单测 worker 数设上限，避免与并行 cargo 抢资源导致 worker 崩溃：`scripts/vitest-run.mjs` 新增 `--maxWorkers`（默认 `max(2, min(cpus-1, 8))`，可命令行覆盖），启动时打印 `[vitest] cpus=... maxWorkers=...` | `scripts/vitest-run.mjs` |

---

## 三、并行叠加的第二个缺陷：打包工具链选错

这一条不会直接触发中断，但让「等待」变长，从而放大上面那条。

### 3.1 事实（本机实测，已验证）

- `rustup` 已装工具链：`1.85.0-x86_64-pc-windows-msvc`、`1.90.0-x86_64-pc-windows-msvc`、`stable-x86_64-pc-windows-msvc`（stable = rustc 1.97.1）。
- 项目目录有 rustup override：`F:\...\sigma-file-manager` 与 `...\src-tauri` → **1.90.0**。
- `.cargo\bin` 目录里**只有 `cargo-tauri.exe` / `rustup.exe` / `tauri.exe`，没有 `cargo.exe`** ⇒ 「cargo 不在 PATH」不是没装，而是要用 `rustup` 的 shim 路径。
- **stable(1.97.1) 的标准库是残缺桩**：`libcore-*.rlib` 只有 **2,314,352 B**；而 1.90.0 的同名文件是 **58,969,112 B**。
- 鉴别法（有鉴别力，不是 0 命中式断言）：同一个 hello-world crate，**1.90 工具链 exit 0 / stable 工具链 exit 1**。stable 报错形如
  `only metadata stub found for rlib dependency 'rustc_std_workspace_core'` + `can't find crate for 'std'`（251 条错误）。

### 3.2 当时的两个具体失误

1. **工具链目录名写漏后缀**：写成 `1.90.0-x86_64-pc-windows`（少了 `-msvc`），该路径不存在 ⇒ 回退到默认工具链（stable，残缺桩）。
2. **降序排序骗人**：`Get-ChildItem toolchains | Sort-Object Name -Descending` 会把 `stable-x86_64-pc-windows-msvc` 排在 `1.90.0-...` **前面**。本意是「挑版本号最高的」，结果恰好挑中了那个坏掉的 stable。

### 3.3 修复（已落盘）

重写 `.superpowers/sdd/build-fb4.cmd`（**纯 ASCII**）：

- 锁定工具链目录为 `1.90.0-x86_64-pc-windows-msvc`，并设 `RUSTUP_TOOLCHAIN=1.90.0-x86_64-pc-windows-msvc`；
- **标准库残缺预检**：检查 `libcore-*.rlib` 体积，**< 20 MB 判为残缺桩并以退出码 3 直接退出**（秒级失败，不浪费十分钟编译）；
- 走 `npm run tauri:build`（末尾只复制安装包到 `release/`，不上传）；
- **日志重定向**：`.cmd` 内部 `> reports\build-guarded.log 2>&1`，不挂 stdout 管道（管道一断进程树跟着死，见 §2 铁律）；
- 支持 **`build-fb4.cmd preflight`** 参数：只跑预检，不编译。

实测：`build-fb4.cmd preflight` → `cargo 1.90.0 / rustc 1.90.0 / [build] preflight ok`，**exit 0**。

---

## 四、这一轮顺带修掉的一个真 bug

`e2e-webdriver/test/specs/home-page-content.e2e.js` 仍在走**已从侧栏移除的 `/home` 入口**做断言 ⇒ 该用例必然失败。

修法（口径：**保留 `/home` 页面本身，只是不再从侧栏提供入口**；测试改用 URL 直达导航，与仓库里 `nav-sidebar.e2e.js` 已有的 `browser.url('/extensions')` 写法一致）：

```js
await browser.url('/home');
await waitForPathname('/home');
```

未做：e2e 全批**未在真机跑批验证**（`e2e-webdriver` 独立 `package.json`，需另装依赖 + edgedriver + tauri-driver + debug 构建，成本较高，需用户另行决定）。

---

## 五、已验证 / 推断 / 未验证

### 已验证（本轮实跑，有日志或截图）

| 项 | 证据 |
| --- | --- |
| `build-fb4.cmd preflight` 通过，工具链 1.90.0 | 命令输出 `preflight ok` / exit 0 |
| 门禁全绿（**一条命令** `npm run check` = ts + eslint + stylelint + 单测 + changelog + sandbox）：退出码 **0** | `reports\gate-check-2026-12-02-r2.log` |
| 单测 **374 文件 / 4028 用例全过**（日志打印 `[vitest] cpus=20 maxWorkers=8` ⇒ worker 上限确实生效，耗时 176.13s）；sandbox `RESULT: VALID (0 violations / 20 patterns)`；changelog `OK CHANGELOG.md 覆盖当前版本，条目顺序正确` | 同上 |
| 门禁首轮 exit 1 抓到**本轮自造缺陷**：`scripts/vitest-run.mjs:34:28 @stylistic/arrow-parens`（我上一轮改该文件时引入），已修并复跑转绿 | `reports\gate-check-2026-12-02.log` |
| 打包成功（r6，手搓 PATH）：`Finished release profile [optimized] target(s) in 7m 29s`（cargo 原文的 profile 名带反引号） | `reports\build-2026-12-02-r6.log` |
| **加固后的打包装置跑通完整构建（复核的最后一项）**：`build-fb4.cmd`（无参数）→ `cargo 1.90.0 / rustc 1.90.0 / preflight ok` → `npm run tauri:build` → **`FB4_EXIT=0`**，`Finished release profile [optimized] target(s) in 9m 54s` + `Finished 1 bundle at:` | `reports\build-guarded.log` |
| **新产物（由加固装置产出）**：`src-tauri\target\release\alpha-file-manager.exe`（88,689,664 B，2026-12-02 11:06:38，SHA256 `3F7C1C4AE6E305A11052143BDA678072B31C8C92591BD9AFD936049CA1C02501`）；`release\local-builds\Alpha File Manager_4.0.2_x64-setup.exe`（46,944,510 B，11:06:36，SHA256 `AFFB41810DFFD8EB0BF75780C10769C3855B672CF89A530F612D61B6A81CAEEE`） | 同上 |
| 新构建的 dist 含本轮标记：`settingsCategory` 命中 2 个 js、`networkDrives` 命中 3 个 js ⇒ 本轮改动确实进了包 | `dist\assets\*.js` |
| 界面改动真机可见（设置齿轮在盘符图标下方；云图标正下方是「网络驱动器」；扩展图标已移除；扩展页并入设置且只有一个标题） | `reports\_final-window-physical.png`、`_final-rail-bottom.png`、`_final-rail-top.png`、`_final-rail-column.png`、`_final-settings-page.png`、`_final-extensions-top.png`（2026-12-02 11:19–11:21 用**加固装置产出的新 exe** 重抓，DPI 感知整窗） |

### 推断（基于机制，未单独跑对照实验）

- 「worker 崩溃 = 资源争抢」：依据是独占复跑全绿 + 崩溃那次与 cargo 编译并行；未做「同样并行下必崩」的对照实验。
- 「中断触发点是未终态任务数累积到额度阈值」：依据是运行时闸门提示与任务列表快照；阈值具体数值未查到公开文档。

### 未验证

- ~~`build-fb4.cmd` 的**完整构建路径**未用新装置再跑一次~~ → **已验证**：`build-fb4.cmd`（无参数）跑通完整构建，
  `FB4_EXIT=0`、Rust 9m54s、产出 exe 与安装包（见上表）。
  （推断：这次是**全量重编**，比 r6 的 7m29s 慢，是因为此前 r3/r4/r5 用错工具链写脏了 `target/` 的编译缓存、指纹失效；
  这次构建顺带把脏缓存刷掉了 —— **推断，未单独验证**。）
- `scripts\vitest-run.mjs` 新增的 `--maxWorkers` 上限**已随 `npm run check` 全量跑过**（日志确认 `[vitest] cpus=20 maxWorkers=8` 生效、4028 用例全过），
  但**未构造高负载场景做对照实验**（没有「不设上限就必崩」的对照样本）⇒ 防崩效果属于**推断**，不是实测。
- e2e-webdriver 全批未跑。

---

## 六、给下一轮的执行清单（防复发）

1. 打包：**只跑 `.superpowers\sdd\build-fb4.cmd`**（先 `preflight` 后完整），不要手搓 PATH 注入，不要按目录名排序挑工具链。
2. 门禁：**只跑 `npm run check` 一条**；不要拆成 ts/eslint/stylelint/unit 多个后台任务。
3. 等长任务：**只查同一个 task_id**；不新开等待任务。
4. 收工前：确认**没有未终态后台任务**（`task_query` 查一次）；有就等到终态再收。
5. **等日志终止标记时，正则要对准 cargo 的真实原文**：cargo 写的是 `Finished \`release\` profile [optimized] target(s) in 9m 54s`
   —— **profile 名带反引号**，正则写成 `Finished release profile` 会漏判（本轮真踩过）。
6. **守日志的等待器不要只看 `tail 8` 行**：构建后段的 publish 阶段日志会把终止标记挤出这个窗口 ⇒ 等待器永远等不到（本轮真踩过，
   白等到超时被手动停掉）。要么守更宽的窗口，要么直接等**构建任务自身**的退出码（`FB4_EXIT=0` 才是权威）。
7. **重启应用后别急着截图**：冷启动到界面渲染完成要几十秒（本项目扩展冷启动 3–5 分钟），
   抓早了得到的是空白页或转圈 —— 本轮第一次抓屏就是全空白，差点把「截图是空的」当成界面缺陷。
8. 提交前自查：`git status` 只看有没有误改 `reports/`、`.superpowers/` 下的临时脚本（eslint 会扫 `reports/`，临时探针脚本放仓库外）。
9. **抓屏前先 `SetProcessDPIAware()`**：否则 `PrintWindow` 只把窗口左上角按 1:1 逻辑像素画进位图，窗口底部从不进图
   —— 本轮曾据此误判「设置齿轮不可见」，后来又在同一个坑上栽了一次（抓到空白/转圈帧，误以为应用没渲染）。
   要最大化窗口用 `SW_MAXIMIZE(3)`，**别用 `SW_RESTORE(9)`**（会把最大化窗口还原成小窗，几何与坐标全变）。

---

## 七、关联文件

- 交接文档：`docs\handoff-2026-12-02-sidebar-icons-and-extensions-merge.md`
- 打包装置：`.superpowers\sdd\build-fb4.cmd`
- 单测包装：`scripts\vitest-run.mjs`
- 约定更新：`AGENTS.md` §0.2「验收与构建」（4 条新铁律）、§0.3 装置地图、§2.17 硬事实
