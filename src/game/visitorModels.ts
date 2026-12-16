import * as THREE from 'three';
import type { VisitorId } from './types';
import { VISITOR_DATA } from '../data/visitors';

/**
 * Small low-poly animal visitors, about knee to hip height, facing +z.
 * The group's `bob` child is the part that hops while they wait.
 */
export function createVisitorMesh(id: VisitorId): THREE.Group {
  const root = new THREE.Group();
  const bob = new THREE.Group();
  bob.name = 'bob';
  root.add(bob);

  const fur = new THREE.MeshStandardMaterial({ color: VISITOR_DATA[id].color, roughness: 0.85 });
  const light = new THREE.MeshStandardMaterial({ color: 0xf6ecdc, roughness: 0.85 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a1d16, roughness: 0.5 });
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    bob.add(m);
    return m;
  };
  const eyes = (y: number, z: number, spread: number, r = 0.03) => {
    add(new THREE.SphereGeometry(r, 6, 6), dark, -spread, y, z);
    add(new THREE.SphereGeometry(r, 6, 6), dark, spread, y, z);
  };

  if (id === 'fox') {
    add(new THREE.SphereGeometry(0.22, 10, 8), fur, 0, 0.3, -0.05, 0.9, 0.85, 1.25);
    add(new THREE.SphereGeometry(0.16, 10, 8), fur, 0, 0.58, 0.18);
    add(new THREE.ConeGeometry(0.07, 0.16, 6), light, 0, 0.54, 0.34, 1, 1, 1).rotation.x = Math.PI / 2;
    add(new THREE.SphereGeometry(0.025, 6, 6), dark, 0, 0.54, 0.42);
    for (const x of [-0.09, 0.09]) add(new THREE.ConeGeometry(0.05, 0.14, 4), fur, x, 0.76, 0.14);
    eyes(0.62, 0.31, 0.06);
    const tail = add(new THREE.ConeGeometry(0.09, 0.42, 7), fur, 0, 0.34, -0.38);
    tail.rotation.x = -1.1;
    add(new THREE.SphereGeometry(0.06, 6, 6), light, 0, 0.42, -0.55);
    for (const [x, z] of [[-0.09, 0.12], [0.09, 0.12], [-0.09, -0.18], [0.09, -0.18]]) {
      add(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 6), dark, x, 0.08, z);
    }
  } else if (id === 'hedgehog') {
    add(new THREE.SphereGeometry(0.2, 10, 8), light, 0, 0.18, 0.05, 1, 0.8, 1.1);
    const spine = new THREE.MeshStandardMaterial({ color: VISITOR_DATA[id].color, roughness: 0.9 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const ring = i % 2 ? 0.14 : 0.2;
      const s = add(new THREE.ConeGeometry(0.045, 0.16, 4), spine, Math.cos(a) * ring, 0.3 + (i % 2) * 0.06, -0.04 + Math.sin(a) * ring * 0.8);
      s.rotation.set(Math.sin(a) * -0.9, 0, Math.cos(a) * -0.9);
    }
    add(new THREE.SphereGeometry(0.22, 10, 8), fur, 0, 0.26, -0.06, 1, 0.75, 1);
    add(new THREE.ConeGeometry(0.08, 0.16, 6), light, 0, 0.2, 0.28).rotation.x = Math.PI / 2;
    add(new THREE.SphereGeometry(0.025, 6, 6), dark, 0, 0.2, 0.36);
    eyes(0.26, 0.24, 0.06, 0.022);
  } else if (id === 'owl') {
    add(new THREE.SphereGeometry(0.24, 12, 10), fur, 0, 0.38, 0, 1, 1.2, 0.95);
    add(new THREE.SphereGeometry(0.17, 10, 8), light, 0, 0.32, 0.1, 1, 1.2, 0.6);
    for (const x of [-0.08, 0.08]) {
      add(new THREE.SphereGeometry(0.07, 10, 8), light, x, 0.56, 0.18);
      add(new THREE.SphereGeometry(0.035, 6, 6), dark, x, 0.56, 0.24);
      add(new THREE.ConeGeometry(0.04, 0.1, 4), fur, x * 1.6, 0.72, 0.02);
    }
    add(new THREE.ConeGeometry(0.025, 0.07, 4), new THREE.MeshStandardMaterial({ color: 0xe6a845 }), 0, 0.5, 0.24).rotation.x = Math.PI;
    for (const x of [-0.22, 0.22]) add(new THREE.SphereGeometry(0.1, 8, 6), fur, x, 0.36, -0.02, 0.4, 1.2, 0.9);
  } else {
    add(new THREE.SphereGeometry(0.2, 10, 8), fur, 0, 0.24, -0.04, 1, 0.95, 1.15);
    add(new THREE.SphereGeometry(0.14, 10, 8), fur, 0, 0.5, 0.12);
    for (const x of [-0.06, 0.06]) {
      const ear = add(new THREE.CapsuleGeometry(0.035, 0.22, 4, 6), fur, x, 0.76, 0.08);
      ear.rotation.z = x * 2;
      add(new THREE.CapsuleGeometry(0.018, 0.16, 4, 6), new THREE.MeshStandardMaterial({ color: 0xf2b8b8 }), x, 0.77, 0.11).rotation.z = x * 2;
    }
    eyes(0.54, 0.24, 0.06, 0.025);
    add(new THREE.SphereGeometry(0.02, 6, 6), new THREE.MeshStandardMaterial({ color: 0xd9898f }), 0, 0.48, 0.26);
    add(new THREE.SphereGeometry(0.07, 8, 6), light, 0, 0.24, -0.26);
  }
  return root;
}
