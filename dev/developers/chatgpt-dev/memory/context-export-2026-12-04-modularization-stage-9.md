# Modularization Stage 9 — main-body ephemeris selection

Date: 2026-12-04
Prompt: Continue

## Changes
Created `content/js/astronomy/planet-ephemeris.js`, exporting `createPlanetEphemerisCalculator(Astronomy,dwarfEquator)`. It accepts a date, observer and ordered plain body descriptors. Standard bodies use the original `Astronomy.Equator(name,date,observer,true,true)` call; dwarf planets use the existing `dwarfEquator(elements,date)` service.

Updated `content/js/main.js` to build descriptors from the existing body order and consume returned equatorial results in that order. `updateSky()` still owns Horizon projection, scene positioning, object metadata, rise/set search and cache, visibility, sky/effect updates and UI refresh cadence.

Commits:
- Module: 2933eecbfde852c9e6f06295798b891341b95049; blob 4d6108f616ebc5294fff6de39f7152b7f534fcb1
- Main: c48ab499729de2e369fd04dd88ed0d78af0f6ca6; blob 81ea08ed4212809b0fda903b09a36fb101d987e2

## Validation
- Main and module syntax checks passed.
- Executed the actual extracted factory with deterministic Astronomy/dwarf-equator stubs and compared it with the original selection logic for 14 configured bodies at three dates. All 126 RA/Dec/distance scalar values matched.
- Pages workflow run 47286006969 succeeded.
- Verified source/Pages blob equality for index.html, main.js, planet-ephemeris.js, galilean-moons.js, orbit-ephemeris.js, star-ephemeris.js, dwarf-orbits.js, catalog.js, and eclipse-worker.js.
- Canonical HTML unchanged at blob f9b802cb8c89a9f29e5a4e0b69b321255157e5e9; 79 unique DOM IDs remain.
- Stub parity and deployment integrity do not establish real Astronomy Engine behavior, scientific accuracy, browser runtime, or physical Samsung Android 9 / Chrome behavior.

## Next
Review remaining calculation-only boundaries and assess whether the rest of the monolith is now primarily scene/UI orchestration. Avoid splitting coupled systems just to increase module count.
