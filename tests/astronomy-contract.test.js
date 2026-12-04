import assert from 'node:assert/strict';
import test from 'node:test';

import { createDwarfOrbitCalculator } from '../content/js/astronomy/dwarf-orbits.js';
import { createStarEphemerisCalculator } from '../content/js/astronomy/star-ephemeris.js';
import { createOrbitEphemerisCalculator } from '../content/js/astronomy/orbit-ephemeris.js';
import { createGalileanMoonEphemerisCalculator } from '../content/js/astronomy/galilean-moons.js';
import { createPlanetEphemerisCalculator } from '../content/js/astronomy/planet-ephemeris.js';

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
  close(vectorCalls[2].t.date.getTime(), date.getTime() - lightDays * 86400000, 1e-5);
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
    close(position.ra, 11 + i);
    close(position.dec, 22);
    close(position.dist, 33);
  });
});

test('planet ephemeris dispatches standard and dwarf bodies without reordering', () => {
  const calls = [];
  const Astronomy = {
    Equator: (...args) => {
      calls.push(args);
      return { source: 'standard', name: args[0] };
    }
  };
  const dwarfEquator = (...args) => {
    calls.push(['dwarf', ...args]);
    return { source: 'dwarf', elements: args[0] };
  };
  const calculate = createPlanetEphemerisCalculator(Astronomy, dwarfEquator);
  const date = new Date('2026-05-06T07:08:09Z');
  const observer = { latitude: 12, longitude: 34 };
  const elements = { id: 'dwarf-elements' };
  const bodies = [
    { name: 'Mars' },
    { name: 'Ceres', kepler: elements },
    { name: 'Jupiter' }
  ];
  const result = calculate(date, observer, bodies);

  assert.deepEqual(result, [
    { source: 'standard', name: 'Mars' },
    { source: 'dwarf', elements },
    { source: 'standard', name: 'Jupiter' }
  ]);
  assert.deepEqual(calls, [
    ['Mars', date, observer, true, true],
    ['dwarf', elements, date],
    ['Jupiter', date, observer, true, true]
  ]);
});
