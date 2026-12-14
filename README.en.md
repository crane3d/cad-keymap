# @crane3d/cad-keymap

[中文版](./README.md)

**@crane3d/cad-keymap** is a context-aware keybinding engine tailored for 3D CAD modeling and desktop applications, supporting keyboard shortcuts, mouse buttons, wheel events, and key-release (`keyup`) mappings.

Rewritten in strict **TypeScript** from [`atom-keymap-plasticity`](https://www.npmjs.com/package/atom-keymap-plasticity) (originally forked from GitHub's [`atom/atom-keymap`](https://github.com/atom/atom-keymap)) and maintained by **Crane3D** to power [Crane3D](https://github.com/crane3d/plasticity) and related CAD tools.

## Features

- **CSS Selector-Scoped Bindings**: Match keystrokes against active DOM focus and ancestor selectors (e.g., `body:not([gizmo])`, `plasticity-viewport`, `[command='extrude']`) for state-driven command dispatch.
- **CAD Mouse & Wheel Keystrokes**: First-class support for `mouse0`, `mouse1`, `mouse2`, `wheel+up`, `wheel+down`, and key-release (`^tab`) bindings, making it effortless to switch between Blender, Maya, Moi3D, and 3ds Max orbit control presets.
- **Strict TypeScript & Zero Native Dependencies**: Authored in `src/` with prebuilt `dist/index.js` and `dist/index.d.ts` declarations (preserving global `AtomKeymap` namespace compatibility and CJS/ESM interop). Drops legacy dependencies (`keyboard-layout`, `fs-plus`) for clean compatibility with Node.js 22+, Jest, and modern Electron runtimes.

## Installation

Install directly from GitHub:

```bash
yarn add @crane3d/cad-keymap@github:crane3d/cad-keymap#main
```

Or via npm:

```bash
npm install github:crane3d/cad-keymap#main
```

## Quick Start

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

## Development

```bash
npm install
npm run typecheck
npm run build
npm test
```

## License & Attribution

Originally created by GitHub Inc. (`atom-keymap`) and extended by Nicholas Kallen (`atom-keymap-plasticity`). Maintained by Crane3D under the MIT License; see [LICENSE.md](./LICENSE.md) for details.
