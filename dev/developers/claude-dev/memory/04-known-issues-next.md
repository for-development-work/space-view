# Known issues / next steps
1. Performance: about 22 fps on the test phone when looking down (full-screen ground shader), about 60 looking up. Done: top-3 bodies in shaders, chord math, pixel ratio cap + Render scale setting. Ideas: cheap ground material when no body is below the horizon near view; skip dome draw when ground covers; lower default render scale; reduce building transparent overdraw.
2. Moon lit-side orientation not yet checked against the real Moon.
3. Moon orbit ring is geocentric (about 1 degree parallax vs the Moon dot).
4. Below-horizon atmosphere is an interpretation (glow around the Sun when it is below the horizon, night elsewhere); confirm with the director.
5. iOS needs a tap to grant motion permission; start screen removal removed that tap (Android is the test platform).
6. Hosted preview blocks network (map, address lookup) and sensors; use GitHub Pages or a downloaded file.
7. OpenStreetMap coverage/height/name tags vary by region; missing names can be improved by matching named POI nodes to footprints, Wikipedia GeoSearch landmarks, or user-entered names.
NEXT: dwarf planets, Jupiter moons (astronomy-engine JupiterMoons), selecting stars with indicators, more constellations/stars, module split + GitHub Pages.