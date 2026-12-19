/**
 * Alpha check: everything the player has to reach outdoors can be reached on
 * foot from where a new game starts, even with every upgrade bought and every
 * plinth holding decor (decor and upgrades add obstacles). Walks a 0.25 m grid
 * with the same collision the game uses (resolvePlayerCollision, clampToOpenWorld).
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { HERB_SPAWNS } from '../data/world';
import { SLOT_DATA } from '../data/slots';
import { GARDEN_EXTENSIONS } from '../data/garden';
import { UPGRADE_IDS } from './cozyLoop';
import {
  BRIDGE_RAIL_BOXES,
  CABIN_BOX,
  HERB_GATHER_RADIUS,
  WORLD_CIRCLE_COLLIDERS,
  clampToOpenWorld,
  decorColliders,
  resolvePlayerCollision,
  upgradeColliders,
} from './worldMath';

const PLAYER_RADIUS = 0.42; // as in scene/playerMotion.ts
const STEP = 0.25;
const START = { x: 0.4, z: 2.4 };
const BOXES = [CABIN_BOX, ...BRIDGE_RAIL_BOXES];

function reachable(westOpen: boolean, everythingPlaced: boolean): (x: number, z: number, r: number) => boolean {
  const placed = Object.fromEntries(Object.keys(SLOT_DATA).map((id) => [id, everythingPlaced ? 'birch_stool' : null]));
  const circles = [
    ...WORLD_CIRCLE_COLLIDERS,
    ...(everythingPlaced ? upgradeColliders([...UPGRADE_IDS]) : []),
    ...decorColliders(placed),
  ];
  const key = (i: number, j: number) => `${i},${j}`;
  const seen = new Set<string>([key(0, 0)]);
  const points: { x: number; z: number }[] = [START];
  const queue: [number, number][] = [[0, 0]];
  const dirs = [
    [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1],
  ];
  while (queue.length) {
    const [i, j] = queue.shift()!;
    const x = START.x + i * STEP;
    const z = START.z + j * STEP;
    for (const [di, dj] of dirs) {
      const ni = i + di;
      const nj = j + dj;
      const k = key(ni, nj);
      if (seen.has(k)) continue;
      const nx = START.x + ni * STEP;
      const nz = START.z + nj * STEP;
      // Small steps like the game's frames (about 5 cm each at walking speed).
      let px = x;
      let pz = z;
      let ok = true;
      for (let s = 1; s <= 5; s++) {
        const tx = x + ((nx - x) * s) / 5;
        const tz = z + ((nz - z) * s) / 5;
        const pushed = resolvePlayerCollision(tx, tz, PLAYER_RADIUS, BOXES, circles);
        const r = clampToOpenWorld(px, pz, pushed.x, pushed.z, westOpen);
        if (Math.hypot(r.x - tx, r.z - tz) > 0.02) {
          ok = false;
          break;
        }
        px = r.x;
        pz = r.z;
      }
      if (!ok) continue;
      seen.add(k);
      points.push({ x: nx, z: nz });
      queue.push([ni, nj]);
    }
  }
  return (x, z, r) => points.some((p) => Math.hypot(p.x - x, p.z - z) < r - 0.05);
}

test('alpha: every herb, outdoor decor spot and garden stretch can be reached on foot', () => {
  const closed = reachable(false, false);
  for (const sp of HERB_SPAWNS.filter((h) => h.area === 'clearing')) {
    assert.ok(closed(sp.x, sp.z, HERB_GATHER_RADIUS), `herb ${sp.id} can't be reached before the grove opens`);
  }
  const full = reachable(true, true);
  for (const sp of HERB_SPAWNS) {
    assert.ok(full(sp.x, sp.z, HERB_GATHER_RADIUS), `herb ${sp.id} can't be reached with everything built`);
  }
  for (const [id, d] of Object.entries(SLOT_DATA) as [string, { area: string; x?: number; z?: number }][]) {
    if ((d.area !== 'yard' && d.area !== 'grove') || d.x === undefined || d.z === undefined) continue;
    assert.ok(full(d.x, d.z, 1.85), `decor spot ${id} can't be reached with everything built`);
  }
  for (const [x, z] of GARDEN_EXTENSIONS) assert.ok(full(x, z, 2.0 - 0.4), `garden stretch at ${x},${z} can't be reached`);
  // Store stall, kettle, garden bed, cabin door, visitor spot
  for (const [name, x, z, r] of [
    ['store', 6.4, -4.2, 2.6],
    ['kettle', -2.4, -3.6, 2.0],
    ['garden', 6.2, 0.2, 2.0],
    ['door', 0, -4.7, 1.25],
    ['visitor', -1.4, 5.8, 2.0],
  ] as const) {
    assert.ok(full(x, z, r), `${name} can't be reached with everything built`);
  }
});
