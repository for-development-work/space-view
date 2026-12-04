import assert from 'node:assert/strict';
import test from 'node:test';

import { createDwarfOrbitCalculator } from '../content/js/astronomy/dwarf-orbits.js';
import { createStarEphemerisCalculator } from '../content/js/astronomy/star-ephemeris.js';
import { createOrbitEphemerisCalculator } from '../content/js/astronomy/orbit-ephemeris.js';
import { createGalileanMoonEphemerisCalculator } from '../content/js/astronomy/galilean-moons.js';
import { createPlanetEphemerisCalculator } from '../content/js/astronomy/planet-ephemeris.js';
import { createEquatorialPosition } from '../content/js/astronomy/equatorial-position.js';
import { createAstronomyEngineProvider } from '../content/js/astronomy/astronomy-engine-provider.js';
import { createKeplerOrbitProvider } from '../content/js/astronomy/kepler-orbit-provider.js';

const close = (actual, expected, tolerance = 1e-10) =>
  assert.ok(Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`);

test('dwarf heliocentric vector preserves the circular-orbit reference geometry', () => {
  const vectors = [];
  const Astronomy = {
    MakeTime: date => ({ date }),
    Vector: class {
      constructor(x, y, z, t) { Object.assign(this, { x, y, z, t }); vectors.push(this); }
    }
  };
  const { dwarfHelioVector } = createDwarfOrbitCalculator(Astronomy, Math.PI / 180);
  const epoch = new Date('2000-01-01T12:00:00.000Z');
  const result = dwarfHelioVector({
    a: 1, e: 0, i: 0, node: 0, peri: 0, M: 0, epoch: 2451545
  }, epoch);

  // Independent geometric expectation: a unit circular orbit at perihelion lies
  // on the positive ecliptic X axis; the function then rotates ecliptic Y/Z
  // into the equatorial frame, leaving X unchanged.
  close(result.x, 1);
  close(result.y, 0);
  close(result.z, 0);
  assert.equal(vectors.length, 1);
  assert.equal(result.t.date, epoch);
});

test('dwarf geocentric ephemeris subtracts Earth and applies one light-time iteration', () => {
  const earth = { x: 1, y: 1, z: 1, t: 'earth-time' };
  const vectorCalls = [];
  const earthCalls = [];
  const Astronomy = {
    MakeTime: at => ({ date: at }),
    HelioVector: (name, date) => {
      earthCalls.push([name, date]);
      return earth;
    },
    Vector: class {
      constructor(x, y, z, t) { Object.assign(this, { x, y, z, t }); vectorCalls.push(this); }
      Length() { return Math.hypot(this.x, this.y, this.z); }
    },
    Rotation_EQJ_EQD: date => ({ date }),
    RotateVector: (rotation, vector) => vector,
    EquatorFromVector: vector => vector
  };
  const date = new Date('2026-01-01T00:00:00Z');
  const jd = date.getTime() / 86400000 + 2440587.5;
  const elements = { a: 2, e: 0, i: 0, node: 0, peri: 0, M: 0, epoch: jd };
  const { dwarfEquator } = createDwarfOrbitCalculator(Astronomy, Math.PI / 180);
  const result = dwarfEquator(elements, date);

  const lightDays = vectorCalls[1].Length() * 499.004783836 / 86400;
  assert.equal(vectorCalls.length, 4); // body and geocentric vectors for each iteration
  assert.equal(vectorCalls[0].t.date, date);
  close(vectorCalls[2].t.date.getTime(), date.getTime() - lightDays * 86400000, 1);
  assert.deepEqual(earthCalls, [['Earth', date]]);
  close(result.x, vectorCalls[2].x - earth.x);
  close(result.y, vectorCalls[2].y - earth.y);
  close(result.z, vectorCalls[2].z - earth.z);
});

test('star ephemeris returns Float32Array coordinates in catalogue order', () => {
  const seen = [];
  class Spherical {
    constructor(lat, lon, dist) { Object.assign(this, { lat, lon, dist }); }
  }
  const Astronomy = {
    Spherical,
    Rotation_EQJ_EQD: date => ({ date }),
    VectorFromSphere: spherical => ({ x: spherical.lon, y: spherical.lat, z: spherical.dist }),
    RotateVector: (rotation, vector) => ({ ...vector, rotatedAt: rotation.date }),
    EquatorFromVector: vector => {
      seen.push(vector);
      return { ra: vector.x / 15, dec: vector.y };
    }
  };
  const stars = [['Alpha', 6, 12], ['Beta', 18, -30]];
  const date = new Date('2026-01-02T03:04:05Z');
  const calculate = createStarEphemerisCalculator(Astronomy, stars);
  const result = calculate(date);

  assert.ok(result.ra instanceof Float32Array);
  assert.ok(result.dec instanceof Float32Array);
  assert.equal(result.ra.length, 2);
  assert.equal(result.dec.length, 2);
  close(result.ra[0], 6);
  close(result.ra[1], 18);
  close(result.dec[0], 12);
  close(result.dec[1], -30);
  assert.deepEqual(seen.map(v => v.rotatedAt), [date, date]);
});

test('orbit ephemeris samples Moon, Kepler and standard-body paths at fixed intervals', () => {
  const moonDates = [];
  const bodyDates = [];
  const Astronomy = {
    Rotation_EQJ_EQD: date => ({ date }),
    HelioVector: (name, date) => {
      bodyDates.push([name, date]);
      return { x: 10, y: 20, z: 30, t: date };
    },
    GeoMoon: date => {
      moonDates.push(date);
      return { x: 1, y: 2, z: 3, t: date };
    },
    RotateVector: (rotation, vector) => vector,
    Vector: class {
      constructor(x, y, z, t) { Object.assign(this, { x, y, z, t }); }
    },
    EquatorFromVector: vector => ({ ra: vector.x, dec: vector.y })
  };
  const dwarfCalls = [];
  const dwarfHelioVector = (elements, date) => {
    dwarfCalls.push([elements, date]);
    return { x: 4, y: 5, z: 6, t: date };
  };
  const calculate = createOrbitEphemerisCalculator(Astronomy, dwarfHelioVector, 4);
  const start = new Date('2026-01-01T00:00:00Z');
  const descriptors = [
    { name: 'Moon', periodDays: 4 },
    { name: 'Ceres', periodDays: 8, kepler: { id: 'ceres-elements' } },
    { name: 'Mars', periodDays: 12 }
  ];
  const result = calculate(start, descriptors);

  assert.equal(result.length, 3);
  for (const path of result) {
    assert.ok(path.ra instanceof Float32Array);
    assert.ok(path.dec instanceof Float32Array);
    assert.equal(path.ra.length, 4);
    assert.equal(path.dec.length, 4);
  }
  assert.deepEqual(moonDates.map(d => d.getTime()),
    [0, 86400000, 2 * 86400000, 3 * 86400000].map(ms => start.getTime() + ms));
  assert.equal(dwarfCalls.length, 4);
  assert.ok(dwarfCalls.every(([elements]) => elements === descriptors[1].kepler));
  assert.equal(bodyDates.length, 5); // one Earth vector, then four Mars samples
  assert.equal(bodyDates[0][0], 'Earth');
  assert.ok(bodyDates.slice(1).every(([name]) => name === 'Mars'));
  close(result[0].ra[0], 1);
  close(result[1].ra[0], -6);
  close(result[2].ra[0], 0);
});

test('Galilean moon ephemeris adds each moon vector to Jupiter in catalogue order', () => {
  const moonKeys = ['io', 'europa', 'ganymede', 'callisto'];
  const Astronomy = {
    JupiterMoons: () => Object.fromEntries(moonKeys.map((key, i) => [key, { x: i + 1, y: 2, z: 3 }])),
    GeoVector: () => ({ x: 10, y: 20, z: 30, t: 'time-tag' }),
    Rotation_EQJ_EQD: date => ({ date }),
    Vector: class {
      constructor(x, y, z, t) { Object.assign(this, { x, y, z, t }); }
    },
    RotateVector: (rotation, vector) => vector,
    EquatorFromVector: vector => ({ ra: vector.x, dec: vector.y, dist: vector.z })
  };
  const catalogue = moonKeys.map(key => [key, key]);
  const calculate = createGalileanMoonEphemerisCalculator(Astronomy, catalogue);
  const date = new Date('2026-03-04T00:00:00Z');
  const result = calculate(date);

  assert.equal(result.length, 4);
  result.forEach((position, i) => {
    assert.equal(position.targetId, moonKeys[i]);
    assert.equal(position.frame, 'equatorial-of-date');
    assert.equal(position.origin, 'geocentric');
    assert.equal(position.providerId, 'astronomy-engine-galilean');
    close(position.rightAscensionDegrees, (11 + i) * 15);
    close(position.declinationDegrees, 22);
    close(position.distanceAu, 33);
    assert.equal(position.epochMs, date.getTime());
  });
});

test('equatorial position contract normalizes units and records provenance', () => {
  const date = new Date('2026-05-06T07:08:09Z');
  const position = createEquatorialPosition({
    targetId: 'Mars',
    date,
    equatorial: { ra: 12.5, dec: -4.25, dist: 1.42 },
    origin: 'topocentric',
    providerId: 'test-provider'
  });

  assert.deepEqual(position, {
    targetId: 'Mars',
    epochMs: date.getTime(),
    frame: 'equatorial-of-date',
    rightAscensionDegrees: 187.5,
    declinationDegrees: -4.25,
    origin: 'topocentric',
    providerId: 'test-provider',
    distanceAu: 1.42
  });
});

test('equatorial position contract permits direction-only results without distance', () => {
  const date = new Date('2026-05-06T07:08:09Z');
  const position = createEquatorialPosition({
    targetId: 'CustomStar',
    date,
    equatorial: { ra: 2, dec: 30 },
    origin: 'geocentric',
    providerId: 'catalogue-provider'
  });
  assert.equal(position.rightAscensionDegrees, 30);
  assert.equal(position.declinationDegrees, 30);
  assert.equal(Object.hasOwn(position, 'distanceAu'), false);
});

test('Astronomy Engine provider adapts standard bodies to the shared position contract', () => {
  const calls = [];
  const Astronomy = {
    Equator: (...args) => {
      calls.push(args);
      return { ra: 8, dec: 16, dist: 2.5 };
    }
  };
  const provider = createAstronomyEngineProvider(Astronomy);
  const date = new Date('2026-05-06T07:08:09Z');
  const observer = { latitude: 12, longitude: 34 };
  const result = provider.calculate(
    { id: 'Mars', ephemeris: { target: 'Mars' } },
    { date, observer }
  );

  assert.deepEqual(calls, [['Mars', date, observer, true, true]]);
  assert.equal(result.targetId, 'Mars');
  assert.equal(result.providerId, 'astronomy-engine');
  assert.equal(result.origin, 'topocentric');
  assert.equal(result.rightAscensionDegrees, 120);
  assert.equal(result.declinationDegrees, 16);
  assert.equal(result.distanceAu, 2.5);
});

test('Kepler provider adapts custom orbital elements to the shared position contract', () => {
  const calls = [];
  const elements = { id: 'custom-elements' };
  const date = new Date('2026-05-06T07:08:09Z');
  const provider = createKeplerOrbitProvider((receivedElements, receivedDate) => {
    calls.push([receivedElements, receivedDate]);
    return { ra: 4, dec: -12, dist: 40 };
  });
  const result = provider.calculate(
    { id: 'CustomDwarf', ephemeris: { elements } },
    { date, observer: { latitude: 1, longitude: 2 } }
  );

  assert.deepEqual(calls, [[elements, date]]);
  assert.equal(result.targetId, 'CustomDwarf');
  assert.equal(result.providerId, 'kepler-two-body');
  assert.equal(result.origin, 'geocentric');
  assert.equal(result.rightAscensionDegrees, 60);
  assert.equal(result.declinationDegrees, -12);
  assert.equal(result.distanceAu, 40);
});

test('planet ephemeris dispatcher is provider-neutral and preserves catalogue order', () => {
  const calls = [];
  const providers = {
    alpha: { calculate: (body, context) => {
      calls.push(['alpha', body.id, context]);
      return { targetId: body.id, providerId: 'alpha' };
    }},
    beta: { calculate: (body, context) => {
      calls.push(['beta', body.id, context]);
      return { targetId: body.id, providerId: 'beta' };
    }}
  };
  const calculate = createPlanetEphemerisCalculator(providers);
  const date = new Date('2026-05-06T07:08:09Z');
  const observer = { latitude: 12, longitude: 34 };
  const bodies = [
    { id: 'A', ephemeris: { provider: 'alpha' } },
    { id: 'B', ephemeris: { provider: 'beta' } },
    { id: 'C', ephemeris: { provider: 'alpha' } }
  ];
  const result = calculate(date, observer, bodies);

  assert.deepEqual(result.map(position => position.targetId), ['A', 'B', 'C']);
  assert.deepEqual(result.map(position => position.providerId), ['alpha', 'beta', 'alpha']);
  assert.deepEqual(calls, [
    ['alpha', 'A', { date, observer }],
    ['beta', 'B', { date, observer }],
    ['alpha', 'C', { date, observer }]
  ]);
  assert.throws(() => calculate(date, observer, [
    { id: 'Missing', ephemeris: { provider: 'not-registered' } }
  ]), /No ephemeris provider registered/);
});
