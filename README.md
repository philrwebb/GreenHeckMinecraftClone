# Minecraft Clone — TypeScript starter

A small npm project for following a JavaScript Three.js course in TypeScript.
Uses Vite for the development server and builds, with no UI framework.

## Start

Use Node.js 22.12+ (or Node 20.19+).

```sh
npm install
npm run dev
```

Open the local URL printed in the terminal. You should see a green block on a
grid. Drag to orbit the camera and scroll to zoom. Saving a source file updates
the browser.

## Project files

- `src/main.ts`: entry point, scene, camera, lighting, block, and render loop.
- `src/style.css`: full-screen canvas styling.
- `public/textures/`: place course textures here; load as `/textures/grass.png`.
- `index.html`: page that loads `src/main.ts`.
- `tsconfig.json`: strict TypeScript configuration.

## Following the course

Write course `.js` files as `.ts` files inside `src/`. Keep using normal Three.js
imports:

```ts
import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
```

For your own modules, use extensionless imports, for example
`import { World } from './world'` for `src/world.ts`.

TypeScript infers most local variable types. Add types to function parameters
and declare class fields before assigning them in the constructor:

```ts
import * as THREE from 'three';

export class World extends THREE.Group {
  width: number;

  constructor(width: number = 32) {
    super();
    this.width = width;
  }
}
```

The included orbit controls are only for inspecting the starter scene. Remove
them when the course introduces its player controls. Replace the starter block
and grid as you implement your world.

This starter installs current Three.js and matching community types. If the
course uses an older release, some APIs may differ; match both `three` and
`@types/three` to the course's release when necessary. `package-lock.json` records
the installed versions so subsequent installs are reproducible.

## Commands

```sh
npm run dev        # Development server
npm run typecheck  # Check TypeScript without building
npm run build      # Type-check and build into dist/
npm run preview    # Serve the production build locally
```

Vite transpiles TypeScript during development; run `npm run typecheck` to check
types explicitly, or use your editor's TypeScript diagnostics. Production builds
also check types.

References: [Vite](https://vite.dev/guide/) and
[Three.js installation](https://threejs.org/manual/pages/installation.html).
