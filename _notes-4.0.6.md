## 4.0.6

**维护性发版：应用行为与 4.0.5 完全一致，改的是仓库这一侧的工具。**

- **新增：提交标题必须用英文** —— 新增 `verify:commit-subject-language` 门禁并接进 `npm run check`，仓库历史与暂存区里任何一条提交标题带中文就判失败。
- **新增：已发布版本的 winget 清单纳入仓库** —— 四份清单按版本存放在 `docs/winget/manifests/`，`npm run check:winget` 把包标识、版本号、下载地址与 SHA-256 逐项对照 `release/` 里真实的安装包。
- **改动：本地 winget 清单刷新到 4.0.6** —— 已按本次安装包重新核对；microsoft/winget-pkgs 上的提交（#467381）描述的仍是 4.0.5、仍在等版主审核，`winget install kizemo.AlphaFileManager` 暂不可用，请从官网或 GitHub Releases 下载。

> 本版本不包含任何功能新增、缺陷修复或行为变化；安装包内的程序与 4.0.5 相同。

---

## English

**A maintenance release: the application behaves exactly as in 4.0.5; what changed is repository tooling.**

- **Added: commit subjects must be written in English** - a new `verify:commit-subject-language` gate is part of `npm run check`; it fails if any subject in the history or in the staged commit carries Chinese text.
- **Added: the winget manifests for the shipped version are tracked in the repository** - the four manifests live under `docs/winget/manifests/` per version, and `npm run check:winget` verifies the identifier, version, download URL and SHA-256 against the installer actually in `release/`.
- **Changed: the local winget manifests are refreshed to 4.0.6** - re-checked against this release's installer. The pull request in microsoft/winget-pkgs (#467381) still describes 4.0.5 and awaits moderator review, so `winget install kizemo.AlphaFileManager` is not available yet; download from the website or GitHub Releases.

> This version contains no new feature, bug fix or behaviour change; the program inside the installer is identical to 4.0.5.
