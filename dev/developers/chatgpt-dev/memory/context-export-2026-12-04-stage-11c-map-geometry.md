# Stage 11C — map geometry buffer preparation
Date: 2026-12-04
Developer: @chatgpt-dev
Prompt: Continue

## Repository baseline and inspection
- Re-read the latest primary developer memory, module map, communication/changelog logs, and work/changelog/communication guides.
- Canonical application entry remains content/sky.html, with application logic in content/js/main.js.
- Inspected the map build path in main.js and content/js/map/overpass-data.js. The build path combined normalization, geometry generation, asynchronous progress/yield, scene insertion, map records, labels, and minimap state.
- Decided to extract only geometry-buffer preparation, leaving the world scene and visual/UI lifecycle in main.js.

## Implementation
- Added content/js/map/geometry-builder.js:
  - Factory: createMapGeometryBuilder(THREE).
  - Async builder accepts Overpass elements, a normalizer callback, and optional onProgress/yieldControl callbacks.
  - Returns buildingPositions, buildingNormals, buildingEdges, roadPositions, buildings, roads, buildingCount, and roadCount.
  - Owns Three.js Shape/Vector2/ExtrudeGeometry/EdgesGeometry use only for preparing typed-array buffers.
  - Disposes temporary extrusion and edge geometry objects after extracting arrays.
  - Preserves per-building failure isolation and records building metadata before attempting extrusion.
  - Progress callback and yield occur every 40th element before processing that element.
- Updated content/js/main.js to use the builder and retain responsibility for final BufferGeometry/ShaderMaterial creation, insertion into the world scene, label creation, minimap records, progress UI and map lifecycle.
- Updated map replacement cleanup to dispose each map object's material as well as its geometry. Map objects each receive their own material from mk3().
- Updated tests/README.md.

## Tests and deployment
- Added tests/map-geometry-builder.test.js with three deterministic fake-Three tests:
  1. Building buffers, edge buffers, road segment conversion, minimap records, construction options, and temporary geometry disposal.
  2. Failed building extrusion does not abort later road processing.
  3. Progress/yield cadence is preserved every 40 elements before that element is processed.
- Initial publish run 47303620480 failed at the test gate due only to a strict test expectation distinguishing 0 and -0 in the road Z coordinate. Production code intentionally retains the original -point[1] transform. Corrected the fixture to expect -0; no production math changed for this failure.
- Test workflow 47303670768: 32 passed, 0 failed, Node 20.
- Publish workflow 47303738399: automated tests passed and publish step succeeded.
- Re-fetched and compared source and Pages blobs:
  - main.js: a466ffebfd15839e07bbd9e87dea0abb98767a01
  - geometry-builder.js: b82c00ef4cca44cc397272fade378b7225595328
  - overpass-data.js: 46d35418d1e9ac31b10f0482b15b12c42590c4f2
  All matched exactly.
- Canonical HTML remains unchanged. No browser rendering/live Overpass test or physical Samsung Android 9 / Chrome test was performed.

## Architecture boundary after Stage 11C
Still owned by main.js:
- Overpass requests, fallback/retry, and retry timers.
- Map replacement orchestration and map state arrays.
- Shared map shader materials and occlusion uniforms.
- Final BufferGeometry/ShaderMaterial creation and world-scene insertion/removal.
- Labels, minimap drawing/interactions, map offsets and UI.
- Existing async progress text remains injected from main.

The new module does not attempt to own GPU scene resources; it only returns packed data and disposes its temporary geometry intermediates. This is a narrower boundary than a full map subsystem and is deliberately reversible.

## Next step
Review map resource lifecycle ownership separately: whether map object creation/removal and material disposal can be owned cohesively without taking on shared occlusion uniforms, world scene, labels, or minimap state. If not, pause map extraction rather than creating a thin resource wrapper. No arbitrary module-count target.
