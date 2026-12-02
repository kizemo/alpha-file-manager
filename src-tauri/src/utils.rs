// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

use std::collections::HashSet;
use std::fs::{self, File, Metadata, OpenOptions};
use std::io::{ErrorKind, Write};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};

#[cfg(windows)]
use windows::core::PCWSTR;
#[cfg(windows)]
use windows::Win32::Storage::FileSystem::{
    GetDriveTypeW, MoveFileExW, MOVEFILE_REPLACE_EXISTING, MOVEFILE_WRITE_THROUGH,
};

#[cfg(windows)]
const DRIVE_REMOTE: u32 = 4;

// FORK-MODIFICATION 2026-11-28（批次 84，上游 #659）：反斜杠**只在 Windows 上**是路径分隔符。
//
// 旧实现无条件 `replace('\\', "/")` ⇒ Linux/macOS 上文件名里带 `\` 的条目
// （`back\slash.txt`）会被当成 `back/slash.txt`，删错文件、点开错目录。
// Windows 侧的行为**逐字不变**（`replace` 仍在，只是被 `#[cfg]` 圈住）。
#[cfg(windows)]
pub fn normalize_path(path: &str) -> String {
    path.replace('\\', "/")
}

#[cfg(not(windows))]
pub fn normalize_path(path: &str) -> String {
    path.to_string()
}

/// 路径的种类：文件还是目录。
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PathKind {
    File,
    Directory,
}

/// 取路径的种类；取不到（不存在 / 没权限）返回 `None`。
///
/// Windows 上顺带支持**超过 260 字符的长路径**：Rust 的 `fs::metadata` 把路径原样
/// 交给 `GetFileAttributesExW`，没有 `\\?\` 前缀的路径一旦超过 MAX_PATH（260）
/// 就**必然失败**。于是「目标落在长目录里」的快捷方式会被误判成「目标已失效」，
/// 「打开所在目录」回落到快捷方式自己所在的目录 —— 正是 2026-11-30 用户报的现象。
pub fn path_kind_with_long_path_support(path: &Path) -> Option<PathKind> {
    #[cfg(windows)]
    {
        if let Some(kind) = path_kind(path) {
            return Some(kind);
        }

        let extended = extended_length_path(path)?;

        return path_kind(Path::new(&extended));
    }

    #[cfg(not(windows))]
    {
        path_kind(path)
    }
}

fn path_kind(path: &Path) -> Option<PathKind> {
    let metadata = fs::metadata(path).ok()?;

    if metadata.is_dir() {
        Some(PathKind::Directory)
    } else {
        Some(PathKind::File)
    }
}

/// 路径存在吗？（长路径友好版，见 [`path_kind_with_long_path_support`]。）
pub fn path_exists_with_long_path_support(path: &Path) -> bool {
    path_kind_with_long_path_support(path).is_some()
}

/// 把路径转成 `\\?\` 扩展长度形式（Windows 专有）。
///
/// - `C:\a\b` ⇒ `\\?\C:\a\b`
/// - `\\server\share\a` ⇒ `\\?\UNC\server\share\a`
/// - 已经以 `\\?\` 开头 ⇒ 原样返回
/// - 驱动器相对路径（`\a\b`）与相对路径 ⇒ `None`（没有绝对路径就没法加前缀）
///
/// ⚠️ 扩展长度路径里**不允许正斜杠**，所以这里先把 `/` 换成 `\` ——
/// 前端交来的路径是 `utils::normalize_path` 处理过的，全是正斜杠。
#[cfg(windows)]
pub(crate) fn extended_length_path(path: &Path) -> Option<String> {
    let text = path.to_string_lossy().replace('/', "\\");

    if text.starts_with("\\\\?\\") {
        return Some(text);
    }

    if let Some(rest) = text.strip_prefix("\\\\") {
        return Some(format!("\\\\?\\UNC\\{rest}"));
    }

    let bytes = text.as_bytes();

    // 必须形如 `C:\...`：驱动器相对路径（`C:foo`）加不了前缀。
    if bytes.len() < 3 || bytes[1] != b':' || bytes[2] != b'\\' {
        return None;
    }

    Some(format!("\\\\?\\{text}"))
}

pub fn path_is_descendant_of(child: &str, ancestor: &str) -> bool {
    if child == ancestor {
        return false;
    }
    if ancestor == "/" {
        return child.starts_with('/') && child != "/";
    }
    let ancestor = ancestor.trim_end_matches('/');
    if ancestor.is_empty() {
        return false;
    }
    let prefix = format!("{}/", ancestor);
    child.starts_with(&prefix)
}

pub fn minimize_delete_paths(paths: Vec<String>) -> Vec<String> {
    let normalized: HashSet<String> = paths
        .into_iter()
        .map(|path| normalize_path(&path))
        .filter(|path| !path.trim().is_empty())
        .collect();
    let normalized: Vec<String> = normalized.into_iter().collect();
    let mut kept: Vec<String> = Vec::new();
    for candidate in &normalized {
        let has_ancestor = normalized
            .iter()
            .any(|other| path_is_descendant_of(candidate, other));
        if !has_ancestor {
            kept.push(candidate.clone());
        }
    }
    kept.sort_by(|left, right| right.len().cmp(&left.len()));
    kept
}

pub fn path_extension_lowercase(path: &Path) -> Option<String> {
    path.extension()
        .and_then(|extension| extension.to_str())
        .map(|extension| extension.to_lowercase())
}

pub fn is_hidden_from_metadata(path: &Path, metadata: &Metadata) -> bool {
    #[cfg(windows)]
    {
        let _ = path;
        use std::os::windows::fs::MetadataExt;

        const FILE_ATTRIBUTE_HIDDEN: u32 = 0x2;
        (metadata.file_attributes() & FILE_ATTRIBUTE_HIDDEN) != 0
    }

    #[cfg(not(windows))]
    {
        let _ = metadata;
        path.file_name()
            .and_then(|name| name.to_str())
            .map(|name| name.starts_with('.'))
            .unwrap_or(false)
    }
}

pub fn is_hidden_path(path: &Path) -> bool {
    #[cfg(windows)]
    {
        match std::fs::metadata(path) {
            Ok(metadata) => is_hidden_from_metadata(path, &metadata),
            Err(_) => false,
        }
    }

    #[cfg(not(windows))]
    {
        path.file_name()
            .and_then(|name| name.to_str())
            .map(|name| name.starts_with('.'))
            .unwrap_or(false)
    }
}

pub fn system_time_unix_ms(value: Result<SystemTime, std::io::Error>) -> u64 {
    value
        .ok()
        .and_then(|time| time.duration_since(UNIX_EPOCH).ok())
        .map(|duration| duration.as_millis() as u64)
        .unwrap_or(0)
}

pub fn metadata_modified_time_unix_ms(metadata: &Metadata) -> u64 {
    system_time_unix_ms(metadata.modified())
}

pub fn metadata_times_unix_ms(metadata: &Metadata) -> (u64, u64, u64) {
    (
        metadata_modified_time_unix_ms(metadata),
        system_time_unix_ms(metadata.accessed()),
        system_time_unix_ms(metadata.created()),
    )
}

pub fn source_and_destination_same_directory(source: &Path, destination: &Path) -> bool {
    source
        .parent()
        .map(|parent| normalize_path(&parent.to_string_lossy()))
        .map(|parent| parent == normalize_path(&destination.to_string_lossy()))
        .unwrap_or(false)
}

/// 路径上**有没有条目**（文件、目录或符号链接）。
///
/// 用 `symlink_metadata`：**悬空的**符号链接也算「存在」—— 链接本身还在，
/// 只是它的目标没了。`Path::exists` 会跟随链接，悬空链接会被误判成「不存在」。
///
/// FORK-MODIFICATION 2026-12-01（批次 95，上游 #656）：移植上游
/// `440a8b42` 的 `path_entry_exists`。
pub fn path_entry_exists(path: &Path) -> bool {
    std::fs::symlink_metadata(path).is_ok()
}

/// 删一个**符号链接本身**（绝不碰目标）。
///
/// Windows 上「指向目录的符号链接」不能用 `remove_file` —— std 规定
/// `remove_file` 只能删文件型条目，对目录型链接会直接失败，必须走 `remove_dir`。
///
/// FORK-MODIFICATION 2026-12-01（批次 95，上游 #656）：移植上游
/// `440a8b42` 的 `remove_symlink`。
fn remove_symlink(path: &Path, metadata: &Metadata) -> std::io::Result<()> {
    #[cfg(windows)]
    {
        use std::os::windows::fs::FileTypeExt;

        if metadata.file_type().is_symlink_dir() {
            return std::fs::remove_dir(path);
        }
    }
    #[cfg(not(windows))]
    {
        let _ = metadata;
    }

    std::fs::remove_file(path)
}

/// 删一个路径：目录删整棵，普通文件删文件，**符号链接只删链接本身**。
///
/// FORK-MODIFICATION 2026-12-01（批次 95，上游 #656）：移植上游
/// `440a8b42` 的 `remove_dir_or_file`。
pub fn remove_dir_or_file(path: &Path) -> Result<(), String> {
    let metadata = std::fs::symlink_metadata(path).map_err(|error| error.to_string())?;
    let result = if metadata.file_type().is_symlink() {
        remove_symlink(path, &metadata)
    } else if metadata.is_dir() {
        std::fs::remove_dir_all(path)
    } else {
        std::fs::remove_file(path)
    };
    result.map_err(|error| error.to_string())
}

pub fn unique_path_with_index(
    path: &Path,
    start_index: u32,
    default_stem: &str,
    default_extension: Option<&str>,
    max_index_exclusive: Option<u32>,
) -> std::path::PathBuf {
    if !path_entry_exists(path) {
        return path.to_path_buf();
    }

    let parent = path.parent().unwrap_or(Path::new(""));
    let stem = path
        .file_stem()
        .and_then(|value| value.to_str())
        .unwrap_or(default_stem);
    let extension = path
        .extension()
        .map(|value| format!(".{}", value.to_string_lossy()))
        .or_else(|| default_extension.map(|value| format!(".{}", value)))
        .unwrap_or_default();

    if let Some(max_index) = max_index_exclusive {
        for index in start_index..max_index {
            let candidate = parent.join(format!("{} ({}){}", stem, index, extension));
            if !path_entry_exists(&candidate) {
                return candidate;
            }
        }
        return path.to_path_buf();
    }

    let mut index = start_index;
    loop {
        let candidate = parent.join(format!("{} ({}){}", stem, index, extension));
        if !path_entry_exists(&candidate) {
            return candidate;
        }
        index += 1;
    }
}

// ---------------------------------------------------------------------------
// 原子写
//
// FORK-MODIFICATION 2026-11-29（批次 90，上游 #660）：跨平台原子写。
//
// 为什么要「原子」：用户设置的存储档是**原地覆写**的 —— 进程在写到一半时被杀，
// 磁盘上会留下一个截断的 JSON。恢复流程要靠 `.backup` 副本把内容**整份换回去**，
// 换的过程本身也必须原子，否则「恢复」动作自己也能造出一个坏档。
//
// Windows 走 `MoveFileExW(MOVEFILE_REPLACE_EXISTING | MOVEFILE_WRITE_THROUGH)`，
// 其它平台走 `fs::rename`（POSIX 上 rename 同目录内是原子的）。
//
// 这个实现原本住在 `windows_installation.rs`（Windows 专用）。搬到这里有两个理由：
//   1. 跨平台 —— 存储档恢复在 Linux / macOS 上同样要能跑；
//   2. 本仓规矩 —— `utils.rs` 不依赖 tauri，测试二进制链接它不会把 Wry 拖进 `cargo test --lib`。
//
// `windows_installation.rs` 保留同名再导出，既有调用点（默认文件管理器注册表与启动器）不用改。
// ---------------------------------------------------------------------------

static ATOMIC_WRITE_SEQUENCE: AtomicU64 = AtomicU64::new(0);

fn create_atomic_write_file(parent: &Path, file_name: &str) -> Result<(File, PathBuf), String> {
    loop {
        let sequence = ATOMIC_WRITE_SEQUENCE.fetch_add(1, Ordering::Relaxed);
        let temporary_path = parent.join(format!(
            ".{file_name}.{}.{}.tmp",
            std::process::id(),
            sequence
        ));

        match OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&temporary_path)
        {
            Ok(file) => return Ok((file, temporary_path)),
            Err(error) if error.kind() == ErrorKind::AlreadyExists => {}
            Err(error) => {
                return Err(format!(
                    "Failed to create temporary file \"{}\": {error}",
                    temporary_path.display()
                ));
            }
        }
    }
}

#[cfg(windows)]
fn replace_file_with_temporary_file(temporary_path: &Path, path: &Path) -> Result<(), String> {
    use std::os::windows::ffi::OsStrExt;

    let temporary_path_wide = temporary_path
        .as_os_str()
        .encode_wide()
        .chain([0])
        .collect::<Vec<_>>();
    let destination_path_wide = path
        .as_os_str()
        .encode_wide()
        .chain([0])
        .collect::<Vec<_>>();

    unsafe {
        MoveFileExW(
            PCWSTR(temporary_path_wide.as_ptr()),
            PCWSTR(destination_path_wide.as_ptr()),
            MOVEFILE_REPLACE_EXISTING | MOVEFILE_WRITE_THROUGH,
        )
    }
    .map_err(|error| error.to_string())
}

#[cfg(not(windows))]
fn replace_file_with_temporary_file(temporary_path: &Path, path: &Path) -> Result<(), String> {
    fs::rename(temporary_path, path).map_err(|error| error.to_string())
}

pub fn write_file_atomically(path: &Path, contents: &[u8]) -> Result<(), String> {
    let parent = path
        .parent()
        .ok_or_else(|| format!("Path \"{}\" has no parent directory", path.display()))?;
    fs::create_dir_all(parent).map_err(|error| {
        format!(
            "Failed to create parent directory \"{}\": {error}",
            parent.display()
        )
    })?;

    let file_name = path
        .file_name()
        .and_then(|file_name| file_name.to_str())
        .ok_or_else(|| format!("Path \"{}\" has no valid file name", path.display()))?;
    let (mut temporary_file, temporary_path) = create_atomic_write_file(parent, file_name)?;

    let write_result = (|| {
        temporary_file.write_all(contents).map_err(|error| {
            format!(
                "Failed to write temporary file \"{}\": {error}",
                temporary_path.display()
            )
        })?;
        temporary_file.sync_all().map_err(|error| {
            format!(
                "Failed to flush temporary file \"{}\": {error}",
                temporary_path.display()
            )
        })?;
        drop(temporary_file);

        replace_file_with_temporary_file(&temporary_path, path).map_err(|error| {
            format!(
                "Failed to atomically replace \"{}\" with \"{}\": {error}",
                path.display(),
                temporary_path.display()
            )
        })
    })();

    if write_result.is_err() {
        let _ = fs::remove_file(&temporary_path);
    }

    write_result
}

// ---------------------------------------------------------------------------
// 回收站可用性
//
// FORK-MODIFICATION 2026-10-20：移植上游 0ae258d6（SMB 移到回收站前确认）。
//
// Windows 的回收站只在**本地卷**上存在。UNC 路径（\\server\share）与映射的网络驱动器
// （GetDriveTypeW 报 DRIVE_REMOTE）根本没有回收站，强行 trash 会失败。
// 更糟的是：上游之前的实现是「先 trash，失败了就当普通删除」——
// 那等于「回收站不可用时静默永久删除」，用户以为进了回收站，其实文件没了。
//
// 这里的判定是**先问后做**的前置条件：
//   - `path_can_use_recycle_bin` 回答「这个路径能不能进回收站」；
//   - `recycle_bin_unavailable_paths` 把它变成一条给前端用的命令；
//   - `delete_path_to_trash` 是最后一道闸 —— 即使前端没走确认流程，
//     这里也会拒绝把 UNC / 网络盘的文件删掉。
// ---------------------------------------------------------------------------

/// UNC 路径（`\\server\share`）无法使用回收站。
pub fn is_unc_recycle_path(path: &str) -> bool {
    let normalized = path.replace('\\', "/");
    let lower = normalized.to_ascii_lowercase();

    if has_extended_unc_prefix(&lower) {
        return true;
    }

    if lower.starts_with("//?/") || lower.starts_with("//./") {
        return false;
    }

    lower.starts_with("//") && !lower.starts_with("///")
}

fn has_extended_unc_prefix(lower: &str) -> bool {
    for prefix in ["//?/unc", "//./unc"] {
        if let Some(rest) = lower.strip_prefix(prefix) {
            return rest.is_empty() || rest.starts_with('/');
        }
    }

    false
}

/// 取盘符（`C` / `Z`）。UNC 路径没有盘符，返回 `None`。
pub fn windows_drive_letter(path: &str) -> Option<char> {
    if is_unc_recycle_path(path) {
        return None;
    }

    let normalized = path.replace('\\', "/");
    let lower = normalized.to_ascii_lowercase();
    let rest = lower
        .strip_prefix("//?/")
        .or_else(|| lower.strip_prefix("//./"))
        .unwrap_or(lower.as_str());
    let mut chars = rest.chars();
    let letter = chars.next()?;

    if !letter.is_ascii_alphabetic() || chars.next() != Some(':') {
        return None;
    }

    Some(letter.to_ascii_uppercase())
}

#[cfg(windows)]
fn windows_drive_letter_is_remote(letter: char) -> bool {
    let root = format!("{}:\\", letter.to_ascii_uppercase());
    let wide: Vec<u16> = root.encode_utf16().chain(std::iter::once(0)).collect();

    unsafe { GetDriveTypeW(PCWSTR::from_raw(wide.as_ptr())) == DRIVE_REMOTE }
}

/// 这个路径能不能进回收站。
pub fn path_can_use_recycle_bin(path: &str) -> bool {
    if is_unc_recycle_path(path) {
        return false;
    }

    #[cfg(windows)]
    if let Some(letter) = windows_drive_letter(path) {
        if windows_drive_letter_is_remote(letter) {
            return false;
        }
    }

    true
}

/// 挑出这批路径里**不能**进回收站的那些。
pub fn recycle_bin_unavailable_paths(paths: Vec<String>) -> Vec<String> {
    paths
        .into_iter()
        .filter(|path| !path_can_use_recycle_bin(path))
        .collect()
}

/// 移到回收站。路径不能进回收站时**直接报错，绝不退回永久删除**。
pub fn delete_path_to_trash(path: &Path, path_text: &str) -> Result<(), String> {
    if !path_can_use_recycle_bin(path_text) {
        return Err("Recycle Bin is not available for this location".to_string());
    }

    trash::delete(path).map_err(format_trash_error)
}

pub fn format_trash_error(error: trash::Error) -> String {
    match error {
        trash::Error::Unknown { description } => description,
        trash::Error::Os { description, .. } => description,
        #[cfg(all(
            unix,
            not(target_os = "macos"),
            not(target_os = "ios"),
            not(target_os = "android")
        ))]
        trash::Error::FileSystem { path, source } => {
            format!("{}: {}", path.display(), source)
        }
        trash::Error::TargetedRoot => "Cannot move a root folder to the trash.".to_string(),
        trash::Error::CouldNotAccess { target } => format!("Could not access: {target}"),
        trash::Error::CanonicalizePath { original } => {
            format!("Could not resolve path: {}", original.display())
        }
        trash::Error::ConvertOsString { original } => original.to_string_lossy().into_owned(),
        trash::Error::RestoreCollision { path, .. } => {
            format!(
                "Could not complete the trash operation (collision at {}).",
                path.display()
            )
        }
        trash::Error::RestoreTwins { path, .. } => {
            format!(
                "Could not complete the trash operation (duplicate item at {}).",
                path.display()
            )
        }
    }
}

#[cfg(test)]
mod path_minimize_tests {
    use super::{minimize_delete_paths, normalize_path, path_is_descendant_of};

    // FORK-MODIFICATION 2026-11-28（批次 84，上游 #659）：归一化按平台分叉。
    #[test]
    fn normalize_path_replaces_backslash_only_on_windows() {
        if cfg!(windows) {
            assert_eq!(normalize_path("C:\\dir\\file.txt"), "C:/dir/file.txt");
        } else {
            assert_eq!(normalize_path("C:\\dir\\file.txt"), "C:\\dir\\file.txt");
        }
    }

    // Windows 上不编译、不运行（`#[cfg(unix)]`）—— 本机是 Windows，这条只在 unix 上跑。
    #[cfg(unix)]
    #[test]
    fn normalize_path_keeps_backslash_on_unix() {
        assert_eq!(normalize_path("/home/user/back\\slash.txt"), "/home/user/back\\slash.txt");
        assert_eq!(normalize_path("back\\slash.txt"), "back\\slash.txt");
    }

    #[test]
    fn descendant_under_root() {
        assert!(path_is_descendant_of("/a/b", "/"));
        assert!(!path_is_descendant_of("/", "/"));
    }

    #[test]
    fn descendant_nested() {
        assert!(path_is_descendant_of("/a/b/c", "/a/b"));
        assert!(!path_is_descendant_of("/a/b", "/a/b"));
        assert!(!path_is_descendant_of("/a/b2", "/a/b"));
    }

    #[test]
    fn descendant_windows_drive_prefix() {
        assert!(path_is_descendant_of("C:/foo/bar", "C:/foo"));
        assert!(!path_is_descendant_of("C:/foobar", "C:/foo"));
    }

    #[test]
    fn minimize_drops_child_when_parent_selected() {
        let result =
            minimize_delete_paths(vec!["/project/a".to_string(), "/project/a/b".to_string()]);
        assert_eq!(result, vec!["/project/a"]);
    }

    #[test]
    fn minimize_keeps_siblings() {
        let mut result =
            minimize_delete_paths(vec!["/project/a/x".to_string(), "/project/b/y".to_string()]);
        result.sort();
        assert_eq!(result, vec!["/project/a/x", "/project/b/y"]);
    }

    #[test]
    fn minimize_dedupes() {
        let result = minimize_delete_paths(vec!["/x".to_string(), "/x".to_string()]);
        assert_eq!(result, vec!["/x"]);
    }
}

// FORK-MODIFICATION 2026-10-20：移植上游 0ae258d6 的回收站判定测试。
//
// 这个模块刻意放在 `utils.rs` 而不是 `delete_job.rs`：
// `delete_job.rs` 里带 `tauri::AppHandle` 签名，测试二进制一旦链接到它，
// 就可能把 Wry 运行时拖进 `cargo test --lib`（见 `dir_reader.rs` 顶部的说明）。
// `utils.rs` 不依赖 tauri，测试放在这里是安全的。
#[cfg(test)]
mod recycle_bin_tests {
    use super::{
        delete_path_to_trash, is_unc_recycle_path, path_can_use_recycle_bin,
        recycle_bin_unavailable_paths, windows_drive_letter,
    };
    use std::path::Path;

    #[test]
    fn unc_paths_cannot_use_the_recycle_bin() {
        let unc_paths = [
            r"\\server\share\file.txt",
            "//server/share/file.txt",
            r"\\?\UNC\server\share\file.txt",
            "//?/UNC/server/share/file.txt",
            r"\\.\UNC\server\share\file.txt",
            "//./unc/server/share/file.txt",
        ];

        for path in unc_paths {
            assert!(is_unc_recycle_path(path), "{path}");
            assert!(!path_can_use_recycle_bin(path), "{path}");
        }
    }

    #[test]
    fn local_paths_are_not_unc() {
        let local_paths = [
            r"C:\Users\file.txt",
            "C:/Users/file.txt",
            r"\\?\C:\Users\file.txt",
            "//?/C:/Users/file.txt",
            "/home/user/file.txt",
            "notes.txt",
        ];

        for path in local_paths {
            assert!(!is_unc_recycle_path(path), "{path}");
        }

        assert!(path_can_use_recycle_bin("/home/user/file.txt"));
        assert!(path_can_use_recycle_bin("notes.txt"));
    }

    #[cfg(not(windows))]
    #[test]
    fn drive_letter_paths_stay_recyclable_without_drive_type_api() {
        assert!(path_can_use_recycle_bin(r"C:\Users\file.txt"));
        assert!(path_can_use_recycle_bin("C:/Users/file.txt"));
        assert!(path_can_use_recycle_bin(r"\\?\C:\Users\file.txt"));
        assert!(path_can_use_recycle_bin("//?/C:/Users/file.txt"));
    }

    #[test]
    fn drive_letter_parser_ignores_unc_and_keeps_local_drives() {
        assert_eq!(windows_drive_letter("Z:/nas/file.txt"), Some('Z'));
        assert_eq!(windows_drive_letter(r"\\?\D:\data\file.txt"), Some('D'));
        assert_eq!(windows_drive_letter(r"\\server\share\file.txt"), None);
        assert_eq!(windows_drive_letter("/home/user/file.txt"), None);
        assert_eq!(windows_drive_letter("notes.txt"), None);
    }

    #[test]
    fn unavailable_path_list_keeps_only_unc_paths() {
        let unavailable = recycle_bin_unavailable_paths(vec![
            "/home/user/file.txt".to_string(),
            r"\\server\share\file.txt".to_string(),
            "//nas/docs/a.txt".to_string(),
            "notes.txt".to_string(),
        ]);

        assert_eq!(
            unavailable,
            vec![
                r"\\server\share\file.txt".to_string(),
                "//nas/docs/a.txt".to_string(),
            ]
        );
    }

    #[test]
    fn trash_rejects_unc_path_without_deleting() {
        let temp = tempfile::tempdir().unwrap();
        let file_path = temp.path().join("notes.txt");
        std::fs::write(&file_path, b"data").unwrap();

        let error = delete_path_to_trash(&file_path, r"\\server\share\notes.txt").unwrap_err();

        assert_eq!(error, "Recycle Bin is not available for this location");
        assert_eq!(std::fs::read(&file_path).unwrap(), b"data");
        assert!(delete_path_to_trash(
            Path::new(r"\\server\share\file.txt"),
            r"\\server\share\file.txt",
        )
        .is_err());
    }
}

// FORK-MODIFICATION 2026-11-29（批次 90，上游 #660）：原子写的测试。
//
// 「目录里只剩 1 个文件」这条断言不是摆设：临时文件（`.<name>.<pid>.<seq>.tmp`）
// 是原子写的中间产物，它没被清掉的话，恢复流程会在用户数据目录里攒垃圾，
// 而且下次启动的 `create_atomic_write_file` 序号还会继续往上撞。
#[cfg(test)]
mod atomic_write_tests {
    use super::write_file_atomically;

    #[test]
    fn atomic_file_write_replaces_existing_content() {
        let temporary_directory = tempfile::tempdir().expect("temporary directory");
        let path = temporary_directory.path().join("state.txt");
        std::fs::write(&path, b"old").expect("initial file");

        write_file_atomically(&path, b"new").expect("atomic replacement");

        assert_eq!(std::fs::read(&path).expect("replaced file"), b"new");
        assert_eq!(
            std::fs::read_dir(temporary_directory.path())
                .expect("directory listing")
                .count(),
            1
        );
    }

    #[test]
    fn atomic_file_write_creates_a_missing_file() {
        let temporary_directory = tempfile::tempdir().expect("temporary directory");
        let path = temporary_directory.path().join("fresh.json");

        write_file_atomically(&path, b"{\"a\":1}").expect("atomic creation");

        assert_eq!(std::fs::read(&path).expect("created file"), b"{\"a\":1}");
        assert_eq!(
            std::fs::read_dir(temporary_directory.path())
                .expect("directory listing")
                .count(),
            1
        );
    }
}

// FORK-MODIFICATION 2026-12-01（批次 95，上游 #656）：链接感知的存在性与删除。
//
// 要锁住的是「悬空符号链接」：链接本身还在，只是目标没了。
// `Path::exists` 会跟随链接 ⇒ 悬空链接被当成「不存在」⇒
// 「这个位置已经有人了」的判断会漏掉它，自动改名会直接把它覆盖掉。
#[cfg(test)]
mod path_entry_tests {
    use super::{path_entry_exists, remove_dir_or_file};
    use std::path::Path;

    /// 造一个指向不存在目标的符号链接；本机不允许建链接时返回 `None`。
    fn try_dangling_symlink(link: &Path) -> Option<()> {
        #[cfg(unix)]
        {
            std::os::unix::fs::symlink(link.join("gone"), link).ok()?;
            Some(())
        }
        #[cfg(windows)]
        {
            std::os::windows::fs::symlink_file(link.join("gone"), link).ok()?;
            Some(())
        }
        #[cfg(not(any(unix, windows)))]
        {
            let _ = link;
            None
        }
    }

    #[test]
    fn a_dangling_symlink_still_counts_as_an_existing_entry() {
        let temp = tempfile::tempdir().expect("temporary directory");
        let link = temp.path().join("dangling");
        let Some(()) = try_dangling_symlink(&link) else {
            eprintln!("本机不允许创建符号链接，跳过该断言");
            return;
        };

        assert!(
            path_entry_exists(&link),
            "悬空符号链接的链接本身还在，必须算存在"
        );
        assert!(
            !link.exists(),
            "Path::exists 会跟随链接 ⇒ 悬空链接被当成不存在（这正是要绕开的坑）"
        );
    }

    #[test]
    fn removing_a_dangling_symlink_only_removes_the_link() {
        let temp = tempfile::tempdir().expect("temporary directory");
        let link = temp.path().join("dangling");
        let Some(()) = try_dangling_symlink(&link) else {
            eprintln!("本机不允许创建符号链接，跳过该断言");
            return;
        };

        remove_dir_or_file(&link).expect("remove dangling symlink");

        assert!(!path_entry_exists(&link));
    }

    #[test]
    fn removing_a_directory_removes_the_whole_tree() {
        let temp = tempfile::tempdir().expect("temporary directory");
        let directory = temp.path().join("tree");
        std::fs::create_dir_all(directory.join("child")).expect("directory tree");
        std::fs::write(directory.join("child").join("file.txt"), b"data").expect("file");

        remove_dir_or_file(&directory).expect("remove directory tree");

        assert!(!path_entry_exists(&directory));
    }
}
