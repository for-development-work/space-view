# Context export — modularization Stage 1 (2026-12-04)

## Director direction
Continue the source-grounded modularization of “View the solar system through your phone,” prioritizing maintainable architecture and efficient future development.

## Source inventory and architecture
- Full source/dependency inventory is documented in `dev/developers/chatgpt-dev/memory/module-map-2026-12-04.md`.
- Baseline inspected: canonical `content/sky.html`, 619 lines / 77,093 characters, 79 DOM IDs, 5,728-character inline CSS, 65,477-character inline classic JS.
- Existing classic CDN dependencies: Three.js r128 and Astronomy Engine 2.1.19.
- Main application is a single shared lexical closure. The sky and ground scenes share renderer/camera and occlusion uniforms; ephemeris updates and UI/effects are coupled; frame-loop ordering matters.
- Current Pages workflow previously copied only HTML. Future CSS/JS assets must be copied with their relative directory structure.

## Stage 1 implementation
1. Created `content/css/sky.css` with the existing stylesheet copied verbatim.
   - Commit: `7b3e14c11d7a51fce70a036372c449f32686dd4e`
   - 5,728 characters.
2. Updated `content/sky.html` to use `<link rel="stylesheet" href="./css/sky.css">`.
   - Commit: `555e38b17839b66ae03c5dd90256c2dc4cdf4096`
3. Updated `.github/workflows/publish-pages.yml` to trigger on `content/css/**` and `content/js/**`, copy these asset directories into matching Pages directories, and stage copied assets.
   - Commit: `e2d13e008cea35681d3e9f8973bb1001a31ea1c5`

## Checks and deployment
- No inline style block remains; the relative stylesheet link exists.
- All 79 DOM IDs remain unique.
- The inline application JS remains 65,477 characters.
- Three.js and Astronomy Engine CDN script references are preserved.
- GitHub Actions run `47277796800` completed successfully.
- Published Pages `index.html` blob `a4bac44daca958383109513246cf16b042b34f57` matches source HTML; published `css/sky.css` blob `0fe4cc7638c9a443c6982965ff1ff653f3bd0517` matches source CSS.
- No JS module conversion has started. No physical Samsung Android 9 / Chrome visual test was performed.

## GitHub records
- Module map update: `c51a37f1cd1db03608160ff242a4886060d9cf62`
- Primary memory update: `b62d8905fa3b0bf0ec4b96c20481ad497a90d2bb`
- Communication entry: 26
- Changelog entry: 36

## Next step
Move the unchanged inline application script into `content/js/main.js` as a native ES module. Explicitly bind `THREE` and `Astronomy` from `globalThis`, preserve script execution order and current startup behavior, then update the HTML entry. Do not split internal functions into subsystem files in the same change; first prove the verbatim module conversion and deployment path.
