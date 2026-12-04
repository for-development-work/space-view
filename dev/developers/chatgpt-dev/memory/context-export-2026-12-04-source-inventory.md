# Context export — Stage 0 source inventory and module map

Date: 2026-12-04
Director prompt: “Continue”

## Work performed
- Re-read latest primary GitHub project memory, communication/changelog logs, required work/changelog/communication guides.
- Fetched the complete latest canonical source `content/sky.html` (blob SHA `8125ef2e13d990a4e6e79714be293f6b15261508`) and publishing workflow `.github/workflows/publish-pages.yml`.
- Inspected all source regions and recorded a grounded dependency map.

## Source facts
- 619 lines, 77,093 characters.
- 79 DOM IDs.
- 5,728-character inline CSS.
- 65,477-character inline classic JavaScript.
- Three.js r128 and Astronomy Engine 2.1.19 loaded as classic CDN scripts.
- Eclipse worker code embedded as a string and instantiated lazily through Blob + Worker.
- One large shared lexical scope; many functions rely on renderer, camera, scenes, DOM helper, celestial objects, location/time, selection, sensor state and shared shader uniforms.
- Two scenes (`scene` and `world`) share renderer/camera. Occlusion uniform arrays are shared between sky ground shader and building materials.
- `updateSky()` combines ephemeris work with scene/effect/list refreshes. The frame loop has a strict update/render order.
- Current workflow only copies `content/sky.html` to Pages `index.html`; future assets need publishing with relative paths.

## Architecture proposal
See `dev/developers/chatgpt-dev/memory/module-map-2026-12-04.md` for the detailed source map, proposed folder tree, dependency/state strategy, risks, and migration sequence.

Key recommendation:
1. First extract CSS verbatim and update Pages publishing for the stylesheet; leave JS untouched.
2. Convert the inline script verbatim to `content/js/main.js` as a native ES module with explicit THREE/Astronomy global bindings.
3. Extract the worker, static data/math, then cohesive services (sensors, stars/effects, ground/map, UI, frame loop).
4. Keep the old monolith recoverable and avoid unrelated behavior changes.

## GitHub records
- Module map commit: `6fa3a3117ad0bfbeb91a44741700053982040cd0`
- Primary memory commit: `6678e7f069decd90413586996bb9b308aff8043e`
- Communication entry: 25
- Changelog entry: 35

## Verification and limits
- The module map, primary memory, communication and changelog entries were written to GitHub; re-fetch verification is the final step.
- No application source or deployment workflow was changed.
- No module code was created, no deployment was run, and no physical Samsung Android 9 / Chrome test was performed.
- Next implementation task: extract CSS and update Pages workflow to publish `content/css/sky.css` alongside the root HTML.
