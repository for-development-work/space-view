# Stage 10B1 — Repeatable astronomy module contract tests

Date: 2026-12-04
Developer: @chatgpt-dev
Prompt: Continue (Director: @for-development-work)

## Scope and decisions

Continued from Stage 10A's automated test foundation. Added repeatable deterministic regression tests for the five extracted astronomy modules. The aim is to preserve module API contracts and selected mathematical/control-flow invariants during future refactoring, without introducing a test framework, build tool, or runtime dependency.

This is **Stage 10B1**, not completion of all Stage 10B. Independent ephemeris accuracy fixtures remain a separate task.

## Changes

- Added `tests/astronomy-contract.test.js`:
  - Dwarf orbit: circular orbit at J2000 epoch and the expected unit perihelion vector.
  - Fixed stars: RA/Dec output ordering, lengths, and Float32Array result contract.
  - Orbit ephemeris: Moon, Kepler dwarf, and standard-body branches; deterministic sample cadence; expected Earth-vector subtraction behavior.
  - Galilean moons: each moon vector is added to Jupiter's geocentric vector in catalogue order.
  - Planet ephemeris: standard-body Astronomy.Equator and dwarfEquator dispatch retain input ordering and expected arguments.
- Updated `tests/README.md` with coverage and explicit limits.
- Updated `.github/workflows/test.yml` title and step label to include astronomy-module coverage.
- No application HTML, CSS, JS, runtime behavior, or deployed assets changed.

## CI and corrections

- First CI run 47296156607 failed because the orbit test double omitted `Astronomy.RotateVector`.
- Second run 47296238614 failed because the expected HelioVector call count omitted the initial Earth vector requested by the production algorithm.
- Corrected the test double and expected call sequence.
- Final run [47296327636](https://github.com/for-development-work/space-view/actions/runs/47296327636) succeeded: **15 passed, 0 failed**, Node 20.20.2.
- Test source commit: `89f6a0054b8d7ce31f79270b226e6f5d55d80241`.
- Fixture correction: `d0902fa962e97fe64743e62a5d662c0a129d608e`.
- Documentation/workflow commits: `cff22c2d3d45a62b0bbcec061f2421d86743fadf`, `8dd752822d0f163279ceb16b2ebd6967dc368751`, `96b890ea679808225d1b595c9e6c623f35d501de`, `b3644ada1a0544128dc219ce8afb2afb0232307e`, `9b559c22e8ad223a8a349564df7d02cea5117367`.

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

