# Automated tests

Run the deterministic unit tests from the repository root:

```sh
npm test
```

Run the full pre-publish check (unit tests plus static undefined-identifier analysis):

```sh
npm run check
```

The lint step uses ESLint 9.20.1 through `npx` and requires npm registry access on the machine running it. It checks all application JavaScript modules, the eclipse worker, and test files for unresolved identifiers (`no-undef`).

The unit tests use Node.js's built-in test runner and have no third-party runtime dependencies. The separate lint step downloads the pinned ESLint CLI with `npx`.

Current coverage:
- HTML DOM-ID uniqueness and literal DOM lookup integrity.
- Star-label initialization references the shared sprite-label helper rather than the removed map-only helper.
- Map geometry construction initializes its imported builder factory before invoking it.
- Existence of local HTML assets.
- Ordering of the classic Three.js and Astronomy Engine CDN scripts before the ES-module entry point.
- Recursive resolution of local ES-module imports and module-relative worker assets.
- Orientation sensor acquisition, Generic Sensor API fallback, device-orientation event registration, and sensor-listener cleanup.
- Camera stream acquisition, video attachment, track disposal, unsupported-browser errors, and stale asynchronous request handling.
- Overpass building/road normalization, local-coordinate conversion, tag/name handling, and height bounds.
- Map geometry buffer construction, road-segment conversion, per-building failure isolation, temporary Three.js geometry disposal, and 40-record async progress/yield cadence.
- Map scene-resource creation, replacement, empty-buffer handling, and disposal of owned geometries/materials.
- Map-label canvas texture/material creation, sprite scene membership, repeated-clear disposal, and partial insertion failure cleanup.
- Static celestial catalogue integrity (body metadata, Galilean moons, Kepler elements, orbital periods, star coordinates and constellation indices).

## Astronomy module regression checks

`astronomy-contract.test.js` exercises the extracted astronomy calculation and provider modules with deterministic dependency stubs. It checks the circular-orbit geometry and geocentric light-time iteration in the dwarf propagator, fixed-star output ordering and typed-array contract, orbit sampling branches and cadence, Galilean moon vector composition, and standard-body versus dwarf-body dispatch. These tests make the module interfaces and selected mathematical invariants repeatable in CI. The stubs deliberately do not emulate the full Astronomy Engine implementation.

The astronomy checks are not yet an independent accuracy benchmark: they do not compare real Astronomy Engine outputs against JPL Horizons or another independent ephemeris. Reference cases must record target, observer center, UTC/TT/TDB convention, coordinate frame, apparent/astrometric choice, epoch, source query, and per-coordinate tolerance before they can be treated as accuracy evidence. JPL Horizons distinguishes astrometric and apparent observer coordinates and documents the observer/time/frame settings; see [Horizons API documentation](https://ssd-api.jpl.nasa.gov/doc/horizons.html) and [Horizons manual](https://ssd.jpl.nasa.gov/horizons/manual.html).

The checks now combine structural, catalogue and deterministic module-contract tests with static unresolved-identifier analysis. The lint rule catches references to undeclared names (for example, a removed helper accidentally left behind after a refactor), but it does not detect every undefined property access or arbitrary runtime exception. The checks still do not execute the browser application, validate the real CDN libraries, establish end-to-end astronomical accuracy, test rendering or sensors, or replace physical-device checks. A browser startup/frame-loop smoke test remains a separate future stage.

The test workflow runs this suite for pull requests and for pushes that change the test/configuration files. The Pages publishing workflow also runs the same suite on application-source pushes and will not publish if the tests fail.

## Independent JPL Horizons reference protocol

The convention and capture requirements for numeric reference cases are documented in [`tests/fixtures/horizons/README.md`](fixtures/horizons/README.md). The app's standard-body path requests topocentric true-equator-of-date coordinates with aberration enabled. A suitable Horizons comparison uses an Earth topocentric observer table with quantity 2 (apparent RA/Dec), airless output, matching geodetic observer coordinates, and an explicit UT epoch. Horizons additionally models gravitational light deflection and has its own Earth-orientation conventions, so residuals must be measured before setting tolerances. Quantity 1 (astrometric ICRF RA/Dec) is not a direct match.

No numeric reference fixture is committed yet: the live Horizons API response could not be retrieved in the development environment. Stage 10B2 is protocol-defined but not accuracy-validated. Do not claim an independent accuracy pass until fixture data and a real Astronomy Engine 2.1.19 runtime comparison are available.

## Provider-neutral moving-object positions

Moving-body ephemeris providers now return one shared position record through `equatorial-position.js`:
- `targetId`: stable application object identifier.
- `epochMs`: calculation epoch as Unix milliseconds.
- `frame`: `equatorial-of-date`.
- `rightAscensionDegrees`: right ascension normalized to degrees (provider APIs may use hours internally).
- `declinationDegrees`: declination in degrees.
- `distanceAu`: distance in astronomical units when the provider supplies it; omitted for direction-only results.
- `origin`: `topocentric` or `geocentric`, retained explicitly rather than silently treating the origins as interchangeable.
- `providerId`: identifies the calculation adapter that produced the record.

The provider dispatcher in `planet-ephemeris.js` knows only the `calculate(body, { date, observer })` provider contract. The Astronomy Engine adapter and the project's approximate two-body Kepler adapter own their respective calculation details. Galilean moon results are normalized to the same output record, while retaining their batch calculation path.

The renderer-facing orchestration remains in `main.js`: it converts right ascension from degrees to the Astronomy Engine Horizon API's hour input and performs the existing observer/horizon and Three.js updates. This stage does not alter the underlying ephemeris algorithms.

This is an initial moving-object boundary, not yet a universal model for every catalogue type. Fixed-star bulk coordinates remain in their existing typed-array path; they should only join a shared interface if a future use case benefits without sacrificing the efficient batch representation. A new provider can be added by implementing the small provider contract and returning the shared position record. It does not need JPL fixtures to be eligible.

The provider-contract tests verify dispatch, output units, epoch, frame, origin and adapter behavior with deterministic stubs. They do not establish independent astronomical accuracy. JPL or another trusted reference remains an optional accuracy benchmark for suitable objects and algorithms, separate from provider compatibility and modularity.


## Headless browser smoke test

Run the browser-level startup check with:

```sh
npm run test:browser
```

The smoke test requires Node.js 22 or newer (for its built-in WebSocket client) and launches Chromium against the real `content/sky.html` entry point and local ES modules. It loads the pinned CDN versions of Three.js r128 and Astronomy Engine 2.1.19, grants a deterministic geolocation permission/position, and intercepts reverse-geocoding and Overpass requests with small controlled JSON responses. It presses the actual Start control, verifies that the animation loop advances and that the observer coordinates reach the app, and fails on uncaught browser exceptions or unhandled promise rejections.

Chromium must be installed and discoverable as `chromium`, `chromium-browser`, or `google-chrome`; alternatively set `CHROME_BIN`. CI provisions stable Chrome with `browser-actions/setup-chrome`. The full `npm run check` now includes this browser smoke test after Node tests and ESLint, and the Pages publish workflow uses the same gate.

This test executes the actual application in desktop headless Chromium, but it is not a physical Android 9 / Samsung Chrome test. It does not validate motion-sensor hardware, camera permissions/video, real network services, visual correctness, or astronomical accuracy. CDN availability is required because the production Three.js and Astronomy Engine dependencies remain externally hosted.
