/**
 * The main character's model: a woodland herbalist with a face, arms and a
 * backpack, built from simple shapes. Faces +z in its own space, feet at y = 0.
 * applyPlayerPose() moves it into a pose from playerAnim.ts.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { ProceduralTextureSet } from './textures';
import type { ArmPose, PlayerPose } from './playerAnim';
import { DYE_DATA, HAT_IDS, type HatId, type Outfit } from '../data/wardrobe';

interface ArmRig {
  shoulder: THREE.Group;
  forearm: THREE.Group;
  hand: THREE.Group;
  /** +1 for the left arm (at +x), -1 for the right arm. */
  side: 1 | -1;
}

export interface PlayerRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  head: THREE.Group;
  torso: THREE.Mesh;
  leftBoot: THREE.Mesh;
  rightBoot: THREE.Mesh;
  armL: ArmRig;
  armR: ArmRig;
  scarf: THREE.Group;
  scarfTails: THREE.Group[];
  face: {
    eyes: THREE.Mesh[];
    happyEyes: THREE.Mesh[];
    smile: THREE.Mesh;
    mouthO: THREE.Mesh;
    blushMat: THREE.MeshStandardMaterial;
  };
  lantern: THREE.Group;
  lanternMat: THREE.MeshStandardMaterial;
  lanternLight: THREE.PointLight;
  /** Cup held during the drink animation; hidden otherwise. */
  teacup: THREE.Group;
  teacupLiquid: THREE.MeshStandardMaterial;
  basket: THREE.Group;
  wateringCan: THREE.Group;
  /** Tip of the watering can's spout, for the water drops. */
  canSpout: THREE.Object3D;
  umbrella: THREE.Group;
  /** One group per hat style; only the worn one is shown. */
  hats: Record<HatId, THREE.Group>;
  /** Materials the wardrobe dyes. */
  dyeable: { hat: THREE.MeshStandardMaterial; scarf: THREE.MeshStandardMaterial; cloak: THREE.MeshStandardMaterial; sweater: THREE.MeshStandardMaterial };
}

const BOOT_REST = { x: 0.14, y: 0.09, z: 0.02 };
const SHOULDER = { x: 0.25, y: 0.86 };
const UPPER_ARM = 0.2;
const FOREARM = 0.19;

function mat(color: number, roughness = 0.85, extra: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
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

function buildArm(side: 1 | -1, sleeveMat: THREE.Material, mittenMat: THREE.Material): ArmRig {
  const shoulder = new THREE.Group();
  shoulder.rotation.order = 'YXZ';
  shoulder.position.set(side * SHOULDER.x, SHOULDER.y, 0);

  const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, UPPER_ARM + 0.04, 8), sleeveMat);
  upper.position.y = -UPPER_ARM / 2;
  upper.castShadow = true;
  shoulder.add(upper);
  // Round shoulder cap so the arm blends into the sweater.
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 6), sleeveMat);
  shoulder.add(cap);

  const forearm = new THREE.Group();
  forearm.position.y = -UPPER_ARM;
  shoulder.add(forearm);
  const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.046, FOREARM + 0.03, 8), sleeveMat);
  lower.position.y = -FOREARM / 2;
  lower.castShadow = true;
  forearm.add(lower);

  const hand = new THREE.Group();
  hand.position.y = -FOREARM;
  forearm.add(hand);
  const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), mittenMat);
  mitten.scale.set(1, 1.05, 0.9);
  hand.add(mitten);

  return { shoulder, forearm, hand, side };
}

export function createPlayerRig(textures: ProceduralTextureSet): PlayerRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const bootMat = mat(0x4b3123, 0.85, { metalness: 0.05 });
  const cloakMat = mat(0x5c7a62, 0.88);
  const sweaterMat = mat(0xc99a5b, 0.9);
  const scarfMat = mat(0xc96444);
  const skinMat = mat(0xf1c7a5, 0.72);
  const hatMat = mat(0x744734, 0.9);
  const hairMat = mat(0x5a3a26, 0.9);
  const darkMat = mat(0x2b1d16, 0.5);
  const mittenMat = mat(0x8a5a3c, 0.9);
  const leafMat = mat(0x6f9a4f, 0.8);
  const blushMat = mat(0xe8857a, 0.8, { transparent: true, opacity: 0.3, depthWrite: false });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xe9b85b,
    emissive: 0xffa63d,
    emissiveIntensity: 0.4,
    roughness: 0.25,
    metalness: 0.7,
  });

  // Contact shadow disc
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 20),
    new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, opacity: 0.45, depthWrite: false }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  root.add(shadowDisc);

  // Boots, rounded at the toe
  const bootGeo = mergeGeometries([
    new THREE.BoxGeometry(0.16, 0.18, 0.2),
    placed(new THREE.SphereGeometry(0.08, 8, 6), 0, -0.02, 0.09, 1, 0.9, 1),
  ]);
  const leftBoot = new THREE.Mesh(bootGeo, bootMat);
  leftBoot.position.set(BOOT_REST.x, BOOT_REST.y, BOOT_REST.z);
  leftBoot.castShadow = true;
  bodyGroup.add(leftBoot);
  const rightBoot = new THREE.Mesh(bootGeo, bootMat);
  rightBoot.position.set(-BOOT_REST.x, BOOT_REST.y, BOOT_REST.z);
  rightBoot.castShadow = true;
  bodyGroup.add(rightBoot);

  // Cloak skirt
  const cloakPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.24, 0.56),
    new THREE.Vector2(0.0, 0.56),
  ];
  const cloak = new THREE.Mesh(new THREE.LatheGeometry(cloakPoints, 14), cloakMat);
  cloak.position.y = 0.16;
  cloak.castShadow = true;
  bodyGroup.add(cloak);

  // Sweater torso (scaled a touch for breathing)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.34, 12), sweaterMat);
  torso.geometry.translate(0, 0.17, 0);
  torso.position.y = 0.55;
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Scarf: a ring round the neck and two ends hanging down the back
  const scarf = new THREE.Group();
  scarf.position.y = 0.91;
  bodyGroup.add(scarf);
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 8, 16), scarfMat);
  scarfRing.rotation.x = Math.PI / 2;
  scarf.add(scarfRing);
  const scarfTails: THREE.Group[] = [];
  const tailGeo = new THREE.BoxGeometry(0.075, 0.24, 0.03);
  tailGeo.translate(0, -0.12, 0);
  for (const [x, len] of [
    [0.05, 1],
    [-0.04, 0.82],
  ] as const) {
    const pivot = new THREE.Group();
    pivot.position.set(x, -0.01, -0.19);
    const tail = new THREE.Mesh(tailGeo, scarfMat);
    tail.scale.y = len;
    pivot.add(tail);
    scarf.add(pivot);
    scarfTails.push(pivot);
  }

  // Head: turns and nods from the neck
  const head = new THREE.Group();
  head.position.y = 0.9;
  bodyGroup.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), skinMat);
  skull.position.y = 0.19;
  skull.castShadow = true;
  head.add(skull);

  const face = new THREE.Group();
  face.position.y = 0.19;
  head.add(face);
  const eyeGeo = new THREE.SphereGeometry(0.03, 10, 8);
  const happyGeo = new THREE.TorusGeometry(0.026, 0.009, 6, 10, Math.PI);
  const eyes: THREE.Mesh[] = [];
  const happyEyes: THREE.Mesh[] = [];
  for (const side of [1, -1]) {
    const eye = new THREE.Mesh(eyeGeo, darkMat);
    eye.position.set(side * 0.075, 0.015, 0.188);
    eye.scale.set(0.9, 1.25, 0.5);
    face.add(eye);
    eyes.push(eye);
    // A small white shine in each eye
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 4), mat(0xffffff, 0.3));
    shine.position.set(0.012, 0.014, 0.022);
    eye.add(shine);
    const happy = new THREE.Mesh(happyGeo, darkMat);
    happy.position.set(side * 0.075, 0.005, 0.19);
    happy.visible = false;
    face.add(happy);
    happyEyes.push(happy);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 6), blushMat);
    cheek.position.set(side * 0.12, -0.045, 0.165);
    cheek.scale.set(1, 0.7, 0.35);
    face.add(cheek);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), mat(0xe9b494, 0.7));
  nose.position.set(0, -0.015, 0.205);
  face.add(nose);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 6, 10, Math.PI), darkMat);
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.06, 0.2);
  face.add(smile);
  const mouthO = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), mat(0x6b2f2a, 0.6));
  mouthO.position.set(0, -0.075, 0.192);
  mouthO.scale.set(0.9, 1.15, 0.4);
  mouthO.visible = false;
  face.add(mouthO);

  // Hair peeking out under the hat
  const tuft = new THREE.SphereGeometry(0.07, 8, 6);
  const hair = new THREE.Mesh(
    mergeGeometries([
      placed(tuft, -0.1, 0.28, 0.14, 1, 0.55, 0.6, 0, 0.4),
      placed(tuft, 0.0, 0.29, 0.16, 1.1, 0.5, 0.55),
      placed(tuft, 0.1, 0.28, 0.14, 1, 0.55, 0.6, 0, -0.4),
      placed(tuft, 0.19, 0.2, 0.0, 0.5, 1.1, 0.9),
      placed(tuft, -0.19, 0.2, 0.0, 0.5, 1.1, 0.9),
      placed(tuft, 0, 0.22, -0.15, 1.9, 1.1, 0.8),
    ]),
    hairMat,
  );
  head.add(hair);

  // Hats: one group per style, the wardrobe shows one of them.
  const pointed = new THREE.Group();
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.05, 14), hatMat);
  hatBrim.position.y = 0.32;
  hatBrim.castShadow = true;
  pointed.add(hatBrim);
  const hatCrown = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.28, 12), hatMat);
  hatCrown.position.set(0, 0.46, -0.02);
  hatCrown.rotation.x = -0.14;
  hatCrown.castShadow = true;
  pointed.add(hatCrown);
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.205, 0.05, 14), scarfMat);
  hatBand.position.y = 0.37;
  pointed.add(hatBand);
  const hatSprig = new THREE.Mesh(
    mergeGeometries([placed(tuft, 0.16, 0.42, 0.06, 0.35, 0.9, 0.25, 0.3, -0.5), placed(tuft, 0.18, 0.4, 0.0, 0.3, 0.8, 0.25, -0.2, -0.8)]),
    leafMat,
  );
  pointed.add(hatSprig);

  const beanie = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.228, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), hatMat);
  dome.position.y = 0.28;
  dome.scale.y = 1.05;
  dome.castShadow = true;
  beanie.add(dome);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.045, 8, 20), hatMat);
  cuff.rotation.x = Math.PI / 2;
  cuff.position.y = 0.3;
  beanie.add(cuff);
  const pompom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), scarfMat);
  pompom.position.y = 0.53;
  beanie.add(pompom);

  const sunhat = new THREE.Group();
  const wideBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.43, 0.025, 20), hatMat);
  wideBrim.position.y = 0.32;
  wideBrim.castShadow = true;
  sunhat.add(wideBrim);
  const sunCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.215, 0.17, 16), hatMat);
  sunCrown.position.y = 0.41;
  sunCrown.castShadow = true;
  sunhat.add(sunCrown);
  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.212, 0.218, 0.05, 16), scarfMat);
  ribbon.position.y = 0.36;
  sunhat.add(ribbon);

  const flowercrown = new THREE.Group();
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.218, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), hairMat);
  hairCap.position.y = 0.2;
  hairCap.castShadow = true;
  flowercrown.add(hairCap);
  const vine = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.024, 6, 20), leafMat);
  vine.rotation.x = Math.PI / 2;
  vine.position.y = 0.31;
  flowercrown.add(vine);
  const blossom = new THREE.SphereGeometry(0.042, 8, 6);
  const blossoms: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.2;
    blossoms.push(placed(blossom, Math.sin(a) * 0.205, 0.33, Math.cos(a) * 0.205, 1, 0.7, 1));
  }
  flowercrown.add(new THREE.Mesh(mergeGeometries(blossoms), hatMat));
  const hearts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.2;
    hearts.push(placed(new THREE.SphereGeometry(0.016, 6, 4), Math.sin(a) * 0.225, 0.345, Math.cos(a) * 0.225));
  }
  flowercrown.add(new THREE.Mesh(mergeGeometries(hearts), mat(0xf3d36b, 0.6)));

  const hats: Record<HatId, THREE.Group> = { pointed, beanie, sunhat, flowercrown };
  for (const id of HAT_IDS) {
    hats[id].visible = id === 'pointed';
    head.add(hats[id]);
  }

  // Backpack on the back, with herbs poking out and the lantern at its side
  const pack = new THREE.Mesh(
    mergeGeometries([new THREE.BoxGeometry(0.3, 0.32, 0.14), placed(new THREE.BoxGeometry(0.2, 0.12, 0.05), 0, -0.06, -0.09)]),
    bootMat,
  );
  pack.position.set(0, 0.7, -0.27);
  pack.castShadow = true;
  bodyGroup.add(pack);
  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.11, 0.16), hatMat);
  flap.position.set(0, 0.83, -0.27);
  bodyGroup.add(flap);
  const straps = new THREE.Mesh(
    mergeGeometries([
      placed(new THREE.BoxGeometry(0.04, 0.3, 0.02), 0.1, 0.72, 0.205, 1, 1, 1, -0.1),
      placed(new THREE.BoxGeometry(0.04, 0.3, 0.02), -0.1, 0.72, 0.205, 1, 1, 1, -0.1),
    ]),
    bootMat,
  );
  bodyGroup.add(straps);
  const sprigs = new THREE.Mesh(
    mergeGeometries([
      placed(tuft, 0.07, 0.94, -0.27, 0.35, 1.2, 0.3, 0, -0.3),
      placed(tuft, -0.05, 0.96, -0.29, 0.3, 1.4, 0.3, 0, 0.25),
      placed(tuft, 0.0, 0.92, -0.24, 0.35, 0.9, 0.3, 0.3, 0),
    ]),
    leafMat,
  );
  bodyGroup.add(sprigs);

  const lantern = new THREE.Group();
  lantern.position.set(0.19, 0.6, -0.3);
  bodyGroup.add(lantern);
  const lanternBody = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.11, 8), lanternMat);
  lanternBody.position.y = -0.07;
  lantern.add(lanternBody);
  const lanternTop = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.05, 8), darkMat);
  lanternTop.position.y = -0.0;
  lantern.add(lanternTop);
  const lanternLight = new THREE.PointLight(0xffb45c, 0, 5, 1.6);
  lanternLight.position.y = -0.07;
  lantern.add(lanternLight);

  // Arms
  const armL = buildArm(1, sweaterMat, mittenMat);
  const armR = buildArm(-1, sweaterMat, mittenMat);
  bodyGroup.add(armL.shoulder, armR.shoulder);

  // ---- Things held in the hands (hidden until used) ----------------------
  // Teacup (right hand)
  const teacup = new THREE.Group();
  const cupMat = mat(0xf4ead8, 0.55);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.1, 12), cupMat);
  teacup.add(cup);
  const teacupLiquid = mat(0xd8a14a, 0.3);
  const liquid = new THREE.Mesh(new THREE.CircleGeometry(0.066, 12), teacupLiquid);
  liquid.rotation.x = -Math.PI / 2;
  liquid.position.y = 0.04;
  teacup.add(liquid);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.01, 6, 10), cupMat);
  handle.position.set(0.085, 0, 0);
  teacup.add(handle);
  teacup.scale.setScalar(1.2);
  teacup.position.set(0, 0.03, 0.06);
  teacup.visible = false;
  armR.hand.add(teacup);

  // Wicker basket with herbs (left hand)
  const basket = new THREE.Group();
  const wicker = mat(0xb58a4f, 0.9);
  const basketBody = new THREE.Mesh(
    mergeGeometries([
      placed(new THREE.CylinderGeometry(0.12, 0.09, 0.11, 10), 0, -0.17, 0),
      placed(new THREE.TorusGeometry(0.11, 0.01, 5, 12, Math.PI), 0, -0.12, 0, 1, 1.05, 1),
    ]),
    wicker,
  );
  basket.add(basketBody);
  const basketHerbs = new THREE.Mesh(
    mergeGeometries([placed(tuft, 0.04, -0.1, 0.02, 0.6, 0.5, 0.6), placed(tuft, -0.04, -0.1, -0.02, 0.6, 0.45, 0.6)]),
    leafMat,
  );
  basket.add(basketHerbs);
  basket.position.z = 0.02;
  basket.visible = false;
  armL.hand.add(basket);

  // Watering can (right hand)
  const wateringCan = new THREE.Group();
  const canMat = mat(0x6f9aa3, 0.45, { metalness: 0.45 });
  const canBody = new THREE.Mesh(
    mergeGeometries([
      placed(new THREE.CylinderGeometry(0.085, 0.09, 0.15, 12), 0, -0.1, 0.06),
      placed(new THREE.CylinderGeometry(0.012, 0.02, 0.2, 6), 0, -0.07, 0.19, 1, 1, 1, 0.95),
      placed(new THREE.TorusGeometry(0.06, 0.012, 5, 10, Math.PI), 0, -0.02, 0.06, 1, 1, 1, 0, 0),
    ]),
    canMat,
  );
  wateringCan.add(canBody);
  const canSpout = new THREE.Object3D();
  canSpout.position.set(0, -0.0, 0.27);
  wateringCan.add(canSpout);
  wateringCan.visible = false;
  armR.hand.add(wateringCan);

  // Umbrella (left hand)
  const umbrella = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.62, 6), darkMat);
  stick.position.y = 0.26;
  umbrella.add(stick);
  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(0.62, 0.24, 10, 1, true),
    mat(0xd99a3d, 0.75, { side: THREE.DoubleSide }),
  );
  canopy.position.y = 0.6;
  canopy.castShadow = true;
  umbrella.add(canopy);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), darkMat);
  knob.position.y = 0.73;
  umbrella.add(knob);
  // Lean the canopy over the head, which is in towards the middle.
  umbrella.rotation.z = 0.12;
  umbrella.position.x = -0.04;
  umbrella.visible = false;
  armL.hand.add(umbrella);

  return {
    root,
    bodyGroup,
    head,
    torso,
    leftBoot,
    rightBoot,
    armL,
    armR,
    scarf,
    scarfTails,
    face: { eyes, happyEyes, smile, mouthO, blushMat },
    lantern,
    lanternMat,
    lanternLight,
    teacup,
    teacupLiquid,
    basket,
    wateringCan,
    canSpout,
    umbrella,
    hats,
    dyeable: { hat: hatMat, scarf: scarfMat, cloak: cloakMat, sweater: sweaterMat },
  };
}

/** Dresses the character: shows the worn hat and dyes each piece. */
export function applyPlayerOutfit(rig: PlayerRig, outfit: Outfit): void {
  for (const id of HAT_IDS) rig.hats[id].visible = id === outfit.hat;
  for (const part of Object.keys(rig.dyeable) as (keyof PlayerRig['dyeable'])[]) {
    rig.dyeable[part].color.set(DYE_DATA[outfit.colors[part]].hex);
  }
}

const _q = new THREE.Quaternion();

function applyArm(arm: ArmRig, pose: ArmPose): void {
  const s = arm.side;
  arm.shoulder.rotation.set(pose.pitch, -s * pose.inward, s * pose.spread);
  arm.forearm.rotation.x = pose.elbow;
  // Keep held things upright relative to the body, whatever the arm does.
  _q.copy(arm.shoulder.quaternion).multiply(arm.forearm.quaternion).invert();
  arm.hand.quaternion.copy(_q);
}

/** Puts the rig in a pose. squash stretches the body on hops and landings. */
export function applyPlayerPose(rig: PlayerRig, pose: PlayerPose, squashX = 1, squashY = 1): void {
  const body = rig.bodyGroup;
  body.position.y = pose.bodyY;
  body.rotation.set(pose.lean, 0, pose.roll);
  body.scale.set(squashX, squashY, squashX);
  rig.torso.scale.set(1, pose.breathe, 1);

  rig.head.rotation.set(pose.headPitch, pose.headYaw, 0);

  // Boots stay on the ground when the body crouches.
  rig.leftBoot.rotation.x = pose.bootL.pitch;
  rig.leftBoot.position.set(BOOT_REST.x, BOOT_REST.y + pose.bootL.y - pose.bodyY, BOOT_REST.z + pose.bootL.z);
  rig.rightBoot.rotation.x = pose.bootR.pitch;
  rig.rightBoot.position.set(-BOOT_REST.x, BOOT_REST.y + pose.bootR.y - pose.bodyY, BOOT_REST.z + pose.bootR.z);

  applyArm(rig.armL, pose.armL);
  applyArm(rig.armR, pose.armR);

  rig.scarf.scale.setScalar(pose.scarfScale);
  rig.scarfTails[0].rotation.x = pose.scarfSwing;
  rig.scarfTails[1].rotation.x = pose.scarfSwing * 0.8 + 0.05;
  rig.lantern.rotation.x = pose.scarfSwing * 0.5;

  // Face
  const open = pose.eyes === 'open';
  for (const eye of rig.face.eyes) {
    eye.visible = pose.eyes !== 'happy';
    eye.scale.y = pose.eyes === 'closed' ? 0.18 : 1.25 * Math.max(0.12, pose.eyeOpen);
    (eye.children[0] as THREE.Object3D).visible = open && pose.eyeOpen > 0.6;
  }
  for (const eye of rig.face.happyEyes) eye.visible = pose.eyes === 'happy';
  rig.face.smile.visible = pose.mouth !== 'o';
  rig.face.smile.scale.setScalar(pose.mouth === 'grin' ? 1.35 : 1);
  rig.face.mouthO.visible = pose.mouth === 'o';
  rig.face.blushMat.opacity = 0.15 + 0.6 * pose.blush;

  // Items
  rig.teacup.visible = pose.items.cup;
  rig.teacup.rotation.x = -pose.items.cupTip * 0.7;
  // In front of the mouth, not the cheek, when lifted.
  rig.teacup.position.x = 0.1 * pose.items.cupTip;
  rig.basket.visible = pose.items.basket;
  rig.wateringCan.visible = pose.items.can;
  rig.wateringCan.rotation.x = pose.items.canTip * 0.6;
  rig.umbrella.visible = pose.items.umbrella;

  rig.lanternMat.emissiveIntensity = 0.35 + 1.4 * pose.lanternGlow;
  rig.lanternLight.intensity = 1.3 * pose.lanternGlow;
}
