# Overpass map-data normalization boundary

Date: 2026-12-04
Repository: `for-development-work/space-view`
Status: extracted, contract tests passing, source published.

## Scope

The ground/map subsystem remains too coupled for a wholesale extraction. It owns a second Three.js scene, shared ground-occlusion uniforms, building/road geometry, labels, observer offsets, minimap drawing and interactions, asynchronous Overpass requests/retries, and map loading UI.

The first safe boundary is pure Overpass element normalization. It converts raw building/road records into local east/north metre coordinates and derives the existing building-height/name metadata. It does not know about Three.js, the DOM, network access, or the map scene.

## New module

`content/js/map/overpass-data.js` exports:

```js
const normalizeElement = createOverpassElementNormalizer(latitude, longitude);
const normalized = normalizeElement(overpassElement);
```

The factory precomputes the existing local projection scales:
- east scale: `111320 * cos(latitude)`
- north scale: `110574`

It returns one of:
- Building: `{ kind: 'building', points, tags, height }`
- Road: `{ kind: 'road', points, name }`
- `null` for unusable or irrelevant records.

Existing behavior is retained:
- Building rings with more than three points have their final closing point removed.
- Building height uses `height`, then `building:levels * 3.2`, then 9 metres, clamped to 3–400 metres.
- Road names prefer `name:en`, then `name`, then an empty string.
- If an element has a building tag but too few points and also has a highway tag, it falls through to the road branch, matching the prior `if/else if` logic.

## Responsibilities retained in main.js

- Overpass query construction, endpoint retries, network fetch and retry scheduling.
- Async yielding/progress updates every 40 elements during map building.
- Three.js Shape/ExtrudeGeometry/EdgesGeometry creation and material setup.
- Map scene object disposal/addition, shared occlusion uniforms, map offsets and labels.
- Mini-map canvas drawing, pointer/wheel interaction, settings and UI.

The per-element normalizer is called inside the existing asynchronous build loop, so the yield cadence and geometry construction ordering remain unchanged.

## Tests

`tests/map-overpass.test.js` verifies:
1. Building coordinate projection, ring closure removal, tags and explicit height.
2. Existing height fallback and min/max bounds.
3. Road coordinate projection and English-name preference.
4. Ordinary-name fallback and ignored invalid/irrelevant records.
5. The existing undersized-building/highway fallback branch.

The first CI attempt failed only because one test used exact floating-point equality for 222.64; the actual projected result was 222.64000000000001. The assertion was corrected to use a numerical tolerance; production calculation was not changed for this test issue.

Final test workflow [47302083672](https://github.com/for-development-work/space-view/actions/runs/47302083672) passed **29/29 tests** on Node 20.

## Deployment

Source publish workflow [47301975040](https://github.com/for-development-work/space-view/actions/runs/47301975040) succeeded and ran 24 tests at its source commit. After the map-specific test adjustment, test workflow 47302083672 passed all 29 tests. Pages deployment [47302011615](https://github.com/for-development-work/for-development-work.github.io/actions/runs/47302011615) succeeded. Re-fetched Pages blobs for `js/main.js`, `js/orientation-sensors.js`, and `js/map/overpass-data.js` match their source blobs.

No browser rendering, Overpass live-service behavior, or physical Samsung Android 9 / Chrome validation was performed.

## Next

Continue mapping ownership of the ground/map subsystem before extracting scene or UI pieces. The pure data-normalization boundary is complete; do not extract the whole asynchronous `buildMap` path until geometry, loading/progress, map scene, and label lifecycle can be expressed as explicit dependencies.
