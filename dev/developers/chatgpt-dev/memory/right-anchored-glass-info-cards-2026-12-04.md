# Right-anchored glass info cards — 2026-12-04

## Director request
- Allow the info card to extend beyond screen bounds without shifting it away from the right side of celestial objects.
- Give the card a glass-like transparent appearance.

## Implementation
- Planet and moon cards now always use the projected object's right edge plus a 16 px gap. All horizontal and vertical viewport clamping/side-switching was removed, so cards may be clipped by the viewport rather than moved over or to the left of their object.
- Selected-star cards now project the selected star's sky position and anchor just to its right, instead of appearing at a fixed screen coordinate.
- Added a glassmorphism surface: translucent layered gradient, backdrop blur and saturation, subtle highlight border, inner highlights, and soft shadow. Kept a translucent gradient fallback when backdrop-filter is unsupported.
- Changed dynamic card tint updates to set backgroundColor so they do not replace the glass gradient layer.

## Verification boundary
- All inline application JavaScript passed V8 syntax parsing.
- No actual browser rendering or Samsung Android 9 / Chrome visual test was performed. Check backdrop-filter support and text contrast on-device.
