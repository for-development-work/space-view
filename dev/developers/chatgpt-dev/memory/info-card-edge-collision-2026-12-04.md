# Info-card edge collision and transparency — 2026-12-04

## Director request
- Prevent the screen-edge clamp from pushing the info card back over the planet.
- Make the info card more transparent.

## Implementation
- Card placement now prefers the right side of the projected body when the full card fits.
- If the right side is clipped, it uses the left side only when the full card fits there; otherwise it places the card above or below the body, choosing a vertical side with sufficient room where possible.
- Final viewport clamping is applied after choosing a non-overlapping side, rather than forcing a partially clipped right-side card over the planet.
- Reduced default, planet, and star info-card background alpha from 0.28 to 0.14.

## Verification boundary
- The inline application script passed V8 syntax parsing.
- No live browser, touch, or Samsung Android 9 / Chrome visual test was performed. Director review is required, especially for planets near the screen edges and on narrow portrait screens.
