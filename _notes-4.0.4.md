## 4.0.4

**新增：「位置」页的个人文件夹用上了和侧栏一样的图标**

- 导航器「位置」页底部的「个人文件」分区里，首页、桌面、下载、文档、图片、视频、音乐以前全是同一个通用文件夹图标，分不出谁是谁。
- 原因是位置页的图标是按路径和扩展名判出来的，而个人文件夹都是磁盘上的真实目录。现在这些文件夹用上它们在侧栏和主页里的那个图标，自己指定过图标的则沿用那个图标。

**新增：「位置」页的个人文件夹可以就地自定义**

- 在「位置」页右击某个个人文件夹，现在会弹出和侧栏「个人资料」面板里同一个编辑弹窗：名称、指向的文件夹、图标都能在这里改，也可以在这里把这个个人文件夹删掉。
- 改的是全局生效的那一份，侧栏和主页跟着一起变。

**修复：个人资料菜单里的「设置指向」现在点得到了**

- 左侧栏「个人资料」的悬停面板里，右键点某个条目会弹出一个菜单，其中一项是「设置指向」。以前鼠标往菜单那边一移，悬停面板就自己关掉了，菜单跟着一起消失，那个菜单项根本点不到。
- 原因是这个右键菜单是单独画在桌面上的另一块内容，并不在悬停面板里面；鼠标一离开面板，面板就判定指针走了并顺手收起。现在菜单开着的时候面板会保持展开，菜单一关，面板照常收起。

---

## English

**Added: the personal folders on the Locations page now carry the same icons as the sidebar**

- The personal files section at the bottom of the navigator's Locations page showed home, desktop, downloads, documents, pictures, videos and music with the same generic folder icon, so there was no telling them apart.
- The reason: the icons on that page were worked out from the path and the file extension, and the personal folders are real folders on disk. Each of them now brings the icon it has in the sidebar and on the start page, and a folder you gave an icon of your own keeps that icon.

**Added: personal folders on the Locations page can be customised**

- Right-clicking a personal folder on the Locations page now opens the same editing dialog the sidebar's personal profile panel uses: the name, the folder it points at and the icon can all be changed there, and the personal folder can also be removed from there.
- The change is the one the whole app sees - the sidebar and the start page follow along.

**Fixed: "set target" in the personal profile menu can be clicked again**

- The personal profile panel in the left sidebar opens on hover. Right-clicking an entry in it opens a small menu whose entry is "set target". Moving the pointer towards that menu used to close the panel, and the menu went down with it before the entry could be reached.
- The reason: the right-click menu is a separate piece of the desktop rather than something inside the hover panel, so the pointer leaving the panel counted as leaving it for good. The panel now holds on for as long as its own menu is open, and closes as soon as the menu is done.
