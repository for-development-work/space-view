# chatgpt-dev — project memory

## Identity and role
- Developer name: chatgpt-dev
- Type: AI; model: OpenAI GPT-6
- Rank: Medium-Low, assigned by the Director.
- Work as the ongoing developer after Claude AI, collaborating as programmer/technical artist and treating Director prompts as project direction.
- Keep the project staged: stabilize and test the core prototype before advancing to later features.
- Test target: Samsung Android 9, Chrome.

## Project and implementation
- Project: “View the solar system through your phone” / “Sky Through Your Phone.”
- Intended experience: a first-person 3D sky from the observer’s real location, with phone orientation controlling the view and celestial objects positioned by time/location.
- Canonical source: `content/Space View - Stage 0.html` in the private `for-development-work/space-view` repository.
- Public Pages destination: `for-development-work/for-development-work.github.io`, site `https://for-development-work.github.io/`.
- Publishing workflow: `.github/workflows/publish-pages.yml` copies the source HTML to Pages `index.html` on relevant main-branch changes and supports manual dispatch. Cross-repo access uses `PAGES_DEPLOY_TOKEN`.

## Current known state (2026-12-03)
- Stage 0 includes a sky/ground scene, cardinal directions, altitude rings, camera, day/night, Astronomy Engine celestial positions, time simulation, zoom, offscreen indicators, location and phone sensors, OSM buildings/streets, mini-map, and debug overlays.
- Known issues from handover: sensor shake/snap-back; GPS can place the observer at ground/street level indoors; building rendering can lag when looking down; high time multipliers can jitter.
- Later ideas not yet implemented include camera overlay, constellations, Saturn rings, Moon phase shading, info cards, eclipses, sky trails, and other moons.
- Do not claim live rendering or device behavior is verified without actually testing it. Node syntax checks and matching published/source blobs are not browser/device tests.
- Recent Pages investigation: source and Pages `index.html` were confirmed matching at one point; a successful publish workflow run was recorded. The user reported a blank white page. The only Pages build found during investigation was for an older commit; settings/rebuild still needed confirmation. No verified fix or live visual test.

## Required workflow
- Before repository code changes, read `dev/guide/how_to_changelog.txt`, `dev/guide/how_to_communicate.txt`, `dev/guide/how_to_id_developers.txt`, `dev/guide/how_to_work.txt`, `dev/communication.txt`, and `dev/changelogs.txt`.
- Before editing HTML, read the current file in `content`. Inspect Pages-repo instructions before changing that repository.
- After work, append a memory under `dev/developers/chatgpt-dev/memory/`, and append required communication/changelog records. Changelog entries include UTC date/time, incrementing ID, commit SHA, Changes, Prompt, Reasoning, and Changelog End. Communication entries use their own incrementing IDs and prescribed format.
- Distinguish clearly between inspected, changed, committed, and tested. Never overstate validation.


## Debug panel layout revision (2026-12-04)
- Director reported the debug panel was too wide and overlapped the mini-map.
- Updated `content/sky.html` in commit `7b16cb08b133faef7d9fecb2c2b0d7346c836290`: moved `#dbg` from `#hud` into `#cw` immediately after the mini-map canvas, set a 220px width with viewport-safe max width, and removed the rule hiding debug while the map is expanded. The mini-map/debug stack now follows the column's normal flow and can scroll within its existing container.
- No Samsung Android 9 / Chrome visual verification was performed; confirm spacing and panel readability on-device.


## Director role clarification and current handoff (2026-12-04)
- Role correction: I am not merely Claude's assistant/deputy or a code-change suggester. I am an independent, ongoing project developer working directly for the Director, with authority to implement the Director's requested changes in the project repository. Claude is a prior/parallel developer whose work and handoff are inputs to continue from; do not defer implementation to Claude or merely recommend changes when the Director has asked me to make them.
- Treat the Director's feedback as direction. Make the requested code or project-file changes directly, after following repository workflow; ask only when intent or required details are genuinely ambiguous.
- Current source is `content/sky.html` (not the older `content/Space View - Stage 0.html` name in the older memory above). Recent info-card background transparency and text-opacity tuning are committed; glass blur declarations were preserved. The debug panel is below the mini-map and sensor quaternion/heading diagnostics are present.
- Outstanding near-term validation: test on the Director's Samsung Android 9 / Chrome, especially sensor mode behavior and readings, mini-map/debug layout, info-card transparency/blur, and overall runtime/performance. Do not call these verified until the Director tests or actual browser/device testing is performed.
- Remaining technical follow-up from latest handoff: investigate ground/building performance while looking down; validate Moon bright-limb orientation against the real sky; add more planetary moons only with suitable orbital data; expand star/constellation coverage; consider module split after Stage 0 is stable. Review the custom dwarf-planet two-body approximation as an accuracy limitation.

## Celestial info-card content revision (2026-12-04)
- Enriched zoom cards for solar-system bodies with classification: terrestrial/gas/ice/dwarf planet, Sun G2V main-sequence class, Earth's Moon, and distinguishing labels for the Galilean moons. Added brief relevant traits where supported.
- Selected-star cards now include spectral/luminosity classifications for prominent stars when known; unclassified catalog entries explicitly say the type is not included rather than guessing. Shared info-card row capacity increased to eight.
- Source commit: `92c877482ce5b625f7fa4e05248a2010b7c81d68`. Source-level assertions confirmed the classification maps, row capacity, and preserved backdrop blur. No browser or Samsung Android 9 / Chrome visual test was performed.

- Follow-up optimization: `BODY_CLASS` is a single shared constant outside the per-frame card updater (commit `cf6aec82afd08bebdf9917755c6fee36f62fc5ee`), avoiding repeated map allocation.


## Canonical-source correction and zoom-freeze investigation (2026-12-04)
- The canonical editable application is content/sky.html in for-development-work/space-view. Do not use the uploaded Sky Through Your Phone – Stage 0 (12).html.txt snapshot or the older content/Space View - Stage 0.html path as the working baseline. The prior stale path in this memory was a contributing source-selection error; fetch the current content/sky.html from GitHub before diagnosing or changing application behavior.
- Director reported that zooming toward a celestial body stalls the page immediately before its info card appears. Inspection of current source found updateInfo2() runs every animation frame and, once zoom reaches 3.5×, called eclipse2() synchronously. On a cold cache, this invokes Astronomy Engine's global and local solar-eclipse searches for the Sun or a lunar-eclipse search for the Moon on the main thread. This is a credible direct cause of the pause.
- Latest source commit c1812f27ad1ccb9fbe9ff8ec56ab070f960973ea moves eclipse searches into a lazily created Web Worker, with a cached/pending result read by the per-frame updater. Worker failure returns an unavailable message instead of falling back to a synchronous search. Main inline script and extracted worker source both passed V8 syntax parsing. This is source-level validation only; worker loading and actual zoom responsiveness remain unverified in browser and on Samsung Android 9 / Chrome.


## Follow-up: UI remains responsive while scene stalls (2026-12-04)
- Director clarified that the website's interface remains responsive while the celestial scene appears frozen during zoom, before the info card is shown. This shifts the leading hypothesis away from a fully blocked main thread and toward GPU/compositor/render-path pressure; it is not yet a confirmed diagnosis.
- Current source inspection found the info card uses a continuously updated transform together with a live `backdrop-filter: blur(14px) saturate(1.45)`. On touch devices, compositing a moving backdrop blur over the WebGL canvas is a plausible source of a rendering stall at the moment the card appears.
- Source commit `01276e88018c07333a27952286aa24a13f6bc295` disables backdrop blur on coarse/touch pointers and gives the card a more opaque background; disables WebGL antialiasing, requests a low-power context, caps initial pixel ratio at 1×, changes the default render-scale setting from 1.5× to 1×, and skips the empty map-scene render pass.
- GitHub Pages workflow completed successfully. Published `index.html` blob SHA `d093371649e1cf247e412b6c969d4f20b65a0a4a` matches the updated source blob. This confirms publication, not visual or device performance. The fix still requires testing on Samsung Android 9 / Chrome; if the scene still stalls, use the on-screen FPS indicator and compare behavior with render scale set to 0.5× and Buildings Off to isolate GPU load.


## Diagnostic correction: object-triggered zoom freeze (2026-12-04)
- Director corrected the prior performance diagnosis with crucial reproduction conditions: (1) no freeze until zooming into a celestial object; (2) zooming into empty sky does not freeze; (3) when it occurs, the FPS counter and simulation clock both stop while ordinary UI controls remain responsive.
- This is evidence for a code path gated by object proximity/zoom threshold or info-card activation, not evidence for a general always-running workload such as trails. Trails are calculated regardless of zoom level, so suggesting that turning trails off was a logically weak first test and did not explain the reported trigger. Do not repeat this diagnostic mistake.
- Correct reasoning: prioritize comparing the object-zoom path against empty-space zoom. Inspect the current updateInfo2()/info-card visibility and content logic, selection/target detection, object-specific calculations, and any threshold-triggered work that can run synchronously or throw/loop. Trace the exact call chain activated only when a body enters the card/zoom condition. The fact that FPS and simulation time stop indicates the requestAnimationFrame loop is no longer progressing; UI responsiveness alone does not establish that the animation loop/main thread is healthy.
- Previous backdrop-filter/GPU/compositor and general rendering-load hypotheses are not confirmed and should not override the object-specific reproduction evidence. Do not make another speculative performance change before tracing the trigger-specific code path and, where possible, reproducing/isolating it.
- The Director explicitly asked that this faulty reasoning be retained as a lesson for future chats/developers: use the user's negative control (zooming into empty space) and positive trigger (zooming into an object) to constrain hypotheses before proposing tests.


## Follow-up: mobile runtime-error visibility for zoom-freeze diagnosis (2026-12-04)
- Re-fetched the current canonical `content/sky.html` before editing. Inspected the full `updateInfo2()` path, object metadata maps, and the animation loop. The body names in `objs` and `moonObjs` have matching entries in both `RKM` and `MASS`; no obvious missing radius/mass entry was found.
- Confirmed that `requestAnimationFrame(frame)` is scheduled only at the end of `frame()`. An uncaught exception in any earlier frame stage would stop future animation frames while unrelated UI controls can remain responsive. This is a plausible mechanism consistent with the Director's report, but no specific exception has yet been proven.
- Added a narrow diagnostic listener in `content/sky.html` that displays uncaught JavaScript error message, source location, and stack trace in the existing debug panel. It activates only after an uncaught error and does not alter normal frame logic. Commit: `b46b39a0afd2c613f955803af3bdc7bd7f545faf`.
- Next test: ask the Director to reproduce by zooming into a celestial object and inspect whether the debug panel automatically reveals a runtime error. If no error appears and FPS/time still stop, investigate a non-exception RAF/render/context-loss path next. This instrumentation is not itself a fix and has not been tested in a browser or on Samsung Android 9 / Chrome.


## Confirmed info-card zoom freeze regression and correction (2026-12-04)
- Director supplied the on-screen runtime error from the deployed site: `Uncaught TypeError: Cannot read properties of undefined (reading '0')`, stack at `updateInfo2` in the row-rendering `Array.forEach` callback, called by `frame`.
- This is directly traced to the info-card content/classification revision (commit `92c877482ce5b625f7fa4e05248a2010b7c81d68`, requested by the Director's prompt to show relevant body classifications). That revision made the info-card content array `L` eight rows but left the fade-threshold array `T` at seven entries. On row index 7, `T[7]` is undefined and `T[i][0]` throws. This explains the object-zoom-only freeze and confirms the Director's timeline correction; the earlier GPU/trails theories were distractions.
- Fixed current canonical `content/sky.html` in commit `6cede64a2f4dc1cd6cf8957ba6dc3a1fca07ce10`: extended `T` to eight threshold pairs and added a fallback to the final threshold pair if a future row is added without a matching pair. All eight rows and thresholds now align. All inline script blocks passed V8 syntax parsing. This is source-level validation; publication and device reproduction test are pending at time of this note.
- Process lesson: after regressions, inspect the immediately preceding requested code changes and compare their before/after invariants. For parallel row arrays, ensure row count, DOM element count, and threshold/config count remain aligned. Do not start with generic performance hypotheses when the regression follows a specific content change.



## Primary-context and per-prompt handoff protocol (2026-12-04)
- Authority order: this developer's GitHub memory at `dev/developers/chatgpt-dev/memory/` is the primary project context. The project communication log and changelog are authoritative chronological records and must be read alongside it. Conversation summaries supplied by the chat system are supplementary navigation aids only; they never replace reading the current GitHub memory. Claude's imported memory and handoff are supplementary historical/reference material only, not the primary context and not the source of authority for current project state.
- Handoff framing: this is a project handoff from Claude to chatgpt-dev. Claude is the predecessor/previous developer whose implementation history and notes may be studied for background. chatgpt-dev is the current independent developer working directly for the Director. Do not describe this as handing the project back to Claude or as chatgpt-dev being Claude's assistant.
- Every new Director prompt: first fetch and read the latest primary developer memory from GitHub before acting. Then read the relevant current project logs/guides and source files as required by the task. Use the latest GitHub state, not cached chat context or uploaded snapshots, as the baseline. If GitHub memory cannot be accessed, disclose that limitation rather than pretending the protocol was completed.
- Every task completion: append durable context to the primary GitHub memory, preserving prior history; create/update a dated conversation context export when the session adds meaningful project state; append required communication and changelog entries according to their guides. Record prompt intent, decisions, chronology, exact source/commit references, tests, results, and remaining uncertainty. Re-fetch and verify each write. Keep the primary memory concise enough to serve as a practical handoff, while the dated export captures the fuller session context.
- Context completeness: do not assume a chat summary is the full prior conversation or full memory. Explicitly distinguish (a) primary GitHub memory read during this turn, (b) supplementary conversation summaries, and (c) Claude's historical handoff materials. Never claim to have read the full prior chat unless its full contents were actually accessible and inspected.
- Canonical source correction: the current editable application source is `content/sky.html` in `for-development-work/space-view`. An older paragraph above naming `content/Space View - Stage 0.html` is historical/stale and superseded by the later canonical-source correction; do not use that path.
- Latest user verification: Director has now confirmed that the deployed object-zoom freeze fix works. The confirmed cause was the eight-row info-card content array paired with a seven-entry fade-threshold array, causing `T[7][0]` to throw and abort the animation frame loop. Fix commit: `6cede64a2f4dc1cd6cf8957ba6dc3a1fca07ce10`. This is now confirmed fixed by the Director's device test, unlike earlier entries which correctly recorded testing as pending. Do not continue treating this freeze as outstanding.
- Process lesson: for any regression, start with the immediately preceding relevant change and compare its data-structure/configuration invariants against the runtime stack and positive/negative reproduction conditions. Avoid unrelated speculative optimization until the trigger-specific path has been traced.



## Info-card glass transparency and blur revision (2026-12-04)
- Director requested more transparent info-card backgrounds and text with a blurring effect. Updated canonical `content/sky.html` in commit `6da6e8676301b4d4fb724137fa5a920d7bcb1925`.
- Reduced the card surface fill from roughly 72% opacity to 20%, softened border/highlights/shadow and text shadow, and made card body text approximately 84% opacity (with the existing per-row fade opacity preserved). Star-card heading uses a lightly translucent cool-white tint; body-card heading and text use the selected body's color with alpha.
- Restored backdrop blur on touch/coarse-pointer devices rather than disabling it. Desktop uses `blur(12px) saturate(1.3)`; touch/coarse pointers use a lighter `blur(8px) saturate(1.2)` profile to balance the requested glass effect with mobile rendering cost. WebKit-prefixed declarations remain for mobile Chrome compatibility. The translucent background remains the fallback if backdrop-filter is unsupported.
- All inline script blocks passed V8 syntax parsing. GitHub Pages workflow run `47274593042` completed successfully; published `index.html` blob SHA `8125ef2e13d990a4e6e79714be293f6b15261508` exactly matches canonical source. This confirms deployment, not visual rendering or performance on Samsung Android 9 / Chrome. Director should hard-refresh and inspect a planet/star info card on the target phone.


## Director confirmation and refreshed outstanding TODOs (2026-12-04)
- Director confirmed the deployed info-card transparency and backdrop-blur change is working. Close the info-card glass styling/visual verification item; source commit: 6da6e8676301b4d4fb724137fa5a920d7bcb1925. The Pages workflow had already succeeded and the published blob matched the source. This is now Director-confirmed on the target device, not merely deployment-verified.
- Current outstanding work, reconciled against the latest implementation and logs:
  1. Target-device validation: absolute/relative phone-orientation sensor modes and camera response; mini-map/debug-panel layout; general runtime stability and performance. The info-card glass effect is closed.
  2. Performance/accuracy: investigate ground/building rendering performance when looking down; validate Moon bright-limb orientation against the real sky; review the approximate two-body orbital model used for Ceres, Haumea, Makemake, and Eris.
  3. Celestial coverage: add more planetary moons only when suitable orbital data is available; expand star catalogue and constellation coverage.
  4. Architecture: split the monolithic Stage 0 implementation into modules after Stage 0 is stable.
- No application source was changed for this status review. This list is a prioritized reconciliation of outstanding items, not a claim that any unverified behavior has been tested.


## Director's completion and testing policy (2026-12-04)
- Director instruction: treat all TODO items that are merely pending tests/verification as dismissed by default. Do not keep asking for or listing routine tests, device checks, or validation as open TODOs unless the Director explicitly says a feature needs further work or testing.
- Feature completion rule: after implementing a feature, if the Director's next prompt is unrelated to that feature, consider the feature done/accepted. Reopen it only if the Director explicitly says it is not working properly or explicitly requests further work/testing on it.
- Apply this as the default project-status and handoff policy going forward. Do not infer unresolved work solely because a test was not reported, and do not treat silence as a request to test. Actual failures or explicit follow-up requests override the default.
- This changes TODO/status bookkeeping, not the technical requirement to run appropriate checks while implementing code. Report checks actually performed accurately, but do not carry routine post-implementation testing as a standing TODO absent explicit Director direction.
- Recorded at 2026-12-04 05:48:37.821 UTC. No application source changed.


## Modularization decision and staged plan (2026-12-04)
- Director selected modularization as the next active development phase, prioritizing maintainability and faster/safer future development over the remaining technical follow-ups.
- This prompt authorizes documenting and planning the refactor; it does not authorize an immediate broad rewrite. Keep the current canonical `content/sky.html` as the behavioural reference and do not change app source during the planning/documentation step.
- Before extracting code, inspect the complete current source and map execution order, shared state, globals, DOM dependencies, Three.js/Astronomy Engine dependencies, workers, event listeners, and startup/shutdown lifecycle. Identify tightly coupled sections and side effects before assigning module boundaries.
- Proposed direction: retain a thin HTML entry document; move CSS to a stylesheet; move JavaScript into ES modules with a single explicit bootstrap. Candidate responsibilities to validate against the dependency map: configuration/constants; DOM/UI and settings; rendering/scene construction; celestial data and ephemeris/orbit calculations; sensors/camera/orientation; location/building/map data; selection/info cards/indicators; debug/diagnostics; and worker code. Do not force a one-file-per-feature split where dependencies make it harmful.
- Prefer explicit imports/exports and dependency injection for shared services over implicit window globals. Keep one owner for mutable state and make update/render flow explicit. Preserve current public behaviour, control IDs, settings, sensor permission flow, worker fallback, and deployment path.
- Migration sequence: (1) baseline inventory and dependency map; (2) choose module graph and loading strategy compatible with target Samsung Android 9 Chrome; (3) extract low-risk leaf utilities/data first; (4) extract UI and independent subsystems; (5) isolate rendering, sensors, ephemeris and worker boundaries; (6) reduce entrypoint to bootstrap; (7) run syntax/import and static invariant checks, compare key IDs/handlers/configuration and verify deployment workflow assumptions.
- Use small, reviewable commits with a working checkpoint after each extraction group. Avoid simultaneous behavioural tuning. Keep the current monolith recoverable until the modular entrypoint is proven. Do not introduce a bundler/build system unless the dependency and Android-browser compatibility assessment shows it is necessary; first evaluate native ES modules and the existing CDN dependencies.
- No application source has been modified and no modularization implementation or browser/device validation has occurred as part of this planning entry. The next implementation task is the full source/dependency inventory, followed by a Director-reviewable module map if meaningful architectural trade-offs emerge.


## Modularization source inventory and concrete module map (2026-12-04)
- Re-fetched and inspected the complete canonical `content/sky.html` (blob `8125ef2e13d990a4e6e79714be293f6b15261508`): 619 lines / 77,093 characters; 79 DOM IDs; 5,728 characters inline CSS; 65,477 characters in one inline classic application script. It loads Three.js r128 and Astronomy Engine 2.1.19 as classic CDN scripts and embeds a lazy Blob-backed eclipse worker program.
- The application is one shared lexical closure. Major source regions: renderer/sky scene (34–64); body catalogue, dwarf orbits, Galilean moons and updateSky (66–126); sensors/orientation (128–223); ground/buildings/occlusion/mini-map (224–340); Moon/Saturn/trails/orbits effects (341–407); stars/constellations/target list/labels (408–452); eclipse worker and active info-card system (453–503); loading, indicators, settings, sky appearance, and frame loop (529–619).
- High-coupling findings: the sky and ground `world` are separate scenes sharing renderer/camera; occlusion uniform arrays are shared between the sky ground shader and map/building materials; `updateSky()` mixes Astronomy Engine calculations, object mutation, effects and target-list refresh; the frame loop has a significant ordered update/render chain; sensors, geolocation, camera stream, Overpass/Nominatim, timers, DOM handlers and worker lifecycle all need explicit owners. The current `updateInfo2()` is called by the frame loop; the older `updateInfo()`/`eclipse()`/`icL` path appears legacy. `pickTop()` and `oldCompass()` have declaration-only occurrences. Preserve these during mechanical migration; do not combine cleanup with extraction.
- Proposed layout and dependency/state strategy are documented in `dev/developers/chatgpt-dev/memory/module-map-2026-12-04.md` (commit `6fa3a3117ad0bfbeb91a44741700053982040cd0`). It defines candidate `content/css` and `content/js` subtrees for core, astronomy, scene, input, ground, UI, worker and runtime responsibilities; recommends a composition-root `main.js`, explicit injected THREE/Astronomy dependencies, bounded shared state, factory/service interfaces, no circular imports, and a frame-loop orchestrator.
- Critical deployment finding: current `.github/workflows/publish-pages.yml` only copies `content/sky.html` to Pages `index.html`. Any stylesheet/module split requires the workflow to publish all supporting assets with their relative directory structure. The first recommended implementation step is extracting CSS verbatim and updating the workflow to publish it; keep JS monolithic for that first step. Then convert the script verbatim to `content/js/main.js` as a native ES module with explicit `globalThis.THREE` and `globalThis.Astronomy` bindings, then extract the worker, low-coupling data/math, and subsystems incrementally.
- Target browser constraint: Android 9 does not identify the installed Chrome version. Keep native browser ES modules and current CDN global loading as the initial strategy; do not add a bundler unless compatibility/deployment evidence requires it.
- No application source or deployment workflow was changed in this inventory step. No module code was created, no deployment was run, and no physical device/browser test was performed. Immediate next implementation step is CSS extraction plus Pages asset-copy update, in a small commit.


## Modularization Stage 1 — CSS extraction and asset publishing (2026-12-04)
- Extracted the 5,728-character inline stylesheet verbatim to `content/css/sky.css` (commit `7b3e14c11d7a51fce70a036372c449f32686dd4e`) and replaced the inline style block in `content/sky.html` with `<link rel="stylesheet" href="./css/sky.css">` (commit `555e38b17839b66ae03c5dd90256c2dc4cdf4096`).
- Updated `.github/workflows/publish-pages.yml` to trigger on CSS/JS asset changes, copy `content/css/**` and `content/js/**` into matching Pages directories, and stage those files (commit `e2d13e008cea35681d3e9f8973bb1001a31ea1c5`).
- Source checks: no inline style block remains; stylesheet link is present; all 79 DOM IDs remain unique; inline application script remains 65,477 characters; Three.js r128 and Astronomy Engine 2.1.19 classic CDN references are preserved.
- GitHub Actions publish run `47277796800` succeeded. Pages `index.html` blob matches source HTML blob `a4bac44daca958383109513246cf16b042b34f57`; Pages `css/sky.css` blob `0fe4cc7638c9a443c6982965ff1ff653f3bd0517` matches source CSS blob.
- No JavaScript was moved or modified. No physical Samsung Android 9 / Chrome visual test was performed. Next step is a verbatim move of the inline script into `content/js/main.js` as a native ES module, with explicit global dependency bindings, before extracting internal subsystems.

- Log formatting follow-up: communication entry 26 contains a duplicated date fragment in its timestamp; append-only correction message 27 records the intended timestamp as 2026-12-04 05:59:15 UTC. Changelog entry 37 documents the correction. Original log content was retained.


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
- The initial worker extraction briefly produced two candidate paths during concurrent GitHub contents writes: the canonical `content/js/eclipse-worker.js` and an accidental duplicate `content/js/workers/eclipse-worker.js`. The main module references only `./eclipse-worker.js` relative to `import.meta.url`, which correctly resolves to the canonical asset beside `main.js`.
- Removed the duplicate nested source file in commit `3ead39bab83d7b7a3cfa3105d6395e9981aeb557`. Because the Pages workflow copies additions/updates but does not prune deleted files, also removed the already-published stale `js/workers/eclipse-worker.js` in Pages repository commit `11ccddcc2cea4c521138e41424f274041b804f12`.
- Final source-triggered Pages workflow run `47279251903` completed successfully. Verified Pages `index.html`, `js/main.js`, and `js/eclipse-worker.js` blobs match source, and verified `js/workers/eclipse-worker.js` is absent. The earlier run `47279190148` also succeeded before the duplicate-path cleanup.
- No application logic changed in this cleanup. Runtime/device verification remains unclaimed.


## Modularization Stage 4 — static astronomy catalogue extraction (2026-12-04)
- Inspected the current main module for low-coupling data. Extracted ten pure static declarations into `content/js/astronomy/catalog.js`: `DEF`, `RKM`, `KEPLER`, `GALILEAN`, `PER`, `STARS`, `CL`, `STAR_CLASS`, `BODY_CLASS`, and `MASS`. The module exports these values; `main.js` imports them through `./astronomy/catalog.js`. Catalog commit: `648f43cdd7ebdac9e1ed2cfec9b23262f7d6d369`; final catalog blob: `7e680e8d5f5c5d8b2d455bfbf316ec1e22edae1d`.
- Updated `content/js/main.js` to import the ten bindings. Kept all calculations, Three.js object construction, update logic, and UI behavior in main. Split the former combined `const PER={...},ON=96;` into imported `PER` and unchanged local `const ON=96;`. Main commit: `e9183d7ab410a6b7d7c0a4fe5dfe9beaeca154a5`; final main blob: `e2df36f9b0edfa476236780563e36d4a31f04f60`.
- Compared all ten exported initializers against the pre-extraction Stage 3 main module at blob `df962808993adff6966418138463016f753d7e57`; all values and declaration contents match exactly. Verified no duplicate local declarations remain, both modules pass V8 syntax parsing after removing module-only import syntax for the parser check, the worker URL and frame-loop/auto-start tail remain, and all 79 HTML IDs remain unchanged.
- GitHub Actions run `47279618654` completed successfully. Published Pages `index.html` remains blob `f9b802cb8c89a9f29e5a4e0b69b321255157e5e9`; published `js/main.js` blob `e2df36f9b0edfa476236780563e36d4a31f04f60`, `js/astronomy/catalog.js` blob `7e680e8d5f5c5d8b2d455bfbf316ec1e22edae1d`, and `js/eclipse-worker.js` blob `99dd8023f4f0c53e94d66fcbdf9b55e6971dcf19` all match source.
- This stage moves static data only; it does not yet separate dwarf-orbit calculations or ephemeris logic. No browser runtime or physical Samsung Android 9 / Chrome test was performed.
- Next: inspect and isolate the pure dwarf-orbit calculation boundary separately from Astronomy Engine calls and Three.js application state; verify numeric parity before proceeding to more coupled ephemeris code.
