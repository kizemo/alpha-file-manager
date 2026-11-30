// SPDX-License-Identifier: GPL-3.0-or-later
// GNU General Public License v3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// FORK-MODIFICATION 2026-11-30（缺陷二：删除内部文件 / 子目录较多的目录，
// 比 Windows 资源管理器慢很多）。
//
// 目录枚举器：**一次目录读**就把「名字 + 属性 + 大小」全拿到。
//
// 为什么不用 `std::fs::read_dir`：它在 Windows 上底层就是 FindFirstFileExW，
// 返回的 `WIN32_FIND_DATAW` 里**本来就带着文件大小和属性**，但 std 只把
// `file_type()` 露出来 —— 要大小就得再 `symlink_metadata` 一次。于是
// 「统计一棵树」的成本从「每目录一次读」变成「每文件一次读」。
//
// 实测（用户机器 2026-11-29 的应用日志，`delete job 489b3ad6`）：
//
//   scan finished in 28.8492686s: items=86473 files=78824 directories=7649
//   finished in 70.7398592s: deleted_items=86473 freed_bytes=4638080126
//
// 86,473 个条目的树：预扫描单独吃掉 28.85 秒（占整次删除的 41%）；而且每个
// 文件在扫描里被 stat 1 次、在删除阶段又被 stat 2 次 —— 全树 25.9 万次 stat，
// 其中 17.3 万次是纯冗余。这棵树只有 7,649 个目录：换成枚举器之后，预扫描
// 要做的读次数从 86,473 次降到 7,649 次。
//
// 资源管理器只走一遍目录（一次枚举 + 一次删除），所以它明显更快。

use std::ffi::OsString;
use std::path::Path;

/// 目录枚举拿到的**一个**条目。
#[derive(Debug, Clone)]
pub struct DirectoryEntryInfo {
    /// 条目名（不含父目录部分）。
    pub file_name: OsString,
    /// 条目本身是不是目录（目录联接 / 指向目录的符号链接也算）。
    pub is_directory: bool,
    /// 条目是不是重解析点（符号链接、目录联接、挂载点……）。
    pub is_reparse_point: bool,
    /// 条目自身的大小（字节）。目录与重解析点的这个值没有意义。
    pub size: u64,
}

impl DirectoryEntryInfo {
    /// 「真目录」：是目录，而且**不是**重解析点。
    ///
    /// 为什么把重解析点排除在外：`std::fs::symlink_metadata` 把**目录联接**
    /// （junction）报告成「是目录」（对联接 `is_symlink()` 返回 false），
    /// 于是老实现会**跟着联接钻进目标目录** —— 删一个联接等于删掉目标目录里的
    /// 内容；联接指回祖先时还会无限递归。资源管理器的做法是：删联接只删联接
    /// 本身。这里对齐资源管理器。
    pub fn is_real_directory(&self) -> bool {
        self.is_directory && !self.is_reparse_point
    }
}

/// 读一个目录的**全部**条目。
///
/// 语义与 `std::fs::read_dir` 一致，但额外带上大小与重解析点标记，且 Windows 上
/// 不为每个条目单独 stat 一次。
pub fn read_directory_entries(path: &Path) -> std::io::Result<Vec<DirectoryEntryInfo>> {
    platform::read_directory_entries(path)
}

#[cfg(windows)]
mod platform {
    use super::*;
    use std::os::windows::ffi::{OsStrExt, OsStringExt};
    use windows::core::PCWSTR;
    use windows::Win32::Storage::FileSystem::{
        FindClose, FindFirstFileW, FindNextFileW, WIN32_FIND_DATAW,
    };

    /// `FILE_ATTRIBUTE_DIRECTORY`（`windows` crate 里是 newtype，这里只取数值，
    /// 免得为了一个常量去依赖它的类型形态）。
    const ATTRIBUTE_DIRECTORY: u32 = 0x10;
    /// `FILE_ATTRIBUTE_REPARSE_POINT`。
    const ATTRIBUTE_REPARSE_POINT: u32 = 0x400;

    /// `ERROR_FILE_NOT_FOUND`：FindFirstFileW 在**空目录**上返回它。
    const ERROR_FILE_NOT_FOUND: u32 = 2;
    /// `ERROR_NO_MORE_FILES`：FindNextFileW 的正常结束信号。
    const ERROR_NO_MORE_FILES: u32 = 18;

    /// 把目录路径变成 FindFirstFileW 用的枚举模式（`...\*`）。
    ///
    /// 长路径：先套 `\\?\` 前缀，否则超过 MAX_PATH（260）的目录直接枚举失败。
    fn enumerate_pattern(path: &Path) -> Vec<u16> {
        let mut wide: Vec<u16> = match crate::utils::extended_length_path(path) {
            Some(extended) => extended.encode_utf16().collect(),
            None => path.as_os_str().encode_wide().collect(),
        };

        while matches!(wide.last(), Some(value) if *value == u16::from(b'\\') || *value == u16::from(b'/'))
        {
            wide.pop();
        }

        wide.push(u16::from(b'\\'));
        wide.push(u16::from(b'*'));
        wide.push(0);
        wide
    }

    /// 从 HRESULT 里取回 Win32 错误码。
    ///
    /// `HRESULT_FROM_WIN32` 形式的错误，低 16 位就是 Win32 错误码。
    fn win32_error_code(error: &windows::core::Error) -> u32 {
        (error.code().0 as u32) & 0xFFFF
    }

    /// 取 `WIN32_FIND_DATAW.cFileName` 里的**真实名字**（截掉 NUL 及其后的定长填充）。
    ///
    /// ⚠️ 不能直接 `OsString::from_wide(&data.cFileName)`：`cFileName` 是**定长 260**
    /// 的数组，名字后面全是 0 填充，而 `from_wide` 不会在第一个 NUL 处收尾 ——
    /// 于是 "." 会变成 ".\0\0\0…"，跟字面量 "." 比不相等，**过滤失效**。
    /// 后果：扫描把 "." 与 ".." 当成真条目，递归进 "." → 无限递归 → 栈溢出。
    fn file_name_from_find_data(data: &WIN32_FIND_DATAW) -> OsString {
        let raw = &data.cFileName;
        let end = raw.iter().position(|unit| *unit == 0).unwrap_or(raw.len());

        OsString::from_wide(&raw[..end])
    }

    pub fn read_directory_entries(path: &Path) -> std::io::Result<Vec<DirectoryEntryInfo>> {
        let pattern = enumerate_pattern(path);
        let mut data = WIN32_FIND_DATAW::default();

        let handle = match unsafe { FindFirstFileW(PCWSTR(pattern.as_ptr()), &mut data) } {
            Ok(handle) => handle,
            Err(error) => {
                let code = win32_error_code(&error);

                // 空目录：FindFirstFileW 报「文件未找到」—— 那是「没有条目」，
                // 不是失败。老实现（read_dir）在这里返回空迭代器。
                if code == ERROR_FILE_NOT_FOUND {
                    return Ok(Vec::new());
                }

                // `win32_error_code` 取的是 HRESULT 的低 16 位，必落在 i32 范围内。
                return Err(std::io::Error::from_raw_os_error(code as i32));
            }
        };

        let mut entries: Vec<DirectoryEntryInfo> = Vec::new();
        let mut failure: Option<u32> = None;

        loop {
            let name = file_name_from_find_data(&data);

            if name != OsString::from(".") && name != OsString::from("..") {
                entries.push(DirectoryEntryInfo {
                    file_name: name,
                    is_directory: data.dwFileAttributes & ATTRIBUTE_DIRECTORY != 0,
                    is_reparse_point: data.dwFileAttributes & ATTRIBUTE_REPARSE_POINT != 0,
                    size: ((data.nFileSizeHigh as u64) << 32) | data.nFileSizeLow as u64,
                });
            }

            match unsafe { FindNextFileW(handle, &mut data) } {
                Ok(()) => continue,
                Err(next_error) => {
                    let code = win32_error_code(&next_error);

                    if code != ERROR_NO_MORE_FILES {
                        failure = Some(code);
                    }

                    break;
                }
            }
        }

        let _ = unsafe { FindClose(handle) };

        match failure {
            Some(code) => Err(std::io::Error::from_raw_os_error(code as i32)),
            None => Ok(entries),
        }
    }
}

#[cfg(not(windows))]
mod platform {
    use super::*;
    use std::fs;

    pub fn read_directory_entries(path: &Path) -> std::io::Result<Vec<DirectoryEntryInfo>> {
        let mut entries = Vec::new();

        for child in fs::read_dir(path)? {
            let child = child?;
            let metadata = fs::symlink_metadata(child.path())?;

            entries.push(DirectoryEntryInfo {
                file_name: child.file_name(),
                is_directory: metadata.is_dir(),
                is_reparse_point: metadata.file_type().is_symlink(),
                size: metadata.len(),
            });
        }

        Ok(entries)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    #[test]
    fn enumerates_files_and_directories_with_sizes() {
        let temp = tempfile::tempdir().unwrap();
        fs::write(temp.path().join("a.txt"), b"hello").unwrap();
        fs::write(temp.path().join("b.bin"), vec![0u8; 3000]).unwrap();
        fs::create_dir(temp.path().join("nested")).unwrap();

        let entries = read_directory_entries(temp.path()).unwrap();
        assert_eq!(entries.len(), 3);

        let by_name = |name: &str| {
            entries
                .iter()
                .find(|entry| entry.file_name == std::ffi::OsStr::new(name))
                .unwrap_or_else(|| panic!("missing entry {}", name))
                .clone()
        };

        let a = by_name("a.txt");
        assert!(!a.is_directory);
        assert!(!a.is_reparse_point);
        assert_eq!(a.size, 5);

        let b = by_name("b.bin");
        assert_eq!(b.size, 3000);

        let nested = by_name("nested");
        assert!(nested.is_directory);
        assert!(nested.is_real_directory());
    }

    #[test]
    fn empty_directory_yields_no_entries() {
        let temp = tempfile::tempdir().unwrap();
        let entries = read_directory_entries(temp.path()).unwrap();
        assert!(entries.is_empty());
    }

    #[test]
    fn missing_directory_is_an_error() {
        let temp = tempfile::tempdir().unwrap();
        let missing = temp.path().join("nope");
        assert!(read_directory_entries(&missing).is_err());
    }

    #[test]
    fn long_directory_path_is_enumerable() {
        // 长路径：枚举模式必须带 `\\?\` 前缀，否则超过 MAX_PATH 就失败。
        let temp = tempfile::tempdir().unwrap();
        let mut deep = temp.path().to_path_buf();

        for _ in 0..12 {
            deep = deep.join("directory_name_long_enough_to_push_the_total_path_length");
        }

        fs::create_dir_all(&deep).unwrap();
        fs::write(deep.join("leaf.txt"), b"x").unwrap();

        let entries = read_directory_entries(&deep).unwrap();
        assert_eq!(entries.len(), 1);
        assert_eq!(entries[0].file_name, std::ffi::OsStr::new("leaf.txt"));
    }
}
