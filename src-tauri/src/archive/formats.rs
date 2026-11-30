// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// FORK-MODIFICATION 2026-11-30（缺陷三：rar 等非 zip 压缩文件缺少「解压到」右键子菜单）。
//
// **统一压缩格式入口**。原实现只有 `extract_zip_to_directory_with_sink` 一个出口，
// 前端也只对 `.zip` 显示「解压到」子菜单 —— 用户拿 `.rar` 右键时压根看不到入口。
//
// 这一层负责：认格式 → 选解码器 → 解到目标目录，并把进度/取消透传给作业层。
//
// 路径安全沿用既有规则：条目相对路径不得含 `..`、不得是绝对路径
// （`is_safe_archive_relative_path`），解出来的目标必须落在目标目录里。

use std::fs;
use std::io::Read;
use std::path::{Path, PathBuf};

use super::encoding::ArchiveCheckResult;
use super::extract::{
    copy_with_periodic_cancel, extract_zip_to_directory_with_sink, is_safe_archive_relative_path,
    shared_root_directory,
};
use super::jobs::{
    ProgressSink, ARCHIVE_ERROR_OUTPUT_ALREADY_EXISTS, ARCHIVE_ERROR_WRONG_PASSWORD,
};

/// 支持解压的压缩格式。
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ArchiveFormat {
    Zip,
    Tar,
    TarGz,
    TarBz2,
    TarXz,
    Gz,
    Bz2,
    Xz,
    SevenZ,
    Rar,
}

impl ArchiveFormat {
    /// 按文件名（扩展名链）认格式。认不出来返回 `None`。
    pub fn from_path(path: &Path) -> Option<Self> {
        let name = path.file_name()?.to_string_lossy().to_ascii_lowercase();

        // 先判长后缀，避免 `.tar.gz` 被当成普通 `.gz`。
        if name.ends_with(".tar.gz") || name.ends_with(".tgz") {
            return Some(Self::TarGz);
        }
        if name.ends_with(".tar.bz2") || name.ends_with(".tbz2") || name.ends_with(".tbz") {
            return Some(Self::TarBz2);
        }
        if name.ends_with(".tar.xz") || name.ends_with(".txz") {
            return Some(Self::TarXz);
        }
        if name.ends_with(".tar") {
            return Some(Self::Tar);
        }
        if name.ends_with(".zip") {
            return Some(Self::Zip);
        }
        if name.ends_with(".7z") {
            return Some(Self::SevenZ);
        }
        if name.ends_with(".rar") {
            return Some(Self::Rar);
        }
        if name.ends_with(".gz") {
            return Some(Self::Gz);
        }
        if name.ends_with(".bz2") {
            return Some(Self::Bz2);
        }
        if name.ends_with(".xz") {
            return Some(Self::Xz);
        }

        None
    }

    /// 这个格式能不能带密码。
    pub fn supports_password(&self) -> bool {
        matches!(self, Self::Zip | Self::SevenZ | Self::Rar)
    }
}

/// 打开压缩包文件。
fn open_archive_file(path: &Path) -> Result<fs::File, String> {
    fs::File::open(path).map_err(|error| format!("Failed to open archive: {}", error))
}

/// 解压到目标目录（统一入口）。
///
/// `password` 只有 zip / 7z / rar 认；`encoding`（条目名编码）只有 zip 认。
pub fn extract_archive_to_directory_with_sink(
    archive_path: &Path,
    dest_dir: &Path,
    password: Option<&[u8]>,
    encoding: Option<&str>,
    sink: Option<&ProgressSink>,
) -> Result<(), String> {
    let format = ArchiveFormat::from_path(archive_path)
        .ok_or_else(|| format!("Unsupported archive format: {}", archive_path.display()))?;

    fs::create_dir_all(dest_dir)
        .map_err(|error| format!("Failed to create destination: {}", error))?;

    match format {
        ArchiveFormat::Zip => {
            extract_zip_to_directory_with_sink(archive_path, dest_dir, password, encoding, sink)
        }
        ArchiveFormat::Tar => extract_plain_tar_to_directory_with_sink(archive_path, dest_dir, sink),
        ArchiveFormat::TarGz => {
            let decoder = flate2::read::GzDecoder::new(open_archive_file(archive_path)?);
            extract_tar_to_directory_with_sink(decoder, dest_dir, sink)
        }
        ArchiveFormat::TarBz2 => {
            let decoder = bzip2::read::BzDecoder::new(open_archive_file(archive_path)?);
            extract_tar_to_directory_with_sink(decoder, dest_dir, sink)
        }
        ArchiveFormat::TarXz => {
            let decoder = xz2::read::XzDecoder::new(open_archive_file(archive_path)?);
            extract_tar_to_directory_with_sink(decoder, dest_dir, sink)
        }
        ArchiveFormat::Gz => {
            let decoder = flate2::read::GzDecoder::new(open_archive_file(archive_path)?);
            extract_single_file_to_directory(archive_path, dest_dir, decoder, sink)
        }
        ArchiveFormat::Bz2 => {
            let decoder = bzip2::read::BzDecoder::new(open_archive_file(archive_path)?);
            extract_single_file_to_directory(archive_path, dest_dir, decoder, sink)
        }
        ArchiveFormat::Xz => {
            let decoder = xz2::read::XzDecoder::new(open_archive_file(archive_path)?);
            extract_single_file_to_directory(archive_path, dest_dir, decoder, sink)
        }
        ArchiveFormat::SevenZ => {
            extract_sevenz_to_directory_with_sink(archive_path, dest_dir, password, sink)
        }
        ArchiveFormat::Rar => extract_rar_to_directory_with_sink(archive_path, dest_dir, password, sink),
    }
}

/// 解开**未压缩**的 tar：文件可 seek，所以先数一遍条目总数，进度能给真百分比。
fn extract_plain_tar_to_directory_with_sink(
    archive_path: &Path,
    dest_dir: &Path,
    sink: Option<&ProgressSink>,
) -> Result<(), String> {
    let mut counting = tar::Archive::new(open_archive_file(archive_path)?);
    let total = counting
        .entries()
        .map_err(|error| format!("Failed to read tar archive: {}", error))?
        .count()
        .max(1) as u32;

    let archive = tar::Archive::new(open_archive_file(archive_path)?);
    extract_tar_entries_to_directory(archive, dest_dir, sink, Some(total))
}

/// 解开 tar（可能被 gzip / bzip2 / xz 包着）。
///
/// 压缩过的 tar 是流，解不开第二遍 ⇒ 不知道条目总数，进度按已处理条目数估算。
fn extract_tar_to_directory_with_sink<R: Read>(
    reader: R,
    dest_dir: &Path,
    sink: Option<&ProgressSink>,
) -> Result<(), String> {
    let archive = tar::Archive::new(reader);
    extract_tar_entries_to_directory(archive, dest_dir, sink, None)
}

/// tar 条目逐个落到目标目录。
fn extract_tar_entries_to_directory<R: Read>(
    mut archive: tar::Archive<R>,
    dest_dir: &Path,
    sink: Option<&ProgressSink>,
    total: Option<u32>,
) -> Result<(), String> {
    archive.set_preserve_permissions(true);
    archive.set_overwrite(true);

    let entries = archive
        .entries()
        .map_err(|error| format!("Failed to read tar archive: {}", error))?;

    let mut index: u32 = 0;

    for entry in entries {
        let mut entry = entry.map_err(|error| format!("Failed to read tar entry: {}", error))?;

        if let Some(progress_sink) = sink {
            progress_sink.check_cancelled()?;
        }

        let relative = entry
            .path()
            .map_err(|error| format!("Failed to read tar entry path: {}", error))?
            .into_owned();

        if !is_safe_archive_relative_path(&relative) {
            return Err("Archive contains unsafe path entry".to_string());
        }

        index += 1;

        let detail = relative.to_string_lossy().to_string();

        // 先把目标条目的父目录建出来。
        //
        // tar 档里不一定带「目录条目」：只有 `nested/hello.txt` 这一个文件条目时，
        // `tar` crate 的 unpack 会直接 `File::create(out/nested/hello.txt)`，
        // 而 `out/nested` 还不存在 ⇒ 失败。资源管理器 / 7-Zip 都是「按需建目录」。
        let destination = dest_dir.join(&relative);

        if let Some(parent) = destination.parent() {
            fs::create_dir_all(parent).map_err(|error| {
                format!(
                    "Failed to create directory for tar entry {}: {}",
                    detail, error
                )
            })?;
        }

        if let Some(progress_sink) = sink {
            let percent = match total {
                Some(total) => (index * 100 / total).min(100),
                // 不知道总数：按条目数给个保守的进度，别假装知道。
                None => ((index as u64 * 100) / 1000).min(99) as u32,
            };

            progress_sink.report(percent, detail.clone());
        }

        // FORK-MODIFICATION 2026-11-30：必须用 `unpack_in`（解到**根目录**），
        // 不能用 `unpack` —— 后者把参数当成**目标文件路径**，
        // 于是它去创建 `out` 这个目录本身当文件，直接失败：
        // "failed to unpack 'nested/hello.txt' into '...\\out'"。
        entry
            .unpack_in(dest_dir)
            .map_err(|error| format!("Failed to extract tar entry {}: {}", detail, error))?;
    }

    if let Some(progress_sink) = sink {
        progress_sink.report(100, String::new());
    }

    Ok(())
}

/// 解开**单文件**压缩（`.gz` / `.bz2` / `.xz`）：产物是「去掉压缩后缀的同名文件」。
fn extract_single_file_to_directory<R: Read>(
    archive_path: &Path,
    dest_dir: &Path,
    mut reader: R,
    sink: Option<&ProgressSink>,
) -> Result<(), String> {
    let stem = archive_path
        .file_stem()
        .ok_or_else(|| "Invalid archive name".to_string())?;
    let out_path = dest_dir.join(stem);

    if out_path.exists() {
        return Err(ARCHIVE_ERROR_OUTPUT_ALREADY_EXISTS.to_string());
    }

    let mut outfile = fs::File::create(&out_path)
        .map_err(|error| format!("Failed to create file: {}", error))?;

    match copy_with_periodic_cancel(&mut reader, &mut outfile, sink) {
        Ok(()) => Ok(()),
        Err(message) => {
            let _ = fs::remove_file(&out_path);

            if message == super::jobs::ARCHIVE_JOB_CANCELLED {
                return Err(message);
            }

            Err(message)
        }
    }
}

/// 7z 解压（`sevenz-rust2`）。
fn extract_sevenz_to_directory_with_sink(
    archive_path: &Path,
    dest_dir: &Path,
    password: Option<&[u8]>,
    sink: Option<&ProgressSink>,
) -> Result<(), String> {
    sevenz_extract::extract_to_directory(archive_path, dest_dir, password, sink)
}

/// rar 解压（`unrar-rs`）。
fn extract_rar_to_directory_with_sink(
    archive_path: &Path,
    dest_dir: &Path,
    password: Option<&[u8]>,
    sink: Option<&ProgressSink>,
) -> Result<(), String> {
    rar_extract::extract_to_directory(archive_path, dest_dir, password, sink)
}

/// 7z 的单独实现：crate API 与 zip 差别太大，单独一个文件更清楚。
///
/// 走 `ArchiveReader::for_each_entries` 而不是 `sevenz_rust2::decompress_file`：
/// 只有前者能逐条目上报进度、响应取消，以及按本项目 zip 的口径剥掉
/// 「所有条目共享的那一层顶层目录」。
pub mod sevenz_extract {
    use super::*;
    use std::borrow::Cow;
    use sevenz_rust2::{ArchiveReader, Password};

    pub fn extract_to_directory(
        archive_path: &Path,
        dest_dir: &Path,
        password: Option<&[u8]>,
        sink: Option<&ProgressSink>,
    ) -> Result<(), String> {
        let password = match password {
            Some(bytes) => Password::from(
                std::str::from_utf8(bytes)
                    .map_err(|_| "Archive password is not valid UTF-8".to_string())?,
            ),
            None => Password::empty(),
        };

        let mut reader = ArchiveReader::open(archive_path, password)
            .map_err(|error| format!("Failed to open 7z archive: {}", error))?;

        // 条目清单先取全：剥共享根目录要**看全部条目**才能决定，
        // 而 for_each_entries 是流式的、一遍只给一个条目。
        let entry_paths: Vec<(PathBuf, bool)> = reader
            .archive()
            .files
            .iter()
            .map(|entry| (PathBuf::from(&entry.name), entry.is_directory))
            .collect();

        for (path, _) in &entry_paths {
            if !is_safe_archive_relative_path(path) {
                return Err("7z archive contains unsafe path entry".to_string());
            }
        }

        let root_dir = shared_root_directory(entry_paths);
        let total_entries = reader.archive().files.len().max(1) as u32;

        let canonical_dest_dir = dest_dir
            .canonicalize()
            .map_err(|error| format!("Failed to resolve destination: {}", error))?;

        let mut processed: u32 = 0;

        reader
            .for_each_entries(|entry, entry_reader| {
                if let Some(progress_sink) = sink {
                    progress_sink
                        .check_cancelled()
                        .map_err(|message| sevenz_rust2::Error::Other(Cow::Owned(message)))?;
                }

                let entry_path = PathBuf::from(&entry.name);

                let relative_path = match &root_dir {
                    Some(root) => entry_path
                        .strip_prefix(root)
                        .unwrap_or(&entry_path)
                        .to_path_buf(),
                    None => entry_path.clone(),
                };

                if relative_path.as_os_str().is_empty() {
                    return Ok(true);
                }

                let out_path = dest_dir.join(&relative_path);

                if !out_path.starts_with(dest_dir) {
                    return Err(sevenz_rust2::Error::Other(Cow::Borrowed(
                        "7z extraction blocked due to unsafe output path",
                    )));
                }

                if entry.is_directory {
                    fs::create_dir_all(&out_path).map_err(|error| {
                        sevenz_rust2::Error::Other(Cow::Owned(format!(
                            "Failed to create directory: {}",
                            error
                        )))
                    })?;
                } else {
                    if let Some(parent) = out_path.parent() {
                        fs::create_dir_all(parent).map_err(|error| {
                            sevenz_rust2::Error::Other(Cow::Owned(format!(
                                "Failed to create parent directory: {}",
                                error
                            )))
                        })?;
                    }

                    let mut file = fs::File::create(&out_path).map_err(|error| {
                        sevenz_rust2::Error::Other(Cow::Owned(format!(
                            "Failed to create file: {}",
                            error
                        )))
                    })?;

                    std::io::copy(entry_reader, &mut file).map_err(|error| {
                        sevenz_rust2::Error::Other(Cow::Owned(format!(
                            "Failed to extract 7z entry {}: {}",
                            entry.name, error
                        )))
                    })?;
                }

                // 落地之后再确认一次父目录还在目标目录里 ——
                // `..` 之类的名字光靠 starts_with 拦不住。
                if let Some(parent) = out_path.parent() {
                    let resolved_parent = parent.canonicalize().map_err(|error| {
                        sevenz_rust2::Error::Other(Cow::Owned(format!(
                            "Failed to resolve output path: {}",
                            error
                        )))
                    })?;

                    if !resolved_parent.starts_with(&canonical_dest_dir) {
                        return Err(sevenz_rust2::Error::Other(Cow::Borrowed(
                            "7z extraction blocked due to unsafe output path",
                        )));
                    }
                }

                processed += 1;

                if let Some(progress_sink) = sink {
                    let percent = (processed * 100 / total_entries).min(100);
                    progress_sink.report(percent, entry.name.clone());
                }

                Ok(true)
            })
            .map_err(|error| format!("Failed to extract 7z archive: {}", error))?;

        if let Some(progress_sink) = sink {
            progress_sink.report(100, String::new());
        }

        Ok(())
    }
}

/// rar 的单独实现：`unrar-rs` 的条目 API 与 zip 差别太大，单独一个文件更清楚。
pub mod rar_extract {
    use super::*;
    use unrar_rs::{ExtractOptions, RarArchive};

    pub fn extract_to_directory(
        archive_path: &Path,
        dest_dir: &Path,
        password: Option<&[u8]>,
        sink: Option<&ProgressSink>,
    ) -> Result<(), String> {
        let password_text = match password {
            Some(bytes) => Some(
                std::str::from_utf8(bytes)
                    .map_err(|_| "Archive password is not valid UTF-8".to_string())?,
            ),
            None => None,
        };

        let file = fs::File::open(archive_path)
            .map_err(|error| format!("Failed to open rar archive: {}", error))?;

        let mut archive = match password_text {
            Some(text) => RarArchive::open_with_password(file, text),
            None => RarArchive::open(file),
        }
        .map_err(|error| map_rar_error(error))?;

        let mut options = ExtractOptions::default();
        options.verify = true;
        options.restore_owners = false;
        options.password = password_text.map(|text| text.to_string());

        // 条目清单先取全（借用 archive 的名字先复制成 owned，
        // 后面的解压要拿 &mut archive）。`member_info` 返回 None 的是
        // 服务记录之类的非文件条目 —— 直接跳过。
        let member_count = archive.member_names().len();
        let mut entries: Vec<(usize, String, bool)> = Vec::with_capacity(member_count);

        for index in 0..member_count {
            if let Some(info) = archive.member_info(index) {
                entries.push((index, info.name.clone(), info.is_directory));
            }
        }

        let entry_paths: Vec<(PathBuf, bool)> = entries
            .iter()
            .map(|(_, name, is_directory)| (PathBuf::from(name), *is_directory))
            .collect();

        for (path, _) in &entry_paths {
            if !is_safe_archive_relative_path(path) {
                return Err("rar archive contains unsafe path entry".to_string());
            }
        }

        let root_dir = shared_root_directory(entry_paths);
        let total_entries = entries.len().max(1) as u32;

        for (position, (archive_index, name, is_directory)) in entries.iter().enumerate() {
            if let Some(progress_sink) = sink {
                progress_sink.check_cancelled()?;
            }

            let entry_path = PathBuf::from(name);

            let relative_path = match &root_dir {
                Some(root) => entry_path
                    .strip_prefix(root)
                    .unwrap_or(&entry_path)
                    .to_path_buf(),
                None => entry_path.clone(),
            };

            if relative_path.as_os_str().is_empty() {
                continue;
            }

            let out_path = dest_dir.join(&relative_path);

            if !out_path.starts_with(dest_dir) {
                return Err("rar extraction blocked due to unsafe output path".to_string());
            }

            if *is_directory {
                if out_path.exists() {
                    let metadata = fs::symlink_metadata(&out_path)
                        .map_err(|error| format!("Failed to inspect output path: {}", error))?;

                    if !metadata.is_dir() {
                        return Err(ARCHIVE_ERROR_OUTPUT_ALREADY_EXISTS.to_string());
                    }
                } else {
                    fs::create_dir_all(&out_path)
                        .map_err(|error| format!("Failed to create directory: {}", error))?;
                }
            } else {
                if let Some(parent) = out_path.parent() {
                    if !parent.exists() {
                        fs::create_dir_all(parent)
                            .map_err(|error| format!("Failed to create parent directory: {}", error))?;
                    }
                }

                archive
                    .extract_member_to_file(*archive_index, &options, None, &out_path)
                    .map_err(|error| map_rar_error(error))?;
            }

            if let Some(progress_sink) = sink {
                let percent = ((position as u32 + 1) * 100 / total_entries).min(100);
                progress_sink.report(percent, name.clone());
            }
        }

        if let Some(progress_sink) = sink {
            progress_sink.report(100, String::new());
        }

        Ok(())
    }

    /// rar 的错误码映射：密码相关的要能触发前端的「密码错误，请重输」。
    fn map_rar_error(error: unrar_rs::RarError) -> String {
        use unrar_rs::RarError;

        match error {
            RarError::InvalidPassword
            | RarError::WrongPassword { .. }
            | RarError::EncryptedArchive
            | RarError::EncryptedMember { .. } => ARCHIVE_ERROR_WRONG_PASSWORD.to_string(),
            other => format!("Failed to extract rar archive: {}", other),
        }
    }
}

/// 检查压缩包：只认 zip 的那套「条目名编码 / 是否加密」在别的格式上没有意义。
///
/// 非 zip 格式这里返回「未加密、无编码问题」；真正要解的时候才会遇到密码。
pub fn check_non_zip_archive(_archive_path: &Path) -> Result<ArchiveCheckResult, String> {
    Ok(ArchiveCheckResult {
        encrypted: false,
        encoding_undetermined: false,
        detected_encoding: None,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    use std::io::Write;
    use std::path::PathBuf;

    fn temp_dir() -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "afm-formats-{}-{}",
            std::process::id(),
            archive_format_test_counter()
        ));

        fs::create_dir_all(&dir).unwrap();
        dir
    }

    fn archive_format_test_counter() -> u64 {
        use std::sync::atomic::{AtomicU64, Ordering};
        static COUNTER: AtomicU64 = AtomicU64::new(0);

        COUNTER.fetch_add(1, Ordering::Relaxed)
    }

    #[test]
    fn detects_archive_formats_by_extension() {
        let cases: Vec<(&str, ArchiveFormat)> = vec![
            ("a.zip", ArchiveFormat::Zip),
            ("a.tar", ArchiveFormat::Tar),
            ("a.tar.gz", ArchiveFormat::TarGz),
            ("a.tgz", ArchiveFormat::TarGz),
            ("a.tar.bz2", ArchiveFormat::TarBz2),
            ("a.tbz2", ArchiveFormat::TarBz2),
            ("a.tar.xz", ArchiveFormat::TarXz),
            ("a.txz", ArchiveFormat::TarXz),
            ("a.gz", ArchiveFormat::Gz),
            ("a.bz2", ArchiveFormat::Bz2),
            ("a.xz", ArchiveFormat::Xz),
            ("a.7z", ArchiveFormat::SevenZ),
            ("a.rar", ArchiveFormat::Rar),
            ("A.RAR", ArchiveFormat::Rar),
            ("a.7Z", ArchiveFormat::SevenZ),
        ];

        for (name, expected) in cases {
            let detected = ArchiveFormat::from_path(Path::new(name));

            assert_eq!(detected, Some(expected), "wrong format for {}", name);
        }

        assert_eq!(ArchiveFormat::from_path(Path::new("a.txt")), None);
    }

    #[test]
    fn extracts_plain_tar_into_destination() {
        let dir = temp_dir();
        let archive_path = dir.join("bundle.tar");

        {
            let file = fs::File::create(&archive_path).unwrap();
            let mut builder = tar::Builder::new(file);
            let payload = b"hello tar";

            let mut header = tar::Header::new_gnu();
            header.set_size(payload.len() as u64);
            header.set_mode(0o644);
            header.set_cksum();

            builder
                .append_data(&mut header, "nested/hello.txt", &payload[..])
                .unwrap();
            builder.finish().unwrap();
        }

        let dest = dir.join("out");
        extract_archive_to_directory_with_sink(&archive_path, &dest, None, None, None).unwrap();

        assert_eq!(
            fs::read(dest.join("nested").join("hello.txt")).unwrap(),
            b"hello tar"
        );

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn extracts_gzip_single_file_into_destination() {
        let dir = temp_dir();
        let archive_path = dir.join("note.txt.gz");

        {
            let file = fs::File::create(&archive_path).unwrap();
            let mut encoder = flate2::write::GzEncoder::new(file, flate2::Compression::default());
            encoder.write_all(b"plain text").unwrap();
            encoder.finish().unwrap();
        }

        let dest = dir.join("out");
        extract_archive_to_directory_with_sink(&archive_path, &dest, None, None, None).unwrap();

        assert_eq!(fs::read(dest.join("note.txt")).unwrap(), b"plain text");

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn extracts_tar_gz_into_destination() {
        let dir = temp_dir();
        let archive_path = dir.join("bundle.tar.gz");

        {
            let file = fs::File::create(&archive_path).unwrap();
            let encoder = flate2::write::GzEncoder::new(file, flate2::Compression::default());
            let mut builder = tar::Builder::new(encoder);
            let payload = b"compressed tar";

            let mut header = tar::Header::new_gnu();
            header.set_size(payload.len() as u64);
            header.set_mode(0o644);
            header.set_cksum();

            builder
                .append_data(&mut header, "deep/file.bin", &payload[..])
                .unwrap();
            builder.finish().unwrap();
        }

        let dest = dir.join("out");
        extract_archive_to_directory_with_sink(&archive_path, &dest, None, None, None).unwrap();

        assert_eq!(
            fs::read(dest.join("deep").join("file.bin")).unwrap(),
            b"compressed tar"
        );

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn rejects_archive_with_unsupported_extension() {
        let dir = temp_dir();
        let archive_path = dir.join("plain.txt");

        fs::write(&archive_path, b"not an archive").unwrap();

        let error = extract_archive_to_directory_with_sink(
            &archive_path,
            &dir.join("out"),
            None,
            None,
            None,
        )
        .unwrap_err();

        assert!(error.contains("Unsupported archive format"));

        let _ = fs::remove_dir_all(&dir);
    }

    // ---------------------------------------------------------------------
    // 7z / rar 的真档夹具
    //
    // 本机没有 rar 打包器（7-Zip 只能解不能建 rar），所以 rar 夹具是
    // **手工拼出来的 RAR5 二进制**：结构参照 unrar-rs 自己的测试构造器
    // （tests/integration.rs::build_stored_rar5_archive）。7z 夹具用
    // sevenz-rust2 自带的 writer 生成 —— 两条路都要是真档，不是假桩。
    // ---------------------------------------------------------------------

    /// 自造 7z 夹具（真 7z 文件）。
    fn build_7z_fixture(archive_path: &Path, entries: &[(&str, &[u8])]) {
        let mut writer = sevenz_rust2::ArchiveWriter::create(archive_path).unwrap();

        for (name, content) in entries {
            writer
                .push_archive_entry(sevenz_rust2::ArchiveEntry::new_file(name), Some(*content))
                .unwrap();
        }

        writer.finish().unwrap();
    }

    /// RAR5 的变长整数编码。
    fn encode_vint(mut value: u64) -> Vec<u8> {
        let mut result = Vec::new();

        loop {
            let mut byte = (value & 0x7F) as u8;
            value >>= 7;

            if value != 0 {
                byte |= 0x80;
            }

            result.push(byte);

            if value == 0 {
                break;
            }
        }

        result
    }

    /// CRC-32/ISO-HDLC（RAR 头与数据用的就是它）。
    fn crc32_ieee(bytes: &[u8]) -> u32 {
        let mut crc = 0xFFFF_FFFFu32;

        for &byte in bytes {
            crc ^= byte as u32;

            for _ in 0..8 {
                let mask = (crc & 1).wrapping_neg();
                crc = (crc >> 1) ^ (0xEDB8_8320 & mask);
            }
        }

        !crc
    }

    /// RAR5 通用头：type + flags + type_body，外面套 CRC32 与头长度。
    fn build_rar5_header(header_type: u64, common_flags: u64, type_body: &[u8]) -> Vec<u8> {
        let mut body = Vec::new();
        body.extend_from_slice(&encode_vint(header_type));
        body.extend_from_slice(&encode_vint(common_flags));
        body.extend_from_slice(type_body);

        let header_size_bytes = encode_vint(body.len() as u64);

        let mut crc_input = Vec::with_capacity(header_size_bytes.len() + body.len());
        crc_input.extend_from_slice(&header_size_bytes);
        crc_input.extend_from_slice(&body);

        let mut result = Vec::new();
        result.extend_from_slice(&crc32_ieee(&crc_input).to_le_bytes());
        result.extend_from_slice(&header_size_bytes);
        result.extend_from_slice(&body);
        result
    }

    /// RAR5 文件头（type 2）：store 方法、不压缩、带 CRC32 校验。
    fn build_rar5_file_header(name: &str, content: &[u8]) -> Vec<u8> {
        let mut type_body = Vec::new();
        type_body.extend_from_slice(&encode_vint(0x0004)); // file_flags: CRC32_PRESENT
        type_body.extend_from_slice(&encode_vint(content.len() as u64)); // unpacked_size
        type_body.extend_from_slice(&encode_vint(0x20)); // attributes: archive 位
        type_body.extend_from_slice(&crc32_ieee(content).to_le_bytes());
        type_body.extend_from_slice(&encode_vint(0)); // compression info: version 0 / store
        type_body.extend_from_slice(&encode_vint(0)); // host_os: Windows
        type_body.extend_from_slice(&encode_vint(name.len() as u64));
        type_body.extend_from_slice(name.as_bytes());

        let mut body = Vec::new();
        body.extend_from_slice(&encode_vint(2)); // header type = File
        body.extend_from_slice(&encode_vint(0x0002)); // common flags: DATA_AREA present
        body.extend_from_slice(&encode_vint(content.len() as u64)); // data area size
        body.extend_from_slice(&type_body);

        let header_size_bytes = encode_vint(body.len() as u64);

        let mut crc_input = Vec::new();
        crc_input.extend_from_slice(&header_size_bytes);
        crc_input.extend_from_slice(&body);

        let mut result = Vec::new();
        result.extend_from_slice(&crc32_ieee(&crc_input).to_le_bytes());
        result.extend_from_slice(&header_size_bytes);
        result.extend_from_slice(&body);
        result
    }

    /// 自造 RAR5 夹具（真 RAR5 文件）：签名 + 主头 + 各文件头/数据 + 结束头。
    fn build_rar5_fixture(entries: &[(&str, &[u8])]) -> Vec<u8> {
        let mut archive = Vec::new();

        // RAR5 签名
        archive.extend_from_slice(&[0x52, 0x61, 0x72, 0x21, 0x1A, 0x07, 0x01, 0x00]);
        // 主头（type 1）：archive_flags = 0
        archive.extend_from_slice(&build_rar5_header(1, 0, &encode_vint(0)));

        for (name, content) in entries {
            archive.extend_from_slice(&build_rar5_file_header(name, content));
            archive.extend_from_slice(content);
        }

        // 结束头（type 5）：end_flags = 0
        archive.extend_from_slice(&build_rar5_header(5, 0, &encode_vint(0)));

        archive
    }

    #[test]
    fn extracts_7z_into_destination() {
        let dir = temp_dir();
        let archive_path = dir.join("bundle.7z");

        build_7z_fixture(
            &archive_path,
            &[
                ("hello.txt", &b"sevenz payload"[..]),
                ("nested/deep.txt", &b"deep payload"[..]),
            ],
        );

        let dest = dir.join("out");
        extract_archive_to_directory_with_sink(&archive_path, &dest, None, None, None).unwrap();

        assert_eq!(
            fs::read(dest.join("hello.txt")).unwrap(),
            b"sevenz payload",
            "7z top-level file missing or wrong"
        );
        assert_eq!(
            fs::read(dest.join("nested").join("deep.txt")).unwrap(),
            b"deep payload",
            "7z nested file missing or wrong"
        );

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn extracts_rar_into_destination() {
        let dir = temp_dir();
        let archive_path = dir.join("bundle.rar");

        let bytes = build_rar5_fixture(&[
            ("hello.txt", &b"rar payload"[..]),
            ("nested/deep.txt", &b"deep payload"[..]),
        ]);

        fs::write(&archive_path, &bytes).unwrap();

        let dest = dir.join("out");
        extract_archive_to_directory_with_sink(&archive_path, &dest, None, None, None).unwrap();

        assert_eq!(
            fs::read(dest.join("hello.txt")).unwrap(),
            b"rar payload",
            "rar top-level file missing or wrong"
        );
        assert_eq!(
            fs::read(dest.join("nested").join("deep.txt")).unwrap(),
            b"deep payload",
            "rar nested file missing or wrong"
        );

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn rar_entry_with_unsafe_path_never_escapes_destination() {
        let dir = temp_dir();
        let archive_path = dir.join("evil.rar");

        let bytes = build_rar5_fixture(&[("../evil.txt", &b"pwn"[..])]);
        fs::write(&archive_path, &bytes).unwrap();

        let dest = dir.join("out");
        let result = extract_archive_to_directory_with_sink(&archive_path, &dest, None, None, None);

        // 两种合法结局：直接拒绝，或者被规范化后落在 dest 里。
        // 不可接受的是写到 dest 外面去。
        if let Err(message) = &result {
            assert!(
                message.contains("unsafe path"),
                "unexpected error: {}",
                message
            );
        }

        assert!(
            !dir.join("evil.txt").exists(),
            "rar entry escaped the destination directory"
        );

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn rejects_file_that_is_not_a_rar_archive() {
        let dir = temp_dir();
        let archive_path = dir.join("fake.rar");

        fs::write(&archive_path, b"not a rar archive at all").unwrap();

        let error = extract_archive_to_directory_with_sink(
            &archive_path,
            &dir.join("out"),
            None,
            None,
            None,
        )
        .unwrap_err();

        assert!(
            error.contains("RAR archive"),
            "unexpected error: {}",
            error
        );

        let _ = fs::remove_dir_all(&dir);
    }
}
