// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

use std::fs;
use std::io::{self, Read};
use std::path::Path;

enum ArchiveFormat {
    Zip,
    TarXz,
    TarGz,
}

fn detect_archive_format(url: &str) -> Option<ArchiveFormat> {
    let lower = url.to_lowercase();
    if lower.ends_with(".zip") {
        Some(ArchiveFormat::Zip)
    } else if lower.ends_with(".tar.xz") || lower.ends_with(".txz") {
        Some(ArchiveFormat::TarXz)
    } else if lower.ends_with(".tar.gz") || lower.ends_with(".tgz") {
        Some(ArchiveFormat::TarGz)
    } else {
        None
    }
}

fn extract_tar_from_reader<R: Read>(reader: R, dest_dir: &Path) -> Result<(), String> {
    let mut archive_bytes = Vec::new();
    let mut buf_reader = io::BufReader::new(reader);
    buf_reader
        .read_to_end(&mut archive_bytes)
        .map_err(|error| format!("Failed to read tar stream: {}", error))?;

    // FORK-MODIFICATION 2026-11-28（批次 84，上游 #658）：根目录由**全部**条目共同决定。
    // 旧逻辑「遇到第一个嵌套条目就 break」⇒ 多顶层 tar 会被拍平。
    let mut entry_paths = Vec::new();
    {
        let cursor = io::Cursor::new(&archive_bytes);
        let mut archive = tar::Archive::new(cursor);
        for entry_result in archive
            .entries()
            .map_err(|error| format!("Failed to read tar entries: {}", error))?
        {
            let entry =
                entry_result.map_err(|error| format!("Failed to read tar entry: {}", error))?;
            let path = entry
                .path()
                .map_err(|error| format!("Failed to read tar entry path: {}", error))?
                .to_path_buf();
            if !crate::archive::is_safe_archive_relative_path(&path) {
                return Err("Tar contains unsafe path entry".to_string());
            }
            let entry_type = entry.header().entry_type();
            if entry_type.is_dir() || entry_type.is_file() {
                entry_paths.push((path, entry_type.is_dir()));
            }
        }
    }
    let root_dir = crate::archive::shared_root_directory(entry_paths);

    let cursor = io::Cursor::new(&archive_bytes);
    let mut archive = tar::Archive::new(cursor);
    for entry_result in archive
        .entries()
        .map_err(|error| format!("Failed to read tar entries: {}", error))?
    {
        let mut entry =
            entry_result.map_err(|error| format!("Failed to read tar entry: {}", error))?;
        let path = entry
            .path()
            .map_err(|error| format!("Failed to read tar entry path: {}", error))?
            .to_path_buf();
        if !crate::archive::is_safe_archive_relative_path(&path) {
            return Err("Tar contains unsafe path entry".to_string());
        }

        let relative_path = if let Some(root) = &root_dir {
            path.strip_prefix(root).unwrap_or(&path).to_path_buf()
        } else {
            path.clone()
        };

        if relative_path.as_os_str().is_empty() {
            continue;
        }

        let outpath = dest_dir.join(&relative_path);
        if !outpath.starts_with(dest_dir) {
            return Err("Tar extraction blocked due to unsafe output path".to_string());
        }

        let entry_type = entry.header().entry_type();
        if entry_type.is_dir() {
            fs::create_dir_all(&outpath)
                .map_err(|error| format!("Failed to create directory: {}", error))?;
        } else if entry_type.is_file() {
            if let Some(parent) = outpath.parent() {
                if !parent.exists() {
                    fs::create_dir_all(parent)
                        .map_err(|error| format!("Failed to create parent directory: {}", error))?;
                }
            }
            let entry_mode = entry.header().mode().ok();
            let mut outfile = fs::File::create(&outpath)
                .map_err(|error| format!("Failed to create file: {}", error))?;
            io::copy(&mut entry, &mut outfile)
                .map_err(|error| format!("Failed to extract file: {}", error))?;

            #[cfg(unix)]
            {
                use std::os::unix::fs::PermissionsExt;
                if let Some(mode) = entry_mode {
                    fs::set_permissions(&outpath, fs::Permissions::from_mode(mode))
                        .map_err(|error| format!("Failed to set file permissions: {}", error))?;
                }
            }
            #[cfg(not(unix))]
            let _ = entry_mode;
        }
    }

    Ok(())
}

pub fn extract_archive(
    archive_path: &Path,
    dest_dir: &Path,
    download_url: &str,
) -> Result<(), String> {
    let format = detect_archive_format(download_url)
        .ok_or_else(|| format!("Unsupported archive format for URL: {}", download_url))?;

    match format {
        ArchiveFormat::Zip => {
            crate::archive::extract_zip_to_directory(archive_path, dest_dir, None, None)
        }
        ArchiveFormat::TarXz => {
            let file = fs::File::open(archive_path)
                .map_err(|error| format!("Failed to open tar.xz file: {}", error))?;
            let decoder = xz2::read::XzDecoder::new(file);
            extract_tar_from_reader(decoder, dest_dir)
        }
        ArchiveFormat::TarGz => {
            let file = fs::File::open(archive_path)
                .map_err(|error| format!("Failed to open tar.gz file: {}", error))?;
            let decoder = flate2::read::GzDecoder::new(file);
            extract_tar_from_reader(decoder, dest_dir)
        }
    }
}

// FORK-MODIFICATION 2026-11-28（批次 84，上游 #658）：tar 侧的同形用例。
#[cfg(test)]
mod tests {
    use super::*;

    fn build_tar_with_files(entry_names: &[&str]) -> Vec<u8> {
        let mut builder = tar::Builder::new(Vec::new());
        for entry_name in entry_names {
            let data = entry_name.as_bytes();
            let mut header = tar::Header::new_gnu();
            header.set_path(entry_name).unwrap();
            header.set_size(data.len() as u64);
            header.set_mode(0o644);
            header.set_entry_type(tar::EntryType::Regular);
            header.set_cksum();
            builder.append(&header, &data[..]).unwrap();
        }
        builder.into_inner().unwrap()
    }

    #[test]
    fn tar_extraction_keeps_folders_when_archive_has_several_top_level_items() {
        let temp = tempfile::tempdir().unwrap();
        let archive_bytes = build_tar_with_files(&["README.md", "src/main.rs", "docs/guide.md"]);

        let extract_dir = temp.path().join("extract");
        extract_tar_from_reader(io::Cursor::new(archive_bytes), &extract_dir).unwrap();

        assert!(extract_dir.join("README.md").is_file());
        assert!(extract_dir.join("src").join("main.rs").is_file());
        assert!(extract_dir.join("docs").join("guide.md").is_file());
        assert!(!extract_dir.join("main.rs").exists());
    }

    #[test]
    fn tar_extraction_strips_single_shared_root_folder() {
        let temp = tempfile::tempdir().unwrap();
        let archive_bytes = build_tar_with_files(&["project/README.md", "project/src/main.rs"]);

        let extract_dir = temp.path().join("extract");
        extract_tar_from_reader(io::Cursor::new(archive_bytes), &extract_dir).unwrap();

        assert!(extract_dir.join("README.md").is_file());
        assert!(extract_dir.join("src").join("main.rs").is_file());
        assert!(!extract_dir.join("project").exists());
    }
}
