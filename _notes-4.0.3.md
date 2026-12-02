## 4.0.3

**修复：点了「升级」没反应，现在会明说发生了什么**

- 以前点「升级」「下载更新」或「打开发布页」，只要系统没能打开目标链接，界面就一点动静都没有 —— 看上去像按钮坏了。现在失败时会把原因直接显示出来。
- 应用此前只允许打开 GitHub 上的链接，站点地址（发布页、更新说明）会被系统拦下，链接因此打不开。现在站点地址也加进了允许清单。
- 下载与校验原来分散在多处，其中一处的失败会被悄悄吞掉。现在收拢到一条路径上：任何一步失败都会给提示，不再无声结束。

**新增：下载页显示累计下载次数**

- 站点下载页在下载按钮旁显示「已下载 N 次」，数字来自站点自己记的计数（起点是 GitHub Release 的累计下载次数）。

---

## English

**Fixed: the update button now tells you what went wrong**

- Clicking "Update", "Download update" or "Open release page" used to produce no visible reaction whenever the system could not open the target link, which looked like a dead button. The reason is now shown on screen.
- The app only allowed opening links on GitHub, so links to the release site (release page, changelog) were blocked by the system and could not open. The site address is now allowed too.
- The download and the checksum check used to be spread over several places, and a failure in one of them was swallowed silently. They now live on a single path: any failure reports itself instead of ending without a word.

**Added: the download page shows the download count**

- The release download page now shows "Downloaded N times" next to the download button. The number comes from a counter kept by the site itself, starting from the cumulative download count of the GitHub releases.
