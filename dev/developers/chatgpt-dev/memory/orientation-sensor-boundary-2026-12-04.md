# Orientation sensor acquisition boundary

Date: 2026-12-04
Repository: `for-development-work/space-view`
Status: extracted, deterministic lifecycle tests passing, source published.

## Scope decision

The fixed-star calculation path remains a bulk catalogue interface. `star-ephemeris.js` accepts the Astronomy Engine dependency and star catalogue, and returns `Float32Array` RA/Dec arrays in catalogue order. The renderer consumes those arrays directly. Converting every star into a per-object moving-body position record would add allocations and conversion work without a current requirement. This is a deliberate separate high-volume interface, not an unfinished provider adapter.

The next runtime extraction is the sensor acquisition/lifecycle portion of the orientation subsystem, not quaternion fusion or camera alignment.

## New module

`content/js/orientation-sensors.js` exports `createOrientationSensorSource({ window, onSourceChange, onReading, onError, onDeviceOrientation })`.

It owns:
- Generic Sensor API absolute and relative orientation sensor construction at 60 Hz.
- Sensor reading callbacks and error callbacks.
- Device-orientation fallback event selection and listener registration.
- Sensor stop calls and fallback event-listener removal through `stop()`.

The module is dependency-injected and does not read application globals directly. It does not know about Three.js camera objects, UI controls, selected celestial targets, compass alignment, or rendering.

## Responsibilities retained in main.js

- `onOri` normalizes the legacy DeviceOrientation event into the application's existing state.
- The application copies incoming quaternion readings into its existing `qa` and `qr` objects and maintains diagnostic counters/status.
- `devQuat`, `gsQuat`, and `pickQ` remain in the application layer. They handle screen-orientation correction, sensor source selection, hybrid heading fusion and quaternion composition.
- The frame loop continues to apply yaw alignment, stabilization/filtering, and camera quaternion updates.
- Pointer drag, touch zoom, sensor mode controls, alignment controls and diagnostics remain in `main.js`.

This is intentionally a narrow lifecycle boundary. Do not move camera fusion, compass calibration, or UI state into the sensor acquisition module without a separate design and regression plan.

## Tests

`tests/orientation-sensors.test.js` verifies:
1. Generic Sensor API startup, 60 Hz configuration, and forwarding of absolute/relative quaternion readings.
2. Fallback to `deviceorientationabsolute` when available and listener removal on stop.
3. Fallback after both running Generic Sensor sources report errors.
4. Fallback when both Generic Sensor constructors throw.

CI run [47301623834](https://github.com/for-development-work/space-view/actions/runs/47301623834) passed all 24 tests on Node 20. The suite uses deterministic fake sensor classes and event targets. It does not emulate real mobile sensor hardware or establish Android browser behavior.

## Deployment and limitations

The source publish workflow [47301578789](https://github.com/for-development-work/space-view/actions/runs/47301578789) succeeded. The Pages repository was re-fetched and its `js/main.js` and `js/orientation-sensors.js` blobs matched source. The Pages build/deployment run [47301622964](https://github.com/for-development-work/for-development-work.github.io/actions/runs/47301622964) succeeded.

No physical Samsung Android 9 / Chrome test or real-browser sensor test was performed. No sensor fusion math, camera alignment, UI behavior, or astronomical calculations were intentionally changed.

## Next architectural work

The sensor acquisition boundary is in place. Keep quaternion fusion and camera alignment together until their state and lifecycle can be separated without changing frame-loop behavior. The next useful step is to inspect one other cohesive runtime subsystem (ground/map or visual effects) and define its ownership before extraction; do not split the current sensor logic into smaller helpers merely to increase module count.
