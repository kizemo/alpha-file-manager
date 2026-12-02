<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!-- FORK-MODIFICATION: 2026-10-31 —— 排序控件（拖拽手柄 + 上移 / 下移）。

     收藏分类与收藏条目两处都要能排序，所以抽成一个共用组件：
     两条交互路径（拖拽、上下按钮）落在**同一个组件**上，
     不会出现「分类能拖、条目只能按钮」这种半截实现。

     手柄用 HTML5 drag & drop：仪表盘收藏是多列 grid，指针事件那套
     （components/sortable-list）只比 Y 轴行中点，横向跨列会算错；
     HTML5 每张卡片各自是 drop target，不需要任何几何推算。

     FORK-MODIFICATION: 2026-12-03 —— 手柄改成**指针事件**。

     原来那套 HTML5 拖放在 Windows 上根本不成立：Tauri 默认在 WebView2 上
     装原生 OLE 拖放处理器（`dragDropEnabled` 默认 true），它在事件到达页面前
     就把拖放吃掉 —— `dragstart` 会触发，`dragover` / `drop` / `dragleave`
     永远不来，于是「拖动排序」既没有落点指示也落不下去。
     外部文件拖入（资源管理器 → 窗口）依赖的正是 Tauri 的原生事件、不能关掉，
     所以只能把页面内的排序改成 pointer 事件，由上层跟踪 pointermove / pointerup。

     组件本身只负责「手柄被按下」这一件事：把 PointerEvent 交给上层，
     拖拽过程（阈值、落点判定、松手落定）都在上层，与既有的
     `components/sortable-list` 同一套手感。 -->

<script setup lang="ts">
import { ArrowDownIcon, ArrowUpIcon, GripVerticalIcon } from '@lucide/vue';

withDefaults(defineProps<{
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  /** 拖拽对象的标识（收藏路径或分类 id）。 */
  dragKey: string;
  /** 拖拽手柄的无障碍名称。 */
  dragLabel: string;
  moveUpLabel: string;
  moveDownLabel: string;
}>(), {
  canMoveUp: false,
  canMoveDown: false,
});

const emit = defineEmits<{
  'move-up': [];
  'move-down': [];
  /** FORK-MODIFICATION: 2026-12-03 —— 手柄被按下，把事件交给上层做指针拖拽。 */
  'drag-start': [event: PointerEvent];
}>();

function handleGripClick(event: MouseEvent) {
  // 手柄不是操作入口：点它不应该把收藏条目打开（卡片整体是个 button）。
  event.preventDefault();
}

function handlePointerDown(event: PointerEvent) {
  if (event.button !== 0) {
    return;
  }

  emit('drag-start', event);
}
</script>

<template>
  <div class="dashboard-order-controls">
    <button
      type="button"
      class="dashboard-order-controls__grip"
      :data-drag-key="dragKey"
      :aria-label="dragLabel"
      :title="dragLabel"
      @click.stop="handleGripClick"
      @pointerdown="handlePointerDown"
    >
      <GripVerticalIcon
        :size="14"
        :draggable="false"
      />
    </button>
    <button
      type="button"
      class="dashboard-order-controls__button"
      :disabled="!canMoveUp"
      :aria-label="moveUpLabel"
      :title="moveUpLabel"
      @click.stop="emit('move-up')"
    >
      <ArrowUpIcon :size="14" />
    </button>
    <button
      type="button"
      class="dashboard-order-controls__button"
      :disabled="!canMoveDown"
      :aria-label="moveDownLabel"
      :title="moveDownLabel"
      @click.stop="emit('move-down')"
    >
      <ArrowDownIcon :size="14" />
    </button>
  </div>
</template>

<style>
.dashboard-order-controls {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 2px;
}

.dashboard-order-controls__grip,
.dashboard-order-controls__button {
  display: flex;
  width: 22px;
  height: 22px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: hsl(var(--muted-foreground));
  cursor: pointer;
  opacity: 0.6;
  transition: opacity 0.15s, color 0.15s, background-color 0.15s;
}

.dashboard-order-controls__grip {
  cursor: grab;
}

.dashboard-order-controls__grip:hover,
.dashboard-order-controls__button:hover:not(:disabled) {
  background-color: hsl(var(--primary) / 10%);
  color: hsl(var(--primary));
  opacity: 1;
}

.dashboard-order-controls__grip:focus-visible,
.dashboard-order-controls__button:focus-visible {
  outline: 2px solid hsl(var(--ring) / 50%);
  outline-offset: var(--ring-outline-offset);
}

.dashboard-order-controls__button:disabled {
  color: hsl(var(--muted-foreground));
  cursor: not-allowed;
  opacity: 0.3;
}
</style>
