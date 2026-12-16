import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PREFERENCES, dragToCameraDelta, sanitizePreferences } from './preferences';

test('sanitizePreferences keeps valid values and clamps the rest', () => {
  const p = sanitizePreferences({
    masterVolume: 0.3,
    ambienceVolume: 4,
    effectsVolume: -1,
    cameraSensitivity: 99,
    invertCameraX: true,
    invertCameraY: 'yes',
  });
  assert.equal(p.masterVolume, 0.3);
  assert.equal(p.ambienceVolume, 1);
  assert.equal(p.effectsVolume, 0);
  assert.equal(p.cameraSensitivity, 2);
  assert.equal(p.invertCameraX, true);
  assert.equal(p.invertCameraY, false);
});

test('sanitizePreferences returns defaults for garbage', () => {
  for (const junk of [null, 'x', 3, [], { masterVolume: NaN }]) {
    const p = sanitizePreferences(junk);
    assert.deepEqual({ ...p, masterVolume: DEFAULT_PREFERENCES.masterVolume }, DEFAULT_PREFERENCES);
  }
});

test('camera drag respects sensitivity and inversion', () => {
  const base = dragToCameraDelta(10, 10, { cameraSensitivity: 1, invertCameraX: false, invertCameraY: false });
  const fast = dragToCameraDelta(10, 10, { cameraSensitivity: 2, invertCameraX: false, invertCameraY: false });
  const inv = dragToCameraDelta(10, 10, { cameraSensitivity: 1, invertCameraX: true, invertCameraY: true });
  assert.ok(Math.abs(fast.yaw - base.yaw * 2) < 1e-12);
  assert.ok(Math.abs(fast.pitch - base.pitch * 2) < 1e-12);
  assert.equal(inv.yaw, -base.yaw);
  assert.equal(inv.pitch, -base.pitch);
});

test('touch controls mode is kept when valid and falls back to auto', () => {
  assert.equal(sanitizePreferences({ touchControls: 'on' }).touchControls, 'on');
  assert.equal(sanitizePreferences({ touchControls: 'off' }).touchControls, 'off');
  assert.equal(sanitizePreferences({ touchControls: 'sideways' }).touchControls, 'auto');
  assert.equal(sanitizePreferences({}).touchControls, 'auto');
});
