# Context export — 2026-12-04 star-label runtime error

## Director report
The deployed debug panel displayed:
`Uncaught ReferenceError: lab is not defined`
at `https://for-development-work.github.io/js/main.js:391:130`, with the stack showing an Array.map callback.

## Diagnosis
The exception occurs during ES-module startup, not during a later frame update. The failing expression is in:
`const starLbl=STARS.map(... const l=lab(s[0],'#cfe2ff') ...)`

The existing shared helper is declared near the top of main.js:
`function label(text,color,w){...}`

The immediately relevant regression was introduced by Stage 11E commit `a70a4f3a46e4e645a013f5e06b8fa631bc30a0ca`. Before that change, the map-label implementation declared a local `lab(text,col)` helper in main.js. Stage 11E moved map-label sprite creation and disposal into `content/js/map/label-resources.js` and removed the old `lab()` function, but did not update the existing star-label initializer. The surviving call therefore referenced a nonexistent identifier. Since `starLbl` is created during module evaluation, the exception aborts module startup before the animation loop is scheduled.

## Fix
Changed the star-label initializer to call the existing app-level helper:
`label(s[0],'#cfe2ff')`

No map label module, map lifecycle, astronomy calculation, sensor path, or frame-loop behavior was otherwise changed.

## Regression coverage
- Added a test in `tests/structural.test.js` requiring the star-label initializer to use the shared `label()` helper and rejecting any remaining `lab(...)` calls.
- Documented the check in `tests/README.md`.
- Fix source commit: `c6fee8fc1520aeeb3481b4845179af82d607f710`.
- Regression test commit: `167ea169608a8fdecc5ef04690fccc9925a5c1b9`.
- README commit: `5831fcb9c663addd28600f2b15b94c11144271c1`.

## Deployment and verification
- Publish workflow run [47312008569](https://github.com/for-development-work/space-view/actions/runs/47312008569) completed successfully. Its automated test gate passed the then-current 48-test suite, and its Pages publication step succeeded.
- Fixed source main.js blob SHA: `a24ec824d962a1646ce4457f77b9176ecefb9b94`.
- Published Pages `js/main.js` blob SHA was re-fetched and matched exactly.
- The regression test and README commits followed the publish run. Workflow-run lookup did not return a separate Actions run for those test-only commits; do not claim the new regression assertion itself ran in CI.
- No browser session, live runtime startup, visual rendering, or physical Samsung Android 9 / Chrome test was performed after the fix.

## Status
The undefined helper reference is fixed in the deployed JavaScript asset. Deployment and source/Pages blob identity are verified. Runtime behavior on the target phone remains unverified; wait for the Director's next report rather than treating the issue as still open by default.
