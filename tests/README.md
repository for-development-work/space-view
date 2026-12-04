# Automated tests

Run the current fast test suite from the repository root:

```sh
npm test
```

The initial suite uses Node.js's built-in test runner and has no third-party test dependencies.

Current coverage:
- HTML DOM-ID uniqueness and literal DOM lookup integrity.
- Existence of local HTML assets.
- Ordering of the classic Three.js and Astronomy Engine CDN scripts before the ES-module entry point.
- Recursive resolution of local ES-module imports and module-relative worker assets.
- Static celestial catalogue integrity (body metadata, Galilean moons, Kepler elements, orbital periods, star coordinates and constellation indices).

## Astronomy module regression checks

`astronomy-contract.test.js` exercises all five extracted astronomy modules with deterministic dependency stubs. It checks the circular-orbit geometry and geocentric light-time iteration in the dwarf propagator, fixed-star output ordering and typed-array contract, orbit sampling branches and cadence, Galilean moon vector composition, and standard-body versus dwarf-body dispatch. These tests make the module interfaces and selected mathematical invariants repeatable in CI. The stubs deliberately do not emulate the full Astronomy Engine implementation.

The astronomy checks are not yet an independent accuracy benchmark: they do not compare real Astronomy Engine outputs against JPL Horizons or another independent ephemeris. Reference cases must record target, observer center, UTC/TT/TDB convention, coordinate frame, apparent/astrometric choice, epoch, source query, and per-coordinate tolerance before they can be treated as accuracy evidence. JPL Horizons distinguishes astrometric and apparent observer coordinates and documents the observer/time/frame settings; see [Horizons API documentation](https://ssd-api.jpl.nasa.gov/doc/horizons.html) and [Horizons manual](https://ssd.jpl.nasa.gov/horizons/manual.html).

The full suite remains structural, catalogue and deterministic module-contract coverage. It does not execute the browser application, validate the real CDN libraries, establish end-to-end astronomical accuracy, test rendering or sensors, or replace physical-device checks. Browser integration tests are a later stage.

The test workflow runs this suite for pull requests and for pushes that change the test/configuration files. The Pages publishing workflow also runs the same suite on application-source pushes and will not publish if the tests fail.
