# Sensor debug heading diagnostics — 2026-12-04

## Director request
The Director asked to add orientation values to the Stage 0 debug panel because it did not display quaternion or heading values.

## Implementation
- Added raw AbsoluteOrientationSensor and RelativeOrientationSensor quaternion components in x,y,z,w order, formatted to three decimals.
- Added headings derived from each sensor quaternion through the existing screen-orientation correction helper, plus a wrapped heading difference.
- Values show an em dash until that sensor has produced a reading.
- Added an explicit note that the relative sensor has a relative reference and the heading delta is diagnostic only. A relative heading is not inherently north-referenced, so its absolute difference from the absolute heading must not be treated as a calibrated compass error.
- Kept the existing compact debug panel width/layout unchanged.

## Validation and limits
- Inline application JavaScript passed V8 syntax parsing after the edit.
- No physical Samsung Android 9 / Chrome test was performed. Live sensor values, panel wrapping, and actual device behavior remain unverified.
- Source change commit: 4a520cfc39dabdb4239d18576f19649bd6678b48.
