# Stage 0 modularization — source inventory and proposed module map

Date: 2026-12-04
Repository: for-development-work/space-view
Canonical source inspected: `content/sky.html`
Source blob inspected: `8125ef2e13d990a4e6e79714be293f6b15261508`
Target: Samsung Android 9, Chrome
Status: architecture inventory and proposed map only; application source is unchanged.

## 1. Source inventory

The current page is a 619-line, 77,093-character HTML document containing:
- 79 DOM elements with IDs that are referenced by JavaScript.
- 5,728 characters of inline CSS in one `<style>` block.
- 65,477 characters of application JavaScript in one inline classic script.
- Two classic CDN script dependencies loaded before the application: Three.js r128 and Astronomy Engine 2.1.19.
- One lazily created Blob-backed Web Worker. Its worker program is currently embedded as a JavaScript template string and imports Astronomy Engine with `importScripts()`.

The main script is a single shared lexical scope. Nearly every subsystem closes over common values such as `renderer`, `scene`, `camera`, `objs`, `moonObjs`, `lat/lon`, `simTime`, `zoom`, `selName`, `qInv`, `GU/occ`, and the DOM helper `$()`. A mechanical move of functions into separate files would therefore fail unless dependencies and state ownership are made explicit.

## 2. Runtime and dependency map

### Entry and rendering foundation (source lines 34–64)
- Defines scale constants and the DOM lookup helper.
- Creates the WebGL renderer, primary sky scene, perspective camera, resize handler, and direction conversion helper.
- Builds the ground occlusion shader/material, atmospheric shell, sky dome, altitude rings, and cardinal labels.
- Shared by all celestial, star, effect, indicator, and frame-loop systems.

### Celestial catalogue and ephemerides (lines 66–126)
- Body visual metadata, radii, dwarf-planet Kepler elements, and Galilean moon definitions.
- Approximate dwarf-planet two-body propagation uses Astronomy Engine vector/time types.
- Creates body sprite groups and Galilean moon objects.
- `updateSky()` computes body equatorial/horizon positions, rise/set events, visibility, and distances; then updates Galilean moons, target list, sky colour, apparent sizes, Moon phase, Saturn rings, and stars.
- This is a central high-coupling subsystem: it combines astronomy calculations, scene object mutation, and UI refresh.

### Sensor/orientation and direct interaction (lines 128–223)
- DeviceOrientation event conversion, screen-orientation correction, Generic Sensor API absolute/relative orientation, fallback events, filtering, quaternion composition, hybrid heading alignment, and sensor diagnostics.
- Pointer drag and several UI handlers are interleaved with sensor logic.
- Requires camera, Three.js quaternion/vector objects, shared sensor state, and selected alignment target.

### Ground, buildings, occlusion, and mini-map (lines 224–340)
- Creates a second Three.js scene named `world`, sharing the primary renderer and camera.
- Ground/building occlusion uniforms are shared with the sky-ground shader through `GU` and `occ`.
- Loads Overpass data with fallback endpoint, parses buildings/roads, creates extruded geometry and edge meshes, and builds labels.
- Owns map offsets, manual position adjustments, observer eye height, map zoom/size, map rendering, and map interaction.
- Also contains camera stream controls and unrelated settings handlers; these should be relocated by responsibility during extraction, not copied wholesale into the map module.

### Celestial visual effects and paths (lines 341–407)
- Moon phase texture and illuminated-limb rotation.
- Saturn ring texture, ring tilt, and rotation.
- Sky trails and orbital-path geometry/calculation.
- Depends on body objects, Astronomy Engine, observer/time/location, camera orientation, and the main scene.
- Settings handlers for trails/orbits are mixed into this section.

### Stars, constellations, target list, and labels (lines 408–452)
- Static star catalogue and constellation edge list.
- Creates star point geometry, constellation lines, Andromeda sprite, star labels, and star target objects.
- Updates star positions through Astronomy Engine and current observer/time.
- Builds the celestial selection tree and body label text.
- Depends on shared scene, body collections, selection state, and list DOM.

### Eclipse worker and info cards (lines 453–528)
- Worker source is embedded as a template string; Blob URL and Worker are created lazily.
- Worker computes solar/lunar eclipse data and reports results through message IDs and a pending-request map.
- Info-card DOM nodes, star classification, body classification, and `updateInfo2()` are in the same section.
- The active frame loop calls `updateInfo2()`. The older `updateInfo()`, `eclipse()`, and `icL` path appears to be legacy and is not called by the current frame loop; preserve it during the first mechanical extraction and audit/remove only in a separate, explicitly scoped cleanup.

### Loading, indicators, sky appearance, settings, and frame loop (lines 529–619)
- Loading status and streamed JSON helpers.
- Off-screen indicators for bodies, moons, and selected stars.
- Sky colour, object sizing, zoom, pointer/touch/wheel input, settings handlers, camera controls, and display preferences.
- Initializes the sky and starts the animation frame loop. Each frame advances simulation time, periodically refreshes ephemerides, updates camera orientation, updates info/indicators/map/debug/effects, then renders the primary sky scene and the ground/building scene in a second pass.
- The final `$('go').onclick()` call auto-invokes the start flow at module evaluation; preserve its timing and user-gesture implications exactly during conversion.

## 3. Proposed module layout

This is a responsibility map, not a mandate to create every file at once. Keep files cohesive and avoid excessive fragmentation.

```text
content/
  sky.html                    # DOM shell, external classic CDN scripts, stylesheet and module entry
  css/
    sky.css                   # extracted current inline CSS
  js/
    main.js                   # explicit bootstrap; creates context/services and starts app
    core/
      dom.js                  # DOM access/required-element checks
      state.js                # shared app state with explicit ownership boundaries
      config.js               # shared constants and static configuration
    astronomy/
      catalog.js              # body/star/constellation/period/classification data
      dwarf-orbits.js         # approximate two-body vector calculations
      ephemeris.js             # body/moon/star position and rise/set calculations
    scene/
      sky-scene.js             # renderer, camera, sky scene and foundational environment
      celestial-objects.js     # body and Galilean moon scene objects
      stars.js                 # star points, constellation lines and galaxy sprite
      visual-effects.js        # Moon, Saturn rings, trails and orbit-path visuals
    input/
      orientation.js           # sensor APIs, event fallback, quaternion/filter logic
      camera-controls.js       # drag/pinch/wheel zoom and camera/media controls
    ground/
      ground-scene.js          # secondary world scene, occlusion, buildings/roads
      map-data.js               # Overpass retrieval and payload parsing
      minimap.js                # 2D mini-map, offsets, map labels and map controls
    ui/
      settings.js               # settings panel and control bindings
      target-list.js            # selection tree and list rendering
      info-cards.js             # body/star info cards and eclipse result presentation
      indicators.js             # off-screen object indicators
      diagnostics.js            # debug panel, runtime errors and loading display
    workers/
      eclipse-worker.js          # standalone worker program
    runtime/
      frame-loop.js              # ordered update/render loop and lifecycle
```

## 4. Dependency direction and state ownership

- `main.js` is the composition root. It reads `THREE` and `Astronomy` from `globalThis` after the existing classic CDN scripts have loaded, creates the DOM/context, constructs subsystem instances, wires callbacks, and starts the runtime.
- Keep the CDN scripts classic initially. This avoids changing library distribution/loading semantics while the app itself becomes an ES module. Pass the library objects explicitly into module factories rather than relying on implicit globals inside every module.
- Modules should expose small factory APIs such as `createOrientationController(context)` and `createGroundSystem(context)`. The context should contain explicit dependencies (libraries, DOM, state, scene/camera, and narrowly scoped services), not become an unstructured replacement for the current global scope.
- Shared state should be grouped by domain: simulation/time/location/selection; camera/orientation; rendering; ground/map; and UI/settings. A subsystem should own its internal caches and expose methods for other subsystems rather than exposing every internal variable.
- Avoid circular imports. The bootstrap constructs dependencies in order and passes service interfaces into later modules. The frame loop receives update methods from the subsystems and preserves their current execution order.
- Keep the sky scene and ground `world` scene as separate render layers; both currently share the same renderer and camera and are rendered sequentially.
- Keep Astronomy Engine calculations separate from Three.js scene construction where practical. Data/ephemeris functions should return positions/results; scene systems apply them to objects.
- Keep the eclipse worker isolated from UI. The UI requests data through a worker client/service; the worker itself only receives serializable request data and returns serializable results.

## 5. Migration sequence

1. **Baseline and invariants:** retain the current source blob as a rollback reference; record all 79 DOM IDs, CDN versions, settings controls, startup behavior, and frame update/render order.
2. **Static extraction:** move CSS to `content/css/sky.css`; update the Pages workflow to publish the CSS directory. This is a low-risk first code change, but deployment must include the asset.
3. **Module entry conversion:** move the inline application script verbatim to `content/js/main.js`, load it with `type="module"`, and explicitly bind `THREE` and `Astronomy` from `globalThis`. Preserve script order and auto-start behavior. Update the Pages workflow to publish `content/js` and `content/css`.
4. **Extract worker:** move the embedded eclipse worker program to a dedicated worker asset and keep lazy creation, pending IDs, error handling, and fallback behavior. Select classic/module worker loading only after confirming the deployed relative URL strategy.
5. **Extract low-coupling data/math:** move static catalogs and dwarf-orbit calculations into exports with injected Astronomy dependency. Validate numeric output parity against the baseline.
6. **Extract independent services:** orientation/sensor controller, star system, and visual-effect systems, using explicit state and service APIs.
7. **Extract ground/map subsystem:** move Overpass retrieval, geometry generation, occlusion, labels, mini-map, and controls as a cohesive unit because these share substantial state and render resources.
8. **Extract UI services:** settings, target list, info cards, indicators, diagnostics/loading. Preserve every DOM ID and control event behavior.
9. **Extract frame loop and reduce bootstrap:** make update order explicit and leave `main.js` as composition/startup only.
10. **Final deployment check:** verify the Pages workflow copies the complete asset tree, preserves relative paths, and produces the expected Pages repository structure.

## 6. Constraints and risks found in the source

- The application has one giant lexical closure. Splitting code without a context/factory strategy will create missing identifiers and hidden coupling.
- The frame loop has a strict update order; changes to order can alter sensor orientation, UI positions, occlusion, and render output.
- `updateSky()` is not purely an ephemeris update; it also triggers scene and UI refreshes. Separate calculation from effects incrementally, not as a one-shot rewrite.
- The ground scene shares the renderer/camera and occlusion uniform arrays with the sky scene.
- Sensor permission request currently occurs inside the Start button handler; preserve the gesture-bound call.
- Geolocation, live watch, media stream, Overpass requests, Nominatim lookup, timers, event listeners, and worker lifecycle all need clear owners and cleanup semantics.
- The current source contains apparent legacy paths (`pickTop`, `oldCompass`, `updateInfo`/`eclipse`/`icL`). Do not remove them as part of mechanical modularization without separately verifying reachability and intended status.
- The Pages workflow currently copies only `content/sky.html` to Pages `index.html`; it must be changed to publish all assets while preserving their relative directory structure.
- Android 9 is not itself a precise Chrome version. Keep the first implementation on native browser ES modules and existing CDN globals; do not add a bundler until compatibility or deployment evidence requires it.

## 7. Immediate next implementation step

Start with the low-risk static extraction: move the existing CSS verbatim to `content/css/sky.css`, link it from the unchanged HTML structure, and update the publishing workflow to copy that asset alongside `index.html`. Do not yet split the JavaScript. This creates the multi-file deployment foundation and tests the new asset publishing path before converting the application to ES modules.

## 8. Verification boundaries

This inventory was based on a fresh fetch of the complete canonical source and current Pages workflow. It is static source analysis only. No application files were edited in this inventory step, no JavaScript modules were created, no Pages deployment was triggered, and no physical Samsung Android 9 / Chrome testing was performed.


## 9. Stage 1 completed — stylesheet extraction
- Extracted the existing inline CSS verbatim into `content/css/sky.css` (5,728 characters; commit `7b3e14c11d7a51fce70a036372c449f32686dd4e`).
- Updated `content/sky.html` to load `./css/sky.css` (commit `555e38b17839b66ae03c5dd90256c2dc4cdf4096`). The HTML now has no inline `<style>` block. All 79 DOM IDs remain present and unique; the inline application script remains 65,477 characters and both CDN script references are unchanged.
- Updated `.github/workflows/publish-pages.yml` to trigger on `content/css/**` and `content/js/**`, copy those asset trees into Pages with their relative directories, and stage the copied assets (commit `e2d13e008cea35681d3e9f8973bb1001a31ea1c5`).
- GitHub Actions publish run `47277796800` completed successfully. Pages `index.html` blob `a4bac44daca958383109513246cf16b042b34f57` matches the source HTML blob; Pages `css/sky.css` blob `0fe4cc7638c9a443c6982965ff1ff653f3bd0517` matches the source CSS blob.
- This verifies source-level invariants and deployment asset publication. It is not a physical Samsung Android 9 / Chrome visual test. JavaScript remains in the original single inline script; no JS module conversion has started.
- Next implementation step: convert the unchanged inline script into `content/js/main.js` as a native ES module, preserving order and startup, with explicit `globalThis.THREE` and `globalThis.Astronomy` bindings. The workflow already supports publishing `content/js/**`.


## Modularization Stage 2 — native ES-module entry (2026-12-04)
- Moved the complete inline application script from canonical `content/sky.html` into new `content/js/main.js` as a mechanical extraction. The fetched pre-change script body was 65,475 characters and is preserved byte-for-byte as the module body; only two explicit dependency bindings were prepended: `const THREE = globalThis.THREE;` and `const Astronomy = globalThis.Astronomy;`. New module commit: `3c5318ffe75cf140e8d74c3d6186e9720d3f792c`.
- Replaced the inline application script in `content/sky.html` with `<script type="module" src="./js/main.js"></script>`, preserving the two classic CDN scripts (Three.js r128 and Astronomy Engine 2.1.19) before the module entry. HTML commit: `e0caf6de5479875ebbdac57848bdbd9e54b985b2`; resulting HTML blob: `f9b802cb8c89a9f29e5a4e0b69b321255157e5e9`.
- Static checks: V8 syntax parse passed; no inline application script remains; all 79 DOM IDs and their order are unchanged; the module starts with the two global dependency bindings; the Blob-backed eclipse worker code, animation-frame loop, and final `$('go').onclick()` auto-start call are preserved. The existing Pages workflow already copies `content/js/**`, so no workflow edit was needed.
- GitHub Actions publish run `47278478320` completed successfully. Published Pages `index.html` blob `f9b802cb8c89a9f29e5a4e0b69b321255157e5e9` matches source HTML; published `js/main.js` blob `876a9a791b77d6c6f5c8cc3b9345a732f6688a6b` matches source module. This verifies source integrity and deployment only; no browser execution or physical Samsung Android 9 / Chrome test was performed.
- No internal functions were split and no intended application behavior was changed. Stage 2 establishes a single native-module entrypoint; next extraction should follow the documented map and isolate the embedded eclipse worker in a separately reviewable change.


## Modularization Stage 3 — external eclipse worker (2026-12-04)
- Extracted the complete worker program from the `ECLIPSE_WORKER_CODE` template literal in `content/js/main.js` into `content/js/eclipse-worker.js`. The 1,020-character worker source is byte-for-byte identical to the original template contents; the external file adds only its final newline. Worker asset commit: `8739348f1ef99e1b66a75bc282eec737ad87ba97`; blob: `99dd8023f4f0c53e94d66fcbdf9b55e6971dcf19`.
- Updated `getEclipseWorker()` to lazily construct `new Worker(new URL('./eclipse-worker.js', import.meta.url))`, replacing Blob URL construction. The worker remains lazy; `eclipseWorkerFailed`, `eclSeq`, `eclPending`, request IDs and payload shape, result/error message shape, `onmessage`/ `onerror` handlers, and browser-unavailable fallback remain intact. Main module extraction commit: `4d7d6873d6c6083da9e2454582f80eb847875fba`; lifecycle comment commit: `fd3d6f8e33e81051013f78f3c7267b983d1df3a1`; final main blob: `df962808993adff6966418138463016f753d7e57`.
- Static checks: standalone worker parses as JavaScript; main module parses under V8 after replacing the module-only `import.meta.url` expression with an equivalent literal for the classic parser check. Confirmed the extracted worker matches the prior Stage 2 template byte-for-byte, retains the Astronomy Engine 2.1.19 `importScripts()` dependency, and preserves both success and error `postMessage` paths. Main module no longer contains `ECLIPSE_WORKER_CODE` or Blob URL construction. HTML entrypoint was unchanged.
- Publishing: intermediate runs were cancelled by the workflow's `cancel-in-progress` concurrency setting while successive commits were landing. The final publish run `47279190148` completed successfully. Published `js/main.js` blob `df962808993adff6966418138463016f753d7e57` and `js/eclipse-worker.js` blob `99dd8023f4f0c53e94d66fcbdf9b55e6971dcf19` match source blobs exactly.
- This verifies source integrity and deployment only. No browser runtime execution or physical Samsung Android 9 / Chrome test was performed. No application behavior cleanup or unrelated subsystem extraction was included.


## Stage 3 deployment cleanup clarification (2026-12-04)
- The initial worker extraction briefly produced two candidate paths during concurrent GitHub contents writes: canonical `content/js/eclipse-worker.js` and duplicate `content/js/workers/eclipse-worker.js`. The main module references only `./eclipse-worker.js` relative to `import.meta.url`, which resolves beside `main.js`.
- Removed the duplicate nested source file in commit `3ead39bab83d7b7a3cfa3105d6395e9981aeb557`. The Pages workflow copies assets but does not prune deleted files, so removed the already-published stale `js/workers/eclipse-worker.js` in Pages repository commit `11ccddcc2cea4c521138e41424f274041b804f12`.
- Final source-triggered Pages workflow run `47279251903` completed successfully. Verified Pages `index.html`, `js/main.js`, and `js/eclipse-worker.js` blobs match source, and `js/workers/eclipse-worker.js` is absent. Earlier run `47279190148` also succeeded before cleanup.
- No application logic changed. No browser runtime or physical-device validation is claimed.


## Modularization Stage 4 — static astronomy catalogue extraction (2026-12-04)
- Inspected the current main module for low-coupling data. Extracted ten pure static declarations into `content/js/astronomy/catalog.js`: `DEF`, `RKM`, `KEPLER`, `GALILEAN`, `PER`, `STARS`, `CL`, `STAR_CLASS`, `BODY_CLASS`, and `MASS`. The module exports these values; `main.js` imports them through `./astronomy/catalog.js`. Catalog commit: `648f43cdd7ebdac9e1ed2cfec9b23262f7d6d369`; final catalog blob: `7e680e8d5f5c5d8b2d455bfbf316ec1e22edae1d`.
- Updated `content/js/main.js` to import the ten bindings. Kept all calculations, Three.js object construction, update logic, and UI behavior in main. Split the former combined `const PER={...},ON=96;` into imported `PER` and unchanged local `const ON=96;`. Main commit: `e9183d7ab410a6b7d7c0a4fe5dfe9beaeca154a5`; final main blob: `e2df36f9b0edfa476236780563e36d4a31f04f60`.
- Compared all ten exported initializers against the pre-extraction Stage 3 main module at blob `df962808993adff6966418138463016f753d7e57`; all values and declaration contents match exactly. Verified no duplicate local declarations remain, both modules pass V8 syntax parsing after removing module-only import syntax for the parser check, the worker URL and frame-loop/auto-start tail remain, and all 79 HTML IDs remain unchanged.
- GitHub Actions run `47279618654` completed successfully. Published Pages `index.html` remains blob `f9b802cb8c89a9f29e5a4e0b69b321255157e5e9`; published `js/main.js` blob `e2df36f9b0edfa476236780563e36d4a31f04f60`, `js/astronomy/catalog.js` blob `7e680e8d5f5c5d8b2d455bfbf316ec1e22edae1d`, and `js/eclipse-worker.js` blob `99dd8023f4f0c53e94d66fcbdf9b55e6971dcf19` all match source.
- This stage moves static data only; it does not yet separate dwarf-orbit calculations or ephemeris logic. No browser runtime or physical Samsung Android 9 / Chrome test was performed.
- Next: inspect and isolate the pure dwarf-orbit calculation boundary separately from Astronomy Engine calls and Three.js application state; verify numeric parity before proceeding to more coupled ephemeris code.


## Modularization Stage 5 — dwarf-orbit calculation service (2026-12-04)
- Inspected the two dwarf-orbit functions and their call sites. They form a bounded calculation service with only two external dependencies: the Astronomy Engine API and the existing degree-to-radian constant `D`. They do not access DOM, Three.js scene objects, mutable app state, or UI services.
- Extracted `dwarfHelioVector(k,date)` and `dwarfEquator(k,date)` unchanged into `content/js/astronomy/dwarf-orbits.js`, wrapped by `createDwarfOrbitCalculator(Astronomy,D)` to inject those dependencies. Module commit: `9ef03063b0ef9e4c4122b01557d2227faaf65b41`; current module blob: `39033e48f1ceecbf3b22379448aa9fe9674ead3a`.
- Updated `content/js/main.js` to import the factory and create the two function bindings after defining `D`. Existing call sites in `updateSky()` and orbit-path generation remain unchanged. Main commit: `663acf71b360204c9108871c676ce1542b3426f1`; current main blob: `1d2bca6797bb9242695616227f2ac9000216a3d8`.
- Static/syntax checks passed. Compared old and new function behavior with the same deterministic Astronomy vector/time stub for all four KEPLER bodies (Ceres, Eris, Haumea, Makemake) at three dates (2026-01-01, 2030-06-15, 2040-12-31): heliocentric x/y/z, time tags, and equatorial RA/Dec matched exactly in all 12 cases. This is refactor parity testing with a stub, not an independent validation of orbital accuracy or a real Astronomy Engine/browser runtime test.
- The custom Pages publish run for the final main commit, `47279850727`, is currently pending/queued. The preceding run for the module-file commit, `47279846123`, remains in progress; the Pages repository still contains the Stage 4 main module and does not yet contain `js/astronomy/dwarf-orbits.js`. Do not mark Stage 5 deployed until the final run succeeds and source/Pages blobs are compared.
- No algorithm constants or orbital model accuracy were changed. No physical Samsung Android 9 / Chrome test was performed.
- Next: after deployment verification, inspect the boundary between Astronomy Engine ephemeris calls and scene/UI mutation before extracting any larger update subsystem. Avoid moving `updateSky()` wholesale because it remains highly coupled.


## Modularization Stage 5 deployment confirmation (2026-12-04)
- Final publish workflow run `47279850727` completed successfully (run 36). The earlier asset-only run `47279846123` was cancelled by the workflow's cancel-in-progress concurrency policy; it was superseded by the successful final-main run.
- Verified published Pages blobs match source exactly: `index.html` `f9b802cb8c89a9f29e5a4e0b69b321255157e5e9`, `js/main.js` `1d2bca6797bb9242695616227f2ac9000216a3d8`, `js/astronomy/dwarf-orbits.js` `39033e48f1ceecbf3b22379448aa9fe9674ead3a`, `js/astronomy/catalog.js` `7e680e8d5f5c5d8b2d455bfbf316ec1e22edae1d`, and `js/eclipse-worker.js` `99dd8023f4f0c53e94d66fcbdf9b55e6971dcf19`. The stale nested worker path remains absent. Stage 5 is now deployed; no browser or physical-device runtime test is implied.

## Modularization Stage 6 — fixed-star ephemeris calculation boundary (2026-12-04)
- Extracted the fixed-star equatorial-coordinate calculation from `starRD(d)` into `content/js/astronomy/star-ephemeris.js`, exporting `createStarEphemerisCalculator(Astronomy,STARS)`. The service receives Astronomy Engine and the static star catalogue explicitly and returns Float32Array RA/Dec results. It does not access Three.js, scene objects, DOM, or application state.
- Updated `content/js/main.js` to import and instantiate the calculator. The existing `starRD(d)` wrapper now copies the returned arrays into the existing shared `sRA`/`sDec` buffers and retains the same `starT0` timestamp behavior. The `starUpdate()` horizon conversion, visibility, geometry updates, constellation line updates, and Andromeda scene positioning remain in main.
- Commits: module `7308ac4aecf0f4c9e33ffe5aba2f0151af468d72`; main `4214ee25a0e25ef4d2e0cc6de278f8b0d219a55f`. Final blobs: module `be0f4f8dda9e165925955ce96579a6ca9ecd042a`; main `3a8f17ef6338fc0c7e00113a4e6c56bba620c393`.
- Static syntax checks passed. Executed the extracted module factory with a deterministic Astronomy stub and compared its Float32Array outputs against the original inline calculation for six representative catalogue entries at three dates; all 18 RA/Dec pairs matched exactly. This verifies extraction parity under the stub, not real Astronomy Engine behavior or scientific catalogue accuracy. All 79 HTML IDs remain unique and unchanged.
- Publish workflow run `47285365717` completed successfully (run 38). Published `index.html`, `js/main.js`, `js/astronomy/star-ephemeris.js`, `js/astronomy/catalog.js`, and `js/eclipse-worker.js` blobs all match source exactly. This is deployment verification, not browser/device runtime testing.
- Next boundary review: keep `updateSky()` and `starUpdate()` scene/UI orchestration in main. Assess other calculation-only ephemeris routines individually; do not combine unrelated orbital-path/trail work or move scene mutations into astronomy modules.


## Modularization Stage 7 — orbital-path ephemeris calculation (2026-12-04)
- Extracted the calculation loop from `orbRD(d)` into `content/js/astronomy/orbit-ephemeris.js`, exporting `createOrbitEphemerisCalculator(Astronomy,dwarfHelioVector,ON)`. The service receives simple descriptors (object name, optional dwarf-planet elements, orbital period in days) and returns per-object Float32Array RA/Dec samples. It owns no Three.js geometry, DOM, observer/horizon projection, or frame-loop state.
- Updated `content/js/main.js` to import the calculator, construct descriptors from the existing `orbs` and `PER` data, and retain `orbRD(d)` as the wrapper that copies results into the existing arrays and updates `orbT0`. `orbUpdate()` still owns observer creation, Astronomy Engine Horizon projection, geometry writes, visibility and throttling. The original calculation's Earth vector date, rotation date, Moon GeoMoon path, dwarf-orbit path, and sample cadence were preserved.
- Commits: module `feaaddc0cea5d9a812fc7cc790bdbfbc8ade1d5d`; main `e98c10b6cd364014355b9c9891fd33a5a8834d40`. Final blobs: module `a4761fa34ceb8e0917954b5050d2128699a5d9aa`; main `cc5285857f0c84761a99b721bbacd059b5a556c3`.
- Syntax checks passed. Executed the extracted factory with a deterministic Astronomy stub and compared it against the pre-extraction loop for all 13 configured orbital objects, 96 samples per object, and three dates: all 3,744 RA/Dec pairs matched exactly. This validates mechanical extraction parity under the stub, not real Astronomy Engine behavior or orbital-model scientific accuracy.
- Pages workflow run `47285572025` completed successfully (run 40). Verified exact source/Pages blob matches for `index.html`, `js/main.js`, `js/astronomy/orbit-ephemeris.js`, `js/astronomy/star-ephemeris.js`, `js/astronomy/dwarf-orbits.js`, `js/astronomy/catalog.js`, and `js/eclipse-worker.js`.
- No HTML/DOM changes were made; canonical HTML remains blob `f9b802cb8c89a9f29e5a4e0b69b321255157e5e9` with 79 unique IDs. No real-browser or physical Samsung Android 9 / Chrome runtime test was performed.
- Next: inspect the calculation/scene boundary around Galilean moon updates or the general planetary ephemeris path. Prefer extracting only coordinate calculations with explicit inputs/outputs; keep Horizon projection and scene mutation in main. Do not move `updateSky()` wholesale.


## Modularization Stage 8 — Galilean-moon ephemeris calculation (2026-12-04)
- Extracted the Astronomy Engine calculation portion of `updateGalileanMoons(d,obs)` into `content/js/astronomy/galilean-moons.js`, exporting `createGalileanMoonEphemerisCalculator(Astronomy,GALILEAN)`. It returns equatorial RA/Dec and distance for each moon in catalogue order.
- Updated `content/js/main.js` to import the calculator. `updateGalileanMoons()` remains the integration wrapper: it still performs observer Horizon conversion, updates Three.js group positions, altitude, distance and apparent angular size. The Astronomy Engine Jupiter-moon state, Jupiter geocentric vector, date-dependent rotation and vector addition remain unchanged inside the extracted service.
- Commits: module `c418483fab45ad5d9f260c7f3e5b2e11460e9130`; main `0ed01132d2a79dae7012ef59f1eef4aec3744c6a`. Final blobs: module `0c1016a4170818e2e7ae1e0b78f4ef7b9ca37764`; main `5789879580aaacfa4b27a9b57c2aa9434af5c31e`.
- Syntax checks passed. Executed the extracted factory with a deterministic Astronomy stub and compared RA, Dec and distance against the original inline calculation for all four Galilean moons at three dates; all 36 scalar values matched exactly. This validates extraction parity under the stub, not real Astronomy Engine runtime or scientific accuracy.
- Pages workflow run `47285822752` completed successfully (run 42). Verified exact source/Pages blob matches for `index.html`, `js/main.js`, `js/astronomy/galilean-moons.js`, `js/astronomy/orbit-ephemeris.js`, `js/astronomy/star-ephemeris.js`, `js/astronomy/dwarf-orbits.js`, `js/astronomy/catalog.js`, and `js/eclipse-worker.js`.
- Canonical HTML is unchanged at blob `f9b802cb8c89a9f29e5a4e0b69b321255157e5e9`; all 79 DOM IDs remain unique. No browser runtime or physical Samsung Android 9 / Chrome test was performed.
- Next: review the general planetary ephemeris path and separate only calculation-only coordinate outputs from `updateSky()`. Preserve its caching/rise-set timing, object ordering, visibility list and UI refresh cadence; do not extract the orchestration wholesale.


## Modularization Stage 9 — main-body equatorial ephemeris selection (2026-12-04)
- Extracted the per-body equatorial-coordinate selection/calculation from `updateSky()` into `content/js/astronomy/planet-ephemeris.js`, exporting `createPlanetEphemerisCalculator(Astronomy,dwarfEquator)`. It receives a date, observer, and ordered plain descriptors and returns equatorial result objects. Normal bodies continue to use `Astronomy.Equator(name,date,observer,true,true)`; dwarf planets continue to use the existing `dwarfEquator(elements,date)` service.
- Updated `content/js/main.js` to construct descriptors from the existing body order and consume the returned results in the same index order. `updateSky()` remains the owner of Horizon conversion, scene positioning, altitude/distance/angular-size values, rise/set search and caching, visibility-list updates, sky color/sizing, moon/ring/star updates, and UI refresh cadence. No wholesale updateSky extraction or algorithm change was made.
- Commits: module `2933eecbfde852c9e6f06295798b891341b95049`; main `c48ab499729de2e369fd04dd88ed0d78af0f6ca6`. Final blobs: module `4d6108f616ebc5294fff6de39f7152b7f534fcb1`; main `81ea08ed4212809b0fda903b09a36fb101d987e2`.
- Syntax checks passed. Executed the extracted factory with deterministic Astronomy/dwarf-equator stubs and compared it with the original selection logic for all 14 configured bodies at three dates; all 126 RA/Dec/distance scalar values matched. This validates extraction parity under the stubs, not real Astronomy Engine runtime or scientific accuracy.
- Pages workflow run `47286006969` completed successfully (run 44). Verified exact source/Pages blob matches for `index.html`, `js/main.js`, `js/astronomy/planet-ephemeris.js`, `js/astronomy/galilean-moons.js`, `js/astronomy/orbit-ephemeris.js`, `js/astronomy/star-ephemeris.js`, `js/astronomy/dwarf-orbits.js`, `js/astronomy/catalog.js`, and `js/eclipse-worker.js`.
- Canonical HTML remains unchanged at blob `f9b802cb8c89a9f29e5a4e0b69b321255157e5e9`; all 79 DOM IDs remain unique. No browser runtime or physical Samsung Android 9 / Chrome test was performed.
- Next: inspect any remaining calculation-only astronomy boundaries and then reassess whether the remaining monolith is dominated by scene/UI orchestration rather than safe leaf calculations. Do not split large coupled systems merely to reach a target module count.


## Modularization sanity review (2026-12-04)
- Director requested a pause and architecture sanity check before further extraction. Reviewed the original project goal, imported Claude project notes, current canonical HTML and all current JS modules, the Stage 0 module map, primary memory, communication/changelog logs and workflow guides. Also compared the approach with current Three.js project guidance and Stellarium Web Engine's documented domain-oriented source layout.
- Verdict: the direction is aligned with the project. Separating astronomy calculations/data from Three.js scene mutation is especially valuable because the app's central purpose is to calculate sky positions from observer location/time and render them from a first-person sensor-controlled viewpoint. Native ES modules, a thin HTML shell, external CSS, local JS assets and explicit dependency injection are conventional, reasonable choices for a static browser application. Three.js documents an HTML entry plus module-based main.js and supports both CDN and build-tool workflows; Stellarium Web Engine documents separate algorithm, module, projection and utility areas. The project is following the same broad separation-of-responsibilities principle, not copying either project's full architecture.
- Current state is an incremental modularization, not a completed modular architecture. content/js/main.js remains 58,380 characters / 573 lines and still owns most scene setup, shared state, sensors, ground/map, UI, effects, updateSky() orchestration and the frame loop. The new astronomy modules are leaf calculation/data services; there is not yet a clear application state/context boundary or subsystem lifecycle ownership for scene/input/ground/UI. This is intentional and preferable to mechanically splitting highly coupled functions.
- Stage 9 planet-ephemeris.js is notably small (367 characters) and mostly dispatches between Astronomy.Equator and the dwarfEquator service. It is acceptable as an explicit boundary but is the thinnest extraction so far; do not use it as precedent for creating a module for every small helper. Reassess grouping when adjacent responsibilities are extracted. No rollback is justified solely because a module is small.
- The current ES-module/CDN arrangement is a pragmatic compatibility-preserving transition: the existing classic Three.js r128 and Astronomy Engine 2.1.19 scripts load before the local module, which reads their globals explicitly. Three.js currently recommends npm plus a build tool for most projects but still documents CDN-based static hosting. Keeping the established CDN setup avoids mixing a dependency migration into this structural refactor. Revisit a bundler only when dependency management, testing, or asset processing makes it worthwhile. Validate actual target-device browser behavior before relying on assumptions about its installed Chrome version.
- Validation so far is useful but bounded: each extraction was syntax-checked and compared against its pre-extraction logic using deterministic Astronomy stubs. These parity checks show that code movement preserved the tested calculations under the stubs; they do not validate the real Astronomy Engine API/runtime, scientific accuracy, rendering, sensor behavior, frame timing, or Android-device compatibility. The parity harnesses are ad hoc rather than a committed repeatable test suite. Before major subsystem extraction, add durable automated checks and obtain real-browser/device validation where possible.
- Modularization does not itself advance astronomical accuracy or user-visible capability. The approximate two-body dwarf-planet model remains approximate; time/location propagation, sensor calibration, rendering and actual sky alignment still need independent scientific/runtime validation. Keep feature and accuracy work tied to the original product goal rather than allowing module count to become a goal.
- Decision for next phase: pause further micro-extractions. First establish repeatable tests and inspect explicit ownership/API boundaries for the high-coupling runtime systems. Then extract cohesive subsystems (orientation/input, ground/map, scene/effects, UI) only when their state, initialization, update and cleanup responsibilities can be stated clearly. Keep frame-loop ordering explicit; keep main.js as the composition root over time, not as a new shared-global dumping ground. Do not extract updateSky() wholesale. No application source code was changed as part of this review.


## Stage 10A — automated testing foundation (2026-12-04)
- Added a minimal root package.json with `npm test` mapped to `node --test tests`, requiring Node.js 20 or newer and introducing no third-party test dependencies. Kept the root package in CommonJS default scope so the existing legacy `dev/tools/smoke-test.js` remains compatible. Added `content/package.json` and `tests/package.json` as narrowly scoped ES-module markers for the browser source modules and test files.
- Added `tests/structural.test.js`: unique HTML IDs; literal main.js DOM lookups resolve; local HTML assets exist; classic Three.js/Astronomy Engine CDN scripts precede the module entry; recursive local ES-module imports and module-relative worker URL resolve.
- Added `tests/catalog-integrity.test.js`: body catalogue uniqueness and required metadata; Galilean moon metadata; finite/bounded Kepler records; positive orbital periods with matching radius records; finite fixed-star coordinates and valid constellation indices. Added `tests/README.md` with scope and limitations.
- Added `.github/workflows/test.yml` for pull requests and test/configuration-only pushes. Added `npm test` to `.github/workflows/publish-pages.yml` before the Pages repository checkout/copy step, so application-source pushes cannot publish if the suite fails. The publish workflow retains its existing copy/deploy behavior. The workflow copies only sky.html and content/css/content/js, so content/package.json is not published.
- Initial CI attempt exposed an integration issue: root-level `"type":"module"` caused Node's default test discovery to execute the pre-existing CommonJS `dev/tools/smoke-test.js`, which failed on `require`. Fixed this without altering that legacy tool: removed root module scope, limited discovery to `tests`, and scoped ES-module package markers to `content` and `tests`. Updated test triggers accordingly.
- Final GitHub Actions test run 47294807951 completed successfully on commit 3a9328374a5ee3f651e9b6f8ee90a69b939a2aa7: 10 tests passed, 0 failed, on Node 20.20.2. The publishing workflow run 47294679548 also completed successfully; its automated-test step and publish-copy step both succeeded. This validates structural/catalogue checks and CI integration only. No browser runtime, astronomy-library runtime, scientific-accuracy, rendering, sensor, or physical Samsung Android 9 / Chrome test was performed.
- No application behavior or canonical HTML/CSS/JS source was changed. Stage 10B (repeatable astronomy parity/reference tests) and Stage 10C (Playwright browser startup/integration tests) remain future work.


## Stage 10B1 — astronomy module regression coverage (2026-12-04)
- Added `tests/astronomy-contract.test.js`, a deterministic test-double suite for the five extracted calculation modules. It asserts the dwarf circular-orbit geometry at a known epoch, fixed-star output ordering/typed arrays, orbit sampling branches and interval cadence, Galilean moon vector composition, and planet/dwarf dispatch ordering.
- The tests inject stubs rather than loading Astronomy Engine. They are intended to catch accidental contract/control-flow regressions during refactoring; they are not a scientific accuracy benchmark and do not validate the CDN library's real runtime.
- Updated test documentation with the boundary between contract checks and reference accuracy checks. JPL Horizons is the intended independent reference source, but numeric reference fixtures are not yet included. Before adding them, match Horizons observer center, epoch/time scale, ICRF/of-date frame, apparent/astrometric quantity, and tolerances to the Astronomy Engine output semantics.
- Final CI: run 47296327636 passed 15/15 on Node 20.20.2. No app source changes, deployment, browser, or physical-device test.
- Remaining Stage 10B work: independently sourced numeric reference cases, especially standard bodies, Moon, Galilean moons, and the approximate dwarf-planet path (which must be evaluated separately and clearly labelled approximate).


### Stage 10B1 follow-up — dwarf geocentric light-time check
- Extended the dwarf test to cover the geocentric vector calculation: Earth heliocentric vector subtraction, one light-time iteration, and expected time-shift behavior. The test derives the expected light-time from the first geocentric range and accounts for JavaScript Date's millisecond resolution.
- Final CI run 47296837547 passes all 16 tests (Node 20.20.2). This remains a deterministic stub test, not validation of the Astronomy Engine implementation or the scientific quality of the custom dwarf orbit.


## Provider-neutral moving-object ephemeris boundary (2026-12-04)
- Added `content/js/astronomy/equatorial-position.js` as the shared position-record contract: stable target ID, Unix-millisecond epoch, equatorial-of-date frame, RA degrees, declination degrees, optional AU distance, explicit geocentric/topocentric origin, and provider ID.
- Added provider adapters: `astronomy-engine-provider.js` wraps the existing `Astronomy.Equator(target,date,observer,true,true)` call and labels its output topocentric; `kepler-orbit-provider.js` wraps the existing custom two-body dwarf calculation and labels its output geocentric.
- Reworked `planet-ephemeris.js` into a provider registry dispatcher. Body descriptors now declare a provider key and provider-specific configuration. The dispatcher only calls `calculate(body,{date,observer})` and preserves catalogue order; it no longer knows about Astronomy Engine or Kepler elements.
- Galilean moon calculations retain their efficient batch path but normalize each output to the same shared record, with geocentric origin.
- `main.js` consumes the shared record and converts RA degrees back to hours only at the Astronomy Engine Horizon API boundary. Existing Horizon, rise/set, distance/angular-size, scene and frame orchestration remain in place.
- Fixed-star bulk coordinates intentionally remain a typed-array interface. Do not force high-volume catalogue output into per-object records without a demonstrated benefit.
- Added deterministic tests for record units/metadata, direction-only records without distance, both current provider adapters, registry routing/order/missing-provider behavior, and normalized Galilean moon output. Final publish workflow run 47299464246 passed all 20 tests and completed its publish steps. The first run caught a missing Galilean target-name binding; corrected before the passing run.
- This is an initial moving-object provider boundary, not a universal interface for every future object type. New objects still require suitable data and a valid calculation model. JPL is optional independent accuracy evidence, not a provider or modularity requirement. No new celestial object or ephemeris algorithm was added. No real-browser or physical Samsung Android 9 / Chrome runtime test was performed.

## Fixed-star boundary review and orientation sensor acquisition extraction (2026-12-04)
- Fixed stars deliberately remain on the existing bulk `Float32Array` RA/Dec interface in `star-ephemeris.js`. It is already dependency-injected and returns catalogue-order arrays consumed directly by the renderer. Do not convert each star to a moving-body position object or add a provider registry without a concrete use case; that would add allocations/conversions and would not model fixed-star catalogue semantics better.
- Added `content/js/orientation-sensors.js` with `createOrientationSensorSource({window,onSourceChange,onReading,onError,onDeviceOrientation})`. It owns Generic Sensor API absolute/relative sensor construction, reading/error forwarding, device-orientation fallback listener registration, and cleanup via `stop()`.
- `main.js` retains DeviceOrientation event normalization, application quaternion storage/diagnostics, `devQuat`/`gsQuat`/`pickQ` source selection and hybrid fusion, screen correction, camera alignment/filtering, UI and frame-loop behavior. This is a deliberately narrow acquisition/lifecycle boundary; do not extract fusion or camera controls wholesale.
- Added `tests/orientation-sensors.test.js` for 60 Hz Generic Sensor setup/read forwarding, fallback event selection, fallback after both sensor errors, constructor failure fallback, and listener/sensor cleanup. Updated tests README.
- Test workflow [47301623834](https://github.com/for-development-work/space-view/actions/runs/47301623834) passed 24/24 tests on Node 20. Source publish workflow [47301578789](https://github.com/for-development-work/space-view/actions/runs/47301578789) succeeded; Pages repo `js/main.js` and `js/orientation-sensors.js` blobs match source; Pages deployment run [47301622964](https://github.com/for-development-work/for-development-work.github.io/actions/runs/47301622964) succeeded.
- Tests use fake sensors/events; no real browser sensor, visual, or physical Samsung Android 9 / Chrome test was performed. No quaternion fusion, alignment, rendering or astronomy calculation behavior was intentionally changed.
- Detailed interface and test scope: `dev/developers/chatgpt-dev/memory/orientation-sensor-boundary-2026-12-04.md`.

## Overpass map-data normalization extraction (2026-12-04)
- Ground/map remains too coupled for wholesale extraction (network/retry/progress, asynchronous geometry building, Three.js world scene, shared occlusion, map offsets, labels and minimap interactions). Added the pure boundary `content/js/map/overpass-data.js`: `createOverpassElementNormalizer(latitude,longitude)` returns a per-element normalizer for building/road records.
- Normalizer preserves the existing local projection scales, closed-building-ring removal, height fallback/clamp, road name preference, and the branch where an undersized building with a highway tag falls through to road handling.
- `main.js` calls the normalizer inside the existing async build loop. Async yielding every 40 elements, progress UI, Three.js extrusion/edge geometry, map scene, label creation and interactions remain unchanged.
- Added `tests/map-overpass.test.js` with five tests for building/road projection, ring handling, height defaults/bounds, names, ignored records and the legacy branch. One initial assertion used exact floating-point equality and failed at 222.64000000000001 versus 222.64; corrected the test to use tolerance without changing production math.
- Final test workflow [47302083672](https://github.com/for-development-work/space-view/actions/runs/47302083672) passed 29/29 tests on Node 20. Source publish workflow [47301975040](https://github.com/for-development-work/space-view/actions/runs/47301975040) succeeded (24 tests at that commit). Pages deployment [47302011615](https://github.com/for-development-work/for-development-work.github.io/actions/runs/47302011615) succeeded. Pages blobs for `js/main.js`, `js/orientation-sensors.js`, and `js/map/overpass-data.js` match source.
- No live Overpass/browser rendering or physical Samsung Android 9 / Chrome test was performed. Detailed boundary: `dev/developers/chatgpt-dev/memory/map-data-normalization-boundary-2026-12-04.md`.


## Modularization Stage 11C — map geometry buffer builder (2026-12-04)
- Added content/js/map/geometry-builder.js with createMapGeometryBuilder(THREE). It accepts Overpass elements, the existing injected per-element normalizer, and optional progress/yield callbacks; returns packed Float32Array buffers for building positions/normals/edges and road line segments, plus building/road records and counts.
- The module owns per-record geometry preparation only. It uses Three.js Shape, Vector2, ExtrudeGeometry, and EdgesGeometry, then disposes the temporary extrusion/edge geometries after capturing their typed-array data. It does not own final scene BufferGeometry/materials, world insertion, shared occlusion uniforms, labels, minimap or map UI.
- The existing async cadence is explicit in the injected callbacks: progress and yield occur on each 40th element before that element is normalized/processed. Building metadata is retained before extrusion, a failed building is isolated, and road segments retain the original point order and (east,0,-north) mapping.
- main.js now awaits the builder, assigns its building/road records to the existing minimap/label state, and creates/adds the final scene objects as before. Map rebuild cleanup now disposes both geometry and the per-object shader material.
- Added tests/map-geometry-builder.test.js (three tests) and updated tests/README.md. The initial CI run caught a signed-zero expectation mismatch in the test; the expected value was corrected to reflect the original negative-zero road Z coordinate. Test workflow 47303670768 passed 32/32 on Node 20. Publish workflow 47303738399 passed automated tests and publish. Re-fetched Pages blobs match source for js/main.js (a466ffebfd15839e07bbd9e87dea0abb98767a01), js/map/geometry-builder.js (b82c00ef4cca44cc397272fade378b7225595328), and js/map/overpass-data.js (46d35418d1e9ac31b10f0482b15b12c42590c4f2).
- No browser rendering, live Overpass, or Samsung Android 9 / Chrome test. The fake-Three tests establish module contracts and buffer/lifecycle expectations only, not compatibility/performance on the actual Three.js r128 browser runtime.
- Next review: determine whether a cohesive map-resource owner can own replacement/disposal without absorbing world/occlusion/minimap state. Otherwise pause map extraction and review another subsystem boundary. Do not split buildMap mechanically.


## Modularization Stage 11D — map scene-resource lifecycle owner (2026-12-04)
- Added content/js/map/scene-resources.js, exporting createMapSceneResources({THREE,scene,createMaterial}). The factory owns the three possible final map render objects: building Mesh, building-edge LineSegments, and road LineSegments. It creates BufferGeometry/BufferAttributes, obtains one material per object through the injected factory, disables frustum culling as before, and adds objects to the injected scene.
- Exposes replace(buffers) and clear(). Both replacement and explicit clear remove each owned object from the scene and dispose its geometry and material. Empty buffers are skipped. If partial construction/insertion fails, the new partial set is cleaned and the error is rethrown.
- Injected scene and material factory keep shared world scene and shared occlusion uniforms outside the module. No shader/material implementation, scene ownership, network, map offset, labels, minimap or UI moved.
- main.js clears the owner at the start of map rebuilding and calls replace after geometry-builder completes. Removed the mapObjs array and inline final geometry/material creation/disposal. The existing mk3() shader material factory remains in main and is passed as createMaterial.
- Added tests/map-scene-resources.test.js with four deterministic fake-Three tests for object type/attributes/material flags, replacement/clear disposal, empty buffers and partial failure cleanup. Updated tests README.
- Test workflow [47306721765](https://github.com/for-development-work/space-view/actions/runs/47306721765) passed 36/36 on Node 20. Publish workflow [47306717647](https://github.com/for-development-work/space-view/actions/runs/47306717647) passed tests and publish; its npm test log also reports 36/36. Published Pages blob matches: main.js 93179a5dbf87cc865bb3c5e226135306be6becd3; scene-resources.js 4523566ca07c99ba0cb1e74b4303fafbff094325; geometry-builder.js b82c00ef4cca44cc397272fade378b7225595328; overpass-data.js 46d35418d1e9ac31b10f0482b15b12c42590c4f2.
- No live Overpass, browser rendering, actual Three.js r128 runtime, or Samsung Android 9 / Chrome test. Test doubles do not prove GPU resource behavior or performance on the target phone.
- Next review: inspect label SpriteMaterial/CanvasTexture creation and cleanup as a separate lifecycle. Do not extract map networking, label positioning, minimap drawing, or shared occlusion as part of this resource module.


## Modularization Stage 11E — map-label sprite resource owner (2026-12-04)
- Inspected the current map-label path in `content/js/main.js`. The map-label lifecycle is separable, but label selection/placement and per-frame visibility/scale are not: `makeLabels()` depends on map building/road records and chooses the nearest 40 named buildings plus up to 25 nearest distinct road names; `updateLbl()` depends on world offset, camera FOV and the shared occlusion minimum.
- Added `content/js/map/label-resources.js`, exporting `createMapLabelResources({THREE,scene,document})`. It owns the existing 512×64 canvas drawing/font-fit treatment, CanvasTexture and SpriteMaterial creation, Sprite positioning/renderOrder, insertion into the injected world scene, iteration over owned sprites, and clear/disposal. It disposes both texture and material when labels are cleared, fixing the prior rebuild path that removed old sprites without disposing either GPU resource.
- Integrated in `main.js`: `makeLabels()` retains all building/road label selection and placement decisions and calls `mapLabels.add()`; `updateLbl()` retains distance/occlusion visibility and camera-dependent scaling and iterates via `mapLabels.forEach()`; map rebuild calls `mapLabels.clear()`. Removed the old inline canvas/sprite factory and `lblObjs` list. No map networking, geometry, minimap, world positioning, shared occlusion, label content, placement, visual styling, or frame-loop ordering was intentionally changed.
- Added `tests/map-label-resources.test.js` covering canvas dimensions/styling, font-size fitting, sprite placement/material flags, scene membership, iteration, repeated clear/disposal, and partial scene-insertion failure cleanup. Updated `tests/README.md`.
- Source commits: module `a2b38f33a8d2d94834ed3ce7a718cebe85273786`; main integration `a70a4f3a46e4e645a013f5e06b8fa631bc30a0ca`; tests `3fab414d9d42d5d7af1d21853c0398d004a92c9a`; README `49eb04b498e957dd4e2e3fe9c708a7365ab969fa`; final test-triggering test update `ba2ce5859536622df323954d5991a7b3afe4f194`. The full test workflow was triggered for the final commit; result pending at time this note was written.
- No browser rendering, live Overpass, actual Three.js r128 runtime, or physical Samsung Android 9 / Chrome test has been performed. Test doubles validate module contracts/resource disposal, not actual GPU behavior or device compatibility.
- Next: wait for CI and verify Pages publication/source asset blobs. After this extraction, pause map micro-extractions and review remaining map responsibilities as a whole before selecting another boundary.

- Validation/deployment follow-up: test workflow [47308537124](https://github.com/for-development-work/space-view/actions/runs/47308537124) passed 41/41 tests on Node 20. Publish workflow [47308437144](https://github.com/for-development-work/space-view/actions/runs/47308437144) completed successfully with its pre-publish test gate. Published Pages blobs exactly match source for `js/main.js` (`5b3d0d43aaaed42d719d5c81e2815840d2244554`) and `js/map/label-resources.js` (`5525cfce9a4996e57fda193bfcfdb2a0fa6ed2f3`). This is deployment verification only; browser/physical-device testing remains unperformed.

 
## Modularization Stage 11F — camera stream acquisition owner (2026-12-04)
- Added `content/js/camera-stream.js`, factory `createCameraStreamSource({mediaDevices,video})`. The module owns `getUserMedia(constraints)`, video `srcObject` attachment, active stream tracking, track shutdown, and detachment.
- Uses a monotonically increasing request generation. `start()` supersedes prior active/pending work; `stop()` invalidates pending work and stops the active stream. A stream resolving after invalidation has all tracks stopped and is never attached. A stale rejected request resolves as null rather than surfacing an obsolete error.
- `main.js` retains camera selector, requested rear-facing ideal constraint, video display style, canvas opacity, and existing permission-error messaging. No camera rendering/compositing or general startup/permission UI was extracted.
- This fixes a real asynchronous race: a pending `getUserMedia()` could resolve after the user selected Off and reactivate the camera. The owner makes Off authoritative even if acquisition resolves later.
- Added seven deterministic tests in `tests/camera-stream.test.js` for constraints/attachment, multi-track disposal, stop-before-resolution, overlapping requests, active failure, stale failure and unsupported capture. Updated tests README.
- Test workflow [47310636759](https://github.com/for-development-work/space-view/actions/runs/47310636759) passed 48/48 on Node 20. Publish workflow [47310595541](https://github.com/for-development-work/space-view/actions/runs/47310595541) completed successfully, including test and publish steps. Re-fetched Pages blobs match source: main.js `4f6d37fcf514baa76afc7c9eb42f302ef780a4c6`; camera-stream.js `0805a2f84dd41ce8d6505d8396d5b3a172c27117`.
- No browser camera-permission/runtime or video-playback test and no physical Samsung Android 9 / Chrome validation. Fakes establish acquisition/race/resource contracts only.

- Deployment follow-up: the GitHub Pages repository's Pages build/deployment workflow [47310635004](https://github.com/for-development-work/for-development-work.github.io/actions/runs/47310635004) completed successfully for the newly published site commit. This is deployment confirmation, not a browser camera test.


## Automated validation architecture — Stage 12A (2026-12-04)
- Existing deterministic Node tests remain the fast unit/contract layer for extracted modules and structural references.
- Added ESLint 9.20.1 `no-undef` checking through `eslint.config.mjs` for all app JS and test JS. It is intentionally not a style or unused-variable gate. Browser/worker globals are explicit; the eclipse worker's `Astronomy` global comes from its `importScripts()` dependency.
- `npm run check` runs `npm test` then `npm run lint`. Both the test workflow and Pages publishing workflow invoke this combined gate. Test workflow filters include app JS, HTML, tests, package and lint configuration changes.
- This catches undeclared lexical references (e.g. a helper removed during a refactor but still called by main.js). It does not catch arbitrary runtime TypeErrors, undefined object properties, mismatched parallel arrays, asynchronous failures, browser API incompatibilities or rendering issues.
- Stage 12A code/config changes: package scripts `df141fb3ee4ed7925accc91ceafd6593df577def`; test workflow `afa9fbfc7d04c257cbea32448f93a5c69565b056` and follow-up `c1eb2c2219ed9c237f083984ac4df640488a2200`; publish gate `09c41349bcdeab2070e2345000f9ebccede13aea`; lint config `09d945d70f34fc8a400dec6037e58356af2e8981`; README `b3ccb946db654e07d6e223b56bbe655ff1e9082d`.
- Execution not yet confirmed: npm registry DNS was unavailable in the development container, and workflow-run lookup returned no run for the latest commits. Do not report a pass until CI reports one.
- Next layer: headless-browser startup/first-frame smoke test with deterministic geolocation, orientation and network mocks, collecting uncaught page errors and unhandled promise rejections. This remains distinct from actual Samsung Android 9 / Chrome verification.


### Stage 12A follow-up — map builder integration defect found by lint
- First lint run exposed `buildMapGeometry` as undefined at main.js:249. The `createMapGeometryBuilder` factory import existed, but the factory was not invoked.
- main.js now initializes `const buildMapGeometry=createMapGeometryBuilder(THREE)` beside the map resource owners. Structural regression coverage checks initialization and awaited invocation.
- Fix commit `5e03fcf42d53a3f50afa6cf3a0bbb7f92085a7e5`; test `f7fcce197dd67f440d7046285d3a9a93d81d8078`; README `bc8c6bb6713121e79d36991bb67c285ebc27a246`.
- Publish workflow [47315305087](https://github.com/for-development-work/space-view/actions/runs/47315305087) passed 49/49 Node tests and ESLint no-undef, then published. Deployed main.js SHA matches source. No browser/live map/Android test was performed.


## Automated validation architecture — Stage 12B (2026-12-04)
- Added a real browser execution layer after the Node unit/contract tests and ESLint no-undef layer. The browser smoke harness is tests/browser-smoke.mjs and uses only Node built-ins plus Chrome DevTools Protocol; no Playwright/Puppeteer dependency was added.
- Serves content/ locally and launches stable headless Chromium with software WebGL. It opens sky.html and loads the production Three.js r128 and Astronomy Engine 2.1.19 CDN scripts.
- Deterministic browser environment: grant geolocation permission, override position to 37.7749/-122.4194 (5 m accuracy), intercept Nominatim reverse lookup and Overpass requests, and return controlled JSON with CORS headers. Presses the actual Start button.
- Assertions: application animation loop advances; location reaches the info display; reverse-geocoded address reaches the location display; no Runtime.exceptionThrown and no unhandledrejection; empty Overpass payload builds an empty map successfully.
- package.json scripts: npm test now uses explicit tests/*.test.js glob for Node 22 compatibility; npm run test:browser runs the browser harness; npm run check runs unit tests + ESLint + browser smoke. Developer runtime requirement is Node >=22 because Node 22 supplies the built-in WebSocket API used by the CDP client.
- Both test.yml and publish-pages.yml set up Node 22 and stable Chrome. The Pages workflow invokes the combined check before copying the site. No app source was changed and no publish was initiated by this test-only stage.
- Passing CI run 47327865356: 50/50 Node tests, ESLint no-undef, and browser smoke all passed. Browser reported 12 RAF frames, observer 37.775°, -122.419°, mocked address Test Road / Test District / Test City / Test Country, and 0 buildings / 0 roads; zero uncaught exceptions and unhandled promise rejections.
- The publish workflow's first post-change attempt 47327548187 failed before publishing because Node 22 no longer accepted the prior node --test tests directory argument. package.json was corrected to node --test tests/*.test.js and the independent test workflow then passed. The publish gate itself has not yet been re-run successfully after this correction.
- Not covered: Samsung Android 9 / Chrome physical device, orientation sensor hardware, camera permissions/video, actual GPS, live Nominatim/Overpass, populated map rendering, pixel/visual correctness, or ephemeris accuracy. Browser smoke is desktop Chromium runtime evidence only.


### Stage 12B record clarification
- Handoff check: test workflow 47315701181 subsequently completed successfully; the Stage 12A map-builder structural assertion is confirmed passed.
- Clarification on publishing: Pages workflow 47327548187 was triggered by the workflow-file update, but its automated-check step failed before the Pages repository checkout and publish steps. Therefore no Pages deployment occurred; saying the workflow was not initiated would be inaccurate.


### Stage 12B final Pages-gate verification
- After the Node 22 test command correction, Pages workflow [47328362628](https://github.com/for-development-work/space-view/actions/runs/47328362628) completed successfully. It passed the combined Node tests, ESLint, and headless Chromium smoke test, then checked the Pages repository. The publish step reported "Pages already contains the latest sky.html build" and exited successfully; no site files changed and no new deployment was necessary.
- Stage 12B is therefore confirmed in both the independent test workflow (47327865356) and the complete Pages pre-publish gate (47328362628).
