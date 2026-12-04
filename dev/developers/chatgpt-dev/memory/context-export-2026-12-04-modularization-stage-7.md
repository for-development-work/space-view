# Modularization Stage 7 — orbital-path ephemeris extraction

Date: 2026-12-04
Prompt: Continue

## Changes
Created `content/js/astronomy/orbit-ephemeris.js`, exporting `createOrbitEphemerisCalculator(Astronomy,dwarfHelioVector,ON)`. It samples each configured orbital path and returns Float32Array RA/Dec results. It receives simple descriptors with object name, optional dwarf elements, and period days.

Updated `content/js/main.js` to import the factory, build descriptors from existing `orbs` and `PER`, and preserve `orbRD(date)` as the wrapper copying results into the existing buffers and updating `orbT0`. `orbUpdate()` still owns observer/Horizon calculations, scene geometry, visibility, and throttling. Original sampling cadence (96), reference date for rotation/Earth vector, Moon GeoMoon handling, and dwarf-planet calculation path were retained.

Commits:
- Module: feaaddc0cea5d9a812fc7cc790bdbfbc8ade1d5d; blob a4761fa34ceb8e0917954b5050d2128699a5d9aa
- Main: e98c10b6cd364014355b9c9891fd33a5a8834d40; blob cc5285857f0c84761a99b721bbacd059b5a556c3

## Validation
- Main and module syntax checks passed.
- Executed the actual extracted factory with a deterministic Astronomy stub and compared it with the pre-extraction calculation for 13 objects × 96 samples × 3 dates. All 3,744 RA/Dec pairs matched exactly.
- Workflow run 47285572025 succeeded.
- Verified source/Pages blob equality for index.html, main.js, orbit-ephemeris.js, star-ephemeris.js, dwarf-orbits.js, catalog.js, and eclipse-worker.js.
- Canonical HTML unchanged at blob f9b802cb8c89a9f29e5a4e0b69b321255157e5e9; 79 unique DOM IDs remain.
- These checks prove refactor parity under the stub and deployment integrity, not real Astronomy Engine runtime, scientific orbital accuracy, browser runtime, or physical Samsung Android 9 / Chrome behavior.

## Next
Inspect the Galilean-moon update and main planetary ephemeris boundaries. Extract only calculation portions with explicit inputs/outputs; keep Horizon projection, Three.js mutations, frame ordering, and UI in main. Do not move updateSky() wholesale.
