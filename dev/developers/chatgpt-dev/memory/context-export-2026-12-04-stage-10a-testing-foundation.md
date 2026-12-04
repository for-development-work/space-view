# Stage 10A — Automated testing foundation

Date: 2026-12-04
Developer: @chatgpt-dev
Prompt: Start implementing (Director: @for-development-work)

## Scope
Implemented the first repeatable automated validation layer before further modularization. No application HTML, CSS, or JavaScript behavior was changed.

## Added files
- `package.json`: `npm test` runs `node --test tests`; Node.js >=20; no third-party test dependencies.
- `content/package.json`: scopes browser source modules as ES modules for Node tooling without adding a root-wide module mode.
- `tests/package.json`: scopes tests as ES modules.
- `tests/structural.test.js`: DOM ID uniqueness, literal DOM references, local HTML assets, CDN script order, local module graph and worker URL.
- `tests/catalog-integrity.test.js`: body metadata, Galilean moon metadata, Kepler bounds, orbital periods, star coordinate bounds, constellation indices.
- `tests/README.md`: run instructions, coverage and limitations.
- `.github/workflows/test.yml`: PR and test/config-only push automation.

## Deployment gate
Updated `.github/workflows/publish-pages.yml` to run `npm test` after checking out the app and before checking out/copying to the Pages repository. A failing suite stops the publish job. Existing Pages copy behavior remains unchanged. The workflow copies only `content/sky.html`, `content/css/**`, and `content/js/**`; `content/package.json` is not deployed.

## CI discovery and correction
The first run failed because a root-level `type: module` made Node's default `node --test` discovery execute the existing CommonJS `dev/tools/smoke-test.js`, which uses `require`. Fixed by removing root module mode, using `node --test tests`, and scoping module markers to `content/` and `tests/`. The legacy developer utility was not modified.

## Verification
- Final test run: [47294807951](https://github.com/for-development-work/space-view/actions/runs/47294807951) — success, 10 passed, 0 failed, Node 20.20.2.
- Publish workflow: [47294679548](https://github.com/for-development-work/space-view/actions/runs/47294679548) — success; test gate and existing publish-copy step succeeded.
- No browser runtime, Astronomy Engine runtime, scientific accuracy, rendering, sensor, or physical Samsung Android 9 / Chrome validation was performed.

## Next stages
- Stage 10B: make the previous astronomy parity harnesses durable tests and add independently sourced reference cases with documented conventions/tolerances.
- Stage 10C: add Playwright browser startup/integration tests and runtime error capture.
- Continue to defer high-coupling subsystem extraction until test and ownership boundaries are clearer.
