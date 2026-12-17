import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeFreesMouse, lockedStep, noteMouseReleased, shouldCaptureMouse, type CaptureContext } from './pointerCapture';

const base: CaptureContext = {
  enabled: true,
  pointerType: 'mouse',
  button: 0,
  playing: true,
  modalOpen: false,
  photoActive: false,
};

test('a left mouse click in play captures the mouse', () => {
  assert.equal(shouldCaptureMouse(base), true);
});

test('no capture for touch, pen, other buttons, menus, photo mode or when off', () => {
  assert.equal(shouldCaptureMouse({ ...base, pointerType: 'touch' }), false);
  assert.equal(shouldCaptureMouse({ ...base, pointerType: 'pen' }), false);
  assert.equal(shouldCaptureMouse({ ...base, button: 2 }), false);
  assert.equal(shouldCaptureMouse({ ...base, modalOpen: true }), false);
  assert.equal(shouldCaptureMouse({ ...base, playing: false }), false);
  assert.equal(shouldCaptureMouse({ ...base, photoActive: true }), false);
  assert.equal(shouldCaptureMouse({ ...base, enabled: false }), false);
});

test('locked movement passes through, spikes are dropped', () => {
  assert.deepEqual(lockedStep(12, -4), { dx: 12, dy: -4 });
  assert.deepEqual(lockedStep(900, 2), { dx: 0, dy: 0 });
  assert.deepEqual(lockedStep(NaN, 2), { dx: 0, dy: 0 });
});

test('the Esc that frees the mouse does not count as pause', () => {
  assert.equal(escapeFreesMouse(true, 1000), true);
  noteMouseReleased(1000);
  assert.equal(escapeFreesMouse(false, 1100), true);
  assert.equal(escapeFreesMouse(false, 2000), false);
});
