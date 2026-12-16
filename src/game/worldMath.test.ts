import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CABIN_BOX,
  PLAYABLE_RADIUS,
  clampCameraDistanceFromBox,
  floorHeightAt,
  groundHeightAt,
  resolvePlayerCollision,
  HERB_HINT_RADIUS,
  herbRingOpacity,
  drinkPose,
  DRINK_DURATION,
} from './worldMath';
import { QUALITY_PRESETS, resolveGraphicsConfig } from './graphics';

test('groundHeightAt is smooth, finite, and dips along creek channel', () => {
  const yardY = groundHeightAt(0, 0);
  const creekY = groundHeightAt(-11.5, 8);
  assert.ok(Number.isFinite(yardY));
  assert.ok(creekY < yardY, `Expected creek (${creekY}) to sit lower than yard (${yardY})`);
});

test('floorHeightAt elevates smoothly on cabin porch and entry steps', () => {
  const porchY = floorHeightAt(0, -3.5);
  const stepMidY = floorHeightAt(0, -1.9);
  const yardY = floorHeightAt(0, 2);
  assert.equal(porchY, 0.34);
  assert.ok(stepMidY > yardY && stepMidY < porchY);
});

test('resolvePlayerCollision pushes player out of cabin box and keeps within clearing radius', () => {
  const insideCabin = resolvePlayerCollision(0, -8, 0.45);
  const stillInside =
    insideCabin.x > CABIN_BOX.minX &&
    insideCabin.x < CABIN_BOX.maxX &&
    insideCabin.z > CABIN_BOX.minZ &&
    insideCabin.z < CABIN_BOX.maxZ;
  assert.equal(stillInside, false);

  const outsideBounds = resolvePlayerCollision(60, 0, 0.45);
  assert.ok(Math.hypot(outsideBounds.x, outsideBounds.z) <= PLAYABLE_RADIUS + 1e-5);
});

test('clampCameraDistanceFromBox pulls camera closer when blocked by cabin', () => {
  const clamped = clampCameraDistanceFromBox(0, 1.5, -3, 0, 1.5, -14);
  assert.ok(clamped.z > -14, 'Camera should pull forward in front of cabin obstacle');
});

test('resolveGraphicsConfig applies quality presets and enforces software WebGL safety', () => {
  const low = resolveGraphicsConfig(QUALITY_PRESETS.low, false, 1.0);
  assert.equal(low.shadowsEnabled, false);
  assert.equal(low.postProcessingEnabled, false);
  assert.equal(low.pixelRatio, 0.75);

  const med = resolveGraphicsConfig(QUALITY_PRESETS.medium, false, 1.0);
  assert.equal(med.shadowsEnabled, true);
  assert.equal(med.shadowMapSize, 1024);
  assert.equal(med.postProcessingEnabled, true);
  assert.equal(med.pixelRatio, 1.0);

  const softwareOverride = resolveGraphicsConfig(
    {
      presetName: 'custom',
      shadowQuality: 'high',
      drawDistance: 'far',
      postProcessing: true,
      renderScale: 1.25,
    },
    true,
    2.0,
  );
  assert.equal(softwareOverride.shadowsEnabled, false);
  assert.equal(softwareOverride.postProcessingEnabled, false);
  assert.equal(softwareOverride.pixelRatio, 1);
});

test('herb ring: full when gatherable, soft hint nearby, hidden far away', () => {
  assert.equal(herbRingOpacity(1, 0), 0.68);
  const near = herbRingOpacity(3, 0);
  const farther = herbRingOpacity(6, 0);
  assert.ok(near > farther && farther > 0, `${near} > ${farther} > 0`);
  assert.ok(near < 0.68);
  assert.equal(herbRingOpacity(HERB_HINT_RADIUS, 0), 0);
  assert.equal(herbRingOpacity(20, 0), 0);
});

test('drink pose raises the cup, holds it, then hides it', () => {
  assert.equal(drinkPose(-1).visible, false);
  assert.equal(drinkPose(0).visible, true);
  assert.equal(drinkPose(0).lift, 0);
  assert.equal(drinkPose(DRINK_DURATION / 2).lift, 1);
  assert.ok(drinkPose(DRINK_DURATION / 2).lean > 0);
  assert.ok(drinkPose(DRINK_DURATION - 0.1).lift < 0.5);
  assert.equal(drinkPose(DRINK_DURATION).visible, false);
});
