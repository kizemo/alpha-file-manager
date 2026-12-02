// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

//! 批量删除的核心算法。
//!
//! FORK-MODIFICATION 2026-10-22。
//!
//! ## 为什么重写
//!
//! 之前的实现是「逐个顶层路径调一次 `fs::remove_dir_all`」，进度事件按**顶层
//! 路径数**发。于是删一棵含 25 万个文件的目录树时：
//!
//! - 进度条在整个删除期间几乎不动（顶层只有 1 个路径 ⇒ 0% 直接跳 100%；
//!   顶层有 25 个路径 ⇒ 每删完一个才跳 4%）。用户看到的是「4% 卡住 40 分钟」。
//! - 点「取消」只在**顶层路径之间**检查，删一个大目录时点了取消也得等它删完。
//! - 没法报「这个目录有 25 万个文件、72 GiB」，用户点下删除之前无从预判。
//!
//! 2026-10-22 收到的分析报告把根因归到「进度按字节计量」——**那不是本项目的
//! 实际实现**：本项目的进度从来按顶层路径计数，字节数根本没进过进度公式。
//! 症状一样（进度条不动），根因不同，修法也不同：不是换计量单位，是要按
//! **条目数**逐条计量，并且要能在删除过程中随时停下来。
//!
//! ## 新的做法
//!
//! 1. **预扫描**：先把要删的树走一遍，得到条目数与字节数。进度条因此有了
//!    真实的分母，用户也能在删除开始前就知道规模。
//! 2. **逐条目计量**：删除过程中按「已删除条目 / 预扫描条目总数」推进，
//!    字节数作为辅助指标（释放了多少）。
//! 3. **节流**：进度事件每 100ms 或每 500 个条目发一次，取先到者。
//!    25 万条目 ⇒ 事件数 ≤ 501，而不是 25 万次 IPC 往返。
//! 4. **可取消**：取消标志在**每个文件之前**检查，点了取消最多再删几十个文件
//!    就停。
//! 5. **有限并行**：同一目录下的各个子目录分给最多 4 个线程并行删除。
//!    机械硬盘删除海量小文件时，磁盘队列长度长期只有 0.75（没被喂饱），
//!    并行能让磁头同时寻道多个互不依赖的位置。
//!
//! ## 红线
//!
//! 本模块**刻意不引用 `tauri::AppHandle` 与 `tauri::async_runtime::*`**：
//! 被 `cargo test --lib` 链接到的代码一旦碰到它们，会把 tao 的窗口链拖进
//! 测试二进制，进程在加载期以 `STATUS_ENTRYPOINT_NOT_FOUND` 崩掉，一个测试
//! 都跑不了。执行器由调用方自己选（`delete_job.rs` 用 `spawn_blocking`）。

use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::Mutex;
use std::time::{Duration, Instant};

use crate::utils::delete_path_to_trash;

/// 进度节流的时间闸门。
pub const PROGRESS_INTERVAL: Duration = Duration::from_millis(100);

/// 进度节流的条目闸门。
pub const PROGRESS_ITEM_INTERVAL: u64 = 500;

/// 并行删除同一目录下子目录时的线程数上限。
pub const MAX_PARALLEL_WORKERS: usize = 4;

/// 单个顶层路径的预扫描结果。
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct ScanEntry {
    /// 路径文本（与传入的一致）。
    pub path: String,
    /// 文件数。
    pub files: u64,
    /// 目录数（含这一层本身）。
    pub directories: u64,
    /// 文件总字节。
    pub bytes: u64,
    /// 这个路径本身是否不可读（扫描阶段就报了错）。
    pub error: Option<String>,
}

impl ScanEntry {
    /// 条目总数：文件 + 目录。
    pub fn total_items(&self) -> u64 {
        self.files + self.directories
    }
}

/// 一次预扫描的总体结果。
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct ScanOutcome {
    pub entries: Vec<ScanEntry>,
    /// 扫描过程中被取消。
    pub cancelled: bool,
}

impl ScanOutcome {
    /// 全部条目的文件数之和。
    pub fn total_files(&self) -> u64 {
        self.entries.iter().map(|entry| entry.files).sum()
    }

    /// 全部条目的目录数之和。
    pub fn total_directories(&self) -> u64 {
        self.entries.iter().map(|entry| entry.directories).sum()
    }

    /// 全部条目的字节数之和。
    pub fn total_bytes(&self) -> u64 {
        self.entries.iter().map(|entry| entry.bytes).sum()
    }

    /// 全部条目的条目数之和（文件 + 目录）。
    pub fn total_items(&self) -> u64 {
        self.total_files() + self.total_directories()
    }

    /// 找出某个路径的扫描结果。
    pub fn entry_for(&self, path: &str) -> Option<&ScanEntry> {
        self.entries
            .iter()
            .find(|entry| entry.path.eq_ignore_ascii_case(path))
    }
}

/// 删除过程中的进度快照。
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct DeleteProgress {
    /// 已删除的条目数（文件 + 目录）。
    pub deleted_items: u64,
    /// 已释放的字节数。
    pub freed_bytes: u64,
    /// 预扫描得到的条目总数；没有预扫描时为 None。
    pub total_items: Option<u64>,
    /// 预扫描得到的总字节；没有预扫描时为 None。
    pub total_bytes: Option<u64>,
    /// 当前正在处理的路径（给界面显示一行「正在删除 xxx」）。
    pub current_path: String,
}

impl DeleteProgress {
    /// 条目口径的百分比；没有分母时返回 None（界面应显示不确定态而不是假百分比）。
    pub fn item_percent(&self) -> Option<u32> {
        let total = self.total_items.unwrap_or(0);

        if total == 0 {
            return None;
        }

        Some((((self.deleted_items.min(total)) * 100) / total) as u32)
    }

    /// 字节口径的百分比；没有分母时返回 None。
    pub fn byte_percent(&self) -> Option<u32> {
        let total = self.total_bytes.unwrap_or(0);

        if total == 0 {
            return None;
        }

        Some((((self.freed_bytes.min(total)) * 100) / total) as u32)
    }
}

/// 删除结果。
#[derive(Clone, Debug, Default)]
pub struct DeleteOutcome {
    /// 成功删除的**顶层**路径（与既有契约一致：界面按这个列表回填）。
    pub deleted_paths: Vec<String>,
    /// 真正删掉的条目数（文件 + 目录，逐条计数）。
    pub deleted_items: u64,
    /// 真正释放的字节数。
    pub freed_bytes: u64,
    /// 失败的条目数。
    pub failed_count: u32,
    /// 最后一条错误。
    pub last_error: Option<String>,
    /// 是否被取消。
    pub cancelled: bool,
}

/// 这条元数据是不是**重解析点**（符号链接 / 目录联接 / 挂载点）。
///
/// `symlink_metadata` 把**目录联接**（junction）报告成「是目录」，而
/// `file_type().is_symlink()` 对联接返回 false —— 旧实现因此分不出联接，
/// 会跟着联接钻进目标目录（删联接＝删目标里的内容；联接指回祖先还会无限
/// 递归）。Windows 上直接从文件属性取 `FILE_ATTRIBUTE_REPARSE_POINT` 才分得清。
#[cfg(windows)]
fn metadata_is_reparse_point(metadata: &fs::Metadata) -> bool {
    use std::os::windows::fs::MetadataExt;

    /// `FILE_ATTRIBUTE_REPARSE_POINT`。
    const FILE_ATTRIBUTE_REPARSE_POINT: u32 = 0x400;

    metadata.file_attributes() & FILE_ATTRIBUTE_REPARSE_POINT != 0
}

#[cfg(not(windows))]
fn metadata_is_reparse_point(metadata: &fs::Metadata) -> bool {
    metadata.file_type().is_symlink()
}

/// 目录项是不是「真目录」：是目录，而且**不是**重解析点（不跟随符号链接 / 联接）。
fn entry_is_real_directory(metadata: &fs::Metadata) -> bool {
    metadata.file_type().is_dir() && !metadata_is_reparse_point(metadata)
}

/// 这个条目是不是「指向目录的链接」（目录型符号链接或目录联接）。
///
/// 这类条目**不是**真目录：删它只能删链接本身，绝不能递归进目标目录。
///
/// Windows 上两种形态都要用 `remove_dir` 删：
/// - 目录型**符号链接**：`remove_file` 只能删文件型条目，对目录型链接会直接失败
///   （std 的规定，落到 Windows 上就是 ERROR_ACCESS_DENIED）；
/// - 目录**联接**（junction）：它不是符号链接（`is_symlink()` 返回 false），
///   但同样是重解析点，同样只能删链接本身。
///
/// FORK-MODIFICATION 2026-12-01（批次 95，上游 #656）：Windows 上按链接**自身**的
/// 类型判定（`FileTypeExt::is_symlink_dir`），不跟随链接。
#[cfg(windows)]
fn link_points_to_directory(metadata: &fs::Metadata) -> bool {
    use std::os::windows::fs::FileTypeExt;

    // 目录型符号链接：链接自身带「是目录」这一位。
    if metadata.file_type().is_symlink_dir() {
        return true;
    }

    // 目录联接：不是符号链接，但同样是重解析点。
    metadata.file_type().is_dir() && metadata_is_reparse_point(metadata)
}

/// 这个条目是不是「指向目录的链接」。
///
/// Unix 上符号链接的 `symlink_metadata` **不跟随**链接 ⇒ 目录型符号链接身上
/// 没有「是目录」这一位 ⇒ `remove_file`（unlink）就能删掉链接本身。
#[cfg(not(windows))]
fn link_points_to_directory(metadata: &fs::Metadata) -> bool {
    metadata.file_type().is_dir() && metadata_is_reparse_point(metadata)
}

/// 递归统计目录树。
fn scan_directory_recursive<F>(
    path: &Path,
    entry: &mut ScanEntry,
    cancel: &AtomicBool,
    reporter: &ScanReporter<F>,
) where
    F: Fn(DeleteProgress) + Sync,
{
    if cancel.load(Ordering::Relaxed) {
        return;
    }

    // FORK-MODIFICATION 2026-11-30（缺陷二）：一次目录读就拿到「名字 + 属性 + 大小」。
    //
    // 旧实现用 `fs::read_dir` + 每个条目一次 `symlink_metadata`：86,473 个条目的树
    // 要 86,473 次额外读（实测 28.85s，占整次删除的 41%）。`read_directory_entries`
    // 用一次 FindFirstFileW/FindNextFileW 遍历就拿到全部属性与大小 —— 读次数从
    // 86,473 降到该树的目录数（7,649）。
    let entries = match crate::dir_enumerator::read_directory_entries(path) {
        Ok(value) => value,
        Err(error) => {
            if entry.error.is_none() {
                entry.error = Some(error.to_string());
            }
            return;
        }
    };

    for child in entries {
        if cancel.load(Ordering::Relaxed) {
            return;
        }

        let child_path = path.join(&child.file_name);

        if child.is_real_directory() {
            entry.directories += 1;
            scan_directory_recursive(&child_path, entry, cancel, reporter);
            reporter.add_item(0, &child_path.to_string_lossy());
        }
        else {
            // 重解析点（符号链接 / 目录联接）不递归进去，也不占实际空间。
            let size = if child.is_reparse_point { 0 } else { child.size };

            entry.files += 1;
            entry.bytes += size;

            reporter.add_item(size, &child_path.to_string_lossy());
        }
    }
}

/// 预扫描过程中的共享计数与回调。
struct ScanCounters {
    items: AtomicU64,
    bytes: AtomicU64,
}

/// 预扫描的进度报告器。
///
/// 扫描阶段同样要节流：25 万个条目逐条 emit 会在前端造成和删除阶段一样的
/// 卡顿。节流规则与删除阶段一致（100ms / 500 条目）。
struct ScanReporter<'a, F> {
    counters: ScanCounters,
    throttle: Mutex<ProgressThrottle>,
    on_progress: &'a F,
}

impl<'a, F> ScanReporter<'a, F>
where
    F: Fn(DeleteProgress) + Sync,
{
    fn new(on_progress: &'a F) -> Self {
        Self {
            counters: ScanCounters {
                items: AtomicU64::new(0),
                bytes: AtomicU64::new(0),
            },
            throttle: Mutex::new(ProgressThrottle::new(None)),
            on_progress,
        }
    }

    fn add_item(&self, size: u64, current_path: &str) {
        let items = self.counters.items.fetch_add(1, Ordering::Relaxed) + 1;
        self.counters.bytes.fetch_add(size, Ordering::Relaxed);

        let Ok(mut throttle) = self.throttle.lock() else {
            return;
        };

        if !throttle.should_emit(items) {
            return;
        }

        throttle.mark_emitted(items);

        let progress = DeleteProgress {
            deleted_items: items,
            freed_bytes: self.counters.bytes.load(Ordering::Relaxed),
            total_items: None,
            total_bytes: None,
            current_path: current_path.to_string(),
        };

        (self.on_progress)(progress);
    }

    fn finish(&self) {
        let items = self.counters.items.load(Ordering::Relaxed);
        let bytes = self.counters.bytes.load(Ordering::Relaxed);

        let progress = DeleteProgress {
            deleted_items: items,
            freed_bytes: bytes,
            total_items: None,
            total_bytes: None,
            current_path: String::new(),
        };

        (self.on_progress)(progress);
    }
}

/// 预扫描一批顶层路径（不带进度回调的便捷入口）。
///
/// 每一项独立统计，这样「移到回收站」这种整棵树一次性搬走的操作也能把
/// 条目数与字节数如实记到它头上。
///
/// FORK-MODIFICATION(2026-11-01): 删除作业的生产路径统一走
/// `scan_paths_with_progress`——它才能把扫描进度实时推给界面。本函数因此只剩
/// `delete_tree` 的单元测试在用，这里显式 `allow(dead_code)`，表明它是刻意保留的
/// 测试入口，不是遗漏的死代码。
#[allow(dead_code)]
pub fn scan_paths(paths: &[String], cancel: &AtomicBool) -> ScanOutcome {
    let noop = |_progress: DeleteProgress| {};
    let reporter = ScanReporter::new(&noop);

    scan_paths_with_reporter(paths, cancel, &reporter)
}

/// 预扫描一批顶层路径，并把扫描进度按节流后的节奏回调出去。
pub fn scan_paths_with_progress<F>(
    paths: &[String],
    cancel: &AtomicBool,
    on_progress: &F,
) -> ScanOutcome
where
    F: Fn(DeleteProgress) + Sync,
{
    let reporter = ScanReporter::new(on_progress);
    let outcome = scan_paths_with_reporter(paths, cancel, &reporter);

    reporter.finish();

    outcome
}

fn scan_paths_with_reporter<F>(
    paths: &[String],
    cancel: &AtomicBool,
    reporter: &ScanReporter<F>,
) -> ScanOutcome
where
    F: Fn(DeleteProgress) + Sync,
{
    let mut outcome = ScanOutcome::default();

    for path in paths {
        if cancel.load(Ordering::Relaxed) {
            outcome.cancelled = true;
            return outcome;
        }

        let mut entry = ScanEntry {
            path: path.clone(),
            ..Default::default()
        };

        let metadata = match fs::symlink_metadata(path) {
            Ok(value) => value,
            Err(error) => {
                entry.error = Some(error.to_string());
                outcome.entries.push(entry);
                continue;
            }
        };

        if entry_is_real_directory(&metadata) {
            entry.directories = 1;
            scan_directory_recursive(Path::new(path), &mut entry, cancel, reporter);
        }
        else {
            entry.files = 1;
            entry.bytes = metadata.len();
            reporter.add_item(metadata.len(), path);
        }

        outcome.entries.push(entry);
    }

    outcome.cancelled = cancel.load(Ordering::Relaxed);
    outcome
}

/// 删除过程中的共享计数。
#[derive(Debug)]
struct DeleteCounters {
    deleted_items: AtomicU64,
    freed_bytes: AtomicU64,
    failed_count: AtomicU64,
    last_error: Mutex<Option<String>>,
    current_path: Mutex<String>,
}

impl DeleteCounters {
    fn new() -> Self {
        Self {
            deleted_items: AtomicU64::new(0),
            freed_bytes: AtomicU64::new(0),
            failed_count: AtomicU64::new(0),
            last_error: Mutex::new(None),
            current_path: Mutex::new(String::new()),
        }
    }

    fn record_failure(&self, error: String) {
        self.failed_count.fetch_add(1, Ordering::Relaxed);

        if let Ok(mut slot) = self.last_error.lock() {
            *slot = Some(error);
        }
    }

    fn set_current_path(&self, path: &str) {
        if let Ok(mut slot) = self.current_path.lock() {
            *slot = path.to_string();
        }
    }
}

/// 进度节流器。
///
/// 「每 100ms **或** 每 500 个条目，取先到者」——两个闸门任一满足就发一次。
/// 全局共用一个（并行删除时每个线程各用一个会让事件频率翻几倍）。
#[derive(Debug)]
struct ProgressThrottle {
    last_emit: Instant,
    last_items: u64,
    totals: Option<(u64, u64)>,
}

impl ProgressThrottle {
    fn new(totals: Option<(u64, u64)>) -> Self {
        Self {
            last_emit: Instant::now(),
            last_items: 0,
            totals,
        }
    }

    /// 到了该发的时候吗？
    fn should_emit(&self, deleted_items: u64) -> bool {
        // FORK-MODIFICATION 2026-11-30（缺陷二配套）：删掉第一个条目后必须**立刻**
        // 发一次进度。
        //
        // 旧实现只认「100 毫秒」和「500 个条目」两道闸门，于是删几百个小文件时
        // 全程一条进度都不发：界面停在原地，用户看不到「正在删除」，
        // 「取消」也没有可点的时机 —— 取消语义直接失效。
        let first_item = self.last_items == 0 && deleted_items > 0;

        let item_gate = deleted_items.saturating_sub(self.last_items) >= PROGRESS_ITEM_INTERVAL;
        let time_gate = self.last_emit.elapsed() >= PROGRESS_INTERVAL;

        first_item || item_gate || time_gate
    }

    fn mark_emitted(&mut self, deleted_items: u64) {
        self.last_emit = Instant::now();
        self.last_items = deleted_items;
    }

    fn snapshot(&self, counters: &DeleteCounters, deleted_items: u64) -> DeleteProgress {
        DeleteProgress {
            deleted_items,
            freed_bytes: counters.freed_bytes.load(Ordering::Relaxed),
            total_items: self.totals.map(|value| value.0),
            total_bytes: self.totals.map(|value| value.1),
            current_path: counters
                .current_path
                .lock()
                .map(|value| value.clone())
                .unwrap_or_default(),
        }
    }
}

/// 节流后发一次进度。
fn report_progress<F>(
    counters: &DeleteCounters,
    throttle: &Mutex<ProgressThrottle>,
    on_progress: &F,
) where
    F: Fn(DeleteProgress) + Sync,
{
    let deleted_items = counters.deleted_items.load(Ordering::Relaxed);

    let Ok(mut throttle) = throttle.lock() else {
        return;
    };

    if !throttle.should_emit(deleted_items) {
        return;
    }

    throttle.mark_emitted(deleted_items);
    on_progress(throttle.snapshot(counters, deleted_items));
}

/// 回收站搬运的心跳间隔。
const TRASH_HEARTBEAT_INTERVAL: Duration = Duration::from_secs(2);

/// 心跳线程的轮询粒度：让它在 shell 调用返回后能尽快退出。
const TRASH_HEARTBEAT_POLL: Duration = Duration::from_millis(100);

/// 无视节流闸门，立刻发一次进度。
///
/// 只用在「马上要进入一段拿不到任何回调的黑箱」之前与之中 —— 回收站搬运就是
/// 这样的黑箱：整棵树交给 shell 之后，直到它返回都不会有任何原生回调。
fn emit_progress_now<F>(
    counters: &DeleteCounters,
    throttle: &Mutex<ProgressThrottle>,
    on_progress: &F,
) where
    F: Fn(DeleteProgress) + Sync,
{
    let deleted_items = counters.deleted_items.load(Ordering::Relaxed);

    let Ok(mut throttle) = throttle.lock() else {
        return;
    };

    throttle.mark_emitted(deleted_items);
    on_progress(throttle.snapshot(counters, deleted_items));
}

/// 「路径已经不在了」—— 对删除来说这是**目标态已达成**，不是失败。
///
/// FIX 2026-11-03：永久删除假失败的三个成因之一。用户重复触发同一个删除时，
/// 后一个作业扫到了文件、真正去删时前一个作业已经把它删掉了，于是拿到
/// `os error 2`（系统找不到指定的文件）并弹「删除失败」。文件其实已经没了。
fn is_already_gone(error: &std::io::Error) -> bool {
    error.kind() == std::io::ErrorKind::NotFound
}

/// 此刻删不掉、稍后重试就能删掉的错误。
///
/// FIX 2026-11-03：`os error 5`（拒绝访问）在 Windows 上绝大多数是**共享冲突**
/// —— 别的进程（杀软、预览、同一路径的另一个删除作业）还持有不带
/// `FILE_SHARE_DELETE` 的句柄。`file_operations.rs` 的复制链路早就有同型的
/// 有界重试，删除链路一直没有，所以别的进程一碰就报错。
#[cfg(windows)]
fn is_transient_delete_error(error: &std::io::Error) -> bool {
    matches!(error.raw_os_error(), Some(5) | Some(32) | Some(33))
}

#[cfg(not(windows))]
fn is_transient_delete_error(error: &std::io::Error) -> bool {
    error.kind() == std::io::ErrorKind::PermissionDenied
}

/// 重试次数与间隔：总计最长约 1.65 秒，够跨过杀软扫描 / 预览句柄那一档，
/// 又不至于让真被锁死的文件把作业拖成长任务。
const REMOVE_RETRY_ATTEMPTS: u32 = 12;
const REMOVE_RETRY_UNIT: Duration = Duration::from_millis(25);

/// 删一个文件，带两件事：**已不存在算成功** + **瞬态错误有界重试**。
///
/// 重试期间尊重取消：每轮等待前后都查一次 `cancel`，取消后不再重试，
/// 由调用方把它翻译成 `"cancelled"`。
fn remove_file_resilient(path: &Path, cancel: &AtomicBool) -> std::io::Result<()> {
    let mut last_error: Option<std::io::Error> = None;

    for attempt in 0..REMOVE_RETRY_ATTEMPTS {
        if attempt > 0 {
            std::thread::sleep(REMOVE_RETRY_UNIT * attempt);

            if cancel.load(Ordering::Relaxed) {
                break;
            }
        }

        match fs::remove_file(path) {
            Ok(()) => return Ok(()),
            // 已经没有这个文件了 —— 没有什么可做的。
            Err(error) if is_already_gone(&error) => return Ok(()),
            Err(error) if is_transient_delete_error(&error) => last_error = Some(error),
            Err(error) => return Err(error),
        }
    }

    Err(last_error.unwrap_or_else(|| std::io::Error::from_raw_os_error(5)))
}

/// 永久删除一棵目录树（不跟随符号链接）。
///
/// `on_progress` 只在节流闸门放行时被调用。
fn delete_tree_permanently<F>(
    path: &Path,
    counters: &DeleteCounters,
    cancel: &AtomicBool,
    throttle: &Mutex<ProgressThrottle>,
    on_progress: &F,
) -> Result<(), String>
where
    F: Fn(DeleteProgress) + Sync,
{
    let metadata = match fs::symlink_metadata(path) {
        Ok(value) => value,
        // 目标已经不在：记一项「已删除」并当作成功，避免把「已被别人删掉」报成失败。
        Err(error) if is_already_gone(&error) => {
            counters.deleted_items.fetch_add(1, Ordering::Relaxed);
            report_progress(counters, throttle, on_progress);
            return Ok(());
        }
        Err(error) => {
            let message = error.to_string();
            counters.record_failure(message.clone());
            return Err(message);
        }
    };

    // 目录联接（junction）与「指向目录的符号链接」都不是真目录：只删链接本身，
    // 绝不递归进目标目录。
    //
    // FORK-MODIFICATION 2026-11-30（缺陷二）：旧实现把联接当普通目录递归删除，
    // 等于替用户删掉目标目录里的内容；联接指回祖先时还会无限递归。
    //
    // FORK-MODIFICATION 2026-12-01（批次 95，上游 #656）：判定改用链接**自身**的
    // 类型（见 `link_points_to_directory`）。Windows 上「指向目录的符号链接」必须
    // 走 `remove_dir` —— `remove_file` 只能删文件型条目，对目录型链接会失败。
    if link_points_to_directory(&metadata) {
        match fs::remove_dir(path) {
            Ok(()) => {
                counters.deleted_items.fetch_add(1, Ordering::Relaxed);
                report_progress(counters, throttle, on_progress);
            }
            Err(error) if is_already_gone(&error) => {
                counters.deleted_items.fetch_add(1, Ordering::Relaxed);
                report_progress(counters, throttle, on_progress);
            }
            Err(error) => {
                let message = error.to_string();
                counters.record_failure(message.clone());
                return Err(message);
            }
        }

        return Ok(());
    }

    if entry_is_real_directory(&metadata) {
        delete_directory(path, counters, cancel, throttle, on_progress)?;

        if cancel.load(Ordering::Relaxed) {
            return Err("cancelled".to_string());
        }

        if let Err(error) = fs::remove_dir(path) {
            if is_already_gone(&error) {
                // 同上一条：整棵子树删到一半目录已被移走，算它删完了。
                counters.deleted_items.fetch_add(1, Ordering::Relaxed);
                report_progress(counters, throttle, on_progress);
                return Ok(());
            }

            if cancel.load(Ordering::Relaxed) {
                return Err("cancelled".to_string());
            }

            let message = error.to_string();
            counters.record_failure(message.clone());
            return Err(message);
        }

        counters.deleted_items.fetch_add(1, Ordering::Relaxed);
        report_progress(counters, throttle, on_progress);
    }
    else {
        let size = metadata.len();

        if let Err(error) = remove_file_resilient(path, cancel) {
            // 重试期间被取消：这是用户意图，不是失败，不要计入 failed_count。
            if cancel.load(Ordering::Relaxed) {
                return Err("cancelled".to_string());
            }

            let message = error.to_string();
            counters.record_failure(message.clone());
            return Err(message);
        }

        counters.deleted_items.fetch_add(1, Ordering::Relaxed);
        counters.freed_bytes.fetch_add(size, Ordering::Relaxed);
        report_progress(counters, throttle, on_progress);
    }

    Ok(())
}

/// 删除一个目录：先删文件，再并行删子目录，最后由调用方删自己。
fn delete_directory<F>(
    path: &Path,
    counters: &DeleteCounters,
    cancel: &AtomicBool,
    throttle: &Mutex<ProgressThrottle>,
    on_progress: &F,
) -> Result<(), String>
where
    F: Fn(DeleteProgress) + Sync,
{
    counters.set_current_path(&path.to_string_lossy());

    // FORK-MODIFICATION 2026-11-30（缺陷二）：一次目录读就拿到「名字 + 属性 + 大小」。
    //
    // 旧实现用 `fs::read_dir` + 每个条目一次 `symlink_metadata`，于是一个文件在
    // 整条链路上被 stat 3 次（扫描 1 次 + 删除阶段分类 1 次 + 取大小 1 次）——
    // 86,473 个条目的树就是 25.9 万次 stat，其中 17.3 万次纯冗余。
    let entries = match crate::dir_enumerator::read_directory_entries(path) {
        Ok(value) => value,
        Err(error) => {
            let message = error.to_string();
            counters.record_failure(message.clone());
            return Err(message);
        }
    };

    let mut files: Vec<(PathBuf, u64)> = Vec::new();
    let mut link_directories: Vec<PathBuf> = Vec::new();
    let mut directories: Vec<PathBuf> = Vec::new();

    for child in entries {
        let child_path = path.join(&child.file_name);

        if child.is_real_directory() {
            directories.push(child_path);
        }
        else if child.is_directory && child.is_reparse_point {
            // 目录联接：只删链接本身，不递归进目标目录。
            link_directories.push(child_path);
        }
        else {
            // 大小直接用枚举时拿到的值，删除阶段不用再 stat 一次。
            files.push((child_path, child.size));
        }
    }

    // 文件先删：它们之间没有依赖关系，删完目录才空。
    //
    // FORK-MODIFICATION 2026-11-30（缺陷二）：大小在枚举目录时就拿到了，
    // 这里不再 stat 一次。
    for (file, size) in files {
        if cancel.load(Ordering::Relaxed) {
            return Err("cancelled".to_string());
        }

        match fs::remove_file(&file) {
            Ok(()) => {
                counters.deleted_items.fetch_add(1, Ordering::Relaxed);
                counters.freed_bytes.fetch_add(size, Ordering::Relaxed);
                report_progress(counters, throttle, on_progress);
            }
            Err(error) => {
                counters.record_failure(error.to_string());
            }
        }
    }

    // 目录联接：删链接本身（`remove_dir`，不带 all），绝不碰目标目录里的内容。
    for link in link_directories {
        if cancel.load(Ordering::Relaxed) {
            return Err("cancelled".to_string());
        }

        match fs::remove_dir(&link) {
            Ok(()) => {
                counters.deleted_items.fetch_add(1, Ordering::Relaxed);
                report_progress(counters, throttle, on_progress);
            }
            Err(error) => {
                counters.record_failure(error.to_string());
            }
        }
    }

    // 子目录并行删除：机械硬盘删除海量小文件时，磁盘队列长度长期只有 0.75，
    // 说明磁头一直在单线程串行寻道。几个互不依赖的子树同时删，队列才排得起来。
    if !directories.is_empty() {
        let worker_count = worker_count_for(directories.len());

        if worker_count <= 1 {
            for directory in directories {
                if cancel.load(Ordering::Relaxed) {
                    return Err("cancelled".to_string());
                }

                let _ = delete_tree_permanently(
                    &directory,
                    counters,
                    cancel,
                    throttle,
                    on_progress,
                );
            }
        }
        else {
            let chunk_size = directories.len().div_ceil(worker_count);

            std::thread::scope(|scope| {
                let mut handles = Vec::new();

                for chunk in directories.chunks(chunk_size) {
                    let counters = &counters;
                    let cancel = &cancel;

                    handles.push(scope.spawn(move || {
                        for directory in chunk {
                            if cancel.load(Ordering::Relaxed) {
                                break;
                            }

                            let _ = delete_tree_permanently(
                                directory,
                                counters,
                                cancel,
                                throttle,
                                on_progress,
                            );
                        }
                    }));
                }

                for handle in handles {
                    let _ = handle.join();
                }
            });
        }
    }

    Ok(())
}

/// 子目录数量决定用几个线程。
///
/// 单个子目录就没有并行的余地；两个以上才开，且不超过 4 —— 再多就是磁头
/// 自己撞自己了。
pub fn worker_count_for(directory_count: usize) -> usize {
    if directory_count <= 1 {
        return 1;
    }

    directory_count.min(MAX_PARALLEL_WORKERS)
}

/// 永久删除一批顶层路径。
///
/// `on_progress` 按节流后的节奏被调用。
pub fn delete_paths_permanently<F>(
    paths: &[String],
    cancel: &AtomicBool,
    totals: Option<(u64, u64)>,
    on_progress: &F,
) -> DeleteOutcome
where
    F: Fn(DeleteProgress) + Sync,
{
    let counters = DeleteCounters::new();
    let throttle = Mutex::new(ProgressThrottle::new(totals));
    let mut outcome = DeleteOutcome::default();

    for path in paths {
        if cancel.load(Ordering::Relaxed) {
            outcome.cancelled = true;
            break;
        }

        counters.set_current_path(path);

        // FIX 2026-11-03：永久删除期间补心跳，形态与 [`delete_paths_to_trash`] 一致。
        //
        // 旧实现每个顶层路径只在删完之后发一条进度。单文件永久删除平时是亚毫秒，
        // 但当 `remove_file` 被别的进程挡在内核里（实测 2026-11-03 一个 7.4 MB 的
        // xlsx 阻塞了 11.8 秒），这段时间**一条事件都没有** —— 界面停在扫描那一刻，
        // 用户以为没反应，于是再按一次 Shift+Del，撞上第二、第三个作业。
        emit_progress_now(&counters, &throttle, on_progress);

        let done = AtomicBool::new(false);

        let deleted = std::thread::scope(|scope| {
            scope.spawn(|| {
                let mut waited = Duration::ZERO;

                loop {
                    std::thread::sleep(TRASH_HEARTBEAT_POLL);

                    if done.load(Ordering::Relaxed) {
                        return;
                    }

                    waited += TRASH_HEARTBEAT_POLL;

                    if waited < TRASH_HEARTBEAT_INTERVAL {
                        continue;
                    }

                    waited = Duration::ZERO;
                    emit_progress_now(&counters, &throttle, on_progress);
                }
            });

            let result = delete_tree_permanently(
                Path::new(path),
                &counters,
                cancel,
                &throttle,
                on_progress,
            );
            done.store(true, Ordering::Relaxed);
            result
        });

        match deleted {
            Ok(()) => outcome.deleted_paths.push(path.clone()),
            Err(error) => {
                if error == "cancelled" {
                    outcome.cancelled = true;
                    break;
                }
            }
        }
    }

    outcome.deleted_items = counters.deleted_items.load(Ordering::Relaxed);
    outcome.freed_bytes = counters.freed_bytes.load(Ordering::Relaxed);
    outcome.failed_count = counters.failed_count.load(Ordering::Relaxed) as u32;
    outcome.last_error = counters
        .last_error
        .lock()
        .ok()
        .and_then(|value| value.clone());

    // 最后一次一定要发出去，否则界面会停在 99%。
    let deleted_items = counters.deleted_items.load(Ordering::Relaxed);

    if let Ok(throttle) = throttle.lock() {
        on_progress(throttle.snapshot(&counters, deleted_items));
    }

    outcome
}

/// 把一批顶层路径移进回收站。
///
/// 回收站是**整棵树一次性搬走**的，拿不到逐条目进度，所以条目数与字节数
/// 取自预扫描，在每个顶层路径搬完之后一次性计入。
///
/// FORK-MODIFICATION 2026-11-02：搬运期间补心跳。
///
/// 旧实现只在「整棵树搬完」之后发一次进度。一个 5 万文件的目录交给 shell 之后
/// 可能搬几分钟，这段时间**一条事件都没有** —— 界面停在扫描结束那一刻、
/// 日志里连 `phase=deleting` 都不出现，用户看到的正是「点了删除就卡死」。
/// 现在进入 shell 之前先强制发一条（界面据此切到 deleting 阶段），搬运期间
/// 每 [`TRASH_HEARTBEAT_INTERVAL`] 再发一条，让「还在搬」这件事始终可见。
pub fn delete_paths_to_trash<F>(
    paths: &[String],
    scan: &ScanOutcome,
    cancel: &AtomicBool,
    on_progress: &F,
) -> DeleteOutcome
where
    F: Fn(DeleteProgress) + Sync,
{
    let counters = DeleteCounters::new();
    let throttle = Mutex::new(ProgressThrottle::new(Some((
        scan.total_items(),
        scan.total_bytes(),
    ))));
    let mut outcome = DeleteOutcome::default();

    for path in paths {
        if cancel.load(Ordering::Relaxed) {
            outcome.cancelled = true;
            break;
        }

        counters.set_current_path(path);

        // 先把「开始搬这一个」发出去：进入 shell 之后就没有原生回调了，
        // 这一条是界面与日志从 scanning 切到 deleting 的唯一信号。
        emit_progress_now(&counters, &throttle, on_progress);

        let done = AtomicBool::new(false);

        let moved = std::thread::scope(|scope| {
            scope.spawn(|| {
                let mut waited = Duration::ZERO;

                loop {
                    std::thread::sleep(TRASH_HEARTBEAT_POLL);

                    if done.load(Ordering::Relaxed) {
                        return;
                    }

                    waited += TRASH_HEARTBEAT_POLL;

                    if waited < TRASH_HEARTBEAT_INTERVAL {
                        continue;
                    }

                    waited = Duration::ZERO;
                    emit_progress_now(&counters, &throttle, on_progress);
                }
            });

            let result = delete_path_to_trash(Path::new(path), path);
            done.store(true, Ordering::Relaxed);
            result
        });

        match moved {
            Ok(()) => {
                outcome.deleted_paths.push(path.clone());

                if let Some(entry) = scan.entry_for(path) {
                    counters
                        .deleted_items
                        .fetch_add(entry.total_items(), Ordering::Relaxed);
                    counters
                        .freed_bytes
                        .fetch_add(entry.bytes, Ordering::Relaxed);
                }
            }
            Err(error) => {
                counters.record_failure(error.clone());
                outcome.failed_count += 1;

                if outcome.last_error.is_none() {
                    outcome.last_error = Some(error);
                }
            }
        }

        report_progress(&counters, &throttle, on_progress);
    }

    outcome.deleted_items = counters.deleted_items.load(Ordering::Relaxed);
    outcome.freed_bytes = counters.freed_bytes.load(Ordering::Relaxed);
    outcome.last_error = outcome.last_error.clone().or_else(|| {
        counters
            .last_error
            .lock()
            .ok()
            .and_then(|value| value.clone())
    });

    let deleted_items = counters.deleted_items.load(Ordering::Relaxed);

    if let Ok(throttle) = throttle.lock() {
        on_progress(throttle.snapshot(&counters, deleted_items));
    }

    outcome
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs::File;
    use std::io::Write;
    use std::sync::Mutex as StdMutex;

    fn make_file(path: &Path, size: usize) {
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent).expect("应当能建目录");
        }

        let mut file = File::create(path).expect("应当能建文件");
        file.write_all(&vec![b'x'; size]).expect("应当能写文件");
    }

    fn temp_dir(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "afm-delete-tree-{}-{}",
            name,
            std::process::id()
        ));

        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).expect("应当能建临时目录");
        dir
    }

    /// FORK-MODIFICATION 2026-11-30（缺陷二）：目录联接（junction）**不是**真目录。
    ///
    /// 旧实现用 `symlink_metadata` 判断「是不是目录」，而它把联接报告成目录 ——
    /// 删除会跟着联接钻进目标目录，把目标里的内容一起删掉；联接指回祖先还会无限递归。
    /// 这里锁住「只删链接本身、不动目标内容」这条语义。
    #[cfg(windows)]
    fn create_junction(link: &Path, target: &Path) {
        let output = std::process::Command::new("cmd")
            .args([
                "/c",
                "mklink",
                "/J",
                &link.to_string_lossy(),
                &target.to_string_lossy(),
            ])
            .output()
            .expect("应当能调用 mklink");

        assert!(
            output.status.success(),
            "mklink /J 失败: {}",
            String::from_utf8_lossy(&output.stderr)
        );
    }

    #[cfg(windows)]
    #[test]
    fn scan_and_delete_never_follow_a_directory_junction() {
        let root = temp_dir("junction");
        let target = root.join("target");
        let container = root.join("container");

        fs::create_dir_all(&target).unwrap();
        fs::create_dir_all(&container).unwrap();
        make_file(&target.join("keep.txt"), 11);

        let junction = container.join("link");
        create_junction(&junction, &target);

        // 扫描：联接算**一个**条目，但不钻进目标目录。
        let outcome = scan_paths(&[container.to_string_lossy().into_owned()], &AtomicBool::new(false));

        assert_eq!(
            outcome.total_files(),
            1,
            "联接本身算一个条目，不该算成目标里的文件"
        );
        assert_eq!(
            outcome.total_directories(),
            1,
            "只有 container 自己算目录；联接不是真目录，扫描不该把它当成目录"
        );

        // 删除：只删链接本身，目标目录里的内容必须原封不动。
        let deleted = delete_paths_permanently(
            &[container.to_string_lossy().into_owned()],
            &AtomicBool::new(false),
            None,
            &|_| {},
        );

        assert_eq!(deleted.failed_count, 0, "删除不该有失败项");
        assert!(
            fs::symlink_metadata(&junction).is_err(),
            "联接本身应当被删掉"
        );
        assert!(
            target.join("keep.txt").exists(),
            "目标目录里的文件不该被连带删除"
        );
        assert!(target.exists(), "目标目录本身不该被连带删除");

        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn scan_counts_files_directories_and_bytes() {
        let root = temp_dir("scan");
        make_file(&root.join("a.txt"), 10);
        make_file(&root.join("sub").join("b.txt"), 20);
        make_file(&root.join("sub").join("deep").join("c.txt"), 30);

        let outcome = scan_paths(&[root.to_string_lossy().into_owned()], &AtomicBool::new(false));

        assert_eq!(outcome.total_files(), 3);
        assert_eq!(outcome.total_directories(), 3);
        assert_eq!(outcome.total_bytes(), 60);
        assert_eq!(outcome.total_items(), 6);

        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn scan_treats_single_file_as_one_item() {
        let root = temp_dir("scan-file");
        let file = root.join("only.txt");
        make_file(&file, 7);

        let outcome = scan_paths(&[file.to_string_lossy().into_owned()], &AtomicBool::new(false));

        assert_eq!(outcome.total_files(), 1);
        assert_eq!(outcome.total_directories(), 0);
        assert_eq!(outcome.total_bytes(), 7);

        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn scan_reports_missing_path_as_error() {
        let root = temp_dir("scan-missing");
        let missing = root.join("nope.txt");

        let outcome = scan_paths(&[missing.to_string_lossy().into_owned()], &AtomicBool::new(false));

        assert_eq!(outcome.entries.len(), 1);
        assert!(outcome.entries[0].error.is_some());
        assert_eq!(outcome.total_items(), 0);

        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn delete_removes_everything_and_counts_items() {
        let root = temp_dir("delete");
        make_file(&root.join("a.txt"), 10);
        make_file(&root.join("sub").join("b.txt"), 20);
        make_file(&root.join("sub").join("deep").join("c.txt"), 30);

        let path = root.to_string_lossy().into_owned();
        let scan = scan_paths(&[path.clone()], &AtomicBool::new(false));

        let seen: StdMutex<Vec<DeleteProgress>> = StdMutex::new(Vec::new());
        let outcome = {
            let recorder = &seen;
            let progress = move |snapshot: DeleteProgress| {
                recorder.lock().expect("锁不该失败").push(snapshot);
            };

            delete_paths_permanently(
                &[path.clone()],
                &AtomicBool::new(false),
                Some((scan.total_items(), scan.total_bytes())),
                &progress,
            )
        };

        assert!(!root.exists(), "目录树应当被删干净");
        assert_eq!(outcome.failed_count, 0);
        assert_eq!(outcome.deleted_items, 6);
        assert_eq!(outcome.freed_bytes, 60);
        assert_eq!(outcome.deleted_paths, vec![path]);

        // 最后一个进度快照必须发出去，否则界面停在 99%。
        let snapshots = seen.lock().expect("锁不该失败").clone();
        let last = snapshots.last().expect("应当至少有一次进度回调");
        assert_eq!(last.deleted_items, 6);
        assert_eq!(last.freed_bytes, 60);

        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn delete_reports_progress_monotonically() {
        let root = temp_dir("progress");
        for index in 0..40 {
            make_file(&root.join(format!("f{}.txt", index)), 1);
        }

        let path = root.to_string_lossy().into_owned();
        let scan = scan_paths(&[path.clone()], &AtomicBool::new(false));

        let seen: StdMutex<Vec<DeleteProgress>> = StdMutex::new(Vec::new());
        {
            let recorder = &seen;
            let progress = move |snapshot: DeleteProgress| {
                recorder.lock().expect("锁不该失败").push(snapshot);
            };

            let _ = delete_paths_permanently(
                &[path.clone()],
                &AtomicBool::new(false),
                Some((scan.total_items(), scan.total_bytes())),
                &progress,
            );
        }

        let snapshots = seen.lock().expect("锁不该失败").clone();
        assert!(!snapshots.is_empty());

        for pair in snapshots.windows(2) {
            assert!(
                pair[1].deleted_items >= pair[0].deleted_items,
                "条目进度必须单调不减: {} -> {}",
                pair[0].deleted_items,
                pair[1].deleted_items
            );
        }

        let _ = fs::remove_dir_all(&root);
    }

    /// FIX 2026-11-03「假失败」之一：文件已被另一个作业删掉时，后来者拿到
    /// os error 2 会记一条失败、弹「删除失败」，而目标态其实已经达成。
    /// 这条用例断言「已经不存在」必须算成功、不留错误文案。
    #[test]
    fn delete_treats_already_missing_path_as_success() {
        let root = temp_dir("already-gone");
        fs::create_dir_all(&root).expect("夹具根目录要能建");
        let ghost = root.join("ghost.txt");
        let path = ghost.to_string_lossy().into_owned();

        let cancel = AtomicBool::new(false);
        let outcome = {
            let progress = |_snapshot: DeleteProgress| {};
            delete_paths_permanently(&[path], &cancel, None, &progress)
        };

        assert!(!outcome.cancelled);
        assert_eq!(outcome.failed_count, 0, "不存在等于目标态已达成，不该记失败");
        assert!(
            outcome.last_error.is_none(),
            "不该留下错误文案"
        );
        assert_eq!(outcome.deleted_items, 1, "仍要算作删掉 1 项");
        assert_eq!(outcome.deleted_paths, vec![path_of(&ghost)]);

        let _ = fs::remove_dir_all(&root);
    }

    /// FIX 2026-11-03「假失败」之二：同一个文件被并发作业 / 索引器 / 杀软短暂
    /// 按住时 remove_file 返回 os error 5。占用在重试窗口内解除就必须成功，
    /// 而不是报「拒绝访问」——真机日志里那三条亚毫秒的 error 5 全是这么产生的。
    ///
    /// 同时钉死心跳：修复前单文件永久删除全过程只发一条进度（末尾那条），
    /// 界面在阻塞期间完全不动，用户以为没反应就再按一次 Shift+Del。
    /// 修复后进入阻塞前必须先发一条，因此快照数必须 >= 2。
    #[cfg(windows)]
    #[test]
    fn delete_retries_while_file_is_busy_and_reports_before_blocking() {
        let root = temp_dir("busy-retry");
        let target = root.join("file-000.dat");
        make_file(&target, 4096);
        let path = target.to_string_lossy().into_owned();

        let busy_path = path.clone();
        let holder = std::thread::spawn(move || {
            // std 的 File::open 不带 FILE_SHARE_DELETE，正是「不报错的占用」形态
            let handle = std::fs::File::open(&busy_path).expect("夹具要能打开自己");
            std::thread::sleep(std::time::Duration::from_millis(300));
            drop(handle);
        });
        // 让持锁线程真的打开文件，否则测的是「没有竞争」的空壳
        std::thread::sleep(std::time::Duration::from_millis(80));

        let cancel = AtomicBool::new(false);
        let seen: StdMutex<Vec<DeleteProgress>> = StdMutex::new(Vec::new());
        let outcome = {
            let recorder = &seen;
            let progress = move |snapshot: DeleteProgress| {
                recorder.lock().expect("锁不该失败").push(snapshot);
            };
            delete_paths_permanently(&[path], &cancel, None, &progress)
        };
        holder.join().expect("持锁线程不该崩");

        assert!(!outcome.cancelled);
        assert_eq!(outcome.failed_count, 0, "占用解除后必须成功，不该报「拒绝访问」");
        assert_eq!(outcome.deleted_items, 1);
        assert!(!target.exists(), "文件要真的没了");

        let snapshots = seen.lock().expect("锁不该失败").clone();
        assert!(
            snapshots.len() >= 2,
            "进入阻塞前必须先发一条进度，实际只有 {} 条",
            snapshots.len()
        );
        assert_eq!(
            snapshots[0].deleted_items, 0,
            "第一条必须发生在删除完成之前，界面据此才动得起来"
        );
        assert!(
            snapshots.last().expect("末尾必有快照").deleted_items >= 1,
            "最后一条要带上已删完的条目数"
        );

        let _ = fs::remove_dir_all(&root);
    }

    /// FIX 2026-11-03 心跳：每个顶层路径删除完之后没有逐路径进度，
    /// 20 个大目录的场景界面会一路停在同一个数字上。
    /// 修复后每个顶层路径至少贡献一条进度，快照数必须跟得上路径数。
    #[test]
    fn delete_emits_one_progress_per_top_level_path() {
        let root = temp_dir("per-path-progress");
        let paths: Vec<String> = (0..6)
            .map(|index| {
                let dir = root.join(format!("d{:02}", index));
                fs::create_dir_all(&dir).expect("夹具目录要能建");
                make_file(&dir.join("f.bin"), 1);
                dir.to_string_lossy().into_owned()
            })
            .collect();

        let cancel = AtomicBool::new(false);
        let seen: StdMutex<Vec<DeleteProgress>> = StdMutex::new(Vec::new());
        {
            let recorder = &seen;
            let progress = move |snapshot: DeleteProgress| {
                recorder.lock().expect("锁不该失败").push(snapshot);
            };
            let outcome = delete_paths_permanently(&paths, &cancel, None, &progress);
            assert!(!outcome.cancelled);
            assert_eq!(outcome.failed_count, 0);
        }

        let snapshots = seen.lock().expect("锁不该失败").clone();
        assert!(
            snapshots.len() >= paths.len(),
            "6 个顶层路径不该只发 {} 条进度",
            snapshots.len()
        );
        for pair in snapshots.windows(2) {
            assert!(
                pair[1].deleted_items >= pair[0].deleted_items,
                "条目进度必须单调不减: {} -> {}",
                pair[0].deleted_items,
                pair[1].deleted_items
            );
        }

        let _ = fs::remove_dir_all(&root);
    }

    /// 把 PathBuf 转成与传入 delete_paths 完全一致的字符串，供断言比对
    fn path_of(path: &std::path::Path) -> String {
        path.to_string_lossy().into_owned()
    }

    #[test]
    fn delete_stops_when_cancelled_before_start() {
        let root = temp_dir("cancel");
        for index in 0..200 {
            make_file(&root.join(format!("f{}.txt", index)), 1);
        }

        let cancel = AtomicBool::new(false);
        cancel.store(true, Ordering::Relaxed);

        let path = root.to_string_lossy().into_owned();
        let seen: StdMutex<Vec<DeleteProgress>> = StdMutex::new(Vec::new());
        let outcome = {
            let recorder = &seen;
            let progress = move |snapshot: DeleteProgress| {
                recorder.lock().expect("锁不该失败").push(snapshot);
            };

            delete_paths_permanently(&[path.clone()], &cancel, None, &progress)
        };

        assert!(outcome.cancelled, "取消标志必须被认出来");
        assert_eq!(outcome.deleted_items, 0, "已经取消时不该删任何东西");

        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn cancel_during_delete_stops_early() {
        let root = temp_dir("cancel-mid");
        for index in 0..300 {
            make_file(&root.join(format!("f{}.txt", index)), 1);
        }

        let cancel = AtomicBool::new(false);
        let path = root.to_string_lossy().into_owned();
        let seen: StdMutex<Vec<DeleteProgress>> = StdMutex::new(Vec::new());
        let cancel_ref = &cancel;

        let outcome = {
            let recorder = &seen;
            let progress = move |snapshot: DeleteProgress| {
                let deleted = snapshot.deleted_items;
                recorder.lock().expect("锁不该失败").push(snapshot);
                if deleted >= 1 {
                    cancel_ref.store(true, Ordering::Relaxed);
                }
            };

            delete_paths_permanently(&[path.clone()], &cancel, None, &progress)
        };

        assert!(outcome.cancelled);
        assert!(
            outcome.deleted_items < 300,
            "取消后不该把 300 个文件全删完，实际 {}",
            outcome.deleted_items
        );

        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn parallel_deletion_removes_all_subtrees() {
        let root = temp_dir("parallel");
        for branch in 0..6 {
            for leaf in 0..10 {
                make_file(
                    &root
                        .join(format!("branch{}", branch))
                        .join(format!("leaf{}", leaf)),
                    4,
                );
            }
        }

        let path = root.to_string_lossy().into_owned();
        let scan = scan_paths(&[path.clone()], &AtomicBool::new(false));

        let seen: StdMutex<Vec<DeleteProgress>> = StdMutex::new(Vec::new());
        let outcome = {
            let recorder = &seen;
            let progress = move |snapshot: DeleteProgress| {
                recorder.lock().expect("锁不该失败").push(snapshot);
            };

            delete_paths_permanently(
                &[path.clone()],
                &AtomicBool::new(false),
                Some((scan.total_items(), scan.total_bytes())),
                &progress,
            )
        };

        assert!(!root.exists(), "并行删除后目录树应当被删干净");
        assert_eq!(outcome.failed_count, 0);
        assert_eq!(outcome.deleted_items, 6 + 60 + 1);
        assert_eq!(outcome.freed_bytes, 60 * 4);

        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn worker_count_is_capped_and_never_useless() {
        assert_eq!(worker_count_for(0), 1);
        assert_eq!(worker_count_for(1), 1);
        assert_eq!(worker_count_for(2), 2);
        assert_eq!(worker_count_for(4), 4);
        assert_eq!(worker_count_for(99), MAX_PARALLEL_WORKERS);
    }

    #[test]
    fn progress_percent_uses_item_count() {
        let progress = DeleteProgress {
            deleted_items: 250,
            freed_bytes: 10,
            total_items: Some(1000),
            total_bytes: Some(100),
            current_path: String::new(),
        };

        assert_eq!(progress.item_percent(), Some(25));
        assert_eq!(progress.byte_percent(), Some(10));
    }

    #[test]
    fn progress_percent_is_none_without_denominator() {
        let progress = DeleteProgress::default();

        assert_eq!(progress.item_percent(), None);
        assert_eq!(progress.byte_percent(), None);
    }

    #[test]
    fn throttle_emits_first_item_immediately_then_gates_on_time_or_item_count() {
        let mut throttle = ProgressThrottle::new(None);

        // 还没删掉任何东西时不发。
        assert!(!throttle.should_emit(0));
        // 删掉第一个条目后立刻发一次：界面马上有反应，取消才有可点的时机。
        assert!(throttle.should_emit(1));

        throttle.mark_emitted(1);
        assert!(!throttle.should_emit(1));

        // 条目闸门到点就该发。
        assert!(throttle.should_emit(1 + PROGRESS_ITEM_INTERVAL));
    }

    /// FORK-MODIFICATION 2026-12-01（批次 95，上游 #656）：目录型**符号链接**也必须
    /// 只删链接本身。
    ///
    /// Windows 上 `remove_file` 只能删文件型条目，对目录型符号链接会直接失败
    /// （std 的规定）—— 这条测试锁住两件事：链接被删掉了、目标目录里的内容
    /// 原封不动。
    #[cfg(windows)]
    fn create_directory_symlink(link: &Path, target: &Path) -> bool {
        std::os::windows::fs::symlink_dir(target, link).is_ok()
    }

    #[cfg(unix)]
    fn create_directory_symlink(link: &Path, target: &Path) -> bool {
        std::os::unix::fs::symlink(target, link).is_ok()
    }

    #[test]
    fn scan_and_delete_never_follow_a_directory_symlink() {
        let temp = tempfile::tempdir().expect("临时目录");
        let target = temp.path().join("target");
        let container = temp.path().join("container");

        fs::create_dir_all(&target).expect("目标目录要能建");
        fs::create_dir_all(&container).expect("容器目录要能建");
        make_file(&target.join("keep.txt"), 11);

        let link = container.join("link");
        if !create_directory_symlink(&link, &target) {
            eprintln!("本机不允许创建符号链接，跳过该断言");
            return;
        }

        let deleted = delete_paths_permanently(
            &[container.to_string_lossy().into_owned()],
            &AtomicBool::new(false),
            None,
            &|_| {},
        );

        assert_eq!(deleted.failed_count, 0, "删除不该有失败项");
        assert!(
            fs::symlink_metadata(&link).is_err(),
            "符号链接本身应当被删掉"
        );
        assert!(
            target.join("keep.txt").exists(),
            "目标目录里的文件不该被连带删除"
        );
        assert!(target.exists(), "目标目录本身不该被连带删除");
    }
}
