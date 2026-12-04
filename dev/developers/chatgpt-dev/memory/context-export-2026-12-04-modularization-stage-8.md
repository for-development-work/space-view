# Modularization Stage 8 — Galilean-moon ephemeris extraction

Date: 2026-12-04
Prompt: Continue

## Changes
Created `content/js/astronomy/galilean-moons.js`, exporting `createGalileanMoonEphemerisCalculator(Astronomy,GALILEAN)`. The service computes each Galilean moon's equatorial RA/Dec and distance from Jupiter's ephemeris and the moon offsets.

Updated `content/js/main.js` to import the service. `updateGalileanMoons(date,observer)` remains in main and still performs Horizon projection, Three.js position updates, altitude/distance and apparent-size updates. Original Astronomy Engine inputs and vector math are retained.

Commits:
- Module: c418483fab45ad5d9f260c7f3e5b2e11460e9130; blob 0c1016a4170818e2e7ae1e0b78f4ef7b9ca37764
- Main: 0ed01132d2a79dae7012ef59f1eef4aec3744c6a; blob 5789879580aaacfa4b27a9b57c2aa9434af5c31e

## Validation
- Main and module syntax checks passed.
- Executed the actual extracted factory with a deterministic Astronomy stub and compared RA/Dec/distance against the original calculation for all four moons at three dates. All 36 scalar values matched exactly.
- Pages workflow run 47285822752 succeeded.
- Verified source/Pages blob equality for index.html, main.js, galilean-moons.js, orbit-ephemeris.js, star-ephemeris.js, dwarf-orbits.js, catalog.js, and eclipse-worker.js.
- Canonical HTML remains unchanged at blob f9b802cb8c89a9f29e5a4e0b69b321255157e5e9 with 79 unique DOM IDs.
- This validates refactor parity under a stub and deployment integrity, not real Astronomy Engine behavior, scientific accuracy, browser runtime, or physical Samsung Android 9 / Chrome behavior.

## Next
Inspect calculation-only boundaries in the main planetary ephemeris path. Preserve updateSky() orchestration, caching, rise/set logic, visibility list, UI cadence and scene mutation.
