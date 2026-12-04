# Context export — Stage 10B2 JPL Horizons protocol

Date: 2026-12-04
Developer: chatgpt-dev
Director prompt: "Continue"

## Starting state and required workflow
At the start of this task, re-fetched the latest primary developer memory, communication log, changelog, work guide, changelog guide, communication guide, developer-identification guide, astronomy contract tests, README, and relevant production astronomy modules from `for-development-work/space-view`. The primary memory is the authoritative current context. The current test suite contains 16 tests, with the last recorded successful CI run `47296837547`.

## Work performed
The task continued Stage 10B after Stage 10B1 had made deterministic module-contract tests permanent. The next intended work was independent numeric validation against JPL Horizons.

Inspected the production path in `content/js/main.js`:
- Standard bodies call `Astronomy.Equator(body.name,date,observer,true,true)`.
- The booleans request true-equator-of-date output and aberration correction.
- The observer is the app's geodetic latitude/longitude/elevation location.
- `Astronomy.Horizon(...,'normal')` is a later horizontal-coordinate/refraction step and is not part of the RA/Dec comparison.

Reviewed JPL Horizons API/manual and Astronomy Engine JavaScript documentation:
- Horizons observer quantity 2 is apparent RA/Dec; for Earth sites this is expressed in true equator/equinox of date and includes light-time, gravitational light deflection and stellar aberration.
- Horizons quantity 1 is astrometric RA/Dec in an inertial reference frame and is not directly comparable with the app's apparent EQD values.
- Use `APPARENT='AIRLESS'` to avoid adding atmospheric refraction to the Horizons RA/Dec.
- For a custom site use `CENTER='coord'`, `COORD_TYPE='GEODETIC'`, and `SITE_COORD='east-longitude-deg,north-latitude-deg,ellipsoid-height-km'`.
- Use explicit `TIME_TYPE='UT'`, `TIME_ZONE='+00:00'`, exact UTC epochs and `ANG_FORMAT='DEG'`.
- Convert app RA from hours to degrees before comparison. Use spherical angular separation as the primary residual, accounting for RA wrap and the cos(declination) scale.
- Horizons includes additional gravitational deflection and its own Earth-orientation conventions; therefore tolerance must be chosen only after measuring residuals. Avoid initial samples very close to the Sun.
- Keep custom dwarf-planet two-body propagation as a separate accuracy assessment with its own expected error profile.

## Documentation commits
1. `23a8bd06e48712bcc256356a22ee17be7e31eb35` — added `tests/fixtures/horizons/README.md` with protocol, query template, metadata requirements, comparison metric and limitations.
2. `36bd548145dedeffc08c3a59894c81d70fd99be4` — expanded `tests/README.md` to summarize coordinate matching and benchmark status.
3. `96e4d068b05d9be0aa012a16fb4b07b610271407` — appended this stage's durable status to primary `project-context.md`.
4. `cf2bef1e22917691100e37530f8f07e9f4c5bce7` — appended communication entry 41.
5. `24ae84242f0be2d5076b287677c6b20af6964df6` — appended changelog entry 51.
6. This context export is created as a separate dated file.

## Blocker and validation boundaries
The live JPL Horizons API response could not be retrieved in this development environment. A network request from the container failed at DNS resolution, and the web retrieval interface could open the API documentation but not the dynamic query response. Therefore:
- No numeric fixture was fabricated or committed.
- No real Astronomy Engine 2.1.19 runtime comparison was performed.
- Stage 10B2 is protocol-defined, not accuracy-validated.
- No test run was triggered for these documentation-only changes; the last known passing suite remains 16/16 at run `47296837547`.
- No application HTML/CSS/JS changed, no publish workflow ran, and no deployment/browser/Android test occurred.

## Next action
Capture actual Horizons observer-table quantity-2 values for matched target, epoch and site cases, preserve each complete API request and raw response, then execute the pinned Astronomy Engine 2.1.19 implementation against those fixtures. Measure residuals before choosing tolerances. If the environment still cannot access Horizons, obtain raw output through an accessible authorized route or ask the Director to provide the exported response; do not claim the benchmark passes until the numeric comparison is real.
