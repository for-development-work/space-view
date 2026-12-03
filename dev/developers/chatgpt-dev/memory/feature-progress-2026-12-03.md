# Feature implementation progress — 2026-12-03

## Scope and commits

Continued the remaining work recorded in claude-dev's TODO list and implemented the first celestial-object feature group.

- `e63ed338b228e2491c6a2a051e579a614edb6b2c` — Pluto and Jupiter's Galilean moons.
- `8a93726c561020c84025e4e427fef93b8cd95308` — selectable stars and Andromeda Galaxy, selected-star edge indicators, and star information cards.
- `67b3ae5eff9531c04dc478dac2ca1991e2803e5e` — Ceres, Haumea, Makemake, and Eris with approximate two-body ephemerides.
- `cb64c56434314770bd38fa96cbdfd8ee8bcd400b` — explicit source epochs/model limitation disclosure in code and dwarf-planet info cards.

## Celestial objects

### Pluto and Jupiter's Galilean moons

- Pluto was added to the standard body list, using Astronomy Engine's supported Pluto ephemeris.
- Io, Europa, Ganymede, and Callisto are calculated with Astronomy Engine's `JupiterMoons(date)` state vectors.
- The Jovian moon vectors are combined with Jupiter's geocentric vector, rotated from EQJ to equator-of-date, then converted to local horizon coordinates.
- Galilean moons are included in the searchable hierarchy, off-screen indicators, and zoom information-card targeting.
- Physical radii and masses were added for information cards.

### Remaining four recognized dwarf planets

Ceres, Haumea, Makemake, and Eris were added. Their orbital elements are embedded in the app and propagated with a Kepler two-body solver. The pipeline:
1. Solves Kepler's equation from mean anomaly and epoch.
2. Rotates the orbital-plane position through argument of perihelion, ascending node, and inclination.
3. Converts J2000-ecliptic coordinates to EQJ.
4. Subtracts Earth's heliocentric vector and applies one light-time iteration.
5. Rotates into equator-of-date and projects to the local horizon.

Element epochs:
- Ceres: JD 2461000.5
- Eris: JD 2461200.5
- Haumea: JD 2460600.5
- Makemake: JD 2460600.5

These custom dwarf-planet positions are approximate two-body visual ephemerides, not full N-body solutions. The UI explicitly labels them as approximate. Their trails are excluded to avoid adding a repeated computation burden on the Android target; optional orbit lines remain available.

## Star and galaxy selection

- Star rows and Andromeda Galaxy in the searchable hierarchy are clickable.
- Selecting a star creates a dedicated edge indicator when it is outside the camera view.
- The selected star card shows type, apparent magnitude, right ascension, and declination.
- Distance is supplied only for Proxima Centauri (4.246 light-years) and Andromeda Galaxy (about 2.54 million light-years). Other stellar distances are not invented and are marked unavailable in the current catalogue.
- The existing catalogue remains 54 stars and seven constellation line groups; broader catalogue/constellation coverage is still pending.

## Verification and deployment

- The current inline JavaScript was compiled with the V8 `new Function` syntax check after the final source changes.
- Static checks confirmed Pluto, Jupiter's Galilean moons, star selection/cards, the four custom dwarf planets, and the approximate-model disclosure.
- GitHub Actions publish workflow for final commit `cb64c56434314770bd38fa96cbdfd8ee8bcd400b` succeeded (run 47111181466).
- The Pages repository `index.html` blob SHA matched `content/sky.html` exactly: `620f4b13e1d0b193981db8b7d44c87cc78db8f7e`.
- No real browser rendering, astronomical ephemeris comparison, or Samsung Android 9 / Chrome device test was performed. Deployment verification is not a substitute for those tests.
- A generic mocked runtime attempt did not complete because the minimal Three.js/DOM proxy was insufficient for the existing ground-occlusion update path; it is not recorded as a passing runtime smoke test.

## Remaining work

1. Profile and improve ground/building rendering when looking down, using the Samsung device and comparing frame rate before/after each change.
2. Verify Moon illuminated-side orientation against the real sky.
3. Add more planetary moons beyond Jupiter's Galilean four only when usable orbital data and a coordinate-frame conversion are established.
4. Expand the 54-star catalogue and seven constellation groups.
5. Add richer star/galaxy data where reliable catalogue distances and object types are available.
6. Plan the module split after the current single-file build has a stable, device-tested baseline.
7. Keep the older Stage 0 baseline unchanged.

## Source references used for orbital/physical data

- JPL Small-Body Database API documentation: https://ssd-api.jpl.nasa.gov/doc/sbdb.html
- JPL small-body orbital data overview: https://ssd.jpl.nasa.gov/sb/orbits.html
- JPL planetary physical parameters: https://ssd.jpl.nasa.gov/planets/phys_par.html
- NIMA orbital-element pages for Haumea and Makemake, plus the JPL SBDB-derived Eris listing, were used for the embedded epoch-based approximations.

