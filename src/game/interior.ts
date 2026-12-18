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

/** Cabin decor spots, room-local. */
export type CabinSlotId = { [K in keyof typeof SLOT_DATA]: (typeof SLOT_DATA)[K]['area'] extends 'cabin' ? K : never }[keyof typeof SLOT_DATA];
export const CABIN_SLOT_IDS = (Object.keys(SLOT_DATA) as (keyof typeof SLOT_DATA)[]).filter(
  (id) => SLOT_DATA[id].area === 'cabin',
) as CabinSlotId[];

/** Keeps a room-local position inside the walls and out of the furniture. */
export function resolveInteriorCollision(
  x: number,
  z: number,
  radius: number,
  withSideboard = false,
): { x: number; z: number } {
  let px = x;
  let pz = z;
  for (const b of withSideboard ? [...INTERIOR_BOXES, INTERIOR_SIDEBOARD] : INTERIOR_BOXES) {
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
  px = Math.max(-INTERIOR.halfW + radius, Math.min(INTERIOR.halfW - radius, px));
  pz = Math.max(-INTERIOR.halfD + radius, Math.min(INTERIOR.halfD - radius, pz));
  return { x: px, z: pz };
}

export interface InteriorHandles {
  group: THREE.Group;
  slotPositions: Record<CabinSlotId, THREE.Vector3>;
  /** The sideboard (upgrade cabin_shelf); hidden until bought. */
  sideboard: THREE.Group;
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
  add(new THREE.BoxGeometry(0.12, height, halfD * 2), wallMat, halfW + 0.06, height / 2, 0);
  add(new THREE.BoxGeometry(halfW * 2, 0.1, halfD * 2), wallMat, 0, height + 0.05, 0);
  for (const x of [-2.2, 0, 2.2]) add(new THREE.BoxGeometry(0.18, 0.2, halfD * 2), beamMat, x, height - 0.1, 0);

  // Darker wainscot on the lower walls, with a rail on top: the room reads in two tones.
  add(new THREE.BoxGeometry(halfW * 2, 0.9, 0.04), wainscotMat, 0, 0.45, -halfD + 0.02);
  add(new THREE.BoxGeometry(halfW * 2, 0.06, 0.08), beamMat, 0, 0.92, -halfD + 0.04);
  for (const side of [-1, 1]) {
    add(new THREE.BoxGeometry(0.04, 0.9, halfD * 2), wainscotMat, side * (halfW - 0.02), 0.45, 0);
    add(new THREE.BoxGeometry(0.08, 0.06, halfD * 2), beamMat, side * (halfW - 0.04), 0.92, 0);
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
  add(new THREE.BoxGeometry(halfW * 2 + 6, height + 8, halfD * 2 + 16), backdropMat, 0, height / 2, 3);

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

  const slotPositions = {} as Record<CabinSlotId, THREE.Vector3>;
  for (const id of CABIN_SLOT_IDS) {
    const s = SLOT_DATA[id] as { x: number; z: number; y?: number };
    slotPositions[id] = new THREE.Vector3(INTERIOR.x + s.x, INTERIOR.y + (s.y ?? 0) + 0.02, INTERIOR.z + s.z);
  }
  return {
    group,
    slotPositions,
    sideboard,
    fireLightLocal: new THREE.Vector3(0, 0.75, -halfD + 1.0),
    lampLightLocal: new THREE.Vector3(0.2, height - 0.75, -0.6),
  };
}
