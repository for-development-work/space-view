# Context export — 2026-12-04 Stage 12A: static runtime-error prevention

## Director direction
The Director confirmed the deployed `lab is not defined` runtime error is resolved and requested continued automated-test development to prevent uncaught errors between implementations.

## Baseline review
The current suite uses Node's built-in test runner and contains:
- HTML structure/DOM ID checks and local asset/import/worker-reference resolution.
- A regression assertion that star-label creation calls the shared `label()` helper and no removed `lab()` helper remains.
- Deterministic tests for astronomy module contracts, orientation sensor acquisition, camera stream lifecycle, Overpass normalization, map geometry buffers, map scene resources, and map-label resources.

These tests did not statically inspect unresolved lexical identifiers in the large application composition root. The reported `lab()` failure demonstrated that import resolution and extracted-module unit tests alone do not catch stale helper names left behind by refactors.

## Stage 12A implementation
Added ESLint 9.20.1 `no-undef` analysis:
- New root config: `eslint.config.mjs`.
- Checks every `content/js/**/*.js` file, including the classic `eclipse-worker.js`, and every `tests/**/*.js` file.
- Declares browser and worker host globals explicitly. The worker's `Astronomy` global is declared because the classic worker imports Astronomy Engine through `importScripts()`.
- Intentionally uses only `no-undef`; no style/formatting or unused-variable rules were introduced.

Added scripts in root `package.json`:
- `npm test`: existing Node unit tests.
- `npm run lint`: runs pinned ESLint CLI 9.20.1 through `npx`.
- `npm run check`: runs the unit tests followed by lint.

Updated `.github/workflows/test.yml` so the combined check runs on relevant source/test/config pushes and pull requests. Updated `.github/workflows/publish-pages.yml` so Pages publishing is gated by the combined check. Expanded `tests/README.md` to describe what lint detects and its limitations.

No application HTML, CSS or JS runtime source changed in Stage 12A. No deployment is required for these test-only changes.

## Commits
- Package scripts: `df141fb3ee4ed7925accc91ceafd6593df577def`
- Test workflow: `afa9fbfc7d04c257cbea32448f93a5c69565b056`
- Publish gate: `09c41349bcdeab2070e2345000f9ebccede13aea`
- ESLint config: `09d945d70f34fc8a400dec6037e58356af2e8981`
- Test workflow path-filter correction: `c1eb2c2219ed9c237f083984ac4df640488a2200`
- README: `3bdccb380506366760928ec787599265c88c0717`, `b3ccb946db654e07d6e223b56bbe655ff1e9082d`
- Primary memory: `394c17cd796a9949d7daab07569daaec77b86a29`
- Module map: `96c9b440a74e01cd1a9488734999b81439eb2fc9`
- Changelog: `49e589fae9754b97192a6959f554e5e7a9144439`
- Communication: `c9f17fd077fe55ccc6893f0e003b8a37c1282881`

## Verification status
- Re-fetched and inspected the updated package scripts, ESLint config, workflow files, README, structural regression test, primary memory and module map.
- The development container could not resolve npm registry DNS, so ESLint could not be installed/run locally.
- GitHub Actions workflow-run lookup returned no run for the latest commits. Neither `npm test` nor the new lint step is claimed as executed for Stage 12A. Wait for a confirmed Actions result before reporting a pass.
- No app code changed, so no Pages publish was expected or triggered.

## What this catches / what it does not
The new static rule catches undeclared identifiers, including stale or misspelled helper names such as the removed `lab()` call. It does not catch every undefined property access, arbitrary runtime `TypeError`, array/config length mismatch, asynchronous rejection, browser API incompatibility, or rendering failure.

## Recommended Stage 12B
Add a headless-browser startup and first-frame smoke test. Use a controlled local server and deterministic mocks for geolocation, orientation sensors, and external map/reverse-geocoding requests. Capture Playwright `pageerror`, console errors and `unhandledrejection`; assert the application module starts and several animation frames progress. Keep this separate from the fast Node unit tests. Such a test is still not equivalent to physical Samsung Android 9 / Chrome validation.


## Stage 12A follow-up — defect found and corrected by lint
The first CI run passed all 49 Node tests but ESLint found `buildMapGeometry` undefined at main.js:249. The app imported `createMapGeometryBuilder` but had never called the factory. This would fail when a successful location/Overpass response reached map construction. Fixed by initializing `const buildMapGeometry=createMapGeometryBuilder(THREE)` beside the map resource owners. Added a structural regression test for both initialization and awaited invocation.

Fix commit: `5e03fcf42d53a3f50afa6cf3a0bbb7f92085a7e5`.
Test commit: `f7fcce197dd67f440d7046285d3a9a93d81d8078`.
README commit: `bc8c6bb6713121e79d36991bb67c285ebc27a246`.

Publish workflow [47315305087](https://github.com/for-development-work/space-view/actions/runs/47315305087) passed the combined check: 49/49 Node tests, zero failures, and ESLint no-undef with no reported errors. The Pages publish step succeeded. Re-fetched deployed Pages `js/main.js` blob SHA `3aecb58f75e5f0b63bc9dbc4e5e1fdf21b864937` exactly matches canonical source. The separate test workflow was still marked in progress when last checked; the publish workflow's own combined-check step is the confirmed successful gate.

This validates the static check and deployment, not actual browser map rendering, live Overpass behavior, or physical Samsung Android 9 / Chrome. Next layer remains a controlled headless-browser startup/first-frame test that captures page errors and unhandled rejections.


### Structural assertion cleanup
The map-builder regression test now uses literal `String.includes()` assertions instead of escaped regex syntax. Commit: `1cd4cd64d154c501d172fe94277abc04e9e01ad1`. Test workflow run [47315701181](https://github.com/for-development-work/space-view/actions/runs/47315701181) was pending at handoff. The confirmed 49/49 Node + ESLint pass in publish workflow 47315305087 predates this test-only commit; the additional assertion is not yet CI-verified.
