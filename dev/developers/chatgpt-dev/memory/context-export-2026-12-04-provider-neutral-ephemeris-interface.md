# Context export — provider-neutral celestial position interface

Date: 2026-12-04
Developer: chatgpt-dev
Director prompt: "Continue" following the recommendation to define a provider-independent celestial-object interface before further runtime subsystem extraction.

## Decision

Implement a small moving-object ephemeris boundary now. Do not make JPL Horizons a required provider, test dependency, or gate for adding a celestial object. Accuracy benchmarking and modularity remain separate concerns.

## Existing behavior inspected

- Main body calculation previously dispatched inside `createPlanetEphemerisCalculator(Astronomy,dwarfEquator)`: standard bodies used `Astronomy.Equator(name,date,observer,true,true)`; dwarf bodies used the custom `dwarfEquator(elements,date)`.
- The standard Astronomy Engine result is topocentric. The custom dwarf result is geocentric.
- Galilean moon calculation batches `Astronomy.JupiterMoons`, adds each moon vector to Jupiter's geocentric vector, rotates to equatorial-of-date, and returns RA/Dec/distance.
- Both body and Galilean moon results flow through `Astronomy.Horizon` before Three.js positioning. Horizon expects RA in hours.
- Star ephemeris uses bulk typed arrays and was intentionally left separate.

## Implementation

New modules:
- `content/js/astronomy/equatorial-position.js`: shared record factory.
- `content/js/astronomy/astronomy-engine-provider.js`: adapter around the existing standard-body Astronomy Engine call.
- `content/js/astronomy/kepler-orbit-provider.js`: adapter around the existing custom two-body dwarf calculation.

Updated modules:
- `content/js/astronomy/planet-ephemeris.js`: now a generic provider registry dispatcher. It selects `providers[body.ephemeris.provider]`, invokes `calculate(body,{date,observer})`, and preserves input order.
- `content/js/astronomy/galilean-moons.js`: keeps its batch algorithm and normalizes each output record.
- `content/js/main.js`: registers Astronomy Engine and Kepler providers, describes each main body with a provider key/config, and consumes the common record. RA is converted from degrees back to hours only at the Astronomy Engine Horizon API boundary. Existing distance, horizon, rise/set, visibility, scene, and frame orchestration remain.
- `tests/astronomy-contract.test.js`: added tests for shared record units/metadata, optional distance, both adapters, generic provider dispatch/order/error, and normalized Galilean moon records.
- `tests/README.md`: documents the provider interface and explicitly separates contract testing from accuracy benchmarking.

Shared record fields:
- `targetId`
- `epochMs` (Unix milliseconds)
- `frame: 'equatorial-of-date'`
- `rightAscensionDegrees`
- `declinationDegrees`
- optional `distanceAu`
- `origin: 'topocentric' | 'geocentric'`
- `providerId`

Current providers:
- `astronomy-engine`: topocentric standard-body calculation, retaining the existing `Equator(...,true,true)` call.
- `kepler-two-body`: existing approximate custom dwarf calculation, geocentric.
- `astronomy-engine-galilean`: batch moon calculation, geocentric, sharing the same output shape.

The fixed-star bulk typed-array path is not forced into the record interface. This is an initial moving-object contract, not a universal object model. Future object support still requires suitable ephemeris data or a defensible calculation model.

## Validation and deployment

- First CI attempt found one integration error: the Galilean mapping callback did not bind the moon name used as `targetId`. Fixed by destructuring `[name,key]`.
- Final GitHub Actions publish workflow run [47299464246](https://github.com/for-development-work/space-view/actions/runs/47299464246) succeeded on commit `97ebb3879c0b1b93aa0016f5c2654d5a5f524408`.
- The publish workflow's `npm test` step passed **20/20 tests** on Node 20.20.2.
- Published Pages repository blobs were re-fetched and match source for `js/main.js`, `js/astronomy/equatorial-position.js`, `js/astronomy/astronomy-engine-provider.js`, `js/astronomy/kepler-orbit-provider.js`, `js/astronomy/planet-ephemeris.js`, and `js/astronomy/galilean-moons.js`.
- Separate test workflow run [47299536022](https://github.com/for-development-work/space-view/actions/runs/47299536022) also passed after the README test-scope clarification.
- No new celestial object or ephemeris algorithm was added. No browser runtime, visual, sensor, or physical Samsung Android 9 / Chrome validation was performed. Successful CI and source/Pages blob parity do not establish those properties.

## Important commits

- `f2e2aefd0c0cb2ee3636f72832e747a0e5db26b7` shared position record.
- `8ff6a5fc4dce6e1fd3a0465861f74775cad498d0` Astronomy Engine provider.
- `d4092e7afd8dc4b19afc225aa9d2d3d90d26be13` Kepler provider.
- `4c7a5816d5d77e830c279fff431e5afc76857bba` generic provider dispatcher.
- `fa19134a1fa00a7f584b3aabdcb0bb47454f2417` Galilean output normalization.
- `8e8a324ff23c4725c5d3c9bb1f4779c0ff989558` main application integration.
- `b9428c620eaec15ad0440ad277e50c00f62d88b5` provider contract tests.
- `97ebb3879c0b1b93aa0016f5c2654d5a5f524408` Galilean target-ID fix; final passing publish workflow.
- `606d847035c29643aa5f48ed0386b268aad2abab` architecture specification.
- `8e643669b4cc42756e9752864e80686e3a80f7da` module map.
- `ff0ceac06cc7c3d8ddde09e4eba5fd5c95fd8b5f` primary memory.

## Next

Before another subsystem extraction, review whether star bulk positions need a compatible adapter or should remain a separate high-volume contract. Then choose one cohesive runtime subsystem with clear initialization, update, state ownership, and cleanup. Do not add provider abstraction layers without a concrete new provider/use case. Keep JPL reference fixtures optional and target-specific.
