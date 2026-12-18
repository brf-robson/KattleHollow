import type { BoxCollider, CircleCollider, UpgradeId } from './types';
import { BUILD_PLOTS, COPSE_TREES, GROVE } from '../data/world';
import { POND } from '../data/upgrades';
import { GARDEN_EXTENSIONS } from '../data/garden';
import { SLOT_DATA } from '../data/slots';
import {
  BRIDGE,
  CREEK_HALF_WIDTH,
  CREEK_NORTH_Z,
  CREEK_SOUTH_Z,
  CREEK_WATER_DROP,
  STEPPING_STONES,
  STEPPING_STONES_Z,
  STEPPING_STONE_LIFT,
  type Surface,
} from '../data/surfaces';

/**
 * How far from the cabin the player can walk. Phase 2 widened it from 26 m
 * so there is open, flat meadow for future buildings and characters.
 */
export const PLAYABLE_RADIUS = 44;

/** The creek's centre line (x) at a given z. */
export function creekCenterX(z: number): number {
  return -11.5 + Math.sin(z * 0.14) * 1.8;
}

/** Beyond this x (west) the far bank starts; it opens with the first milestone. */
export function westBankX(z: number): number {
  return creekCenterX(z) - 2.0;
}

/** Where the footbridge crosses the creek. */
export const BRIDGE_Z = BRIDGE.z;
/** The creek's centre (x) at the footbridge. */
export const BRIDGE_X = -11.5 + Math.sin(BRIDGE.z * 0.14) * 1.8;

/**
 * 1 along the creek, easing to 0 past the spring (north) and where it fades
 * into the woods (south). The channel and the water both use it.
 */
/** Land within this many metres of the creek is level with its banks; it rejoins the hills by VALLEY_EDGE. */
export const VALLEY_FLAT = 7;
export const VALLEY_EDGE = 20;
/** Bank level at the spring, through the meadow and where the creek leaves (see channelBaseY). */
const CREEK_SPRING_LEVEL = 0.9;
const CREEK_SOUTH_LEVEL = -0.35;
/** The creek runs level through the meadow between these z. */
const CREEK_MEADOW_NORTH_Z = -14;
const CREEK_MEADOW_SOUTH_Z = 22;

export function creekMask(z: number): number {
  return smoothstep(CREEK_NORTH_Z - 3, CREEK_NORTH_Z, z) * (1 - smoothstep(CREEK_SOUTH_Z - 8, CREEK_SOUTH_Z, z));
}

/** Height of the creek's water at z: it follows the hills, a little below the banks. */
export function creekWaterY(z: number): number {
  return channelBaseY(z) - CREEK_WATER_DROP;
}

/**
 * The level of the creek's banks at z. It only ever goes down from the
 * spring in the north to the woods in the south, so the water always flows
 * downhill (it used to follow the hills up and down). The land beside the
 * creek is levelled to it, so the creek runs through a flat valley.
 */
export function channelBaseY(z: number): number {
  if (z < CREEK_MEADOW_NORTH_Z) {
    return CREEK_SPRING_LEVEL * (1 - smoothstep(CREEK_NORTH_Z, CREEK_MEADOW_NORTH_Z, z));
  }
  if (z <= CREEK_MEADOW_SOUTH_Z) return 0;
  return CREEK_SOUTH_LEVEL * smoothstep(CREEK_MEADOW_SOUTH_Z, CREEK_SOUTH_Z, z);
}

/** How strongly the valley floor replaces the hills at z (eases out past both ends). */
function valleyMask(z: number): number {
  return smoothstep(CREEK_NORTH_Z - 8, CREEK_NORTH_Z - 2, z) * (1 - smoothstep(CREEK_SOUTH_Z - 2, CREEK_SOUTH_Z + 8, z));
}

/** Height of the footbridge deck at x (it arches over the creek), or null off the bridge. */
export function bridgeDeckY(x: number, z: number): number | null {
  const dx = x - BRIDGE_X;
  if (Math.abs(dx) > BRIDGE.halfLength || Math.abs(z - BRIDGE.z) > BRIDGE.halfWidth) return null;
  const t = Math.min(1, Math.abs(dx) / 1.92);
  return BRIDGE.deckY + Math.cos(t * 1.1) * BRIDGE.arch;
}

/** World centres of the stepping stones near the spring. */
export const STEPPING_STONE_SPOTS = STEPPING_STONES.map((s) => ({
  x: creekCenterX(STEPPING_STONES_Z) + s.dx,
  z: STEPPING_STONES_Z + s.dz,
  radius: s.radius,
}));

/** Top of the stepping stone under (x, z), or null. */
export function steppingStoneY(x: number, z: number): number | null {
  for (const s of STEPPING_STONE_SPOTS) {
    if (Math.hypot(x - s.x, z - s.z) <= s.radius + 0.12) return creekWaterY(s.z) + STEPPING_STONE_LIFT;
  }
  return null;
}

/** The footbridge's rails: the player walks between them, not through them. */
export const BRIDGE_RAIL_BOXES: BoxCollider[] = [-1, 1].map((side) => {
  const zr = BRIDGE.z + side * (BRIDGE.halfWidth - BRIDGE.railInset);
  return { minX: BRIDGE_X - 1.92, maxX: BRIDGE_X + 1.92, minZ: zr - 0.05, maxZ: zr + 0.05 };
});

/** What the player stands on, for footstep sounds and wading speed. */
export function surfaceAt(x: number, z: number, insideCabin = false): Surface {
  if (insideCabin) return 'wood';
  if (bridgeDeckY(x, z) !== null) return 'wood';
  if (x >= PORCH_BOUNDS.minX && x <= PORCH_BOUNDS.maxX && z >= PORCH_BOUNDS.minZ - 1.0 && z <= PORCH_BOUNDS.maxZ) {
    return 'wood';
  }
  if (steppingStoneY(x, z) !== null) return 'stone';
  if (creekMask(z) > 0.5 && Math.abs(x - creekCenterX(z)) < CREEK_HALF_WIDTH) return 'water';
  return 'grass';
}

/**
 * Stops the player from walking onto the far bank while it is closed. They
 * can still wade into the creek. Moving along the bank still works: each axis
 * is tried on its own.
 */
export function clampToOpenWorld(
  prevX: number,
  prevZ: number,
  x: number,
  z: number,
  westOpen: boolean,
): { x: number; z: number } {
  if (westOpen) return { x, z };
  const blocked = (px: number, pz: number) => px < westBankX(pz);
  if (!blocked(x, z)) return { x, z };
  if (!blocked(x, prevZ)) return { x, z: prevZ };
  if (!blocked(prevX, z)) return { x: prevX, z };
  return blocked(prevX, prevZ) ? { x: westBankX(prevZ), z: prevZ } : { x: prevX, z: prevZ };
}

export const CABIN_BOX: BoxCollider = {
  minX: -4.2,
  maxX: 4.2,
  minZ: -11.6,
  maxZ: -5.4,
};

export const PORCH_BOUNDS: BoxCollider = {
  minX: -4.4,
  maxX: 4.4,
  minZ: -5.4,
  maxZ: -2.4,
};

export const WORLD_CIRCLE_COLLIDERS: CircleCollider[] = [
  // Campfire stone ring
  { x: 7.4, z: 3.6, radius: 1.35 },
  // Porch support posts
  { x: -3.9, z: -2.6, radius: 0.25 },
  { x: 3.9, z: -2.6, radius: 0.25 },
  // Porch kettle stove table
  { x: -2.4, z: -3.6, radius: 0.68 },
  // Woodland Trading Stall (east of cabin porch)
  { x: 6.4, z: -4.2, radius: 1.35 },
  // Stone Wishing Well (west yard)
  { x: -6.4, z: -4.2, radius: 1.05 },
  // Raised Herb Garden Bed
  { x: 6.2, z: 0.2, radius: 1.1 },
  // Decorative perimeter boulders & feature rocks
  { x: -9.5, z: -7.5, radius: 1.2 },
  { x: 11.2, z: -6.4, radius: 1.35 },
  { x: 12.6, z: 7.2, radius: 1.15 },
  { x: -13.8, z: 6.4, radius: 1.2 },
  // Trees in the meadow copses
  ...COPSE_TREES.map(([x, z]) => ({ x, z, radius: 0.4 })),
  // Stone lanterns at both ends of the footbridge
  { x: BRIDGE_X + 2.2, z: 0.3, radius: 0.3 },
  { x: BRIDGE_X - 2.2, z: 2.7, radius: 0.3 },
];

/** Decor standing on a yard or grove plinth: the player walks round it, not through it. */
export const DECOR_COLLIDER_RADIUS = 0.5;

/** Colliders for decor placed on outdoor plinths (porch and cabin decor sit out of the way). */
export function decorColliders(placed: Readonly<Record<string, string | null>>): CircleCollider[] {
  const out: CircleCollider[] = [];
  for (const [slotId, artifact] of Object.entries(placed)) {
    if (!artifact) continue;
    const d = (SLOT_DATA as Record<string, { area: string; x?: number; z?: number }>)[slotId];
    if (!d || (d.area !== 'yard' && d.area !== 'grove') || d.x === undefined || d.z === undefined) continue;
    out.push({ x: d.x, z: d.z, radius: DECOR_COLLIDER_RADIUS });
  }
  return out;
}

/**
 * Deterministic terrain height function used identically by terrain vertex generation,
 * prop placement, and player grounding so nothing floats or sinks.
 */
export function groundHeightAt(x: number, z: number): number {
  let h = rollingGroundHeightAt(x, z);
  // Build lots are levelled to the height at their centre, blending out over
  // LOT_BLEND metres, so buildings and the pond sit flat (Phase 4.5).
  for (let i = 0; i < BUILD_PLOTS.length; i++) {
    const p = BUILD_PLOTS[i];
    const d = Math.hypot(x - p.x, z - p.z);
    if (d >= p.radius + LOT_BLEND) continue;
    const mask = 1 - smoothstep(p.radius, p.radius + LOT_BLEND, d);
    h += (lotCentreHeight(i) - h) * mask;
  }
  return h;
}

/** Metres over which a levelled build lot blends back into the hills. */
export const LOT_BLEND = 2.5;

const lotHeights: number[] = [];
function lotCentreHeight(i: number): number {
  if (lotHeights[i] === undefined) lotHeights[i] = rollingGroundHeightAt(BUILD_PLOTS[i].x, BUILD_PLOTS[i].z);
  return lotHeights[i];
}

/** How far the pond's water sits above the levelled lot. */
export const POND_WATER_LIFT = 0.06;

/** The terrain before build lots are levelled. */
function rollingGroundHeightAt(x: number, z: number): number {
  // Creek channel running along x ≈ -11.5 with a soft curve, from the spring
  // in the north to where it fades into the woods in the south
  const creekCenter = creekCenterX(z);
  const creekDist = Math.abs(x - creekCenter);
  const creekDip = (1 - smoothstep(1.2, 4.2, creekDist)) * -0.58 * creekMask(z);

  // The footbridge crossing near z = 1.5 raises the creek floor slightly
  const bridgeMask = 1 - smoothstep(1.4, 3.2, Math.abs(z - 1.5));
  const adjustedCreekDip = creekDip * (1 - bridgeMask * 0.65);

  // A flat valley along the creek: level with its banks for VALLEY_FLAT m on
  // each side, then easing back into the hills by VALLEY_EDGE m.
  let hills = hillsAt(x, z);
  const valley = valleyMask(z);
  if (valley > 0 && creekDist < VALLEY_EDGE) {
    const open = Math.max(smoothstep(VALLEY_FLAT, VALLEY_EDGE, creekDist), 1 - valley);
    hills = lerp(channelBaseY(z), hills, open);
  }
  return hills + adjustedCreekDip;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Outer rolling woodland hills beyond the meadow (no creek, no levelled lots). */
function hillsAt(x: number, z: number): number {
  const distFromCenter = Math.hypot(x, z);
  // Keep the wide meadow around the cabin gently level (room to build later).
  const clearingMask = smoothstep(16.0, 40.0, distFromCenter);
  // The grove across the creek is a flat glade.
  const groveMask = 1 - smoothstep(GROVE.radius, GROVE.radius + 3.5, Math.hypot(x - GROVE.x, z - GROVE.z));
  return (
    clearingMask *
    (1 - groveMask) *
    (Math.sin(x * 0.085) * Math.cos(z * 0.085) * 1.45 +
      Math.sin((x + z) * 0.055) * 0.9 +
      smoothstep(40, 64, distFromCenter) * 2.8)
  );
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Obstacles that appear with upgrades (Phase 4.5): the extra garden bed
 * stretches, the stall's tea shelf and the pond (the player stops at its edge).
 */
export function upgradeColliders(upgrades: readonly UpgradeId[]): CircleCollider[] {
  const out: CircleCollider[] = [];
  const stretches = upgrades.includes('garden_eight') ? 2 : upgrades.includes('garden_six') ? 1 : 0;
  for (const [x, z] of GARDEN_EXTENSIONS.slice(0, stretches)) out.push({ x, z, radius: 0.6 });
  if (upgrades.includes('stall_awning')) out.push({ x: 7.82, z: -3.57, radius: 0.45 });
  if (upgrades.includes('pond')) out.push({ x: POND.x, z: POND.z, radius: POND.radius - 0.6 });
  return out;
}

/**
 * Resolves 2D XZ circle-vs-AABB and circle-vs-circle collisions plus playable clearing bounds.
 */
export function resolvePlayerCollision(
  x: number,
  z: number,
  radius: number,
  boxes: BoxCollider[] = [CABIN_BOX],
  circles: CircleCollider[] = WORLD_CIRCLE_COLLIDERS,
  maxRadius: number = PLAYABLE_RADIUS,
): { x: number; z: number } {
  let px = x;
  let pz = z;

  // Push out of AABB structures (cabin main walls)
  for (const box of boxes) {
    const closestX = Math.max(box.minX, Math.min(px, box.maxX));
    const closestZ = Math.max(box.minZ, Math.min(pz, box.maxZ));
    const dx = px - closestX;
    const dz = pz - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        px += (dx / dist) * push;
        pz += (dz / dist) * push;
      } else {
        // Inside AABB fallback: push out along nearest edge
        const dLeft = Math.abs(px - box.minX);
        const dRight = Math.abs(box.maxX - px);
        const dTop = Math.abs(pz - box.minZ);
        const dBottom = Math.abs(box.maxZ - pz);
        const minEdge = Math.min(dLeft, dRight, dTop, dBottom);
        if (minEdge === dBottom) pz = box.maxZ + radius;
        else if (minEdge === dTop) pz = box.minZ - radius;
        else if (minEdge === dLeft) px = box.minX - radius;
        else px = box.maxX + radius;
      }
    }
  }

  // Push out of circular obstacles (campfire ring, posts, rocks)
  for (const c of circles) {
    const dx = px - c.x;
    const dz = pz - c.z;
    const minDist = radius + c.radius;
    const distSq = dx * dx + dz * dz;
    if (distSq < minDist * minDist) {
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = minDist - dist;
        px += (dx / dist) * push;
        pz += (dz / dist) * push;
      } else {
        pz += minDist;
      }
    }
  }

  // Soft natural perimeter clamp inside the tree line
  const distCenter = Math.hypot(px, pz);
  if (distCenter > maxRadius) {
    const scale = maxRadius / distCenter;
    px *= scale;
    pz *= scale;
  }

  return { x: px, z: pz };
}

/**
 * Porch elevation helper so the player steps smoothly onto the raised timber deck.
 */
export function floorHeightAt(x: number, z: number): number {
  const terrainY = groundHeightAt(x, z);
  const onPorchX = x >= PORCH_BOUNDS.minX && x <= PORCH_BOUNDS.maxX;
  const onPorchZ = z >= PORCH_BOUNDS.minZ && z <= PORCH_BOUNDS.maxZ;
  if (onPorchX && onPorchZ) {
    return Math.max(terrainY, 0.34);
  }
  // Porch entry steps in front center (x in [-1.5, 1.5], z in [-2.4, -1.5])
  if (x >= -1.5 && x <= 1.5 && z > -2.4 && z <= -1.4) {
    const t = 1 - (z - -2.4) / 1.0;
    return Math.max(terrainY, t * 0.34);
  }
  // The footbridge deck and the stepping stones (Phase 4.5)
  const deck = bridgeDeckY(x, z);
  if (deck !== null) return Math.max(terrainY, deck);
  const stone = steppingStoneY(x, z);
  if (stone !== null) return Math.max(terrainY, stone);
  return terrainY;
}

/**
 * Pulls camera inward if the ray from lookTarget to desiredCamPos intersects the cabin AABB.
 */
export function clampCameraDistanceFromBox(
  targetX: number,
  targetY: number,
  targetZ: number,
  camX: number,
  camY: number,
  camZ: number,
  box: BoxCollider = CABIN_BOX,
  cabinHeight: number = 4.2,
  minFraction: number = 0.32,
): { x: number; y: number; z: number } {
  const dx = camX - targetX;
  const dy = camY - targetY;
  const dz = camZ - targetZ;

  // Slab test against padded cabin bounding box
  const pad = 0.35;
  const minX = box.minX - pad;
  const maxX = box.maxX + pad;
  const minY = -0.5;
  const maxY = cabinHeight + pad;
  const minZ = box.minZ - pad;
  const maxZ = box.maxZ + pad;

  let tMin = 0;
  let tMax = 1;

  const axes: [number, number, number, number][] = [
    [targetX, dx, minX, maxX],
    [targetY, dy, minY, maxY],
    [targetZ, dz, minZ, maxZ],
  ];

  for (const [origin, dir, bMin, bMax] of axes) {
    if (Math.abs(dir) < 1e-6) {
      if (origin < bMin || origin > bMax) return { x: camX, y: camY, z: camZ };
    } else {
      let t1 = (bMin - origin) / dir;
      let t2 = (bMax - origin) / dir;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return { x: camX, y: camY, z: camZ };
    }
  }

  if (tMin > 0 && tMin < 1) {
    const safeT = Math.max(minFraction, tMin - 0.06);
    return {
      x: targetX + dx * safeT,
      y: targetY + dy * safeT,
      z: targetZ + dz * safeT,
    };
  }

  return { x: camX, y: camY, z: camZ };
}

/** Something the camera should not pass through: an upright cylinder (a tree), from its base up to top. */
export interface CameraObstacle {
  x: number;
  z: number;
  radius: number;
  base: number;
  top: number;
}

/**
 * Pulls the camera in front of the first obstacle (a tree) between the player
 * and the camera, so it never ends up inside a trunk or a crown. Obstacles the
 * player is already standing in are ignored.
 */
export function pullCameraInFromObstacles(
  targetX: number,
  targetY: number,
  targetZ: number,
  camX: number,
  camY: number,
  camZ: number,
  obstacles: readonly CameraObstacle[],
  minFraction = 0.28,
): { x: number; y: number; z: number } {
  const dx = camX - targetX;
  const dy = camY - targetY;
  const dz = camZ - targetZ;
  const a = dx * dx + dz * dz;
  if (a < 1e-6) return { x: camX, y: camY, z: camZ };
  const reach = Math.sqrt(a);
  let hit = 1;
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    const ox = targetX - o.x;
    const oz = targetZ - o.z;
    // Quick reject: too far from the player to lie on the camera line.
    if (Math.abs(ox) > reach + o.radius || Math.abs(oz) > reach + o.radius) continue;
    const c = ox * ox + oz * oz - o.radius * o.radius;
    if (c <= 0) continue;
    const b = 2 * (ox * dx + oz * dz);
    const disc = b * b - 4 * a * c;
    if (disc < 0) continue;
    const t = (-b - Math.sqrt(disc)) / (2 * a);
    if (t <= 0 || t >= hit) continue;
    const y = targetY + dy * t;
    if (y < o.base || y > o.top) continue;
    hit = t;
  }
  if (hit >= 1) return { x: camX, y: camY, z: camZ };
  const safeT = Math.max(minFraction, hit - 0.05);
  return { x: targetX + dx * safeT, y: targetY + dy * safeT, z: targetZ + dz * safeT };
}

/** Lowest the camera may sit over or beside the footbridge, so it stays above the rails. */
export function cameraMinYNearBridge(x: number, z: number): number {
  const pad = 0.6;
  if (Math.abs(x - BRIDGE_X) > BRIDGE.halfLength + pad || Math.abs(z - BRIDGE.z) > BRIDGE.halfWidth + pad) {
    return -Infinity;
  }
  return BRIDGE.deckY + BRIDGE.arch + 1.0;
}

/** Distance at which the player can gather a herb. */
export const HERB_GATHER_RADIUS = 2.2;
/** Herbs start to glow faintly from this far away, so players can spot them. */
export const HERB_HINT_RADIUS = 7;

/**
 * Opacity of the golden ring under a herb. Full when it can be gathered,
 * a soft pulsing hint when nearby, hidden when far.
 */
export function herbRingOpacity(distance: number, elapsedSec: number): number {
  if (distance < HERB_GATHER_RADIUS) return 0.68;
  if (distance >= HERB_HINT_RADIUS) return 0;
  const fade = 1 - (distance - HERB_GATHER_RADIUS) / (HERB_HINT_RADIUS - HERB_GATHER_RADIUS);
  const pulse = 0.75 + 0.25 * Math.sin(elapsedSec * 3);
  return 0.38 * fade * pulse;
}

/** Length of the "sip a fresh cup" animation after brewing, in seconds. */
export const DRINK_DURATION = 2.6;

/**
 * Pose of the teacup and body during the drink animation, `t` seconds in.
 * lift: 0 (cup at chest) .. 1 (cup at mouth). lean: backward tilt of the
 * body in radians. visible: whether the cup is shown at all.
 */
export function drinkPose(t: number): { visible: boolean; lift: number; lean: number } {
  if (t < 0 || t >= DRINK_DURATION) return { visible: false, lift: 0, lean: 0 };
  const raiseEnd = 0.45;
  const lowerStart = DRINK_DURATION - 0.55;
  let lift: number;
  if (t < raiseEnd) lift = smoothstep(0, raiseEnd, t);
  else if (t > lowerStart) lift = 1 - smoothstep(lowerStart, DRINK_DURATION, t);
  else lift = 1;
  // Two small sips while the cup is up.
  const sip = t > raiseEnd && t < lowerStart ? Math.max(0, Math.sin(((t - raiseEnd) / (lowerStart - raiseEnd)) * Math.PI * 2)) : 0;
  return { visible: true, lift, lean: 0.12 * lift + 0.05 * sip };
}
