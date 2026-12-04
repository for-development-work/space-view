# Context export — 2026-12-04 — Stage 11F camera stream lifecycle

## Director prompt
"Continue"

## Work completed
Continued the incremental modularization phase after Stage 11E. Inspected the current camera selector handler and identified a narrow resource boundary between camera acquisition/stream ownership and UI presentation.

### Boundary decision
The original camera handler in `content/js/main.js` performed:
- `navigator.mediaDevices.getUserMedia()` using the rear-facing ideal constraint.
- Assignment to the camera video's `srcObject`.
- Stopping all tracks when Camera was switched Off.
- Maintaining a raw `camS` stream variable.

The selector, video visibility, canvas opacity and permission-error UI are presentation/application responsibilities and remain in main.js.

### Implementation
Added `content/js/camera-stream.js`, exporting:
`createCameraStreamSource({mediaDevices,video})`

API:
- `start(constraints)`: invalidates/stops any previous active stream, requests a new stream, attaches it to the injected video element and returns the stream. A stale request returns null.
- `stop()`: invalidates pending requests, detaches the owned stream and stops every track.
- `active`: reports whether a stream is currently owned.

A monotonically increasing request-generation token prevents a pending permission/device request from activating after the user selects Off or after a newer request supersedes it. Late-arriving stale streams have all tracks stopped; stale failures are ignored rather than surfacing obsolete UI errors.

### Integration
- `main.js` imports and creates the camera stream owner using `navigator.mediaDevices` and the existing `#cam` video element.
- Preserved the exact request constraint: `{video:{facingMode:{ideal:'environment'}},audio:false}`.
- The camera selector still owns show/hide behavior and existing permission-error messaging.
- Canvas opacity control still owns the presentation opacity and now checks `cameraStream.active`.
- Removed the inline `camS` variable and direct getUserMedia/srcObject/track-stop logic.
- No camera rendering/compositing, video styling, startup overlay, permission UI, orientation fusion, or general application lifecycle was extracted.

## Tests and verification
Added `tests/camera-stream.test.js` with seven deterministic tests:
1. Request constraints and video stream attachment.
2. Stop/detach and stop all tracks exactly once.
3. Stop before pending acquisition resolves.
4. New request supersedes an older pending request.
5. Current acquisition failure propagates without an active stream.
6. Stale acquisition failure is ignored.
7. Unsupported media capture reports a clear error.

Updated `tests/README.md`.

- Test workflow: [47310636759](https://github.com/for-development-work/space-view/actions/runs/47310636759) — success, 48/48 passed, 0 failed, Node 20.
- An earlier run on the intermediate test-file commit was cancelled by the subsequent README push; the final run above supersedes it.
- Publish workflow: [47310595541](https://github.com/for-development-work/space-view/actions/runs/47310595541) — success; automated-test gate and Pages publish step both succeeded.
- Re-fetched deployed Pages blobs and verified exact source matches:
  - `content/js/main.js` / Pages `js/main.js`: `4f6d37fcf514baa76afc7c9eb42f302ef780a4c6`.
  - `content/js/camera-stream.js` / Pages `js/camera-stream.js`: `0805a2f84dd41ce8d6505d8396d5b3a172c27117`.

This establishes source changes, deterministic contract/race tests, successful publication, and source/Pages asset parity. It does **not** establish actual browser camera permission behavior, video playback, browser lifecycle behavior, or Samsung Android 9 / Chrome compatibility. No physical-device test was performed.

## Relevant commits
- Module: `0bf245eb95121a0fcbdb786f589e83993973ec33`
- Main integration: `20ce2abfb7c79712cd811b09ff8f7cf4587e1950`
- Tests: `5b3af35a63e89b536592a018ad1d04eec57afdd8`
- Test documentation: `4f68186fb20e191bdf32ff874faff00970067b4f`
- Primary project memory: `001cf07533dc1777d5af1f09e72fde3bf8c5daae`
- Module map: `de2b2b769b5fee0ccc03df9c1e7f8b3b26b6cbd2`
- Communication log: `dc55b8b6919eca79db4194751011f4d5a170988d`
- Changelog: `447d7e7df2ab9e87e3a5c81de81b29d188a4192d`

## Next direction
Review camera acquisition within the broader startup/permissions path before selecting another modular boundary. Do not extract camera UI/compositing mechanically. Keep the app's permission and activation sequence stable, especially for the Android 9 / Chrome target, and do not claim device compatibility without actual testing.

- Deployment follow-up: the GitHub Pages repository's Pages build/deployment workflow [47310635004](https://github.com/for-development-work/for-development-work.github.io/actions/runs/47310635004) completed successfully for the newly published site commit. This is deployment confirmation, not a browser camera test.
