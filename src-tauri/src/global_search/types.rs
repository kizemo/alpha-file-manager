// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum GlobalSearchScanReason {
    Manual,
    Startup,
    Idle,
    DriveChange,
    SettingsChange,
}

fn default_scan_reason() -> GlobalSearchScanReason {
    GlobalSearchScanReason::Manual
}

/// 这一轮扫描走的是哪条路。
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum GlobalSearchScanMode {
    /// 全量重扫 —— 重建整棵索引。
    Full,
    /// 增量更新 —— 只把 watcher 报出来的变化应用到活索引。
    Incremental,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum GlobalSearchScanPhase {
    Idle,
    Scanning,
    Canceling,
    Committing,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum GlobalSearchScanOutcome {
    Completed,
    Canceled,
    Failed,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GlobalSearchSettings {
    pub scan_depth: usize,
    pub ignored_paths: Vec<String>,
    pub drive_roots: Vec<String>,
    pub parallel_scan: bool,
    #[serde(default = "default_scan_reason")]
    pub scan_reason: GlobalSearchScanReason,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GlobalSearchDriveScanError {
    pub drive_root: String,
    pub message: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GlobalSearchQueryOptions {
    pub limit: usize,
    pub include_files: bool,
    pub include_directories: bool,
    pub exact_match: bool,
    pub typo_tolerance: bool,
    pub min_score_threshold: Option<f32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GlobalSearchResultEntry {
    pub name: String,
    pub ext: Option<String>,
    pub path: String,
    pub size: u64,
    pub item_count: Option<u32>,
    pub modified_time: u64,
    pub accessed_time: u64,
    pub created_time: u64,
    pub mime: Option<String>,
    pub is_file: bool,
    pub is_dir: bool,
    pub is_symlink: bool,
    pub is_hidden: bool,
    pub score: f32,
}

/// 一次**失败**扫描的完整现场。
///
/// 为什么单独存一份：`last_scan_*` 系列字段描述的是「上一轮扫描」——
/// 下一轮成功会把它们整体覆盖掉，于是失败现场（错误文本、耗时、触发原因）
/// 当场消失，用户看到的只剩「上次成功了」，失败这件事再也查不到
/// （批次 82 交接文档 §五十九 第 10 节第 2 条记的就是这个缺陷）。
///
/// 这个字段的语义是「**最近一次失败**的扫描」：
/// 失败时写入，**后续成功不会把它清掉**；
/// 只有再来一次失败才会用新现场覆盖旧现场。
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct GlobalSearchScanFailure {
    pub error: Option<String>,
    pub started_time: Option<u64>,
    pub finished_time: Option<u64>,
    pub duration_ms: Option<u64>,
    pub mode: Option<GlobalSearchScanMode>,
    pub reason: Option<GlobalSearchScanReason>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GlobalSearchStatus {
    pub is_scan_in_progress: bool,
    pub is_committing: bool,
    pub is_parallel_scan: bool,
    pub scan_phase: GlobalSearchScanPhase,
    pub scan_reason: Option<GlobalSearchScanReason>,
    pub last_scan_time: Option<u64>,
    pub last_scan_outcome: Option<GlobalSearchScanOutcome>,
    pub last_scan_reason: Option<GlobalSearchScanReason>,
    pub last_scan_started_time: Option<u64>,
    pub last_scan_finished_time: Option<u64>,
    pub last_scan_duration_ms: Option<u64>,
    pub last_scan_indexed_item_count: Option<u64>,
    pub last_scan_error: Option<String>,
    /// 最近一次**失败**扫描的现场 —— 后续成功扫描**不会**清掉它。
    #[serde(default)]
    pub last_failed_scan: Option<GlobalSearchScanFailure>,
    /// 上一轮扫描走的是全量还是增量。
    pub last_scan_mode: Option<GlobalSearchScanMode>,
    /// 增量通道是否就绪（活索引有效 + watcher 在跑 + 代次对得上）。
    pub incremental_ready: bool,
    /// 增量 watcher 的代次 —— 换过一次就说明中间有缺口，不能只做增量。
    pub incremental_watcher_generation: u64,
    /// 上一轮增量应用是否失败。
    pub last_incremental_failed: bool,
    pub indexed_item_count: u64,
    pub scan_indexed_item_count: u64,
    pub indexed_drive_roots: Vec<String>,
    pub index_size_bytes: u64,
    pub current_drive_root: Option<String>,
    pub current_scan_path: Option<String>,
    pub drive_scan_errors: Vec<GlobalSearchDriveScanError>,
    pub is_index_valid: bool,
    pub scanned_drives_count: u32,
    pub total_drives_count: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IndexPathsSettings {
    pub paths: Vec<String>,
    pub scan_depth: usize,
    pub ignored_paths: Vec<String>,
}

/// 云盘（远程连接）索引的当前状态。
///
/// 用来回答一个问题：**要不要补跑一次云盘索引重建？**
///
/// - `Missing`：索引目录不存在（还没建过索引）。
///   **不自动重建** —— 建索引要走网络、吃网盘 API 配额，
///   用户没主动要求就不该替他花。
/// - `Stale`：目录在，但 **schema 与当前版本对不上**
///   （升级换了索引格式，老索引里没有 `connection_id` 这个字段）。
///   **必须重建**，否则查询侧会一直忽略这份索引，
///   用户看到的现象是「升级之后云盘搜不到东西了」。
/// - `Ready`：目录在且 schema 兼容，可以直接查。
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum RemoteIndexState {
    Missing,
    Stale,
    Ready,
}
