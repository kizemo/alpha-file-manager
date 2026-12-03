## 4.0.6

**维护性发版：应用行为与 4.0.5 完全一致，改的是发布这一侧。**

- **修复：GitHub 发行版可能停在草稿状态** —— 发布脚本此前不显式给标题、也不清草稿标记，下载页可能已指向新版本而 GitHub 还没真正发布。现在一律显式写标题、立即发布，并回读草稿状态 / 名称 / 发布时间，任一不符即判失败。
- **改动：下载渠道的发布说明改为英文** —— 与其余英文文档一致，英文读者不再撞上整段中文。
- **改动：发版前核对版本一致性** —— 包清单、更新日志、winget 清单三处版本号必须一致，且更新日志必须有本次版本的条目，否则发版中止。
- **改动：winget 清单随版本刷新** —— 已按已发布安装包重新核对地址 / 大小 / 校验和并通过 winget 清单校验；提交仍在 microsoft/winget-pkgs 排队审核，`winget install kizemo.AlphaFileManager` 暂不可用，请从官网或 GitHub Releases 下载。

> 本版本不包含任何功能新增、缺陷修复或行为变化；安装包内的程序与 4.0.5 相同。

---

## English

**A maintenance release: the application behaves exactly as in 4.0.5; what changed is the publishing side.**

- **Fixed: a GitHub release could stay a draft** - publishing now sets the title explicitly, publishes immediately and reads back draft state / name / publish time; any mismatch fails the run.
- **Changed: release notes on the download channels are English** - consistent with the rest of the English documentation.
- **Changed: version consistency is checked before publishing** - package manifest, update history and winget manifest must agree, and the update history must carry an entry for the shipped version.
- **Changed: the winget manifest is refreshed with the release** - re-checked against the published installer and passing winget validation; the submission is still under review upstream, so `winget install kizemo.AlphaFileManager` is not available yet. Download from the website or GitHub Releases.

> This version contains no new feature, bug fix or behaviour change; the program inside the installer is identical to 4.0.5.
