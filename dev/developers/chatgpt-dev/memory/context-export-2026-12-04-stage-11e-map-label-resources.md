# Context export — 2026-12-04 — Stage 11E map-label resources

## Director prompt
"Continue"

## Work completed
Continued the modularization phase from Stage 11D after inspecting the current canonical `content/js/main.js` and the map-label creation/rebuild/update path.

### Boundary decision
Map labels have three distinct responsibilities:
- Selection and placement: `makeLabels()` reads map building/road records, selects up to 40 nearest named buildings and up to 25 nearest distinct named roads, and determines positions.
- Runtime presentation: `updateLbl()` uses world offset, camera FOV and the shared occlusion minimum to control visibility and scale.
- Sprite resource lifecycle: canvas rendering, CanvasTexture/SpriteMaterial/Sprite creation, world-scene insertion, iteration and disposal.

Only the third responsibility was extracted. The selection and update logic remains in `main.js` because it depends on map data, camera state, world offset and shared occlusion.

### Implementation
Added `content/js/map/label-resources.js`, exporting:
`createMapLabelResources({THREE,scene,document})`

API:
- `add(text,color,x,y,z)`: preserves the previous 512×64 canvas, 36px system font, 496px fit rule, centered outlined text, transparent SpriteMaterial with depthWrite disabled, position and renderOrder=2; adds the sprite to the injected scene.
- `forEach(callback)`: iterates the currently owned sprites for the existing per-frame visibility/scale logic.
- `clear()`: removes all owned sprites and disposes both each CanvasTexture and SpriteMaterial.
- `count`: exposes the current owned-label count.

The prior rebuild path removed old sprites from the world scene and reset `lblObjs`, but did not dispose their CanvasTextures or SpriteMaterials. The new owner closes that GPU-resource lifecycle gap.

### Integration
- `main.js` imports and creates the map-label owner alongside the existing map scene-resource owner.
- Map rebuild calls `mapLabels.clear()`.
- `makeLabels()` retains all selection, sorting and positioning decisions, calling `mapLabels.add()`.
- `updateLbl()` retains the same distance/occlusion test and scale calculation, iterating with `mapLabels.forEach()`.
- Removed the inline `lab()` / `addLbl()` factories and `lblObjs` array.
- No map networking/retry, Overpass normalization, geometry building, map arrays, world scene ownership, minimap, map offsets, shared occlusion, UI, label text/selection/placement/styling, or frame-loop order was intentionally changed.

## Tests and verification
Added `tests/map-label-resources.test.js` with deterministic fakes covering:
- Canvas dimensions and drawing/style contract.
- Long-label font fitting.
- Sprite placement, render order and material flags.
- Scene insertion and iteration.
- Repeated clear, scene removal and texture/material disposal exactly once.
- Cleanup when scene insertion fails partway through creation.

Updated `tests/README.md`.

- Test workflow: [47308537124](https://github.com/for-development-work/space-view/actions/runs/47308537124) — success, 41/41 passed, 0 failed, Node 20.
- Publish workflow: [47308437144](https://github.com/for-development-work/space-view/actions/runs/47308437144) — success; pre-publish test gate and publish steps succeeded.
- Re-fetched deployed Pages blobs and verified exact source matches:
  - `content/js/main.js` / Pages `js/main.js`: `5b3d0d43aaaed42d719d5c81e2815840d2244554`.
  - `content/js/map/label-resources.js` / Pages `js/map/label-resources.js`: `5525cfce9a4996e57fda193bfcfdb2a0fa6ed2f3`.

This establishes source changes, deterministic tests, successful workflow publication, and source/Pages asset parity. It does **not** establish actual browser rendering, actual Three.js r128 GPU disposal behavior, live Overpass behavior, or Samsung Android 9 / Chrome compatibility. No physical-device test was performed.

## Relevant commits
- Module: `a2b38f33a8d2d94834ed3ce7a718cebe85273786`
- Main integration: `a70a4f3a46e4e645a013f5e06b8fa631bc30a0ca`
- Tests: `3fab414d9d42d5d7af1d21853c0398d004a92c9a`
- Test documentation: `49eb04b498e957dd4e2e3fe9c708a7365ab969fa`
- Final test-file update: `ba2ce5859536622df323954d5991a7b3afe4f194`
- Module-map update: `56f13baa14adbbdbf6eaf22c65d85367b7fd5707`
- Primary memory update: `b79befc1b965c4251e12e8406014d258d4945111`
- Primary memory validation follow-up: `b9355575b63a118e40b0f57a1378f34058eedfd3`
- Module-map validation follow-up: `15a4f054c83f3d24b639262c838c9e95d23fe6a6`
- Communication log: `37ed633252db5d1268792c361c04dc8960089293`
- Changelog: `0b14c78386535678f02c4122ae6af76d4a5d35c7`

## Next direction
Pause further map micro-extractions. Review the remaining map responsibilities as a whole—Overpass request/retry, map replacement orchestration, map data arrays, shared occlusion/materials, world positioning, minimap and UI—before choosing another cohesive subsystem boundary. Avoid extracting the whole map subsystem mechanically.
