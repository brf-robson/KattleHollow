import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  NAV_REPEAT,
  NAV_REPEAT_DELAY,
  PAD,
  STICK_DEADZONE,
  lookVector,
  navDirection,
  navRepeat,
  pickInDirection,
  stickVector,
} from './gamepadInput';

const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;

test('stick inside the deadzone reads zero, full push reads one', () => {
  assert.deepEqual(stickVector(STICK_DEADZONE * 0.9, 0), { x: 0, z: 0, magnitude: 0 });
  const full = stickVector(0, -1);
  assert.ok(close(full.magnitude, 1));
  assert.ok(close(full.z, 1), 'pushing up walks forward');
  assert.ok(close(full.x, 0));
  const diag = stickVector(1, 1);
  assert.ok(diag.magnitude <= 1, 'diagonals are clamped');
});

test('stick readings that are not numbers are ignored', () => {
  assert.equal(stickVector(Number.NaN, 0).magnitude, 0);
});

test('camera stick is gentle near the centre', () => {
  const half = lookVector(0.6, 0);
  const full = lookVector(1, 0);
  assert.ok(half.x > 0 && half.x < 0.5 * full.x, 'small pushes turn slowly');
  assert.ok(close(full.x, 1));
  assert.deepEqual(lookVector(0.05, 0.05), { x: 0, y: 0 });
  assert.ok(lookVector(0, 1).y > 0, 'y keeps screen orientation (down is positive)');
});

test('menu direction comes from the d-pad first, then a firm stick push', () => {
  const buttons: boolean[] = [];
  buttons[PAD.DOWN] = true;
  assert.equal(navDirection(buttons, -1, 0), 'down');
  assert.equal(navDirection([], 0.3, 0.2), null);
  assert.equal(navDirection([], 0.9, 0.2), 'right');
  assert.equal(navDirection([], 0.1, -0.8), 'up');
});

test('holding a direction repeats after a delay', () => {
  let r = navRepeat('down', null, 0, 0.016);
  assert.equal(r.fire, true);
  assert.equal(r.timer, NAV_REPEAT_DELAY);
  r = navRepeat('down', 'down', r.timer, 0.1);
  assert.equal(r.fire, false);
  r = navRepeat('down', 'down', r.timer, NAV_REPEAT_DELAY);
  assert.equal(r.fire, true);
  assert.equal(r.timer, NAV_REPEAT);
  assert.equal(navRepeat(null, 'down', 0.2, 0.016).fire, false);
});

test('spatial navigation picks the nearest control in that direction', () => {
  const from = { left: 0, top: 0, width: 100, height: 30 };
  const below = { left: 0, top: 50, width: 100, height: 30 };
  const belowFarRight = { left: 300, top: 40, width: 100, height: 30 };
  const right = { left: 120, top: 0, width: 100, height: 30 };
  const above = { left: 0, top: -50, width: 100, height: 30 };
  const list = [belowFarRight, right, below, above];
  assert.equal(pickInDirection(from, list, 'down'), 2);
  assert.equal(pickInDirection(from, list, 'right'), 1);
  assert.equal(pickInDirection(from, list, 'up'), 3);
  assert.equal(pickInDirection(from, list, 'left'), -1);
});
