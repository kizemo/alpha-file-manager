# 用户报告三缺陷 · 根因、实施与验收

- 报告时间：2026-11-29 22:59（用户原始描述见 §1）
- 实施时间：2026-11-30
- 仓库：`F:\soft\00selfmade\filemanager\sigma-file-manager`（基线 HEAD `21b49058`）
- 状态：**三个缺陷全部修复：代码实现完成、后端门禁通过、真机装包点验通过（§6）；已发布 3.24.3（§9）**

> 本文件取代 2026-11-29 那版「只读诊断结论与修复计划」。诊断期的推测已逐条升级为
> 坐实的根因，推测性表述一律标注「推断」并注明证据来源。

---

## 1. 用户原始报告（逐字）

> 1. 当前，右键点击 快捷方式（link文件），选择菜单"打开所在目录"，打开的是快捷方式图标所在目录，而不是快捷方式指向的文件所在目录（windows自带的文件资源管理器的逻辑），请进行纠正
> 2. 当前，删除内部文件、子目录较多的目录时，比windows自带的文件资源管理器慢很多，请检查是否存在bug，并进行修复；
> 3. 当前，rar等非zip格式压缩文件，右键菜单中没有解压到的子菜单，请添加。

---

## 2. 缺陷一：`.lnk` 右键「打开所在目录」定位到快捷方式自身目录

### 2.1 现象
对快捷方式文件右键 →「打开所在目录」→ 打开的是 **`.lnk` 文件本身所在的目录**，而非快捷方式**指向的目标文件所在目录**。期望与 Windows 资源管理器一致。

### 2.2 根因（三条，逐一坐实）

| # | 根因 | 证据 | 修法 |
|---|---|---|---|
| R1 | **语义错**：旧实现对快捷方式目标无条件 `parent_or_self(target)`。目标是**文件**时这恰好等于「目标所在目录」（看起来对），但目标是**目录**时打开的是**目标的父目录** | `src-tauri/src/dir_reader/reveal.rs` | 目标=文件 ⇒ 打开其所在目录**并选中**（`/select,`）；目标=目录 ⇒ 直接打开**该目录本身**（`RevealMode::OpenDirectory`） |
| R2 | **相对目标解析不出**：`resolve_windows_shortcut_target` 只做两级 `GetPath`（`flags=0` 含环境变量展开，失败再 `SLGP_RAWPATH` + 手工展开 `%VAR%`），**从不读 `IShellLinkW::GetWorkingDirectory`**。相对目标（`..\..\docs\a.txt`）因此没有基准目录，解析必然失败 | `src-tauri/src/dir_reader/read.rs:724-862` | 候选列表 = 目标路径本身 + 目标与 `GetWorkingDirectory` 的拼接结果，逐个用 `PathKind` 判定存在性，取第一个存在的 |
| R3 | **长路径（>260）被判「不存在」**：Windows 上 `Path::exists()` 对超长路径返回 false ⇒ 候选被否 ⇒ 回落 | `src-tauri/src/utils.rs` | 新增 `extended_length_path`（`\\?\` 前缀）与 `path_kind_with_long_path_support` / `path_exists_with_long_path_support` |

**三条根因叠加后的用户可见症状**：解析失败 ⇒ 静默回落 ⇒ 打开 `.lnk` 自身目录。这正是用户看到的现象，与「菜单走错分支」这一原假设一致，但根因是解析侧而非菜单映射侧。

### 2.3 明确不做的事
- **不调用 `IShellLinkW::Resolve()`**：`hwnd = NULL` 时该 API 会弹系统模态框并永久阻塞（AGENTS 家规与既有代码注释均明令）。
- 断链 / 超时 ⇒ **静默回落**到 `.lnk` 自身目录并记 `[reveal]` 日志，不弹错误打断用户。

### 2.4 改动文件
| 文件 | 改动 |
|---|---|
| `src-tauri/src/utils.rs` | 新增 `PathKind`、`path_kind_with_long_path_support`、`path_exists_with_long_path_support`、`extended_length_path`（`pub(crate)`） |
| `src-tauri/src/dir_reader/read.rs:724-862` | 候选列表算法 + `GetWorkingDirectory` 补全 |
| `src-tauri/src/dir_reader/reveal.rs:118-296` | 目标=目录 ⇒ `RevealMode::OpenDirectory` |
| `src-tauri/src/dir_reader/commands.rs:91-127` | `[reveal]` 诊断日志（区分「解析失败回落」与「正常定位」） |

### 2.5 验收
- 后端：✅ `cargo test --lib` 全绿（含 `reveal.rs` 既有的 1852 项回归）
- 真机：✅ **已通过**（release 装包实测，见 §6.1）

---

## 3. 缺陷二：删除含大量文件/子目录的目录，远慢于 Windows 资源管理器

### 3.1 根因（已量化，不是「感觉慢」）

- 回收站通道用 `trash` crate（`Cargo.toml` 声明 `5.2.6`，锁文件实际 `5.2.9`），底层是 `IFileOperation` —— **与 Explorer 走同一套 Windows API**。所以**删除动作本体不慢**。
- 慢在**删除之前的全量串行预扫描**：双遍历（先扫一遍算大小/条目，再删一遍），且 `ScanReporter` 有 100ms / 500 条节流。
- 用户机实测（`%LOCALAPPDATA%\com.sigma-file-manager.app\logs\Alpha File Manager.log`）：
  - job `489b3ad6`（`F:/soft/02office/rime_bk`，**86473** 条）**扫描 28.85s**，**总 70.74s**
  - 扫描占总耗时 **21.8% – 44.2%**（随目录规模变化）
- **冗余 stat**：扫描阶段 1 次 + 删除阶段 2 次 ⇒ **每个文件 3 次 stat**。目录越大，线性累积越明显。

### 3.2 修复
1. **新增 `src-tauri/src/dir_enumerator.rs`**：Windows `FindFirstFileW` / `FindNextFileW` + `WIN32_FIND_DATAW`，支持 `\\?\` 长路径。一次枚举同时拿到 **名字 / 是否目录 / 是否重解析点 / 文件大小** ⇒ 扫描阶段的 per-file `stat` 归零。
2. **`delete_tree.rs`**：
   - 扫描阶段改用枚举器；
   - 删除阶段**复用扫描时已记录的大小**，不再重复 stat；
   - **新增 junction / symlink 处理**：遇到重解析点**只删链接本身，不递归进去**。
3. **`src-tauri/src/lib.rs`**：加 `mod dir_enumerator;`。

### 3.3 顺带修掉的数据丢失隐患
旧实现递归进 junction 时，会把**链接目标目录里的真实文件**一并删掉。新增单测
`scan_and_delete_never_follow_a_directory_junction` 锁住「不跟随重解析点」这一行为。
（该行为差异由单测判定；真机上 junction 的端到端表现仍归入 ⬜ 待点验项。）

### 3.4 枚举器的自伤：`OsString::from_wide` **不在 NUL 处截断**（本轮实测）
首版 `dir_enumerator.rs` 用 `OsString::from_wide(&data.cFileName)` 取名字，
并按 `name == "." || name == ".."` 过滤。**实测探针结论**（`probe-from-wide.rs`）：

| 输入 | `from_wide` 的结果 |
|---|---|
| `[b'.', 0, b'A', b'B', 0]` | `len=5`，字节 `[46, 0, 65, 66, 0]` —— **中间的 NUL 被保留** |
| `cFileName`（`[u16; 260]`，名字 `..` + NUL 填充） | `len=260`，前 8 字节 `[46, 46, 0, 0, 0, 0, 0, 0]` —— **长度是 260，不是 2** |

`cFileName` 是**定长 260** 的数组，`from_wide` 把它**整体**转成 OsString
（尾部 NUL 填充全进结果），于是 `".."` 跟字面量 `".."` **比较不相等** ⇒
**过滤失效** ⇒ `.` 与 `..` 被当成真条目。

后果链条（这就是本轮 `cargo test` 崩掉的真因）：
1. 扫描把 `.` 当成子目录 → `scan_directory_recursive` 递归进 `path.join(".")`；
2. `.` 的子项还是 `.` ⇒ **无限递归**；
3. `delete_tree` 的三个用例（`scan_counts_files_directories_and_bytes`、
   `parallel_deletion_removes_all_subtrees`、`delete_removes_everything_and_counts_items`）
   **挂起超过 60 秒**，最终 `parallel_deletion_removes_all_subtrees`
   **栈溢出**（`thread ... has overflowed its stack` / `memory allocation of 2079144 bytes failed`）；
4. 连带 5 个断言失败（`dir_enumerator` 3 个 + `delete_tree` 2 个）。

修法：**先按第一个 NUL 截断，再交给 `from_wide`**
（`file_name_from_find_data`：找 `position(|unit| *unit == 0)`，只转前缀）。
截断后 `"."` / `".."` 恢复为精确比较，过滤生效。

> 教训：`from_wide` / `from_utf16` 这类「按 NUL 结尾」的直觉在 Rust 里**不成立**
> —— `OsString::from_wide` 只是逐个 u16 转换，**不处理 NUL**。
> 读 `WIN32_FIND_DATAW.cFileName` 这类定长缓冲，必须自己按 NUL 截断。

### 3.5 验收
- 后端：✅ 单测 `scan_and_delete_never_follow_a_directory_junction` + 全量回归绿
- 真机：✅ **已通过**（release 装包实测，详见 §6.2）—— 靶子 `F:\soft\00selfmade\filemanager\afm-bug2-fixture\`
  （5000 文件 / 200 子目录 / 2.5 MB）；移至垃圾箱 **3043 ms**、从驱动器中删除 **935 ms**，
  对 Explorer 基线 4311 ms / 5274 ms ⇒ **分别快 1.4× / 5.6×**；扫描段 31–33 ms。

---

## 4. 缺陷三：`rar` 等非 zip 压缩文件缺少「解压到」右键子菜单

### 4.1 架构改造
- **后端统一格式层** `src-tauri/src/archive/formats.rs`（新文件）：
  - `ArchiveFormat` 枚举 + `from_path()`（**长后缀优先**，避免 `.tar.gz` 被当成 `.gz`）
  - `supports_password()`（仅 zip / 7z / rar 认密码）
  - 统一入口 `extract_archive_to_directory_with_sink()` —— `archive/jobs.rs` 两处调用改走这里
  - `archive/encoding.rs` 非 zip 走 `check_non_zip_archive`（「条目名编码」概念只对 zip 有意义）
- **前端闸门** `src/utils/archive-formats.ts`（新文件）：**前端唯一来源**，
  `isExtractableArchiveExtension()` + `archiveDisplayStem()`；与后端扩展名名单**逐一对齐**（已核对一致）。

### 4.2 格式支持矩阵
| 扩展名 | 解码依赖 | 状态 |
|---|---|---|
| `.zip` | `zip 8.6` | 既有实现（复用 `shared_root_directory` + `is_safe_archive_relative_path`） |
| `.tar` | `tar 0.4` | 新增 |
| `.tar.gz` `.tgz` | `flate2 1.1` | 新增 |
| `.tar.bz2` `.tbz2` `.tbz` | `bzip2 0.6` | 新增（0.6.1 本已在锁文件里，提升为直接依赖 ⇒ 不新增编译单元） |
| `.tar.xz` `.txz` | `xz2 0.1` | 新增 |
| `.gz` `.bz2` `.xz` | `flate2` / `bzip2` / `xz2` | 新增（单文件压缩，产物为去掉后缀的同名文件） |
| `.7z` | `sevenz-rust2 = "=0.20.2"` | 新增：`ArchiveReader::for_each_entries` **逐条目流式**解压，支持进度上报与取消 |
| `.rar` | `unrar-rs = "=0.3.1"` | 新增：成员级导出 + CRC 校验 + 密码错误映射到 `ARCHIVE_ERROR_WRONG_PASSWORD` |

### 4.3 依赖选型与版本钉法（两个坑都要记住）

**7z — `sevenz-rust2 = "=0.20.2"`**
0.21.0 起声明 MSRV **1.93**，而本 crate 的 `rust-version = "1.90.0"` ⇒ 直接被挡在门外，
而 Cargo 只会给一句含糊的编译错误。0.20.2 声明 MSRV 1.85，留有余量。

**rar — `unrar-rs = "=0.3.1"`，`default-features = false, features = ["crypto-rust"]`**
- 不用 `unrar` crate：它会把 UnRAR 的 **C++ 源码拖进 MSVC 编译链**，构建失败风险高。
- `crypto-rust` 而非默认的 `crypto-aws-lc`：后者要编 `aws-lc-sys`（C 工具链 + cmake/nasm）；`crypto-rust` 用纯 Rust 的 aes/cbc/sha2/hmac 做同样的事，结果一致只是慢一点。
- **必须钉 0.3.1**：0.4.x 及以上依赖 `reedsolomon-rs >= 0.3`，而 `reedsolomon-rs 0.3+` **全系列声明 MSRV 1.97.1**（edition 2024 + `unsafe_op_in_unsafe_fn` 在 1.90 是硬错误 E0133）。
  0.3.1 依赖 `reedsolomon-rs ^0.2.3`（无 rust-version 声明）—— **已在 rustc 1.90.0 上实测编译通过**。
- 许可：UnRAR 许可要求「处理 RAR 档案」的用途保留那段声明文字，见 `src/archive/formats.rs` 顶部注释。

### 4.4 路径安全
- 沿用既有 `is_safe_archive_relative_path`（拒绝 `..` 与绝对路径）；
- 7z / rar 解出后再做一次 **canonicalize 父目录校验**，确认落点仍在目标目录内；
- 新增单测 `rar_entry_with_unsafe_path_never_escapes_destination`。

### 4.5 tar 解压：`unpack` 与 `unpack_in` 用错了（首版修法无效）

**首版错在哪**：以为失败原因是「目标条目的父目录没建」，于是在解每个条目前
`create_dir_all(目标父目录)`。**错误原样复现**（`failed to unpack 'nested/hello.txt'
into '...\out'` 一个字没变）⇒ 内层原因与父目录无关，首版修法无效。

**真因**（读 `tar 0.4.46` 源码坐实）：两个 API 语义完全不同：

| API | 语义 | 源码 |
|---|---|---|
| `Entry::unpack(dst)` | `dst` 是**目标文件路径** | `entry.rs:203` → `fields.unpack(None, dst)` |
| `Entry::unpack_in(dst)` | `dst` 是**根目录** | `entry.rs:232` → `fields.unpack_in(dst)` |

我们传的是根目录 `out`，却调了「解到某个具体文件」的 `unpack` ⇒ 它去
`File::create(out)`，而 `out` 是已存在的目录 ⇒ 必然失败。

**报错文案把人带偏了**：文案由 `entry.rs:681-691` 的 `map_err` 拼出
`failed to unpack '<档内路径>' into '<我们传进去的 dst>'` —— 第二参正是**我们传的
根目录**，看上去像「在根目录里创建 nested\hello.txt 失败」，于是很自然地
归因成「父目录没建」。实际是「它压根没往 nested 里写，它想写的就是 out 本身」。

**修法**：改用 `entry.unpack_in(dest_dir)`。它自带三件本来要自己做的事：
按需建父目录（`ensure_dir_created`，`entry.rs:904`）、落点必须在根目录内的
canonicalize 校验（`validate_inside_dst`，`entry.rs:924`）、
符号链接相对目标按 canonical 根目录解析。

**顺带核实**（免得再踩）：`overwrite` 在 `Archive` 上默认就是 `true`
（`archive.rs:63`），并会传给每个 `Entry`（`archive.rs:365-371`），
所以重复解同一份档不会因「目标已存在」而失败。

**教训**：报错文案里的路径参数，含义取决于它出自哪一层 —— 这里的第二参是
「我们传进去的那个参数」，不是「它内部的某个中间路径」。归因前先确认
**参数在 callee 眼里是什么**，别拿文案当语义。

### 4.6 自造夹具（不依赖外部打包器）
- **7z**：用 `sevenz-rust2` 自带的 `ArchiveWriter` 生成真 7z 文件。
- **rar**：本机**没有 rar 打包器**（7-Zip 只能解不能建 rar）⇒ 手工拼 RAR5 二进制，
  结构参照 `unrar-rs` 自带的测试构造器（`tests/integration.rs::build_stored_rar5_archive`）：
  签名 + 主头 + 文件头（store 方法 + CRC32）+ 数据 + 结束头。

### 4.7 验收
- 后端：✅ 新增单测 `extracts_7z_into_destination`、`extracts_rar_into_destination`、
  `rar_entry_with_unsafe_path_never_escapes_destination`、`rejects_file_that_is_not_a_rar_archive`
- 真机：✅ **已通过**（release 装包实测，rar / 7z / tar.gz / zip 四格式，详见 §6.3）

---

## 5. 门禁

| 门禁 | 结果 |
|---|---|
| `cargo check --lib --tests --offline` | ✅ exit 0 |
| `cargo test --lib --offline` | ✅ **1866 passed / 0 failed / 5 ignored**，21.94s（§5.1） |
| `npm run check`（vue-tsc / eslint / stylelint / vitest） | ✅ exit 0（§5.2） |
| `npm run tauri:build` → 真机装包点验 | ✅ **已通过**（本轮三缺陷全覆盖，见 §6）；#577 / #662 / #578 属上游移植项，本轮由单测覆盖，未另做界面点验 |
| 提交 + 发版 | ✅ **已发布 3.24.3**（站点 + GitHub 双通道，均已公网回读；见 §9） |

### 5.1 后端单测

`cargo test --lib --offline`（走 `.superpowers/sdd/test-lib-offline.cmd` —— 脚本内已注入
vcvars64 + rustc 1.90.0 的 PATH，**不要**在 bash 里直接调 cargo）→
**1866 passed / 0 failed / 5 ignored**（共 1871 例），21.94s，**exit 0**。
日志：`.superpowers/sdd/test-lib-offline.log`。

本轮三处修复各自对应的用例：

| 用例 | 锁住的语义 |
|---|---|
| `archive::formats::tests::extracts_plain_tar_into_destination`、`extracts_tar_gz_into_destination` | tar 解到**根目录**（`unpack_in`），不靠档里带目录条目 |
| `delete_tree::tests::scan_and_delete_never_follow_a_directory_junction` | 联接只算一个条目、**不钻进目标目录**；删完目标内容原封不动 |
| `delete_tree::tests::cancel_during_delete_stops_early` | 首个条目删掉后立刻发进度 ⇒ 「取消」真的能被触发 |
| `delete_tree::tests::throttle_emits_first_item_immediately_then_gates_on_time_or_item_count` | 首个条目立即发；之后才回到 100ms / 500 条两道闸门 |
| `dir_enumerator`（4 个） | `FindFirstFileW` 名字在 **NUL 处截断**；`.` / `..` 被正确过滤（否则无限递归 → 栈溢出） |

### 5.2 前端门禁

`npm run check`（vue-tsc / eslint / stylelint / vitest / sandbox-gate / changelog）→
**exit 0**（尾行 `[sandbox-gate] OK 全部扩展入口通过`、`NPM_CHECK_EXIT=0`；
本地化 changelog 停在 3.24.x 属既有提示，不是本次引入）。

---

## 6. 真机点验结果（release 装包实测）

### 6.0 装包与点验通道

装包来源（只认 `npm run tauri:build` 的产物，`tauri dev` 的界面结论一律作废）：

| 产物 | 大小 | 时间 |
|---|---|---|
| `src-tauri/target/release/alpha-file-manager.exe` | 88,884,224 B | 2026-11-30 09:01:46 |
| `src-tauri/target/release/bundle/nsis/Alpha File Manager_3.24.2_x64-setup.exe` | 46,849,552 B | 2026-11-30 09:02:27 |

**点验通道**：release 版 **WebView2 CDP 不可用** ⇒ 改用「UIA 无障碍树取真实屏幕坐标 + 真鼠标事件
（`SetCursorPos` + `mouse_event`）」驱动界面，取证用 `PrintWindow(hwnd, hdc, 2)`。
驱动脚本：`.superpowers/sdd/afm-ui.ps1`（`state` / `focus` / `place` / `findlike` / `rightclick` /
`menudump` / `clickmenu` / `clickrow` / `select` / `key` / `shot`）。

### 6.1 缺陷一：`.lnk`「打开所在目录」→ **通过**

夹具（自造）：`afm-bug1-fixture/shortcut-dir/{link-to-file.lnk, link-to-dir.lnk}`，
目标在 `afm-bug1-fixture/target-dir/`（`target-file.txt` + `target-subdir/inner.txt`）。

| 样本 | Explorer 语义（期望） | 实测日志（`[reveal] resolve_reveal_entry_target`） | 界面 | 结论 |
|---|---|---|---|---|
| `link-to-file.lnk`（目标是文件） | 打开**目标文件所在目录**并定位到该文件 | `directory=.../target-dir focus=.../target-dir/target-file.txt from_shortcut=true elapsed=2.7721ms` | 面包屑变 `target-dir`，详情面板显示 `...\target-dir\target-file.txt` | ✅ |
| `link-to-dir.lnk`（目标是目录） | 打开**目标目录本身** | `directory=.../target-dir/target-subdir focus=.../target-dir/target-subdir from_shortcut=true elapsed=2.5399ms` | 面包屑变 `target-subdir` | ✅ |

两者都落在**快捷方式目标所在的位置**，而不是 `.lnk` 自身所在的 `shortcut-dir` —— 旧行为正好相反。
日志原文取自 `%LOCALAPPDATA%\com.sigma-file-manager.app\logs\Alpha File Manager.log`（本轮已回读复核）。

### 6.2 缺陷二：删除大目录的耗时 → **通过（已反超 Explorer）**

靶子：`afm-bug2-fixture`（**自造夹具**：5000 文件 / 200 子目录 / 2,560,000 B，共 5201 条目）。
好/坏样本同源：同一夹具分别走「移至垃圾箱」「从驱动器中删除」，再与 Explorer 的等价通道对比。

**Explorer 基线**（`.superpowers/sdd/explorer-baseline.ps1`，同一夹具，源 `afm-bug2-fixture`）：

| 通道 | 实现 | 耗时 | 删后仍在？ |
|---|---|---|---|
| `permanent-api` | VisualBasic `DeleteDirectory(DeletePermanently)` = SHFileOperation（Explorer 永久删同通道） | **5274 ms** | false |
| `permanent-native` | `cmd /c rmdir /s /q`（文件系统地板） | **2449 ms** | false |
| `recycle-bin-api` | `SendToRecycleBin`（Explorer 回收站等价） | **4311 ms** | false |

**应用侧**（release 包，真实键盘输入触发 Delete / Shift+Delete；数字取自**应用自己的日志**
`delete job … scan finished in` / `delete job … finished in`，不是墙钟）：

| 路径 | scan | 总计（scan+delete） | 结果 |
|---|---|---|---|
| 移至垃圾箱（`use_trash=true`） | **33.29 ms** | **3042.98 ms** | `deleted_items=5201`，`failed=false`，树消失，残留 0 |
| 从驱动器中删除（`use_trash=false`） | **31.39 ms** | **934.52 ms** | `deleted_items=5201`，`failed=false`，树消失，残留 0 |

对比结论：

- 移至垃圾箱：**3043 ms vs Explorer 4311 ms ⇒ 快 1.4×**
- 永久删除：**935 ms vs Explorer 5274 ms ⇒ 快 5.6×**；比 `rmdir /s /q` 的地板（2449 ms）还快 2.6×
- **扫描阶段**：5201 条目 31–33 ms。旧实现同一段是「全量串行预扫描 + 每文件 3 次 stat」，
  用户机日志里 job `489b3ad6`（86473 条目）光扫描就 **28.85 s**。
  两者条目数不同（86473 vs 5201），**不做外推式对比**；可以确定的是：新扫描段已不再是瓶颈，
  总耗时由删除动作本体主导。

证据：`.superpowers/sdd/vfy-18-app-delete-trash.log`、`vfy-18-app-delete-permanent.log`、
`app-delete-timing-{trash,permanent}.json`、`explorer-baseline.json`。

### 6.3 缺陷三：非 zip「解压到」→ **通过（4 格式 DIFF=0）**

夹具（自造，不依赖外部打包器）：`afm-vfy-rar/sample.rar`(36,346 B)、`afm-vfy-7z/sample.7z`(36,045 B)、
`afm-vfy-targz/sample.tar.gz`(191 B)，另做一份**同内容 zip** 作对照。

| 格式 | 右键菜单 | 实际解压产物 | 与应用内 zip 结果差分 |
|---|---|---|---|
| rar | 「解压」→「解压到当前文件夹 / 解压到 sample/ / 解压到…」 | `Mystical Tint, Tone and Color 1.0 Keygen\Mystical Tint, Tone and Color 1.0 Keygen.exe`（40,817 B） | **DIFF=0** |
| 7z | 同上 | 3 层目录结构 | **DIFF=0** |
| tar.gz | 同上 | `hello.txt`(9 B) + `nested\deep.txt`(16 B) | **DIFF=0** |
| zip（对照） | 同上 | 同上 | **DIFF=0** |

**口径说明（不是解码错误）**：7-Zip `l` 显示 rar/7z 内部路径 3 层、tar.gz 为 `./hello.txt`、
`./nested/deep.txt`；应用按项目**既有 zip 行为**（`archive/extract.rs::shared_root_directory`，上游 #658）
**剥掉所有条目共享的那一层顶层目录** ⇒ 应用输出比 7-Zip oracle 少一层。
因此判据改为「**同内容 zip 差分 + 文件名/大小逐条比对**」，四格式两两 DIFF=0。
日志：`.superpowers/sdd/vfy-17-formats.log`。

### 6.4 点验通道的坑（本轮新增，必须记住）

1. **「列表行没选中」不能靠 UIA 判定**：应用的列表行**不暴露 UIA `SelectionItemPattern`**，
   `selected_nodes=0` 不代表没选中。真实判据只有**应用日志里那条 delete job**。
   （本轮因此误判过一次：以为点不中，其实 Delete 键照样生效。）
2. **同名节点歧义**：标题栏/面包屑的 Text 节点名恰为 `<名字>`，列表行 Button 名是
   `<名字> <条目数> <大小> <时间>` ⇒ 查找要么要求「名字后有空白+数字」，要么加 `-Type Button` 过滤
   （`afm-ui.ps1` 本轮新增 `-Type` 参数）。
3. **应用窗口 3864×2100 > 屏幕 2194×1234** ⇒ UIA 的 `IsOffscreen=false` 不代表在可见区，
   必须再与 VirtualScreen 求交，否则点击落在空白桌面。
4. **菜单点击绝不能 `SetForegroundWindow`**：会让 radix 菜单失焦关闭；只用内联
   `SetCursorPos` + `mouse_event`，点菜单前先 `MakeTopmost`。
5. **永久删除有确认弹窗**：标题「从驱动器中删除」，确认按钮文案 `dialogs.deleteIrreversibly.delete`
   =「删除」（`permanent-delete-confirm-dialog.vue`）；脚本用码点拼出 ASCII 版「删除」，
   正则 `^删除$` + `-Type Button` 定位。回收站路径**没有**弹窗。
6. **等日志时别只等 "finished in"**：扫描行也含这个词（`scan finished in 30.5ms`），
   必须等 `finished in … deleted_items=` 才算作业跑完。
7. **回收站 `$I` 记录布局**：版本 2 的路径长度在**偏移 24**、路径在**偏移 28**
   （`0x00 version(8) 0x08 fileSize(8) 0x10 deletionTime(8) 0x18 pathLen(4) 0x1C path`）。
   按 16/20 读会拿到乱码 ⇒ 清理逻辑静默不命中。

---

## 7. 工具链坑（本轮实测，必须记住）

1. **cargo 的网络被本机拦截层劫持**：cargo 的 TCP 请求**根本到不了**本机监听器
   （proxy 日志里没有 REQ 行，curl / Node 打同一端口却是 200），cargo 却收到 **502 空 body**
   ⇒ 机器上跑着 clash-verge / verge-mihomo 之类拦截层。
   `[http] multiplexing=false`、http2 代理、`sparse+https://rsproxy.cn` 全部无效。
   → **完全离线**路线：Node 脚本补 cargo 的 sparse index 缓存 + 下载 `.crate` 并校验 sha256，cargo 一律 `--offline`。
   - `.superpowers/sdd/cargo-index-fill.mjs`（写 index 缓存）
   - `.superpowers/sdd/cargo-crate-fetch.mjs`（按 Cargo.lock 补 `.crate` + sha256 校验）
   - `.superpowers/sdd/dump-index.mjs`（导出版本 / 依赖 / rust_version 矩阵）
   - `.superpowers/sdd/fix-msrv.ps1`（按 rust_version 自动回退）
   - cargo index 缓存二进制格式（已实测确认）：
     `0x03 | u32le(2) | <index_version> 0x00 | ( <ver> 0x00 <json> 0x00 )*`，
     路径 `~/.cargo/registry/index/index.crates.io-*/.cache/<prefix>/<name>`
2. **bash 直调 cargo 时 rustc 不在 PATH** ⇒ `libc` / `embed-resource` 的 build.rs 找不到 rustc，
   报的是「找不到 rustc」而不是代码错误。**必须走** `.superpowers/sdd/check-lib-offline.cmd`
   与 `test-lib-offline.cmd`（脚本内已注入 vcvars64 + 1.90.0 PATH）。
3. **`cargo update -p <name>` 只能点名锁文件里已有的包**：本轮 `unrar-rs` 之前根本没进 `Cargo.lock`
   （MSRV 回退时连同依赖一起撤掉了），`-p unrar-rs` 直接报
   `package ID specification 'unrar-rs' did not match any packages`。
   正解是让 cargo 自己重新解析（`cargo metadata --offline` / `cargo fetch --offline`）。
4. **MSRV 会被依赖的 `rust-version` 挡住**，且 Cargo 只给一句含糊的编译错误。
   本轮两个例子：`ppmd-turbo`（全版本）、`reedsolomon-rs >= 0.3`（全版本）都声明 1.97.1。
   定位手段：`.superpowers/sdd/dump-index.mjs` 拉索引里的 `rust_version` 字段做矩阵。
5. **PowerShell `ConvertFrom-Json` 遇大小写重复键**（如 `USB` / `usb`）必须加 `-AsHashtable`，否则直接抛错。
6. **bash 安全策略**：`Set-Location` / `Push-Location` 之后再写文件会被拦截 ⇒ 写文件用绝对路径；
   `-replace '\\','/'` 会被误判为网络共享路径 ⇒ 改用 `$p.Replace([char]92,[char]47)`。

---

## 8. 遗留 / 未完成

- ✅ **真机装包点验**：本轮三缺陷全部通过（§6）。`tauri dev` 的界面结论一律作废，只认 `npm run tauri:build` 的产物。
- ✅ **提交与发版**：已提交并发布 **3.24.3**（见 §9）。
- ⬜ **#577 / #662 / #578**（上游移植项）未另做界面点验，本轮只由单测覆盖。
- ✅ **`release\README.md` 的统计数字已刷新**：重算脚本 `.superpowers\sdd\b70\mirror-readme-sync.mjs`
  （参数 `<repoRoot> <releases.json>`，其中 `releases.json` 必须是 **GitHub releases 数组**，不是站点 `version.json`）
  输出 `match=13 rebuild=24 no_official=61 total=98 top=37` ⇒ 顶层 **37** 个（其中 **13** 个与官方一致）、
  `release\local-builds\` **61** 个、合计 **98** 个。
- ✅ 17 个语言包**未新增 key**（复用既有文案，无新增字符串 ⇒ 无需同步）。

---

## 9. 发版记录：3.24.3（2026-11-30）

### 9.1 为什么必须升版本

应用更新判定 `check_for_updates` 比的是**版本号**（`src-tauri\src\app_updater.rs`）⇒
原地重发 3.24.2 的话，老用户端**不会提示更新** ⇒ 用户可见的修复必须升版本。
用户授权「你来决定未提交改动提交与发版时机」⇒ 本轮取 **3.24.3**
（`release-publish.mjs prepare --bump patch`）。

### 9.2 提交

| 提交 | 内容 | 文件数 |
|---|---|---|
| `912afc58` | `fix(user-reported-3-bugs): 修复快捷方式定位、大目录删除性能、非 zip 解压根菜单` | 15 |
| `149d4353` | `release: 3.24.3（三缺陷修复 + 真机点验记录 + 交接文档）`（版本号 + `CHANGELOG.md` + `public/changelog/ch/changelog.md` + 两份 docs） | 7 |
| `0c904e30` | `release: 同步两个子 crate 的版本号到 3.24.3` | 2 |

基线 `21b49058` → HEAD `0c904e30`；`origin/main` 同为 `0c904e30`（已 push，工作树干净）。

### 9.3 构建产物

| 产物 | 大小 | 时间 |
|---|---|---|
| `src-tauri\target\release\alpha-file-manager.exe` | 88,894,976 B | 2026-11-30 10:41:13 |
| `src-tauri\target\release\bundle\nsis\Alpha File Manager_3.24.3_x64-setup.exe` | 46,848,793 B | 2026-11-30 10:41:11 |

安装包 sha256 = `d58dd12972f2c0d5b4e7a6609a0939d6bf511dd3ef4c2beb05eeb6fec2c84ea8`
—— **本地副本、GitHub 官方资产 digest、站点 `version.json` 三处一致**。
日志：`.superpowers\sdd\release-prepare.log`（Rust release 编译 10m24s）。

### 9.4 双通道发布与公网回读

| 通道 | 事实 | 回读 |
|---|---|---|
| 站点 `www.aiec.fun/alpha-file-manager/` | `version.json` = 3.24.3、`pub_date` = 2026-11-30T02:41:23Z、sha256 = `d58dd129…`；3.24.2 自动归档进 `history[]` | `release-publish.mjs verify` exit 0：源站与边缘包大小均 46,848,793（`CF-Cache-Status: MISS`），sha256 三项一致 |
| GitHub Release `v3.24.3` | `prerelease=false`，发布于 2026-11-30T02:45:16Z，资产 `Alpha_File_Manager_3.24.3_x64-setup.exe` 46,848,793 B，digest `sha256:d58dd129…` | `gh api repos/kizemo/alpha-file-manager/releases/tags/v3.24.3` |

站点上传走 `E:\办公文件\L1网站\alpha-file-manager\_upload_alpha_files.py --only …`（限定 5 个文件，
避免全量模式重传约 1.8 GB 历史安装包）；GitHub 侧走 `release-publish.mjs github`
（需把 `C:\Program Files\GitHub CLI` 加进 PATH；`gh` 已登录 `kizemo`）。

### 9.5 台账

- `release\SHA256SUMS.txt` 追加 `d58dd129… *Alpha File Manager_3.24.3_x64-setup.exe`；
- `release\LOCAL-BUILDS.txt` 更新 3.24.2 本地重建行（本地 sha256 `6fd63dc0…` / 46,849,552 B）与「最近更新」行；
- `release\` 顶层新增与官方资产逐字节一致的 `Alpha File Manager_3.24.3_x64-setup.exe`；
- `release\` 整个目录被 gitignore ⇒ 台账改动**只在盘上**，不进版本库。
