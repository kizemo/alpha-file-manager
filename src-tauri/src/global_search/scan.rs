// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

use crate::utils::{metadata_modified_time_unix_ms, normalize_path};
use std::fs::Metadata;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use tantivy::collector::Count;
use tantivy::query::{RegexQuery, TermQuery};
use tantivy::schema::IndexRecordOption;
use tantivy::{doc, Index, IndexReader, IndexWriter, Term};
use walkdir::WalkDir;

use super::ignore::{builtin_ignored_paths, normalize_case, IgnoredPathMatcher};
use super::incremental::{
    compile_changes, decide_incremental_plan, is_under, prefix_delete_pattern, same_drive_roots,
    ChangeSet, IncrementalGate, IncrementalPlan, IndexOp, PathKind,
};
use super::index::{
    calculate_dir_size, cleanup_orphan_index_dirs, clear_index, create_bulk_index_writer,
    create_fresh_index, describe_staged_index_failure, index_dir, merge_index_segments,
    open_existing_index, open_or_create_index, read_meta, remove_dir_force, replace_index_dir,
    restore_latest_index_backup, staging_index_dir, validate_index, validate_staged_index, write_meta,
    GlobalSearchMeta, SCHEMA_VERSION,
};
use super::index_watcher::{self, WatcherSnapshot};
use super::state::{now_millis, GlobalSearchIndexFields, GlobalSearchState, GLOBAL_SEARCH_STATE};
use super::types::{
    GlobalSearchDriveScanError, GlobalSearchScanFailure, GlobalSearchScanMode,
    GlobalSearchScanOutcome, GlobalSearchScanPhase, GlobalSearchScanReason, GlobalSearchSettings,
    GlobalSearchStatus, IndexPathsSettings,
};

const STATUS_UPDATE_INTERVAL: u64 = 500;

#[cfg(windows)]
fn is_reparse_point(metadata: &Metadata) -> bool {
    use std::os::windows::fs::MetadataExt;

    const FILE_ATTRIBUTE_REPARSE_POINT: u32 = 0x400;
    metadata.file_attributes() & FILE_ATTRIBUTE_REPARSE_POINT != 0
}

#[cfg(not(windows))]
fn is_reparse_point(_metadata: &Metadata) -> bool {
    false
}
struct CommittedIndexUpdate {
    doc_count: u64,
    index_size_bytes: u64,
    index: Index,
    reader: IndexReader,
    fields: GlobalSearchIndexFields,
    indexed_drive_roots: Option<Vec<String>>,
}

fn meta_from_status(state: &GlobalSearchState) -> GlobalSearchMeta {
    GlobalSearchMeta {
        last_scan_time: state.status.last_scan_time,
        indexed_item_count: state.status.indexed_item_count,
        schema_version: SCHEMA_VERSION,
        last_scan_outcome: state.status.last_scan_outcome.clone(),
        last_scan_reason: state.status.last_scan_reason.clone(),
        last_scan_started_time: state.status.last_scan_started_time,
        last_scan_finished_time: state.status.last_scan_finished_time,
        last_scan_duration_ms: state.status.last_scan_duration_ms,
        last_scan_indexed_item_count: state.status.last_scan_indexed_item_count,
        last_scan_error: state.status.last_scan_error.clone(),
        indexed_drive_roots: state.status.indexed_drive_roots.clone(),
        last_scan_mode: state.status.last_scan_mode,
        incremental_ready: state.status.incremental_ready,
        incremental_watcher_generation: state.status.incremental_watcher_generation,
        last_incremental_failed: state.status.last_incremental_failed,
        last_failed_scan: state.status.last_failed_scan.clone(),
    }
}

fn scan_outcome_for_result(result_succeeded: bool, was_cancelled: bool) -> GlobalSearchScanOutcome {
    if was_cancelled {
        GlobalSearchScanOutcome::Canceled
    } else if result_succeeded {
        GlobalSearchScanOutcome::Completed
    } else {
        GlobalSearchScanOutcome::Failed
    }
}

fn set_current_scan_path(path: Option<String>) {
    if let Ok(mut state) = GLOBAL_SEARCH_STATE.write() {
        state.status.current_scan_path = path;
    }
}

fn should_skip_link_metadata(metadata: &Metadata) -> bool {
    metadata.file_type().is_symlink() || is_reparse_point(metadata)
}

fn maybe_set_current_scan_path(path: String, update_counter: &AtomicU64) {
    let update_count = update_counter.fetch_add(1, Ordering::Relaxed);
    if update_count % STATUS_UPDATE_INTERVAL == 0 {
        set_current_scan_path(Some(path));
    }
}

fn should_scan_walk_entry(
    path: &Path,
    ignored_matcher: &IgnoredPathMatcher,
    path_update_counter: &AtomicU64,
) -> bool {
    let path_string = path.to_string_lossy().to_string();
    let normalized = normalize_path(&path_string);

    maybe_set_current_scan_path(normalized.clone(), path_update_counter);

    if ignored_matcher.is_ignored(&normalized) {
        return false;
    }

    match std::fs::symlink_metadata(path) {
        Ok(metadata) => !should_skip_link_metadata(&metadata),
        Err(_) => false,
    }
}

fn apply_committed_index_status(
    state: &mut GlobalSearchState,
    base_dir: &Path,
    update: CommittedIndexUpdate,
    advance_last_scan_time: bool,
) {
    let CommittedIndexUpdate {
        doc_count,
        index_size_bytes,
        index,
        reader,
        fields,
        indexed_drive_roots,
    } = update;
    state.index = Some(index);
    state.reader = Some(reader);
    state.fields = Some(fields);
    state.status.indexed_item_count = doc_count;
    state.status.index_size_bytes = index_size_bytes;
    state.status.is_index_valid = doc_count > 0;
    if let Some(drive_roots) = indexed_drive_roots {
        state.status.indexed_drive_roots = drive_roots;
    }
    if advance_last_scan_time {
        state.status.last_scan_time = Some(now_millis());
    }
    if let Err(error) = write_meta(base_dir, &meta_from_status(state)) {
        log::warn!(
            "[global-search] failed to persist status meta after committing the index: {}",
            error
        );
    }
}

/// commit 窗口的落盘日志守卫（批次 75）。
///
/// 为什么需要它：commit 窗口此前**没有任何外部可见标记**。
/// 页面侧 `global_search_get_status` 是秒级轮询，而 commit 窗口常常比轮询间隔还短，
/// 于是「commit 阶段是否拖停渲染进程」在页面通道上永远抓不到 ——
/// 批次 73 的 C-bad 档整整 73.7 s 采样，`sawCommitting` 始终为 false。
/// 本守卫在窗口开始时打一条 INFO、结束时（无论成功、失败还是提前返回）再打一条，
/// 日志落在 app-data/logs 下，**与 CDP 通道完全独立**，可以单独取证。
struct CommitWindowLog {
    started_ms: u64,
    indexed_items: u64,
}

impl Drop for CommitWindowLog {
    fn drop(&mut self) {
        log::info!(
            "[global-search] commit window end: duration_ms={} indexed_items={}",
            now_millis().saturating_sub(self.started_ms),
            self.indexed_items
        );
    }
}

pub fn global_search_init(app: tauri::AppHandle) -> Result<GlobalSearchStatus, String> {
    // 应用启动时把上一个生命周期残留的 watcher 状态清干净。
    // 正常情况下进程重启就已经没有 watcher 了，但单元测试与热重载下
    // 可能是同一个进程；显式关一次，避免拿到一个「看起来在监听、
    // 实际上收不到事件」的僵尸 watcher。
    super::index_watcher::stop_watcher();

    let base_dir =
        crate::app_dirs::app_data_dir(&app).map_err(|error: tauri::Error| error.to_string())?;

    cleanup_orphan_index_dirs(&base_dir);

    let index_path = index_dir(&base_dir);
    let is_valid = validate_index(&index_path, &base_dir);

    if !is_valid {
        let _ = clear_index(&index_path);
    }

    let (index, reader, fields) = open_or_create_index(&index_path)?;

    let indexed_item_count = reader.searcher().num_docs();
    let index_size = calculate_dir_size(&index_path);
    let meta = read_meta(&base_dir);

    let mut state = GLOBAL_SEARCH_STATE
        .write()
        .map_err(|error| error.to_string())?;

    state.status.indexed_item_count = indexed_item_count;
    state.status.index_size_bytes = index_size;
    state.status.last_scan_time = meta
        .as_ref()
        .and_then(|meta_entry| meta_entry.last_scan_time);
    state.status.last_scan_outcome = meta
        .as_ref()
        .and_then(|meta_entry| meta_entry.last_scan_outcome.clone());
    state.status.last_scan_reason = meta
        .as_ref()
        .and_then(|meta_entry| meta_entry.last_scan_reason.clone());
    state.status.last_scan_started_time = meta
        .as_ref()
        .and_then(|meta_entry| meta_entry.last_scan_started_time);
    state.status.last_scan_finished_time = meta
        .as_ref()
        .and_then(|meta_entry| meta_entry.last_scan_finished_time);
    state.status.last_scan_duration_ms = meta
        .as_ref()
        .and_then(|meta_entry| meta_entry.last_scan_duration_ms);
    state.status.last_scan_indexed_item_count = meta
        .as_ref()
        .and_then(|meta_entry| meta_entry.last_scan_indexed_item_count);
    state.status.last_scan_error = meta
        .as_ref()
        .and_then(|meta_entry| meta_entry.last_scan_error.clone());
    state.status.indexed_drive_roots = if is_valid {
        meta.as_ref()
            .map(|meta_entry| meta_entry.indexed_drive_roots.clone())
            .unwrap_or_default()
    } else {
        vec![]
    };
    state.status.is_index_valid = is_valid && indexed_item_count > 0;
    state.status.scan_phase = GlobalSearchScanPhase::Idle;
    state.status.scan_reason = None;
    state.status.scan_indexed_item_count = 0;
    state.status.current_scan_path = None;

    // 停机期间的变化没法靠 watcher 补 —— 进程刚起来时增量通道一律不可用，
    // 第一轮扫描必然是全量。
    state.status.incremental_ready = false;
    state.status.incremental_watcher_generation = 0;
    state.status.last_incremental_failed = false;
    state.status.last_scan_mode = meta.as_ref().and_then(|entry| entry.last_scan_mode);

    // 应用自己的目录不进索引：索引目录会把索引自己写进索引，
    // WebView2 缓存是几十万个小文件的纯噪音。
    let mut app_owned_prefixes = vec![normalize_path(&base_dir.to_string_lossy())];
    if let Ok(local_data_dir) = crate::app_dirs::resolve(&app, crate::app_dirs::AppDir::LocalData) {
        app_owned_prefixes.push(normalize_path(&local_data_dir.to_string_lossy()));
    }
    state.app_owned_prefixes = app_owned_prefixes;
    state.index = Some(index);
    state.reader = Some(reader);
    state.fields = Some(fields);

    Ok(state.status.clone())
}

fn add_path_doc(
    writer: &IndexWriter,
    fields: &GlobalSearchIndexFields,
    path: &Path,
    path_string: &str,
) -> bool {
    let metadata = match std::fs::symlink_metadata(path) {
        Ok(meta) => meta,
        Err(_) => return false,
    };

    if should_skip_link_metadata(&metadata) {
        return false;
    }

    let is_dir = metadata.is_dir();
    let is_file = metadata.is_file();

    let name = match path.file_name().and_then(|segment| segment.to_str()) {
        Some(segment) => segment.to_string(),
        None => return false,
    };

    let name_lower = normalize_case(&name);
    let modified_time = metadata_modified_time_unix_ms(&metadata);

    let size = if is_file { metadata.len() } else { 0 };

    writer
        .add_document(doc!(
            fields.path => path_string.to_string(),
            fields.name => name,
            fields.name_lower => name_lower,
            fields.is_file => if is_file { 1u64 } else { 0u64 },
            fields.is_dir => if is_dir { 1u64 } else { 0u64 },
            fields.modified_time => modified_time,
            fields.size => size,
        ))
        .is_ok()
}

// ---------------------------------------------------------------------------
// 增量索引的执行层
//
// 计划层在 `incremental.rs`（纯逻辑，可单测）；这里是它落到 tantivy 上的地方。
// 这一层同样不碰 tauri —— 它必须能进 `cargo test --lib`。
// ---------------------------------------------------------------------------

/// 一轮增量应用的结果。
#[derive(Debug, Default, Clone)]
pub(super) struct IncrementalApplyStats {
    /// 实际执行的操作数。
    pub(super) applied_operations: u64,
    /// 被上层覆盖前缀吃掉、因而不必执行的操作数。
    pub(super) skipped_operations: u64,
    /// 新写入索引的文档数。
    pub(super) upserted_documents: u64,
}

/// 路径在索引里吗？
///
/// 只判「在不在」，不取文档内容 —— `Count` collector 是最省的一条路。
fn path_is_indexed(reader: &IndexReader, fields: &GlobalSearchIndexFields, path: &str) -> bool {
    let searcher = reader.searcher();
    let query = TermQuery::new(
        Term::from_field_text(fields.path, path),
        IndexRecordOption::Basic,
    );

    matches!(searcher.search(&query, &Count), Ok(count) if count > 0)
}

/// 删掉路径本身的那一条文档。
fn delete_exact_path(writer: &IndexWriter, fields: &GlobalSearchIndexFields, path: &str) {
    writer.delete_term(Term::from_field_text(fields.path, path));
}

/// 删掉路径以及它下面全部的文档。
///
/// 用正则查询而不是「删掉 `dir/` 这个 term」：后者只命中路径**恰好**等于
/// `C:/dir/` 的那一条，子树一条都删不掉 —— 那是既有实现里的一个缺陷。
fn delete_prefix(
    writer: &IndexWriter,
    fields: &GlobalSearchIndexFields,
    prefix: &str,
) -> Result<(), String> {
    let pattern = prefix_delete_pattern(prefix);
    let query =
        RegexQuery::from_pattern(&pattern, fields.path).map_err(|error| error.to_string())?;

    writer
        .delete_query(Box::new(query))
        .map_err(|error| error.to_string())?;

    Ok(())
}

/// 把一整棵目录写进索引。
fn index_tree(
    writer: &IndexWriter,
    fields: &GlobalSearchIndexFields,
    root: &Path,
    ignored_matcher: &IgnoredPathMatcher,
    scan_depth: usize,
) -> u64 {
    let mut indexed = 0u64;

    for entry_result in WalkDir::new(root)
        .follow_links(false)
        .max_depth(scan_depth.max(1))
        .into_iter()
        .filter_entry(|entry| {
            !ignored_matcher.is_ignored(&normalize_path(&entry.path().to_string_lossy()))
        })
    {
        let entry = match entry_result {
            Ok(entry) => entry,
            Err(_) => continue,
        };

        if entry.depth() == 0 {
            continue;
        }

        let path = entry.path();
        let path_string = match path.to_str() {
            Some(value) => normalize_path(value),
            None => continue,
        };

        if ignored_matcher.is_ignored(&path_string) {
            continue;
        }

        if add_path_doc(writer, fields, path, &path_string) {
            indexed += 1;
        }
    }

    indexed
}

/// 执行一批索引操作。
pub(super) fn apply_index_ops(
    writer: &IndexWriter,
    reader: &IndexReader,
    fields: &GlobalSearchIndexFields,
    ops: &[IndexOp],
    ignored_matcher: &IgnoredPathMatcher,
    scan_depth: usize,
) -> Result<IncrementalApplyStats, String> {
    let mut stats = IncrementalApplyStats::default();
    // 已经整棵重扫过的前缀 —— 它下面的路径不必再单独处理。
    let mut covered_prefixes: Vec<String> = Vec::new();

    for op in ops {
        match op {
            IndexOp::DeletePrefix { prefix } => {
                delete_prefix(writer, fields, prefix)?;
                stats.applied_operations += 1;
            }
            IndexOp::UpsertFile { path } => {
                if covered_prefixes
                    .iter()
                    .any(|covered| is_under(path, covered))
                {
                    stats.skipped_operations += 1;
                    continue;
                }

                // 先删旧的那一条，再写新的 —— 否则同一个路径会有两条文档。
                delete_exact_path(writer, fields, path);

                if add_path_doc(writer, fields, Path::new(path.as_str()), path) {
                    stats.upserted_documents += 1;
                }

                stats.applied_operations += 1;
            }
            IndexOp::UpsertDir { path } => {
                if covered_prefixes
                    .iter()
                    .any(|covered| is_under(path, covered))
                {
                    stats.skipped_operations += 1;
                    continue;
                }

                delete_exact_path(writer, fields, path);

                if add_path_doc(writer, fields, Path::new(path.as_str()), path) {
                    stats.upserted_documents += 1;
                }

                stats.applied_operations += 1;
            }
            IndexOp::UpsertTree { prefix } => {
                if covered_prefixes
                    .iter()
                    .any(|covered| is_under(prefix, covered))
                {
                    stats.skipped_operations += 1;
                    continue;
                }

                delete_prefix(writer, fields, prefix)?;
                covered_prefixes.push(prefix.clone());

                stats.upserted_documents += index_tree(
                    writer,
                    fields,
                    Path::new(prefix.as_str()),
                    ignored_matcher,
                    scan_depth,
                );

                stats.applied_operations += 1;
            }
        }
    }

    Ok(stats)
}

/// 回答「这个路径在文件系统里是什么」。
fn make_upsert_kind<'a>(
    reader: &'a IndexReader,
    fields: &'a GlobalSearchIndexFields,
) -> impl Fn(&str) -> PathKind + 'a {
    move |path: &str| match std::fs::metadata(Path::new(path)) {
        Ok(metadata) if metadata.is_dir() => PathKind::Directory {
            already_indexed: path_is_indexed(reader, fields, path),
        },
        Ok(_) => PathKind::File,
        Err(_) => PathKind::Missing,
    }
}

/// 把 watcher 积压的事件变成索引操作。
fn collect_index_ops(reader: &IndexReader, fields: &GlobalSearchIndexFields) -> Vec<IndexOp> {
    let events = index_watcher::drain_events();

    if events.is_empty() {
        return Vec::new();
    }

    let mut change_set = ChangeSet::new();
    change_set.apply_events(&events);
    let changes = change_set.compacted();

    if changes.is_empty() {
        return Vec::new();
    }

    compile_changes(&changes, &make_upsert_kind(reader, fields))
}

/// 把积压的变化应用到活索引上。
fn flush_pending_changes(
    index: &Index,
    reader: &IndexReader,
    fields: &GlobalSearchIndexFields,
    ignored_matcher: &IgnoredPathMatcher,
    scan_depth: usize,
) -> Result<IncrementalApplyStats, String> {
    let ops = collect_index_ops(reader, fields);

    if ops.is_empty() {
        return Ok(IncrementalApplyStats::default());
    }

    let mut writer = create_bulk_index_writer(index)?;
    let stats = apply_index_ops(&writer, reader, fields, &ops, ignored_matcher, scan_depth)?;

    writer.commit().map_err(|error| error.to_string())?;

    if let Err(error) = merge_index_segments(&mut writer) {
        log::warn!(
            "[global-search] Failed to merge index segments after incremental commit: {}",
            error
        );
    }

    writer
        .wait_merging_threads()
        .map_err(|error| error.to_string())?;
    reader.reload().map_err(|error| error.to_string())?;

    Ok(stats)
}

/// 决定这一轮走增量还是全量。
fn decide_scan_route(
    base_dir: &Path,
    requested_roots: &[String],
    watcher_snapshot: &WatcherSnapshot,
) -> IncrementalPlan {
    let meta = read_meta(base_dir);

    let (
        has_valid_live_index,
        indexed_drive_roots,
        incremental_ready,
        recorded_generation,
        last_scan_succeeded,
        last_incremental_failed,
    ) = match GLOBAL_SEARCH_STATE.read() {
        Ok(state) => (
            state.status.is_index_valid && state.reader.is_some(),
            state.status.indexed_drive_roots.clone(),
            state.status.incremental_ready,
            state.status.incremental_watcher_generation,
            state.status.last_scan_outcome == Some(GlobalSearchScanOutcome::Completed),
            state.status.last_incremental_failed,
        ),
        Err(_) => (false, Vec::new(), false, 0, false, false),
    };

    let gate = IncrementalGate {
        has_valid_live_index,
        meta_schema_version: meta.as_ref().map(|entry| entry.schema_version).unwrap_or(0),
        current_schema_version: SCHEMA_VERSION,
        indexed_drive_roots,
        requested_drive_roots: requested_roots.to_vec(),
        last_full_scan_succeeded: last_scan_succeeded,
        watcher_ready: watcher_snapshot.running
            && incremental_ready
            && watcher_snapshot.generation == recorded_generation
            && same_drive_roots(&watcher_snapshot.roots, requested_roots),
        watcher_overflowed: watcher_snapshot.overflowed,
        last_incremental_failed,
    };

    decide_incremental_plan(&gate)
}

/// 扫描失败后的索引回退（口径 A）：优先沿用内存里的旧索引，其次打开盘上的旧索引，
/// 最后尝试把最新的一份 `.index.backup.*` 搬回来。
///
/// 失败路径**不允许新建或删除索引目录**。原先这里调的是 `open_or_create_index`，
/// 它在目录缺失时建空索引、schema 不匹配时删掉整个索引目录 —— 等于把
/// 「用户手里还剩一份旧索引可搜」的最后机会也毁掉。搜索能力宁可退化成
/// 「旧的、可能不完整的结果」，也不能退化成「什么都搜不到」。
///
/// 返回是否装上了一套可用的 reader。
fn fallback_to_previous_index(
    state: &mut GlobalSearchState,
    base_dir: &Path,
    index_path: &Path,
) -> bool {
    if state.reader.is_some() {
        log::info!(
            "[global-search] scan failed; keeping the index that is already loaded in memory"
        );
        return true;
    }

    match open_existing_index(index_path) {
        Ok((index, reader, fields)) => {
            log::info!(
                "[global-search] scan failed; reopened the previous index at {}",
                index_path.display()
            );
            state.index = Some(index);
            state.reader = Some(reader);
            state.fields = Some(fields);
            return true;
        }
        Err(error) => {
            log::warn!(
                "[global-search] scan failed and the previous index cannot be opened: {}",
                error
            );
        }
    }

    match restore_latest_index_backup(base_dir, index_path) {
        Ok(Some(restored)) => match open_existing_index(index_path) {
            Ok((index, reader, fields)) => {
                log::info!(
                    "[global-search] scan failed; restored index backup {} and reopened it",
                    restored.display()
                );
                state.index = Some(index);
                state.reader = Some(reader);
                state.fields = Some(fields);
                true
            }
            Err(error) => {
                log::warn!(
                    "[global-search] restored index backup {} but it cannot be opened: {}",
                    restored.display(),
                    error
                );
                false
            }
        },
        Ok(None) => {
            log::warn!("[global-search] scan failed and there is no previous index to fall back to");
            false
        }
        Err(error) => {
            log::warn!(
                "[global-search] scan failed and restoring an index backup failed: {}",
                error
            );
            false
        }
    }
}

/// 一轮扫描结束后的状态收尾。
fn finalize_scan_state(
    base_dir: &Path,
    index_path: &Path,
    scan_started_time: u64,
    scan_reason: GlobalSearchScanReason,
    scan_mode: GlobalSearchScanMode,
    watcher_generation: u64,
    result: Result<CommittedIndexUpdate, String>,
    advance_last_scan_time: bool,
) {
    let Ok(mut state) = GLOBAL_SEARCH_STATE.write() else {
        return;
    };

    let scan_finished_time = now_millis();
    let scan_duration_ms = scan_finished_time.saturating_sub(scan_started_time);
    let progress_doc_count = state.status.scan_indexed_item_count;
    let was_cancelled = state.cancel_flag.load(Ordering::SeqCst);
    let scan_error = result.as_ref().err().cloned();
    let scan_outcome = scan_outcome_for_result(result.is_ok(), was_cancelled);
    let round_outcome = scan_outcome.clone();

    state.status.is_scan_in_progress = false;
    state.status.is_committing = false;
    state.status.is_parallel_scan = false;
    state.status.scan_phase = GlobalSearchScanPhase::Idle;
    state.status.scan_reason = None;
    state.status.current_drive_root = None;
    state.status.current_scan_path = None;
    state.status.last_scan_outcome = Some(scan_outcome.clone());
    state.status.last_scan_reason = Some(scan_reason.clone());
    state.status.last_scan_started_time = Some(scan_started_time);
    state.status.last_scan_finished_time = Some(scan_finished_time);
    state.status.last_scan_duration_ms = Some(scan_duration_ms);
    state.status.last_scan_indexed_item_count = Some(progress_doc_count);
    state.status.last_scan_mode = Some(scan_mode);

    // 失败现场单独存一份 —— 后面的成功轮次**不会**把它顶掉。
    //
    // 这一段是本批的核心：没有它，`last_scan_outcome` / `last_scan_error`
    // 会被下一轮成功整体覆盖，失败这件事当场就查不到了
    // （批次 82 交接文档 §五十九 第 10 节第 2 条记的缺陷）。
    if scan_outcome == GlobalSearchScanOutcome::Failed {
        state.status.last_failed_scan = Some(GlobalSearchScanFailure {
            error: scan_error.clone(),
            started_time: Some(scan_started_time),
            finished_time: Some(scan_finished_time),
            duration_ms: Some(scan_duration_ms),
            mode: Some(scan_mode),
            reason: Some(scan_reason.clone()),
        });
    }

    state.status.last_scan_error = match scan_outcome {
        GlobalSearchScanOutcome::Failed => scan_error,
        _ => None,
    };
    state.status.scan_indexed_item_count = 0;

    match result {
        Ok(update) => {
            state.status.last_scan_indexed_item_count = Some(update.doc_count);
            state.status.last_incremental_failed = false;

            if scan_mode == GlobalSearchScanMode::Full {
                // 全量重扫成功 ⇒ 索引与磁盘重新对齐 ⇒ 增量通道可以重新启用。
                state.status.incremental_ready = true;
                state.status.incremental_watcher_generation = watcher_generation;
                index_watcher::clear_overflowed();
            }

            apply_committed_index_status(&mut state, base_dir, update, advance_last_scan_time);
        }
        Err(_) => {
            state.status.last_incremental_failed = scan_mode == GlobalSearchScanMode::Incremental;
            state.status.incremental_ready = false;

            // 口径 A：失败时回退到旧索引，绝不新建或删除索引目录。
            fallback_to_previous_index(&mut state, base_dir, index_path);

            let committed_doc_count = state
                .reader
                .as_ref()
                .map_or(0, |reader| reader.searcher().num_docs());
            state.status.indexed_item_count = committed_doc_count;
            state.status.index_size_bytes = calculate_dir_size(index_path);
            state.status.is_index_valid = committed_doc_count > 0;
            if let Err(error) = write_meta(base_dir, &meta_from_status(&state)) {
                log::warn!(
                    "[global-search] failed to persist status meta after a failed scan: {}",
                    error
                );
            }
        }
    }

    log::info!(
        "[global-search] scan round timings: mode={:?} outcome={:?} elapsed={}ms indexed={} reason={:?}",
        scan_mode.clone(),
        round_outcome,
        scan_duration_ms,
        state.status.indexed_item_count,
        scan_reason.clone()
    );
}

/// 一轮增量扫描。
fn run_incremental_pass(
    base_dir: &Path,
    index_path: &Path,
    settings: &GlobalSearchSettings,
    scan_started_time: u64,
    scan_reason: GlobalSearchScanReason,
    watcher_generation: u64,
    app_owned_prefixes: &[String],
) {
    let result = (|| -> Result<CommittedIndexUpdate, String> {
        let (index, reader, fields) = open_or_create_index(index_path)?;

        let ignored_paths: Vec<String> = settings
            .ignored_paths
            .iter()
            .map(|path| path.to_string())
            .chain(builtin_ignored_paths().iter().map(|path| path.to_string()))
            .chain(app_owned_prefixes.iter().map(|path| path.to_string()))
            .collect();
        let ignored_matcher = IgnoredPathMatcher::new(&ignored_paths);

        let stats = flush_pending_changes(
            &index,
            &reader,
            &fields,
            &ignored_matcher,
            settings.scan_depth,
        )?;

        log::info!(
            "[global-search] incremental pass: operations={} skipped={} upserted={}",
            stats.applied_operations,
            stats.skipped_operations,
            stats.upserted_documents
        );

        let doc_count = reader.searcher().num_docs();
        let index_size = calculate_dir_size(index_path);

        Ok(CommittedIndexUpdate {
            doc_count,
            index_size_bytes: index_size,
            index,
            reader,
            fields,
            indexed_drive_roots: None,
        })
    })();

    finalize_scan_state(
        base_dir,
        index_path,
        scan_started_time,
        scan_reason,
        GlobalSearchScanMode::Incremental,
        watcher_generation,
        result,
        true,
    );
}

pub fn global_search_get_status() -> Result<GlobalSearchStatus, String> {
    let state = GLOBAL_SEARCH_STATE
        .read()
        .map_err(|error| error.to_string())?;
    Ok(state.status.clone())
}

pub fn global_search_cancel_scan() -> Result<(), String> {
    let mut state = GLOBAL_SEARCH_STATE
        .write()
        .map_err(|error| error.to_string())?;
    if state.status.is_scan_in_progress && !state.status.is_committing {
        state.cancel_flag.store(true, Ordering::SeqCst);
        state.status.scan_phase = GlobalSearchScanPhase::Canceling;
    }
    Ok(())
}

fn scan_drive(
    root: &str,
    scan_depth: usize,
    ignored_matcher: &IgnoredPathMatcher,
    path_update_counter: &AtomicU64,
    fields: &GlobalSearchIndexFields,
    writer: &IndexWriter,
    indexed_count: &AtomicU64,
    cancel_flag: &AtomicBool,
) -> Result<(), GlobalSearchDriveScanError> {
    let root_path = PathBuf::from(root);
    let root_string = normalize_path(root);
    // FORK-MODIFICATION 2026-11-02：每个索引根的耗时与产出埋点。
    //
    // 现状 status.json 里只有「整轮扫描多久」这一个数（实测 22 分钟），
    // 看不出是哪个根拖的、扫出多少文档。逐根打点才能定位「索引规模过大」
    // 还是「某个根收集过深」。
    let drive_started = std::time::Instant::now();
    let mut drive_indexed_count: u64 = 0;
    // 枚举（走目录树）与写入（stat + 落文档）分开计时 ——
    // 全量扫描那 12 分钟到底花在哪，只有拆开才知道。
    let mut index_write_ms: u128 = 0;

    if let Err(error) = std::fs::read_dir(&root_path) {
        return Err(GlobalSearchDriveScanError {
            drive_root: root_string,
            message: error.to_string(),
        });
    }

    let mut items_since_last_update: u64 = 0;

    for entry_result in WalkDir::new(&root_path)
        .follow_links(false)
        .max_depth(scan_depth.max(1))
        .into_iter()
        .filter_entry(|entry| {
            should_scan_walk_entry(entry.path(), ignored_matcher, path_update_counter)
        })
    {
        if cancel_flag.load(Ordering::SeqCst) {
            break;
        }

        let entry = match entry_result {
            Ok(entry) => entry,
            Err(_) => continue,
        };

        let path = entry.path();
        let path_string = match path.to_str() {
            Some(path_str) => normalize_path(path_str),
            None => continue,
        };

        if ignored_matcher.is_ignored(&path_string) {
            continue;
        }

        if entry.depth() == 0 {
            continue;
        }

        let write_started = std::time::Instant::now();
        let did_add_doc = add_path_doc(writer, fields, path, &path_string);
        index_write_ms += write_started.elapsed().as_millis();

        if !did_add_doc {
            continue;
        }

        indexed_count.fetch_add(1, Ordering::Relaxed);
        drive_indexed_count += 1;
        items_since_last_update += 1;

        if items_since_last_update >= STATUS_UPDATE_INTERVAL {
            if let Ok(mut state) = GLOBAL_SEARCH_STATE.write() {
                state.status.scan_indexed_item_count = indexed_count.load(Ordering::Relaxed);
            }
            items_since_last_update = 0;
        }
    }

    let drive_elapsed_ms = drive_started.elapsed().as_millis();
    let enumerate_ms = drive_elapsed_ms.saturating_sub(index_write_ms);
    log::info!(
        "[global-search] scan root timings: root={} elapsed={}ms indexed={} depth={} enumerate_ms={} index_write_ms={}",
        root_string,
        drive_elapsed_ms,
        drive_indexed_count,
        scan_depth,
        enumerate_ms,
        index_write_ms
    );

    Ok(())
}

fn should_skip_commit_after_failed_scan(
    valid_drive_count: usize,
    indexed_drive_roots: &[String],
    errors: &[GlobalSearchDriveScanError],
) -> bool {
    valid_drive_count > 0 && indexed_drive_roots.is_empty() && errors.len() == valid_drive_count
}

#[cfg(debug_assertions)]
pub(crate) const E2E_SCAN_ROOTS_ENV: &str = "SFM_E2E_SCAN_ROOTS";

/// 解析 `SFM_E2E_SCAN_ROOTS` 的原始值：分号分隔，逐段去空白，丢掉空段。
///
/// 单独拆出来是为了能被单测直接打靶 —— 环境变量本身在并行测试里不可靠。
pub(crate) fn parse_e2e_scan_roots(raw: &str) -> Option<Vec<String>> {
    let roots: Vec<String> = raw
        .split(';')
        .map(str::trim)
        .filter(|segment| !segment.is_empty())
        .map(str::to_string)
        .collect();
    if roots.is_empty() {
        None
    } else {
        Some(roots)
    }
}

/// 仅调试构建：把本轮进程的扫描根**整体替换**成夹具路径，并强制走全量扫描。
///
/// 为什么需要它：隔离实例启动时前端会按用户设置触发一次「启动自动扫描」，
/// 而隔离根是全新的，所以那一次必然是扫真实盘的全量扫描（实测 C:/ 903,102 篇
/// + D:/ 307,180 篇 ≈ 121 万文档 / 540 秒）。它一直把
/// `is_scan_in_progress` 占着，夹具扫描要么被 `return Ok(())` 吞掉，要么让
/// 探针等 idle 等到超时（批次 79 实测 `idleWaitedMs≈900000`、后端零扫描行）。
///
/// 替换而不是「追加」：追加会让真实盘继续被扫。强制全量而不是交给
/// `decide_scan_route`：启动扫描扫完夹具后，探针的第二枪会被判成增量，
/// 而增量路径没有取证点，等于又白跑一轮。
///
/// release 构建里这个函数恒为 `None`，产品行为不变。
pub(crate) fn e2e_scan_roots_override() -> Option<Vec<String>> {
    #[cfg(debug_assertions)]
    {
        std::env::var(E2E_SCAN_ROOTS_ENV)
            .ok()
            .and_then(|raw| parse_e2e_scan_roots(&raw))
    }
    #[cfg(not(debug_assertions))]
    {
        None
    }
}

pub async fn global_search_start_scan(
    app: tauri::AppHandle,
    settings: GlobalSearchSettings,
) -> Result<(), String> {
    let scan_started_time = now_millis();
    let scan_reason = settings.scan_reason.clone();

    {
        let mut state = GLOBAL_SEARCH_STATE
            .write()
            .map_err(|error| error.to_string())?;
        if state.status.is_scan_in_progress {
            return Ok(());
        }
        state.status.is_scan_in_progress = true;
        state.status.is_parallel_scan = settings.parallel_scan && settings.drive_roots.len() > 1;
        state.status.scan_phase = GlobalSearchScanPhase::Scanning;
        state.status.scan_reason = Some(scan_reason.clone());
        state.status.current_drive_root = None;
        state.status.current_scan_path = None;
        state.status.scan_indexed_item_count = 0;
        state.status.drive_scan_errors = vec![];
        state.status.scanned_drives_count = 0;
        state.status.total_drives_count = settings.drive_roots.len() as u32;
        state.status.last_scan_error = None;
        state.cancel_flag.store(false, Ordering::SeqCst);
    }

    let base_dir =
        crate::app_dirs::app_data_dir(&app).map_err(|error: tauri::Error| error.to_string())?;
    let index_path = index_dir(&base_dir);
    let staging_path = staging_index_dir(&base_dir);

    let cancel_flag = {
        let state = GLOBAL_SEARCH_STATE
            .read()
            .map_err(|error| error.to_string())?;
        state.cancel_flag.clone()
    };

    // 仅调试构建：真机取证把扫描根钉在夹具上。必须在 `existing_drive_roots`
    // 之前替换 —— watcher、路由判定、commit 与日志全部只看这里算出来的集合。
    let e2e_scan_roots = e2e_scan_roots_override();
    let requested_drive_roots: Vec<String> = match &e2e_scan_roots {
        Some(roots) => roots.clone(),
        None => settings.drive_roots.clone(),
    };
    if let Some(roots) = &e2e_scan_roots {
        log::info!(
            "[global-search] e2e scan-root override in effect: requested drive roots replaced with {:?}",
            roots
        );
    }

    // 只保留真实存在的盘根 —— watcher 与路由判定都基于它。
    let existing_drive_roots: Vec<String> = requested_drive_roots
        .iter()
        .filter(|root| {
            let path = Path::new(root.as_str());
            path.exists() && path.is_dir()
        })
        .cloned()
        .collect();

    // FORK-MODIFICATION 2026-11-19（B25-2）：可移动盘（U 盘 / 读卡器）不进索引根集合。
    //
    // 递归 watch 盘根会**常驻**持卷根句柄，Windows 的安全弹出因此被否决
    // （`CR_REMOVE_VETOED = 23`）。闸门必须落在**根集合构造处**而不是只落在
    // `ensure_watcher` 的入参上：路由判定要求
    // `same_drive_roots(watcher.roots, requested_roots)`（见 `decide_scan_route`）
    // 且增量判定要求 `same_drive_roots(indexed, requested)`，
    // 两套根集合会插着 U 盘时每轮退化成全量重扫（实测一轮 638 秒）。
    //
    // 代价（明确记录）：可移动盘整体不再进入全局搜索索引，
    // 也就是「U 盘内容搜不到」，换取「U 盘随时能安全弹出」。
    let valid_drive_roots = index_watcher::watchable_drive_roots(&existing_drive_roots);

    if valid_drive_roots.is_empty() {
        if let Ok(mut state) = GLOBAL_SEARCH_STATE.write() {
            state.status.is_scan_in_progress = false;
            state.status.total_drives_count = 0;
            state.status.current_drive_root = None;
        }
        return Err("No valid drives found to scan".to_string());
    }

    if let Ok(mut state) = GLOBAL_SEARCH_STATE.write() {
        state.status.total_drives_count = valid_drive_roots.len() as u32;
    }

    let app_owned_prefixes = {
        let state = GLOBAL_SEARCH_STATE
            .read()
            .map_err(|error| error.to_string())?;
        if state.app_owned_prefixes.is_empty() {
            vec![normalize_path(&base_dir.to_string_lossy())]
        } else {
            state.app_owned_prefixes.clone()
        }
    };

    // watcher 必须**先**建好 —— 全量扫描期间发生的变化才接得住。
    // 重开 watcher 会让代次 +1，路由判定靠代次比对发现这个缺口。
    let watcher_generation =
        index_watcher::ensure_watcher(&valid_drive_roots, &app_owned_prefixes).unwrap_or(0);
    let watcher_snapshot = index_watcher::watcher_snapshot();

    if e2e_scan_roots.is_some() {
        // 取证轮次必须是全量：增量路径（`flush_pending_changes`）没有
        // `staged_index_failure_detail` 取证点，跑出来的阴性不可用。
        log::info!(
            "[global-search] e2e scan-root override: forcing a full rescan of {:?}",
            valid_drive_roots
        );
    } else {
        match decide_scan_route(&base_dir, &valid_drive_roots, &watcher_snapshot) {
            IncrementalPlan::Incremental => {
                let task_base_dir = base_dir.clone();
                let task_index_path = index_path.clone();
                let task_settings = settings.clone();
                let task_reason = scan_reason.clone();

                tauri::async_runtime::spawn_blocking(move || {
                    run_incremental_pass(
                        &task_base_dir,
                        &task_index_path,
                        &task_settings,
                        scan_started_time,
                        task_reason,
                        watcher_generation,
                        &app_owned_prefixes,
                    );
                });

                return Ok(());
            }
            IncrementalPlan::FullRescan(blocker) => {
                log::info!(
                    "[global-search] falling back to a full rescan, blocker={:?}",
                    blocker
                );
            }
        }
    }

    tauri::async_runtime::spawn_blocking(move || {
        let cleanup_staging_path = staging_path.clone();
        let result =
            (|| -> Result<(u64, Vec<String>, Index, IndexReader, GlobalSearchIndexFields, u64), String> {
                let (index, fields) = create_fresh_index(&staging_path)?;
                // FORK-MODIFICATION 2026-11-28（批次 82）：成功路径取证点 1/4。
                log_staged_index_lifecycle("staging_created", &staging_path, "");

                let mut writer = create_bulk_index_writer(&index)?;

                let ignored_paths: Vec<String> = settings
                    .ignored_paths
                    .iter()
                    .map(|path| path.to_string())
                    .chain(builtin_ignored_paths().iter().map(|path| path.to_string()))
                    .chain(app_owned_prefixes.iter().map(|path| path.to_string()))
                    .collect();
                let ignored_matcher = IgnoredPathMatcher::new(&ignored_paths);

                if let Ok(mut state) = GLOBAL_SEARCH_STATE.write() {
                    state.status.total_drives_count = valid_drive_roots.len() as u32;
                }

                let indexed_count = AtomicU64::new(0);
                let path_update_counter = AtomicU64::new(0);
                let mut errors: Vec<GlobalSearchDriveScanError> = Vec::new();
                let mut scanned_count: u32 = 0;
                let mut indexed_drive_roots: Vec<String> = Vec::new();

                if settings.parallel_scan && valid_drive_roots.len() > 1 {
                    use std::thread;

                    thread::scope(|scope| {
                        let results: Vec<_> = valid_drive_roots
                            .iter()
                            .map(|root| {
                                let root = root.clone();
                                let ignored_matcher_ref = &ignored_matcher;
                                let writer_ref: &IndexWriter = &writer;
                                let indexed_count_ref = &indexed_count;
                                let path_update_counter_ref = &path_update_counter;
                                let cancel_flag_ref = &cancel_flag;
                                let scan_depth = settings.scan_depth;

                                scope.spawn(move || {
                                    if let Ok(mut state) = GLOBAL_SEARCH_STATE.write() {
                                        state.status.current_drive_root =
                                            Some(normalize_path(&root));
                                    }

                                    let result = scan_drive(
                                        &root,
                                        scan_depth,
                                        ignored_matcher_ref,
                                        path_update_counter_ref,
                                        &fields,
                                        writer_ref,
                                        indexed_count_ref,
                                        cancel_flag_ref,
                                    );

                                    if let Ok(mut state) = GLOBAL_SEARCH_STATE.write() {
                                        state.status.scanned_drives_count += 1;
                                        state.status.scan_indexed_item_count =
                                            indexed_count_ref.load(Ordering::Relaxed);
                                    }

                                    (root, result)
                                })
                            })
                            .collect();

                        for handle in results {
                            match handle.join() {
                                Ok((root, Ok(()))) => {
                                    indexed_drive_roots.push(normalize_path(&root));
                                }
                                Ok((_root, Err(error))) => {
                                    errors.push(error);
                                }
                                Err(_) => {}
                            }
                        }
                    });
                } else {
                    for root in valid_drive_roots.iter() {
                        if cancel_flag.load(Ordering::SeqCst) {
                            break;
                        }

                        let root_string = normalize_path(root);

                        if let Ok(mut state) = GLOBAL_SEARCH_STATE.write() {
                            state.status.current_drive_root = Some(root_string.clone());
                        }

                        let result = scan_drive(
                            root,
                            settings.scan_depth,
                            &ignored_matcher,
                            &path_update_counter,
                            &fields,
                            &writer,
                            &indexed_count,
                            &cancel_flag,
                        );

                        scanned_count += 1;
                        if let Ok(mut state) = GLOBAL_SEARCH_STATE.write() {
                            state.status.scanned_drives_count = scanned_count;
                            state.status.scan_indexed_item_count =
                                indexed_count.load(Ordering::Relaxed);
                        }

                        match result {
                            Ok(()) => {
                                indexed_drive_roots.push(root_string);
                            }
                            Err(error) => {
                                errors.push(error);
                            }
                        }
                    }
                }

                let should_skip_commit = should_skip_commit_after_failed_scan(
                    valid_drive_roots.len(),
                    &indexed_drive_roots,
                    &errors,
                );

                {
                    let mut state = GLOBAL_SEARCH_STATE
                        .write()
                        .map_err(|error| error.to_string())?;

                    if cancel_flag.load(Ordering::SeqCst) {
                        return Err("Scan cancelled".to_string());
                    }

                    state.status.drive_scan_errors = errors;
                    state.status.current_drive_root = None;

                    if should_skip_commit {
                        return Err("All selected drives failed to scan".to_string());
                    }

                    state.status.is_committing = true;
                    state.status.scan_phase = GlobalSearchScanPhase::Committing;
                }

                // FORK-MODIFICATION 2026-11-27（批次 75）：commit 窗口的落盘日志守卫。
                //
                // 目的：让「commit 阶段」在 **CDP 通道之外**可观测。
                // 批次 73 的 C-bad 档整段 73.7 s 采样，`sawCommitting` 恒为 false
                // —— 页面侧的 `global_search_get_status` 是秒级轮询，而 commit
                // 窗口常常比轮询间隔还短 ⇒ 候选②（commit 阶段卡顿）在页面通道上
                // 永远抓不到。这条守卫把窗口的起止和规模打进 app-data/logs，
                // 与 CDP 完全独立，可以单独取证。
                //
                // 失败路径（commit 失败 / 校验失败 / 替换失败）同样会落一条：
                // 守卫在闭包退出时被 drop，日志里能看到「窗口开了多久、在哪一步炸的」。
                let commit_window_log = CommitWindowLog {
                    started_ms: now_millis(),
                    indexed_items: indexed_count.load(Ordering::Relaxed),
                };

                writer.commit().map_err(|error| error.to_string())?;

                // 提交后显式合并，把 segment 数量压回上限。
                // `NoMergePolicy` 只关掉后台自动合并，显式 `merge()` 不受它影响。
                // 合并失败**不**让这次扫描失败：索引已经提交成功且可用，
                // 只是 segment 会多一些（下次扫描还会再合并）。
                if let Err(error) = merge_index_segments(&mut writer) {
                    log::warn!(
                        "[global-search] Failed to merge index segments after commit: {}",
                        error
                    );
                }
                writer.wait_merging_threads().map_err(|error| error.to_string())?;

                drop(index);

                let final_count = indexed_count.load(Ordering::Relaxed);
                // FORK-MODIFICATION 2026-11-28（批次 82）：成功路径取证点 2/4。
                // 只有 `writer.commit()` 与显式合并都成功才会走到这一行 ——
                // 真机日志里出现本行 ⇒ 提交确实落盘；只出现 1/4 而没有本行
                // ⇒ 失败点被夹在 commit / 合并段之内。
                log_staged_index_lifecycle(
                    "committed",
                    &staging_path,
                    &format!("indexed_items={final_count}"),
                );
                validate_staged_index(&staging_path, final_count)?;
                // FORK-MODIFICATION 2026-11-28（批次 82）：成功路径取证点 3/4。
                log_staged_index_lifecycle(
                    "validated",
                    &staging_path,
                    &format!("doc_count={final_count}"),
                );

                // FORK-MODIFICATION 2026-11-08：提交段的磁盘 IO 必须在状态锁**之外**。
                //
                // 根因（用户 2026-11-08 反馈「点左侧导航切换时出现无响应」）：
                // 这一段要做「替换索引目录 + 打开新索引 + 把扫描期间攒下的变化补写进
                // 索引 + 统计索引目录大小」，全是磁盘 IO；索引被上百万文件撑大、
                // 磁盘又正被扫描打满时，光替换目录与补写就能跑上好几秒。
                // 之前它整段在 `GLOBAL_SEARCH_STATE` 的**写锁**里，而 Tauri v2 的
                // **同步 command 跑在主线程** —— `global_search_get_status`
                // （前端在扫描期间一直在轮询）要抢同一把读锁，主线程被写锁挡住
                // ⇒ 窗口消息泵停摆 ⇒ Windows 判「未响应」。
                //
                // 为什么移出去是安全的：提交窗口由 `status.is_committing` 标记，
                // 查询侧（`query.rs`）在 `is_committing` 期间本来就直接返回空结果，
                // 读不到「旧 reader 已清空、新 reader 还没装上」的中间态。
                {
                    let mut state = GLOBAL_SEARCH_STATE
                        .write()
                        .map_err(|error| error.to_string())?;
                    state.index = None;
                    state.reader = None;
                    state.fields = None;
                }

                replace_index_dir(&staging_path, &index_path)?;
                // FORK-MODIFICATION 2026-11-28（批次 82）：成功路径取证点 4/4。
                // staging 已被搬成正式索引目录 ⇒ 这里统计的是**激活后**的现场。
                log_staged_index_lifecycle(
                    "activated",
                    &index_path,
                    &format!("staging_moved_from={}", staging_path.display()),
                );
                let (live_index, live_reader, live_fields) = open_or_create_index(&index_path)?;

                // watcher 在全量扫描**之前**就建好了，扫描期间发生的变化都
                // 攒在事件缓冲里 —— 全量落地之后必须把它们补进去，否则
                // 「扫描时才被创建的文件」会永久缺失。
                let flush_stats = flush_pending_changes(
                    &live_index,
                    &live_reader,
                    &live_fields,
                    &ignored_matcher,
                    settings.scan_depth,
                )?;

                if flush_stats.applied_operations > 0 {
                    log::info!(
                        "[global-search] flushed pending changes after full scan: operations={} skipped={} upserted={}",
                        flush_stats.applied_operations,
                        flush_stats.skipped_operations,
                        flush_stats.upserted_documents
                    );
                }

                let index_size = calculate_dir_size(&index_path);
                let live_doc_count = live_reader.searcher().num_docs();

                Ok((
                    live_doc_count,
                    indexed_drive_roots,
                    live_index,
                    live_reader,
                    live_fields,
                    index_size,
                ))
            })();

        // FORK-MODIFICATION 2026-11-28（批次 75）：失败现场取证必须发生在**清场之前**。
        //
        // 批次 74 的 `describe_staged_index_failure` 只包在 `validate_staged_index` 里，
        // 而 W-20 的真实失败点在 `writer.commit()` / `wait_merging_threads()` ——
        // 压根不经过 validate ⇒ 段文件清单从来没被输出过；现场又被随后的
        // `remove_dir_force` 抹掉 ⇒ 批次 73 只能看到 tantivy 的原始报错，无法定性。
        //
        // 这里把整个闭包的失败都接住：commit / merge / validate / 替换索引 任一环节
        // 失败，都会在清场前把 staging 目录的盘上事实（文件+字节数、managed.json、
        // meta.json）拼进错误串，并落一条 app 日志（status.json 的 last_scan_error
        // 可能被上层截断，日志是第二份保险）。
        let result = match result {
            Ok(value) => Ok(value),
            Err(error) => {
                // FORK-MODIFICATION 2026-11-28（批次 79）：取证**无条件**发生。
                //
                // 批次 75 在这里用 `cleanup_staging_path.exists()` 当守卫：
                // staging 目录一旦整体消失，就直接回原始错误，既不拼现场、
                // 也不落任何日志行 —— 取证仪器自己先闭了眼，真机两轮
                // 因此只能得到 `NO CAPTURE FOUND`（批次 75 的两轮报告）。
                //
                // 现在无条件走 `describe_staged_index_failure`：它对
                // 「目录读不到」本来就备了 `staging_dir_vanished` +
                // `parent_entries` 分支，正好能区分「目录级删除」
                // 与「组件级删除」两类现场。
                Err(staged_index_failure_detail(&cleanup_staging_path, &error))
            }
        };

        if result.is_err() && cleanup_staging_path.exists() {
            let _ = remove_dir_force(&cleanup_staging_path);
        }

        let result = result.map(
            |(doc_count, indexed_drive_roots, index, reader, fields, index_size)| {
                CommittedIndexUpdate {
                    doc_count,
                    index_size_bytes: index_size,
                    index,
                    reader,
                    fields,
                    indexed_drive_roots: Some(indexed_drive_roots),
                }
            },
        );

        // 全量与增量走**同一个**收尾函数。
        // 之前这里是一份复制粘贴的副本，复制品漏掉了 `scan round timings` 埋点，
        // 于是整轮耗时永远打不出来，验收脚本会一直等不到标记行。
        finalize_scan_state(
            &base_dir,
            &index_path,
            scan_started_time,
            scan_reason,
            GlobalSearchScanMode::Full,
            watcher_generation,
            result,
            !cancel_flag.load(Ordering::SeqCst),
        );
    });

    Ok(())
}

pub async fn global_search_index_paths(
    app: tauri::AppHandle,
    settings: IndexPathsSettings,
) -> Result<u64, String> {
    if settings.paths.is_empty() {
        return Ok(0);
    }

    {
        let state = GLOBAL_SEARCH_STATE
            .read()
            .map_err(|error| error.to_string())?;
        if state.status.is_scan_in_progress {
            return Err("A full scan is already in progress".to_string());
        }
    }

    let base_dir =
        crate::app_dirs::app_data_dir(&app).map_err(|error: tauri::Error| error.to_string())?;

    tauri::async_runtime::spawn_blocking(move || {
        global_search_index_paths_blocking(base_dir, settings)
    })
    .await
    .map_err(|join_error| format!("Global search path indexing task failed: {join_error}"))?
}

fn global_search_index_paths_blocking(
    base_dir: PathBuf,
    settings: IndexPathsSettings,
) -> Result<u64, String> {
    let index_path = index_dir(&base_dir);

    let (index, reader, fields) = open_or_create_index(&index_path)?;

    let mut writer = create_bulk_index_writer(&index)?;

    let app_owned_prefixes = {
        let state = GLOBAL_SEARCH_STATE
            .read()
            .map_err(|error| error.to_string())?;
        if state.app_owned_prefixes.is_empty() {
            vec![normalize_path(&base_dir.to_string_lossy())]
        } else {
            state.app_owned_prefixes.clone()
        }
    };

    let ignored_paths: Vec<String> = settings
        .ignored_paths
        .iter()
        .map(|path| path.to_string())
        .chain(builtin_ignored_paths().iter().map(|path| path.to_string()))
        .chain(app_owned_prefixes.iter().map(|path| path.to_string()))
        .collect();
    let ignored_matcher = IgnoredPathMatcher::new(&ignored_paths);
    let path_update_counter = AtomicU64::new(0);

    let mut indexed_count: u64 = 0;
    let mut did_mutate_index = false;
    let scan_depth = settings.scan_depth.max(1);

    for dir_path in &settings.paths {
        let path = Path::new(dir_path);

        if !path.exists() || !path.is_dir() {
            continue;
        }

        let normalized_dir = normalize_path(dir_path);

        if ignored_matcher.is_ignored(&normalized_dir) {
            continue;
        }

        // 旧实现只删了「路径恰好等于 dir/ 的那一条」与「dir 自己」——
        // 子树一条都删不掉，目录里的旧文档会一直留在索引里。
        // 改成前缀删除：路径自己 + 它下面全部，一起走。
        delete_prefix(&writer, &fields, &normalized_dir)?;
        did_mutate_index = true;

        for entry_result in WalkDir::new(path)
            .follow_links(false)
            .max_depth(scan_depth)
            .into_iter()
            .filter_entry(|entry| {
                should_scan_walk_entry(entry.path(), &ignored_matcher, &path_update_counter)
            })
        {
            let entry = match entry_result {
                Ok(entry) => entry,
                Err(_) => continue,
            };

            if entry.depth() == 0 {
                continue;
            }

            let entry_path = entry.path();
            let path_string = match entry_path.to_str() {
                Some(path_str) => normalize_path(path_str),
                None => continue,
            };

            if ignored_matcher.is_ignored(&path_string) {
                continue;
            }

            let did_add_doc = add_path_doc(&writer, &fields, entry_path, &path_string);

            if did_add_doc {
                indexed_count += 1;
            }
        }
    }

    if did_mutate_index {
        writer.commit().map_err(|error| error.to_string())?;

        // 增量扫描直接往常驻索引里提交，每提交一次就多一个 segment。
        // 提交后显式合并，把 segment 数量压回上限。
        // 合并失败不影响本次增量扫描的结果（索引已提交且可用）。
        if let Err(error) = merge_index_segments(&mut writer) {
            log::warn!(
                "[global-search] Failed to merge index segments after commit: {}",
                error
            );
        }
        writer
            .wait_merging_threads()
            .map_err(|error| error.to_string())?;

        reader.reload().map_err(|error| error.to_string())?;

        let new_total = reader.searcher().num_docs();
        let index_size = calculate_dir_size(&index_path);

        if let Ok(mut state) = GLOBAL_SEARCH_STATE.write() {
            apply_committed_index_status(
                &mut state,
                &base_dir,
                CommittedIndexUpdate {
                    doc_count: new_total,
                    index_size_bytes: index_size,
                    index,
                    reader,
                    fields,
                    indexed_drive_roots: None,
                },
                true,
            );
        }
    }

    Ok(indexed_count)
}

/// 批次 82：成功路径的生命周期取证。
///
/// 为什么需要它：`commit window end:` 只覆盖「commit 开始到守卫 drop」这一段，
/// 回答不了「staging 目录何时建出来、提交后落了多少段文件、校验通过是多少文档、
/// 目录何时被激活成正式索引」。W-20 要定性，必须有一份**成功基线**做对照：
/// 真机诱导失败时，日志里缺哪几个 stage，才知道失败停在 commit 之前、之中还是之后。
///
/// 判据中性：只读目录元数据并打 INFO，**不参与**任何成功/失败判定；
/// 统计不出来就退化成 `unreadable(kind)`，绝不让取证本身导致扫描失败。
fn describe_sidecar_dir(path: &Path) -> String {
    match std::fs::read_dir(path) {
        Ok(entries) => {
            let mut files: u64 = 0;
            let mut bytes: u64 = 0;
            for entry in entries.flatten() {
                if let Ok(metadata) = entry.metadata() {
                    if metadata.is_file() {
                        files += 1;
                        bytes = bytes.saturating_add(metadata.len());
                    }
                }
            }
            format!("files={files} bytes={bytes}")
        }
        Err(error) => format!("unreadable({:?})", error.kind()),
    }
}

fn log_staged_index_lifecycle(stage: &str, path: &Path, detail: &str) {
    log::info!(
        "[global-search] staged index lifecycle: stage={} path={} {} {}",
        stage,
        path.display(),
        describe_sidecar_dir(path),
        detail
    );
}

/// 批次 79：失败现场取证必须**无条件**发生。
///
/// 批次 75 的旧语义用 `cleanup_staging_path.exists()` 当守卫：
/// staging 目录一旦整体消失（目录级删除，例如 `cleanup_orphan_index_dirs`
/// 的孤儿清理竞态把运行中扫描的 staging 目录删了），就直接回原始错误，
/// 既不拼现场、也不落任何日志行 —— 取证仪器自己先闭了眼，
/// 真机两轮因此只能得到 `NO CAPTURE FOUND`。
///
/// `describe_staged_index_failure` 本来就为这类现场备好了
/// `staging_dir_vanished` + `parent_entries` 分支；去掉守卫让它无条件跑到。
fn staged_index_failure_detail(staging_path: &Path, raw_error: &str) -> String {
    let detail = describe_staged_index_failure(staging_path, raw_error);
    log::error!("[global-search] staged index failure detail: {detail}");
    detail
}

#[cfg(test)]
mod tests {
    use super::*;
    use once_cell::sync::Lazy;
    use std::sync::atomic::AtomicBool;
    use std::sync::{Arc, Mutex as StdMutex};

    #[test]
    fn parse_e2e_scan_roots_keeps_real_roots_and_drops_empty_segments() {
        // 好样本：分号分隔 + 前后空白 + 空段，结果必须只剩两个真实路径。
        assert_eq!(
            parse_e2e_scan_roots("C:\\fixture\\one;;  C:\\fixture\\two ;"),
            Some(vec![
                "C:\\fixture\\one".to_string(),
                "C:\\fixture\\two".to_string(),
            ])
        );

        // 坏样本：空串 / 只有分隔符与空白。必须回 None。
        // 若这里返回 `Some(vec![])`，`valid_drive_roots` 会为空并报
        // "No valid drives found to scan"，取证轮次会以「装置没跑起来」告终
        // 而不是静默扫真实盘 —— 但那已经是另一种失败，不能靠它兜底。
        assert_eq!(parse_e2e_scan_roots(""), None);
        assert_eq!(parse_e2e_scan_roots("  ;  ; "), None);
    }
    use tempfile::TempDir;

    static GLOBAL_SEARCH_TEST_LOCK: Lazy<StdMutex<()>> = Lazy::new(|| StdMutex::new(()));

    #[test]
    fn committed_index_status_clears_valid_flag_and_persists_meta_for_empty_index() {
        let temp = TempDir::new().unwrap();
        let base_dir = temp.path();
        let index_path = index_dir(base_dir);
        let (index, reader, fields) = open_or_create_index(&index_path).unwrap();

        let mut state = GlobalSearchState {
            status: GlobalSearchStatus {
                is_scan_in_progress: false,
                is_committing: false,
                is_parallel_scan: false,
                scan_phase: GlobalSearchScanPhase::Idle,
                scan_reason: None,
                last_scan_time: Some(1),
                last_scan_outcome: None,
                last_scan_reason: None,
                last_scan_started_time: None,
                last_scan_finished_time: None,
                last_scan_duration_ms: None,
                last_scan_indexed_item_count: None,
                last_scan_error: None,
                last_failed_scan: None,
                last_scan_mode: None,
                incremental_ready: false,
                incremental_watcher_generation: 0,
                last_incremental_failed: false,
                indexed_item_count: 999,
                scan_indexed_item_count: 0,
                indexed_drive_roots: vec!["C:/".to_string()],
                index_size_bytes: 0,
                current_drive_root: None,
                current_scan_path: None,
                drive_scan_errors: vec![],
                is_index_valid: true,
                scanned_drives_count: 0,
                total_drives_count: 0,
            },
            index: None,
            reader: None,
            fields: None,
            cancel_flag: Arc::new(AtomicBool::new(false)),
            app_owned_prefixes: vec![],
        };

        apply_committed_index_status(
            &mut state,
            base_dir,
            CommittedIndexUpdate {
                doc_count: 0,
                index_size_bytes: 0,
                index,
                reader,
                fields,
                indexed_drive_roots: Some(vec![]),
            },
            true,
        );

        assert!(!state.status.is_index_valid);
        assert_eq!(state.status.indexed_item_count, 0);
        assert!(state.status.indexed_drive_roots.is_empty());
        assert!(state.status.last_scan_time.unwrap() > 1);
        let meta = read_meta(base_dir).expect("meta written");
        assert_eq!(meta.indexed_item_count, 0);
        assert_eq!(meta.indexed_item_count, state.status.indexed_item_count);
        assert!(meta.indexed_drive_roots.is_empty());
        assert_eq!(meta.last_scan_time, state.status.last_scan_time);
    }

    #[test]
    fn cancel_scan_sets_cancel_flag_and_canceling_phase() {
        let _lock_guard = GLOBAL_SEARCH_TEST_LOCK.lock().unwrap();

        {
            let mut state = GLOBAL_SEARCH_STATE.write().unwrap();
            state.status.is_scan_in_progress = true;
            state.status.is_committing = false;
            state.status.scan_phase = GlobalSearchScanPhase::Scanning;
            state.cancel_flag.store(false, Ordering::SeqCst);
        }

        global_search_cancel_scan().unwrap();

        let state = GLOBAL_SEARCH_STATE.read().unwrap();
        assert!(state.cancel_flag.load(Ordering::SeqCst));
        assert_eq!(state.status.scan_phase, GlobalSearchScanPhase::Canceling);
        drop(state);

        let mut state = GLOBAL_SEARCH_STATE.write().unwrap();
        state.status.is_scan_in_progress = false;
        state.status.scan_phase = GlobalSearchScanPhase::Idle;
        state.cancel_flag.store(false, Ordering::SeqCst);
    }

    #[test]
    fn cancel_scan_does_not_cancel_committing_scan() {
        let _lock_guard = GLOBAL_SEARCH_TEST_LOCK.lock().unwrap();

        {
            let mut state = GLOBAL_SEARCH_STATE.write().unwrap();
            state.status.is_scan_in_progress = true;
            state.status.is_committing = true;
            state.status.scan_phase = GlobalSearchScanPhase::Committing;
            state.cancel_flag.store(false, Ordering::SeqCst);
        }

        global_search_cancel_scan().unwrap();

        let state = GLOBAL_SEARCH_STATE.read().unwrap();
        assert!(!state.cancel_flag.load(Ordering::SeqCst));
        assert_eq!(state.status.scan_phase, GlobalSearchScanPhase::Committing);
        drop(state);

        let mut state = GLOBAL_SEARCH_STATE.write().unwrap();
        state.status.is_scan_in_progress = false;
        state.status.is_committing = false;
        state.status.scan_phase = GlobalSearchScanPhase::Idle;
        state.cancel_flag.store(false, Ordering::SeqCst);
    }

    #[test]
    fn cancelled_outcome_wins_even_if_result_succeeded() {
        assert_eq!(
            scan_outcome_for_result(true, true),
            GlobalSearchScanOutcome::Canceled
        );
    }

    #[test]
    fn failed_full_scan_without_successful_drives_skips_commit() {
        let errors = vec![GlobalSearchDriveScanError {
            drive_root: "C:/".to_string(),
            message: "Access denied".to_string(),
        }];

        assert!(should_skip_commit_after_failed_scan(1, &[], &errors));
    }

    #[test]
    fn empty_successful_full_scan_can_commit() {
        let indexed_drive_roots = vec!["C:/".to_string()];

        assert!(!should_skip_commit_after_failed_scan(
            1,
            &indexed_drive_roots,
            &[]
        ));
    }

    fn write_test_doc(writer: &IndexWriter, fields: &GlobalSearchIndexFields, path: &str) {
        writer
            .add_document(doc!(
                fields.path => path.to_string(),
                fields.name => path.to_string(),
                fields.name_lower => path.to_lowercase(),
                fields.is_file => 1u64,
                fields.is_dir => 0u64,
                fields.modified_time => 0u64,
                fields.size => 0u64,
            ))
            .unwrap();
    }

    #[test]
    fn deleting_a_prefix_removes_the_whole_subtree() {
        let temp = TempDir::new().unwrap();
        let base_dir = temp.path();
        let index_path = index_dir(base_dir);
        let (index, reader, fields) = open_or_create_index(&index_path).unwrap();

        let mut writer = create_bulk_index_writer(&index).unwrap();
        write_test_doc(&writer, &fields, "C:/dir/a.txt");
        write_test_doc(&writer, &fields, "C:/dir/sub/b.txt");
        write_test_doc(&writer, &fields, "C:/directory/c.txt");
        writer.commit().unwrap();
        reader.reload().unwrap();

        assert_eq!(reader.searcher().num_docs(), 3);

        delete_prefix(&writer, &fields, "C:/dir").unwrap();
        writer.commit().unwrap();
        reader.reload().unwrap();

        assert_eq!(reader.searcher().num_docs(), 1);
        assert!(path_is_indexed(&reader, &fields, "C:/directory/c.txt"));
        assert!(!path_is_indexed(&reader, &fields, "C:/dir/a.txt"));
        assert!(!path_is_indexed(&reader, &fields, "C:/dir/sub/b.txt"));
    }

    #[test]
    fn applying_index_ops_upserts_a_new_file_and_drops_a_deleted_one() {
        let temp = TempDir::new().unwrap();
        let base_dir = temp.path();
        let index_path = index_dir(base_dir);
        let (index, reader, fields) = open_or_create_index(&index_path).unwrap();

        let mut writer = create_bulk_index_writer(&index).unwrap();

        let existing = temp.path().join("existing.txt");
        std::fs::write(&existing, b"x").unwrap();
        let fresh = temp.path().join("fresh.txt");
        std::fs::write(&fresh, b"y").unwrap();

        let existing_path = normalize_path(&existing.to_string_lossy());
        let fresh_path = normalize_path(&fresh.to_string_lossy());

        write_test_doc(&writer, &fields, &existing_path);
        writer.commit().unwrap();
        reader.reload().unwrap();

        // 这里刻意用空的忽略表：临时目录在 %TEMP% 下，
        // 用内置忽略规则会把整棵子树剪掉，测的就不是删除逻辑了。
        let matcher = IgnoredPathMatcher::new(&[]);

        let ops = vec![
            IndexOp::UpsertFile {
                path: fresh_path.clone(),
            },
            IndexOp::DeletePrefix {
                prefix: existing_path.clone(),
            },
        ];

        let stats = apply_index_ops(&writer, &reader, &fields, &ops, &matcher, 3).unwrap();
        writer.commit().unwrap();
        reader.reload().unwrap();

        assert_eq!(stats.applied_operations, 2);
        assert_eq!(stats.upserted_documents, 1);
        assert_eq!(reader.searcher().num_docs(), 1);
        assert!(path_is_indexed(&reader, &fields, &fresh_path));
        assert!(!path_is_indexed(&reader, &fields, &existing_path));
    }

    #[test]
    fn a_tree_rescan_covers_the_single_file_operations_below_it() {
        let temp = TempDir::new().unwrap();
        let base_dir = temp.path();
        let index_path = index_dir(base_dir);
        let (index, reader, fields) = open_or_create_index(&index_path).unwrap();

        let mut writer = create_bulk_index_writer(&index).unwrap();

        let dir = temp.path().join("tree");
        std::fs::create_dir_all(&dir).unwrap();
        let file = dir.join("a.txt");
        std::fs::write(&file, b"x").unwrap();

        let dir_path = normalize_path(&dir.to_string_lossy());
        let file_path = normalize_path(&file.to_string_lossy());

        let matcher = IgnoredPathMatcher::new(&[]);

        let ops = vec![
            IndexOp::UpsertTree {
                prefix: dir_path.clone(),
            },
            IndexOp::UpsertFile {
                path: file_path.clone(),
            },
        ];

        let stats = apply_index_ops(&writer, &reader, &fields, &ops, &matcher, 3).unwrap();
        writer.commit().unwrap();
        reader.reload().unwrap();

        assert_eq!(stats.applied_operations, 1);
        assert_eq!(stats.skipped_operations, 1);
        assert!(path_is_indexed(&reader, &fields, &file_path));
    }

    /// 给「失败回退」测试造一份真实的旧索引。
    fn seed_previous_index(index_path: &Path, doc_count: usize) {
        let (index, _reader, fields) = open_or_create_index(index_path).unwrap();
        let mut writer = create_bulk_index_writer(&index).unwrap();
        for doc_index in 0..doc_count {
            write_test_doc(&writer, &fields, &format!("C:/seed/doc-{doc_index}.txt"));
        }
        writer.commit().unwrap();
    }

    /// 把全局状态摆成「一轮扫描进行中、内存里没有任何索引」。
    fn prepare_state_for_failed_scan() {
        let mut state = GLOBAL_SEARCH_STATE.write().unwrap();
        state.index = None;
        state.reader = None;
        state.fields = None;
        state.status.is_scan_in_progress = true;
        state.status.is_committing = false;
        state.status.is_parallel_scan = false;
        state.status.scan_phase = GlobalSearchScanPhase::Scanning;
        state.status.scan_indexed_item_count = 0;
        state.status.last_scan_error = None;
        state.cancel_flag.store(false, Ordering::SeqCst);
    }

    /// 测试末把全局索引句柄放掉，别把临时目录的文件句柄带进下一条测试。
    fn release_global_search_state() {
        let mut state = GLOBAL_SEARCH_STATE.write().unwrap();
        state.index = None;
        state.reader = None;
        state.fields = None;
        state.status.is_scan_in_progress = false;
        state.status.is_committing = false;
        state.status.scan_phase = GlobalSearchScanPhase::Idle;
        state.cancel_flag.store(false, Ordering::SeqCst);
    }

    fn finalize_failed_scan(base_dir: &Path, index_path: &Path, message: &str) {
        finalize_scan_state(
            base_dir,
            index_path,
            0,
            GlobalSearchScanReason::Manual,
            GlobalSearchScanMode::Full,
            0,
            Err(message.to_string()),
            false,
        );
    }

    #[test]
    fn failed_full_scan_reopens_the_previous_index_still_on_disk() {
        let _lock_guard = GLOBAL_SEARCH_TEST_LOCK.lock().unwrap();
        let temp = TempDir::new().unwrap();
        let base_dir = temp.path();
        let index_path = index_dir(base_dir);
        seed_previous_index(&index_path, 3);

        prepare_state_for_failed_scan();
        finalize_failed_scan(base_dir, &index_path, "staged index validation failed");

        {
            let state = GLOBAL_SEARCH_STATE.read().unwrap();
            assert!(
                state.reader.is_some(),
                "a failed scan must keep the previous index readable"
            );
            assert!(state.fields.is_some());
            assert_eq!(state.status.indexed_item_count, 3);
            assert!(state.status.is_index_valid);
            assert!(!state.status.is_scan_in_progress);
            assert!(!state.status.is_committing);
            assert!(matches!(
                state.status.last_scan_outcome,
                Some(GlobalSearchScanOutcome::Failed)
            ));
            assert_eq!(
                state.status.last_scan_error.as_deref(),
                Some("staged index validation failed")
            );
        }

        let meta = read_meta(base_dir).expect("failed scan must still write status meta");
        assert_eq!(meta.indexed_item_count, 3);

        release_global_search_state();
    }

    #[test]
    fn failed_full_scan_restores_the_previous_index_from_a_backup() {
        let _lock_guard = GLOBAL_SEARCH_TEST_LOCK.lock().unwrap();
        let temp = TempDir::new().unwrap();
        let base_dir = temp.path();
        let index_path = index_dir(base_dir);
        // 模拟 `replace_index_dir` 已经把旧目录改名成备份、但激活新索引失败：
        // 此刻 `index` 目录完全不存在，唯一还能救的是备份。
        let backup_path = base_dir
            .join("global-search")
            .join(".index.backup.1700000000000.4242");
        seed_previous_index(&backup_path, 2);
        assert!(!index_path.exists());

        prepare_state_for_failed_scan();
        finalize_failed_scan(base_dir, &index_path, "failed to activate the staged index");

        {
            let state = GLOBAL_SEARCH_STATE.read().unwrap();
            assert!(
                state.reader.is_some(),
                "the backup must be moved back and reopened"
            );
            assert_eq!(state.status.indexed_item_count, 2);
            assert!(state.status.is_index_valid);
        }
        assert!(
            index_path.exists(),
            "the backup must be renamed back into place"
        );
        assert!(
            !backup_path.exists(),
            "the restored backup must not be left behind"
        );

        release_global_search_state();
    }

    #[test]
    fn failed_full_scan_without_any_previous_index_creates_nothing() {
        let _lock_guard = GLOBAL_SEARCH_TEST_LOCK.lock().unwrap();
        let temp = TempDir::new().unwrap();
        let base_dir = temp.path();
        let index_path = index_dir(base_dir);

        prepare_state_for_failed_scan();
        finalize_failed_scan(base_dir, &index_path, "no index was ever built");

        {
            let state = GLOBAL_SEARCH_STATE.read().unwrap();
            assert!(state.reader.is_none());
            assert_eq!(state.status.indexed_item_count, 0);
            assert!(!state.status.is_index_valid);
        }
        assert!(
            !index_path.exists(),
            "the fallback path must never create an empty index directory"
        );
        let meta = read_meta(base_dir).expect("failed scan must still write status meta");
        assert_eq!(meta.indexed_item_count, 0);
        assert!(meta.last_scan_error.is_some());

        release_global_search_state();
    }

    #[test]
    fn failed_full_scan_leaves_a_schema_mismatched_index_alone() {
        let _lock_guard = GLOBAL_SEARCH_TEST_LOCK.lock().unwrap();
        let temp = TempDir::new().unwrap();
        let base_dir = temp.path();
        let index_path = index_dir(base_dir);
        std::fs::create_dir_all(&index_path).unwrap();
        // 用一份字段对不上的 schema 造「旧版本索引」，这正是升级后最常见、
        // 也最容易被 `open_or_create_index` 整目录删掉的现场。
        let mut legacy_builder = tantivy::schema::Schema::builder();
        legacy_builder
            .add_text_field("legacy_path", tantivy::schema::TEXT | tantivy::schema::STORED);
        let mismatched_schema = legacy_builder.build();
        tantivy::Index::create_in_dir(&index_path, mismatched_schema).unwrap();
        let size_before = calculate_dir_size(&index_path);
        assert!(size_before > 0);

        prepare_state_for_failed_scan();
        finalize_failed_scan(base_dir, &index_path, "the index schema did not match");

        {
            let state = GLOBAL_SEARCH_STATE.read().unwrap();
            assert!(
                state.reader.is_none(),
                "a schema-mismatched index must not be reported as usable"
            );
            assert_eq!(state.status.indexed_item_count, 0);
            assert!(!state.status.is_index_valid);
        }
        assert!(
            index_path.exists(),
            "a failed scan must never delete a schema-mismatched index directory"
        );
        assert!(
            index_path.join("meta.json").exists(),
            "a failed scan must leave the pre-existing index meta.json in place"
        );
        assert_eq!(
            calculate_dir_size(&index_path),
            size_before,
            "a failed scan must not rebuild the index directory from scratch"
        );

        release_global_search_state();
    }

    /// 批次 79 · 好样本：staging 目录**健在**时，取证必须给出文件级现场。
    ///
    /// 这是判别器的另一半：坏样本证明「目录消失也要落场」，
    /// 好样本证明「现场还在的时候别把它弄丢」。
    #[test]
    fn staged_index_failure_detail_reports_files_when_staging_dir_survives() {
        let temp = TempDir::new().unwrap();
        let base_dir = temp.path();
        let staging_path = base_dir.join(".index.staging.1700000000000.4242");
        std::fs::create_dir_all(&staging_path).unwrap();
        std::fs::write(staging_path.join("meta.json"), b"{}").unwrap();
        std::fs::write(staging_path.join(".managed.json"), b"[]").unwrap();
        std::fs::write(staging_path.join("0.fieldnorm"), b"xx").unwrap();

        let detail = staged_index_failure_detail(&staging_path, "Failed to open file for read");

        assert!(
            detail.contains("segment_files="),
            "a surviving staging dir must report its segment components, got: {detail}"
        );
        assert!(
            detail.contains("staging_files="),
            "a surviving staging dir must report every file with its size, got: {detail}"
        );
        assert!(
            detail.contains("managed.json="),
            "the managed directory manifest must be captured, got: {detail}"
        );
        assert!(
            detail.contains("meta.json="),
            "the index meta must be captured, got: {detail}"
        );
        assert!(
            detail.contains("0.fieldnorm:2"),
            "the segment component must show up with its byte size, got: {detail}"
        );
        assert!(
            !detail.contains("staging_dir_vanished"),
            "a surviving staging dir must not be reported as vanished, got: {detail}"
        );
        assert!(
            detail.contains("Failed to open file for read"),
            "the original error must be preserved, got: {detail}"
        );
    }

    /// 批次 79 · 坏样本：staging 目录**整体消失**时，取证必须照样落场。
    ///
    /// 旧语义（批次 75）用 `exists()` 当守卫，目录一消失就回原始错误、
    /// 一行日志都不落 —— 真机两轮 `NO CAPTURE FOUND` 就是这么来的。
    /// 这条断言锁住「目录级删除」这一类现场的判别标记。
    #[test]
    fn staged_index_failure_detail_reports_vanished_staging_dir() {
        let temp = TempDir::new().unwrap();
        let base_dir = temp.path();
        let staging_path = base_dir.join(".index.staging.1700000000000.4242");

        // 父目录里留一个兄弟 staging 目录，用来验证 `parent_entries`
        // 真的抓到了现场（它同时也是「多轮扫描并发」的旁证）。
        std::fs::create_dir_all(&staging_path).unwrap();
        std::fs::create_dir_all(base_dir.join(".index.staging.1699999999999.1111")).unwrap();
        std::fs::remove_dir_all(&staging_path).unwrap();
        assert!(!staging_path.exists());

        let detail = staged_index_failure_detail(&staging_path, "Failed to open file for read");

        assert!(
            detail.contains("staging_dir_vanished"),
            "a vanished staging dir must be reported as vanished, got: {detail}"
        );
        assert!(
            detail.contains("parent_entries="),
            "the parent listing is the discriminator for directory-level deletion, got: {detail}"
        );
        assert!(
            detail.contains(".index.staging.1699999999999.1111/"),
            "the sibling staging dir must show up in parent_entries, got: {detail}"
        );
        assert!(
            detail.contains("Failed to open file for read"),
            "the original error must be preserved, got: {detail}"
        );
    }

    /// 批次 88 · 造一份合法的状态 meta。
    fn sample_meta() -> GlobalSearchMeta {
        GlobalSearchMeta {
            last_scan_time: Some(42),
            indexed_item_count: 7,
            schema_version: SCHEMA_VERSION,
            last_scan_outcome: Some(GlobalSearchScanOutcome::Completed),
            last_scan_reason: Some(GlobalSearchScanReason::Manual),
            last_scan_started_time: Some(1),
            last_scan_finished_time: Some(2),
            last_scan_duration_ms: Some(1),
            last_scan_indexed_item_count: Some(7),
            last_scan_error: None,
            indexed_drive_roots: vec!["C:/".to_string()],
            last_scan_mode: Some(GlobalSearchScanMode::Full),
            incremental_ready: true,
            incremental_watcher_generation: 3,
            last_incremental_failed: false,
            last_failed_scan: None,
        }
    }

    /// 批次 88 · 核心判别用例：失败现场要能跨轮保留。
    ///
    /// 旧实现只有 `last_scan_outcome` / `last_scan_error` 这两个「上一轮」字段，
    /// 成功一轮就整体覆盖 ⇒ 失败证据当场消失
    /// （批次 82 交接文档 §五十九 第 10 节第 2 条）。
    ///
    /// 本用例的正反两面：
    ///  * 失败轮 ⇒ `last_failed_scan` 有值，且落盘到 status.json；
    ///  * 随后的**成功**轮 ⇒ `last_failed_scan` **仍在**，
    ///    而 `last_scan_outcome` 变成 Completed（两个字段语义不同，不能混）。
    #[test]
    fn a_failed_scan_keeps_its_evidence_after_the_next_successful_scan() {
        let _lock_guard = GLOBAL_SEARCH_TEST_LOCK.lock().unwrap();
        let temp = TempDir::new().unwrap();
        let base_dir = temp.path();
        let index_path = index_dir(base_dir);
        seed_previous_index(&index_path, 2);

        prepare_state_for_failed_scan();
        finalize_failed_scan(base_dir, &index_path, "staged index validation failed");

        {
            let state = GLOBAL_SEARCH_STATE.read().unwrap();
            let failure = state
                .status
                .last_failed_scan
                .as_ref()
                .expect("a failed scan must record its failure evidence");
            assert_eq!(
                failure.error.as_deref(),
                Some("staged index validation failed")
            );
            assert_eq!(failure.mode, Some(GlobalSearchScanMode::Full));
            assert_eq!(failure.reason, Some(GlobalSearchScanReason::Manual));
            assert!(failure.started_time.is_some());
            assert!(failure.finished_time.is_some());
            assert!(failure.duration_ms.is_some());
        }

        let failed_meta = read_meta(base_dir).expect("a failed scan must still write status meta");
        assert_eq!(
            failed_meta
                .last_failed_scan
                .as_ref()
                .and_then(|failure| failure.error.as_deref()),
            Some("staged index validation failed"),
            "the persisted meta must carry the failure evidence"
        );

        // 下一轮**成功**扫描：失败现场必须还在，只是「上一轮结果」更新成了 Completed。
        let (index, reader, fields) = open_or_create_index(&index_path).unwrap();
        prepare_state_for_failed_scan();
        finalize_scan_state(
            base_dir,
            &index_path,
            0,
            GlobalSearchScanReason::Manual,
            GlobalSearchScanMode::Full,
            0,
            Ok(CommittedIndexUpdate {
                doc_count: 2,
                index_size_bytes: 0,
                index,
                reader,
                fields,
                indexed_drive_roots: None,
            }),
            false,
        );

        let success_meta = read_meta(base_dir).expect("a successful scan must still write status meta");
        assert_eq!(
            success_meta.last_scan_outcome,
            Some(GlobalSearchScanOutcome::Completed),
            "the last-round outcome must still be updated by a successful scan"
        );
        assert_eq!(
            success_meta
                .last_failed_scan
                .as_ref()
                .and_then(|failure| failure.error.as_deref()),
            Some("staged index validation failed"),
            "a successful scan must not erase the previous failure evidence"
        );

        release_global_search_state();
    }

    /// 批次 88 · 写盘前自检：不合法的内容不许落盘，旧文件逐字节不变。
    ///
    /// 判别点是「旧文件**逐字节**不变」——
    /// 只断言「读回来还是旧的」不够，写坏了再读回来也是坏的。
    #[test]
    fn write_meta_refuses_an_invalid_meta_and_keeps_the_previous_file_intact() {
        let temp = TempDir::new().unwrap();
        let base_dir = temp.path();
        let status_path = base_dir.join("global-search").join("status.json");

        let meta = sample_meta();
        write_meta(base_dir, &meta).expect("a valid meta must be writable");

        let before = std::fs::read(&status_path).expect("the status file must exist");

        let mut invalid = meta.clone();
        invalid.schema_version = SCHEMA_VERSION + 1;
        let error = write_meta(base_dir, &invalid)
            .expect_err("a meta with a foreign schema version must be refused");
        assert!(
            error.contains("schema_version"),
            "the refusal must say what was wrong, got: {error}"
        );

        let after = std::fs::read(&status_path).expect("the status file must still exist");
        assert_eq!(
            before, after,
            "a refused write must leave the previous status file byte-for-byte intact"
        );

        let read_back = read_meta(base_dir).expect("the previous meta must still be readable");
        assert_eq!(read_back.schema_version, SCHEMA_VERSION);
    }

    /// 批次 88 · 好样本：合法内容能反复替换，盘上的文件始终完整可解析。
    #[test]
    fn write_meta_replaces_the_status_file_and_leaves_no_temporary_behind() {
        let temp = TempDir::new().unwrap();
        let base_dir = temp.path();

        let mut meta = sample_meta();
        write_meta(base_dir, &meta).expect("the first write must succeed");

        meta.indexed_item_count = 99;
        meta.last_failed_scan = Some(GlobalSearchScanFailure {
            error: Some("boom".to_string()),
            started_time: Some(1),
            finished_time: Some(2),
            duration_ms: Some(1),
            mode: Some(GlobalSearchScanMode::Full),
            reason: Some(GlobalSearchScanReason::Manual),
        });
        write_meta(base_dir, &meta).expect("the second write must succeed");

        let read_back = read_meta(base_dir).expect("the replaced meta must be readable");
        assert_eq!(read_back.indexed_item_count, 99);
        assert_eq!(
            read_back
                .last_failed_scan
                .as_ref()
                .and_then(|failure| failure.error.clone()),
            Some("boom".to_string()),
            "the failure evidence must survive the replacement"
        );
        assert!(
            !base_dir
                .join("global-search")
                .join("status.json.tmp")
                .exists(),
            "a successful replace must not leave a temporary file behind"
        );
    }
}
