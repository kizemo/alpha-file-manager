# 批次 85 · 阶段 2 结论落盘（relay stage 2 / 9）

> 链：批次 84–92 上游引入。本环 = `relay-02of09`，阶段 **2 / 9**，内容 = 批次 85 = 上游 #577 + #652 + #575。
> 台账：`docs/relay.json`（`current_stage=2`，`max_stages=9`）　计划（唯一真源）：`docs/plan-2026-11-28-batch83-upstream-inventory.md` §2.3 / §2.4 / §2.5
> 裁决：`docs/RELAY-ADAPTATION.md`　协议：`docs/AGENT-RELAY.md`　起环事实：`docs/relay/chain-start-2026-11-28-batch84-92.md`
> 证据目录：`F:\soft\00selfmade\filemanager\sigma-file-manager\.superpowers\sdd\b85\`
> 阶段会话（控制者）：`mvs_ea5ebe51838e4e49908505258cae3c21`
> worker 子会话 A（#575）：`mvs_bf0f455f86f0460d8d2a2e22395bbb88`　worker 子会话 B（#577+#652）：`mvs_66169d8f05664ff6a628ef00901924b0`
> 下列数值全部为**盘上回读值**，不是转述。

---

## 一、阶段目标与交付对照

| 计划要求 | 落点 | 状态 |
|---|---|---|
| #577 记住信息面板可见性 | `info-panel/composables/use-info-panel-visibility.ts`、`navigator.vue`、`stores/storage/user-settings.ts`、`stores/schemas/user-settings.ts` | 完成 |
| #652 控制哪些信息面板预览自动加载 | `info-panel/utils/info-panel-preview-gate.ts`、`info-panel/composables/use-info-panel-preview-gate.ts`、`info-panel-preview.vue`、`settings/.../appearance/info-panel.vue` | 完成 |
| #575 输入/粘贴路径展开 `~` | `utils/expand-leading-tilde.ts`、`address-bar-editor-utils.ts`、`address-bar-editor-dialog.vue`、`use-open-copied-path.ts`、`settings/.../tabs/default-directory.vue` | 完成 |
| 判据具备鉴别力（好样本绿 / 坏样本红，各留证） | 本文第六节 | 完成 |
| 门禁全绿 | 本文第五节 | 完成 |
| 台账回写 + 起下一环 + 锁转交 | 本文第八、九节 | 完成 |

上游补丁原件（盘上实测字节数）：

| 上游 commit | 主题 | 文件数 | 增删 | 补丁原件 |
|---|---|---|---|---|
| `01803aeb` | Fix: remember info panel visibility (#577) | 5 | +502 / −43 | `.superpowers/sdd/b85/upstream-577.diff`（24,963 B） |
| `c88a5457` | Feat: control which info panel previews load automatically (#527) (#652) | 27 | +942 / −33 | `.superpowers/sdd/b85/upstream-652.diff`（72,727 B） |
| `feaa10a0` | Feat: expand ~ in typed and pasted paths (#575) | 11 | +1466 / −42 | `.superpowers/sdd/b85/upstream-575.diff`（64,764 B） |

（上游 diffstat 逐行存于 `.superpowers/sdd/b85/upstream-stats.txt`，3,138 B。）

---

## 二、唯一写集（本阶段实际改动范围，共 44 个产品文件）

写集基线在派工前由控制者快照：`.superpowers/sdd/b85/git-status-before.txt`（2,685 B，**64 行**非空条目，含批次 74–82 的遗留改动，其中 9 行属 `src-tauri`）。

收尾终态审计（`.superpowers/sdd/b85/audit-write-set-final.txt`，由 `audit-write-set-final.mjs` 生成）：

| 指标 | 值 |
|---|---|
| `BASELINE_ENTRIES` | 64 |
| `CURRENT_ENTRIES` | 109 |
| `ADDED_TOTAL` | **45** |
| `PRODUCT_ADDED`（全部在 `src/` 下） | **44** |
| `CONTROLLER_ADDED`（`docs/relay/stage-2-inventory.md`，控制者自写） | 1 |
| `EVIDENCE_ADDED` / `OTHER_ADDED` | 0 / 0 |
| `REMOVED` | **0** |
| `STATUS_CHANGED` | **0** |

⇒ **产品写集净增恰好 44 个文件，无一越界；批次 74–82 的 64 行遗留改动一字未动（`REMOVED 0` / `STATUS_CHANGED 0`）**。第 45 项是控制者自己的结论文档，属控制者写区（`docs/relay/**`），不计入产品写集。

**新增（9 个产品文件 + 5 个新测试文件）**

1. `src/utils/expand-leading-tilde.ts`
2. `src/utils/__tests__/expand-leading-tilde.test.ts`
3. `src/modules/navigator/components/file-browser/composables/__tests__/use-open-copied-path.test.ts`
4. `src/modules/navigator/components/info-panel/composables/use-info-panel-visibility.ts`
5. `src/modules/navigator/components/info-panel/composables/use-info-panel-preview-gate.ts`
6. `src/modules/navigator/components/info-panel/composables/__tests__/use-info-panel-visibility.test.ts`
7. `src/modules/navigator/components/info-panel/composables/__tests__/use-info-panel-preview-gate.test.ts`
8. `src/modules/navigator/components/info-panel/utils/info-panel-preview-gate.ts`
9. `src/modules/settings/ui/categories/tabs/__tests__/default-directory.test.ts`

**修改（18 个）**

10. `src/modules/navigator/components/file-browser/address-bar-editor-utils.ts`
11. `src/modules/navigator/components/file-browser/address-bar-editor-dialog.vue`
12. `src/modules/navigator/components/file-browser/composables/use-open-copied-path.ts`
13. `src/modules/navigator/components/file-browser/__tests__/address-bar-editor-utils.test.ts`
14. `src/modules/navigator/components/file-browser/__tests__/address-bar-editor-dialog.test.ts`
15. `src/modules/navigator/components/file-browser/utils/__tests__/file-browser-sort-columns.test.ts`
16. `src/modules/navigator/components/info-panel/info-panel-preview.vue`
17. `src/modules/navigator/pages/navigator.vue`
18. `src/modules/navigator/utils/__tests__/resolve-navigator-folder-settings.test.ts`
19. `src/modules/navigator/utils/__tests__/persist-navigator-folder-settings.test.ts`
20. `src/modules/settings/ui/categories/appearance/info-panel.vue`
21. `src/modules/settings/ui/categories/tabs/default-directory.vue`
22. `src/stores/schemas/user-settings.ts`
23. `src/stores/schemas/__tests__/user-settings.test.ts`
24. `src/stores/storage/user-settings.ts`
25. `src/stores/storage/__tests__/user-settings.test.ts`
26. `src/types/user-settings.ts`
27. `src/utils/__tests__/resolve-default-directory.test.ts`

**语言包（17 个，各 +19 行）**：`src/localization/messages/{ch,de,en,es,fa,fr,he,hi,hy,it,ja,pt,ru,sl,tr,ur,vi}.json`

控制者本人只写 `docs/relay/**` 与 `.superpowers/sdd/b85/**`；**全部产品代码改动由两个 worker 子会话完成**（起链规则「controller never edits product code directly」）。写集边界审计见第五节 `VIOLATION_COUNT 0`。

---

## 三、并行派工与文件所有权

三个上游改动写集互不重叠，但 **#577 与 #652 都改 `src/stores/storage/user-settings.ts`**，必须同一写入者，故拆成两个并行 worker：

| worker | 内容 | 上游 | 写入范围 |
|---|---|---|---|
| A | #575 `~` 展开 | `feaa10a0` | `src/utils/expand-leading-tilde.ts` 及其接线与测试 |
| B | #577 + #652 | `01803aeb` / `c88a5457` | 信息面板可见性 + 预览闸门 + 存储/schema + 语言包 |

控制者保留验证权：worker 只做移植 + 自检；门禁、写集审计、鉴别力实验、结论落盘、台账回写、起下一环全部由控制者执行。

---

## 四、语义实现要点（控制者逐行复核 `git diff` 原文）

### 4.1 #577 记住信息面板可见性

- 新增 composable `src/modules/navigator/components/info-panel/composables/use-info-panel-visibility.ts`（上游 113 行），接管 `showInfoPanel` / `infoPanelSlideVisible` / `handleToggleInfoPanel` 三态；`navigator.vue` 在 `src/modules/navigator/pages/navigator.vue:243` 接入（导入在 :57）。
- 落盘通道：store 新增广播常量 `USER_SETTINGS_INFO_PANEL_SHOW_CHANGED_EVENT`（`src/stores/storage/user-settings.ts:76`），广播在 :616、监听在 :630；`toggleInfoPanel()` 改走 `set('navigator.infoPanel.show', …)`，不再只改内存。
- **默认存储值 `navigator.infoPanel.show` 由 `false` 改为 `true`**（`src/stores/storage/user-settings.ts` 默认对象）。理由：AFM 运行时初值是 `ref(true)`，若存储默认仍为 `false`，接线后所有用户启动即面板隐藏 ⇒ 回归。上游同向改法。
- 监听侧用 `ignoreStoredInfoPanelShow` 标志抑制自写回触发的二次动画。

### 4.2 #652 控制哪些信息面板预览自动加载

- 新增纯函数 `src/modules/navigator/components/info-panel/utils/info-panel-preview-gate.ts`（上游 46 行）：`resolveInfoPanelPreviewBlockReason()` 返回 `'disabled'`（该类型被用户关掉）或 `'tooLarge'`（pdf 与「用原图」的 image 超上限），否则 `null`。
- 新增 composable `src/modules/navigator/components/info-panel/composables/use-info-panel-preview-gate.ts`（上游 134 行）；`info-panel-preview.vue` 接线。
- 存储键：`navigator.infoPanel.autoPreviewFileTypes.{image,video,audio,pdf,text}`（布尔，默认全 `true`）+ `navigator.infoPanel.autoPreviewMaxSizeMb`（数字，默认 `25`，常量 `DEFAULT_AUTO_PREVIEW_MAX_SIZE_MB`）。
- 类型新增 `InfoPanelPreviewFileType` / `InfoPanelAutoPreviewFileTypes`（`src/types/user-settings.ts:464-465`）。
- **schema 版本 33 → 34**，并加一条 33→34 的「缺失才写」迁移步（`src/stores/schemas/user-settings.ts:570-575`，用 `setDefaultBooleanIfMissing` 与新增的 `setDefaultNumberIfMissing`）⇒ 保留用户已选的 `false` 与已改的体积上限，不会被默认值覆盖。
- 设置页 `src/modules/settings/ui/categories/appearance/info-panel.vue` 加 5 个类型开关 + 体积上限下拉；控件沿用 AFM 既有 `Select`（`by="value"`）与 `Checkbox`。
- 17 个语言包按上游 patch **逐字**写入，`verify-locale.cjs` 复核 **17/17 一致**（`.superpowers/sdd/b85/verify-locale.log`，230 B，`ALL PACKS MATCH UPSTREAM`，exit 0）。

### 4.3 #575 输入/粘贴路径展开 `~`

- 新增 `src/utils/expand-leading-tilde.ts`（上游 78 行）：`isLeadingTildePath` / `expandLeadingTilde` / `stripOnePairOfMatchingQuotes` / `expandCopiedPath` / `customDirectoryPathForStorage`。
- 复用 AFM **既有** `src/utils/normalize-path.ts` 的 `canonicalizePath` / `isWindowsDriveRootPath` / `isUncShareRootPath` / `joinPath` ⇒ 移植几乎逐字可落。
- 接线四处：地址栏输入（`address-bar-editor-utils.ts` / `address-bar-editor-dialog.vue`）、复制路径打开（`composables/use-open-copied-path.ts`）、设置页默认目录（`settings/.../tabs/default-directory.vue`）。

### 4.4 AFM 侧适配差异（与上游不同的地方，均为既定裁决）

- **分隔符**：AFM 显示原生分隔符，上游按 `/` 语义 ⇒ 移植时按 AFM 既有约定调整。
- **无尾斜杠绝对路径**：AFM 独有「按浏览目录处理」分支，移植时按上游语义回落（测试用 mock 抛错触发回落分支）。
- **家目录精确命中分支**：AFM 的「目标目录」分组与未分隔浏览分支保留，上游的家目录精确命中分支按上游顺序插在其前。
- **AFM 展示层**：额外存在 `displayQuery` 展示层与「打开全选」，移植时保留。
- **测试 mock**：上游 #577 测试的 `beforeEach` 补重置 `lazyStoreGetMock`；上游 preview-gate 测试的 mock 按 AFM 实际依赖（`@tauri-apps/plugin-os`、`@tauri-apps/api/core`、`@/utils/app-dirs`）改写。

---

## 五、门禁结果（全部为**盘上回读**值）

| 门禁 | 产物 | 结果 |
|---|---|---|
| `npm run ts`（vue-tsc --build） | `.superpowers/sdd/b85/gate-ts.log`（79 B） | `[ts] exit=0` |
| `npm run test:unit:run`（vitest 全量） | `.superpowers/sdd/b85/gate-vitest.log`（13,306 B） | `Test Files 349 passed (349)` / `Tests 3785 passed (3785)` / `[vitest] exit=0`，日志中**无** `failures:` 段 |
| eslint（全部 27 个改动的 `.ts`/`.vue`） | `.superpowers/sdd/b85/eslint-changed.log`（90 B） | `ESLINT_ERROR_COUNT 0` / `ESLINT_WARNING_COUNT 0` / `ESLINT_TOTAL_PROBLEMS 0` |
| `cargo test --lib`（toolchain 1.90.0-x86_64-pc-windows-msvc） | `.superpowers/sdd/b85/cargo-test.log`（163,681 B） | `test result: ok. 1786 passed; 0 failed; 5 ignored; 0 measured; 0 filtered out; finished in 20.25s`，日志中**无** `failures:` 段、**无** `error` 行（仅 3 条既有 warning） |
| 写集边界审计 | `.superpowers/sdd/b85/audit-write-set.txt`（2,085 B）+ `audit-write-set-final.txt` | 前者：`ADDED_COUNT 44` / **`VIOLATION_COUNT 0`** / `LOCALE_COUNT 17` / `LINT_FILE_COUNT 27` / **`RUST_CHANGED_COUNT 0`**；后者（终态，见第二节）：`PRODUCT_ADDED 44` / `REMOVED 0` / `STATUS_CHANGED 0` |
| 语言包与上游一致性 | `.superpowers/sdd/b85/verify-locale.log`（230 B） | 17 个语言包逐个 `OK`，`ALL PACKS MATCH UPSTREAM`，exit 0 |

vitest 对比上一环（stage 1）：**344 → 349 文件、3718 → 3785 用例**（+5 个新测试文件、+67 条新用例），与本批新增测试文件数一致。

**`RUST_CHANGED_COUNT 0` 的意义**：本阶段**未改任何 Rust 文件**，基线里那 9 个 `src-tauri` 条目全部来自批次 74–82 的遗留改动 ⇒ Rust 门禁的 1786 条绿对本批终态有效。

---

## 六、鉴别力证据（好样本绿 / 坏样本红）

判据设计：把本批修复**外科式「取消修复」**（把实现段换回不生效的写法，但**保留导出签名**，避免 import 报错造成「弱红」），同一批测试必须转红；还原后必须转绿。两轮都留证，**0 命中不算生效证据**。

脚本：`.superpowers/sdd/b85/discriminate.mjs`　摘要：`.superpowers/sdd/b85/discriminate.txt`（1,497 B）

### 6.1 坏样本（修复被取消）→ 转红

三处「取消修复」及其对应的目标语义：

| 取消点 | 手法 | 该用例本该守住的语义 |
|---|---|---|
| `src/utils/expand-leading-tilde.ts` | `if (!normalizedHome \|\| !isLeadingTildePath(...))` → `if (normalizedHome \|\| ...)` | 家目录非空时**必须**展开 `~` |
| `src/modules/navigator/components/info-panel/utils/info-panel-preview-gate.ts` | `=== false` → `=== false && params.autoPreviewMaxSizeMb < 0` | 该类型被关掉时**必须**返回 `'disabled'` |
| `src/modules/navigator/components/info-panel/composables/use-info-panel-visibility.ts` | `await userSettingsStore.set('navigator.infoPanel.show', show)` → `await Promise.resolve()` | 切换可见性**必须**落盘 |

结果（`disc-bad.log`，13,390 B）：**`Test Files 3 failed (3)` / `Tests 14 failed | 13 passed (27)` / exit 1**，三个目标测试文件**全部**转红。

### 6.2 好样本（修复在位）→ 全绿

`disc-good.log`（422 B）：`Test Files 3 passed (3)` / `Tests 27 passed (27)` / exit 0。

### 6.3 还原后再次全绿且无残留

`disc-restored.log`（423 B）：`Test Files 3 passed (3)` / `Tests 27 passed (27)` / exit 0。
三个源文件还原后与实验前的 sha256 **逐字一致**（`RESIDUE … IDENTICAL` ×3），`RESIDUE_COUNT 0` ⇒ 实验未在工作树留下任何残留。

`discriminate.txt` 终值：`GOOD_GREEN true` / `BAD_RED true` / `RESTORED_GREEN true` / `RESIDUE_COUNT 0` / **`VERDICT PASS`**。

### 6.4 上游一致性对照

17 个语言包由 `verify-locale.cjs` 与上游 #652 补丁**逐字比对**，17/17 一致（第五节）。

---

## 七、诚实边界（已验证 / 推断 / 未验证）

### 已验证

- 前端全量 vitest 在本机 Windows 上绿（349 文件 / 3785 用例），含本批新增的 5 个测试文件。
- Rust 全量单测绿（1786 passed / 0 failed / 5 ignored）；本阶段 Rust 改动数 = 0。
- `npm run ts` exit=0；27 个改动的 `.ts`/`.vue` eslint 0 error 0 warning。
- 关键符号全部在盘上确认存在：`expandLeadingTilde`（`src/utils/expand-leading-tilde.ts:17`）、`resolveInfoPanelPreviewBlockReason`、`useInfoPanelVisibility`（`navigator.vue:243` 接线）、`USER_SETTINGS_INFO_PANEL_SHOW_CHANGED_EVENT`（`src/stores/storage/user-settings.ts:76`）、`autoPreviewFileTypes` / `autoPreviewMaxSizeMb`（`src/stores/schemas/user-settings.ts:570-575`、`src/types/user-settings.ts:464-465`）。
- 写集边界：与开工前基线 `git status --porcelain -uall` 对比，新增改动**恰好是声明的 44 个产品文件**，`VIOLATION_COUNT 0`，批次 74–82 的遗留改动一字未动。
- 判据具备鉴别力：好样本绿 / 坏样本红 / 还原后绿，三轮都留证（第六节）。

### 推断

- **界面上的实际观感未验证**：#577 把存储默认值改成 `true` 是为了对齐 AFM 运行时初值 `ref(true)`；这个推断来自代码事实，**界面表现未经真机确认**（见「未验证」）。

### 未验证

- **本阶段未做真机界面验收，也未打包 exe**：本批三笔全为纯前端，结论由判别性单元测试支撑，不依赖界面证据 ⇒ 不触发「结论需要真机才能成立」⇒ 本轮**不跑** `npm run tauri:build`（沿用 stage 1 的同一处理方式）。
- **信息面板「启动默认可见」未经界面确认**：这是本批唯一有用户可见默认值的改动，若后续人工验收发现面板默认态不符合预期，第一个要查的就是本节这条。
- **整仓 eslint 基线未在 HEAD 重测**：`git stash` / `git worktree` 均属人工检查点（起链规则明令禁用），本轮未使用 ⇒ **只对 27 个改动文件做 0 problems 判定**，整仓数字不与历史基线做逐字对照。
- **`npm run sync-i18n` 未跑**（可能冲掉无关键）⇒ 改用「按上游 patch 逐字写入 + `verify-locale.cjs` 17/17 校验」替代。
- **工作树中批次 74–82 遗留的 64 行未提交改动**（含 9 个 `src-tauri` 文件）本阶段**未碰、未提交**；全链不做 commit / push / tag / stash / checkout。
- **仓库外遗留**：`F:\.superpowers\sdd\b85\`（4 个与 `.superpowers\sdd\b85\` 重复的文件）是一次误操作建在**工作区之外**的副本，运行时以「危险删除目标」拒绝了 `rm -- "F:\.superpowers"` ⇒ **需人工删除**，本会话未清理。

### 本阶段出的三个坑（已写入下一环 prompt 的 LESSONS 段）

1. **PowerShell 下 `npx eslint . > file 2>&1` 产出空日志**（stage 1 旧坑重现）：本轮第一次用 `node_modules\.bin\eslint.cmd` + `spawnSync` 捕获，退出码仍是 `null`、日志仍是 **0 B** ⇒ 改走 **ESLint Node API**（`new ESLint({cwd}).lintFiles()`）才拿到真实结果（`eslint-changed.log` 90 B，0 error 0 warning）。**结论：在这个机器上不要用 shell 重定向抓 eslint 输出，直接用 Node API。**
2. **`fs.copyFileSync` 保留源文件 mtime**（stage 1 旧坑）：还原源码后若不刷新 mtime，vitest/cargo 可能复用旧产物。`discriminate.mjs` 里还原后一律 `fs.utimesSync()` 刷新，并额外用 sha256 逐文件比对确认无残留。
3. **鉴别力实验要「外科式取消修复」而不是删文件**：直接删掉新模块会让 `import` 解析失败 ⇒ 整份测试文件变成「收集阶段报错」，红得没有信息量。改成保留导出签名、只把实现段换回不生效写法，才能得到「14 failed | 13 passed」这种**指向具体语义**的红。

---

## 八、台账回写

- **commit A**（`docs/relay/stage-2-ledger-a.json`，7,015 B）：`stage_done=2` + `stage_fields`（`session_id` / `model` / `tool_calls` / `result` / `evidence_dir`）+ `append_stage`（stage 3，id=3，title=`batch86 upstream-654`）+ `notes_append` ×4。
  实测：干跑 `LEDGER_RULES_OK stages=2->3 sessions=1->2 notes=7->11` / `LEDGER_DRYRUN verified=true`；正式提交 `LEDGER_COMMITED before=A0AEFFDB9B1302C1D242A5471838AEE5AE5E1454003631F789CAC84A900E3793 after=61C8EDFDAB062A42443341490612EF711EB4FA9B61FF28224A88C592FA7414AD`（`current_stage=2->2`，刻意不 bump）。
- **commit B**（`docs/relay/stage-2-ledger-b.json`，1,923 B）：`bump_current_stage=true` + `next_session_id=mvs_f0c01566043d4704b44276c1d2a586e5` + `notes_append` ×3。**在 `session_create` 拿到真实 id 之后才提交**（CAS 依赖 sha256）。
  实测：干跑 `LEDGER_RULES_OK stages=3->3 sessions=2->2 notes=11->14`；正式提交 `LEDGER_COMMITED before=61C8EDFDAB062A42443341490612EF711EB4FA9B61FF28224A88C592FA7414AD after=D9C0AEC65D887455A666245EE152451EC6C46D87EADF3E7474C06028A4571DE7`（**`current_stage=2->3`**）。
- 台账终态 sha256 = **`D9C0AEC65D887455A666245EE152451EC6C46D87EADF3E7474C06028A4571DE7`**。
- 闸门规则已实读确认：`stage_done` 要求目标 stage 已存在于台账（stage 2 行由上一环 commit B 登记）；owned stage 只能通过 `stage_fields` 的键改动；`set_status` 不接受 `running`；`next_session_id` 传空值不会清空；`stage_done` 提交时闸门自动把本环会话 id 登记进 `sessions[]`（实测 `LEDGER_SESSION_REGISTERED session=mvs_ea5ebe51838e4e49908505258cae3c21 stage=2 source=stage_field`）。

---

## 九、下一环

- 下一环会话 id：**`mvs_f0c01566043d4704b44276c1d2a586e5`**，标题 `relay-03of09-batch86-upstream-654`，workspace `F:\soft\00selfmade\filemanager\sigma-file-manager`，model `minimax/MiniMax-M3`，首条消息 = `docs/relay/next-relay-prompt.txt` 全文（18,144 B，已改为 stage 3 口径）。创建方式：内置 `session_create`（**不是** `sessions_spawn`），只传 `agent_name` / `title` / `workspace_dir` / `model` / `content`，**未**传 `effort` / `defer_first_turn` / `parent_session_id`。
- 下一环内容：批次 86 = 上游 **#654 扩展侧栏页沙箱**（计划 §3.2：AFM `src/modules/extensions/pages/extension-page.vue` 的 iframe/srcdoc **没有 `sandbox` 属性**，而 `extension-embed.vue` 有；上游新增 `extension-frame-policy.ts` 含 `EXTENSION_PAGE_CSP`（`default-src 'none'`、`connect-src 'none'`）与 `isAllowedRemotePageUrl`）。
- 锁交接：`relay-lock.ps1 -Action adopt -SessionId mvs_f0c01566043d4704b44276c1d2a586e5` —— **已执行**，链锁持有人由本环移交下一环。
- 下一环注意：#654 是**安全缺口**，验收判据必须能证明「没有 sandbox ⇒ 被挡住」与「有 sandbox ⇒ 放行」，不要只断言属性存在。
