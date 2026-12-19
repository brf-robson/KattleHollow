import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { SLOT_IDS, createInitialProgress } from '../cozyLoop';
import type { PlacementSlotId, PlayerMotionState } from '../types';
import { INTERIOR, INTERIOR_DOOR } from '../interior';
import { findPrompt, type PromptWorld } from './prompts';
import { stepPlayer } from './playerMotion';
import { CameraControls, PLAY_DIST, PLAY_PITCH, wrapAngle } from './cameraRig';
import { gardenStage } from './sceneProps';
import { createHerbCluster, herbMaterialCount } from '../models';
import { disposeObject } from '../dispose';
import { floorHeightAt } from '../worldMath';

const FAR = { x: 999, z: 999 };

function emptyWorld(over: Partial<PromptWorld> = {}): PromptWorld {
  const slots = {} as Record<PlacementSlotId, { x: number; z: number }>;
  for (const id of SLOT_IDS) slots[id] = FAR;
  return {
    herbNodes: [],
    storeStallPos: FAR,
    kettlePos: FAR,
    windowBenchPos: FAR,
    campfirePos: FAR,
    cabinDoorPos: FAR,
    gardenBedPos: FAR,
    gardenExtensions: [],
    groveGatePos: FAR,
    placementSlotPositions: slots,
    ...over,
  };
}

const base = { insideCabin: false, relaxSpot: null, visitor: null } as const;

test('no prompt when nothing is in reach', () => {
  assert.equal(findPrompt(emptyWorld(), { ...base, x: 0, z: 0, progress: createInitialProgress() }), null);
});

test('the closest thing in reach wins', () => {
  const world = emptyWorld({ kettlePos: { x: 1.5, z: 0 }, storeStallPos: { x: 1, z: 0 } });
  const p = findPrompt(world, { ...base, x: 0, z: 0, progress: createInitialProgress() });
  assert.equal(p?.kind, 'store_stall');
});

test('collected or inactive herbs are skipped', () => {
  const herb = { id: 'h1', herbId: 'mint' as const, position: { x: 0.3, z: 0 }, collected: false, active: true };
  const world = emptyWorld({ herbNodes: [herb] });
  const progress = createInitialProgress();
  assert.equal(findPrompt(world, { ...base, x: 0, z: 0, progress })?.kind, 'herb');
  herb.collected = true;
  assert.equal(findPrompt(world, { ...base, x: 0, z: 0, progress }), null);
  herb.collected = false;
  herb.active = false;
  assert.equal(findPrompt(world, { ...base, x: 0, z: 0, progress }), null);
});

test('the campfire bench offers to stand up while sitting', () => {
  const world = emptyWorld({ campfirePos: { x: 1.2, z: -1.3 } });
  const progress = createInitialProgress();
  assert.equal(findPrompt(world, { ...base, x: 0, z: 0, progress })?.action, 'relax_fire');
  assert.equal(findPrompt(world, { ...base, x: 0, z: 0, progress, relaxSpot: 'campfire' })?.action, 'stand_up');
});

test('inside the cabin only the room counts, and the door leads out', () => {
  const world = emptyWorld({ kettlePos: { x: INTERIOR.x + INTERIOR_DOOR.x, z: INTERIOR.z + INTERIOR_DOOR.z } });
  const p = findPrompt(world, {
    ...base,
    insideCabin: true,
    x: INTERIOR.x + INTERIOR_DOOR.x,
    z: INTERIOR.z + INTERIOR_DOOR.z,
    progress: createInitialProgress(),
  });
  assert.equal(p?.action, 'leave_cabin');
});

test('the visitor can be greeted when near', () => {
  const p = findPrompt(emptyWorld(), {
    ...base,
    x: 0,
    z: 0,
    progress: createInitialProgress(),
    visitor: { id: 'fox', position: { x: 1, z: 0 } } as never,
  });
  assert.equal(p?.kind, 'visitor');
});

function freshPlayer(x = 0.4, z = 2.4): PlayerMotionState {
  return { x, y: floorHeightAt(x, z), z, vy: 0, yaw: 0, grounded: true, walkDistance: 0, coyoteTimer: 0, jumpBufferTimer: 0, squashX: 1, squashY: 1 };
}

test('holding W walks forward away from the camera', () => {
  const player = freshPlayer();
  const step = { distance: 0 };
  const progress = createInitialProgress();
  for (let i = 0; i < 30; i++) {
    stepPlayer(player, step, { dt: 1 / 60, keys: new Set(['KeyW']), canMove: true, camYaw: 0, insideCabin: false, progress, colliders: [] });
  }
  // Camera yaw 0 looks down -z.
  assert.ok(player.z < 2.4 - 1.5, `moved to z=${player.z}`);
  assert.ok(Math.abs(player.x - 0.4) < 0.01);
});

test('no movement while a menu is open', () => {
  const player = freshPlayer();
  stepPlayer(player, { distance: 0 }, { dt: 0.05, keys: new Set(['KeyW']), canMove: false, camYaw: 0, insideCabin: false, progress: createInitialProgress(), colliders: [] });
  assert.equal(player.z, 2.4);
});

test('a buffered hop leaves the ground and lands again', () => {
  const player = freshPlayer();
  player.jumpBufferTimer = 0.12;
  const progress = createInitialProgress();
  const first = stepPlayer(player, { distance: 0 }, { dt: 1 / 60, keys: new Set(), canMove: true, camYaw: 0, insideCabin: false, progress, colliders: [] });
  assert.equal(first.hopped, true);
  assert.equal(player.grounded, false);
  for (let i = 0; i < 120; i++) {
    stepPlayer(player, { distance: 0 }, { dt: 1 / 60, keys: new Set(), canMove: true, camYaw: 0, insideCabin: false, progress, colliders: [] });
  }
  assert.equal(player.grounded, true);
});

test('camera controls keep pitch and zoom inside the play range', () => {
  const cam = new CameraControls();
  cam.wheel(100000);
  assert.equal(cam.dist, PLAY_DIST[1]);
  cam.wheel(-100000);
  assert.equal(cam.dist, PLAY_DIST[0]);
  cam.photo = true;
  cam.wheel(100000);
  assert.ok(cam.dist > PLAY_DIST[1]);
  cam.pitch = PLAY_PITCH[1] + 0.3;
  cam.leavePhoto();
  assert.equal(cam.dist, PLAY_DIST[1]);
  assert.equal(cam.pitch, PLAY_PITCH[1]);
});

test('wrapAngle keeps angles between -PI and PI', () => {
  assert.ok(Math.abs(wrapAngle(Math.PI * 3) - Math.PI) < 1e-9);
  assert.ok(Math.abs(wrapAngle(-Math.PI * 2.5) + Math.PI / 2) < 1e-9);
});

test('garden stages: buds, fuller buds, grown', () => {
  assert.equal(gardenStage(0), 0);
  assert.equal(gardenStage(0.4), 1);
  assert.equal(gardenStage(1), 2);
});

test('herb clusters share materials, and freeing one keeps them', () => {
  const a = createHerbCluster('calendula');
  const before = herbMaterialCount();
  const b = createHerbCluster('calendula');
  assert.equal(herbMaterialCount(), before, 'a second calendula makes no new materials');
  const matsOf = (g: THREE.Object3D) => {
    const set = new Set<THREE.Material>();
    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) set.add((o as THREE.Mesh).material as THREE.Material);
    });
    return set;
  };
  const shared = [...matsOf(a)].filter((m) => matsOf(b).has(m));
  assert.ok(shared.length >= 3);
  let disposed = 0;
  for (const m of shared) m.addEventListener('dispose', () => disposed++);
  disposeObject(b);
  assert.equal(disposed, 0);
});

test('growing herbs show green buds instead of glowing blossoms', () => {
  const grown = createHerbCluster('hibiscus');
  const bud = createHerbCluster('hibiscus', 0);
  const glowing = (g: THREE.Object3D) => {
    let n = 0;
    g.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (m && m.emissiveIntensity > 0) n++;
    });
    return n;
  };
  assert.ok(glowing(grown) > 0);
  assert.equal(glowing(bud), 0);
});
