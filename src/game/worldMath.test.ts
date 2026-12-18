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
  BRIDGE_RAIL_BOXES,
  BRIDGE_X,
  STEPPING_STONE_SPOTS,
  creekCenterX,
  creekMask,
  creekWaterY,
  decorColliders,
  surfaceAt,
  pullCameraInFromObstacles,
  cameraMinYNearBridge,
  BRIDGE_Z,
} from './worldMath';
import { BRIDGE, CREEK_NORTH_Z, CREEK_SOUTH_Z } from '../data/surfaces';
import { BUILD_PLOTS } from '../data/world';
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

// Phase 4.5: a creek that follows the hills, a solid bridge, surfaces

test('the creek water stays inside its channel along its whole length', () => {
  for (let z = CREEK_NORTH_Z; z <= CREEK_SOUTH_Z - 10; z += 0.5) {
    const water = creekWaterY(z);
    const cx = creekCenterX(z);
    // the bed is under the water (it only touches it at the footbridge), and
    // the banks past the channel stand above it
    assert.ok(groundHeightAt(cx, z) < water + 0.02, `bed above water at z=${z}`);
    for (const side of [-1, 1]) {
      assert.ok(groundHeightAt(cx + side * 4.5, z) > water - 0.05, `bank under water at z=${z}`);
    }
  }
});

test('the creek channel ends past the spring and in the southern woods', () => {
  assert.equal(creekMask(CREEK_NORTH_Z - 4), 0);
  assert.equal(creekMask(CREEK_SOUTH_Z + 1), 0);
  assert.equal(creekMask(0), 1);
});

test('the footbridge deck arches and the player stands on it, between its rails', () => {
  const mid = floorHeightAt(BRIDGE_X, BRIDGE.z);
  const end = floorHeightAt(BRIDGE_X + 1.9, BRIDGE.z);
  assert.ok(mid > groundHeightAt(BRIDGE_X, BRIDGE.z) + 0.3, 'the deck stands above the creek bed');
  assert.ok(mid > end, 'the deck arches');
  assert.equal(surfaceAt(BRIDGE_X, BRIDGE.z), 'wood');
  // walking sideways off the deck stops at the rail
  const pushed = resolvePlayerCollision(BRIDGE_X, BRIDGE.z + 0.6, 0.42, BRIDGE_RAIL_BOXES, []);
  assert.ok(pushed.z < BRIDGE.z + 0.6, 'pushed back onto the deck');
});

test('stepping stones near the spring can be walked on, and the creek is wading water', () => {
  const st = STEPPING_STONE_SPOTS[2];
  assert.equal(surfaceAt(st.x, st.z), 'stone');
  assert.ok(floorHeightAt(st.x, st.z) > creekWaterY(st.z));
  assert.equal(surfaceAt(creekCenterX(20), 20), 'water');
  assert.equal(surfaceAt(0, 2), 'grass');
  assert.equal(surfaceAt(0, -3.5), 'wood');
  assert.equal(surfaceAt(0, 2, true), 'wood');
});

test('decor on outdoor plinths blocks the player; porch and cabin decor does not', () => {
  const c = decorColliders({ yard_garden: 'birch_stool', porch_left: 'amber_lantern', cabin_rug: 'tea_cushion', yard_well: null });
  assert.equal(c.length, 1);
  assert.deepEqual([c[0].x, c[0].z], [4.4, 2.8]);
});

test('build lots are level', () => {
  for (const p of BUILD_PLOTS) {
    const h = groundHeightAt(p.x, p.z);
    for (let a = 0; a < 8; a++) {
      const x = p.x + Math.cos(a) * p.radius * 0.95;
      const z = p.z + Math.sin(a) * p.radius * 0.95;
      assert.ok(Math.abs(groundHeightAt(x, z) - h) < 0.02, `${p.id} is not level`);
    }
  }
});

test('build lots stay clear of the creek', () => {
  for (const p of BUILD_PLOTS) {
    for (let a = 0; a < 16; a++) {
      const x = p.x + Math.cos((a / 16) * Math.PI * 2) * p.radius;
      const z = p.z + Math.sin((a / 16) * Math.PI * 2) * p.radius;
      if (creekMask(z) === 0) continue;
      assert.ok(Math.abs(x - creekCenterX(z)) > 4.5, `${p.id} reaches the creek`);
    }
  }
});

test('the creek only flows downhill, from the spring to the woods', () => {
  let prev = Infinity;
  for (let z = CREEK_NORTH_Z; z <= CREEK_SOUTH_Z; z += 0.5) {
    const w = creekWaterY(z);
    assert.ok(w <= prev + 1e-9, `water climbs at z=${z}`);
    prev = w;
  }
  assert.ok(creekWaterY(CREEK_NORTH_Z) > creekWaterY(0) + 0.5, 'the spring sits higher than the meadow');
});

test('the land beside the creek is a flat valley', () => {
  for (let z = CREEK_NORTH_Z; z <= CREEK_SOUTH_Z - 4; z += 2) {
    const cx = creekCenterX(z);
    const bank = creekWaterY(z) + 0.2;
    for (const side of [-1, 1]) {
      const h = groundHeightAt(cx + side * 5, z);
      // build lots may level a bank a little, never below the water
      assert.ok(h > creekWaterY(z), `bank under water at z=${z}`);
      if (!BUILD_PLOTS.some((p) => Math.hypot(cx + side * 5 - p.x, z - p.z) < p.radius + 2.5)) {
        assert.ok(Math.abs(h - bank) < 0.05, `bank not level at z=${z}`);
      }
    }
  }
});

test('the camera stops in front of a tree instead of inside it', () => {
  const tree = { x: 0, z: 4, radius: 1, base: -0.5, top: 6 };
  const cam = pullCameraInFromObstacles(0, 1.25, 0, 0, 3, 8, [tree]);
  assert.ok(cam.z < 3, `camera at z ${cam.z} should be in front of the crown`);
  assert.ok(cam.z > 0);
  // A tree off to the side, or one the player stands in, changes nothing.
  assert.deepEqual(pullCameraInFromObstacles(0, 1.25, 0, 0, 3, 8, [{ ...tree, x: 5 }]), { x: 0, y: 3, z: 8 });
  assert.deepEqual(pullCameraInFromObstacles(0, 1.25, 4, 0, 3, 12, [tree]), { x: 0, y: 3, z: 12 });
  // A camera line that passes over the top of the tree is left alone.
  assert.deepEqual(pullCameraInFromObstacles(0, 7, 0, 0, 9, 8, [tree]), { x: 0, y: 9, z: 8 });
});

test('the camera stays above the footbridge rails', () => {
  assert.ok(cameraMinYNearBridge(BRIDGE_X, BRIDGE_Z) > 0.9);
  assert.ok(cameraMinYNearBridge(BRIDGE_X + 2.3, BRIDGE_Z) > 0.9);
  assert.equal(cameraMinYNearBridge(BRIDGE_X + 6, BRIDGE_Z), -Infinity);
});
