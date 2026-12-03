# Architecture (single file content/sky.html)
Libs: three.js r128 (cdnjs), astronomy-engine 2.1.19 (jsDelivr). No build step.
Conventions: world x=East, y=Up, -z=North. Sky objects at radius R=100 (camera at origin). Buildings/streets live in a second scene "world" in metres; world.position = (-(off.x+fine.x), -eyeH, off.y+fine.y).
Render order per frame: scene (sky: dome, atm hemisphere r=110, stars/lines/trails/orbits, planet sprites r=100, ground hemisphere r=90 with holes) -> clearDepth -> world (buildings, edges, streets, labels).
Shaders: dome gradient; ground hemisphere + buildings use top-3 strongest "see-through" bodies (uniform arrays uDir/uCi/uCo/uStr, chord-length distance; uStr fades from view centre; pickTop() sorts); atm hemisphere = night colour mixed with daylight blue by closeness to the Sun when the Sun is below the horizon.
Key globals: lat/lon, simTime (ms), speed, paused, off/fine/eyeH (position), zoom, focal, sMode ('hyb'|'abs'|'loc'), tau/tauH/stabOn/stabA, yawOff, selName, objs[] (9 bodies: Sun, Moon, 7 planets; fields grp,m,l,ang,dsp,dist,alt,ev,ring).
Sensors: Generic Sensor API (AbsoluteOrientationSensor + RelativeOrientationSensor, 60 Hz), fallback DeviceOrientation events. Hybrid = relative quaternion + slow yaw correction phiS from q_abs*conj(q_rel). Camera quaternion = q1*q_sensor*screenRotation, then yaw offset (Align), then filter slerp.
Sky update: updateSky(): Equator+Horizon per body, sizes, rise/set cache (o.ev), Moon phase (moonUpdate), Saturn ring (ringUpdate), stars (starUpdate). Cadence: skyIv ms when live, every frame otherwise.
Camera fov = 2*atan((18/focal or 12/focal)/zoom) (portrait/landscape).
UI: left column #cw (mini map canvas + heading + #lh/#sq/#list tree), top-right #info/#loc, bottom #bar (time/zoom sliders, buttons), settings #set side panel, info card #ic, edge indicators .ind, loading pill #ld, FPS #fps.
Map: loadMap() -> Overpass (building + highway ways within mapRad) -> buildMap() extrudes footprints (merged mesh + edge lines + roads), labels via makeLabels().
Edit method used: exact string replacements. Verify with dev/tools/smoke-test.js after each change.
Dead code (safe to remove after a check): oldCompass(), updateInfo(), eclipse(), icL, hidden <svg> in #cw.