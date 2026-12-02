// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root.

// 远程分类内部的「网盘 / 远程连接」两分区判定（用户 2026-11-08）。
//
// **单拎成一个模块，是因为有两个消费方**：`connections-section.vue` 用它决定
// 列表与表单落在哪个标签，`index.vue` 用它决定「信任的主机」要不要挂载。
// 两份口径各写一遍的话，以后把 `isNetdiskProtocol` 扩到别的网盘协议时，
// 只改一处就会出现「连接在网盘标签下，信任的主机却在远程连接标签下」这种错位。
//
// 判定口径固定在 `isNetdiskProtocol`（认 `baidu_pan`、`quark_pan` 与 `aliyun_pan`）。
// 以后再接新的网盘协议，把判定扩进去，上下游分区自动跟上。
//
// FORK-MODIFICATION 2026-12-02：分区从两个变成三个 ——
// 新增的 `network`（网络驱动器）**不是协议的分区**，它是「映射成盘符的局域网共享」，
// 不走连接表。所以下面两个判定函数**永远不会**返回它；
// 分区类型本身定义在 store 里（见 `RemoteSection` 的说明）。

import { isNetdiskProtocol } from '@/types/remote';
import type { RemoteConnection, RemoteProtocol } from '@/types/remote';
import type { RemoteSection } from '@/stores/storage/remote-connections';

/**
 * 远程分类的分区类型（2026-12-02 起是三个：`netdisk` / `remote` / `network`）。
 *
 * **类型的定义在 store 里** —— 「待处理的分区请求」本来就住在那儿，
 * 这里原样再导出给界面用，避免两处各写一份字面量联合体、以后悄悄漂掉。
 *
 * 这是 `import type`：**编译期就被抹掉**，运行期不会把 store 拖进
 * 这个纯工具模块的模块图（它的设计前提就是「纯工具、不引 Pinia」）。
 */
export type { RemoteSection };

/**
 * **协议分区**类型：`netdisk` / `remote` 两个。
 *
 * 与 `RemoteSection` 的区别：`network`（网络驱动器）是「映射成盘符的局域网共享」，
 * 不走连接表，也就没有协议可言 —— 下面两个判定函数永远不会把它判出来。
 * 返回类型收窄到这两个，消费方（比如连接表单的 `variant`）拿到的仍然是
 * 「协议分区」，不会看到第三个标签的存在。
 */
export type RemoteProtocolSection = Exclude<RemoteSection, 'network'>;

export function sectionOfProtocol(protocol: RemoteProtocol): RemoteProtocolSection {
  return isNetdiskProtocol(protocol) ? 'netdisk' : 'remote';
}

export function sectionOfConnection(connection: RemoteConnection): RemoteProtocolSection {
  return sectionOfProtocol(connection.protocol);
}
