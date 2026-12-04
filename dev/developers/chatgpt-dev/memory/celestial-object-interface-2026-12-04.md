# Provider-neutral celestial position contract

Date: 2026-12-04
Repository: `for-development-work/space-view`
Status: first moving-object provider boundary implemented; no new celestial objects or ephemeris algorithms added.

## Purpose

The application should consume a stable position record rather than depend directly on a particular ephemeris library or propagation algorithm. This lets us add calculation providers without changing the sky renderer each time.

This is an architectural boundary, not a claim that all providers have equal accuracy or support the same targets. Object availability still depends on suitable source data and a calculation method.

## Shared position record

`content/js/astronomy/equatorial-position.js` defines the output contract:

| Field | Meaning |
|---|---|
| `targetId` | Stable application identifier for the object |
| `epochMs` | Calculation epoch, Unix milliseconds |
| `frame` | `equatorial-of-date` |
| `rightAscensionDegrees` | Right ascension in degrees |
| `declinationDegrees` | Declination in degrees |
| `distanceAu` | Distance in AU when supplied; omitted for direction-only records |
| `origin` | `topocentric` or `geocentric` |
| `providerId` | Calculation adapter that produced the record |

The existing Astronomy Engine equatorial result uses RA hours, so the shared boundary converts it to degrees. The renderer currently calls `Astronomy.Horizon`, whose RA argument is hours; `main.js` converts the shared value back at that API boundary. This keeps the common record's units explicit and prevents consumers from guessing.

The origin is intentionally retained. The current standard-body path is topocentric, whereas the custom dwarf-planet path and Galilean-moon path are geocentric. This refactor does not silently reconcile those different calculation paths.

## Provider contract

The provider-neutral dispatcher in `planet-ephemeris.js` accepts a registry:

```js
{
  "provider-key": {
    calculate(body, { date, observer }) {
      return equatorialPosition;
    }
  }
}
```

Each body descriptor identifies its provider and provider-specific input under `body.ephemeris`. The dispatcher only selects a provider and preserves catalogue order. It does not know about Astronomy Engine, Kepler elements, JPL, or Three.js.

Current adapters:
- `astronomy-engine-provider.js`: standard bodies, using the existing `Astronomy.Equator(target, date, observer, true, true)` call. Output origin is `topocentric`.
- `kepler-orbit-provider.js`: the existing approximate two-body dwarf propagator. Output origin is `geocentric`.
- `galilean-moons.js`: retains its efficient batch calculation, but normalizes each moon result to the same position record. Output origin is `geocentric`.

The star catalogue remains on its existing bulk `Float32Array` RA/Dec path. It is deliberately not forced into per-object records in this stage: the bulk representation is already a useful high-volume interface, and there is no demonstrated benefit to replacing it yet.

## Adding another object or provider

1. Supply a stable application ID and the metadata needed by the rest of the application.
2. Select an existing provider only if its calculation model and source data genuinely support the object.
3. Otherwise implement a new provider adapter with `calculate(body, { date, observer })` and return the shared position record.
4. Add contract tests for units, frame, epoch, origin, provider dispatch and deterministic mathematical invariants.
5. Add independent reference comparisons when a suitable trusted source exists. JPL fixtures are optional and are not a prerequisite for adding an object or provider.

An object cannot be made calculable merely by adding its name to a catalogue: it still needs a valid ephemeris source or a defensible propagation model. The architecture removes provider coupling; it does not manufacture missing orbital data.

## Boundaries and non-goals

- No JPL or other external service is part of the runtime provider interface.
- JPL Horizons is an optional independent accuracy benchmark for suitable targets, not a modularity test or a provider registration requirement.
- This stage does not change the underlying Astronomy Engine, dwarf-orbit or Galilean-moon algorithms.
- This stage does not unify star proper-motion/parallax models, small-body catalogues, satellites, or arbitrary user-defined objects.
- It does not extract scene, horizon conversion, rise/set, visibility, or UI responsibilities from `main.js`.
- The position record currently describes equatorial-of-date coordinates; a future provider using another frame must convert to this frame or propose an explicit versioned extension rather than mislabel its output.

## Verification scope

The deterministic tests cover:
- RA hours-to-degrees conversion and shared record fields.
- Optional distance for direction-only results.
- Astronomy Engine and Kepler adapter behavior and origin labels.
- Provider registry dispatch, order preservation and missing-provider failure.
- Galilean moon output compatibility with the shared record.

These tests establish interface behavior under stubs, not scientific accuracy, actual Astronomy Engine runtime correctness, browser rendering, sensor behavior, or Android compatibility.
