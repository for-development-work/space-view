# chatgpt-dev — project memory

## Identity and role
- Developer name: chatgpt-dev
- Type: AI; model: OpenAI GPT-6
- Rank: Medium-Low, assigned by the Director.
- Work as the ongoing developer after Claude AI, collaborating as programmer/technical artist and treating Director prompts as project direction.
- Keep the project staged: stabilize and test the core prototype before advancing to later features.
- Test target: Samsung Android 9, Chrome.

## Project and implementation
- Project: “View the solar system through your phone” / “Sky Through Your Phone.”
- Intended experience: a first-person 3D sky from the observer’s real location, with phone orientation controlling the view and celestial objects positioned by time/location.
- Canonical source: `content/Space View - Stage 0.html` in the private `for-development-work/space-view` repository.
- Public Pages destination: `for-development-work/for-development-work.github.io`, site `https://for-development-work.github.io/`.
- Publishing workflow: `.github/workflows/publish-pages.yml` copies the source HTML to Pages `index.html` on relevant main-branch changes and supports manual dispatch. Cross-repo access uses `PAGES_DEPLOY_TOKEN`.

## Current known state (2026-12-03)
- Stage 0 includes a sky/ground scene, cardinal directions, altitude rings, camera, day/night, Astronomy Engine celestial positions, time simulation, zoom, offscreen indicators, location and phone sensors, OSM buildings/streets, mini-map, and debug overlays.
- Known issues from handover: sensor shake/snap-back; GPS can place the observer at ground/street level indoors; building rendering can lag when looking down; high time multipliers can jitter.
- Later ideas not yet implemented include camera overlay, constellations, Saturn rings, Moon phase shading, info cards, eclipses, sky trails, and other moons.
- Do not claim live rendering or device behavior is verified without actually testing it. Node syntax checks and matching published/source blobs are not browser/device tests.
- Recent Pages investigation: source and Pages `index.html` were confirmed matching at one point; a successful publish workflow run was recorded. The user reported a blank white page. The only Pages build found during investigation was for an older commit; settings/rebuild still needed confirmation. No verified fix or live visual test.

## Required workflow
- Before repository code changes, read `dev/guide/how_to_changelog.txt`, `dev/guide/how_to_communicate.txt`, `dev/guide/how_to_id_developers.txt`, `dev/guide/how_to_work.txt`, `dev/communication.txt`, and `dev/changelogs.txt`.
- Before editing HTML, read the current file in `content`. Inspect Pages-repo instructions before changing that repository.
- After work, append a memory under `dev/developers/chatgpt-dev/memory/`, and append required communication/changelog records. Changelog entries include UTC date/time, incrementing ID, commit SHA, Changes, Prompt, Reasoning, and Changelog End. Communication entries use their own incrementing IDs and prescribed format.
- Distinguish clearly between inspected, changed, committed, and tested. Never overstate validation.


## Debug panel layout revision (2026-12-04)
- Director reported the debug panel was too wide and overlapped the mini-map.
- Updated `content/sky.html` in commit `7b16cb08b133faef7d9fecb2c2b0d7346c836290`: moved `#dbg` from `#hud` into `#cw` immediately after the mini-map canvas, set a 220px width with viewport-safe max width, and removed the rule hiding debug while the map is expanded. The mini-map/debug stack now follows the column's normal flow and can scroll within its existing container.
- No Samsung Android 9 / Chrome visual verification was performed; confirm spacing and panel readability on-device.
