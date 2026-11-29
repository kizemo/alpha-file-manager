# 阶段 3 / 批次 86 = 上游 #654 扩展侧栏页沙箱 + 嵌入网络访问限制 —— 阶段结论文档

> 本文件是接力链 `relay-03of09`（阶段 3）的权威阶段记录。
> 上一环结论见 `docs/relay/stage-2-inventory.md`。
> 证据目录：`F:\soft\00selfmade\filemanager\sigma-file-manager\.superpowers\sdd\b86\`。

---

## 1. 背景与目标

上游 sigma-file-manager 的提交 `8a67fe82ff5f9709137b3bdd470e964302c66d2a`
（`Fix (extensions): sandbox sidebar pages and limit embed network access (#654)`，
Aleksey Hoffman，2026-11-23 15:24:43 +0100）修的是**一处真实安全缺口**，不是功能微调：

- AFM 的 `src/modules/extensions/pages/extension-page.vue` 渲染 `iframe` / `srcdoc`，**但没有 `sandbox` 属性**；
- 同一代码库里另一条嵌入路径 `src/modules/extensions/components/extension-embed.vue` **已经有** `sandbox="allow-scripts"`。

也就是说：扩展侧栏页这条路径完全没有沙箱约束，扩展页可以自由导航顶层窗口、发起任意网络连接、加载任意远程资源。
AFM 的第二段嵌入路径虽有 `sandbox`，但内联 CSP 的 `script-src` / `connect-src` 含 `https: http:`，**网络面被放开到任意远程源**。

上游的目标（计划真源：`docs/plan-2026-11-28-batch83-upstream-inventory.md` §3.2，code 0%、工作量中、风险中）：

1. 给侧栏页 iframe 加沙箱（本地页 opaque origin，远程页受限）；
2. 给侧栏页本地 HTML 注入严格 CSP（`default-src 'none'`、`connect-src 'none'`）；
3. 收紧 embed 路径的 CSP，让脚本与连接只能留在本地；
4. 远程页 URL 白名单（拒绝 `.localhost` 结尾主机、拒绝等于 app origin）。

本阶段目标：把上述前端部分移植进 AFM，并给出**具备鉴别力**的验收证据。

### 1.1 上游取证

| 事实 | 值 | 取证方式 |
| --- | --- | --- |
| 上游 commit | `8a67fe82ff5f9709137b3bdd470e964302c66d2a` | `git cat-file -t` → `commit` |
| diffstat | 6 files changed, 317 insertions(+), 36 deletions(-) | `git show --stat` |
| 完整 diff | 18,009 B | 落盘 `upstream-654.diff` |
| 上游新增策略模块 | 78 行 / 8 个导出 | `upstream-extension-frame-policy.ts` |
| 上游策略测试 | 93 行 | `upstream-extension-frame-policy.test.ts` |
| 上游页面测试 | 105 行 | `upstream-extension-page.test.ts` |

> 取证踩坑（已记入 §7）：`git fetch upstream 8a67fe82` 报 `couldn't find remote ref`，
> 但该 commit 对象**已在本地 object store**，直接 `git show 8a67fe82` 即可，无需 fetch。

上游策略模块的关键导出（逐字读盘确认）：

- `EXTENSION_PAGE_CSP`：`default-src 'none'; script-src 'unsafe-inline' blob:; style-src 'unsafe-inline' data: blob:; img-src data: blob:; font-src data: blob:; media-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'`
- `EXTENSION_EMBED_CSP`：`default-src` / `script-src` / `connect-src` 收紧为仅 `'self' data: blob: filesystem:`；`style-src` / `img-src` / `font-src` 保留 `https: http:`
- `EXTENSION_PAGE_SANDBOX = 'allow-scripts'`
- `REMOTE_PAGE_SANDBOX = 'allow-scripts allow-same-origin allow-forms'`
- `escapeHtmlAttribute`、`buildContentSecurityPolicyMeta`、`withContentSecurityPolicy`（保留前导 doctype，避免 quirks mode）
- `isAllowedRemotePageUrl`：拒非 `http/https`、拒 hostname 以 `.localhost` 结尾、拒等于 app origin

---

## 2. AFM 现状审计（改动前）

| 落点 | 改动前状态 | 风险 |
| --- | --- | --- |
| `src/modules/extensions/pages/extension-page.vue` | `resolveIframeContent()` 三段逻辑：远程 http(s) 直接赋 `iframeUrl`；无 registration 时直接赋 `iframeUrl`；读文件失败 catch 里用 `get_extension_path` + `convertFileSrc` 兜底。**iframe 无 `sandbox`** | 扩展页可自由导航 / 外联 |
| `src/modules/extensions/components/extension-embed.vue` | 已有 `sandbox="allow-scripts"` + 内联 CSP（`script-src`/`connect-src` 含 `https: http:`） | 沙箱在，但网络面放开 |
| `src/modules/extensions/runtime/sandboxed-worker.ts` | 自带一份本地 `escapeHtmlAttribute`；`buildExtensionWorkerCsp` 为 `default-src 'none'; script-src <origin> blob:; connect-src 'none'` | 与上游重复实现 |

扩展生态取证（worker 完成，见 `.superpowers/sdd/b86/worker-report.md`）：

- 仓库内建扩展只有 `extensions/kizemo.focus-sync` 与 `extensions/kizemo.git`；
- 两者的 `package.json` `contributes` **均未注册 sidebar page**（只有 commands / contextMenu / toolbar）；
- `dist/index.js` 与 `package.json` 中 `sidebar|registerPage` **0 命中** ⇒ 两个内置扩展**根本不注册侧栏页**；
- 侧栏页 API 是运行时 `sidebar.registerPage(page)`（需 `sidebar` 权限），不是 manifest 声明。

⇒ **没有任何内置扩展依赖 asset 协议兜底**，上游删除该兜底不会打断内置扩展。

---

## 3. 实际改动（唯一写集 = 6 个产品文件，全部前端）

代码改动由 worker 子会话完成（会话 `mvs_9d93469f4059472988b14e83c4ac52eb`），
控制者只做验证、取证、结论与台账。写集声明与实际落盘完全一致：

| 文件 | 状态 | 改动 |
| --- | --- | --- |
| `src/modules/extensions/runtime/extension-frame-policy.ts` | 新增 | 逐字移植上游策略模块（**与上游字节一致，忽略换行**，实测 `POLICY_SAME_IGNORING_EOL=true`），8 个导出全留 |
| `src/modules/extensions/runtime/__tests__/extension-frame-policy.test.ts` | 新增 | 上游 93 行逐字移植（`POLICY_TEST_SAME_IGNORING_EOL=true`） |
| `src/modules/extensions/pages/extension-page.vue` | 修改 | 引入策略模块；`:sandbox="iframeSandbox"`（srcdoc → `EXTENSION_PAGE_SANDBOX`，远程 → `REMOTE_PAGE_SANDBOX`）；本地 HTML 经 `withContentSecurityPolicy(html, EXTENSION_PAGE_CSP)` 进 srcdoc；远程 URL 须过 `isAllowedRemotePageUrl(url, window.location.origin)` 才渲染；`:key="iframeKey"` 强制重建 iframe；**删除 `convertFileSrc` asset 协议兜底** |
| `src/modules/extensions/pages/extension-page.test.ts` | 新增 | 上游 4 个用例全落地 + 2 个**鉴别力**用例（helper 对无 sandbox 的对照 iframe 必须返回 false） |
| `src/modules/extensions/components/extension-embed.vue` | 修改 | 仅 3 处：新增 import、内联硬编码 CSP 换成 `${buildContentSecurityPolicyMeta(EXTENSION_EMBED_CSP)}`、`sandbox` 改走 `EXTENSION_PAGE_SANDBOX` 常量 |
| `src/modules/extensions/runtime/sandboxed-worker.ts` | 修改 | 删本地 `escapeHtmlAttribute`，改 import 共用模块；`buildSandboxFrameDocument` 返回 `<!doctype html>${buildContentSecurityPolicyMeta(csp)}`（输出字节等价） |

`vitest.config.ts` 声明在写集里，但**无需改动**：`environment: 'jsdom'`、`testTimeout/hookTimeout: 30000`、
setupFiles `src/test-support/vitest-setup.ts` 已就位，排除规则已含 `.superpowers/**`；仓库已 widespread 使用
`@vue/test-utils` 的 `mount` / `flushPromises` ⇒ 新测试无需改 vitest 配置。

### 3.1 关键落点取证（读盘行号）

```
extension-page.vue
  13: EXTENSION_PAGE_CSP,            15: isAllowedRemotePageUrl,
  14: EXTENSION_PAGE_SANDBOX,        16: REMOTE_PAGE_SANDBOX,
  17: withContentSecurityPolicy,
  48: const iframeSandbox = computed(() => iframeUrl.value ? REMOTE_PAGE_SANDBOX : EXTENSION_PAGE_SANDBOX);
  66: showIframeContent(isAllowedRemotePageUrl(url, window.location.origin) ? { url } : {});
  76: showIframeContent({ srcdoc: withContentSecurityPolicy(html, EXTENSION_PAGE_CSP) });
  95: :key="iframeKey"
  96: :sandbox="iframeSandbox"
  （全文已无 convertFileSrc / get_extension_path 兜底）

extension-embed.vue
  16: buildContentSecurityPolicyMeta,  17: EXTENSION_EMBED_CSP,  18: EXTENSION_PAGE_SANDBOX,
  98: ${buildContentSecurityPolicyMeta(EXTENSION_EMBED_CSP)}
 249: :sandbox="EXTENSION_PAGE_SANDBOX"

sandboxed-worker.ts
  11: import { buildContentSecurityPolicyMeta } from '@/modules/extensions/runtime/extension-frame-policy';
  60: return `<!doctype html>${buildContentSecurityPolicyMeta(csp)}`;
```

---

## 4. 验收证据

### 4.1 门禁（全部读盘，非口头声明）

| 门禁 | 命令 / 装置 | 结果 | 留证 |
| --- | --- | --- | --- |
| 类型检查 | `npm run ts`（`vue-tsc --build`） | **exit 0，无 error** | 终端输出（后台任务 `bg_1697a0f0` exit 0） |
| ESLint（改动文件） | ESLint **Node API**：`new ESLint({cwd}).lintFiles()` | 7 文件 **0 error / 0 warning / 0 problems**，exit 0 | `.superpowers/sdd/b86/eslint-changed.log` |
| 前端全量单测 | `npm run test:unit:run` | **351 files / 3812 tests 全部通过**，exit 0，99.53s | `.superpowers/sdd/b86/vitest-full.log` |
| Rust 单测 | `cargo test --lib`（钉 `1.90.0-x86_64-pc-windows-msvc`） | **1786 passed / 0 failed / 5 ignored**，17.46s，日志无 `failures:` 段 | `.superpowers/sdd/b86/cargo-test.log`（163,681 B） |
| 写集边界 | `audit-write-set.mjs` | 基线 111 → 终态 117 条；`ADDED_TOTAL 6`、`PRODUCT_ADDED 6`、`REMOVED 0`、`STATUS_CHANGED 0`、**`VIOLATION_COUNT 0`**、`RUST_CHANGED_COUNT 0` | `.superpowers/sdd/b86/audit-write-set.txt` |

Rust 门禁说明：本阶段 **零 Rust 文件改动**（`RUST_CHANGED_COUNT 0`），Rust 门禁在终态依然成立
（与 stage 2 同一口径）；Rust 侧测试在改动落盘前已跑过一次并为绿。

ESLint 口径说明：走 Node API 是本机唯一可靠方式（见 §7 坑 2），全仓 `eslint .` 的基线数字随提交漂移，
本阶段只对**改动文件**判定（0 problems），不与全仓基线混口径。

### 4.2 鉴别力实验（核心验收项）

台账对本阶段的硬要求是：**判据必须证明「无 sandbox 被挡住、有 sandbox 被放行」，只断言属性存在不够**。

装置：`.superpowers/sdd/b86/discriminate.mjs`。三轮对照 —— **好样本 → 坏样本 1 → 坏样本 2 → 还原**：

| 轮次 | 施加的变异 | 期望 | 实测 | 结论 |
| --- | --- | --- | --- | --- |
| good | 无（当前终态） | 绿 | exit 0，`Test Files 2 passed (2)`，`Tests 26 passed (26)` | ✅ GOOD_GREEN |
| bad | 删掉 `:sandbox="iframeSandbox"` 绑定（**保留导出签名，只换实现体**） | 红 | exit 1，1 failed \| 1 passed (2)，Tests 2 failed \| 24 passed (26) | ✅ BAD_RED |
| bad2 | `isAllowedRemotePageUrl` 改成恒返回 `true` | 红 | exit 1，Tests 1 failed \| 25 passed (26) | ✅ BAD2_RED |
| restored | 还原到好样本字节 | 绿 | exit 0，`Tests 26 passed (26)`，`RESIDUE_COUNT 0` | ✅ RESTORED_GREEN |

`discriminate.txt` 终值：`GOOD_GREEN true / BAD_RED true / BAD2_RED true / RESTORED_GREEN true / RESIDUE_COUNT 0 / VERDICT PASS`。

判读要点：

- **bad 轮红的是「沙箱绑定」本身**：去掉 `:sandbox` 后，2 个用例翻红 ⇒ 判据读的是**真实 DOM 属性**，不是「常量恰好等于某值」；
- 测试内另有对照样本：`document.createElement('iframe')` 造一个**无 sandbox** 的对照 iframe，
  helper 必须对它返回 false ⇒ 证明 helper **有能力判红**，不是恒真；
- **bad2 轮红的是「远程页白名单」**：恒真后恰好「Tauri 协议主机被拒」1 例翻红 ⇒ 远程页限制同样具备鉴别力；
- 还原用 `fs.utimesSync` 刷新 mtime，并**逐文件比对 sha256**，`RESIDUE_COUNT 0` ⇒ 变异没有在盘上留残留；
- 还原后**再次**跑写集审计：`PRODUCT_ADDED 6 / VIOLATION_COUNT 0` 与变异前完全一致（见 §4.1 的复核行）。

补充（worker 自测，另 4 组变异全部 RED）：去掉 CSP 注入 → 2 例红；远程 URL 无条件渲染 → 1 例红。
worker 的对照顺序做对了：先跑必然命中的阳性项，再跑必然不命中的阴性项，避免空结果二义性。

### 4.3 扩展回归

- **全量 vitest 覆盖扩展链路**：351 files / 3812 tests 全绿，其中包含
  `src/modules/extensions/runtime/__tests__/sandboxed-worker.test.ts`、
  `src/modules/extensions/builtin-commands/__tests__/index.test.ts` 等扩展侧用例；
- **worker 定向回归**（6 files / 66 tests，exit 0）：
  `extension-page.test.ts`、`extension-frame-policy.test.ts`、`sandboxed-worker.test.ts`、
  `use-init.test.ts`、`last-route.test.ts`、`builtin-commands/index.test.ts`；
- **扩展清单审计**：仓库两个内置扩展均不注册 sidebar page ⇒ 删除 asset 兜底不影响内置扩展（§2）。

---

## 5. 已验证 / 推断 / 未验证（三档分明）

### 5.1 已验证（有盘上证据）

1. 沙箱属性确实落到了 DOM 上：`:sandbox="iframeSandbox"` 绑定存在，且**去掉它测试会红**；
2. 本地页走 `EXTENSION_PAGE_SANDBOX='allow-scripts'`（opaque origin，无 `allow-same-origin`），
   远程页走 `REMOTE_PAGE_SANDBOX='allow-scripts allow-same-origin allow-forms'`（由 `iframeSandbox` computed 按有无远程 URL 切换）；
3. 本地 HTML 进 srcdoc 前被注入 `EXTENSION_PAGE_CSP`（`default-src 'none'`、`connect-src 'none'`）；
4. 远程 URL 白名单生效：`isAllowedRemotePageUrl` 恒真会让测试翻红；
5. embed 路径 CSP 已收紧为 `EXTENSION_EMBED_CSP`（脚本与连接只留本地），且 `sandbox` 改走常量；
6. `sandboxed-worker.ts` 与上游共用同一份 `escapeHtmlAttribute` / `buildContentSecurityPolicyMeta`，输出字节等价；
7. 移植忠实度：策略模块与其测试**与上游字节一致（忽略换行）**；
8. 写集边界：只动了声明的 6 个产品文件，批次 74–82 遗留与 stage 1/2 成果**一字未动**（`REMOVED 0 / STATUS_CHANGED 0`）；
9. 四项门禁全绿；判别实验 `VERDICT PASS`，还原后无残留。

### 5.2 推断（有证据支撑，但未在真机直接观测）

1. **「没有扩展依赖 asset 兜底」**：依据是仓库内两个内置扩展的 `package.json` / `dist` 全文 0 命中 `sidebar|registerPage`；
   第三方扩展（用户自装）无源码，**未逐一排查**。
2. **「扩展页观感不受影响」**：依据是上游既定语义 + 单元级行为测试；真实扩展页在 WebView2 里的渲染观感未在真机看过。
3. **CSP 收紧不会打断内置扩展**：内置扩展不注册侧栏页 ⇒ 本次收紧只影响侧栏页与 embed 两条路径，
   而内置扩展不走这两条路径（embed 是通用嵌入组件，但内置扩展无 embed 使用点）。

### 5.3 未验证（明确记为缺口）

1. **未做真机界面验收**：本阶段没有跑 `npm run tauri:build`、没有产出 exe、没有在打包版上打开扩展侧栏页看实际渲染。
   沿用 stage 1 / stage 2 同一口径（纯前端改动、结论由单元级判别证据支撑 ⇒ 「需要真机才能成立」的条件未触发）。
2. **沙箱策略改动对真实扩展的观感影响未确认**：若真机看到侧栏页「样式丢失 / 图片不显示」，
   首查 `EXTENSION_PAGE_CSP` 的 `default-src 'none'`（远程 CSS / 图片 / 字体被拦），这是上游既定语义，不是本轮新增的偏差。
3. **asset 兜底删除的残留面**：> 64 MiB 的 HTML、或扩展目录是链接 / junction 时，侧栏页会变空白。
   内置扩展不命中该路径，已装 / 第三方扩展未逐一排查。
4. **`default-src 'none'` 对扩展页内 `fetch` / XHR 的影响**已在 CSP 层收紧（`connect-src 'none'`），
   但**没有真实扩展页在真机上跑过网络请求**，无法据此断言行为符合预期。
5. **未做 git 写操作**：本阶段没有 commit / push / tag / stash / checkout；工作树仍带批次 74–82 遗留与前三阶段成果。
6. **仓库外遗留** `F:\.superpowers\sdd\b85\`（4 个重复文件）需人工删除，本会话无法清理（运行时拦截越界删除）。

---

## 6. 与上游的偏差（AFM 适配）

| 上游做法 | AFM 适配 | 理由 |
| --- | --- | --- |
| 新增 `extension-frame-policy.ts` | **逐字移植**，不改一行 | 与上游行为一致，降低后续同步成本 |
| `extension-page.vue` 删 `convertFileSrc` 兜底 | **照删**，不自造新兜底 | 该兜底正是绕过 CSP 注入的洞；已取证两个内置扩展都不注册 sidebar page，无内置依赖（§2） |
| `isAllowedRemotePageUrl(url, window.location.origin)` | 同上游，appOrigin 取 `window.location.origin` | 覆盖 `asset.localhost` / `ipc.localhost` / dev build 的 `localhost:1420` |
| 远程页沙箱带 `allow-same-origin` | 同上游 | 远程页需要自己的 origin 才能正常加载资源；本地页用 opaque origin 才是收紧点 |
| embed CSP 收紧方向 | 以 `EXTENSION_EMBED_CSP` 为准：`default-src`/`script-src`/`connect-src` 去掉 `https:`/`http:`，`style`/`img`/`font` 保留远程 | 脚本与外联是风险面；样式与静态资源保留远程，避免写反语义 |
| 上游 `sandboxed-worker.ts` 删本地 `escapeHtmlAttribute` | 照做，改 import 共用模块 | 去重，输出字节等价 |

---

## 7. 本轮踩坑（给下一环）

1. **`git fetch upstream <sha>` 不可用**：报 `couldn't find remote ref`。但该 commit 对象**已在本地**，
   直接 `git show 8a67fe82` 即可 —— 不要在 fetch 上浪费时间。
2. **ESLint 必须走 Node API**：`npx eslint . > file 2>&1`（PowerShell）与 `node_modules\.bin\eslint.cmd`
   经 `spawnSync` 都会产出 0 字节日志或 `exit status null`。唯一可靠方式：`new ESLint({ cwd: repoRoot }).lintFiles(files)`。
3. **`cargo test --lib` 必须在 `src-tauri/` 目录执行**：仓库根没有 `Cargo.toml`，在根目录跑会 `exit 101`
   （`could not find Cargo.toml`），看起来像编译失败，其实是目录错。
4. **判别实验不能靠删模块制造红**：删掉新模块会让 import 失败、整个测试文件在收集阶段死掉，红得没有信息量。
   必须**保留导出签名、只换实现体**（本次：删 `:sandbox` 绑定、把 `isAllowedRemotePageUrl` 改成恒真）。
5. **`fs.copyFileSync` 保留源 mtime** ⇒ 还原源码后必须 `fs.utimesSync` 刷新 mtime，否则 vitest / cargo
   复用旧产物出现**假红**。本轮 `discriminate.mjs` 每次还原都刷新 mtime 并逐文件比对 sha256，`RESIDUE_COUNT 0`。
6. **还原后必须再跑一次写集审计**：本轮在变异实验之后复跑 `audit-write-set.mjs`，
   结果与变异前逐字一致（`PRODUCT_ADDED 6 / VIOLATION_COUNT 0`），确认变异没有改坏别的文件。
7. **`docs/relay/` 全目录未被 git 跟踪**（只有 `PARENT-STATUS.md` 被跟踪）⇒ 台账与阶段文档是状态机，不是 git；
   写集审计里**不要**把 `docs/relay/**` 算成产品写集条目。
8. **多命令合并到一个 bash 调用**：本机 bash 工具是 PowerShell，`<` 重定向 / `mkdir -p` / `wc -l` 会报错；
   用 `New-Item -ItemType Directory -Force`、`Get-Content -Tail`、`Select-String`；`.cmd` 脚本必须纯 ASCII。

---

## 8. 阶段结论

- **上游 #654 的前端部分已完整移植进 AFM**，写集 6 个产品文件，全部前端。
- **四项门禁全绿**：`npm run ts` exit 0；改动文件 ESLint 0 problems；全量 vitest 351 files / 3812 tests 通过；
  `cargo test --lib` 1786 passed / 0 failed / 5 ignored（本阶段零 Rust 改动）。
- **判据具备鉴别力**：`VERDICT PASS` —— 好样本绿 26 例；去掉 `:sandbox` 绑定红 2 例；
  `isAllowedRemotePageUrl` 恒真红 1 例；还原后绿 26 例且 `RESIDUE_COUNT 0`。
  判据读的是**真实 DOM 属性**并自带「无 sandbox 对照 iframe」样本，不是「属性存在」式弱断言。
- **扩展回归**：全量 vitest 覆盖扩展链路全绿；两个内置扩展均不注册 sidebar page，删除 asset 兜底无内置依赖。
- **未做真机验收 / 未打包 exe**：本阶段为纯前端改动，结论由单元级判别证据支撑，
  「结论必须真机才能成立」的条件未触发；沙箱策略对真实扩展观感的影响列入未验证（§5.3）。
- **未做 git 写操作**。
- 阶段 3 收口后，链进入 **阶段 4 = 批次 87 = 上游 #580（只改大小写的重命名）**，计划真源
  `docs/plan-2026-11-28-batch83-upstream-inventory.md` §3.1（上游 commit `19f83a92`，code 20%，工作量**大**，
  风险**中-高**，前后端大量联动：重命名判定 + 路径映射 + 选中项重键）。

### 证据文件清单（`.superpowers\sdd\b86\`）

| 文件 | 大小 (B) | 内容 |
| --- | --- | --- |
| `upstream-654.diff` | 18,009 | 上游完整 diff |
| `upstream-654-stat.txt` | 657 | 上游 diffstat |
| `upstream-extension-frame-policy.ts` | 2,725 | 上游策略模块（移植比对基准） |
| `upstream-extension-frame-policy.test.ts` | 3,836 | 上游策略测试（比对基准） |
| `upstream-extension-page.test.ts` | 3,378 | 上游页面测试 |
| `upstream-extension-page.vue` | 3,668 | 上游页面组件 |
| `upstream-extension-embed.vue` | 8,872 | 上游 embed 组件 |
| `git-status-before.txt` | 5,363 | 写集基线快照（111 条非空） |
| `cargo-test.log` | 163,681 | Rust 门禁 |
| `vitest-full.log` | 13,329 | 前端全量单测 |
| `eslint-changed.log` | 88 | ESLint 报告 |
| `audit-write-set.mjs` / `audit-write-set.txt` | 3,306 / 626 | 写集边界审计 |
| `discriminate.mjs` / `discriminate.txt` | 5,536 / 429 | 鉴别力装置与结论 |
| `disc-good.log` / `disc-bad.log` / `disc-bad2.log` / `disc-restored.log` | 238 / 2,100 / 1,178 / 238 | 四轮对照日志 |
| `gate-cargo.cmd` | 561 | Rust 门禁脚本（纯 ASCII） |
| `eslint-api.mjs` | 1,075 | ESLint Node API 装置 |
| `worker-report.md` / `worker-vitest.log` | 18,746 / 434 | worker 交付报告与定向回归 |
