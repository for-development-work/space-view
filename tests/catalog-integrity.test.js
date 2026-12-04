import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BODY_CLASS, CL, DEF, GALILEAN, KEPLER, MASS, PER, RKM, STARS
} from '../content/js/astronomy/catalog.js';

test('configured celestial bodies have unique names and complete physical metadata', () => {
  const names = DEF.map(([name]) => name);
  assert.equal(new Set(names).size, names.length, 'duplicate body name in DEF');
  for (const [name, color, size] of DEF) {
    assert.ok(name && typeof name === 'string', 'body name must be a non-empty string');
    assert.ok(typeof color === 'string' && color.length > 0, `${name}: missing display color`);
    assert.ok(Number.isFinite(size) && size > 0, `${name}: display size must be positive`);
    assert.ok(Number.isFinite(RKM[name]) && RKM[name] > 0, `${name}: missing/invalid radius`);
    assert.ok(Number.isFinite(MASS[name]) && MASS[name] > 0, `${name}: missing/invalid mass`);
    assert.ok(typeof BODY_CLASS[name] === 'string' && BODY_CLASS[name].length > 0, `${name}: missing classification`);
  }
});

test('Galilean moon catalogue entries have matching physical metadata', () => {
  const names = GALILEAN.map(([name]) => name);
  assert.equal(new Set(names).size, names.length, 'duplicate Galilean moon name');
  for (const [name, key, color] of GALILEAN) {
    assert.ok(name && key && color, 'Galilean moon entry must provide name, key and color');
    assert.ok(Number.isFinite(RKM[name]) && RKM[name] > 0, `${name}: missing/invalid radius`);
    assert.ok(Number.isFinite(MASS[name]) && MASS[name] > 0, `${name}: missing/invalid mass`);
    assert.ok(typeof BODY_CLASS[name] === 'string', `${name}: missing classification`);
  }
});

test('Kepler element sets are finite, physically bounded catalogue records', () => {
  const configuredNames = new Set(DEF.map(([name]) => name));
  for (const [name, elements] of Object.entries(KEPLER)) {
    assert.ok(configuredNames.has(name), `${name}: Kepler record has no configured body`);
    for (const field of ['a', 'e', 'i', 'node', 'peri', 'M', 'epoch']) {
      assert.ok(Number.isFinite(elements[field]), `${name}: invalid ${field}`);
    }
    assert.ok(elements.a > 0, `${name}: semi-major axis must be positive`);
    assert.ok(elements.e >= 0 && elements.e < 1, `${name}: eccentricity must describe an elliptical orbit`);
  }
});

test('orbital periods are positive and refer to known bodies', () => {
  for (const [name, period] of Object.entries(PER)) {
    assert.ok(Number.isFinite(RKM[name]) && RKM[name] > 0, `${name}: orbital-period entry has no radius record`);
    assert.ok(Number.isFinite(period) && period > 0, `${name}: orbital period must be positive`);
  }
});

test('fixed-star coordinates and constellation indices are in range', () => {
  assert.ok(STARS.length > 0, 'star catalogue must not be empty');
  for (const [name, ra, dec, magnitude] of STARS) {
    assert.ok(typeof name === 'string' && name.length > 0, 'star name must be present');
    assert.ok(Number.isFinite(ra) && ra >= 0 && ra < 24, `${name}: right ascension must be in [0, 24) hours`);
    assert.ok(Number.isFinite(dec) && dec >= -90 && dec <= 90, `${name}: declination must be in [-90, 90] degrees`);
    assert.ok(Number.isFinite(magnitude), `${name}: magnitude must be finite`);
  }
  for (const pair of CL) {
    assert.equal(pair.length, 2, 'constellation link must contain two star indices');
    for (const index of pair) {
      assert.ok(Number.isInteger(index) && index >= 0 && index < STARS.length, `constellation index out of range: ${index}`);
    }
  }
});
