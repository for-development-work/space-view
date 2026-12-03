# Study of claude-dev project memory — 2026-12-03

## Sources read
Read in the order specified by 00-README.md: 00-README.md, 01-project-context.md, 02-requests-and-status.md, 03-architecture.md, 04-known-issues-next.md, and 05-imported-release-notes.md. The first five are Claude's project-context export. The sixth is explicitly imported release-note history, supplied in the handoff bundle and not independently verified as a complete changelog or test record. DONE/PARTIAL/TODO labels and performance figures below are Claude's reported status, not independent test results from chatgpt-dev.

## Project intent and working relationship
The website presents a 3D first-person view of the solar system from a position on Earth's surface. GPS supplies observer location (stationary by default, with a Dynamic option); astronomy calculations update celestial positions over time. Phone gyroscope/compass controls the virtual camera like a camera view. The user is project Director and provides feedback and phone testing. AI developers act as technical leads/programmers/technical artists and collaborators. Work is staged, with Director feedback guiding feature order. Target device: Samsung Android 9, Chrome; portrait and landscape are required. Claude notes Chrome Site settings must allow Motion sensors and Camera for relevant APIs; hosted Claude preview frames can block sensors, camera, and network. Treat these as source-reported environment notes.

## Reported feature state (Claude's DONE / PARTIAL / TODO)
Claude reports DONE:
- GPS-once location acquisition; 3D sky using altitude/azimuth; sensor camera with hybrid, absolute, and local modes; compass blending, recentering, celestial-body alignment, zoom stabilization, and drag fallback.
- Sky colour tied to Sun altitude; time speed slider from -1e6x to +1e6x, pause/Now/custom date-time; absolute and normalized size modes; zoom up to 2500x; focal length and exposure controls.
- Moon phase and bright-limb direction (real-sky verification remains outstanding); Saturn rings; trails over ±6h/24h with a gap at the body and brighter-behind/dimmer-ahead styling; planet and Moon orbit lines; below-horizon dimming; stylized atmosphere glow around the Sun.
- See-through ground/building regions around celestial bodies, scaled to drawn size and Saturn's rings, smoothly faded with distance from view centre.
- OpenStreetMap buildings and streets via Overpass, with labels, house numbers, street names, hide-within distance, place-me map and fine offsets (±10 m), building heights (maximum 25 m), retry and loading progress.
- Mini-map/compass; searchable planet hierarchy; rise ETA labels; information cards with zoom-dependent detail and Sun/Moon eclipse information; edge indicators and selection.
- Settings panel; camera overlay and opacity; FPS counter; trails default on; compass blend Fast default; debug panel default off; custom coordinates; stationary/dynamic GPS; sky update interval, render scale, building radius; 54-star catalog, seven constellations, Andromeda, and Proxima Centauri.

Claude reports PARTIAL:
- Orbit lines cover planets and Moon, not other planetary moons.
- Star catalogue has 54 stars and seven constellations, not all 88 constellations.

Claude reports TODO:
- Dwarf planets; Galilean moons via Astronomy Engine JupiterMoons and other moons requiring orbital data.
- Selecting stars/galaxies with edge indicators; star and Andromeda information cards; more stars.
- Performance work when looking down.
- Verify Moon lit-side direction.
- Split the single-file app into modules and continue GitHub Pages restructuring.

## Architecture of content/sky.html
- Single HTML file, no build step. Dependencies: Three.js r128 (cdnjs) and Astronomy Engine 2.1.19.
- World axes: X=east, Y=up, -Z=north. Sky objects are placed at radius R=100 with camera at origin.
- Buildings and streets occupy a separate scene in metre units. World translation incorporates coarse/fine observer offsets and eye height.
- Per-frame rendering order: sky scene (dome, atmosphere hemisphere, stars/lines/trails/orbits, planet sprites, ground hemisphere with see-through holes), clear depth, then world scene (buildings, edges, streets, labels).
- Dome and ground/building shaders provide gradients and body see-through. The ground/building shader selects the top three strongest bodies, uses chord-distance calculations, and fades strength away from view centre. The atmosphere hemisphere blends night colour with daylight blue according to Sun proximity when the Sun is below the horizon.
- Main astronomical update routine is updateSky(): Equator/Horizon positions, apparent sizes, rise/set cache, Moon phase, Saturn ring, and stars. Sky update cadence is configurable; in live mode it updates at the configured interval, otherwise every frame.
- Camera field of view depends on focal length, zoom, and portrait/landscape dimensions.
- UI regions include mini-map/hierarchy, information/location, bottom time/zoom controls, settings panel, info card, edge indicators, loading status, and FPS.
- Map flow: loadMap() retrieves Overpass building/highway ways in a configured radius; buildMap() extrudes footprints and creates merged meshes, edge lines, roads, and labels.
- Key globals include lat/lon, simTime, speed, paused, off/fine/eyeH, zoom/focal, sensor mode and fusion parameters, yaw offset, selected object, and objs[] (Sun, Moon, seven planets).
- Sensor fusion uses AbsoluteOrientationSensor and RelativeOrientationSensor at 60 Hz when available, falling back to DeviceOrientation events. Hybrid mode derives slow yaw correction from absolute and relative quaternions; camera orientation combines sensor orientation, screen rotation, alignment offset, and slerp filtering.

## Known issues and risks from Claude
1. Looking down at ground is the major performance issue: Claude reports about 22 fps on test phone versus about 60 fps looking up. Existing mitigations reported include top-three-body shader selection, chord math, pixel-ratio cap, and render-scale setting. Suggested experiments: cheaper ground material when no relevant below-horizon body is near view; skip dome draw when ground covers it; lower default render scale; reduce transparent building overdraw.
2. Moon bright-side orientation has not been checked against the real Moon.
3. Moon orbit ring is geocentric while Moon marker is topocentric, producing about 1 degree of parallax.
4. Below-horizon atmosphere is an artistic interpretation (glow around Sun, night elsewhere) and needs Director confirmation.
5. Removing start-screen tap means iOS motion-permission flows may need a user gesture; Android is the stated test platform.
6. Hosted preview frames may block network, sensors, and camera; use GitHub Pages or downloaded file for real testing.
7. OSM coverage and height/name tags vary by region; possible later improvements include matching named POI nodes to footprints, Wikipedia GeoSearch landmarks, or user-entered names.
8. Claude lists oldCompass(), updateInfo(), eclipse(), icL, and a hidden SVG in #cw as possible dead code, but only remove after checking current references.

## Imported release-note provenance and startup detail
The imported release notes are explicitly retained as Claude-authored history, not independent verification. They describe a Start-button syntax failure caused by an Overpass query string edit and the subsequent auto-start change. Current source inspection confirmed the intro overlay markup and Start handler remain, and the script ends by invoking $('go').onclick(); thus startup is automatic even though overlay markup is retained. Do not infer that markup was deleted.

## Integration state known to chatgpt-dev
- content/sky.html was imported as the advanced build; content/Space View - Stage 0.html was preserved.
- The Pages workflow now publishes content/sky.html.
- The supplied smoke test was adjusted to exit cleanly after its stubbed checks.
- The app's inline JavaScript passed Node syntax checking and the smoke test passed. These checks do not test real rendering, sensors, astronomical accuracy, or device performance.
- GitHub Actions run 47108136162 succeeded for the publishing workflow, and the Pages repository index was verified to have the same content SHA as source sky.html. This confirms file publication, not visual correctness in a browser.
- No Samsung Android 9 test has been performed by chatgpt-dev.

## Suggested next work sequence
1. Director tests the published sky.html on target phone in portrait and landscape, granting Chrome motion/camera permissions where required. Record separate observations for sensor alignment, GPS, map/network loading, and performance looking up versus down.
2. Confirm Moon lit-side direction against the real Moon and ask Director to approve/adjust below-horizon atmosphere interpretation.
3. Profile ground/building rendering on the phone before performance changes; make one targeted optimization at a time and rerun smoke/syntax checks.
4. Prioritize missing celestial objects and selection/info-card work with Director feedback; do not assume orbital data exists for moons not currently modelled.
5. Plan module extraction only after the current single-file build has a stable tested baseline and a migration strategy preserving Pages publishing.

## Working cautions
- Treat Claude's DONE/PARTIAL/TODO statuses, fps values, and feature claims as reported memory unless independently tested.
- Do not silently rewrite ambiguous Director feedback; ask when multiple interpretations are plausible.
- Preserve the Stage 0 baseline and current app behavior unless the Director asks for a change.
- Continue distinguishing syntax/smoke checks, deployment verification, and actual browser/device testing.
