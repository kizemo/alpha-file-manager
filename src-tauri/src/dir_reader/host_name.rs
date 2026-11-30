// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

//! FORK-MODIFICATION 2026-12-01：局域网主机的「计算机名称」解析。
//!
//! 背景：「添加网络驱动器」对话框的扫描结果原来在 IP 下面写死一行「仅主机」。
//! 现在要改成显示计算机名称（有共享时是「计算机名称\共享名」），由前端渲染。
//!
//! 取名通道（探针脚本见 `.superpowers/sdd/lan-*.ps1`）：
//!
//! | 通道 | 实测结果 | 结论 |
//! |---|---|---|
//! | NBNS / UDP 137 | 本环境被中间设备拦截：任何 IP（含死地址）都只回 2 字节，长度正好等于请求长度；`nbtstat -A` 报 Host not found | 不用 |
//! | RPC `NetServerGetInfo` | 本机返回 IP 字符串，网关 ERR53 | 不用 |
//! | DNS PTR 反查 | `192.168.1.8` → `DUNYI-PC.zenico.com`，首标签即计算机名 | **用这个** |
//! | `GetComputerNameExW(ComputerNameNetBIOS)` | 本机恒可得 `DUNYI-PC` | **本机 IP 用这个** |
//!
//! 取不到名字就返回 `None`，前端那一行不渲染 —— 不再回退成「仅主机」文案。
//!
//! 零新增 crate 依赖：`DnsQuery_A` / `DnsFree` / `GetComputerNameExW` 全部走
//! `extern "system"` 声明，沿用 `network_scan.rs` 的 wnet 先例风格。
//!
//! **原型必须照抄 Windows SDK**（`Windows Kits\10\Include\<ver>\um\windns.h`）：
//!
//! ```c
//! DNS_STATUS WINAPI DnsQuery_A(
//!     PCSTR pszName, WORD wType, DWORD Options,
//!     PVOID pExtra, PDNS_RECORD *ppQueryResults, PVOID *pReserved);
//! ```
//!
//! 第三个参数是 **`DWORD` 标志位**，不是 `DNS_QUERY_OPTIONS*` 指针 ——
//! `DNS_QUERY_OPTIONS` 那是 `DnsQueryEx` 的参数，这里用错会让被调方把指针
//! 当成标志位，查询直接失败（实测 status != 0、PTR 全部落空）。
//! 本文件因此不需要 `DNS_QUERY_OPTIONS` 结构体。

/// 非 Windows 分支的降级实现需要 `HashMap`；Windows 分支从 `platform` 重新导出。
#[cfg(not(windows))]
use std::collections::HashMap;

/// NetBIOS 计算机名最长 15 个字符。
const MAX_LABEL_LEN: usize = 15;

/// PTR 应答的 FQDN 读取上限（防御性上限，正常远小于它）。
const MAX_FQDN_LEN: usize = 255;

/// 从 PTR 应答里取计算机名：取第一个标签（`DUNYI-PC.zenico.com` → `DUNYI-PC`）。
///
/// 不像计算机名的值一律丢弃：空、超长、含非法字符，以及纯数字（`8-1-168-192`
/// 这类「把 IP 写成横线」的伪记录，以及 `192.168.1.8` 这种把 IP 原样写回的）。
fn first_label(fqdn: &str) -> Option<String> {
    let trimmed = fqdn.trim().trim_end_matches('.');
    let label = trimmed.split('.').next().unwrap_or_default().trim();

    if label.is_empty() || label.len() > MAX_LABEL_LEN {
        return None;
    }

    if !label
        .bytes()
        .all(|byte| byte.is_ascii_alphanumeric() || byte == b'-' || byte == b'_')
    {
        return None;
    }

    if !label.bytes().any(|byte| byte.is_ascii_alphabetic()) {
        return None;
    }

    Some(label.to_string())
}

#[cfg(windows)]
mod platform {
    use super::{first_label, MAX_FQDN_LEN};
    use std::collections::HashMap;
    use std::ffi::{c_char, c_void, CString};
    use std::sync::mpsc;
    use std::thread;
    use std::time::{Duration, Instant};

    /// 取名总时限。局域网 DNS 上的 PTR 反查是毫秒级，3 秒足够覆盖慢服务器；
    /// 超时就放弃（前端那一行不渲染），绝不让对话框一直转圈。
    const NAME_BUDGET: Duration = Duration::from_secs(3);

    const DNS_TYPE_PTR: u16 = 12;
    /// `DNS_QUERY_STANDARD`（`windns.h`）：普通查询，不带任何附加标志。
    const DNS_QUERY_STANDARD: u32 = 0;
    const DNS_FREE_ALL: u32 = 0;

    /// `COMPUTER_NAME_FORMAT`（`windef.h`）：
    /// `ComputerNameNetBIOS = 0`、`ComputerNameDnsHostname = 1`。
    const COMPUTER_NAME_NETBIOS: i32 = 0;
    const COMPUTER_NAME_DNS_HOSTNAME: i32 = 1;

    const MAX_COMPUTER_NAME_CHARS: usize = 64;

    /// `windns.h` 的 `DNS_PTR_DATA`：`{ PSTR pHostName; }`。
    #[repr(C)]
    #[derive(Clone, Copy)]
    struct DnsPtrData {
        p_host_name: *mut c_char,
    }

    /// `windns.h` 的 `DnsRecordData` 联合体。只用到 `PTR` 成员（在偏移 0），
    /// 但整体大小必须跟 C 侧一致（24 字节），否则结构体尾部布局会错位。
    #[repr(C)]
    #[allow(dead_code)]
    union DnsRecordData {
        type_code: u32,
        ptr: DnsPtrData,
        padding: [u8; 24],
    }

    /// `windns.h` 的 `DNS_RECORD_A`。`Data` 联合体落在偏移 32。
    #[repr(C)]
    #[allow(dead_code)]
    struct DnsRecord {
        p_next: *mut DnsRecord,
        p_name: *mut c_char,
        w_type: u16,
        w_data_length: u16,
        flags: u32,
        dw_ttl: u32,
        dw_reserved: u32,
        data: DnsRecordData,
    }

    #[link(name = "dnsapi")]
    extern "system" {
        fn DnsQuery_A(
            psz_name: *const c_char,
            w_type: u16,
            options: u32,
            p_extra: *mut c_void,
            pp_query_results: *mut *mut DnsRecord,
            p_reserved: *mut *mut c_void,
        ) -> i32;
        fn DnsFree(p_data: *mut c_void, free_type: u32);
    }

    #[link(name = "kernel32")]
    extern "system" {
        fn GetComputerNameExW(name_type: i32, buffer: *mut u16, size: *mut u32) -> i32;
        fn GetComputerNameW(buffer: *mut u16, size: *mut u32) -> i32;
    }

    /// 本机计算机名。优先 `GetComputerNameExW(ComputerNameNetBIOS)`；
    /// 它失败（工作站服务没开）时依次回退 `ComputerNameDnsHostname`、
    /// `GetComputerNameW`。
    pub fn local_computer_name() -> Option<String> {
        for name_type in [COMPUTER_NAME_NETBIOS, COMPUTER_NAME_DNS_HOSTNAME] {
            if let Some(name) = computer_name_ex(name_type) {
                return Some(name);
            }
        }

        let mut buffer = [0u16; MAX_COMPUTER_NAME_CHARS];
        let mut size: u32 = buffer.len() as u32;

        let ok = unsafe { GetComputerNameW(buffer.as_mut_ptr(), &mut size) };

        if ok != 0 {
            return decode_name(&buffer);
        }

        None
    }

    fn computer_name_ex(name_type: i32) -> Option<String> {
        let mut buffer = [0u16; MAX_COMPUTER_NAME_CHARS];
        let mut size: u32 = buffer.len() as u32;

        let ok = unsafe { GetComputerNameExW(name_type, buffer.as_mut_ptr(), &mut size) };

        if ok != 0 {
            decode_name(&buffer)
        } else {
            None
        }
    }

    fn decode_name(buffer: &[u16]) -> Option<String> {
        let end = buffer.iter().position(|value| *value == 0).unwrap_or(buffer.len());
        let name = String::from_utf16_lossy(&buffer[..end]);
        let trimmed = name.trim();

        if trimmed.is_empty() {
            None
        } else {
            Some(trimmed.to_string())
        }
    }

    /// DNS PTR 反查：`<反序 IP>.in-addr.arpa` → FQDN。
    ///
    /// **必须自己拼 `in-addr.arpa`**：把点分四段直接丢给 `DnsQuery_A` 会拿到
    /// 9003（NXDOMAIN），它不会自动做反向解析。
    pub(crate) fn reverse_query_name(ip: u32) -> Option<String> {
        let octets = [
            (ip & 0xFF) as u8,
            ((ip >> 8) & 0xFF) as u8,
            ((ip >> 16) & 0xFF) as u8,
            ((ip >> 24) & 0xFF) as u8,
        ];

        let query = CString::new(format!(
            "{}.{}.{}.{}.in-addr.arpa",
            octets[0], octets[1], octets[2], octets[3]
        ))
        .ok()?;

        let mut results: *mut DnsRecord = std::ptr::null_mut();

        let status = unsafe {
            DnsQuery_A(
                query.as_ptr(),
                DNS_TYPE_PTR,
                DNS_QUERY_STANDARD,
                std::ptr::null_mut(),
                &mut results,
                std::ptr::null_mut(),
            )
        };

        if status != 0 || results.is_null() {
            return None;
        }

        let mut found = None;
        let mut record = results;

        while !record.is_null() {
            let current = unsafe { &*record };

            if current.w_type == DNS_TYPE_PTR {
                let ptr_data = unsafe { current.data.ptr };

                if !ptr_data.p_host_name.is_null() {
                    found = unsafe { read_c_string(ptr_data.p_host_name) };
                    break;
                }
            }

            record = current.p_next;
        }

        unsafe {
            DnsFree(results as *mut c_void, DNS_FREE_ALL);
        }

        found
    }

    /// 读 C 字符串（带上限，防御性）。
    unsafe fn read_c_string(pointer: *const c_char) -> Option<String> {
        if pointer.is_null() {
            return None;
        }

        let mut length = 0usize;

        while length < MAX_FQDN_LEN {
            if unsafe { *pointer.add(length) } == 0 {
                break;
            }

            length += 1;
        }

        if length == 0 {
            return None;
        }

        let bytes = unsafe { std::slice::from_raw_parts(pointer as *const u8, length) };

        Some(String::from_utf8_lossy(bytes).into_owned())
    }

    /// 并行解析一批存活主机的计算机名称。
    ///
    /// - `local_ips`：本机自己的 IPv4（来自 `network_scan` 的网卡信息）。命中本机
    ///   就直接用 `GetComputerNameExW`，不做 DNS 反查。
    /// - 每台主机一个线程；主线程最多等 `NAME_BUDGET`，到点就用已经拿到的结果。
    pub fn resolve_host_names(hosts: &[u32], local_ips: &[u32]) -> HashMap<u32, String> {
        let mut names = HashMap::new();

        if hosts.is_empty() {
            return names;
        }

        let local_name = local_computer_name();
        let (sender, receiver) = mpsc::channel::<(u32, String)>();

        for &ip in hosts {
            let sender = sender.clone();
            let local_name = local_name.clone();
            let is_local = local_ips.contains(&ip);

            thread::spawn(move || {
                let resolved = if is_local {
                    local_name
                } else {
                    reverse_query_name(ip).and_then(|fqdn| first_label(&fqdn))
                };

                if let Some(name) = resolved {
                    let _ = sender.send((ip, name));
                }
            });
        }

        drop(sender);

        let deadline = Instant::now() + NAME_BUDGET;

        loop {
            let remaining = match deadline.checked_duration_since(Instant::now()) {
                Some(remaining) => remaining,
                None => break,
            };

            match receiver.recv_timeout(remaining) {
                Ok((ip, name)) => {
                    names.insert(ip, name);
                }
                Err(mpsc::RecvTimeoutError::Timeout) => break,
                Err(mpsc::RecvTimeoutError::Disconnected) => break,
            }
        }

        names
    }
}

#[cfg(windows)]
pub use platform::resolve_host_names;

#[cfg(not(windows))]
pub fn resolve_host_names(_hosts: &[u32], _local_ips: &[u32]) -> HashMap<u32, String> {
    HashMap::new()
}

#[cfg(test)]
mod tests {
    use super::first_label;

    #[test]
    fn first_label_takes_the_host_part() {
        assert_eq!(first_label("DUNYI-PC.zenico.com").as_deref(), Some("DUNYI-PC"));
        assert_eq!(first_label("DUNYI-PC").as_deref(), Some("DUNYI-PC"));
        assert_eq!(first_label("DUNYI-PC.zenico.com.").as_deref(), Some("DUNYI-PC"));
        assert_eq!(first_label("  DUNYI-PC.zenico.com  ").as_deref(), Some("DUNYI-PC"));
    }

    #[test]
    fn first_label_rejects_values_that_are_not_computer_names() {
        assert!(first_label("").is_none());
        assert!(first_label(".").is_none());
        assert!(first_label("192.168.1.8").is_none());
        assert!(first_label("8-1-168-192").is_none());
        assert!(first_label("1234").is_none());
        assert!(first_label("this-name-is-far-too-long").is_none());
        assert!(first_label("has space").is_none());
        // NetBIOS 名上限 15 字符：11 字符（下划线+横线）刚好通过，16 字符被拒。
        assert_eq!(first_label("u_s-dash1_x").as_deref(), Some("u_s-dash1_x"));
        assert!(first_label("us-dash_1_x234567").is_none());
    }

    #[cfg(windows)]
    mod windows_tests {
        use super::super::platform::{local_computer_name, reverse_query_name};

        #[test]
        fn local_computer_name_is_available_and_plausible() {
            let name = local_computer_name().expect("本机计算机名应当拿得到");
            println!("LOCAL_COMPUTER_NAME={name}");
            assert!(name.len() <= 15, "NetBIOS 名最长 15 个字符：{name}");
            assert!(!name.contains(' '), "计算机名里不该有空格：{name}");
        }

        /// 手动探针：好样本 = 本机 IP（局域网 DNS 有 PTR 记录），坏样本 = 没人用的地址。
        /// 要看实跑输出用 `cargo test --lib host_name -- --nocapture --include-ignored`。
        #[test]
        #[ignore]
        fn dns_ptr_probe() {
            let local_ip = local_ip_address::list_afinet_netifas().ok().and_then(|list| {
                list.into_iter().find_map(|(_, ip)| match ip {
                    std::net::IpAddr::V4(v4) => {
                        let value = u32::from(v4);

                        if (value >> 24) == 192 && (value >> 16) & 255 == 168 {
                            Some(value)
                        } else {
                            None
                        }
                    }
                    _ => None,
                })
            });

            println!("LOCAL_IP={local_ip:?}");

            if let Some(ip) = local_ip {
                println!("GOOD_SAMPLE_PTR={:?}", reverse_query_name(ip));
            }

            println!("BAD_SAMPLE_PTR={:?}", reverse_query_name(0xC0A8_01FA));
        }
    }
}
