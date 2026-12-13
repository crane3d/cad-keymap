# @crane3d/cad-keymap

Context-aware DOM & CAD input (`keyboard`, `mouse`, `wheel`, `keyup`) keybinding manager extracted and maintained from [`atom-keymap-plasticity`](https://www.npmjs.com/package/atom-keymap-plasticity) (originally forked from GitHub's [`atom/atom-keymap`](https://github.com/atom/atom-keymap)).

## Features

- **CSS Selector-Scoped Bindings**: Match keystrokes against active DOM focus and ancestor selectors (e.g., `body:not([gizmo])`, `plasticity-viewport`, `[command='extrude']`).
- **CAD Mouse & Wheel Keystrokes**: First-class support for `mouse0`, `mouse1`, `mouse2`, `wheel+up`, `wheel+down`, and key-release (`^tab`) bindings.
- **Zero Native C++ Dependencies**: Pure JavaScript + TypeScript declarations (`lib/index.d.ts`), compatible with Node.js 22+ and Electron.

## Installation

```bash
yarn add github:crane3d/cad-keymap
```

## License & Attribution

Originally created by GitHub Inc. (`atom-keymap`) and extended by Nicholas Kallen (`atom-keymap-plasticity`). Maintained under the MIT License; see [LICENSE.md](./LICENSE.md).
