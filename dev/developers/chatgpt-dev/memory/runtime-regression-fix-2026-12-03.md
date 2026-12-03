# Runtime regression investigation and fix — 2026-12-03

## Director-reported symptoms

After the celestial-object feature commits, the Director reported:
- Black background
- Constant approximately 1 FPS
- Simulation time not advancing
- "No fix" in the top-right status
- Camera not moving in all sensor modes
- UI controls still responsive

## Root cause confirmed by source inspection

The sky ground-occlusion shader and its uniforms are intentionally fixed at nine candidates:
- `GU.uDir.value`: 9 Vector3 slots
- `GU.uCi.value`, `GU.uCo.value`, `GU.uStr.value`: 9 scalar slots
- GLSL uniform declarations are `[9]`
- Shader loop evaluates the strongest three
- `pickTop()` ranks nine candidates and zeroes strengths after the top three

The original `updateOcc()` iterated every object in `objs` and wrote to each uniform array at the object's index. The original application had nine main objects. The four remaining dwarf planets (Ceres, Haumea, Makemake, Eris) expanded `objs` to fourteen, while the occlusion arrays remained length nine. On the tenth object, `occ.uDir.value[9]` is undefined, so `.copy(...)` throws.

The frame loop updates the HUD timestamp before calling `updateOcc()`, then performs rendering and schedules the next `requestAnimationFrame(frame)` at the end. The exception therefore occurs after the timestamp update but before rendering and rescheduling. This precisely explains the black canvas, one-frame/stale FPS, frozen displayed time, and no camera response even when UI buttons remain usable.

## Fix

Commit `e02435099f84fd3dd5e89f9d29d7eb0b5894754b` updates `updateOcc()` to:
- Evaluate all main celestial bodies.
- Reuse two scratch Vector3 instances.
- Insert only the nine strongest occlusion candidates into the existing nine-entry uniform arrays.
- Keep the existing shader and its top-three evaluation unchanged.

The fixed arrays and shader are deliberately retained to avoid unnecessary shader changes and extra mobile GPU work.

## Verification

- Inline JavaScript compiled successfully using V8 `new Function`.
- A focused isolated test with fourteen mock celestial bodies and nine-slot occlusion arrays passed; it confirmed no out-of-range access and a descending-strength candidate buffer.
- GitHub Pages workflow run 47112895407 was queued at initial inspection; final success and Pages blob synchronization still need verification.
- No actual Samsung Android 9 / Chrome test has been performed by ChatGPT. Director should reload the live page after deployment and confirm rendering, time progression, and camera movement.

## Location status

The `No fix` message is generated because `located` remains false until geolocation succeeds or manual coordinates are entered. This is independent of the rendering exception. The sky renderer is expected to operate with the default coordinates (0,0) even without GPS. Do not conflate this status with the confirmed updateOcc failure.

## Preventive invariant

Whenever adding objects to `objs`, inspect every fixed-capacity consumer:
- Ground occlusion buffers and GLSL uniform array declarations
- Any indexed arrays built from the original object count
- Orbit/trail lists and any `objs.find()` assumptions
Prefer explicit capacity limits or ranking before writing to fixed-size arrays. Do not silently enlarge GPU uniform arrays without checking device shader limits and performance.

