# Context export — modularization decision (2026-12-04)

## Director's direction
The Director selected splitting the monolithic Stage 0 application into modules as the next active development phase, with the purpose of making development more efficient and faster.

## Decision boundary
This step records the direction and plan only. No application source has been changed. Do not treat modularization as implemented or the architecture as finalized.

## Canonical baseline
- Repository: for-development-work/space-view
- Canonical source: content/sky.html
- Target browser/device: Chrome on Samsung Android 9
- Published site: https://for-development-work.github.io/
- Preserve current behaviour and deployment workflow during the refactor.

## Proposed process
1. Read the complete current canonical source and inventory its execution order, shared mutable state, globals, DOM bindings, third-party dependencies, workers, event listeners, and initialization lifecycle.
2. Build a dependency map before fixing module boundaries. Candidate areas to assess: configuration/constants; UI/settings; scene/rendering; celestial data and ephemerides/orbits; sensors/camera/orientation; location/buildings/map; selection/info cards/indicators; diagnostics; worker code.
3. Choose the smallest cohesive module graph that reflects real dependencies. Avoid artificial fragmentation.
4. Evaluate native ES modules and CDN library loading against the target Android 9 Chrome version before deciding whether a bundler or build system is required.
5. Aim for a thin HTML shell, extracted stylesheet, ES-module source files, and one explicit bootstrap. Use explicit imports/exports and clear ownership of mutable state rather than implicit window globals.
6. Extract low-risk leaf utilities/data first, then independent UI/subsystems, then tightly coupled rendering, sensor, ephemeris, and worker boundaries.
7. Work in small, reviewable commits with a recoverable monolithic baseline and checkpoints. Do not combine architectural extraction with unrelated feature or visual changes.
8. After each extraction group, run syntax/import checks and targeted static invariants; compare DOM IDs, event handlers, settings, permission flows, worker fallback, startup order, and deployment assumptions.

## Risks and constraints
- Initialization order and shared globals may create hidden dependencies.
- Three.js and Astronomy Engine currently load from CDNs; module compatibility and loading order must be assessed.
- Web Worker creation and worker source loading must remain valid after extraction.
- Sensor permission/user-gesture flows, DOM IDs, settings, and runtime behaviour must remain unchanged.
- The deployment workflow currently publishes the canonical HTML; if the final structure uses multiple files, the Pages workflow must be updated to publish all required assets while preserving relative paths.
- No browser/device validation is claimed in this planning step.

## Next task
Perform the full source/dependency inventory and produce a concrete module map and migration sequence grounded in the actual source. Resolve any significant architectural trade-offs before beginning extraction.

## GitHub records
- Primary memory plan commit: 8bf550a73ebd0cd3494d023d1645e3bb6a9615f8
- Communication entry: 24
- Changelog entry: 34
- No application source commit.
