/**
 * The hats from the wardrobe, as 3D models. Used on the character's head
 * (playerRig.ts) and for the pictures in the store's Clothes tab
 * (thumbnails.ts). Each hat sits on a head centred at y = 0 (radius ~0.22).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { HatId } from '../data/wardrobe';

/** Materials a hat is painted with: `hat` and `scarf` take the wardrobe dyes. */
export interface HatMaterials {
  hat: THREE.Material;
  scarf: THREE.Material;
  leaf: THREE.Material;
  hair: THREE.Material;
}

function placed(geo: THREE.BufferGeometry, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) {
  const g = geo.clone();
  g.applyMatrix4(
    new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)),
      new THREE.Vector3(sx, sy, sz),
    ),
  );
  return g;
}

/** One group per hat style. */
export function buildHats(m: HatMaterials): Record<HatId, THREE.Group> {
  const tuft = new THREE.SphereGeometry(0.07, 8, 6);
  const pointed = new THREE.Group();
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.05, 14), m.hat);
  hatBrim.position.y = 0.32;
  hatBrim.castShadow = true;
  pointed.add(hatBrim);
  const hatCrown = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.28, 12), m.hat);
  hatCrown.position.set(0, 0.46, -0.02);
  hatCrown.rotation.x = -0.14;
  hatCrown.castShadow = true;
  pointed.add(hatCrown);
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.205, 0.05, 14), m.scarf);
  hatBand.position.y = 0.37;
  pointed.add(hatBand);
  const hatSprig = new THREE.Mesh(
    mergeGeometries([placed(tuft, 0.16, 0.42, 0.06, 0.35, 0.9, 0.25, 0.3, -0.5), placed(tuft, 0.18, 0.4, 0.0, 0.3, 0.8, 0.25, -0.2, -0.8)]),
    m.leaf,
  );
  pointed.add(hatSprig);

  const beanie = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.228, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), m.hat);
  dome.position.y = 0.28;
  dome.scale.y = 1.05;
  dome.castShadow = true;
  beanie.add(dome);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.045, 8, 20), m.hat);
  cuff.rotation.x = Math.PI / 2;
  cuff.position.y = 0.3;
  beanie.add(cuff);
  const pompom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), m.scarf);
  pompom.position.y = 0.53;
  beanie.add(pompom);

  const sunhat = new THREE.Group();
  const wideBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.43, 0.025, 20), m.hat);
  wideBrim.position.y = 0.32;
  wideBrim.castShadow = true;
  sunhat.add(wideBrim);
  const sunCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.215, 0.17, 16), m.hat);
  sunCrown.position.y = 0.41;
  sunCrown.castShadow = true;
  sunhat.add(sunCrown);
  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.212, 0.218, 0.05, 16), m.scarf);
  ribbon.position.y = 0.36;
  sunhat.add(ribbon);

  const flowercrown = new THREE.Group();
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.218, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), m.hair);
  hairCap.position.y = 0.2;
  hairCap.castShadow = true;
  flowercrown.add(hairCap);
  const vine = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.024, 6, 20), m.leaf);
  vine.rotation.x = Math.PI / 2;
  vine.position.y = 0.31;
  flowercrown.add(vine);
  const blossom = new THREE.SphereGeometry(0.042, 8, 6);
  const blossoms: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.2;
    blossoms.push(placed(blossom, Math.sin(a) * 0.205, 0.33, Math.cos(a) * 0.205, 1, 0.7, 1));
  }
  flowercrown.add(new THREE.Mesh(mergeGeometries(blossoms), m.hat));
  const hearts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.2;
    hearts.push(placed(new THREE.SphereGeometry(0.016, 6, 4), Math.sin(a) * 0.225, 0.345, Math.cos(a) * 0.225));
  }
  flowercrown.add(new THREE.Mesh(mergeGeometries(hearts), new THREE.MeshStandardMaterial({ color: 0xf3d36b, roughness: 0.6 })));


  // v0.6.0: beret, bucket hat and mushroom cap
  const beret = new THREE.Group();
  const beretTop = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 8), m.hat);
  beretTop.scale.set(1, 0.32, 1);
  beretTop.position.set(-0.03, 0.34, -0.02);
  beretTop.rotation.z = 0.18;
  beretTop.castShadow = true;
  beret.add(beretTop);
  const beretBand = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 20), m.hat);
  beretBand.rotation.x = Math.PI / 2;
  beretBand.position.y = 0.3;
  beret.add(beretBand);
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.06, 6), m.scarf);
  stalk.position.set(-0.08, 0.42, -0.02);
  beret.add(stalk);

  const bucket = new THREE.Group();
  const bucketCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.225, 0.2, 16), m.hat);
  bucketCrown.position.y = 0.38;
  bucketCrown.castShadow = true;
  bucket.add(bucketCrown);
  const bucketBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.33, 0.08, 18, 1, true), m.hat);
  bucketBrim.position.y = 0.28;
  bucketBrim.castShadow = true;
  bucket.add(bucketBrim);
  const bucketBand = new THREE.Mesh(new THREE.CylinderGeometry(0.218, 0.226, 0.045, 16), m.scarf);
  bucketBand.position.y = 0.31;
  bucket.add(bucketBand);
  const bucketFlower = new THREE.Mesh(
    mergeGeometries([placed(tuft, 0.2, 0.33, 0.1, 0.5, 0.5, 0.3), placed(tuft, 0.22, 0.31, 0.04, 0.35, 0.8, 0.25, 0, -0.6)]),
    m.leaf,
  );
  bucket.add(bucketFlower);

  const mushroom = new THREE.Group();
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.33, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), m.hat);
  cap.scale.y = 0.72;
  cap.position.y = 0.26;
  cap.castShadow = true;
  mushroom.add(cap);
  const gills = new THREE.Mesh(
    new THREE.CylinderGeometry(0.33, 0.33, 0.02, 18),
    new THREE.MeshStandardMaterial({ color: 0xf1e6d2, roughness: 0.9 }),
  );
  gills.position.y = 0.26;
  mushroom.add(gills);
  const spots: THREE.BufferGeometry[] = [];
  const spot = new THREE.SphereGeometry(0.045, 8, 6);
  for (const [a, el] of [[0.3, 0.7], [1.6, 0.5], [2.6, 0.9], [3.7, 0.55], [4.9, 0.8], [5.8, 0.45], [0, 1.35]] as const) {
    const r = 0.33;
    const x = Math.sin(a) * Math.cos(el) * r;
    const z = Math.cos(a) * Math.cos(el) * r;
    const y = 0.26 + Math.sin(el) * r * 0.72;
    spots.push(placed(spot, x, y, z, 1, 0.45, 1));
  }
  mushroom.add(new THREE.Mesh(mergeGeometries(spots), new THREE.MeshStandardMaterial({ color: 0xfaf4e6, roughness: 0.8 })));

  return { pointed, beanie, sunhat, flowercrown, beret, bucket, mushroom };
}
