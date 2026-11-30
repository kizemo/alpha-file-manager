// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

//! FORK-MODIFICATION 2026-11-30：「添加网络驱动器」对话框的局域网共享发现。
//!
//! 纯阻塞内核 —— 不 import 任何 `tauri`（见 `dir_reader.rs` 顶部的测试二进制红线），
//! command 层用 `spawn_blocking` 包装。
//!
//! 策略（Windows）：`GetAdaptersInfo` 取本机私有 IPv4 + 掩码 → 并发 TCP 445 探测
//! 本机所在的 /24 窗口 → 对存活主机用 `NetShareEnum` level 1 列磁盘共享 →
//! 过滤 `$` 结尾的隐藏共享与非磁盘类型。枚举失败 / 拒绝访问的主机仍保留
//! 「仅主机」条目，用户可以手填共享名与凭据。扫描**包含本机 IP**，
//! 这样本机自建的共享也能被发现。
//!
//! 刻意不走 `WNetOpenEnum` / `NetServerEnum`（Computer Browser / SMB1 通道）：
//! Windows 11 上该服务通常关闭，枚举恒为空，即使局域网里全是 SMB 服务器。
//!
//! 零新增 crate 依赖：FFI extern 声明沿用 `network_shares.rs` 的 wnet 先例风格。

use serde::Serialize;

/// 一条可添加的局域网共享。`share == None` 表示「仅主机」：
/// 445 端口存活但共享枚举失败或没有可见磁盘共享。
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct NetworkShareEntry {
    /// IPv4 字面量（不含 `\\` 前缀）。
    pub host: String,
    pub share: Option<String>,
    pub remark: Option<String>,
    /// FORK-MODIFICATION 2026-12-01：计算机名称。取不到就是 `None`，
    /// 前端据此决定「名称行」渲不渲染（不再显示「仅主机」）。
    pub host_name: Option<String>,
}

/// 解析点分十进制 IPv4 为网络字节序无关的 u32（高位在前）。
pub fn parse_ipv4(text: &str) -> Option<u32> {
    let mut parts = text.split('.');
    let mut value: u32 = 0;

    for _ in 0..4 {
        let part = parts.next()?;

        if part.is_empty() || part.len() > 3 || !part.bytes().all(|byte| byte.is_ascii_digit()) {
            return None;
        }

        let octet: u32 = part.parse().ok()?;

        if octet > 255 {
            return None;
        }

        value = (value << 8) | octet;
    }

    if parts.next().is_some() {
        return None;
    }

    Some(value)
}

pub fn format_ipv4(value: u32) -> String {
    format!(
        "{}.{}.{}.{}",
        value >> 24,
        (value >> 16) & 255,
        (value >> 8) & 255,
        value & 255
    )
}

/// RFC1918 私有网段判定（10/8、172.16/12、192.168/16）。
pub fn is_private_lan_ip(value: u32) -> bool {
    let first = value >> 24;
    let second = (value >> 16) & 255;

    first == 10
        || (first == 172 && (16..=31).contains(&second))
        || (first == 192 && second == 168)
}

/// 给定本机 IP 与掩码，返回要探测的主机地址闭区间。
///
/// - 掩码必须是连续的 1，否则返回 None；
/// - 前缀 >= 24：扫整个子网的可用主机（去掉网络号与广播地址）；
/// - 前缀 < 24（如 /16）：只扫本机 IP 所在的 /24 窗口，上限 254 台，
///   避免在大网段里无界扫描。
pub fn scan_window(ip: u32, mask: u32) -> Option<(u32, u32)> {
    if mask == 0 {
        return None;
    }

    let inverted = !mask;

    // 连续掩码取反后必为 2^k - 1 的形式。
    if inverted & inverted.wrapping_add(1) != 0 {
        return None;
    }

    let prefix = mask.leading_ones();
    let network = ip & mask;

    if prefix >= 24 {
        let broadcast = network | inverted;

        if broadcast <= network.saturating_add(1) {
            return None;
        }

        Some((network + 1, broadcast - 1))
    }
    else {
        let window_network = ip & 0xFFFF_FF00;
        Some((window_network + 1, window_network + 254))
    }
}

/// 只保留可添加的磁盘共享：非空、不以 `$` 结尾（隐藏 / 管理共享）、
/// 基础类型为 STYPE_DISKTREE（0）。`0x80000000` 是 STYPE_SPECIAL 标志位，先掩掉。
pub fn is_addable_disk_share(name: &str, share_type: u32) -> bool {
    !name.is_empty() && !name.ends_with('$') && (share_type & 0x7FFF_FFFF) == 0
}

/// 按 IP 数值 + 共享名排序并去重；「仅主机」条目（share == None）排在同主机最前。
pub fn sort_and_dedupe(entries: &mut Vec<NetworkShareEntry>) {
    entries.sort_by(|left, right| {
        let left_ip = parse_ipv4(&left.host).unwrap_or(u32::MAX);
        let right_ip = parse_ipv4(&right.host).unwrap_or(u32::MAX);

        left_ip
            .cmp(&right_ip)
            .then_with(|| left.share.cmp(&right.share))
    });
    entries.dedup_by(|left, right| left.host == right.host && left.share == right.share);
}

#[cfg(windows)]
mod windows {
    use super::{
        format_ipv4, is_addable_disk_share, is_private_lan_ip, parse_ipv4, scan_window,
        sort_and_dedupe, NetworkShareEntry,
    };
    use std::net::{IpAddr, Ipv4Addr, SocketAddr, TcpStream};
    use std::time::{Duration, Instant};

    const PROBE_TIMEOUT: Duration = Duration::from_millis(400);
    const WORKER_COUNT: usize = 64;
    const TOTAL_BUDGET: Duration = Duration::from_secs(10);
    const ERROR_BUFFER_OVERFLOW: u32 = 111;
    const ERROR_MORE_DATA: u32 = 234;
    const MAX_PREFERRED_LENGTH: u32 = 0xFFFF_FFFF;

    #[repr(C)]
    #[allow(dead_code)]
    struct IpAddrString {
        next: *mut IpAddrString,
        ip_address: [u8; 16],
        ip_mask: [u8; 16],
        context: u32,
    }

    #[repr(C)]
    #[allow(dead_code)]
    struct IpAdapterInfo {
        next: *mut IpAdapterInfo,
        combo_index: u32,
        adapter_name: [u8; 260],
        description: [u8; 132],
        address_length: u32,
        address: [u8; 8],
        index: u32,
        adapter_type: u32,
        dhcp_enabled: u32,
        current_ip_address: *mut IpAddrString,
        ip_address_list: IpAddrString,
        gateway_list: IpAddrString,
        dhcp_server: IpAddrString,
        have_wins: u32,
        primary_wins_server: IpAddrString,
        secondary_wins_server: IpAddrString,
        lease_obtained: i64,
        lease_expires: i64,
    }

    #[repr(C)]
    struct ShareInfo1 {
        netname: *mut u16,
        share_type: u32,
        remark: *mut u16,
    }

    #[link(name = "iphlpapi")]
    extern "system" {
        fn GetAdaptersInfo(adapter_info: *mut IpAdapterInfo, size_pointer: *mut u32) -> u32;
    }

    #[link(name = "netapi32")]
    extern "system" {
        fn NetShareEnum(
            server_name: *const u16,
            level: u32,
            bufptr: *mut *mut u8,
            prefmaxlen: u32,
            entriesread: *mut u32,
            totalentries: *mut u32,
            resume_handle: *mut u32,
        ) -> u32;
        fn NetApiBufferFree(buffer: *mut u8) -> u32;
    }

    fn c_string(bytes: &[u8]) -> String {
        let end = bytes.iter().position(|byte| *byte == 0).unwrap_or(bytes.len());
        String::from_utf8_lossy(&bytes[..end]).into_owned()
    }

    unsafe fn wide_string(pointer: *const u16) -> String {
        if pointer.is_null() {
            return String::new();
        }

        let mut length = 0;
        while *pointer.add(length) != 0 {
            length += 1;
        }

        String::from_utf16_lossy(std::slice::from_raw_parts(pointer, length))
    }

    /// 本机私有 IPv4 + 掩码。缓冲区按 u64 分配保证 8 字节对齐。
    fn local_subnets() -> Vec<(u32, u32)> {
        let mut subnets = Vec::new();
        let mut size: u32 = 0;

        unsafe {
            GetAdaptersInfo(std::ptr::null_mut(), &mut size);
        }

        if size == 0 {
            return subnets;
        }

        let mut buffer: Vec<u64> = vec![0; (size as usize + 7) / 8];
        let mut status = unsafe {
            GetAdaptersInfo(buffer.as_mut_ptr() as *mut IpAdapterInfo, &mut size)
        };

        if status == ERROR_BUFFER_OVERFLOW {
            buffer.resize((size as usize + 7) / 8, 0);
            status = unsafe {
                GetAdaptersInfo(buffer.as_mut_ptr() as *mut IpAdapterInfo, &mut size)
            };
        }

        if status != 0 {
            return subnets;
        }

        let mut adapter = buffer.as_mut_ptr() as *mut IpAdapterInfo;

        while !adapter.is_null() {
            unsafe {
                let info = &*adapter;
                let ip_text = c_string(&info.ip_address_list.ip_address);
                let mask_text = c_string(&info.ip_address_list.ip_mask);

                if let (Some(ip), Some(mask)) = (parse_ipv4(&ip_text), parse_ipv4(&mask_text)) {
                    if is_private_lan_ip(ip) {
                        subnets.push((ip, mask));
                    }
                }

                adapter = info.next;
            }
        }

        subnets
    }

    /// GetAdaptersInfo 失败时的回落：已有依赖 local-ip-address 列接口，掩码按 /24 假设。
    fn fallback_subnets() -> Vec<(u32, u32)> {
        let mut subnets = Vec::new();

        if let Ok(interfaces) = local_ip_address::list_afinet_netifas() {
            for (_name, ip) in interfaces {
                if let IpAddr::V4(v4) = ip {
                    let value = u32::from(v4);

                    if is_private_lan_ip(value) {
                        subnets.push((value, 0xFFFF_FF00));
                    }
                }
            }
        }

        subnets
    }

    /// 并发 TCP 445 探测：按步长把主机分摊给至多 64 个线程，总时限 10 秒。
    fn probe_hosts(hosts: &[u32]) -> Vec<u32> {
        let deadline = Instant::now() + TOTAL_BUDGET;
        let workers = WORKER_COUNT.min(hosts.len().max(1));
        let mut handles = Vec::new();

        for worker in 0..workers {
            let owned: Vec<u32> = hosts
                .iter()
                .enumerate()
                .filter(|(index, _)| index % workers == worker)
                .map(|(_, ip)| *ip)
                .collect();

            handles.push(std::thread::spawn(move || {
                let mut live = Vec::new();

                for ip in owned {
                    if Instant::now() >= deadline {
                        break;
                    }

                    let address = SocketAddr::new(IpAddr::V4(Ipv4Addr::from(ip)), 445);

                    if TcpStream::connect_timeout(&address, PROBE_TIMEOUT).is_ok() {
                        live.push(ip);
                    }
                }

                live
            }));
        }

        let mut live = Vec::new();

        for handle in handles {
            if let Ok(part) = handle.join() {
                live.extend(part);
            }
        }

        live
    }

    /// 对一台存活主机列共享。枚举失败 / 无可见磁盘共享时回落「仅主机」条目。
    fn enumerate_shares(ip: u32) -> Vec<NetworkShareEntry> {
        let host = format_ipv4(ip);
        let server: Vec<u16> = format!("\\\\{host}")
            .encode_utf16()
            .chain(std::iter::once(0))
            .collect();
        let mut entries = Vec::new();
        let mut resume: u32 = 0;

        loop {
            let mut buffer: *mut u8 = std::ptr::null_mut();
            let mut read: u32 = 0;
            let mut total: u32 = 0;
            let status = unsafe {
                NetShareEnum(
                    server.as_ptr(),
                    1,
                    &mut buffer,
                    MAX_PREFERRED_LENGTH,
                    &mut read,
                    &mut total,
                    &mut resume,
                )
            };

            if status != 0 && status != ERROR_MORE_DATA {
                unsafe {
                    if !buffer.is_null() {
                        NetApiBufferFree(buffer);
                    }
                }
                break;
            }

            if !buffer.is_null() {
                let infos = buffer as *const ShareInfo1;

                for index in 0..read as usize {
                    unsafe {
                        let info = &*infos.add(index);
                        let name = wide_string(info.netname);

                        if is_addable_disk_share(&name, info.share_type) {
                            let remark = wide_string(info.remark);
                            entries.push(NetworkShareEntry {
                                host: host.clone(),
                                share: Some(name),
                                remark: if remark.is_empty() { None } else { Some(remark) },
                                host_name: None,
                            });
                        }
                    }
                }

                unsafe {
                    NetApiBufferFree(buffer);
                }
            }

            if status != ERROR_MORE_DATA {
                break;
            }
        }

        if entries.is_empty() {
            entries.push(NetworkShareEntry {
                host,
                share: None,
                remark: None,
                host_name: None,
            });
        }

        entries
    }

    pub fn scan_network_shares() -> Vec<NetworkShareEntry> {
        let mut subnets = local_subnets();

        if subnets.is_empty() {
            subnets = fallback_subnets();
        }

        // FORK-MODIFICATION 2026-12-01：本机 IP 列表。取名时命中本机就直接用
        // `GetComputerNameExW`，不去做 DNS 反查。
        let local_ips: Vec<u32> = subnets.iter().map(|(ip, _)| *ip).collect();

        let mut hosts: Vec<u32> = Vec::new();

        for (ip, mask) in subnets {
            if let Some((start, end)) = scan_window(ip, mask) {
                for candidate in start..=end {
                    hosts.push(candidate);
                }
            }
        }

        hosts.sort_unstable();
        hosts.dedup();

        if hosts.is_empty() {
            return Vec::new();
        }

        let live = probe_hosts(&hosts);
        // FORK-MODIFICATION 2026-12-01：取计算机名（DNS PTR + 本机名）。
        // 独立一遍并行解析，总时限 3 秒，不改动已验证的扫描流程。
        let names = crate::dir_reader::host_name::resolve_host_names(&live, &local_ips);
        let mut entries = Vec::new();

        for ip in live {
            let mut host_entries = enumerate_shares(ip);
            let name = names.get(&ip).cloned();

            for entry in &mut host_entries {
                entry.host_name = name.clone();
            }

            entries.extend(host_entries);
        }

        sort_and_dedupe(&mut entries);
        entries
    }
}

#[cfg(windows)]
pub use windows::scan_network_shares;

#[cfg(not(windows))]
pub fn scan_network_shares() -> Vec<NetworkShareEntry> {
    Vec::new()
}

#[cfg(test)]
mod tests {
    use super::{
        format_ipv4, is_addable_disk_share, is_private_lan_ip, parse_ipv4, scan_window,
        sort_and_dedupe, NetworkShareEntry,
    };

    #[test]
    fn ipv4_parse_and_format_round_trip() {
        let samples = ["0.0.0.0", "192.168.1.5", "10.0.0.255", "255.255.255.255"];

        for sample in samples {
            let parsed = parse_ipv4(sample).expect("sample should parse");
            assert_eq!(format_ipv4(parsed), sample);
        }

        assert_eq!(parse_ipv4("192.168.1.5"), Some(0xC0A8_0105));
    }

    #[test]
    fn ipv4_parse_rejects_malformed_input() {
        let bad = ["", "1.2.3", "1.2.3.4.5", "256.1.1.1", "1.2.3.-1", "a.b.c.d", "1..2.3", "1.2.3.4 "];

        for sample in bad {
            assert_eq!(parse_ipv4(sample), None, "should reject {sample:?}");
        }
    }

    #[test]
    fn private_lan_ranges_are_recognized() {
        let private = ["10.0.0.1", "10.255.255.254", "172.16.0.1", "172.31.255.254", "192.168.0.1", "192.168.88.200"];
        let public = ["8.8.8.8", "127.0.0.1", "172.32.0.1", "172.15.255.254", "192.169.1.1", "169.254.1.1"];

        for sample in private {
            assert!(is_private_lan_ip(parse_ipv4(sample).unwrap()), "{sample} should be private");
        }

        for sample in public {
            assert!(!is_private_lan_ip(parse_ipv4(sample).unwrap()), "{sample} should not be private");
        }
    }

    #[test]
    fn scan_window_covers_a_24_subnet() {
        let ip = parse_ipv4("192.168.1.5").unwrap();
        let mask = parse_ipv4("255.255.255.0").unwrap();
        let (start, end) = scan_window(ip, mask).expect("/24 window should exist");

        assert_eq!(format_ipv4(start), "192.168.1.1");
        assert_eq!(format_ipv4(end), "192.168.1.254");
        assert!(start <= ip && ip <= end, "local ip must be inside the window");
    }

    #[test]
    fn scan_window_on_a_16_subnet_only_takes_the_local_24_window() {
        let ip = parse_ipv4("10.20.30.40").unwrap();
        let mask = parse_ipv4("255.255.0.0").unwrap();
        let (start, end) = scan_window(ip, mask).expect("/16 fallback window should exist");

        assert_eq!(format_ipv4(start), "10.20.30.1");
        assert_eq!(format_ipv4(end), "10.20.30.254");
    }

    #[test]
    fn scan_window_respects_a_25_subnet() {
        let ip = parse_ipv4("192.168.5.130").unwrap();
        let mask = parse_ipv4("255.255.255.128").unwrap();
        let (start, end) = scan_window(ip, mask).expect("/25 window should exist");

        assert_eq!(format_ipv4(start), "192.168.5.129");
        assert_eq!(format_ipv4(end), "192.168.5.254");
    }

    #[test]
    fn scan_window_rejects_bad_masks_and_hostless_subnets() {
        let ip = parse_ipv4("192.168.1.5").unwrap();

        assert_eq!(scan_window(ip, 0), None);
        assert_eq!(scan_window(ip, parse_ipv4("255.255.0.255").unwrap()), None);
        assert_eq!(scan_window(ip, parse_ipv4("255.255.255.255").unwrap()), None);
        assert_eq!(scan_window(ip, parse_ipv4("255.255.255.254").unwrap()), None);
    }

    #[test]
    fn hidden_and_non_disk_shares_are_filtered() {
        assert!(is_addable_disk_share("Public", 0));
        assert!(is_addable_disk_share("资料", 0x8000_0000));
        assert!(!is_addable_disk_share("C$", 0x8000_0000));
        assert!(!is_addable_disk_share("ADMIN$", 0x8000_0000));
        assert!(!is_addable_disk_share("IPC$", 3));
        assert!(!is_addable_disk_share("printer", 1));
        assert!(!is_addable_disk_share("", 0));
    }

    #[test]
    fn entries_sort_by_ip_then_share_and_dedupe() {
        let entry = |host: &str, share: Option<&str>| NetworkShareEntry {
            host: host.to_string(),
            share: share.map(str::to_string),
            remark: None,
            host_name: None,
        };
        let mut entries = vec![
            entry("192.168.1.10", Some("docs")),
            entry("192.168.1.2", Some("public")),
            entry("192.168.1.10", None),
            entry("192.168.1.2", Some("public")),
            entry("192.168.1.10", Some("docs")),
        ];

        sort_and_dedupe(&mut entries);

        let rendered: Vec<(String, Option<String>)> = entries
            .into_iter()
            .map(|item| (item.host, item.share))
            .collect();

        assert_eq!(
            rendered,
            vec![
                ("192.168.1.2".to_string(), Some("public".to_string())),
                ("192.168.1.10".to_string(), None),
                ("192.168.1.10".to_string(), Some("docs".to_string())),
            ]
        );
    }
}