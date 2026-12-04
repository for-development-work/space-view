# Automated tests

Run the current fast test suite from the repository root:

```sh
npm test
```

The initial suite uses Node.js's built-in test runner and has no third-party test dependencies.

Current coverage:
- HTML DOM-ID uniqueness and literal DOM lookup integrity.
- Existence of local HTML assets.
- Ordering of the classic Three.js and Astronomy Engine CDN scripts before the ES-module entry point.
- Recursive resolution of local ES-module imports and module-relative worker assets.
- Static celestial catalogue integrity (body metadata, Galilean moons, Kepler elements, orbital periods, star coordinates and constellation indices).

These are structural and data-integrity checks. They do not execute the browser application, validate the real CDN libraries, establish astronomical accuracy, test rendering or sensors, or replace physical-device checks. Browser integration tests are a later stage.

The test workflow runs this suite for pull requests and for pushes that change the test/configuration files. The Pages publishing workflow also runs the same suite on application-source pushes and will not publish if the tests fail.
