import * as THREE from 'three';
import type { BoxCollider, CircleCollider } from './types';
import type { ProceduralTextureSet } from './textures';
import { SLOT_DATA } from '../data/slots';

/**
 * The room inside the cabin. It is built high above the clearing, out of
 * sight, and the player is moved there through the front door; a fixed
 * camera inside the room shows it like a dollhouse.
 */
export const INTERIOR = { x: 0, y: 60, z: 0, halfW: 3.5, halfD: 2.8, height: 3.6 } as const;

/** Where the player stands after walking in, in room-local coordinates. */
export const INTERIOR_SPAWN = { x: -2.6, z: 1.4 } as const;
/** The inside of the front door (on the west wall). */
export const INTERIOR_DOOR = { x: -3.2, z: 1.4 } as const;
/** Fixed camera, room-local: outside the open south side, like looking into a dollhouse. */
export const INTERIOR_CAMERA = { x: 0.2, y: 4.3, z: 7.4 } as const;

/** The wardrobe on the back wall, between the corner plant and the firewood (centre of its front). */
export const INTERIOR_WARDROBE = { x: -2.3, z: -2.35, width: 0.8, depth: 0.45, height: 1.95 } as const;

/**
 * The bedroom (upgrade cabin_bedroom, v0.6.0), east of the living room
 * through a door in the shared wall. Same depth and height; x is its centre,
 * room-local, so its walls run from x 3.62 to 8.62.
 */
export const BEDROOM = { x: 6.12, halfW: 2.5 } as const;
/** The doorway in the wall between the rooms (z range, room-local). */
export const BEDROOM_DOOR = { minZ: 1.05, maxZ: 2.35, height: 2.15 } as const;
/** The bed against the bedroom's back wall, and where the player stands to sleep (its foot). */
export const BEDROOM_BED: BoxCollider = { minX: 5.85, maxX: 7.25, minZ: -2.8, maxZ: -0.7 };
export const BEDROOM_BED_SPOT = { x: 6.55, z: -0.25 } as const;
/** Fixed camera for the bedroom, room-local (like INTERIOR_CAMERA, in front of the bedroom). */
export const BEDROOM_CAMERA = { x: 6.2, y: 4.1, z: 6.9 } as const;

/** x of the wall between the rooms (living-room side and bedroom side). */
const PARTITION_MIN_X = INTERIOR.halfW;
const PARTITION_MAX_X = BEDROOM.x - BEDROOM.halfW;

/** True when a room-local x is in the bedroom. */
export function isInBedroom(localX: number): boolean {
  return localX > (PARTITION_MIN_X + PARTITION_MAX_X) / 2;
}

/** Furniture the player bumps into, room-local. */
export const INTERIOR_BOXES: BoxCollider[] = [
  { minX: -0.8, maxX: 0.8, minZ: -2.8, maxZ: -2.15 }, // fireplace
  { minX: 3.05, maxX: 3.5, minZ: -0.7, maxZ: 0.7 }, // bookshelf
  {
    minX: INTERIOR_WARDROBE.x - INTERIOR_WARDROBE.width / 2,
    maxX: INTERIOR_WARDROBE.x + INTERIOR_WARDROBE.width / 2,
    minZ: -2.8,
    maxZ: INTERIOR_WARDROBE.z,
  }, // wardrobe
];
export const INTERIOR_CIRCLES: CircleCollider[] = [{ x: -1.5, z: 0.6, radius: 0.48 }]; // table
/** The sideboard on the west wall, under the picture (upgrade cabin_shelf). */
export const INTERIOR_SIDEBOARD: BoxCollider = { minX: -3.5, maxX: -3.02, minZ: -1.6, maxZ: -0.2 };
/** Bedroom furniture: the bed and the nightstand beside it. */
export const BEDROOM_BOXES: BoxCollider[] = [BEDROOM_BED, { minX: 7.45, maxX: 8.62, minZ: -2.8, maxZ: -2.15 }];
/** The wall between the rooms, either side of the doorway. */
const PARTITION_BOXES: BoxCollider[] = [
  { minX: PARTITION_MIN_X, maxX: PARTITION_MAX_X, minZ: -INTERIOR.halfD - 1, maxZ: BEDROOM_DOOR.minZ },
  { minX: PARTITION_MIN_X, maxX: PARTITION_MAX_X, minZ: BEDROOM_DOOR.maxZ, maxZ: INTERIOR.halfD + 1 },
];

/** Cabin decor spots, room-local. */
export type CabinSlotId = { [K in keyof typeof SLOT_DATA]: (typeof SLOT_DATA)[K]['area'] extends 'cabin' ? K : never }[keyof typeof SLOT_DATA];
export const CABIN_SLOT_IDS = (Object.keys(SLOT_DATA) as (keyof typeof SLOT_DATA)[]).filter(
  (id) => SLOT_DATA[id].area === 'cabin',
) as CabinSlotId[];

/** What is built in the cabin, for collisions. */
export interface InteriorExtras {
  /** The sideboard (upgrade cabin_shelf). */
  sideboard?: boolean;
  /** The bedroom door is open (upgrade cabin_bedroom). */
  bedroom?: boolean;
}

/** Keeps a room-local position inside the walls and out of the furniture. */
export function resolveInteriorCollision(
  x: number,
  z: number,
  radius: number,
  extras: InteriorExtras = {},
): { x: number; z: number } {
  let px = x;
  let pz = z;
  const boxes = [...INTERIOR_BOXES];
  if (extras.sideboard) boxes.push(INTERIOR_SIDEBOARD);
  if (extras.bedroom) boxes.push(...BEDROOM_BOXES, ...PARTITION_BOXES);
  for (const b of boxes) {
    const cx = Math.max(b.minX, Math.min(px, b.maxX));
    const cz = Math.max(b.minZ, Math.min(pz, b.maxZ));
    const dx = px - cx;
    const dz = pz - cz;
    const d = Math.hypot(dx, dz);
    if (d < radius) {
      if (d > 1e-6) {
        px += (dx / d) * (radius - d);
        pz += (dz / d) * (radius - d);
      } else {
        pz = b.maxZ + radius;
      }
    }
  }
  for (const c of INTERIOR_CIRCLES) {
    const dx = px - c.x;
    const dz = pz - c.z;
    const d = Math.hypot(dx, dz);
    const min = radius + c.radius;
    if (d < min) {
      if (d > 1e-6) {
        px += (dx / d) * (min - d);
        pz += (dz / d) * (min - d);
      } else {
        pz += min;
      }
    }
  }
  const maxX = extras.bedroom ? BEDROOM.x + BEDROOM.halfW : INTERIOR.halfW;
  px = Math.max(-INTERIOR.halfW + radius, Math.min(maxX - radius, px));
  pz = Math.max(-INTERIOR.halfD + radius, Math.min(INTERIOR.halfD - radius, pz));
  return { x: px, z: pz };
}

export interface InteriorHandles {
  group: THREE.Group;
  slotPositions: Record<CabinSlotId, THREE.Vector3>;
  /** The sideboard (upgrade cabin_shelf); hidden until bought. */
  sideboard: THREE.Group;
  /** The bedroom (upgrade cabin_bedroom); hidden until bought. */
  bedroom: THREE.Group;
  /** The closed door in the east wall, shown until the bedroom is bought. */
  bedroomDoor: THREE.Group;
  /** Where the hanging lamp's light goes while the player is in the bedroom. */
  bedroomLampLocal: THREE.Vector3;
  /** Room-local spots where the warm lights go while the player is inside. */
  fireLightLocal: THREE.Vector3;
  lampLightLocal: THREE.Vector3;
}

export function buildCabinInterior(
  textures: ProceduralTextureSet,
  disposableGeos: THREE.BufferGeometry[],
  disposableMats: THREE.Material[],
): InteriorHandles {
  const group = new THREE.Group();
  group.position.set(INTERIOR.x, INTERIOR.y, INTERIOR.z);
  const { halfW, halfD, height } = INTERIOR;

  const mat = (m: THREE.MeshStandardMaterial) => {
    disposableMats.push(m);
    return m;
  };
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
    disposableGeos.push(geo);
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };

  const floorMat = mat(new THREE.MeshStandardMaterial({ color: 0xa8774f, map: textures.woodAlbedo, roughness: 0.78 }));
  const wallMat = mat(new THREE.MeshStandardMaterial({ color: 0xf3dcb8, map: textures.woodAlbedo, roughness: 0.88 }));
  const wainscotMat = mat(new THREE.MeshStandardMaterial({ color: 0x8e5f3e, map: textures.woodAlbedo, roughness: 0.85 }));
  const beamMat = mat(new THREE.MeshStandardMaterial({ color: 0x5c3a2b, roughness: 0.8 }));
  const stoneMat = mat(new THREE.MeshStandardMaterial({ color: 0x8c7563, bumpMap: textures.stoneBump, bumpScale: 0.05, roughness: 0.92 }));
  const curtainMat = mat(new THREE.MeshStandardMaterial({ color: 0x7f9a6e, roughness: 0.95 }));
  const potMat = mat(new THREE.MeshStandardMaterial({ color: 0xb8643f, roughness: 0.85 }));
  const leafMat = mat(new THREE.MeshStandardMaterial({ color: 0x5f8f4a, roughness: 0.8 }));
  const herbBundleMats = [0x7d9a55, 0x9a83c4, 0xc9a24e].map((c) => mat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })));
  const candleMat = mat(new THREE.MeshStandardMaterial({ color: 0xf3e6c8, roughness: 0.7 }));
  const logMat = mat(new THREE.MeshStandardMaterial({ color: 0x6b4630, roughness: 0.9 }));
  const frameArtMat = mat(new THREE.MeshStandardMaterial({ color: 0xd9b77a, roughness: 0.9 }));
  const glow = mat(new THREE.MeshStandardMaterial({ color: 0xffc77a, emissive: 0xff9a3c, emissiveIntensity: 1.8, roughness: 0.4 }));
  const windowGlow = mat(new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffc06a, emissiveIntensity: 1.2, roughness: 0.2 }));
  const rugMat = mat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.rugAlbedo, roughness: 0.95 }));
  const woodMat = mat(new THREE.MeshStandardMaterial({ color: 0x9a6a46, roughness: 0.8 }));

  // Floor, walls, ceiling beams
  add(new THREE.BoxGeometry(halfW * 2, 0.1, halfD * 2), floorMat, 0, -0.05, 0);
  add(new THREE.BoxGeometry(halfW * 2, height, 0.12), wallMat, 0, height / 2, -halfD - 0.06);
  // The south wall is left open (the camera looks in from there); a low skirting marks it.
  add(new THREE.BoxGeometry(halfW * 2, 0.16, 0.12), beamMat, 0, 0.08, halfD + 0.06);
  add(new THREE.BoxGeometry(0.12, height, halfD * 2), wallMat, -halfW - 0.06, height / 2, 0);
  // East wall, shared with the bedroom: a doorway near the open side
  {
    const d = BEDROOM_DOOR;
    const backLen = d.minZ + halfD;
    const frontLen = halfD - d.maxZ;
    const doorW = d.maxZ - d.minZ;
    const wallT = PARTITION_MAX_X - PARTITION_MIN_X;
    const wx = (PARTITION_MIN_X + PARTITION_MAX_X) / 2;
    add(new THREE.BoxGeometry(wallT, height, backLen), wallMat, wx, height / 2, -halfD + backLen / 2);
    add(new THREE.BoxGeometry(wallT, height, frontLen), wallMat, wx, height / 2, halfD - frontLen / 2);
    add(new THREE.BoxGeometry(wallT, height - d.height, doorW), wallMat, wx, d.height + (height - d.height) / 2, (d.minZ + d.maxZ) / 2);
    // Frame round the doorway, both sides
    for (const fx of [PARTITION_MIN_X - 0.03, PARTITION_MAX_X + 0.03]) {
      add(new THREE.BoxGeometry(0.06, 0.1, doorW + 0.2), beamMat, fx, d.height + 0.05, (d.minZ + d.maxZ) / 2);
      for (const fz of [d.minZ - 0.05, d.maxZ + 0.05]) add(new THREE.BoxGeometry(0.06, d.height, 0.1), beamMat, fx, d.height / 2, fz);
    }
  }
  add(new THREE.BoxGeometry(halfW * 2, 0.1, halfD * 2), wallMat, 0, height + 0.05, 0);
  for (const x of [-2.2, 0, 2.2]) add(new THREE.BoxGeometry(0.18, 0.2, halfD * 2), beamMat, x, height - 0.1, 0);

  // Darker wainscot on the lower walls, with a rail on top: the room reads in two tones.
  add(new THREE.BoxGeometry(halfW * 2, 0.9, 0.04), wainscotMat, 0, 0.45, -halfD + 0.02);
  add(new THREE.BoxGeometry(halfW * 2, 0.06, 0.08), beamMat, 0, 0.92, -halfD + 0.04);
  add(new THREE.BoxGeometry(0.04, 0.9, halfD * 2), wainscotMat, -(halfW - 0.02), 0.45, 0);
  add(new THREE.BoxGeometry(0.08, 0.06, halfD * 2), beamMat, -(halfW - 0.04), 0.92, 0);
  // East side: either side of the doorway
  for (const [z0, z1] of [[-halfD, BEDROOM_DOOR.minZ - 0.1], [BEDROOM_DOOR.maxZ + 0.1, halfD]] as const) {
    add(new THREE.BoxGeometry(0.04, 0.9, z1 - z0), wainscotMat, halfW - 0.02, 0.45, (z0 + z1) / 2);
    add(new THREE.BoxGeometry(0.08, 0.06, z1 - z0), beamMat, halfW - 0.04, 0.92, (z0 + z1) / 2);
  }

  // Front door on the west wall
  add(new THREE.BoxGeometry(0.08, 2.1, 1.1), beamMat, -halfW + 0.02, 1.05, INTERIOR_DOOR.z);
  add(new THREE.SphereGeometry(0.05, 8, 8), glow, -halfW + 0.1, 1.0, INTERIOR_DOOR.z + 0.38);

  // Stone fireplace with embers
  add(new THREE.BoxGeometry(1.6, 1.4, 0.6), stoneMat, 0, 0.7, -halfD + 0.3);
  add(new THREE.BoxGeometry(1.0, 2.2, 0.4), stoneMat, 0, 2.5, -halfD + 0.2);
  add(new THREE.BoxGeometry(0.8, 0.55, 0.1), mat(new THREE.MeshStandardMaterial({ color: 0x1d130e })), 0, 0.5, -halfD + 0.56);
  add(new THREE.BoxGeometry(0.6, 0.12, 0.1), glow, 0, 0.3, -halfD + 0.58);
  // Little flames and logs in the hearth, a stone slab in front of it
  for (const [fx, fh] of [[-0.16, 0.3], [0.02, 0.38], [0.18, 0.26]] as const) {
    add(new THREE.ConeGeometry(0.09, fh, 6), glow, fx, 0.36 + fh / 2, -halfD + 0.5);
  }
  add(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 6), logMat, 0, 0.32, -halfD + 0.45).rotation.z = Math.PI / 2;
  add(new THREE.BoxGeometry(1.9, 0.05, 0.55), stoneMat, 0, 0.025, -halfD + 0.85);
  add(new THREE.BoxGeometry(1.8, 0.1, 0.5), beamMat, 0, 1.45, -halfD + 0.32);
  // Candles and a little jar on the mantel
  for (const [cx, ch] of [[-0.7, 0.22], [-0.58, 0.15], [0.68, 0.18]] as const) {
    add(new THREE.CylinderGeometry(0.035, 0.035, ch, 8), candleMat, cx, 1.5 + ch / 2, -halfD + 0.36);
    add(new THREE.SphereGeometry(0.025, 6, 5), glow, cx, 1.52 + ch, -halfD + 0.36);
  }
  add(new THREE.CylinderGeometry(0.07, 0.06, 0.16, 10), potMat, 0.45, 1.58, -halfD + 0.34);
  // Firewood stacked beside the hearth
  for (let i = 0; i < 5; i++) {
    const log = add(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 7), logMat, -1.05 + (i % 3) * 0.15 - (i > 2 ? -0.07 : 0), 0.07 + (i > 2 ? 0.13 : 0), -halfD + 0.3);
    log.rotation.x = Math.PI / 2;
  }

  // Window with golden light on the back wall
  add(new THREE.BoxGeometry(1.2, 1.0, 0.05), windowGlow, 2.2, 1.9, -halfD + 0.02);
  add(new THREE.BoxGeometry(1.36, 0.1, 0.16), beamMat, 2.2, 1.35, -halfD + 0.08);
  add(new THREE.BoxGeometry(0.06, 1.0, 0.08), beamMat, 2.2, 1.9, -halfD + 0.05);
  add(new THREE.BoxGeometry(1.2, 0.06, 0.08), beamMat, 2.2, 1.9, -halfD + 0.05);
  // Curtains tied to the sides, a rod, and a potted plant on the sill
  add(new THREE.CylinderGeometry(0.02, 0.02, 1.8, 6), beamMat, 2.2, 2.52, -halfD + 0.14).rotation.z = Math.PI / 2;
  for (const side of [-1, 1]) {
    const c = add(new THREE.BoxGeometry(0.3, 1.25, 0.05), curtainMat, 2.2 + side * 0.78, 1.86, -halfD + 0.14);
    c.scale.x = 0.9;
  }
  add(new THREE.CylinderGeometry(0.09, 0.07, 0.14, 10), potMat, 1.85, 1.47, -halfD + 0.12);
  add(new THREE.DodecahedronGeometry(0.13, 0), leafMat, 1.85, 1.63, -halfD + 0.12);

  // A big potted plant in the back corner and a framed picture on the west wall
  add(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 12), potMat, -halfW + 0.35, 0.21, -halfD + 0.35);
  for (const [lx, ly, lz, ls] of [[0, 0.62, 0, 0.3], [0.12, 0.82, 0.06, 0.22], [-0.1, 0.78, 0.1, 0.2], [0.02, 0.98, -0.04, 0.17]] as const) {
    add(new THREE.DodecahedronGeometry(ls, 0), leafMat, -halfW + 0.35 + lx, ly, -halfD + 0.35 + lz);
  }
  add(new THREE.BoxGeometry(0.05, 0.66, 0.86), beamMat, -halfW + 0.03, 1.85, -0.9);
  add(new THREE.BoxGeometry(0.05, 0.52, 0.72), frameArtMat, -halfW + 0.06, 1.85, -0.9);
  add(new THREE.ConeGeometry(0.2, 0.3, 4), leafMat, -halfW + 0.09, 1.78, -0.95).scale.x = 0.25;

  // Bundles of herbs drying from the beams
  for (let i = 0; i < 6; i++) {
    const bx = i < 3 ? -2.2 : 2.2;
    const bz = -1.6 + (i % 3) * 0.9;
    add(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 3), beamMat, bx, height - 0.35, bz);
    const bundle = add(new THREE.ConeGeometry(0.11, 0.26, 7), herbBundleMats[i % 3], bx, height - 0.6, bz);
    bundle.rotation.x = Math.PI;
  }

  // Bookshelf on the east wall
  add(new THREE.BoxGeometry(0.4, 2.0, 1.4), woodMat, halfW - 0.22, 1.0, 0);
  const bookColours = [0x7a4e8c, 0x3f6e8c, 0x8c4e3f, 0x5f8a43, 0xc9a24e];
  for (let shelf = 0; shelf < 3; shelf++) {
    for (let i = 0; i < 6; i++) {
      const bm = mat(new THREE.MeshStandardMaterial({ color: bookColours[(i + shelf) % 5], roughness: 0.8 }));
      add(new THREE.BoxGeometry(0.26, 0.38, 0.14), bm, halfW - 0.45, 0.4 + shelf * 0.6, -0.5 + i * 0.2);
    }
  }

  // Round table with a teapot, two stools and a rug
  add(new THREE.CylinderGeometry(0.48, 0.48, 0.06, 16), woodMat, INTERIOR_CIRCLES[0].x, 0.72, INTERIOR_CIRCLES[0].z);
  add(new THREE.CylinderGeometry(0.07, 0.1, 0.7, 8), beamMat, INTERIOR_CIRCLES[0].x, 0.35, INTERIOR_CIRCLES[0].z);
  add(new THREE.SphereGeometry(0.11, 10, 8), mat(new THREE.MeshStandardMaterial({ color: 0xc97448, metalness: 0.7, roughness: 0.3 })), INTERIOR_CIRCLES[0].x, 0.84, INTERIOR_CIRCLES[0].z);
  add(new THREE.CylinderGeometry(1.4, 1.4, 0.02, 24), rugMat, 0.2, 0.01, 0.4).scale.set(1, 1, 0.7);

  // Hanging lamp
  add(new THREE.CylinderGeometry(0.01, 0.01, 0.4, 4), beamMat, 0.2, height - 0.2, -0.6);
  add(new THREE.SphereGeometry(0.13, 10, 8), glow, 0.2, height - 0.5, -0.6);
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: textures.glowHalo, color: 0xffc36d, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  disposableMats.push(halo.material);
  halo.position.set(0.2, height - 0.5, -0.6);
  halo.scale.setScalar(1.2);
  group.add(halo);

  // A dark backdrop around room and camera, so the sky never shows behind the open side.
  const backdropMat = new THREE.MeshBasicMaterial({ color: 0x1f1916, side: THREE.BackSide, fog: false });
  disposableMats.push(backdropMat);
  // It reaches past the bedroom, whose camera stands further east.
  const backdropMinX = -halfW - 3;
  const backdropMaxX = BEDROOM.x + BEDROOM.halfW + 4;
  add(new THREE.BoxGeometry(backdropMaxX - backdropMinX, height + 8, halfD * 2 + 16), backdropMat, (backdropMinX + backdropMaxX) / 2, height / 2, 3);

  // Wardrobe on the back wall: two doors with knobs, a carved top, little feet
  {
    const w = INTERIOR_WARDROBE;
    const cz = (-halfD + w.z) / 2;
    const wardrobeMat = mat(new THREE.MeshStandardMaterial({ color: 0x8a5a3a, map: textures.woodAlbedo, roughness: 0.8 }));
    add(new THREE.BoxGeometry(w.width, w.height - 0.12, w.depth), wardrobeMat, w.x, 0.12 + (w.height - 0.12) / 2, cz);
    add(new THREE.BoxGeometry(w.width + 0.08, 0.1, w.depth + 0.06), beamMat, w.x, w.height + 0.03, cz);
    add(new THREE.BoxGeometry(0.02, w.height - 0.4, 0.02), beamMat, w.x, 0.12 + (w.height - 0.12) / 2, w.z + 0.005);
    for (const side of [-1, 1]) {
      add(new THREE.BoxGeometry(w.width / 2 - 0.1, w.height - 0.5, 0.02), woodMat, w.x + side * (w.width / 4), 0.12 + (w.height - 0.12) / 2, w.z + 0.01);
      add(new THREE.SphereGeometry(0.03, 8, 6), beamMat, w.x + side * 0.06, 1.05, w.z + 0.04);
      add(new THREE.BoxGeometry(0.08, 0.12, 0.08), beamMat, w.x + side * (w.width / 2 - 0.06), 0.06, w.z - 0.06);
    }
    // A scarf hanging from the top, in the starting red
    add(new THREE.BoxGeometry(0.1, 0.5, 0.03), mat(new THREE.MeshStandardMaterial({ color: 0xc96444, roughness: 0.9 })), w.x + w.width / 2 + 0.02, 1.62, w.z - 0.05);
  }

  // Sideboard under the picture (upgrade cabin_shelf): two doors, a top for decor
  const sideboard = new THREE.Group();
  sideboard.visible = false;
  const sb = INTERIOR_SIDEBOARD;
  const sbW = sb.maxX - sb.minX;
  const sbD = sb.maxZ - sb.minZ;
  const sbX = (sb.minX + sb.maxX) / 2;
  const sbZ = (sb.minZ + sb.maxZ) / 2;
  const sbParts: [THREE.BufferGeometry, THREE.Material, number, number, number][] = [
    [new THREE.BoxGeometry(sbW, 0.78, sbD), woodMat, sbX, 0.43, sbZ],
    [new THREE.BoxGeometry(sbW + 0.06, 0.06, sbD + 0.08), beamMat, sbX, 0.85, sbZ],
    [new THREE.BoxGeometry(0.02, 0.6, sbD / 2 - 0.08), beamMat, sb.maxX + 0.01, 0.45, sbZ - sbD / 4],
    [new THREE.BoxGeometry(0.02, 0.6, sbD / 2 - 0.08), beamMat, sb.maxX + 0.01, 0.45, sbZ + sbD / 4],
  ];
  for (const [geo, m, px, py, pz] of sbParts) {
    disposableGeos.push(geo);
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(px, py, pz);
    sideboard.add(mesh);
  }
  group.add(sideboard);

  const { bedroom, bedroomDoor, bedroomLampLocal } = buildBedroom(textures, disposableGeos, {
    floorMat,
    wallMat,
    wainscotMat,
    beamMat,
    woodMat,
    curtainMat,
    potMat,
    leafMat,
    glow,
    windowGlow,
    rugMat,
    frameArtMat,
    mat,
  });
  group.add(bedroom, bedroomDoor);

  const slotPositions = {} as Record<CabinSlotId, THREE.Vector3>;
  for (const id of CABIN_SLOT_IDS) {
    const s = SLOT_DATA[id] as { x: number; z: number; y?: number };
    slotPositions[id] = new THREE.Vector3(INTERIOR.x + s.x, INTERIOR.y + (s.y ?? 0) + 0.02, INTERIOR.z + s.z);
  }
  return {
    group,
    slotPositions,
    sideboard,
    bedroom,
    bedroomDoor,
    bedroomLampLocal,
    fireLightLocal: new THREE.Vector3(0, 0.75, -halfD + 1.0),
    lampLightLocal: new THREE.Vector3(0.2, height - 0.75, -0.6),
  };
}

interface RoomMaterials {
  floorMat: THREE.Material;
  wallMat: THREE.Material;
  wainscotMat: THREE.Material;
  beamMat: THREE.Material;
  woodMat: THREE.Material;
  curtainMat: THREE.Material;
  potMat: THREE.Material;
  leafMat: THREE.Material;
  glow: THREE.Material;
  windowGlow: THREE.Material;
  rugMat: THREE.Material;
  frameArtMat: THREE.Material;
  mat: (m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial;
}

/**
 * The bedroom east of the living room (upgrade cabin_bedroom): a quilted bed
 * against the back wall, a nightstand with a little lamp, a window with
 * curtains, a rug and a plant. Also the closed door shown until it is bought.
 */
function buildBedroom(
  textures: ProceduralTextureSet,
  disposableGeos: THREE.BufferGeometry[],
  m: RoomMaterials,
): { bedroom: THREE.Group; bedroomDoor: THREE.Group; bedroomLampLocal: THREE.Vector3 } {
  const { halfD, height } = INTERIOR;
  const bedroom = new THREE.Group();
  bedroom.visible = false;
  const add = (geo: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, parent: THREE.Group = bedroom) => {
    disposableGeos.push(geo);
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const cx = BEDROOM.x;
  const hw = BEDROOM.halfW;
  const east = cx + hw;
  const west = cx - hw;

  // Floor, back and east walls, ceiling with beams, skirting on the open side
  add(new THREE.BoxGeometry(hw * 2, 0.1, halfD * 2), m.floorMat, cx, -0.05, 0);
  add(new THREE.BoxGeometry(hw * 2 + 0.12, height, 0.12), m.wallMat, cx, height / 2, -halfD - 0.06);
  add(new THREE.BoxGeometry(0.12, height, halfD * 2), m.wallMat, east + 0.06, height / 2, 0);
  add(new THREE.BoxGeometry(hw * 2, 0.1, halfD * 2), m.wallMat, cx, height + 0.05, 0);
  add(new THREE.BoxGeometry(hw * 2, 0.16, 0.12), m.beamMat, cx, 0.08, halfD + 0.06);
  for (const x of [cx - 1.3, cx + 1.3]) add(new THREE.BoxGeometry(0.18, 0.2, halfD * 2), m.beamMat, x, height - 0.1, 0);
  // Wainscot: back wall, east wall, and the bedroom side of the shared wall
  add(new THREE.BoxGeometry(hw * 2, 0.9, 0.04), m.wainscotMat, cx, 0.45, -halfD + 0.02);
  add(new THREE.BoxGeometry(hw * 2, 0.06, 0.08), m.beamMat, cx, 0.92, -halfD + 0.04);
  add(new THREE.BoxGeometry(0.04, 0.9, halfD * 2), m.wainscotMat, east - 0.02, 0.45, 0);
  add(new THREE.BoxGeometry(0.08, 0.06, halfD * 2), m.beamMat, east - 0.04, 0.92, 0);
  for (const [z0, z1] of [[-halfD, BEDROOM_DOOR.minZ - 0.1], [BEDROOM_DOOR.maxZ + 0.1, halfD]] as const) {
    add(new THREE.BoxGeometry(0.04, 0.9, z1 - z0), m.wainscotMat, west + 0.02, 0.45, (z0 + z1) / 2);
    add(new THREE.BoxGeometry(0.08, 0.06, z1 - z0), m.beamMat, west + 0.04, 0.92, (z0 + z1) / 2);
  }

  // The bed: wooden frame, tall headboard, mattress, a quilt and two pillows
  const bed = BEDROOM_BED;
  const bx = (bed.minX + bed.maxX) / 2;
  const bw = bed.maxX - bed.minX;
  const bl = bed.maxZ - bed.minZ;
  const bz = (bed.minZ + bed.maxZ) / 2;
  const bedWood = m.mat(new THREE.MeshStandardMaterial({ color: 0x7a4b30, map: textures.woodAlbedo, roughness: 0.8 }));
  const linen = m.mat(new THREE.MeshStandardMaterial({ color: 0xf1e6d2, roughness: 0.95 }));
  const quilt = m.mat(new THREE.MeshStandardMaterial({ color: 0x8c79b8, roughness: 0.95 }));
  const quiltPatch = m.mat(new THREE.MeshStandardMaterial({ color: 0xe8c27a, roughness: 0.95 }));
  add(new THREE.BoxGeometry(bw, 0.28, bl), bedWood, bx, 0.24, bz);
  add(new THREE.BoxGeometry(bw + 0.08, 1.15, 0.1), bedWood, bx, 0.58, bed.minZ + 0.05);
  add(new THREE.BoxGeometry(bw + 0.08, 0.6, 0.08), bedWood, bx, 0.3, bed.maxZ - 0.04);
  for (const px of [bed.minX - 0.02, bed.maxX + 0.02]) {
    add(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 8), bedWood, px, 0.65, bed.minZ + 0.06);
    add(new THREE.SphereGeometry(0.07, 8, 6), bedWood, px, 1.33, bed.minZ + 0.06);
    add(new THREE.CylinderGeometry(0.045, 0.045, 0.72, 8), bedWood, px, 0.36, bed.maxZ - 0.04);
  }
  add(new THREE.BoxGeometry(bw - 0.08, 0.18, bl - 0.16), linen, bx, 0.46, bz);
  const quiltMesh = add(new THREE.BoxGeometry(bw - 0.02, 0.08, bl * 0.62), quilt, bx, 0.57, bed.maxZ - bl * 0.31 - 0.1);
  quiltMesh.castShadow = true;
  add(new THREE.BoxGeometry(bw - 0.02, 0.3, 0.04), quilt, bx, 0.43, bed.maxZ - 0.1);
  // Patchwork squares on the quilt
  for (let i = 0; i < 6; i++) {
    const qx = bx + (i % 3 - 1) * 0.4;
    const qz = bed.maxZ - 0.35 - Math.floor(i / 3) * 0.55 - (i % 2) * 0.1;
    add(new THREE.BoxGeometry(0.22, 0.01, 0.22), quiltPatch, qx, 0.615, qz);
  }
  for (const side of [-1, 1]) {
    const pillow = add(new THREE.BoxGeometry(0.52, 0.14, 0.34), linen, bx + side * 0.32, 0.62, bed.minZ + 0.32);
    pillow.rotation.x = -0.25;
  }

  // Nightstand with a drawer, a lamp and a little book
  const ns = BEDROOM_BOXES[1];
  const nsx = (ns.minX + ns.maxX) / 2 - 0.05;
  const nsz = (ns.minZ + ns.maxZ) / 2;
  add(new THREE.BoxGeometry(0.62, 0.58, 0.55), m.woodMat, nsx, 0.29, nsz);
  add(new THREE.BoxGeometry(0.66, 0.04, 0.6), m.beamMat, nsx, 0.6, nsz);
  add(new THREE.BoxGeometry(0.5, 0.18, 0.02), m.beamMat, nsx, 0.42, ns.maxZ + 0.01);
  add(new THREE.SphereGeometry(0.025, 6, 5), m.glow, nsx, 0.42, ns.maxZ + 0.03);
  // A sconce on the wall above it gives the room its warm light
  add(new THREE.BoxGeometry(0.1, 0.22, 0.06), m.beamMat, nsx, 1.55, -halfD + 0.04);
  add(new THREE.ConeGeometry(0.14, 0.18, 10, 1, true), m.glow, nsx, 1.72, -halfD + 0.14);

  // Window with curtains on the east wall, and a plant on the sill
  const wz = 0.2;
  add(new THREE.BoxGeometry(0.05, 1.0, 1.1), m.windowGlow, east - 0.02, 1.9, wz);
  add(new THREE.BoxGeometry(0.16, 0.1, 1.26), m.beamMat, east - 0.08, 1.35, wz);
  add(new THREE.BoxGeometry(0.08, 1.0, 0.06), m.beamMat, east - 0.05, 1.9, wz);
  add(new THREE.BoxGeometry(0.08, 0.06, 1.1), m.beamMat, east - 0.05, 1.9, wz);
  add(new THREE.CylinderGeometry(0.02, 0.02, 1.7, 6), m.beamMat, east - 0.14, 2.52, wz).rotation.x = Math.PI / 2;
  const roseCurtain = m.mat(new THREE.MeshStandardMaterial({ color: 0xc98a8a, roughness: 0.95 }));
  for (const side of [-1, 1]) add(new THREE.BoxGeometry(0.05, 1.25, 0.28), roseCurtain, east - 0.14, 1.86, wz + side * 0.72);
  add(new THREE.CylinderGeometry(0.08, 0.06, 0.12, 10), m.potMat, east - 0.1, 1.46, wz - 0.3);
  add(new THREE.DodecahedronGeometry(0.11, 0), m.leafMat, east - 0.1, 1.6, wz - 0.3);

  // A small framed picture over the empty corner and a round rug
  add(new THREE.BoxGeometry(0.62, 0.5, 0.05), m.beamMat, west + 0.85, 1.85, -halfD + 0.03);
  add(new THREE.BoxGeometry(0.5, 0.38, 0.05), m.frameArtMat, west + 0.85, 1.85, -halfD + 0.06);
  add(new THREE.SphereGeometry(0.12, 10, 8), m.mat(new THREE.MeshStandardMaterial({ color: 0xf3d36b, roughness: 0.8 })), west + 0.95, 1.92, -halfD + 0.08).scale.z = 0.2;
  add(new THREE.CylinderGeometry(1.05, 1.05, 0.02, 24), m.rugMat, cx - 0.3, 0.012, 1.0).scale.set(1, 1, 0.75);
  // Herbs drying from a beam, like in the living room
  for (let i = 0; i < 3; i++) {
    const hz = -1.4 + i * 0.9;
    add(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 3), m.beamMat, cx + 1.3, height - 0.35, hz);
    add(new THREE.ConeGeometry(0.1, 0.24, 7), m.leafMat, cx + 1.3, height - 0.6, hz).rotation.x = Math.PI;
  }

  // The closed door in the doorway, until the bedroom is bought
  const bedroomDoor = new THREE.Group();
  const doorW = BEDROOM_DOOR.maxZ - BEDROOM_DOOR.minZ;
  const doorZ = (BEDROOM_DOOR.minZ + BEDROOM_DOOR.maxZ) / 2;
  const doorX = (PARTITION_MIN_X + PARTITION_MAX_X) / 2;
  add(new THREE.BoxGeometry(0.08, BEDROOM_DOOR.height, doorW), bedWood, doorX, BEDROOM_DOOR.height / 2, doorZ, bedroomDoor);
  for (const py of [0.55, 1.55]) add(new THREE.BoxGeometry(0.1, 0.5, doorW - 0.3), m.beamMat, doorX, py, doorZ, bedroomDoor);
  add(new THREE.SphereGeometry(0.05, 8, 8), m.glow, PARTITION_MIN_X - 0.06, 1.0, BEDROOM_DOOR.minZ + 0.2, bedroomDoor);

  return { bedroom, bedroomDoor, bedroomLampLocal: new THREE.Vector3(cx - 0.2, height - 0.9, -0.4) };
}
