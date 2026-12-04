# Modularization sanity review — 2026-12-04

Prompt: Director requested an architecture sanity check before continuing modularization.

## Sources reviewed
- Original goal text: first-person 3D solar system from the user's Earth location; retrieve location once under stationary assumption; calculate positions through time; use gyroscope/orientation and compass where available.
- Claude's 2026-12-01 project memory archive, especially the project-specific solar-system website notes.
- Current GitHub primary memory, communication/changelog logs, work/changelog/communication guides, module map, canonical content/sky.html, main.js, all current astronomy modules, eclipse worker and Pages workflow.
- External architecture references: Three.js official Installation / project structure docs (https://threejs.org/manual/pages/installation.html); Stellarium Web Engine README and internals architecture documentation (https://github.com/Stellarium/stellarium-web-engine and https://github.com/Stellarium/stellarium-web-engine/blob/master/doc/internals.md).

## Verdict
Direction is aligned with the project. Separating astronomy calculations/data from Three.js scene mutation and moving to native ES modules is a conventional architecture for a browser-based 3D application. It broadly matches Three.js's HTML + module entry structure and the responsibility separation in astronomy/planetarium engines such as Stellarium Web Engine. The implementation is not intended to copy their full complexity.

## Current limitations
- main.js remains 58,380 characters / 573 lines; most scene setup, shared state, sensors, ground/map, UI, effects, updateSky() and frame loop remain there.
- The current modules are bounded calculation/data services, not yet full application subsystems with explicit state ownership and lifecycle APIs.
- planet-ephemeris.js (367 chars) is a thin dispatcher. It is acceptable, but should not establish a pattern of one module per helper.
- Existing parity checks used deterministic Astronomy stubs. They establish extraction parity under those stubs only; they do not validate the real Astronomy Engine API/runtime, scientific accuracy, rendering, sensor behavior, browser runtime or Android compatibility.
- Parity harnesses are ad hoc, not yet a durable automated test suite.
- Modularization itself does not improve astronomical accuracy or deliver new user-facing capability.

## Decision
Keep the existing extractions; no rollback warranted. Pause further micro-extractions. Establish repeatable tests and real-browser/target-device validation, then design cohesive ownership/lifecycle APIs for high-coupling subsystems (orientation/input, ground/map, scene/effects, UI). Preserve frame ordering and avoid moving updateSky() wholesale. Keep the current CDN setup for now to avoid combining dependency migration with structural refactoring; revisit a build tool when justified.

No application source code was changed during this review.
