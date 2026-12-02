## 4.0.1

**新增：添加网络驱动器时自动扫描局域网共享**

- 打开「添加网络驱动器」对话框（SMB）即自动扫描本机所在局域网，列出可访问的共享文件夹（含备注）。
- 点击扫描结果即可自动填写服务器地址与共享路径，挂载名与盘符照旧自动推导。
- 隐藏管理共享（`$` 结尾）与非磁盘共享不显示；共享枚举失败时仍保留主机条目。
- 扫描在后台进行、有总时限，不阻塞界面；提供重新扫描按钮与空态提示。

**修复：自动分配盘符时，挂载成功后现在总能找到盘符**

- 盘符选「自动」时，挂载成功却偶发报「挂载成功，但在已映射的驱动器里找不到」：传给系统查询的盘符参数少了字符串结束符，导致越界读取、结果随内存状态时灵时不灵。现已正确构造参数，挂载成功后每次都能如实报出盘符。

---

## English

**Added: the network drive dialog finds LAN shares by itself**

- Opening the "Add network drive" dialog (SMB) now scans the local network and lists reachable shared folders, with remarks.
- Clicking a result auto-fills the server address and share path; mount name and drive letter are derived as before.
- Hidden administrative shares (`$` suffix) and non-disk shares are excluded; hosts are still listed when share enumeration fails.
- The scan runs in the background with a time budget and never blocks the UI; a rescan button and an empty state are provided.

**Fixed: an auto-assigned drive letter is now always found after a successful mount**

- With the drive letter on "auto", a successful mount could occasionally be reported as "mounted, but the drive cannot be found": the drive-letter parameter passed to the system query was missing its string terminator and read past its own buffer, so the answer depended on adjacent memory. The parameter is now built correctly, and the drive letter is reported every time.
