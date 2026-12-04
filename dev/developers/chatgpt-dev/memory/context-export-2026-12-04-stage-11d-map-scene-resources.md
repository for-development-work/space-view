# Stage 11D — map scene-resource lifecycle owner
Date: 2026-12-04
Developer: @chatgpt-dev
Prompt: Continue

## Repository inspection
- Re-read the latest primary project memory, communication/changelog logs, work/changelog/communication guides, and the current map module map.
- Inspected the canonical content/js/main.js map path and the Stage 11B/11C modules.
- Confirmed mapObjs was used only by map scene creation/replacement/disposal; final scene resource ownership could be separated without moving shared occlusion or world scene ownership.

## Implementation
- Added content/js/map/scene-resources.js:
  - Factory: createMapSceneResources({THREE,scene,createMaterial}).
  - Public API: replace(buffers), clear().
  - Owns final building Mesh, building-edge LineSegments, and road LineSegments.
  - Creates BufferGeometry and BufferAttributes, requests per-object materials from injected factory, preserves frustumCulled=false, and inserts into injected scene.
  - Clear/replacement remove owned objects and dispose geometry and materials.
  - Empty buffers create no objects.
  - Partial construction/insertion failure cleans up partial resources and rethrows.
- Updated content/js/main.js:
  - Imports and creates the resource owner using the existing world scene and mk3 material factory.
  - Clears resources at the start of map rebuild.
  - Replaces the previous inline BufferGeometry/BufferAttribute/Mesh/LineSegments creation with mapSceneResources.replace(geometry).
  - Removed mapObjs and its inline disposal logic.
  - Shared shader uniforms, mk3 implementation, world scene, map arrays, labels, minimap, map offsets and UI remain in main.
- Added tests/map-scene-resources.test.js with four fake-Three tests and updated tests/README.md.

## Tests and deployment
- Test workflow [47306721765](https://github.com/for-development-work/space-view/actions/runs/47306721765): 36 passed, 0 failed, Node 20.
- Publish workflow [47306717647](https://github.com/for-development-work/space-view/actions/runs/47306717647): automated test and publish steps succeeded; publish job test log reports 36 passed, 0 failed.
- Re-fetched and compared Pages/source blobs:
  - content/js/main.js ↔ js/main.js: 93179a5dbf87cc865bb3c5e226135306be6becd3
  - content/js/map/scene-resources.js ↔ js/map/scene-resources.js: 4523566ca07c99ba0cb1e74b4303fafbff094325
  - content/js/map/geometry-builder.js ↔ js/map/geometry-builder.js: b82c00ef4cca44cc397272fade378b7225595328
  - content/js/map/overpass-data.js ↔ js/map/overpass-data.js: 46d35418d1e9ac31b10f0482b15b12c42590c4f2
  All exact blob matches.
- No live Overpass, browser rendering, actual Three.js r128 runtime, or physical Samsung Android 9 / Chrome validation was performed.

## Architecture after Stage 11D
Map processing now has three explicit layers:
1. overpass-data.js: per-element raw-record normalization.
2. geometry-builder.js: normalized records to packed typed-array geometry data, with temporary Three.js geometry cleanup and injected async progress/yield.
3. scene-resources.js: packed buffers to final scene objects and owned GPU-resource lifecycle.

main.js still orchestrates network/retry, map replacement, injected progress, shared uniforms/material factory, world scene, map data arrays, labels, minimap and UI. This remains an incremental separation, not a standalone map subsystem.

Potential next review: inspect label SpriteMaterial/CanvasTexture creation and disposal. Label ownership might be extractable only if object creation, texture/material disposal, world insertion/removal, and label list lifecycle can be made explicit without taking on label placement, visibility/update, minimap or UI. Do not mechanically extract the full label subsystem.
