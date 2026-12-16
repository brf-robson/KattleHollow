import type {
  BoxCollider,
  CircleCollider,
  EffectiveGraphicsConfig,
  GraphicsSettings,
} from './types';

export const PLAYABLE_RADIUS = 26;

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
];

/**
 * Deterministic terrain height function used identically by terrain vertex generation,
 * prop placement, and player grounding so nothing floats or sinks.
 */
export function groundHeightAt(x: number, z: number): number {
  const distFromCenter = Math.hypot(x, z);

  // Keep the central cabin yard, porch approach, and campfire clearing gently level.
  const clearingMask = smoothstep(7.5, 22.0, distFromCenter);

  // Creek channel running along x ≈ -11.5 with a soft curve
  const creekCenter = -11.5 + Math.sin(z * 0.14) * 1.8;
  const creekDist = Math.abs(x - creekCenter);
  const creekDip = (1 - smoothstep(1.2, 4.2, creekDist)) * -0.58;

  // Stepping stone crossing near z = 1.5 raises the creek floor slightly
  const bridgeMask = 1 - smoothstep(1.4, 3.2, Math.abs(z - 1.5));
  const adjustedCreekDip = creekDip * (1 - bridgeMask * 0.65);

  // Outer rolling woodland hills beyond playable radius
  const outerHills =
    clearingMask *
    (Math.sin(x * 0.085) * Math.cos(z * 0.085) * 1.45 +
      Math.sin((x + z) * 0.055) * 0.9 +
      smoothstep(22, 46, distFromCenter) * 2.8);

  return outerHills + adjustedCreekDip;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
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

export const QUALITY_PRESETS: Record<'low' | 'medium' | 'high', GraphicsSettings> = {
  low: {
    presetName: 'low',
    shadowQuality: 'off',
    drawDistance: 'near',
    postProcessing: false,
    renderScale: 0.75,
  },
  medium: {
    presetName: 'medium',
    shadowQuality: 'medium',
    drawDistance: 'medium',
    postProcessing: true,
    renderScale: 1,
  },
  high: {
    presetName: 'high',
    shadowQuality: 'high',
    drawDistance: 'far',
    postProcessing: true,
    renderScale: 1,
  },
};

/**
 * Translates user graphics settings and WebGL capability probe into engine parameters.
 */
export function resolveGraphicsConfig(
  settings: GraphicsSettings,
  isSoftwareGl: boolean,
  devicePixelRatio: number,
): EffectiveGraphicsConfig {
  const shadowSizeMap = {
    off: 0,
    low: 512,
    medium: 1024,
    high: 2048,
  } as const;

  const drawDistMap = {
    near: { farPlane: 62, fogDensity: 0.021, foliageRatio: 0.7 },
    medium: { farPlane: 88, fogDensity: 0.0155, foliageRatio: 0.88 },
    far: { farPlane: 120, fogDensity: 0.0115, foliageRatio: 1.0 },
  } as const;

  const distCfg = drawDistMap[settings.drawDistance];
  const baseDpr = Math.min(Math.max(devicePixelRatio, 1), 2);

  if (isSoftwareGl) {
    return {
      shadowsEnabled: false,
      shadowMapSize: 0,
      farPlane: distCfg.farPlane,
      fogDensity: distCfg.fogDensity,
      postProcessingEnabled: false,
      pixelRatio: 1,
      instancedFoliageRatio: 1.0,
    };
  }

  const shadowMapSize = shadowSizeMap[settings.shadowQuality];
  return {
    shadowsEnabled: shadowMapSize > 0,
    shadowMapSize,
    farPlane: distCfg.farPlane,
    fogDensity: distCfg.fogDensity,
    postProcessingEnabled: settings.postProcessing,
    pixelRatio: Math.max(0.65, Math.min(2.0, baseDpr * settings.renderScale)),
    instancedFoliageRatio: distCfg.foliageRatio,
  };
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
