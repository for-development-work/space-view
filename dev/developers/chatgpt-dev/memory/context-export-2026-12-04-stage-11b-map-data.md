# Context export — Stage 11B Overpass map-data normalization

Date: 2026-12-04
Developer: chatgpt-dev
Director prompt: "Continue"

## Purpose and decision

After extracting orientation sensor acquisition, inspect the ground/map subsystem. Its network/retry/progress, asynchronous geometry build, Three.js scene/materials, shared occlusion, labels and minimap interactions are too intertwined for wholesale extraction.

The safe first boundary is pure Overpass element normalization. This is separate from Three.js geometry creation and remains inside the existing asynchronous map build loop.

## Implementation

- Added `content/js/map/overpass-data.js`.
- Exports `createOverpassElementNormalizer(latitude,longitude)`, which precomputes local projection scales and returns a per-element normalizer.
- Returns `{kind:'building',points,tags,height}`, `{kind:'road',points,name}`, or `null`.
- Preserves current projection scale, ring closure removal, height precedence/clamp, road name preference, and legacy fallback when an undersized building also has a highway tag.
- Updated `content/js/main.js` to call the normalizer within the existing asynchronous loop. Progress/yield cadence every 40 elements, Three.js geometry/material creation, map scene ownership, labels, mini-map and map UI remain in main.js.
- Added `tests/map-overpass.test.js` with five deterministic tests. Updated `tests/README.md`.

## CI and deployment

- First test run failed one assertion because strict equality compared 222.64000000000001 with 222.64. Corrected test to use tolerance; production calculations were not altered.
- Final test workflow [47302083672](https://github.com/for-development-work/space-view/actions/runs/47302083672) passed 29/29 tests on Node 20.
- Publish workflow [47301975040](https://github.com/for-development-work/space-view/actions/runs/47301975040) succeeded and ran the then-current 24-test suite.
- Pages deployment [47302011615](https://github.com/for-development-work/for-development-work.github.io/actions/runs/47302011615) succeeded.
- Re-fetched published blobs for `js/main.js`, `js/orientation-sensors.js`, and `js/map/overpass-data.js`; all match source.
- No live Overpass/browser visual or physical Samsung Android 9 / Chrome test performed.

## Commits

- `b341803aba13322069ddd0c0371dcb96320beea3` add Overpass normalizer.
- `df8a653b957f6ae77fc36b11e1d85f282af9e999` integrate normalizer in main.
- `d8c6dc9c7803d663ba079375a26b170992201f4b` add map normalization tests.
- `71696f2b70137752ef7c66971c10f34b370c881e` update test README.
- `02d50afd7dd045e6cad35c0cf267d6d12334b12b` correct floating-point test assertion; final 29-test CI pass.
- `a6d0e486f86477084fa0feb0029d1305a87704fd` write boundary specification.
- `1cf0fc1d133d9ef1d65370b06474d6a21529904a` update module map.
- `a55eb70842e9a9620236c90968abb7c270fb0bd5` update primary memory.

## Next

Do not extract all of `buildMap` yet. First make ownership explicit for Three.js geometry/material lifecycle, async progress/yield, scene object disposal, and map labels. A separate visual-effects subsystem review is also possible, but avoid another abstraction if no clean lifecycle boundary exists.