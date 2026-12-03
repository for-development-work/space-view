# UI layout and info-card tuning — 2026-12-03

## Director request
- Move the planet/sky hierarchy below the mini map.
- Prevent the expanded mini map from overlapping/intersecting its controls.
- Keep planet names visible and place their information cards as separate elements to the right of the planet.
- Make information-card backgrounds much more transparent.

## Implementation
- `#mm` explicitly overrides the global `canvas` fixed-position rule with `position:relative` and `inset:auto`, while retaining its JS-controlled dimensions.
- `#cw` is now a vertical flex column with a bounded height and internal scrolling. The hierarchy remains after the mini-map and its expanded controls; the expanded-map rule no longer hides the list or its heading.
- Planet information cards anchor from the projected planet's right edge, with a viewport clamp for narrow screens. Removed the behavior that hid the planet's canvas label while the card was visible.
- Planet and star card backgrounds use alpha 0.28 instead of 0.94; borders were softened. The card width is constrained to narrow mobile viewports.

## Verification boundary
- Inline application JavaScript passed a V8 syntax parse after the edits.
- No browser rendering, touch interaction, or Samsung Android 9 / Chrome test was performed by this developer. Director review is required for visual spacing and edge-of-screen card placement.
