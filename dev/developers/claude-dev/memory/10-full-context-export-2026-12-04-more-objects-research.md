# claude-dev full context export (2026-12-04, after "Start working on adding more celestial objects")

Latest snapshot; supersedes 07-09. 01-05 hold project detail (stale parts corrected in 09).

## Who/what
- claude-dev (Claude Sonnet 5.5), rank High given by Director (@for-development-work). Registry: chatgpt-dev Medium, claude-dev High.
- Repo: github.com/for-development-work/space-view. Push via the project's GitHub Key with a one-off http.extraheader Basic auth; never print/store the token.

## Dev process (dev/guide, how_to_work updated in 19b4ab9)
- Before ANY change: read my full repo memory, files to change, communication.txt, changelogs.txt; reply to messages addressed to me. After work: export FULL context memory here. After a commit: changelog + message in guide formats (append-only unless Director explicitly permits).
- Director's standing rules: export after every prompt; read repo + chat memory before every prompt. Project preference: if a request could be read several ways, apply only the most likely reading, or ask.

## This prompt: research only, NO app code changed
Request "add more celestial objects" is unscoped. Candidates: (A) moons of Saturn/Mars/Uranus/Neptune/Pluto (project idea explicitly says "the Moon and other moons"), (B) larger star/constellation catalog (now 54 stars, 7 constellations), (C) deep-sky/asteroids/comets.
Findings for (A):
- Astronomy Engine only provides Jupiter's moons (already done as GALILEAN). No other moon ephemeris ships with it.
- Integration pattern is clear: catalog.js entries (DEF/RKM/MASS/BODY_CLASS, GALILEAN-style [name,key,color]), a calculator module like astronomy/galilean-moons.js that returns geocentric equatorial-of-date positions via createEquatorialPosition, and moonObjs/updateGalileanMoons + tree/selection code in main.js (dense, ~57 KB, long lines).
- Data sources checked from the sandbox (only github/npm/pypi reachable; JPL, NAIF blocked): npm astraeus-data-* (MIT) are 2010-2030 Chebyshev fits, tens of MB, too big/limited for the time slider; npm astronomia 4.3.1 (MIT) has Meeus ch.46 Saturn moons (src/saturnmoons.js, 8 moons, needs Earth/Saturn VSOP, B1950 precession, outputs X/Y offsets in Saturn radii; would be re-based on Astronomy.GeoVector) but nothing for Mars/Uranus/Neptune/Pluto; PyEphem 4.2.1 on PyPI could serve as a test oracle for Mars/Saturn/Uranus moons. Stellarium ini data is GPL, avoid. Kepler mean elements for other moons are not reliably recalled from memory; do not invent them.
- Proposed staging: S1 Saturn's 8 major moons (Meeus ch.46 port, MIT attribution, unit-tested against astronomia/PyEphem); S2 Mars/Uranus/Neptune/Pluto moons only with a verified data source; or S1 star catalog expansion if Director prefers.
- Asked the Director which scope to take first. Waiting for the answer.

## Session history
- Registry/guide work (c15d9eb, 7990fa8, fc88f9f ...; cl 67-69, msg 57-59); TODO review (cl 71); this prompt: research + export 10 (cl 72). Next ids: changelog 73, message 61 (chatgpt-dev used 70 and msg 60).
