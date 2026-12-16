import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUALITY_PRESETS, autoGraphics, resolveGraphicsConfig, sanitizeGraphics, tierOf } from './graphics';

test('nothing stored means automatic quality at the device tier', () => {
  assert.deepEqual(sanitizeGraphics(null, 'low'), autoGraphics('low'));
  assert.deepEqual(sanitizeGraphics('garbage', 'medium'), autoGraphics('medium'));
});

test('fixed presets and custom settings survive a reload', () => {
  assert.deepEqual(sanitizeGraphics(QUALITY_PRESETS.high), QUALITY_PRESETS.high);
  const custom = { presetName: 'custom', shadowQuality: 'low', drawDistance: 'far', postProcessing: false, renderScale: 1.25 };
  assert.deepEqual(sanitizeGraphics(custom), custom);
  assert.equal(sanitizeGraphics({ ...custom, renderScale: 9 }).renderScale, 1);
});

test('auto resumes from the tier it had reached', () => {
  assert.deepEqual(sanitizeGraphics(autoGraphics('high'), 'low'), autoGraphics('high'));
  assert.equal(tierOf(autoGraphics('low')), 'low');
});

test('pixel ratio is capped on sharp screens unless render scale is raised', () => {
  assert.equal(resolveGraphicsConfig(QUALITY_PRESETS.high, false, 3).pixelRatio, 1.5);
  assert.equal(resolveGraphicsConfig({ ...QUALITY_PRESETS.high, renderScale: 1.25 }, false, 3).pixelRatio, 1.875);
});

test('ambient occlusion and outlines only on high', () => {
  assert.equal(resolveGraphicsConfig(QUALITY_PRESETS.high, false, 1).extraEffectsEnabled, true);
  assert.equal(resolveGraphicsConfig(QUALITY_PRESETS.medium, false, 1).extraEffectsEnabled, false);
  assert.equal(resolveGraphicsConfig(QUALITY_PRESETS.low, false, 1).extraEffectsEnabled, false);
  assert.equal(resolveGraphicsConfig(QUALITY_PRESETS.high, true, 1).extraEffectsEnabled, false);
  assert.ok(resolveGraphicsConfig(QUALITY_PRESETS.low, false, 1).grassRatio < resolveGraphicsConfig(QUALITY_PRESETS.high, false, 1).grassRatio);
});
