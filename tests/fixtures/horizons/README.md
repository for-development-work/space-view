# JPL Horizons reference-fixture protocol

This folder is reserved for independently sourced numeric reference cases used to assess the real Astronomy Engine calculations. Do not add guessed values or values copied from the application under test.

## Scope and matching conventions

The production major-body path in `content/js/main.js` calls:

```js
Astronomy.Equator(body.name, date, observer, true, true)
```

The pinned Astronomy Engine JavaScript API describes this as topocentric equatorial coordinates; `ofdate=true` selects the true equator of date, and `aberration=true` enables aberration correction. Its calculations accept UTC JavaScript `Date` values. See the [Astronomy Engine JavaScript documentation](https://github.com/cosinekitty/astronomy/blob/master/source/js/README.md) and the [pinned npm package](https://www.npmjs.com/package/astronomy-engine).

For a like-for-like JPL comparison, request an **Earth topocentric observer table**, quantity **2 (Apparent RA & DEC)**, rather than quantity 1 (Astrometric RA & DEC). Horizons defines Earth-site apparent RA/Dec in the true equator and equinox of date, including light-time, gravitational light deflection and stellar aberration. Use `APPARENT='AIRLESS'` so atmospheric refraction is not applied in the Horizons result. The app's separate `Astronomy.Horizon(..., 'normal')` call applies its own refraction model only when converting RA/Dec to horizontal coordinates; it is not part of the equatorial values returned by `Equator`.

Important residual differences must still be measured, not assumed away: Horizons includes gravitational light deflection and uses its documented Earth-orientation and reference models. The Astronomy Engine API description explicitly documents light-time and optional aberration, but does not promise identical relativistic deflection or Earth-orientation modeling. Avoid selecting objects extremely close to the Sun for the initial comparison set. Record the observed angular residuals before setting test tolerances.

## Horizons request template

Use the API's `CENTER='coord'` mode with geodetic site coordinates. `SITE_COORD` order is east longitude in degrees, geodetic latitude in degrees, and altitude in kilometres above the reference ellipsoid. Earth longitudes are positive east. Use the same observer latitude, longitude and ellipsoid-referenced height for Astronomy Engine and Horizons. Convert the app's observer elevation from metres to kilometres for Horizons.

A representative single-epoch request is:

```text
format=json
COMMAND='499'
OBJ_DATA='NO'
MAKE_EPHEM='YES'
EPHEM_TYPE='OBSERVER'
CENTER='coord'
COORD_TYPE='GEODETIC'
SITE_COORD='0,0,0'
TIME_TYPE='UT'
TIME_ZONE='+00:00'
TLIST='2026-Jan-01 00:00:00'
QUANTITIES='2'
ANG_FORMAT='DEG'
APPARENT='AIRLESS'
EXTRA_PREC='YES'
```

Replace target ID, site and epoch with the fixture case. For major-body IDs, use the numeric identifiers documented by Horizons (for example, Mars 499, Jupiter 599, Sun 10, Moon 301). Preserve the complete request parameters and raw response in the fixture provenance. Horizons API reference: https://ssd-api.jpl.nasa.gov/doc/horizons.html. Coordinate and apparent-place definitions: https://ssd.jpl.nasa.gov/horizons/manual.html.

## Fixture metadata requirements

Each checked-in fixture must record:

- Target name and Horizons numeric ID.
- Exact UTC observation instant, including seconds.
- Observer geodetic longitude (east-positive), latitude (north-positive), and ellipsoid height.
- Astronomy Engine version and call options (`ofdate=true`, `aberration=true`).
- Horizons API request parameters, retrieval date, and raw response or a durable source artifact.
- Horizons output type (observer), quantity 2, apparent/airless setting, time type, and angular units.
- Horizons RA and Dec in decimal degrees.
- A comparison tolerance justified by observed residuals and known model differences.

Do not silently convert RA hours to degrees or vice versa. The app API returns RA in sidereal hours and Dec in degrees; Horizons is requested here in decimal degrees, so convert app RA hours to degrees when evaluating.

## Comparison metric and exclusions

Use spherical angular separation between the two directions as the primary error metric, not independent raw RA subtraction. RA wraps at 24 hours/360 degrees and its physical angular scale shrinks by cos(declination). If per-coordinate residuals are also reported, wrap the RA difference and state the units.

Start with major bodies whose trajectories are provided by Astronomy Engine. Keep the app's custom dwarf-planet two-body propagation as a separate accuracy study: it is an approximate model with a different expected error profile and must not inherit major-body tolerances.

## Status

No numeric JPL fixture is checked in yet. The API documentation and coordinate conventions have been reviewed, but the live API response could not be retrieved in this development environment. Stage 10B2 is therefore **protocol-defined, not accuracy-validated**. Do not describe the reference benchmark as passing until real Horizons values have been captured, independently preserved, and compared against the actual pinned Astronomy Engine 2.1.19 runtime.
