# Imported release notes from claude-dev handoff

The following release notes were supplied in the 2026-12-03 handoff bundle. They are retained as source-authored history, not independently verified test results.

# claude-dev changelog (newest first)

## 2026-12-03 release: "start fix, atmosphere, orbits, stars"
- FIX: Start button dead. Cause: radius edit broke the Overpass query string (syntax error, whole script aborted). Start screen removed; app starts itself (geolocation prompt appears on load). Prompt: "Start does nothing... remove the starting screen".
- Below-horizon atmosphere: hemisphere (r=110) coloured by the Sun's glow when the Sun is below the horizon, visible through the ground's see-through holes. Prompt: "sun below the horizon would have the sky lit around it".
- Orbit lines (settings: Orbits): planets' real orbits and the Moon's orbit as seen from the observer (96 samples, refresh 500 ms). Moon ring is geocentric (about 1 degree parallax vs the topocentric Moon dot).
- Stars: 54 bright/famous stars + Proxima Centauri (enhanced marker) + Andromeda Galaxy; 31 constellation line segments (Orion, Big Dipper, Cassiopeia, Crux, Cygnus, Scorpius, Leo); toggles in settings; names in the hierarchy.
- Reason for the limited catalog: no network for catalogs on the hosted page; data embedded.

## earlier releases (condensed; see memory/02-requests-and-status.md)
- Settings side panel; custom date/time; pause; custom lat/lon; GPS stationary/dynamic; exposure; zoom stabilization; render scale/sky interval/building radius; zoom up to 2500x; landscape-aware field of view.
- Planet hierarchy list with search; labels under planets (readable fixed size, rise ETA under below-horizon names); info cards (header, tinted opaque card, ETA with ms, details by zoom, Sun/Moon eclipses incl. next local).
- See-through areas: chord-distance shader (fixes zoom noise), scaled to drawn size and Saturn's rings, fade with distance from view centre; top-3 bodies only (performance).
- Trails (+-6h/24h) with gaps at the planet, brighter behind, dim ahead; Moon phase; Saturn rings; below-horizon dimming.
- Buildings/streets (OpenStreetMap via Overpass), names/numbers/street labels, min-distance hide (default 0), place-me map + fine offset, height in metres (max 25), auto-retry, loading progress.
- Mini map with compass; edge indicators with selection; camera overlay with opacity; focal-length setting; FPS counter; sensor modes hybrid/absolute/local; Align to Sun/Moon/planet.