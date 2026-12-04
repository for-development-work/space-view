# Stage 10B1 — Repeatable astronomy module contract tests

Date: 2026-12-04
Developer: @chatgpt-dev
Prompt: Continue (Director: @for-development-work)

## Scope and decisions

Continued from Stage 10A's automated test foundation. Added repeatable deterministic regression tests for all five extracted astronomy modules. The aim is to preserve module API contracts and selected mathematical/control-flow invariants during future refactoring, without introducing a test framework, build tool, or runtime dependency.

This is **Stage 10B1**, not completion of all Stage 10B. Independent ephemeris accuracy fixtures remain a separate task.

## Changes

- Added `tests/astronomy-contract.test.js`:
  - Dwarf orbit: circular orbit at J2000 epoch and expected unit perihelion vector.
  - Dwarf geocentric ephemeris: Earth-vector subtraction and the existing single light-time iteration.
  - Fixed stars: RA/Dec output ordering, lengths, and Float32Array result contract.
  - Orbit ephemeris: Moon, Kepler dwarf, and standard-body branches; deterministic sample cadence; expected Earth-vector subtraction behavior.
  - Galilean moons: each moon vector is added to Jupiter's geocentric vector in catalogue order.
  - Planet ephemeris: standard-body Astronomy.Equator and dwarfEquator dispatch retain input ordering and expected arguments.
- Updated `tests/README.md` with coverage and explicit limits.
- Updated `.github/workflows/test.yml` title and step label to include astronomy-module coverage.
- No application HTML, CSS, JS, runtime behavior, or deployed assets changed.

## CI and corrections

- Several initial test runs caught omissions in the deterministic test doubles and assumptions in expected call counts/time precision. The test fixtures were corrected to reflect the actual production call sequence (including Earth's initial heliocentric vector, body plus geocentric vectors per light-time iteration, and JavaScript Date's millisecond precision).
- Final run [47296837547](https://github.com/for-development-work/space-view/actions/runs/47296837547) succeeded: **16 passed, 0 failed**, Node 20.20.2.
- Main test file: `tests/astronomy-contract.test.js`; initial test commit `89f6a0054b8d7ce31f79270b226e6f5d55d80241`; geocentric/light-time test and fixture follow-ups `fa7f0d46d05daaf9d205cdcd15d587c68d072adb`, `3a8e14512d9f357d45f58e11360f830ec4d84e51`, `c8b69aa7c1225f48f69c079c02c118f6fc40ac50`, `b1789552f280e3ecb0aa7ab88db75407df0dc6a4`, `f495a6f061bf9e8a56dbfd49f419693b77645a67`, and final test commit `3675a1fdd577910521f1abfd09b2252a91e5c8b1`.
- Test documentation follow-up commit: `930d57d0f02ed1d7e5ee0d5dac8a040dc7410f8c).

## Validation boundaries

These tests use injected deterministic stubs. They do not run the real Astronomy Engine library, verify its CDN API integration, compare actual celestial coordinates against an independent source, or establish scientific accuracy. They also do not test rendering, sensors, browser startup, deployment, or physical Samsung Android 9 / Chrome behavior.

The independent reference plan uses JPL Horizons. Its observer-table documentation distinguishes astrometric RA/Dec from apparent RA/Dec and exposes observer center, time scale, reference frame and coordinate settings. Reference fixtures must preserve those exact settings and use tolerances justified for each target/model. Documentation:
- https://ssd-api.jpl.nasa.gov/doc/horizons.html
- https://ssd.jpl.nasa.gov/horizons/manual.html

Do not compare a geocentric Astronomy Engine result with a topocentric Horizons result, or mix apparent/of-date coordinates with astrometric/ICRF coordinates, without an explicit transform and documented rationale. The custom dwarf-planet two-body model must be judged separately from Astronomy Engine's standard-body ephemerides and its approximate nature must remain explicit.

## Next work

1. Obtain stable, independently sourced numeric Horizons cases for selected standard bodies and natural satellites, recording full query/convention metadata.
2. Compare them against the real Astronomy Engine implementation with documented per-coordinate tolerances.
3. Add dwarf-planet reference checks separately and quantify expected limitations of the simplified two-body propagator.
4. After the accuracy/reference suite is established, proceed to Stage 10C browser startup/integration tests.
