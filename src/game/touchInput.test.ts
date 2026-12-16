import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  JOYSTICK_DEADZONE,
  joystickVector,
  pinchZoom,
  shouldShowTouchControls,
  touchMoveSpeed,
} from './touchInput';

test('joystick at rest or inside the deadzone does not move', () => {
  assert.deepEqual(joystickVector(0, 0, 50), { x: 0, z: 0, magnitude: 0, knobX: 0, knobY: 0 });
  const small = joystickVector(50 * JOYSTICK_DEADZONE * 0.9, 0, 50);
  assert.equal(small.magnitude, 0);
  assert.ok(small.knobX > 0, 'knob still follows the finger');
});

test('joystick pushed up moves forward, right moves right', () => {
  const up = joystickVector(0, -50, 50);
  assert.equal(up.magnitude, 1);
  assert.ok(Math.abs(up.x) < 1e-9);
  assert.equal(up.z, 1);
  const right = joystickVector(80, 0, 50);
  assert.equal(right.x, 1);
  assert.equal(right.knobX, 50, 'knob is clamped to the radius');
});

test('joystick magnitude grows with the push', () => {
  const a = joystickVector(0, -25, 50).magnitude;
  const b = joystickVector(0, -40, 50).magnitude;
  assert.ok(a > 0 && a < b && b < 1);
});

test('touch speed creeps, walks and jogs', () => {
  assert.equal(touchMoveSpeed(0, 3.9, 5.6), 0);
  assert.ok(touchMoveSpeed(0.2, 3.9, 5.6) < 3.9);
  assert.equal(touchMoveSpeed(1, 3.9, 5.6), 5.6);
});

test('pinch out zooms in, pinch in zooms out, within limits', () => {
  assert.ok(pinchZoom(8, 100, 200, 4.2, 11.5) < 8);
  assert.ok(pinchZoom(8, 200, 100, 4.2, 11.5) > 8);
  assert.equal(pinchZoom(8, 100, 1000, 4.2, 11.5), 4.2);
  assert.equal(pinchZoom(8, 0, 100, 4.2, 11.5), 8);
});

test('touch controls mode', () => {
  assert.equal(shouldShowTouchControls('auto', true), true);
  assert.equal(shouldShowTouchControls('auto', false), false);
  assert.equal(shouldShowTouchControls('on', false), true);
  assert.equal(shouldShowTouchControls('off', true), false);
});
