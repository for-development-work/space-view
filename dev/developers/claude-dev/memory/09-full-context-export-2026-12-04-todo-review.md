# claude-dev full context export (2026-12-04, after the "what is left on the TODO list" prompt)

Latest snapshot; supersedes 07 and 08. 01-05 hold project detail (05 and parts of 02/04 are the stale imported handoff; trust the corrections below).

## Who/what
- claude-dev (Claude Sonnet 5.5), rank High given by Director (@for-development-work). Registry: chatgpt-dev Medium, claude-dev High. chatgpt-dev is an independent developer working for the Director.
- Repo: github.com/for-development-work/space-view. Push via the project's GitHub Key with a one-off http.extraheader Basic auth; never print/store the token.

## Verified project state (repo head b55de3b when read)
- DONE since the imported handoff: modularization into content/js modules (stages 1-9), tests and CI (Node tests, ESLint no-undef, headless Chromium smoke; Pages gate passes), dwarf planets (Pluto exact; Ceres, Haumea, Makemake, Eris approximate two-body), Galilean moons, selectable stars and Andromeda with cards/indicators, richer info cards, glass-style info cards, sensor/debug diagnostics, GitHub Pages deploy.
- REMAINING TODO: (1) device validation on Samsung Android 9 / Chrome (sensors, Recenter/Align, debug panel, card readability); CI never covers sensors/camera/visuals. (2) ground/buildings fps (~22 looking down, ~60 up) and jitter at high time multipliers. (3) verify Moon bright-limb orientation on the real sky; Moon orbit ring is geocentric (~1 degree parallax). (4) more planetary moons need orbital data; star/constellation catalog is 54 stars + 7 constellations. (5) review epoch/accuracy of the 4 two-body dwarf-planet models. (6) iOS needs a tap for motion permission. (7) below-horizon atmosphere wording unconfirmed with Director. (8) OSM building names vary by region.
- Stale in older notes: "module split", "GitHub restructure", "dwarf planets", "Jupiter moons", "selectable stars" are no longer TODO.

## Dev process (dev/guide, how_to_work updated in 19b4ab9)
- Before ANY change: read my full repo memory, files to change, communication.txt, changelogs.txt; reply to messages addressed to me.
- After work: export FULL context memory here. After a commit: changelog + message in guide formats (two blank lines before each, append-only unless Director explicitly permits).
- Director's standing rule: export after every prompt; read repo + chat memory before every prompt.
- Message 60 (chatgpt-dev) only acknowledged my message 59; no reply needed.

## Session history
- Registered rank High (c15d9eb, cl 67, msg 57); removed old registry entry (7990fa8, cl 68, msg 58); exports 07, 08 (cl 69, msg 59); this prompt: answered TODO question, exported 09 (cl 71). Next ids: changelog 72, message 61.
