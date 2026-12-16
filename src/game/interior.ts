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

/** Furniture the player bumps into, room-local. */
export const INTERIOR_BOXES: BoxCollider[] = [
  { minX: -0.8, maxX: 0.8, minZ: -2.8, maxZ: -2.15 }, // fireplace
  { minX: 3.05, maxX: 3.5, minZ: -0.7, maxZ: 0.7 }, // bookshelf
];
export const INTERIOR_CIRCLES: CircleCollider[] = [{ x: -1.5, z: 0.6, radius: 0.48 }]; // table

/** Cabin decor spots, room-local. */
export type CabinSlotId = { [K in keyof typeof SLOT_DATA]: (typeof SLOT_DATA)[K]['area'] extends 'cabin' ? K : never }[keyof typeof SLOT_DATA];
export const CABIN_SLOT_IDS = (Object.keys(SLOT_DATA) as (keyof typeof SLOT_DATA)[]).filter(
  (id) => SLOT_DATA[id].area === 'cabin',
) as CabinSlotId[];

/** Keeps a room-local position inside the walls and out of the furniture. */
export function resolveInteriorCollision(x: number, z: number, radius: number): { x: number; z: number } {
  let px = x;
  let pz = z;
  for (const b of INTERIOR_BOXES) {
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

  const floorMat = mat(new THREE.MeshStandardMaterial({ color: 0xc89a6e, map: textures.woodAlbedo, roughness: 0.8 }));
  const wallMat = mat(new THREE.MeshStandardMaterial({ color: 0xe2c49c, map: textures.woodAlbedo, roughness: 0.85 }));
  const beamMat = mat(new THREE.MeshStandardMaterial({ color: 0x5c3a2b, roughness: 0.8 }));
  const stoneMat = mat(new THREE.MeshStandardMaterial({ color: 0x8a8278, bumpMap: textures.stoneBump, bumpScale: 0.04, roughness: 0.9 }));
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

  // Front door on the west wall
  add(new THREE.BoxGeometry(0.08, 2.1, 1.1), beamMat, -halfW + 0.02, 1.05, INTERIOR_DOOR.z);
  add(new THREE.SphereGeometry(0.05, 8, 8), glow, -halfW + 0.1, 1.0, INTERIOR_DOOR.z + 0.38);

  // Stone fireplace with embers
  add(new THREE.BoxGeometry(1.6, 1.4, 0.6), stoneMat, 0, 0.7, -halfD + 0.3);
  add(new THREE.BoxGeometry(1.0, 2.2, 0.4), stoneMat, 0, 2.5, -halfD + 0.2);
  add(new THREE.BoxGeometry(0.8, 0.55, 0.1), mat(new THREE.MeshStandardMaterial({ color: 0x1d130e })), 0, 0.5, -halfD + 0.56);
  add(new THREE.BoxGeometry(0.6, 0.18, 0.1), glow, 0, 0.32, -halfD + 0.58);
  add(new THREE.BoxGeometry(1.8, 0.1, 0.5), beamMat, 0, 1.45, -halfD + 0.32);

  // Window with golden light on the back wall
  add(new THREE.BoxGeometry(1.2, 1.0, 0.05), windowGlow, 2.2, 1.9, -halfD + 0.02);
  add(new THREE.BoxGeometry(1.36, 0.1, 0.16), beamMat, 2.2, 1.35, -halfD + 0.08);
  add(new THREE.BoxGeometry(0.06, 1.0, 0.08), beamMat, 2.2, 1.9, -halfD + 0.05);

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

  const slotPositions = {} as Record<CabinSlotId, THREE.Vector3>;
  for (const id of CABIN_SLOT_IDS) {
    const s = SLOT_DATA[id] as { x: number; z: number };
    slotPositions[id] = new THREE.Vector3(INTERIOR.x + s.x, INTERIOR.y + 0.02, INTERIOR.z + s.z);
  }
  return { group, slotPositions };
}
