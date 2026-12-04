# Director requests and status (DONE / PARTIAL / TODO)
DONE: GPS-once location; 3D sky from alt/az; sensor camera (hybrid/absolute/local modes, compass blend, recenter, Align to a body, zoom stabilization); drag fallback.
DONE: sky colours by Sun altitude; time slider (-1e6..+1e6x), pause, Now, custom date/time; size modes (absolute default / normalized); zoom up to 2500x; focal length setting; exposure.
DONE: Moon phase + bright limb direction (UNVERIFIED on a real sky); Saturn rings; trails (+-6h/24h, gap at planet, bright behind/dim ahead); orbit lines (planets + Moon); below-horizon dimming and atmosphere glow around the Sun.
DONE: see-through areas in ground/buildings around bodies (smooth, scaled with drawn size and rings, fade by distance from view centre).
DONE: OpenStreetMap buildings + streets (Overpass), labels (names, house numbers, streets), hide-within distance (default 0), place-me map + fine offset +-10 m, height in metres (max 25), auto-retry with progress.
DONE: mini map with compass (top-left), planet hierarchy with search, labels under planets with rise ETA, info cards (ETA with ms, details by zoom, Sun/Moon eclipses incl. next local), edge indicators + selection from the list.
DONE: settings side panel; camera overlay with opacity; FPS counter (on by default); trails on by default; compass blend Fast default; debug panel off by default; custom lat/lon; GPS Stationary/Dynamic; sky update interval, render scale, building radius; stars, constellations, Andromeda, Proxima Centauri.
PARTIAL: orbit lines only for planets + Moon (moon orbits of other planets need data); stars catalog is 54 stars + 7 constellations (not all 88).
TODO: dwarf planets; Galilean moons (astronomy-engine JupiterMoons) and other moons (need orbital data); selecting stars/galaxies with edge indicators; info cards for stars/Andromeda (distance etc.); more stars; performance when looking down; confirm Moon lit-side direction; GitHub restructure (modules + Pages).

## Current status correction — 2026-12-04
The TODO list above is the imported handoff snapshot and is now stale. The following items have since been implemented in `content/sky.html`:
- Pluto and the four other dwarf planets (Ceres, Haumea, Makemake, Eris); the latter four use an explicitly disclosed approximate two-body model.
- Io, Europa, Ganymede, and Callisto via Astronomy Engine's JupiterMoons API, selectable with hierarchy entries, info cards, and edge indicators.
- Selectable stars and Andromeda with edge indicators and dedicated info cards.
- Recent UI tuning: info cards use glass-style transparent surfaces/backdrop blur and remain anchored to the right of celestial objects; text opacity was reduced while blur remains. Mini-map/debug layout and absolute/relative sensor quaternion + heading diagnostics were also added.

Current outstanding work:
1. Validate current build on the Director's Samsung Android 9 / Chrome: sensor readings and camera response in each mode, Recenter/Align, debug panel placement, info-card readability/transparency/blur, and general stability. No recent source-level syntax checks count as device validation.
2. Investigate frame rate when looking down at ground/buildings and jitter at high time multipliers.
3. Verify Moon bright-limb orientation against the real sky; verify Moon orbit-ring/geocentric discrepancy if relevant.
4. Add additional planetary moons only after obtaining suitable orbital data; expand star/constellation coverage beyond the current limited catalog.
5. Review the accuracy/epoch assumptions of the four custom dwarf-planet two-body approximations.
6. Consider splitting the monolithic HTML into modules after Stage 0 is stable and tested.

Role note for future developers: chatgpt-dev is an independent ongoing developer working directly for the Director, not merely Claude's assistant or a source of suggestions. Implement clear Director requests directly; Claude's handoff is project context, not a requirement to defer implementation.

## Info-card content update — 2026-12-04
The Director requested more relevant celestial-body information. Implemented in `content/sky.html` commit `92c877482ce5b625f7fa4e05248a2010b7c81d68`: planet cards identify terrestrial/gas/ice/dwarf classes; Sun and Moon/Galilean moons receive specific classifications; selected bright-star cards include known spectral/luminosity classes, with missing data explicitly disclosed. Shared card rows expanded to eight. This is source-level verified only; Samsung Android 9 / Chrome visual testing remains outstanding.

- Follow-up commit `cf6aec82afd08bebdf9917755c6fee36f62fc5ee` moved the body-classification map outside the per-frame card update function to avoid repeated allocation.
