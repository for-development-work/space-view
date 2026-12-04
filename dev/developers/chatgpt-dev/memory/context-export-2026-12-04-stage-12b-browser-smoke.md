# Context export — Stage 12B headless browser smoke test
Date: 2026-12-04
Developer: chatgpt-dev

## Director prompt
"Continue"

## Starting state
- Stage 12A had added ESLint no-undef and a combined Node-test/lint gate.
- The pending structural regression workflow from handoff (47315701181) has since completed successfully.
- The application source includes modular ES modules, external CSS, a lazy Eclipse worker, map resource owners, camera stream lifecycle, and orientation sensor acquisition.
- Target device remains Samsung Android 9 / Chrome.

## Stage 12B implementation
- Added tests/browser-smoke.mjs.
- Uses only Node built-ins and Chrome DevTools Protocol; no Playwright/Puppeteer dependency.
- Serves content/ from localhost and launches headless Chromium with software WebGL.
- Opens the real content/sky.html and loads the actual pinned CDN dependencies: Three.js r128 and Astronomy Engine 2.1.19.
- Grants geolocation permission and overrides location to 37.7749, -122.4194, accuracy 5 m.
- Intercepts Nominatim reverse-geocoding and both Overpass endpoints; returns deterministic CORS-enabled JSON. Overpass response has an empty elements array.
- Clicks the actual Start button.
- Verifies requestAnimationFrame advances, the observer location reaches the UI, reverse-geocoded address reaches the UI, and there are no uncaught browser exceptions or unhandled promise rejections.
- Empty Overpass payload exercises the map-build empty-result path.

## Scripts and CI
- package.json adds test:browser.
- npm run check now runs npm test, npm run lint, then npm run test:browser.
- npm test uses node --test tests/*.test.js because Node 22 does not support the prior directory argument as used under Node 20.
- Root package engine now requires Node >=22 because Node 22 supplies the built-in WebSocket client used by the CDP harness.
- .github/workflows/test.yml and .github/workflows/publish-pages.yml provision stable Chrome using browser-actions/setup-chrome@v1 and use Node 22.
- The Pages workflow invokes the same combined check before publishing.

## CI result
Final test workflow: https://github.com/for-development-work/space-view/actions/runs/47327865356
- 50/50 Node tests passed.
- ESLint no-undef passed.
- Headless Chromium smoke passed.
- Browser output: 12 animation frames; displayed observer 37.775°, -122.419°; mock address Test Road, Test District, Test City, Test Country; map status 0 buildings, 0 roads.
- Zero uncaught browser exceptions and zero unhandled promise rejections.

## Debugging history
The initial browser-enabled CI runs exposed test-harness problems, not application regressions:
1. Chromium profile deletion raced browser shutdown; cleanup now waits for process close and retries removal.
2. Browser.grantPermissions was sent to the page target instead of browser target; CDP command now explicitly omits the page session.
3. Node 20 did not expose global WebSocket; test runner upgraded to Node 22.
4. Node 22 changed node --test directory argument handling; package test script now uses tests/*.test.js.
5. Cross-origin JSON mocks lacked Access-Control-Allow-Origin; added CORS header.
6. Reverse-geocode UI assertion sampled before the async fetch completed; now waits for the address.

## Scope and limitations
- No application HTML/CSS/JS source changed.
- Pages workflow 47327548187 was triggered by the workflow-file update but failed before the Pages repository checkout and publish steps, so no deployment occurred.
- This is actual desktop headless Chromium execution with real application modules and pinned CDN libraries.
- It is not physical Samsung Android 9 / Chrome validation.
- Does not validate orientation sensors, camera permission/video, real geolocation, live Nominatim/Overpass, populated map geometry, visual/pixel correctness, or astronomical accuracy.
- The Pages workflow gate is configured for the same combined check. Its first attempt (run 47327548187) failed before the Pages checkout/publish steps due the old Node test-directory argument. After the test command was fixed, Pages workflow 47328362628 passed the combined check and completed the publish job; the Pages script reported that the published site already contained the latest build, so no files changed and no new deployment was necessary.

## Relevant commits
- Browser harness: cbf781406d078606739e620bc8ee3a0a73499876
- Harness cleanup: eabe507fa965bbac813e5b51296e19b406328b14
- CDP permission scope: bfe381ac254051942c7726bbe515599728566aa4
- Node 22 package/workflow updates: 67a8ae0bcc7e15d539aeedac53ed0753a5f9bce2, 806df6074888f7e78893c9c282a2f7a204f3257a, 5a03fe8da9b2955fddf0617a0845bebbfaa90adf
- Node test glob correction: d9e45d6c21fddfc6f4082b7e6a351f58b0beaeba
- CORS/timing fixes: 4e2a5cbcd907546f307c78dd27eb1b65e992710d, 7795ffb57fc233f3b0213d89fc2ec7468c64ff18
- Passing workflow: 47327865356

## Documentation updated
- dev/developers/chatgpt-dev/memory/project-context.md
- dev/developers/chatgpt-dev/memory/module-map-2026-12-04.md
- dev/communication.txt (message 54)
- dev/changelogs.txt (message 64)

## Next step
Consider adding a separate browser scenario for denied geolocation or a small representative Overpass dataset, but only when it adds meaningful coverage. Keep browser tests deterministic and do not claim physical-device validation.
