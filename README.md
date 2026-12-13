# @crane3d/cad-keymap

[English](./README.en.md)

**@crane3d/cad-keymap** 是一个面向三维 CAD 建模与桌面交互应用的上下文敏感快捷键引擎，支持键盘组合键、鼠标按键、滚轮事件及按键释放（Keyup）映射。

本项目基于 [`atom-keymap-plasticity`](https://www.npmjs.com/package/atom-keymap-plasticity)（源自 GitHub [`atom/atom-keymap`](https://github.com/atom/atom-keymap)）提取并由 **Crane3D** 团队独立维护，专用于 [Crane3D](https://github.com/crane3d/plasticity) 及相关 CAD 软件的输入系统。

## 核心特性

- **CSS 选择器级上下文匹配**：将快捷键绑定到具体的 DOM 元素与祖先选择器状态上（例如 `body:not([gizmo])`、`plasticity-viewport`、`[command='extrude']`），实现不同建模阶段下的动态键位切换。
- **CAD 鼠标与滚轮事件支持**：原生支持将鼠标按键（`mouse0`、`mouse1`、`mouse2`）、滚轮方向（`wheel+up`、`wheel+down`）与按键释放（如 `^tab`）统一纳入 Keystroke 规则，轻松实现 Blender / Maya / Moi3D / 3ds Max 多种视图导航习惯切换。
- **零原生 C++ 依赖**：纯 JavaScript 实现并附带完整 TypeScript 类型声明（`lib/index.d.ts`），兼容 Node.js 22+ 与现代 Electron 运行时。

## 安装

通过 GitHub 仓库直接安装：

```bash
yarn add @crane3d/cad-keymap@github:crane3d/cad-keymap#main
```

或使用 npm：

```bash
npm install github:crane3d/cad-keymap#main
```

## 快速上手

```ts
import KeymapManager from "@crane3d/cad-keymap";

const keymaps = new KeymapManager({ defaultTarget: document.body });

keymaps.add("default", {
  "body:not([gizmo])": {
    "g": "command:move",
    "r": "command:rotate",
    "s": "command:scale"
  },
  "plasticity-viewport": {
    "1": "selection:mode:set:control-point",
    "2": "selection:mode:set:edge",
    "3": "selection:mode:set:face",
    "4": "selection:mode:set:solid"
  }
});

document.addEventListener("keydown", (event) => {
  keymaps.handleKeyboardEvent(event);
});
```

## 开源协议与致谢

本项目最初由 GitHub Inc.（`atom-keymap`）创建，并由 Nicholas Kallen（`atom-keymap-plasticity`）扩展适配 CAD 交互。现由 Crane3D 基于 MIT 协议持续维护，详情请参阅 [LICENSE.md](./LICENSE.md)。
