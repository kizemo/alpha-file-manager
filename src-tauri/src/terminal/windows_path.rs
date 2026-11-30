// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

//! Windows 上的 PATH 查找：不 spawn `where.exe`，直接扫 PATH。
//!
//! 为什么不再用 `where.exe`（2026-11-30 实测）：
//!   本机 `where.exe` 冷启动就要 1.25 s，叠加杀软扫描后单次调用常常超过 2 s，
//!   正好撞上 `COMMAND_LOOKUP_TIMEOUT = 2 s` 的硬超时 ⇒ `command_exists("cmd")`
//!   被误判成「不存在」，`terminal::custom` 的既有用例稳定失败；同一原因还会让
//!   `get_available_terminals` 逐个 spawn（wt / pwsh / cmd …）把终端列表卡住数秒。
//!
//! 语义对齐 `where`：
//!   ① 先当前目录、再按 PATH 顺序逐个目录找；
//!   ② 名字没有扩展名时，按 PATHEXT 依次补扩展名（默认 .COM/.EXE/.BAT/.CMD/.VBS/.JS/.WS/.MSC）；
//!   ③ 返回**全部**命中（`where` 也是全量输出，调用方要靠它挑首选路径）。
//!
//! 纯读文件系统，不起子进程 ⇒ 没有超时语义，也不再受杀软/冷启动影响。

use std::env;
use std::ffi::OsString;
use std::path::{Path, PathBuf};

const DEFAULT_PATHEXT: &[&str] = &[".COM", ".EXE", ".BAT", ".CMD", ".VBS", ".JS", ".WS", ".MSC"];

/// 查找名字在 PATH 上的所有命中（当前目录优先）。
pub(super) fn find_all(name: &str) -> Vec<PathBuf> {
    let trimmed = name.trim().trim_matches('"');
    if trimmed.is_empty() {
        return Vec::new();
    }

    // 带路径分隔符 ⇒ 当成路径处理，不走 PATH 搜索。
    if trimmed.contains('\\') || trimmed.contains('/') {
        let path = Path::new(trimmed);
        let mut hits = Vec::new();
        if path.is_file() {
            hits.push(path.to_path_buf());
        } else if path.extension().is_none() {
            for candidate in with_pathext_variants(path) {
                if candidate.is_file() {
                    hits.push(candidate);
                    break;
                }
            }
        }
        return hits;
    }

    let mut hits = Vec::new();
    for dir in search_directories() {
        let base = dir.join(trimmed);
        if base.is_file() {
            hits.push(base);
            continue;
        }
        if base.extension().is_none() {
            for candidate in with_pathext_variants(&base) {
                if candidate.is_file() {
                    hits.push(candidate);
                    break;
                }
            }
        }
    }
    hits
}

/// 第一个命中（`where` 的单条结果等价物）。
pub(super) fn find_first(name: &str) -> Option<PathBuf> {
    find_all(name).into_iter().next()
}

/// 当前目录 + PATH 里的全部目录（去重保序）。
fn search_directories() -> Vec<PathBuf> {
    let mut dirs: Vec<PathBuf> = Vec::new();
    if let Ok(cwd) = env::current_dir() {
        dirs.push(cwd);
    }
    if let Some(path_value) = env::var_os("PATH") {
        for entry in env::split_paths(&path_value) {
            if entry.as_os_str().is_empty() {
                continue;
            }
            if !dirs.contains(&entry) {
                dirs.push(entry);
            }
        }
    }
    dirs
}

/// PATHEXT 扩展名列表（缺省用 Windows 默认值）。
fn pathext_extensions() -> Vec<String> {
    let raw = env::var("PATHEXT").unwrap_or_default();
    let mut extensions: Vec<String> = Vec::new();
    for part in raw.split(';') {
        let trimmed = part.trim();
        if trimmed.is_empty() {
            continue;
        }
        let with_dot = if trimmed.starts_with('.') {
            trimmed.to_string()
        } else {
            format!(".{trimmed}")
        };
        extensions.push(with_dot.to_ascii_uppercase());
    }
    if extensions.is_empty() {
        return DEFAULT_PATHEXT.iter().map(|ext| ext.to_string()).collect();
    }
    extensions
}

/// 给一个没有扩展名的路径补上 PATHEXT 里的各个扩展名。
fn with_pathext_variants(base: &Path) -> Vec<PathBuf> {
    let original = base.file_name().map(|name| name.to_os_string()).unwrap_or_default();
    pathext_extensions()
        .into_iter()
        .map(|extension| {
            let mut file_name = original.clone();
            file_name.push(OsString::from(extension));
            let mut candidate = base.to_path_buf();
            candidate.set_file_name(file_name);
            candidate
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::{find_all, find_first};
    use std::path::Path;

    /// 好样本：本机 PATH 上一定有 cmd。
    #[test]
    fn finds_cmd_on_path() {
        let resolved = find_first("cmd").expect("cmd should be found on PATH");
        assert!(resolved.is_file(), "resolved path should exist: {resolved:?}");
        let name = resolved
            .file_name()
            .map(|value| value.to_string_lossy().to_ascii_lowercase())
            .unwrap_or_default();
        assert!(
            name.starts_with("cmd"),
            "expected a cmd binary, got {resolved:?}"
        );
    }

    /// 好样本：带扩展名的写法也要能命中。
    #[test]
    fn finds_cmd_with_explicit_extension() {
        assert!(find_first("cmd.exe").is_some());
    }

    /// 坏样本：不存在的程序名必须查不到（判据有鉴别力）。
    #[test]
    fn rejects_an_unknown_program_name() {
        assert!(find_first("sigma-file-manager-missing-terminal").is_none());
    }

    /// 好样本：绝对路径直接判定，不进 PATH 搜索。
    #[test]
    fn resolves_an_absolute_path() {
        let system_root = std::env::var("SystemRoot").unwrap_or_else(|_| "C:\\Windows".to_string());
        let candidate = Path::new(&system_root).join("System32").join("cmd.exe");
        if candidate.is_file() {
            let hits = find_all(candidate.to_string_lossy().as_ref());
            assert_eq!(hits.len(), 1, "absolute path should resolve to one hit");
        }
    }
}
