// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

use std::fs;
use std::io::ErrorKind;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, OnceLock};

use serde::Serialize;
use serde_json::{Map, Value};
use tokio::sync::OnceCell;

use crate::user_storage_files_config::user_storage_files_config;
use crate::utils::write_file_atomically;

const READY_STATUS: &str = "ready";
const MISSING_STATUS: &str = "missing";
const INVALID_STATUS: &str = "invalid";
const ERROR_STATUS: &str = "error";

// ---------------------------------------------------------------------------
// 启动时的存储档恢复
//
// FORK-MODIFICATION 2026-11-29（批次 90，上游 #660）：移植上游「启动时从备份恢复
// 损坏的设置/工作区」（commit 420732e4）。
//
// 为什么要做：设置与工作区是**原地覆写**落盘的（`@tauri-apps/plugin-store` 的
// `LazyStore`）。进程在写到一半时被杀，磁盘上会留下一个截断的 JSON；而 store plugin
// 读不出来时会把整个文件换成默认值 —— 于是用户丢的是**全部**设置，不只是最后那一条。
//
// 机制（每次启动，对每个存储文件）：
//   · 内容合法 ⇒ 原子写一份 `<名字>.backup`；
//   · 内容非法 ⇒ 把坏档 `rename` 成 `<名字>.corrupt` 存档，再用 `.backup` 原子写回原路径；
//     没有可用备份就留空（store plugin 会按默认建档），并记一次「重置为默认值」。
//
// 检测判据：内容能被 `serde_json` 解析成 **JSON object** 才算健康（与上游逐字一致）。
// 备份本身也要过这道判据 —— 坏档 + 坏备份 ⇒ 只能重置，不能拿坏备份去覆盖。
//
// 覆盖范围：AFM 的 5 个存储文件（比上游多一个 `user-remote-connections.json`）。
// **不含** `remote-credentials.json` —— 它是 DPAPI 密文、不在 storage 文件链里，
// 而且已经自带一套独立的原子写 + 坏档存档机制（见 `remote/credentials.rs`）。
// ---------------------------------------------------------------------------

const BACKUP_FILE_SUFFIX: &str = ".backup";
const DAMAGED_FILE_SUFFIX: &str = ".corrupt";

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum StorageFileRecovery {
    RestoredFromBackup,
    ResetToDefaults,
}

/// 5 个存储文件的恢复结果。顺序与 `user_storage_file_paths` 一致。
type UserStorageFileRecoveries = [Option<StorageFileRecovery>; 5];

fn path_with_suffix(path: &Path, suffix: &str) -> PathBuf {
    let mut file_name = path
        .file_name()
        .map(|file_name| file_name.to_os_string())
        .unwrap_or_default();
    file_name.push(suffix);
    path.with_file_name(file_name)
}

fn is_valid_storage_content(content: &[u8]) -> bool {
    matches!(
        serde_json::from_slice::<Value>(content),
        Ok(Value::Object(_))
    )
}

/// 5 个存储文件的绝对路径。槽位顺序即 `UserStorageFileRecoveries` 的顺序。
///
/// 路径来自 `user_storage_files_config().file_names`，不硬编码文件名 —— 改名的
// 时候恢复范围跟着走，不会漏。
fn user_storage_file_paths(app_user_data_dir: &Path) -> [PathBuf; 5] {
    let file_names = &user_storage_files_config().file_names;

    [
        app_user_data_dir.join(&file_names.user_settings),
        app_user_data_dir.join(&file_names.workspaces),
        app_user_data_dir.join(&file_names.user_stats),
        app_user_data_dir.join(&file_names.extensions),
        app_user_data_dir.join(&file_names.remote_connections),
    ]
}

/// 用 `.backup` 覆盖坏档。备份自身也要过合法性判据 —— 坏档 + 坏备份只能重置。
fn restore_storage_file_from_backup(path: &Path, backup_path: &Path) -> bool {
    let Ok(backup_content) = fs::read(backup_path) else {
        return false;
    };

    if !is_valid_storage_content(&backup_content) {
        return false;
    }

    match write_file_atomically(path, &backup_content) {
        Ok(()) => true,
        Err(error) => {
            log::error!(
                "Failed to restore storage file '{}' from backup: {}",
                path.display(),
                error
            );
            false
        }
    }
}

/// 把坏档挪到 `.corrupt` 存档。
///
/// 与上游 #660 的差别：上游在这里失败就直接 `ResetToDefaults` 收场 —— 那样即使备份
/// 是好的，用户也会白白丢掉设置。Windows 上 `fs::rename` 的目标已存在就会失败，
/// 而「目标已存在」是常态（上一轮损坏已经存过档）。这里改成两件事：
///   1. 上一份 `.corrupt` 存档会被**这一次**的坏档替换（只保留最近一份坏档）；
///   2. 存档失败也**不中断**恢复流程 —— 后面照样尝试从备份恢复。
fn archive_damaged_storage_file(path: &Path) -> bool {
    let damaged_path = path_with_suffix(path, DAMAGED_FILE_SUFFIX);

    if damaged_path.exists() {
        if let Err(error) = fs::remove_file(&damaged_path) {
            log::warn!(
                "Failed to replace the previous damaged copy '{}': {}",
                damaged_path.display(),
                error
            );
            return false;
        }
    }

    match fs::rename(path, &damaged_path) {
        Ok(()) => true,
        Err(error) => {
            log::error!(
                "Failed to move damaged storage file '{}' aside: {}",
                path.display(),
                error
            );
            false
        }
    }
}

/// 启动时的存储档恢复。
///
/// 返回 `None` 表示「这个文件没问题」（健康档已被备份，或文件不存在）；
/// 返回 `Some` 表示这个文件被处理过 —— 从备份恢复了，或者被重置成默认值了。
fn recover_storage_file(path: &Path) -> Option<StorageFileRecovery> {
    let content = match fs::read(path) {
        Ok(content) => content,
        Err(error) => {
            if error.kind() != ErrorKind::NotFound {
                log::warn!(
                    "Failed to read storage file '{}': {}",
                    path.display(),
                    error
                );
            }
            return None;
        }
    };

    let backup_path = path_with_suffix(path, BACKUP_FILE_SUFFIX);

    if is_valid_storage_content(&content) {
        if let Err(error) = write_file_atomically(&backup_path, &content) {
            log::warn!(
                "Failed to back up storage file '{}': {}",
                path.display(),
                error
            );
        }
        return None;
    }

    archive_damaged_storage_file(path);

    if restore_storage_file_from_backup(path, &backup_path) {
        log::warn!(
            "Storage file '{}' was damaged and was restored from its backup",
            path.display()
        );
        Some(StorageFileRecovery::RestoredFromBackup)
    } else {
        log::warn!(
            "Storage file '{}' was damaged and had no usable backup, so it was reset",
            path.display()
        );
        Some(StorageFileRecovery::ResetToDefaults)
    }
}

fn recover_user_storage_files_in_user_data_dir(
    app_user_data_dir: &Path,
) -> UserStorageFileRecoveries {
    let mut recoveries: UserStorageFileRecoveries = [None; 5];

    for (index, path) in user_storage_file_paths(app_user_data_dir).iter().enumerate() {
        recoveries[index] = recover_storage_file(path);
    }

    recoveries
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StartupStorageFileBootstrap {
    path: String,
    status: &'static str,
    data: Option<Map<String, Value>>,
    schema_version: Option<i64>,
    error: Option<String>,
    /// FORK-MODIFICATION 2026-11-29（批次 90，上游 #660）：这个文件在启动时
    /// 被恢复/重置过没有。没被动过就是 `None`。
    recovery: Option<StorageFileRecovery>,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StartupStorageBootstrapPayload {
    user_settings: StartupStorageFileBootstrap,
    workspaces: StartupStorageFileBootstrap,
    user_stats: StartupStorageFileBootstrap,
    extensions: StartupStorageFileBootstrap,
    remote_connections: StartupStorageFileBootstrap,
}

impl StartupStorageBootstrapPayload {
    /// 把恢复结果贴到对应的存储文件上。
    fn apply_recoveries(&mut self, recoveries: UserStorageFileRecoveries) {
        let [user_settings, workspaces, user_stats, extensions, remote_connections] = recoveries;

        self.user_settings.recovery = user_settings;
        self.workspaces.recovery = workspaces;
        self.user_stats.recovery = user_stats;
        self.extensions.recovery = extensions;
        self.remote_connections.recovery = remote_connections;
    }
}

#[derive(Clone)]
pub struct StartupStorageBootstrapState {
    preloaded: Arc<OnceCell<StartupStorageBootstrapPayload>>,
    consumed: Arc<AtomicBool>,
    /// FORK-MODIFICATION 2026-11-29（批次 90，上游 #660）：启动时的恢复结果。
    /// 用 `OnceLock` 是因为恢复只发生一次（在 `setup` 里同步跑完），之后前端
    /// 随时来读都是同一份。
    recoveries: Arc<OnceLock<UserStorageFileRecoveries>>,
}

impl Default for StartupStorageBootstrapState {
    fn default() -> Self {
        Self {
            preloaded: Arc::new(OnceCell::new()),
            consumed: Arc::new(AtomicBool::new(false)),
            recoveries: Arc::new(OnceLock::new()),
        }
    }
}

impl StartupStorageBootstrapState {
    async fn get_preloaded(&self, app_handle: tauri::AppHandle) -> StartupStorageBootstrapPayload {
        let mut payload = self
            .preloaded
            .get_or_init(|| async move { load_startup_storage_bootstrap(&app_handle) })
            .await
            .clone();

        payload.apply_recoveries(self.recoveries.get().copied().unwrap_or([None; 5]));

        payload
    }
}

fn normalize_path(path: &Path) -> String {
    path.to_string_lossy().replace('\\', "/")
}

fn build_app_user_data_dir(app_data_dir: &Path) -> std::path::PathBuf {
    app_data_dir.join(&user_storage_files_config().user_data_dir_name)
}

pub fn migrate_legacy_user_storage_filenames(app_handle: &tauri::AppHandle) {
    let Ok(app_data_dir) = crate::app_dirs::app_data_dir(app_handle) else {
        return;
    };

    migrate_legacy_user_storage_files_in_user_data_dir(&build_app_user_data_dir(&app_data_dir));
}

fn migrate_legacy_user_storage_files_in_user_data_dir(app_user_data_dir: &Path) {
    let config = user_storage_files_config();
    let legacy_pairs = [
        (
            config.legacy_file_names.workspaces.as_str(),
            config.file_names.workspaces.as_str(),
        ),
        (
            config.legacy_file_names.extensions.as_str(),
            config.file_names.extensions.as_str(),
        ),
    ];

    for (legacy_name, new_name) in legacy_pairs {
        let legacy_path = app_user_data_dir.join(legacy_name);
        let new_path = app_user_data_dir.join(new_name);

        if new_path.exists() && legacy_path.exists() {
            log::warn!(
                "Both legacy and new storage files exist: '{}' and '{}'. Using '{}'.",
                legacy_path.display(),
                legacy_path.display(),
                new_path.display(),
            );
            continue;
        }

        if legacy_path.exists() {
            if let Err(rename_error) = fs::rename(&legacy_path, &new_path) {
                log::error!(
                    "Failed to rename legacy storage file '{}' to '{}': {}",
                    legacy_path.display(),
                    new_path.display(),
                    rename_error,
                );
            }
        }
    }
}

fn load_storage_file(path: &Path, schema_version_key: Option<&str>) -> StartupStorageFileBootstrap {
    let normalized_path = normalize_path(path);
    let content = match fs::read_to_string(path) {
        Ok(content) => content,
        Err(error) if error.kind() == ErrorKind::NotFound => {
            return StartupStorageFileBootstrap {
                path: normalized_path,
                status: MISSING_STATUS,
                data: None,
                schema_version: None,
                error: None,
                recovery: None,
            };
        }
        Err(error) => {
            return StartupStorageFileBootstrap {
                path: normalized_path,
                status: ERROR_STATUS,
                data: None,
                schema_version: None,
                error: Some(error.to_string()),
                recovery: None,
            };
        }
    };

    let value: Value = match serde_json::from_str(&content) {
        Ok(value) => value,
        Err(error) => {
            return StartupStorageFileBootstrap {
                path: normalized_path,
                status: INVALID_STATUS,
                data: None,
                schema_version: None,
                error: Some(error.to_string()),
                recovery: None,
            };
        }
    };

    let data = match value {
        Value::Object(object) => object,
        _ => {
            return StartupStorageFileBootstrap {
                path: normalized_path,
                status: INVALID_STATUS,
                data: None,
                schema_version: None,
                error: Some("Expected a JSON object".to_string()),
                recovery: None,
            };
        }
    };

    let schema_version = schema_version_key
        .and_then(|key| data.get(key))
        .and_then(Value::as_i64);

    StartupStorageFileBootstrap {
        path: normalized_path,
        status: READY_STATUS,
        data: Some(data),
        schema_version,
        error: None,
        recovery: None,
    }
}

fn build_error_payload(error: String) -> StartupStorageBootstrapPayload {
    let empty_path = String::new();
    let file_error = Some(error);

    StartupStorageBootstrapPayload {
        user_settings: StartupStorageFileBootstrap {
            path: empty_path.clone(),
            status: ERROR_STATUS,
            data: None,
            schema_version: None,
            error: file_error.clone(),
            recovery: None,
        },
        workspaces: StartupStorageFileBootstrap {
            path: empty_path.clone(),
            status: ERROR_STATUS,
            data: None,
            schema_version: None,
            error: file_error.clone(),
            recovery: None,
        },
        user_stats: StartupStorageFileBootstrap {
            path: empty_path.clone(),
            status: ERROR_STATUS,
            data: None,
            schema_version: None,
            error: file_error.clone(),
            recovery: None,
        },
        extensions: StartupStorageFileBootstrap {
            path: empty_path.clone(),
            status: ERROR_STATUS,
            data: None,
            schema_version: None,
            error: file_error.clone(),
            recovery: None,
        },
        remote_connections: StartupStorageFileBootstrap {
            path: empty_path,
            status: ERROR_STATUS,
            data: None,
            schema_version: None,
            error: file_error,
            recovery: None,
        },
    }
}

fn load_startup_storage_bootstrap(app_handle: &tauri::AppHandle) -> StartupStorageBootstrapPayload {
    let app_data_dir = match crate::app_dirs::app_data_dir(app_handle) {
        Ok(path) => path,
        Err(error) => {
            return build_error_payload(format!("Failed to resolve app data dir: {}", error));
        }
    };

    let app_user_data_dir = build_app_user_data_dir(&app_data_dir);
    let file_names = &user_storage_files_config().file_names;

    StartupStorageBootstrapPayload {
        user_settings: load_storage_file(
            &app_user_data_dir.join(&file_names.user_settings),
            Some("__schemaVersion"),
        ),
        workspaces: load_storage_file(
            &app_user_data_dir.join(&file_names.workspaces),
            Some("__schemaVersion"),
        ),
        user_stats: load_storage_file(&app_user_data_dir.join(&file_names.user_stats), None),
        extensions: load_storage_file(&app_user_data_dir.join(&file_names.extensions), None),
        remote_connections: load_storage_file(
            &app_user_data_dir.join(&file_names.remote_connections),
            None,
        ),
    }
}

/// FORK-MODIFICATION 2026-11-29（批次 90，上游 #660）：启动时恢复损坏的存储档。
///
/// 必须在**前端读到存储档之前**调用（`setup` 里 `start_preload` 之前）—— 晚了
/// store plugin 已经把坏档换成默认值，用户就再也回不去了。
pub fn recover_user_storage_files(
    app_handle: &tauri::AppHandle,
    state: &StartupStorageBootstrapState,
) {
    let Ok(app_data_dir) = crate::app_dirs::app_data_dir(app_handle) else {
        return;
    };

    let recoveries =
        recover_user_storage_files_in_user_data_dir(&build_app_user_data_dir(&app_data_dir));

    let _ = state.recoveries.set(recoveries);
}

pub fn start_preload(app_handle: tauri::AppHandle, state: StartupStorageBootstrapState) {
    tauri::async_runtime::spawn(async move {
        let _ = state.get_preloaded(app_handle).await;
    });
}

#[tauri::command]
pub async fn get_startup_storage_bootstrap(
    app_handle: tauri::AppHandle,
    state: tauri::State<'_, StartupStorageBootstrapState>,
) -> Result<StartupStorageBootstrapPayload, String> {
    let was_consumed = state.consumed.swap(true, Ordering::SeqCst);

    if was_consumed {
        let mut payload = load_startup_storage_bootstrap(&app_handle);
        payload.apply_recoveries(
            state
                .inner()
                .recoveries
                .get()
                .copied()
                .unwrap_or([None; 5]),
        );
        return Ok(payload);
    }

    Ok(state.inner().clone().get_preloaded(app_handle).await)
}

#[cfg(test)]
mod tests {
    use super::{
        build_app_user_data_dir, load_storage_file,
        migrate_legacy_user_storage_files_in_user_data_dir, recover_storage_file,
        recover_user_storage_files_in_user_data_dir, StartupStorageFileBootstrap,
        StorageFileRecovery, MISSING_STATUS, READY_STATUS,
    };
    use crate::user_storage_files_config::user_storage_files_config;
    use serde_json::Value;
    use std::fs;
    use std::path::PathBuf;

    #[test]
    fn builds_expected_app_user_data_dir() {
        let app_data_dir = PathBuf::from("/tmp/sigma");
        assert_eq!(
            build_app_user_data_dir(&app_data_dir),
            PathBuf::from("/tmp/sigma").join(&user_storage_files_config().user_data_dir_name)
        );
    }

    #[test]
    fn returns_missing_status_for_absent_storage_file() {
        let temp_dir = tempfile::tempdir().unwrap();
        let file = load_storage_file(
            &temp_dir.path().join("missing.json"),
            Some("__schemaVersion"),
        );

        assert_eq!(file.status, MISSING_STATUS);
        assert!(file.data.is_none());
        assert!(file.error.is_none());
    }

    #[test]
    fn returns_ready_status_and_schema_version_for_valid_storage_file() {
        let temp_dir = tempfile::tempdir().unwrap();
        let file_path = temp_dir
            .path()
            .join(&user_storage_files_config().file_names.user_settings);
        fs::write(
            &file_path,
            r#"{"__schemaVersion":7,"theme":"dark","nested":{"enabled":true}}"#,
        )
        .unwrap();

        let file = load_storage_file(&file_path, Some("__schemaVersion"));

        assert_eq!(file.status, READY_STATUS);
        assert_eq!(file.schema_version, Some(7));
        assert_eq!(
            file.data
                .as_ref()
                .and_then(|data| data.get("theme"))
                .and_then(Value::as_str),
            Some("dark")
        );
    }

    #[test]
    fn returns_invalid_status_for_invalid_json() {
        let temp_dir = tempfile::tempdir().unwrap();
        let file_path = temp_dir.path().join("invalid.json");
        fs::write(&file_path, "{invalid").unwrap();

        let file = load_storage_file(&file_path, None);

        assert_invalid_file(file);
    }

    fn assert_invalid_file(file: StartupStorageFileBootstrap) {
        assert_eq!(file.status, "invalid");
        assert!(file.data.is_none());
        assert!(file.error.is_some());
    }

    #[test]
    fn renames_legacy_workspace_and_extensions_files_when_new_names_absent() {
        let temp_dir = tempfile::tempdir().unwrap();
        let config = user_storage_files_config();
        fs::write(
            temp_dir.path().join(&config.legacy_file_names.workspaces),
            r#"{"__schemaVersion":1}"#,
        )
        .unwrap();
        fs::write(
            temp_dir.path().join(&config.legacy_file_names.extensions),
            "{}",
        )
        .unwrap();

        migrate_legacy_user_storage_files_in_user_data_dir(temp_dir.path());

        assert!(temp_dir.path().join(&config.file_names.workspaces).exists());
        assert!(temp_dir.path().join(&config.file_names.extensions).exists());
        assert!(!temp_dir
            .path()
            .join(&config.legacy_file_names.workspaces)
            .exists());
        assert!(!temp_dir
            .path()
            .join(&config.legacy_file_names.extensions)
            .exists());
    }

    #[test]
    fn skips_rename_when_target_user_storage_file_already_exists() {
        let temp_dir = tempfile::tempdir().unwrap();
        let config = user_storage_files_config();
        fs::write(
            temp_dir.path().join(&config.legacy_file_names.workspaces),
            r#"{"__schemaVersion":1}"#,
        )
        .unwrap();
        fs::write(
            temp_dir.path().join(&config.file_names.workspaces),
            r#"{"__schemaVersion":2}"#,
        )
        .unwrap();

        migrate_legacy_user_storage_files_in_user_data_dir(temp_dir.path());

        assert_eq!(
            fs::read_to_string(temp_dir.path().join(&config.file_names.workspaces)).unwrap(),
            r#"{"__schemaVersion":2}"#
        );
        assert!(temp_dir
            .path()
            .join(&config.legacy_file_names.workspaces)
            .exists());
    }

    // -----------------------------------------------------------------------
    // 夹具测试：好样本（健康档）+ 坏样本（截断 / 空 / 非法备份）。
    //
    // 这批测试**先于实现**写好。它们守的是四条互相独立的行为：
    //   1. 健康档被备份、且**本体不被改**；
    //   2. 坏档被检出并从备份恢复；
    //   3. 没有可用备份时重置为默认值，坏档留 `.corrupt` 存档；
    //   4. 5 个存储文件（含 `user-remote-connections.json`）都在恢复范围内。
    //
    // 「0 命中不算生效证据」：每条断言都指向真实的落盘结果（文件内容 / 文件在不在 /
    // 存档在不在），不是「函数返回了某个常量」。
    // -----------------------------------------------------------------------

    #[test]
    fn backs_up_storage_file_that_loads() {
        let temp_dir = tempfile::tempdir().unwrap();
        let file_path = temp_dir.path().join("user-extensions.json");
        fs::write(&file_path, r#"{"enabled":["a"]}"#).unwrap();

        assert_eq!(recover_storage_file(&file_path), None);

        assert_eq!(
            fs::read_to_string(temp_dir.path().join("user-extensions.json.backup")).unwrap(),
            r#"{"enabled":["a"]}"#
        );
        assert!(!temp_dir.path().join("user-extensions.json.corrupt").exists());
    }

    #[test]
    fn restores_truncated_storage_file_from_backup() {
        let temp_dir = tempfile::tempdir().unwrap();
        let file_path = temp_dir.path().join("user-settings.json");
        fs::write(&file_path, r#"{"theme":"da"#).unwrap();
        fs::write(
            temp_dir.path().join("user-settings.json.backup"),
            r#"{"theme":"dark"}"#,
        )
        .unwrap();

        assert_eq!(
            recover_storage_file(&file_path),
            Some(StorageFileRecovery::RestoredFromBackup)
        );
        assert_eq!(fs::read_to_string(&file_path).unwrap(), r#"{"theme":"dark"}"#);
        assert_eq!(load_storage_file(&file_path, None).status, READY_STATUS);
    }

    #[test]
    fn resets_empty_storage_file_without_backup_and_keeps_damaged_copy() {
        let temp_dir = tempfile::tempdir().unwrap();
        let file_path = temp_dir.path().join("user-workspaces.json");
        fs::write(&file_path, "").unwrap();

        assert_eq!(
            recover_storage_file(&file_path),
            Some(StorageFileRecovery::ResetToDefaults)
        );
        assert!(!file_path.exists());
        assert_eq!(
            fs::read_to_string(temp_dir.path().join("user-workspaces.json.corrupt")).unwrap(),
            ""
        );
    }

    #[test]
    fn does_not_restore_from_damaged_backup() {
        let temp_dir = tempfile::tempdir().unwrap();
        let file_path = temp_dir.path().join("user-workspaces.json");
        fs::write(&file_path, "[1,").unwrap();
        fs::write(temp_dir.path().join("user-workspaces.json.backup"), "[]").unwrap();

        assert_eq!(
            recover_storage_file(&file_path),
            Some(StorageFileRecovery::ResetToDefaults)
        );
        assert!(!file_path.exists());
    }

    #[test]
    fn leaves_missing_storage_file_alone() {
        let temp_dir = tempfile::tempdir().unwrap();
        let file_path = temp_dir.path().join("user-stats.json");

        assert_eq!(recover_storage_file(&file_path), None);
        assert!(!temp_dir.path().join("user-stats.json.backup").exists());
        assert!(!temp_dir.path().join("user-stats.json.corrupt").exists());
    }

    #[test]
    fn keeps_healthy_storage_file_untouched() {
        let temp_dir = tempfile::tempdir().unwrap();
        let file_path = temp_dir.path().join("user-stats.json");
        let original = r#"{"openedCount":42}"#;
        fs::write(&file_path, original).unwrap();

        assert_eq!(recover_storage_file(&file_path), None);

        assert_eq!(fs::read_to_string(&file_path).unwrap(), original);
        assert!(!temp_dir.path().join("user-stats.json.corrupt").exists());
        assert_eq!(load_storage_file(&file_path, None).status, READY_STATUS);
    }

    #[test]
    fn recovers_every_user_storage_file_including_remote_connections() {
        let temp_dir = tempfile::tempdir().unwrap();
        let config = user_storage_files_config();

        let file_names = [
            &config.file_names.user_settings,
            &config.file_names.workspaces,
            &config.file_names.user_stats,
            &config.file_names.extensions,
            &config.file_names.remote_connections,
        ];

        for file_name in file_names {
            fs::write(temp_dir.path().join(file_name), r#"{"broken":"#).unwrap();
            fs::write(
                temp_dir.path().join(format!("{file_name}.backup")),
                r#"{"ok":true}"#,
            )
            .unwrap();
        }

        let recoveries = recover_user_storage_files_in_user_data_dir(temp_dir.path());

        for (file_name, recovery) in file_names.iter().zip(recoveries.iter()) {
            assert_eq!(
                recovery,
                &Some(StorageFileRecovery::RestoredFromBackup),
                "'{file_name}' must be inside the recovery scope"
            );
        }
    }
}
