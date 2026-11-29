// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

use super::state::GlobalSearchIndexFields;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tantivy::indexer::{IndexWriter, NoMergePolicy};
use tantivy::schema::{
    IndexRecordOption, Schema, TextFieldIndexing, TextOptions, FAST, STORED, STRING,
};
use tantivy::{Index, IndexReader, ReloadPolicy};

/// **本地**索引的 schema。
///
/// ⚠️ **不要在这里加字段。** 本地索引是全盘扫描建出来的，schema 一变，
/// 盘上的旧索引立刻作废（`open_or_create_index` 会把它整个清掉重建）
/// ⇒ 所有用户都被迫重扫一次硬盘，几十分钟到几小时。
///
/// 云盘索引要加字段就加在 `build_remote_schema` 里 —— 那份索引只在用户
/// 显式重建时刷新，改 schema 的代价只是「升级后重建一次」。
pub(super) fn build_schema() -> (Schema, GlobalSearchIndexFields) {
    build_schema_inner(false)
}

/// **云盘**索引的 schema —— 与本地**逐字一致**，只多一个 `connection_id` 字段。
///
/// 为什么要多这个字段：查询侧要按「当前勾选了哪些网盘」过滤结果。
/// 过滤必须发生在**索引层**（`TermQuery` 打在 `connection_id` 上），
/// 否则被取消勾选的网盘会先把候选预算吃光，勾选中的网盘反而一条都搜不到。
pub(super) fn build_remote_schema() -> (Schema, GlobalSearchIndexFields) {
    build_schema_inner(true)
}

fn build_schema_inner(with_connection_id: bool) -> (Schema, GlobalSearchIndexFields) {
    let mut schema_builder = Schema::builder();

    let name_indexing = TextFieldIndexing::default()
        .set_tokenizer("default")
        .set_index_option(IndexRecordOption::WithFreqsAndPositions);
    let name_options = TextOptions::default()
        .set_indexing_options(name_indexing)
        .set_stored();

    let path = schema_builder.add_text_field("path", STRING | STORED);
    let name = schema_builder.add_text_field("name", name_options);
    let name_lower = schema_builder.add_text_field("name_lower", STRING | STORED);

    let is_file = schema_builder.add_u64_field("is_file", FAST | STORED);
    let is_dir = schema_builder.add_u64_field("is_dir", FAST | STORED);
    let modified_time = schema_builder.add_u64_field("modified_time", FAST | STORED);
    let size = schema_builder.add_u64_field("size", FAST | STORED);

    // ⚠️ **必须加在最后**：前面 7 个字段的顺序与本地索引逐字一致。
    // `Schema` 的相等比较是**按顺序**比字段表的，顺序一变字段编号就跟着变，
    // 两份索引共用同一套字段名做查询时会对不上。
    let connection_id = if with_connection_id {
        Some(schema_builder.add_text_field("connection_id", STRING | STORED))
    } else {
        None
    };

    let schema = schema_builder.build();
    (
        schema,
        GlobalSearchIndexFields {
            path,
            name,
            name_lower,
            is_file,
            is_dir,
            modified_time,
            size,
            connection_id,
        },
    )
}

pub(super) fn index_dir(base_dir: &Path) -> PathBuf {
    global_search_dir(base_dir).join("index")
}

/// 云盘索引目录。与本地索引**分开**放在 app-data 根下。
///
/// 单独一个目录的理由见 `global_search/remote_index.rs` 的模块头注释：
/// 把云盘混进本地索引会让增量判定（`same_drive_roots`）每轮都不成立。
pub(super) fn remote_index_dir(base_dir: &Path) -> PathBuf {
    base_dir.join("remote-index")
}

fn global_search_dir(base_dir: &Path) -> PathBuf {
    base_dir.join("global-search")
}

fn unique_index_sidecar_dir(base_dir: &Path, label: &str) -> PathBuf {
    let timestamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|duration| duration.as_millis())
        .unwrap_or(0);
    global_search_dir(base_dir).join(format!(
        ".index.{}.{}.{}",
        label,
        timestamp,
        std::process::id()
    ))
}

pub(super) fn staging_index_dir(base_dir: &Path) -> PathBuf {
    unique_index_sidecar_dir(base_dir, "staging")
}

pub(super) fn calculate_dir_size(path: &Path) -> u64 {
    if !path.exists() {
        return 0;
    }

    let mut total_size: u64 = 0;

    if let Ok(entries) = std::fs::read_dir(path) {
        for entry in entries.flatten() {
            let entry_path = entry.path();
            if entry_path.is_file() {
                if let Ok(metadata) = entry.metadata() {
                    total_size += metadata.len();
                }
            } else if entry_path.is_dir() {
                total_size += calculate_dir_size(&entry_path);
            }
        }
    }

    total_size
}

fn meta_file(base_dir: &Path) -> PathBuf {
    base_dir.join("global-search").join("status.json")
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub(super) struct GlobalSearchMeta {
    pub(super) last_scan_time: Option<u64>,
    pub(super) indexed_item_count: u64,
    pub(super) schema_version: u32,
    pub(super) last_scan_outcome: Option<super::types::GlobalSearchScanOutcome>,
    pub(super) last_scan_reason: Option<super::types::GlobalSearchScanReason>,
    pub(super) last_scan_started_time: Option<u64>,
    pub(super) last_scan_finished_time: Option<u64>,
    pub(super) last_scan_duration_ms: Option<u64>,
    pub(super) last_scan_indexed_item_count: Option<u64>,
    pub(super) last_scan_error: Option<String>,
    #[serde(default)]
    pub(super) indexed_drive_roots: Vec<String>,
    #[serde(default)]
    pub(super) last_scan_mode: Option<super::types::GlobalSearchScanMode>,
    #[serde(default)]
    pub(super) incremental_ready: bool,
    #[serde(default)]
    pub(super) incremental_watcher_generation: u64,
    #[serde(default)]
    pub(super) last_incremental_failed: bool,
    /// 最近一次**失败**扫描的现场 —— 后续成功扫描**不会**清掉它。
    #[serde(default)]
    pub(super) last_failed_scan: Option<super::types::GlobalSearchScanFailure>,
}

pub(super) const SCHEMA_VERSION: u32 = 1;
pub(super) const BULK_INDEX_MEMORY_BUDGET_BYTES: usize = 100_000_000;
const INDEX_RENAME_MAX_ATTEMPTS: usize = 100;
const INDEX_RENAME_RETRY_DELAY: Duration = Duration::from_millis(100);
/// 状态文件替换的重试上限（次）与重试间隔。
///
/// 比索引目录替换保守得多：状态文件写在应用自己的数据目录里，
/// 被别的进程锁住的概率极低。真失败了就该把错误报出来，
/// 而不是在这里空转十几秒（commit 窗口会被拖住）。
const META_RENAME_MAX_ATTEMPTS: usize = 5;
const META_RENAME_RETRY_DELAY: Duration = Duration::from_millis(50);

pub(super) fn read_meta(base_dir: &Path) -> Option<GlobalSearchMeta> {
    let path = meta_file(base_dir);
    let text = std::fs::read_to_string(path).ok()?;
    serde_json::from_str(&text).ok()
}

/// 写盘前的自检：这份 meta 到底能不能写。
///
/// 两条硬约束：
///  1. **schema 版本必须对得上** —— 写出一份自称是别的 schema 的状态文件，
///     等于让下一次启动按错的口径读它；宁可不写。
///  2. **必须能自己读回来** —— 序列化出来的东西如果解析不回去，
///     那就是一份坏文件，写进去只会把旧的好文件顶掉。
fn validate_meta_for_write(meta: &GlobalSearchMeta) -> Result<(), String> {
    if meta.schema_version != SCHEMA_VERSION {
        return Err(format!(
            "Refusing to write search status metadata with schema_version {} (expected {})",
            meta.schema_version, SCHEMA_VERSION
        ));
    }

    let json = serde_json::to_string(meta).map_err(|error| error.to_string())?;
    serde_json::from_str::<GlobalSearchMeta>(&json).map_err(|error| {
        format!(
            "Refusing to write unparsable search status metadata: {}",
            error
        )
    })?;

    Ok(())
}

/// 原子替换：只走 rename，**绝不先删旧文件**。
///
/// 旧实现是「rename 失败 ⇒ `remove_file(旧文件)` ⇒ 再 rename」。
/// 那条降级路径造出了一个「旧文件已经没了、新文件还没写上」的窗口 ——
/// 失败现场（上一轮扫描的失败证据）就是这么没的
/// （批次 82 交接文档 §五十九 第 10 节第 2 条）。
///
/// Windows 的 `MoveFileEx(REPLACE_EXISTING)` 本身就是原子的：
/// 成功 ⇒ 新内容整份就位；失败 ⇒ 旧文件原封不动。
fn replace_file_atomically(tmp_path: &Path, path: &Path) -> Result<(), String> {
    let mut last_error: Option<std::io::Error> = None;

    for attempt in 0..META_RENAME_MAX_ATTEMPTS {
        match fs::rename(tmp_path, path) {
            Ok(()) => return Ok(()),
            Err(error) => {
                last_error = Some(error);

                if attempt + 1 < META_RENAME_MAX_ATTEMPTS {
                    std::thread::sleep(META_RENAME_RETRY_DELAY);
                }
            }
        }
    }

    // 替换失败 ⇒ 旧文件保持原样（失败证据不丢），只把没搬走的 tmp 收掉。
    let _ = fs::remove_file(tmp_path);

    Err(format!(
        "Failed to replace search status metadata: {}",
        last_error
            .map(|error| error.to_string())
            .unwrap_or_else(|| "unknown error".to_string())
    ))
}

pub(super) fn write_meta(base_dir: &Path, meta: &GlobalSearchMeta) -> Result<(), String> {
    let path = meta_file(base_dir);
    if let Some(parent) = path.parent() {
        ensure_dir(parent)?;
    }

    // 写前校验：不合法就**一个字节都不许落盘**。
    validate_meta_for_write(meta)?;

    let json = serde_json::to_string(meta).map_err(|error| error.to_string())?;
    let tmp_path = path.with_extension("json.tmp");
    fs::write(&tmp_path, json).map_err(|error| error.to_string())?;

    replace_file_atomically(&tmp_path, &path)
}

fn ensure_dir(path: &Path) -> Result<(), String> {
    fs::create_dir_all(path).map_err(|error| error.to_string())
}

/// 侧车目录（staging / backup / trash）的最大存活时间：超过它就当孤儿清理。
///
/// 为什么需要它：`cleanup_orphan_index_dirs` 以前是**无条件删除**所有
/// `.index.staging.*` / `.index.backup.*` / `.index.trash.*`。两个副作用都能在真机上发生：
///   * 扫描进行中触发一次 init ⇒ **正在写的 staging 目录被删**
///     （批次 74 抓到的 `staging_dir_vanished` 现场就是这么来的）；
///   * 上一次运行崩溃留下的 `.index.backup.*` 被删 ⇒
///     `restore_latest_index_backup` 的**跨重启回退窗口**当场消失。
///
/// 6 小时是「任何一次全量扫描都能跑完」的宽裕上限：再慢的全量扫描也远不到 6 小时，
/// 而 6 小时前的侧车目录对用户已经没有意义（要么是崩溃残留，要么是没用的旧备份）。
pub(super) const ORPHAN_SIDECAR_MAX_AGE: Duration = Duration::from_secs(6 * 60 * 60);

/// 清理**孤儿**侧车目录（staging / backup / trash）。
///
/// 只删「已经超过 `ORPHAN_SIDECAR_MAX_AGE`、而且不是本进程建的」目录：
///   * 本进程建的 ⇒ 可能正在被写（扫描在飞），碰都不能碰；
///   * 不够老 ⇒ 可能是刚建好的回退窗口（`restore_latest_index_backup`
///     跨重启回退就靠它），留着。
pub(super) fn cleanup_orphan_index_dirs(base_dir: &Path) {
    let dir = global_search_dir(base_dir);
    let entries = match fs::read_dir(&dir) {
        Ok(entries) => entries,
        Err(_) => return,
    };

    let now = SystemTime::now();

    for entry in entries.flatten() {
        let path = entry.path();
        let name = entry.file_name().to_string_lossy().to_string();

        if !path.is_dir()
            || !(name.starts_with(".index.staging.")
                || name.starts_with(".index.backup.")
                || name.starts_with(".index.trash."))
        {
            continue;
        }

        if !is_orphan_sidecar_dir(&path, &name, now) {
            continue;
        }

        log::info!(
            "[global-search] cleanup orphan index sidecar dir {}",
            path.display()
        );
        let _ = remove_dir_force(&path);
    }
}

/// 判断一个侧车目录是不是**孤儿**（可以安全删除）。
///
/// 两条都满足才删：
///   1. 它**不是本进程**建的 —— 名字末段的 pid 就是创建者；本进程建的目录
///      可能正在被写（扫描在飞），年龄再老也不能删；
///   2. 它的创建时刻已经超过 `ORPHAN_SIDECAR_MAX_AGE`。
///
/// 创建时刻优先取**目录名里的时间戳**（`.index.<label>.<13 位毫秒>.<pid>`），
/// 只有名字解析不出来时才退回目录 mtime。原因是 rename **不会**更新 mtime：
/// `replace_index_dir` 把在线索引改名成 `.index.backup.*` 之后，备份目录保留的是
/// **在线索引的旧 mtime** —— 拿 mtime 当「创建时刻」会把刚建好的回退窗口误判成孤儿。
fn is_orphan_sidecar_dir(path: &Path, name: &str, now: SystemTime) -> bool {
    if let Some((_timestamp, pid)) = sidecar_name_parts(name) {
        if pid == std::process::id() {
            return false;
        }
    }

    let created_at = match sidecar_creation_time(name) {
        Some(created_at) => created_at,
        None => match sidecar_latest_modified_at(path) {
            Some(modified_at) => modified_at,
            // 连时间戳都读不到 ⇒ 不敢删（宁可留垃圾，也不删正在用的目录）。
            None => return false,
        },
    };

    if created_at > now {
        // 未来时间戳（时钟回拨 / 名字被手工改过）⇒ 当作新鲜，不删。
        return false;
    }

    match now.duration_since(created_at) {
        Ok(age) => age >= ORPHAN_SIDECAR_MAX_AGE,
        Err(_) => false,
    }
}

/// 侧车目录名里的创建时刻：`.index.<label>.<13 位毫秒时间戳>.<pid>`。
///
/// 目录名的时间戳定长 13 位（毫秒），字典序即时间序 ——
/// `restore_latest_index_backup` 的「取最后一个就是最新一份」就靠这个性质。
/// trash 目录的名字是 `.index.trash.<原目录名>.<时间戳>.<pid>`，原目录名里可能有别的点号，
/// 但时间戳与 pid 永远是最后两段。
fn sidecar_creation_time(name: &str) -> Option<SystemTime> {
    let (timestamp, _pid) = sidecar_name_parts(name)?;
    UNIX_EPOCH.checked_add(Duration::from_millis(timestamp))
}

/// 拆出侧车目录名里的 `(创建时刻毫秒, 创建者 pid)`。
///
/// 解析不出来（名字被手工改过 / 格式变了）时返回 `None`，
/// 调用方据此退回 mtime 判定。
fn sidecar_name_parts(name: &str) -> Option<(u64, u32)> {
    let mut parts = name.rsplit('.');
    let pid_text = parts.next()?;
    let timestamp_text = parts.next()?;

    if pid_text.is_empty() || !pid_text.chars().all(|c| c.is_ascii_digit()) {
        return None;
    }
    if timestamp_text.len() != 13 || !timestamp_text.chars().all(|c| c.is_ascii_digit()) {
        return None;
    }

    let timestamp = timestamp_text.parse::<u64>().ok()?;
    let pid = pid_text.parse::<u32>().ok()?;
    Some((timestamp, pid))
}

/// 目录自身与（最多 64 个）直接子项里最新的修改时刻。
///
/// 只看一层：侧车目录里的段文件可能有成百上千个，全量 stat 太慢；
/// 而且「有没有被继续写」这件事看直接子项就够了。
fn sidecar_latest_modified_at(path: &Path) -> Option<SystemTime> {
    let mut latest = fs::metadata(path).ok().and_then(|meta| meta.modified().ok());

    let entries = match fs::read_dir(path) {
        Ok(entries) => entries,
        Err(_) => return latest,
    };

    for entry in entries.flatten().take(64) {
        let modified = match entry.metadata() {
            Ok(meta) => meta.modified().ok(),
            Err(_) => None,
        };
        if let Some(modified) = modified {
            latest = Some(match latest {
                Some(current) if current >= modified => current,
                _ => modified,
            });
        }
    }

    latest
}

pub(super) fn remove_dir_force(path: &Path) -> Result<(), String> {
    if !path.exists() {
        return Ok(());
    }

    if fs::remove_dir_all(path).is_ok() {
        return Ok(());
    }

    let trash_path = unique_trash_dir(path)?;
    match fs::rename(path, &trash_path) {
        Ok(_) => {
            std::thread::spawn(move || {
                let retry_delay = std::time::Duration::from_secs(2);
                for _attempt in 1..=30 {
                    std::thread::sleep(retry_delay);
                    if !trash_path.exists() || fs::remove_dir_all(&trash_path).is_ok() {
                        return;
                    }
                }
            });
            Ok(())
        }
        Err(rename_error) => Err(format!(
            "Failed to remove directory {}: {}",
            path.display(),
            rename_error
        )),
    }
}

fn unique_trash_dir(path: &Path) -> Result<PathBuf, String> {
    let timestamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|duration| duration.as_millis())
        .unwrap_or(0);
    let dir_name = path
        .file_name()
        .map(|name| name.to_string_lossy().to_string())
        .unwrap_or_else(|| "index".to_string());
    let parent = path
        .parent()
        .ok_or_else(|| "Cannot determine directory parent".to_string())?;
    Ok(parent.join(format!(
        ".index.trash.{}.{}.{}",
        dir_name,
        timestamp,
        std::process::id()
    )))
}

fn rename_dir_with_retry(source: &Path, target: &Path, operation: &str) -> Result<(), String> {
    let mut last_error = None;

    for attempt in 1..=INDEX_RENAME_MAX_ATTEMPTS {
        match fs::rename(source, target) {
            Ok(_) => return Ok(()),
            Err(error) => {
                last_error = Some(error);

                if attempt < INDEX_RENAME_MAX_ATTEMPTS {
                    std::thread::sleep(INDEX_RENAME_RETRY_DELAY);
                }
            }
        }
    }

    let error_message = last_error
        .map(|error| error.to_string())
        .unwrap_or_else(|| "unknown error".to_string());

    Err(format!(
        "Failed to {} from {} to {}: {}",
        operation,
        source.display(),
        target.display(),
        error_message
    ))
}

pub(super) fn validate_index(index_path: &Path, base_dir: &Path) -> bool {
    let meta = match read_meta(base_dir) {
        Some(meta) => meta,
        None => return false,
    };

    if meta.schema_version != SCHEMA_VERSION {
        return false;
    }

    if !index_path.exists() {
        return false;
    }

    match Index::open_in_dir(index_path) {
        Ok(index) => match index
            .reader_builder()
            .reload_policy(ReloadPolicy::Manual)
            .try_into()
        {
            Ok(reader) => {
                let searcher = reader.searcher();
                searcher.num_docs() > 0
            }
            Err(_) => false,
        },
        Err(_) => false,
    }
}

pub(super) fn clear_index(index_path: &Path) -> Result<(), String> {
    remove_dir_force(index_path)
}

pub(super) fn create_bulk_index_writer(index: &Index) -> Result<IndexWriter, String> {
    let writer = index
        .writer_with_num_threads(1, BULK_INDEX_MEMORY_BUDGET_BYTES)
        .map_err(|error| error.to_string())?;
    writer.set_merge_policy(Box::new(NoMergePolicy));
    Ok(writer)
}

/// 索引 segment 数量上限。
///
/// 上游用 `NoMergePolicy`（关掉后台自动合并），每提交一次扫描就多一个 segment。
/// segment 越多，reader 需要 mmap 的文件越多，常驻内存与句柄随 segment 线性增长。
pub(super) const MAX_INDEX_SEGMENTS: usize = 4;

/// 提交之后显式合并 segment，把数量压回上限。返回被并进去的 segment 数。
///
/// 关键点：tantivy 的 `IndexWriter::merge()` 是**显式**合并入口，它直接走
/// `segment_updater.make_merge_operation()`，**不经过 merge policy**；
/// 而 `NoMergePolicy` 只负责让「后台自动合并」不发生。
/// 于是两个目标可以同时成立：
///   * 扫描过程中索引结构完全不动（`NoMergePolicy` 的稳定性意图，AFM 2026-06-24 加的）；
///   * 扫描提交后 segment 数量不会无限增长（靠这里的显式 `merge()`）。
///
/// 合并对象取「文档数最少」的一批：合并代价与被合并体积成正比，
/// 不必为了压数量把整个索引重写一遍。
pub(super) fn merge_index_segments(writer: &mut IndexWriter) -> Result<usize, String> {
    // `IndexWriter` 内部的 `Index` 与外部句柄共享同一份 segment 列表（`Arc<IndexInner>`），
    // 但这份列表在 writer 提交后不会自动刷新，需要显式 `load_metas()` 重读 meta.json。
    let segment_metas = {
        let index = writer.index();
        index.load_metas().map_err(|error| error.to_string())?;
        index
            .searchable_segment_metas()
            .map_err(|error| error.to_string())?
    };

    if segment_metas.len() <= MAX_INDEX_SEGMENTS {
        return Ok(0);
    }

    // 合并 k 个 segment 之后数量变成 n - k + 1，令其 <= 上限 ⇒ k >= n + 1 - 上限。
    let needed = segment_metas.len() + 1 - MAX_INDEX_SEGMENTS;

    let mut ordered = segment_metas;
    ordered.sort_by_key(|meta| meta.num_docs());

    let segment_ids: Vec<_> = ordered
        .iter()
        .take(needed)
        .map(|meta| meta.id())
        .collect();

    // `merge()` 返回的 Future 会阻塞到合并真正结束（tantivy 的 `FutureResult::wait`）。
    writer
        .merge(&segment_ids)
        .wait()
        .map_err(|error| error.to_string())?;

    // 合并后的 segment 列表要再提交一次才会落盘（meta.json）。
    writer.commit().map_err(|error| error.to_string())?;

    Ok(segment_ids.len())
}

pub(super) fn open_or_create_index(
    index_path: &Path,
) -> Result<(Index, IndexReader, GlobalSearchIndexFields), String> {
    ensure_dir(index_path)?;
    let (schema, fields) = build_schema();

    let index = match Index::open_in_dir(index_path) {
        Ok(existing) => {
            let existing_schema = existing.schema();
            if existing_schema != schema {
                drop(existing);
                clear_index(index_path)?;
                ensure_dir(index_path)?;
                Index::create_in_dir(index_path, schema).map_err(|error| error.to_string())?
            } else {
                existing
            }
        }
        Err(_) => Index::create_in_dir(index_path, schema).map_err(|error| error.to_string())?,
    };

    let reader = index
        .reader_builder()
        .reload_policy(ReloadPolicy::Manual)
        .try_into()
        .map_err(|error| error.to_string())?;

    Ok((index, reader, fields))
}

/// 打开一份**已经存在**的索引，全程不创建、不删除任何目录。
///
/// 为什么需要它：扫描失败后的回退路径原本复用的是 `open_or_create_index`，
/// 而那个函数是**破坏性**的 ——
/// - 目录不在 ⇒ 建一份空索引（用户原本还能搜到的旧结果直接清零）；
/// - schema 对不上 ⇒ `clear_index` 把整个索引目录删掉（连抢救余地都没有）。
///
/// 失败回退的语义是「沿用上一次那份还能用的索引」，没有任何理由去动磁盘。
/// 所以失败路径一律改走这里：目录缺失或 schema 不匹配都只返回 `Err`，
/// 把「要不要另找出路」的决定权交给调用方（见 `restore_latest_index_backup`）。
pub(super) fn open_existing_index(
    index_path: &Path,
) -> Result<(Index, IndexReader, GlobalSearchIndexFields), String> {
    if !index_path.exists() {
        return Err(format!(
            "Index directory does not exist: {}",
            index_path.display()
        ));
    }

    let (schema, fields) = build_schema();
    let index = Index::open_in_dir(index_path).map_err(|error| error.to_string())?;

    if index.schema() != schema {
        return Err(format!(
            "Index schema does not match the current schema: {}",
            index_path.display()
        ));
    }

    let reader = index
        .reader_builder()
        .reload_policy(ReloadPolicy::Manual)
        .try_into()
        .map_err(|error| error.to_string())?;

    Ok((index, reader, fields))
}

/// 索引目录已经不在时（`replace_index_dir` 中途被打断一类的情况），
/// 把**最新的一份** `.index.backup.*` 搬回原位。
///
/// 只在 `index_path` 完全不存在时动手，目录还在就返回 `Ok(None)` ——
/// 绝不覆盖任何现有数据。备份目录名是
/// `.index.backup.<13 位毫秒时间戳>.<pid>`，时间戳定长 ⇒ 字典序即时间序，
/// 因此排序取最后一个就是最新的一份。
pub(super) fn restore_latest_index_backup(
    base_dir: &Path,
    index_path: &Path,
) -> Result<Option<PathBuf>, String> {
    if index_path.exists() {
        return Ok(None);
    }

    let dir = global_search_dir(base_dir);
    let entries = match fs::read_dir(&dir) {
        Ok(entries) => entries,
        Err(_) => return Ok(None),
    };

    let mut backups: Vec<PathBuf> = entries
        .flatten()
        .filter(|entry| entry.path().is_dir())
        .filter(|entry| {
            entry
                .file_name()
                .to_string_lossy()
                .starts_with(".index.backup.")
        })
        .map(|entry| entry.path())
        .collect();

    if backups.is_empty() {
        return Ok(None);
    }

    backups.sort();
    let latest = backups.pop().expect("backups is not empty");
    rename_dir_with_retry(&latest, index_path, "restore index backup")?;
    log::warn!(
        "[global-search] restored index backup {} to {}",
        latest.display(),
        index_path.display()
    );

    Ok(Some(latest))
}

pub(super) fn create_fresh_index(
    index_path: &Path,
) -> Result<(Index, GlobalSearchIndexFields), String> {
    if index_path.exists() {
        remove_dir_force(index_path)?;
    }
    ensure_dir(index_path)?;

    let (schema, fields) = build_schema();
    let index = Index::create_in_dir(index_path, schema).map_err(|error| error.to_string())?;

    Ok((index, fields))
}

/// 建一份**空**的云盘索引（云盘专用 schema，比本地多一个 `connection_id` 字段）。
///
/// 与 `create_fresh_index` 分家：本地索引的 schema 不能动（见 `build_schema`），
/// 云盘索引必须带 `connection_id` —— 查询侧要靠它按当前勾选集合过滤。
pub(super) fn create_fresh_remote_index(
    index_path: &Path,
) -> Result<(Index, GlobalSearchIndexFields), String> {
    if index_path.exists() {
        remove_dir_force(index_path)?;
    }
    ensure_dir(index_path)?;

    let (schema, fields) = build_remote_schema();
    let index = Index::create_in_dir(index_path, schema).map_err(|error| error.to_string())?;

    Ok((index, fields))
}

/// W-20 取证补强（2026-11-27）：staging 索引在 commit 之后打不开某个 segment 组件时，
/// 把「磁盘上真实存在的段文件」与「meta.json 原文」一起拼进错误消息。
///
/// 为什么需要它：`validate_staged_index` 是全流程里唯一会真正打开每个 segment 全部组件的地方
/// （`Index::open_in_dir` 只读 meta.json，不碰段文件），所以 W-20
/// （`Failed to open file for read: FileDoesNotExist(...\.fieldnorm)`）只能在这里报出来；
/// 而扫描侧紧接着就会 `remove_dir_force` 掉 staging 目录，现场当场消失。
/// 批次 73 只留下 tantivy 的原始报错，无法判断是「整个 segment 都没了」
/// 还是「只有 .fieldnorm 这一个组件缺失」—— 这两者的根因完全不同。
///
/// 只在失败路径上执行，成功路径零额外 IO；不改变任何失败/成功判定。
///
/// FORK-MODIFICATION 2026-11-28（批次 75）：把三份**盘上事实**一起拼进错误消息，
/// 用来区分「文件从未生成」与「生成后被删/被截断」—— 这两者根因完全不同：
///
///   * `segment_files=`：段组件文件名（批次 74 起就有，保留兼容）
///   * `staging_files=`：目录下**每个文件 + 字节数**（0 字节 = 写了一半或被截断）
///   * `managed.json=`：tantivy `ManagedDirectory` 的受管文件清单
///     （`open_write` 是「先登记、再创建」，所以登记过 = 曾经打算创建）
///   * `meta.json=`：索引 meta（当前**存活**的 segment 清单）
///
/// 判别器：`managed.json` 登记了、但 `staging_files` 里查无此文件
/// ⇒ 文件**曾被创建、事后被删**（tantivy `garbage_collect` 与并发写段竞争）；
/// 两处都没有 ⇒ **从未创建**（写本身失败）。
pub(super) fn describe_staged_index_failure(index_path: &Path, raw_error: &str) -> String {
    let siblings = staging_sibling_entries(index_path);

    let mut all_files: Vec<String> = match fs::read_dir(index_path) {
        Ok(entries) => entries
            .flatten()
            .filter(|entry| entry.path().is_file())
            .map(|entry| {
                let name = entry.file_name().to_string_lossy().to_string();
                let size = entry.metadata().map(|meta| meta.len()).unwrap_or(0);
                format!("{name}:{size}")
            })
            .collect(),
        Err(read_error) => {
            // staging 目录**整体消失**是独立的一类现场（目录级删除，例如
            // `cleanup_orphan_index_dirs` 的误删竞态），必须与「目录还在、
            // 只少了某个组件」分开报出来 —— 父目录清单就是判别器。
            return format!(
                "{raw_error} | staging={} staging_dir_vanished unreadable: {read_error} parent_entries={:?}",
                index_path.display(),
                siblings
            );
        }
    };
    all_files.sort();

    let mut segment_files: Vec<String> = all_files
        .iter()
        .filter(|entry| {
            let name = entry.split(':').next().unwrap_or_default();
            matches!(
                name.rsplit('.').next(),
                Some("fieldnorm" | "idx" | "pos" | "term" | "store" | "fast" | "temp")
            )
        })
        .cloned()
        .collect();
    if segment_files.len() > 40 {
        segment_files.truncate(40);
        segment_files.push("...(truncated)".to_string());
    }

    if all_files.len() > 60 {
        all_files.truncate(60);
        all_files.push("...(truncated)".to_string());
    }

    let managed_raw = fs::read_to_string(index_path.join(".managed.json")).unwrap_or_default();
    let managed_excerpt: String = managed_raw.chars().take(4000).collect();

    let meta_raw = fs::read_to_string(index_path.join("meta.json")).unwrap_or_default();
    let meta_excerpt: String = meta_raw.chars().take(2000).collect();

    format!(
        "{raw_error} | staging={} segment_files={:?} staging_files={:?} parent_entries={:?} managed.json={} meta.json={}",
        index_path.display(),
        segment_files,
        all_files,
        siblings,
        managed_excerpt,
        meta_excerpt
    )
}

/// staging 目录的父目录（索引根）清单。
///
/// 用途：区分两类现场 ——
///   * staging 目录还在、只是少了某个组件 ⇒ 组件级删除（tantivy gc 竞态）；
///   * staging 目录整个不见了 ⇒ 目录级删除（例如 `cleanup_orphan_index_dirs`
///     的孤儿清理竞态把运行中扫描的 staging 目录删了）。
/// 父目录里同时并存几个 `.index.staging.*`，也是「多轮扫描并发」的证据。
fn staging_sibling_entries(index_path: &Path) -> Vec<String> {
    let parent = match index_path.parent() {
        Some(parent) => parent,
        None => return Vec::new(),
    };
    let mut entries: Vec<String> = match fs::read_dir(parent) {
        Ok(iter) => iter
            .flatten()
            .map(|entry| {
                let name = entry.file_name().to_string_lossy().to_string();
                if entry.path().is_dir() {
                    format!("{name}/")
                } else {
                    name
                }
            })
            .collect(),
        Err(_) => Vec::new(),
    };
    entries.sort();
    if entries.len() > 40 {
        entries.truncate(40);
        entries.push("...(truncated)".to_string());
    }
    entries
}

pub(super) fn validate_staged_index(
    index_path: &Path,
    expected_doc_count: u64,
) -> Result<u64, String> {
    let (schema, _) = build_schema();
    let index = Index::open_in_dir(index_path).map_err(|error| error.to_string())?;

    if index.schema() != schema {
        return Err("Staged search index schema does not match current schema".to_string());
    }

    let reader: IndexReader = index
        .reader_builder()
        .reload_policy(ReloadPolicy::Manual)
        .try_into()
        .map_err(|error| describe_staged_index_failure(index_path, &error.to_string()))?;
    let doc_count = reader.searcher().num_docs();

    if doc_count != expected_doc_count {
        return Err(format!(
            "Staged search index document count mismatch: expected {}, got {}",
            expected_doc_count, doc_count
        ));
    }

    Ok(doc_count)
}

pub(super) fn replace_index_dir(staged_dir: &Path, target_dir: &Path) -> Result<(), String> {
    if !staged_dir.exists() {
        return Err(format!(
            "Staged search index directory does not exist: {}",
            staged_dir.display()
        ));
    }

    if let Some(parent) = target_dir.parent() {
        ensure_dir(parent)?;
    }

    let base_dir = target_dir
        .parent()
        .and_then(|parent| parent.parent())
        .map(Path::to_path_buf)
        .ok_or_else(|| "Cannot determine search index base directory".to_string())?;
    let backup_dir = unique_index_sidecar_dir(&base_dir, "backup");
    let had_existing_target = target_dir.exists();

    if had_existing_target {
        if backup_dir.exists() {
            remove_dir_force(&backup_dir)?;
        }

        rename_dir_with_retry(target_dir, &backup_dir, "back up current search index")?;
    }

    match rename_dir_with_retry(staged_dir, target_dir, "activate staged search index") {
        Ok(_) => {
            if had_existing_target && backup_dir.exists() {
                let _ = remove_dir_force(&backup_dir);
            }
            Ok(())
        }
        Err(error) => {
            if had_existing_target && backup_dir.exists() && !target_dir.exists() {
                let _ =
                    rename_dir_with_retry(&backup_dir, target_dir, "restore previous search index");
            }
            Err(format!(
                "Failed to replace search index directory: {}",
                error
            ))
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tantivy::doc;
    use tempfile::TempDir;

    fn write_single_doc(index_path: &Path, path: &str) -> u64 {
        let (index, fields) = create_fresh_index(index_path).unwrap();
        let mut writer = index.writer(50_000_000).unwrap();
        writer
            .add_document(doc!(
                fields.path => path,
                fields.name => path,
                fields.name_lower => path.to_lowercase(),
                fields.is_file => 1u64,
                fields.is_dir => 0u64,
                fields.modified_time => 0u64,
                fields.size => 0u64,
            ))
            .unwrap();
        writer.commit().unwrap();

        let reader = index
            .reader_builder()
            .reload_policy(ReloadPolicy::Manual)
            .try_into()
            .unwrap();
        reader.searcher().num_docs()
    }

    #[test]
    fn replace_index_dir_swaps_staged_index_into_live_path() {
        let temp = TempDir::new().unwrap();
        let base_dir = temp.path();
        let live_path = index_dir(base_dir);
        let staged_path = staging_index_dir(base_dir);

        assert_eq!(write_single_doc(&live_path, "/old"), 1);
        assert_eq!(write_single_doc(&staged_path, "/new"), 1);

        replace_index_dir(&staged_path, &live_path).unwrap();

        assert!(!staged_path.exists());
        assert_eq!(validate_staged_index(&live_path, 1).unwrap(), 1);
    }

    #[test]
    fn validate_staged_index_rejects_doc_count_mismatch() {
        let temp = TempDir::new().unwrap();
        let staged_path = staging_index_dir(temp.path());

        assert_eq!(write_single_doc(&staged_path, "/indexed"), 1);

        let error = validate_staged_index(&staged_path, 2).unwrap_err();
        assert!(error.contains("document count mismatch"));
    }

    /// 批次 81 · W-20 失败路径的**鉴别力**证明（真实故障，不是拼字符串）。
    ///
    /// 批次 79/80 的两条取证单测都只喂加工好的假现场：目录整个消失、或手写
    /// 一个 `0.fieldnorm` 再要求它出现在清单里。它们证明的是「格式化函数会拼串」，
    /// 没有证明「真实索引坏掉时，取证串真的点名坏在哪」。
    ///
    /// 这里走的是 W-20 的真实失败类：一份**已经 commit 成功**的 staging 索引，
    /// 段组件在 commit 之后被删掉（tantivy `garbage_collect` 与并发写段竞争的
    /// 现场）。`IndexReader` 构建失败 ⇒ `validate_staged_index` 走
    /// `map_err(describe_staged_index_failure)` 这条唯一的取证入口。
    ///
    /// 判据（缺一不可）：
    ///   * 返回值必须带 `segment_files=` / `staging_files=` / `managed.json=`；
    ///   * 被删组件名必须**仍出现在 `managed.json=` 摘录里**（登记过），
    ///     却**不在 `staging_files=[...]` 清单里**（已消失）—— 这正是
    ///     `describe_staged_index_failure` 文档写下的判别器：
    ///     登记过 + 查无此文件 ⇒ 创建后被人删，而不是从未创建；
    ///   * 不得误报 `staging_dir_vanished`（目录还在）。
    #[test]
    fn validate_staged_index_reports_deleted_component_with_managed_discriminator() {
        let temp = TempDir::new().unwrap();
        let staged_path = staging_index_dir(temp.path());
        assert_eq!(write_single_doc(&staged_path, "/indexed"), 1);

        // 删掉全部段组件，只留 meta.json / .managed.json：目录健在，
        // 段已不可读 —— 等价于「commit 成功之后组件被删」。
        let mut deleted: Vec<String> = Vec::new();
        for entry in std::fs::read_dir(&staged_path).unwrap().flatten() {
            let name = entry.file_name().to_string_lossy().to_string();
            let is_component = matches!(
                name.rsplit('.').next(),
                Some("fieldnorm" | "idx" | "pos" | "term" | "store" | "fast")
            );
            if is_component {
                std::fs::remove_file(entry.path()).unwrap();
                deleted.push(name);
            }
        }
        assert!(
            !deleted.is_empty(),
            "a committed tantivy index must contain at least one segment component"
        );

        let error = validate_staged_index(&staged_path, 1).unwrap_err();

        assert!(
            error.contains("segment_files="),
            "a real deleted component must be reported through describe_staged_index_failure, got: {error}"
        );
        assert!(
            error.contains("staging_files=") && error.contains("managed.json="),
            "the file inventory and the managed manifest must both be captured, got: {error}"
        );
        assert!(
            !error.contains("staging_dir_vanished"),
            "the staging dir still exists and must not be reported as vanished, got: {error}"
        );

        let staging_files_list = error
            .split("staging_files=")
            .nth(1)
            .and_then(|rest| rest.split(" parent_entries=").next())
            .expect("staging_files inventory must be present");
        let managed_excerpt = error
            .split("managed.json=")
            .nth(1)
            .and_then(|rest| rest.split(" meta.json=").next())
            .expect("managed.json excerpt must be present");

        for name in &deleted {
            assert!(
                managed_excerpt.contains(name.as_str()),
                "deleted component {name} must still be registered in managed.json (created-then-deleted discriminator), got: {error}"
            );
            assert!(
                !staging_files_list.contains(name.as_str()),
                "deleted component {name} must be absent from staging_files, got: {error}"
            );
        }
    }

    #[test]
    fn merge_index_segments_collapses_segments_above_limit() {
        let temp = TempDir::new().unwrap();
        let index_path = index_dir(temp.path());
        let (index, fields) = create_fresh_index(&index_path).unwrap();

        let mut writer = create_bulk_index_writer(&index).unwrap();

        // `NoMergePolicy` 下每次 commit 产生一个新 segment，不会自动合并。
        for round in 0..(MAX_INDEX_SEGMENTS + 3) {
            let path_string = format!("/doc-{round}");
            let name_string = format!("doc-{round}");
            let name_lower_string = name_string.to_lowercase();

            writer
                .add_document(doc!(
                    fields.path => path_string.as_str(),
                    fields.name => name_string.as_str(),
                    fields.name_lower => name_lower_string.as_str(),
                    fields.is_file => 1u64,
                    fields.is_dir => 0u64,
                    fields.modified_time => 0u64,
                    fields.size => 0u64,
                ))
                .unwrap();
            writer.commit().unwrap();
        }

        index.load_metas().unwrap();
        let before = index.searchable_segment_metas().unwrap().len();
        assert!(
            before > MAX_INDEX_SEGMENTS,
            "expected more than {MAX_INDEX_SEGMENTS} segments before merge, got {before}"
        );

        let merged = merge_index_segments(&mut writer).unwrap();
        assert!(merged > 0, "expected a merge to happen");
        writer.wait_merging_threads().unwrap();

        index.load_metas().unwrap();
        let after = index.searchable_segment_metas().unwrap().len();
        assert!(
            after <= MAX_INDEX_SEGMENTS,
            "expected at most {MAX_INDEX_SEGMENTS} segments after merge, got {after}"
        );

        // 合并不能丢文档。
        let reader = index
            .reader_builder()
            .reload_policy(ReloadPolicy::Manual)
            .try_into()
            .unwrap();
        assert_eq!(
            reader.searcher().num_docs(),
            (MAX_INDEX_SEGMENTS + 3) as u64,
            "merge must not lose documents"
        );
    }

    /// 批次 74 / W-20 复现：commit 之后发生 merge 时，merge 产生的新 segment
    /// 必须在磁盘上活下来，且**必须从磁盘重新打开**才能判定。
    ///
    /// 关键判据：`validate_staged_index` 走的是 `Index::open_in_dir`，
    /// 与既有单测「复用内存里的 Index 句柄 + `num_docs()`」不同——
    /// 后者不会因为 segment 文件被 GC 删掉而失败，所以抓不到这个缺陷。
    #[test]
    fn staged_index_survives_merge_and_garbage_collection() {
        let temp = TempDir::new().unwrap();
        let staged_path = staging_index_dir(temp.path());
        let (index, fields) = create_fresh_index(&staged_path).unwrap();

        let mut writer = create_bulk_index_writer(&index).unwrap();

        // `NoMergePolicy` 下每次 commit 产生一个新 segment；提交足够多次以触发 merge。
        let doc_count = MAX_INDEX_SEGMENTS + 3;
        for round in 0..doc_count {
            let path_string = format!("/doc-{round}");
            let name_string = format!("doc-{round}");
            let name_lower_string = name_string.to_lowercase();

            writer
                .add_document(doc!(
                    fields.path => path_string.as_str(),
                    fields.name => name_string.as_str(),
                    fields.name_lower => name_lower_string.as_str(),
                    fields.is_file => 1u64,
                    fields.is_dir => 0u64,
                    fields.modified_time => 0u64,
                    fields.size => 0u64,
                ))
                .unwrap();
            writer.commit().unwrap();
        }

        // 扫描路径上 commit 之后会走这一步（scan.rs 的全量扫描分支）。
        let merged = merge_index_segments(&mut writer).unwrap();
        assert!(merged > 0, "expected a merge to happen");
        writer.wait_merging_threads().unwrap();

        // 必须从盘上重新打开：复用内存句柄会掩盖「文件被 GC 删掉」这个缺陷。
        // （`wait_merging_threads` 按值接收 writer，这里已经把 writer 消费掉了。）
        drop(index);

        validate_staged_index(&staged_path, doc_count as u64)
            .expect("staged index must stay readable after merge + commit");
    }

    /// 批次 74 / W-20：**按生产路径**复现（全量扫描一次性 commit → 合并 → 校验）。
    ///
    /// 与 `staged_index_survives_merge_and_garbage_collection` 的差别只有一个变量：
    /// 生产是「6 万条文档 **一次** commit」，那里是「7 条文档 7 次 commit」。
    /// 本测试把段数、段大小、合并是否真的发生都打印出来，供判读。
    #[test]
    fn full_scale_commit_then_merge_keeps_staging_index_readable() {
        let temp = TempDir::new().unwrap();
        let staged_path = staging_index_dir(temp.path());
        let (index, fields) = create_fresh_index(&staged_path).unwrap();
        let mut writer = create_bulk_index_writer(&index).unwrap();

        let doc_count: u64 = 60_000;
        for i in 0..doc_count {
            let name_string = format!("file-{i}.txt");
            let name_lower_string = name_string.to_lowercase();
            let path_string = format!("C:/isolated/root/dir-{:02}/sub/{name_string}", i % 32);

            writer
                .add_document(doc!(
                    fields.path => path_string.as_str(),
                    fields.name => name_string.as_str(),
                    fields.name_lower => name_lower_string.as_str(),
                    fields.is_file => 1u64,
                    fields.is_dir => 0u64,
                    fields.modified_time => 0u64,
                    fields.size => 0u64,
                ))
                .unwrap();
        }
        writer.commit().unwrap();

        index.load_metas().unwrap();
        let segments_before = index.searchable_segment_metas().unwrap().len();
        println!("W20 segments_before_merge={segments_before}");

        let merged = merge_index_segments(&mut writer).unwrap();
        println!("W20 merged_segments={merged}");
        writer.wait_merging_threads().unwrap();

        let mut files: Vec<String> = fs::read_dir(&staged_path)
            .unwrap()
            .map(|entry| entry.unwrap().file_name().to_string_lossy().to_string())
            .collect();
        files.sort();
        let fieldnorm_files = files.iter().filter(|name| name.ends_with(".fieldnorm")).count();
        println!("W20 staging_file_count={} fieldnorm_file_count={fieldnorm_files}", files.len());
        println!("W20 staging_files={}", files.join(","));

        drop(index);

        match validate_staged_index(&staged_path, doc_count) {
            Ok(count) => println!("W20 validate_ok={count}"),
            Err(error) => panic!("W20 validate_failed={error}"),
        }
    }

    #[test]
    fn merge_index_segments_is_noop_below_limit() {
        let temp = TempDir::new().unwrap();
        let index_path = index_dir(temp.path());
        let (index, fields) = create_fresh_index(&index_path).unwrap();

        let mut writer = create_bulk_index_writer(&index).unwrap();
        let path_string = "/only".to_string();
        writer
            .add_document(doc!(
                fields.path => path_string.as_str(),
                fields.name => path_string.as_str(),
                fields.name_lower => path_string.as_str(),
                fields.is_file => 1u64,
                fields.is_dir => 0u64,
                fields.modified_time => 0u64,
                fields.size => 0u64,
            ))
            .unwrap();
        writer.commit().unwrap();

        assert_eq!(merge_index_segments(&mut writer).unwrap(), 0);
    }

    /// 批次 76 / D1：侧车目录的清理必须按**新鲜度**判定，不能无条件删除。
    ///
    /// 旧实现是「看到 `.index.staging.*` / `.index.backup.*` / `.index.trash.*`
    /// 就删」，两个副作用都能在真机上发生：
    ///   * 扫描进行中触发一次 init ⇒ 在飞 staging 被删；
    ///   * `.index.backup.*` 回退窗口被删 ⇒ 跨重启回退机会当场消失。
    ///
    /// 本用例的样本用**旧时间戳**命名 ⇒ 一定是孤儿 ⇒ 必须被删。
    /// （旧实现也删，所以它本身不是判别性用例；判别性在下面两条。）
    #[test]
    fn cleanup_orphan_index_dirs_removes_stale_staging_and_backup_dirs() {
        let temp = TempDir::new().unwrap();
        let sidecar = temp.path().join("global-search");
        let staging_path = sidecar.join(".index.staging.1700000000000.4294967292");
        let backup_path = sidecar.join(".index.backup.1700000000000.4294967292");

        fs::create_dir_all(&staging_path).unwrap();
        fs::create_dir_all(&backup_path).unwrap();

        cleanup_orphan_index_dirs(temp.path());

        assert!(!staging_path.exists(), "a stale staging dir must be removed");
        assert!(!backup_path.exists(), "a stale backup dir must be removed");
    }

    /// 批次 76 / D1 判别性用例：**新鲜**的侧车目录不能被删。
    ///
    /// 旧实现（无条件删除）在这条上必红 —— 这就是本批的红→绿证据。
    /// 新鲜的 backup 目录正是 `restore_latest_index_backup` 的跨重启回退窗口。
    #[test]
    fn cleanup_orphan_index_dirs_keeps_fresh_sidecar_dirs() {
        let temp = TempDir::new().unwrap();
        let staging_path = staging_index_dir(temp.path());
        let backup_path = unique_index_sidecar_dir(temp.path(), "backup");

        fs::create_dir_all(&staging_path).unwrap();
        fs::create_dir_all(&backup_path).unwrap();

        cleanup_orphan_index_dirs(temp.path());

        assert!(
            staging_path.exists(),
            "a staging dir created just now must survive the orphan cleanup"
        );
        assert!(
            backup_path.exists(),
            "a backup dir created just now must survive the orphan cleanup"
        );
    }

    /// 批次 76 / D1：**本进程**建的侧车目录即使时间戳很旧也不删。
    ///
    /// 名字末段的 pid 就是创建者。本进程建的目录可能正在被写（扫描在飞），
    /// 年龄不是判断依据。
    #[test]
    fn cleanup_orphan_index_dirs_never_deletes_sidecars_owned_by_this_process() {
        let temp = TempDir::new().unwrap();
        let sidecar = temp.path().join("global-search");
        let staging_path = sidecar.join(format!(
            ".index.staging.1700000000000.{}",
            std::process::id()
        ));
        fs::create_dir_all(&staging_path).unwrap();

        cleanup_orphan_index_dirs(temp.path());

        assert!(
            staging_path.exists(),
            "a sidecar dir owned by this process must never be removed"
        );
    }

    /// 批次 76 / D2：W-20 真机压力判别器（`#[ignore]`，按需手动跑）。
    ///
    /// 它把**生产提交序列**（commit → 显式 merge → 从盘上重新打开校验）反复执行，
    /// 看 W-20 会不会在受控环境下自己冒出来。
    ///
    /// 三条来自批次 74/75 的教训都写进了这个测试：
    ///   * 必须把段数推过 `MAX_INDEX_SEGMENTS`，否则 `merge_index_segments` 直接
    ///     返回 0、显式 merge 根本不会发生（批次 74 的复现档
    ///     `segments_before_merge=1`，等于没测）；
    ///   * 必须**从盘上重新打开**（`validate_staged_index`）才算数 ——
    ///     复用内存里的 Index 句柄不会因为段文件被 GC 删掉而失败；
    ///   * 文档量要够大，逼出 tantivy 的「中途 flush」，让「段写入」与 commit 里的
    ///     `garbage_collect_files` 真正有机会交叠
    ///     （内存预算 `BULK_INDEX_MEMORY_BUDGET_BYTES` = 100 MB）。
    ///
    /// 跑法：
    ///   cargo test --manifest-path <repo>/src-tauri/Cargo.toml --lib -- --ignored w20
    ///
    /// 可调环境变量：
    ///   * `SFM_W20_ROUNDS`（默认 8）：压力轮数；
    ///   * `SFM_W20_DOCS`（默认 120000）：每轮文档数；
    ///   * `SFM_W20_COMMITS`（默认 6）：每轮 commit 次数（= 段数）。
    ///
    /// 批次 77 更正：本档**不是** W-20 竞态复现器。`commit()` 内部的
    /// `prepare_commit` 会先 join 全部 indexing worker 再做 gc，单 writer 串行
    /// 序列里 gc 永远碰不到在飞 flush（详见下方英文裁决注释）。把
    /// `SFM_W20_COMMITS` 设成 1、`SFM_W20_DOCS` 调大，只会让单次 commit flush
    /// 出更多段，用来压「多段串行 commit→merge→validate」的稳定性，而非打开竞态窗口。
    #[test]
    #[ignore = "W-20 pressure probe: slow by design, run it explicitly"]
    fn w20_stress_commit_merge_validate_repro() {
        let rounds = std::env::var("SFM_W20_ROUNDS")
            .ok()
            .and_then(|value| value.parse::<usize>().ok())
            .unwrap_or(8)
            .max(1);
        let docs_per_round = std::env::var("SFM_W20_DOCS")
            .ok()
            .and_then(|value| value.parse::<u64>().ok())
            .unwrap_or(120_000)
            .max(1);
        let commits_per_round = std::env::var("SFM_W20_COMMITS")
            .ok()
            .and_then(|value| value.parse::<usize>().ok())
            .unwrap_or(6)
            .max(1);
        // Batch 77 adjudication: the comment that used to sit here claimed this
        // probe opens the W-20 race window ("the worker writes the next
        // segment's files while the previous commit's garbage_collect runs
        // against a meta.json that does not list them yet"). That window is
        // structurally unreachable here, and the claim was wrong.
        // `IndexWriter::commit()` is `prepare_commit()?.commit()`, and
        // `prepare_commit` (tantivy 0.26.1 index_writer.rs:618) JOINS every
        // indexing worker before it returns; only then does `PreparedCommit`
        // run save_metas + garbage_collect. So when gc runs there is no worker
        // left flushing, and every segment flushed mid-commit is already listed
        // in THIS commit's meta.json (hence "living", never collected). A small
        // arena still forces multiple mid-commit flushes, but they all complete
        // and are committed before gc -- no orphan, no race. This probe is
        // therefore a SERIAL commit->merge->validate stability probe, not a
        // race reproducer; its historical "not reproduced" is a non-informative
        // negative (the discriminator had no teeth), not evidence of a narrow
        // window. A genuinely discriminating probe must add documents
        // CONCURRENTLY with a merge (so a merge-task gc can overlap a live flush
        // registration); that is deferred to a later batch.
        let memory_budget = std::env::var("SFM_W20_MEMORY_BUDGET")
            .ok()
            .and_then(|value| value.parse::<usize>().ok())
            .unwrap_or(15_000_000)
            .max(15_000_000);

        let temp = TempDir::new().unwrap();

        for round in 0..rounds {
            let staged_path = temp.path().join(format!("round-{round:03}"));
            let (index, fields) = create_fresh_index(&staged_path).unwrap();
            // Same writer shape as production (`create_bulk_index_writer`),
            // only the memory budget differs: a small budget makes tantivy
            // flush several segments inside one commit. Per the batch 77
            // adjudication above this does NOT open a gc race; it only exercises
            // the multi-segment serial commit->merge->validate path.
            let mut writer = index.writer_with_num_threads(1, memory_budget).unwrap();
            writer.set_merge_policy(Box::new(NoMergePolicy));

            let chunk = (docs_per_round / commits_per_round as u64).max(1);
            let mut total_docs = 0u64;

            for commit_index in 0..commits_per_round {
                for doc_index in 0..chunk {
                    let name_string =
                        format!("w20-r{round:03}-c{commit_index:02}-d{doc_index:07}.txt");
                    let name_lower_string = name_string.to_lowercase();
                    let path_string = format!("C:/w20/{name_string}");

                    writer
                        .add_document(doc!(
                            fields.path => path_string.as_str(),
                            fields.name => name_string.as_str(),
                            fields.name_lower => name_lower_string.as_str(),
                            fields.is_file => 1u64,
                            fields.is_dir => 0u64,
                            fields.modified_time => 0u64,
                            fields.size => 0u64,
                        ))
                        .unwrap();
                    total_docs += 1;
                }
                writer.commit().unwrap();
            }

            index.load_metas().unwrap();
            let segments_before = index.searchable_segment_metas().unwrap().len();
            assert!(
                segments_before > MAX_INDEX_SEGMENTS,
                "round {round}: the explicit merge must actually run, but there are only \
                 {segments_before} segments"
            );

            let merged = merge_index_segments(&mut writer).unwrap();
            assert!(
                merged > 0,
                "round {round}: expected an explicit merge to happen"
            );
            writer.wait_merging_threads().unwrap();
            drop(index);

            match validate_staged_index(&staged_path, total_docs) {
                Ok(count) => println!(
                    "W20 round={round} ok docs={count} segments_before={segments_before} \
                     merged={merged}"
                ),
                Err(error) => {
                    let detail = describe_staged_index_failure(&staged_path, &error);
                    println!("W20 round={round} FAILED {detail}");
                    panic!("W-20 reproduced in round {round}: {detail}");
                }
            }
        }
    }

    /// 批次 77：串行路径免疫性的**特征化**守卫（非判别性竞态用例）。
    ///
    /// 裁决：`commit()` = `prepare_commit()?.commit()`，`prepare_commit`
    /// （tantivy 0.26.1 index_writer.rs:618）先 join 全部 indexing worker，
    /// 之后才 save_metas + garbage_collect。故单 writer 的
    /// add→commit→merge→wait→validate 串行序列里，gc 运行时没有任何在飞 flush，
    /// 中途 flush 出的段都已进入本次 commit 的 meta.json（存活、不会被收）。
    /// 本用例用 15 MB 下限 arena 让单次 commit flush 出多段，断言整段序列
    /// 不丢文件、文档数守恒。它**恒绿**是预期：它锚定「串行路径结构性安全」，
    /// 真正的判别性竞态探针（merge 期间并发 add）留待后续批次。
    #[test]
    fn w20_serial_commit_merge_preserves_all_segment_files() {
        let temp = TempDir::new().unwrap();
        let staged_path = temp.path().join("serial-guard");
        let (index, fields) = create_fresh_index(&staged_path).unwrap();
        let mut writer = index.writer_with_num_threads(1, 15_000_000).unwrap();
        writer.set_merge_policy(Box::new(NoMergePolicy));

        let total_docs: u64 = 120_000;
        for doc_index in 0..total_docs {
            let name_string = format!("w20-guard-{doc_index:07}.txt");
            let name_lower_string = name_string.to_lowercase();
            let path_string = format!("C:/w20-guard/{name_string}");
            writer
                .add_document(doc!(
                    fields.path => path_string.as_str(),
                    fields.name => name_string.as_str(),
                    fields.name_lower => name_lower_string.as_str(),
                    fields.is_file => 1u64,
                    fields.is_dir => 0u64,
                    fields.modified_time => 0u64,
                    fields.size => 0u64,
                ))
                .unwrap();
        }
        writer.commit().unwrap();
        let _ = merge_index_segments(&mut writer).unwrap();
        writer.wait_merging_threads().unwrap();
        drop(index);

        let count = validate_staged_index(&staged_path, total_docs).unwrap();
        assert_eq!(
            count, total_docs,
            "serial commit->merge->validate must lose no documents"
        );
    }

    #[test]
    fn open_existing_index_does_not_create_a_missing_directory() {
        let temp = TempDir::new().unwrap();
        let index_path = index_dir(temp.path());

        let error = open_existing_index(&index_path)
            .err()
            .expect("opening a missing index must fail");

        assert!(error.contains("does not exist"), "unexpected error: {error}");
        assert!(
            !index_path.exists(),
            "opening an existing index must never create the index directory"
        );
        assert!(
            !temp.path().join("global-search").exists(),
            "not even the parent directory may be created"
        );
    }

    #[test]
    fn open_existing_index_leaves_a_schema_mismatched_directory_alone() {
        let temp = TempDir::new().unwrap();
        let index_path = index_dir(temp.path());
        fs::create_dir_all(&index_path).unwrap();
        // 云盘 schema 比本地多一个 `connection_id`，天然就是「schema 不匹配」的样本。
        let (remote_schema, _remote_fields) = build_remote_schema();
        Index::create_in_dir(&index_path, remote_schema).unwrap();

        let error = open_existing_index(&index_path)
            .err()
            .expect("opening a schema-mismatched index must fail");

        assert!(error.contains("schema"), "unexpected error: {error}");
        assert!(
            index_path.exists(),
            "a schema mismatch must not delete the index directory"
        );
        assert!(
            index_path.join("meta.json").exists(),
            "a schema mismatch must leave meta.json in place"
        );
    }

    #[test]
    fn restore_latest_index_backup_moves_the_newest_backup_into_place() {
        let temp = TempDir::new().unwrap();
        let base_dir = temp.path();
        let index_path = index_dir(base_dir);
        let sidecar = base_dir.join("global-search");
        let older = sidecar.join(".index.backup.1700000000000.11");
        let newer = sidecar.join(".index.backup.1700000009000.11");
        fs::create_dir_all(&older).unwrap();
        fs::create_dir_all(&newer).unwrap();
        fs::write(older.join("marker.txt"), b"old").unwrap();
        fs::write(newer.join("marker.txt"), b"new").unwrap();

        let restored = restore_latest_index_backup(base_dir, &index_path).unwrap();

        assert_eq!(restored.as_deref(), Some(newer.as_path()));
        assert_eq!(fs::read(index_path.join("marker.txt")).unwrap(), b"new");
        assert!(
            older.exists(),
            "only the newest backup may be moved; the older one must stay"
        );
        assert!(!newer.exists(), "the newest backup must be renamed, not copied");
    }

    #[test]
    fn restore_latest_index_backup_keeps_an_existing_index() {
        let temp = TempDir::new().unwrap();
        let base_dir = temp.path();
        let index_path = index_dir(base_dir);
        fs::create_dir_all(&index_path).unwrap();
        fs::write(index_path.join("marker.txt"), b"live").unwrap();
        let backup = base_dir.join("global-search").join(".index.backup.1700000000000.11");
        fs::create_dir_all(&backup).unwrap();

        let restored = restore_latest_index_backup(base_dir, &index_path).unwrap();

        assert!(restored.is_none(), "an existing index must never be replaced");
        assert_eq!(fs::read(index_path.join("marker.txt")).unwrap(), b"live");
        assert!(backup.exists(), "the backup must be left untouched");
    }

    /// W-20 机制坐实（批次 75）：tantivy 的**受管目录**会把「已登记但不在存活清单」里的文件删掉。
    ///
    /// 这是 W-20（staged index 提交/合并后段组件读回报 `Failed to open file for read`）
    /// 的必要条件，源码级依据：
    ///   * `tantivy::directory::managed_directory` 的 `register_file_as_managed` 是
    ///     **先登记、后创建** ⇒ 一个刚被写出来的段组件已经在 `.managed.json` 里，
    ///     但它此时还**不在 `meta.json` 的存活清单**里（`meta.json` 只在 commit 时更新）；
    ///   * `garbage_collect` 遍历 `.managed.json` 登记集合，把「不在存活清单」的文件删掉；
    ///   * `segment_updater::schedule_commit` 在 `save_metas` **之后立刻**跑
    ///     `garbage_collect_files`，merge 路径（`make_merge_operation`）同样会跑；
    ///   * `segment_writer::remap_and_write` 写完 `.fieldnorm` 之后**立刻**把它读回来
    ///     （`serializer.segment().open_read(SegmentComponent::FieldNorms)`）。
    ///
    /// 于是只要「段写入」与「commit 的 gc」交错，正在写的段组件就会在
    /// 「已登记、尚未进 meta.json」这个窗口里被删掉，读回时得到 `FileDoesNotExist`。
    ///
    /// 这个测试不依赖真机、不依赖时序，是**确定性**的机制证据。
    #[test]
    fn managed_directory_gc_deletes_registered_but_not_living_files() {
        use std::collections::HashSet;
        use std::io::Write;
        use tantivy::directory::{Directory, ManagedDirectory, MmapDirectory};

        let temp = TempDir::new().unwrap();
        let mut managed =
            ManagedDirectory::wrap(Box::new(MmapDirectory::open(temp.path()).unwrap())).unwrap();

        let component = Path::new("45189fe45a4940649f1ba7a8cd61f15e.fieldnorm");
        {
            let mut file = managed.open_write(component).unwrap();
            file.write_all(b"fieldnorm-bytes").unwrap();
            file.flush().unwrap();
        }

        // 登记先于创建 ⇒ 写完就已经在受管清单里。
        let managed_json = fs::read_to_string(temp.path().join(".managed.json")).unwrap();
        assert!(
            managed_json.contains("fieldnorm"),
            "the component file must be registered as managed, got: {managed_json}"
        );

        // 存活清单里没有它 ⇒ gc 判定它是垃圾并删除。
        managed.garbage_collect(|| HashSet::new()).unwrap();
        assert!(
            !temp.path().join(component).exists(),
            "a registered file that is not in the living list must be deleted"
        );

        // 反向对照：已经在存活清单里的文件不能被删。
        let alive = Path::new("alive.fieldnorm");
        {
            let mut file = managed.open_write(alive).unwrap();
            file.write_all(b"alive-bytes").unwrap();
            file.flush().unwrap();
        }
        let alive_owned = alive.to_path_buf();
        managed
            .garbage_collect(|| std::iter::once(alive_owned).collect())
            .unwrap();
        assert!(
            temp.path().join(alive).exists(),
            "a file in the living list must survive garbage collection"
        );
    }

    /// 批次 78 阳性对照：证明校验器本身会红。
    ///
    /// 并发探针若报「0 丢失」，必须先排除「检测器瞎了」这一解释。
    /// 本用例人为制造一个已知坏样本（commit 后删掉一个段组件文件），
    /// 断言 `validate_staged_index` 必须返回 Err。恒跑门禁成员。
    #[test]
    fn w20_validator_flags_missing_segment_component() {
        let temp = TempDir::new().unwrap();
        let staged_path = temp.path().join("validator-control");
        let (index, fields) = create_fresh_index(&staged_path).unwrap();
        let mut writer = index.writer_with_num_threads(1, 15_000_000).unwrap();
        writer.set_merge_policy(Box::new(NoMergePolicy));

        let total_docs: u64 = 5_000;
        for doc_index in 0..total_docs {
            let name_string = format!("w20-control-{doc_index:07}.txt");
            let name_lower_string = name_string.to_lowercase();
            let path_string = format!("C:/w20-control/{name_string}");
            writer
                .add_document(doc!(
                    fields.path => path_string.as_str(),
                    fields.name => name_string.as_str(),
                    fields.name_lower => name_lower_string.as_str(),
                    fields.is_file => 1u64,
                    fields.is_dir => 0u64,
                    fields.modified_time => 0u64,
                    fields.size => 0u64,
                ))
                .unwrap();
        }
        writer.commit().unwrap();
        writer.wait_merging_threads().unwrap();
        drop(index);

        // 好样本：完整索引必须校验通过（同一检测器，先绿后红才有鉴别力）。
        assert_eq!(
            validate_staged_index(&staged_path, total_docs).unwrap(),
            total_docs,
            "the intact control index must validate green"
        );

        // 注入已知失败：删掉一个段组件文件。
        let victim = fs::read_dir(&staged_path)
            .unwrap()
            .filter_map(|entry| entry.ok())
            .map(|entry| entry.file_name().to_string_lossy().into_owned())
            .find(|name| {
                [".fieldnorm", ".idx", ".pos", ".store", ".fast", ".term"]
                    .iter()
                    .any(|ext| name.ends_with(ext))
            })
            .expect("a committed segment must expose at least one component file");
        fs::remove_file(staged_path.join(&victim)).unwrap();

        let error = validate_staged_index(&staged_path, total_docs)
            .err()
            .unwrap_or_else(|| {
                panic!("validator must flag the deleted component {victim}")
            });
        let detail = describe_staged_index_failure(&staged_path, &error);
        assert!(
            !detail.is_empty(),
            "failure description must not be empty for {victim}: {error}"
        );
    }

    /// 批次 78 判别性竞态探针（研究档，`#[ignore]`，不进恒跑门禁）。
    ///
    /// 目标：构造「merge 期间并发 add_document」，让 merge-task 的 gc
    /// （`segment_updater::end_merge` 末尾无条件执行的 `garbage_collect_files`）
    /// 与在飞 flush 的「先登记后创建」窗口重叠，检验 M1 在并发形态下可否复现。
    ///
    /// 形态（单 writer，生产同构的 1 线程 / NoMergePolicy / 15 MB arena）：
    ///   1. 六次 commit × `SFM_W20_MERGE_DOCS`（默认 100_000）⇒ 小 arena 下段数 > 4；
    ///   2. `writer.merge(&全部段ids)` **不 wait**（有意偏离生产「取最小 needed 个」，
    ///      最大化合并耗时以保证见证成立）；
    ///   3. 并发 add `SFM_W20_CONCURRENT_DOCS`（默认 120_000，b77 已证该量级必中途 flush）；
    ///   4. `wait()`（返回 ⇒ end_merge 含 gc 已处理完）→ commit → 从盘 validate。
    ///
    /// 窗口打开见证 = `new_files` 非空 且 `wait_ms > 0`：
    /// wait 实际阻塞 ⇒ adds 结束时 merge 尚未完成 ⇒ gc 晚于全部 flush 登记；
    /// adds 阶段无 commit ⇒ 这些文件不在任何已提交 meta 里。
    ///
    /// 判红语义：validate 失败 / add 中途报错 ⇒ panic（M1 复现或探针故障，均须如实登记）；
    /// 0 失败且窗口从未打开 ⇒ panic「无鉴别力」（b76 教训：不得收未复现当安全证据）；
    /// 0 失败且窗口开过 ⇒ 有意义的阴性，如实登记。
    ///
    /// 轮数 `SFM_W20_CONCURRENT_ROUNDS`（默认 3）。
    #[test]
    #[ignore]
    fn w20_concurrent_add_during_merge_race_probe() {
        use std::collections::HashSet;
        use std::time::Instant;

        let rounds: u64 = std::env::var("SFM_W20_CONCURRENT_ROUNDS")
            .ok()
            .and_then(|value| value.parse().ok())
            .unwrap_or(3);
        let merge_docs: u64 = std::env::var("SFM_W20_MERGE_DOCS")
            .ok()
            .and_then(|value| value.parse().ok())
            .unwrap_or(100_000);
        let concurrent_docs: u64 = std::env::var("SFM_W20_CONCURRENT_DOCS")
            .ok()
            .and_then(|value| value.parse().ok())
            .unwrap_or(120_000);
        assert!(rounds > 0 && merge_docs > 0 && concurrent_docs > 0);

        let mut windows_opened: u64 = 0;
        let mut failures: Vec<String> = Vec::new();

        for round in 0..rounds {
            let temp = TempDir::new().unwrap();
            let staged_path = temp.path().join(format!("race-probe-{round}"));
            let outcome = (|| -> Result<bool, String> {
                let (index, fields) = create_fresh_index(&staged_path)
                    .map_err(|error| format!("create_fresh_index: {error}"))?;
                let mut writer = index
                    .writer_with_num_threads(1, 15_000_000)
                    .map_err(|error| format!("writer: {error}"))?;
                writer.set_merge_policy(Box::new(NoMergePolicy));
                let snapshot = || -> HashSet<String> {
                    fs::read_dir(&staged_path)
                        .unwrap()
                        .filter_map(|entry| entry.ok())
                        .map(|entry| entry.file_name().to_string_lossy().into_owned())
                        .collect()
                };

                // Phase 1: 六次 commit，制造 >4 个段。
                let mut phase1_docs: u64 = 0;
                for commit_index in 0..6u64 {
                    for doc_index in 0..merge_docs {
                        let name_string =
                            format!("w20-race-{round}-{commit_index}-{doc_index:07}.txt");
                        let name_lower_string = name_string.to_lowercase();
                        let path_string = format!("C:/w20-race/{name_string}");
                        writer
                            .add_document(doc!(
                                fields.path => path_string.as_str(),
                                fields.name => name_string.as_str(),
                                fields.name_lower => name_lower_string.as_str(),
                                fields.is_file => 1u64,
                                fields.is_dir => 0u64,
                                fields.modified_time => 0u64,
                                fields.size => 0u64,
                            ))
                            .map_err(|error| {
                                format!("phase1 add c{commit_index} d{doc_index}: {error}")
                            })?;
                    }
                    writer
                        .commit()
                        .map_err(|error| format!("phase1 commit {commit_index}: {error}"))?;
                    phase1_docs += merge_docs;
                }

                let files_before = snapshot();
                let metas = index
                    .searchable_segment_metas()
                    .map_err(|error| format!("searchable_segment_metas: {error}"))?;
                if metas.len() <= 4 {
                    return Err(format!(
                        "only {} segments; probe needs >4 (tune SFM_W20_MERGE_DOCS)",
                        metas.len()
                    ));
                }
                let segment_count = metas.len();
                let ids: Vec<_> = metas.iter().map(|meta| meta.id()).collect();

                // Phase 2: 启动对全部段的 merge，不 wait。
                let merge_future = writer.merge(&ids);

                // Phase 3: merge 在飞期间并发 add（中途 flush 会登记新段组件）。
                for doc_index in 0..concurrent_docs {
                    let name_string = format!("w20-race-live-{round}-{doc_index:07}.txt");
                    let name_lower_string = name_string.to_lowercase();
                    let path_string = format!("C:/w20-race-live/{name_string}");
                    writer
                        .add_document(doc!(
                            fields.path => path_string.as_str(),
                            fields.name => name_string.as_str(),
                            fields.name_lower => name_lower_string.as_str(),
                            fields.is_file => 1u64,
                            fields.is_dir => 0u64,
                            fields.modified_time => 0u64,
                            fields.size => 0u64,
                        ))
                        .map_err(|error| {
                            format!("M1 symptom during concurrent add at doc {doc_index}: {error}")
                        })?;
                }
                let files_mid = snapshot();
                let new_files: Vec<String> =
                    files_mid.difference(&files_before).cloned().collect();

                // Phase 4: wait 返回 ⇒ end_merge（含其末尾 gc）已处理完。
                let wait_start = Instant::now();
                merge_future
                    .wait()
                    .map_err(|error| format!("merge wait: {error}"))?;
                let wait_ms = wait_start.elapsed().as_millis();
                writer
                    .commit()
                    .map_err(|error| format!("final commit: {error}"))?;
                writer
                    .wait_merging_threads()
                    .map_err(|error| format!("wait_merging_threads: {error}"))?;
                drop(index);

                let window_opened = !new_files.is_empty() && wait_ms > 0;
                let expected = phase1_docs + concurrent_docs;
                eprintln!(
                    "b78 round {round}: segments={segment_count} new_files={} wait_ms={wait_ms} window_opened={window_opened}",
                    new_files.len()
                );
                match validate_staged_index(&staged_path, expected) {
                    Ok(count) if count == expected => Ok(window_opened),
                    Ok(count) => Err(format!(
                        "doc count mismatch: expected {expected}, got {count}"
                    )),
                    Err(error) => {
                        let vanished: Vec<String> = new_files
                            .iter()
                            .filter(|name| !staged_path.join(name).exists())
                            .cloned()
                            .collect();
                        let detail = describe_staged_index_failure(&staged_path, &error);
                        Err(format!(
                            "validate failed (window_opened={window_opened}, new_files={}, vanished={vanished:?}): {error} | {detail}",
                            new_files.len()
                        ))
                    }
                }
            })();
            match outcome {
                Ok(true) => windows_opened += 1,
                Ok(false) => {}
                Err(detail) => failures.push(format!("round {round}: {detail}")),
            }
        }

        if !failures.is_empty() {
            panic!(
                "M1 REPRODUCED (or probe fault) under concurrent shape:\n{}",
                failures.join("\n")
            );
        }
        assert!(
            windows_opened > 0,
            "b78 probe has no discrimination: the merge always finished before the concurrent adds; tune SFM_W20_CONCURRENT_DOCS / SFM_W20_MERGE_DOCS (b76 lesson: never report 'not reproduced' without an opened window)"
        );
        eprintln!(
            "b78 probe negative: rounds={rounds} windows_opened={windows_opened} losses=0"
        );
    }
}
