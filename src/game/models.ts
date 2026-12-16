import * as THREE from 'three';
import type { ArtifactId, HerbId } from './types';
import type { ProceduralTextureSet } from './textures';

export interface PlayerRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftBoot: THREE.Mesh;
  rightBoot: THREE.Mesh;
  lanternCharm: THREE.Mesh;
  /** Cup held during the drink animation; hidden otherwise. */
  teacup: THREE.Group;
  teacupLiquid: THREE.MeshStandardMaterial;
}

/**
 * 7-part composite stylized woodland traveler grounded at bottom-center (y = 0).
 */
export function createPlayerRig(textures: ProceduralTextureSet): PlayerRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const bootMat = new THREE.MeshStandardMaterial({ color: 0x4b3123, roughness: 0.85, metalness: 0.05 });
  const cloakMat = new THREE.MeshStandardMaterial({ color: 0x5c7a62, roughness: 0.88, metalness: 0.0 });
  const sweaterMat = new THREE.MeshStandardMaterial({ color: 0xdfbe8f, roughness: 0.9, metalness: 0.0 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0xc96444, roughness: 0.85, metalness: 0.0 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c7a5, roughness: 0.72, metalness: 0.0 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x744734, roughness: 0.9, metalness: 0.0 });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe9b85b,
    emissive: 0xffa63d,
    emissiveIntensity: 0.85,
    roughness: 0.25,
    metalness: 0.7,
  });

  // Contact shadow disc
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 20),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  root.add(shadowDisc);

  // 1-2. Boots
  const bootGeo = new THREE.BoxGeometry(0.16, 0.18, 0.24);
  const leftBoot = new THREE.Mesh(bootGeo, bootMat);
  leftBoot.position.set(-0.14, 0.09, 0.02);
  leftBoot.castShadow = true;
  bodyGroup.add(leftBoot);

  const rightBoot = new THREE.Mesh(bootGeo, bootMat);
  rightBoot.position.set(0.14, 0.09, 0.02);
  rightBoot.castShadow = true;
  bodyGroup.add(rightBoot);

  // 3. Cloak skirt (Lathe silhouette)
  const cloakPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.24, 0.56),
    new THREE.Vector2(0.0, 0.56),
  ];
  const cloak = new THREE.Mesh(new THREE.LatheGeometry(cloakPoints, 12), cloakMat);
  cloak.position.y = 0.16;
  cloak.castShadow = true;
  bodyGroup.add(cloak);

  // 4. Sweater torso + collar scarf
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.34, 12), sweaterMat);
  torso.position.y = 0.72;
  torso.castShadow = true;
  bodyGroup.add(torso);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 8, 16), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.91;
  bodyGroup.add(scarf);

  // 5. Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), skinMat);
  head.position.y = 1.09;
  head.castShadow = true;
  bodyGroup.add(head);

  // 6. Woodland knit cap with brim
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.05, 14), hatMat);
  hatBrim.position.y = 1.22;
  bodyGroup.add(hatBrim);

  const hatCrown = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.28, 12), hatMat);
  hatCrown.position.set(0, 1.36, -0.02);
  hatCrown.rotation.x = -0.14;
  hatCrown.castShadow = true;
  bodyGroup.add(hatCrown);

  // 7. Leather satchel + warm hip lantern charm
  const satchel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.26), bootMat);
  satchel.position.set(-0.24, 0.64, -0.04);
  satchel.rotation.z = 0.1;
  bodyGroup.add(satchel);

  const lanternCharm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.12, 8), brassMat);
  lanternCharm.position.set(0.24, 0.62, 0.08);
  bodyGroup.add(lanternCharm);

  // 8. Teacup for the drink animation (hidden until the player brews)
  const teacup = new THREE.Group();
  const cupMat = new THREE.MeshStandardMaterial({ color: 0xf4ead8, roughness: 0.55, metalness: 0.0 });
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.1, 12), cupMat);
  teacup.add(cup);
  const teacupLiquid = new THREE.MeshStandardMaterial({ color: 0xd8a14a, roughness: 0.3, metalness: 0.0 });
  const liquid = new THREE.Mesh(new THREE.CircleGeometry(0.066, 12), teacupLiquid);
  liquid.rotation.x = -Math.PI / 2;
  liquid.position.y = 0.04;
  teacup.add(liquid);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.01, 6, 10), cupMat);
  handle.position.set(0.085, 0, 0);
  teacup.add(handle);
  teacup.scale.setScalar(1.4);
  teacup.visible = false;
  bodyGroup.add(teacup);

  return { root, bodyGroup, leftBoot, rightBoot, lanternCharm, teacup, teacupLiquid };
}

export interface CabinResult {
  group: THREE.Group;
  porchLight: THREE.PointLight;
  kettlePos: THREE.Vector3;
  windowBenchPos: THREE.Vector3;
  porchSlotPositions: Record<'porch_left' | 'porch_center' | 'porch_right', THREE.Vector3>;
  chimneyTop: THREE.Vector3;
}

/**
 * Composite 14-part Woodland Cabin & Sunlit Porch centered at (0, 0, -8.5).
 */
export function createCabinGroup(textures: ProceduralTextureSet): CabinResult {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x867f76,
    bumpMap: textures.stoneBump,
    bumpScale: 0.04,
    roughness: 0.92,
    metalness: 0.04,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.woodAlbedo,
    bumpMap: textures.woodBump,
    bumpScale: 0.03,
    roughness: 0.72,
    metalness: 0.04,
  });
  const darkBeamMat = new THREE.MeshStandardMaterial({
    color: 0x4b3222,
    roughness: 0.78,
    metalness: 0.05,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.roofAlbedo,
    roughness: 0.85,
    metalness: 0.04,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x5c3a2b,
    roughness: 0.85,
    metalness: 0.05,
  });
  const windowGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd58f,
    emissive: 0xffa842,
    emissiveIntensity: 1.45,
    roughness: 0.2,
    metalness: 0.1,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xc97448,
    roughness: 0.24,
    metalness: 0.82,
  });

  // 1. Stone foundation plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.45, 6.4), stoneMat);
  plinth.position.set(0, 0.2, -8.5);
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  // 2. Main timber cabin body
  const cabinBody = new THREE.Mesh(new THREE.BoxGeometry(8.1, 3.1, 6.0), timberMat);
  cabinBody.position.set(0, 1.95, -8.5);
  cabinBody.castShadow = true;
  cabinBody.receiveShadow = true;
  group.add(cabinBody);

  // 3. Corner vertical beams
  const beamGeo = new THREE.BoxGeometry(0.28, 3.25, 0.28);
  const corners: [number, number][] = [
    [-4.02, -5.52],
    [4.02, -5.52],
    [-4.02, -11.48],
    [4.02, -11.48],
  ];
  for (const [cx, cz] of corners) {
    const beam = new THREE.Mesh(beamGeo, darkBeamMat);
    beam.position.set(cx, 1.98, cz);
    beam.castShadow = true;
    group.add(beam);
  }

  // 4. Extruded beveled gable roof + timber ridge cap
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-4.85, 0);
  roofShape.lineTo(0, 2.55);
  roofShape.lineTo(4.85, 0);
  roofShape.lineTo(4.45, -0.22);
  roofShape.lineTo(0, 2.08);
  roofShape.lineTo(-4.45, -0.22);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 9.6,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  roofGeo.translate(0, 0, -4.8);
  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.position.set(0, 3.42, -7.2);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  group.add(roofMesh);

  const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 9.8), darkBeamMat);
  ridgeBeam.position.set(0, 5.95, -7.2);
  group.add(ridgeBeam);

  // Gable triangle infill front & back
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-4.05, 0);
  gableShape.lineTo(0, 2.15);
  gableShape.lineTo(4.05, 0);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 5.95, bevelEnabled: false });
  gableGeo.translate(0, 0, -2.975);
  const gableMesh = new THREE.Mesh(gableGeo, timberMat);
  gableMesh.position.set(0, 3.45, -8.5);
  gableMesh.castShadow = true;
  group.add(gableMesh);

  // Round glowing attic gable window
  const atticFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.14, 16), darkBeamMat);
  atticFrame.rotation.x = Math.PI / 2;
  atticFrame.position.set(0, 4.35, -5.5);
  group.add(atticFrame);

  const atticGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 16), windowGlowMat);
  atticGlass.rotation.x = Math.PI / 2;
  atticGlass.position.set(0, 4.35, -5.49);
  group.add(atticGlass);

  const atticCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.84, 0.19), darkBeamMat);
  atticCrossV.position.set(0, 4.35, -5.48);
  const atticCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.06, 0.19), darkBeamMat);
  atticCrossH.position.set(0, 4.35, -5.48);
  group.add(atticCrossV, atticCrossH);

  // 5. Stone chimney on east roof slope
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.15, 3.4, 1.15), stoneMat);
  chimney.position.set(2.85, 4.4, -9.3);
  chimney.castShadow = true;
  group.add(chimney);

  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.2, 1.38), darkBeamMat);
  chimneyCap.position.set(2.85, 6.15, -9.3);
  group.add(chimneyCap);

  // 6. Front door & glowing cozy windows
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.25, 0.16), darkBeamMat);
  doorFrame.position.set(0, 1.46, -5.46);
  group.add(doorFrame);

  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.1, 0.18), trimMat);
  doorLeaf.position.set(0, 1.44, -5.44);
  group.add(doorLeaf);

  const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), copperMat);
  doorKnob.position.set(0.42, 1.4, -5.32);
  group.add(doorKnob);

  // Stacked firewood stack tucked neatly on the right porch wall
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3 - (row % 2); col++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.095, 0.56, 7), darkBeamMat);
      log.rotation.x = Math.PI / 2;
      log.position.set(1.08 + col * 0.19 + (row % 2) * 0.09, 0.44 + row * 0.15, -5.22);
      log.castShadow = true;
      group.add(log);
    }
  }

  // Front porch glowing window (right side) & east side cozy reading window
  const createWindow = (w: number, h: number) => {
    const wg = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.14), darkBeamMat);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.16), windowGlowMat);
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, 0.19), darkBeamMat);
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, 0.19), darkBeamMat);
    wg.add(frame, glass, mullionV, mullionH);
    return wg;
  };

  const frontWin = createWindow(1.2, 1.05);
  frontWin.position.set(2.2, 1.9, -5.46);
  group.add(frontWin);

  // Cozy front window flower box
  const flowerBox = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.22, 0.28), darkBeamMat);
  flowerBox.position.set(2.2, 1.24, -5.32);
  group.add(flowerBox);
  const blossomColors = [0xf08c65, 0xf7cf60, 0xe87b6b, 0xf7cf60, 0xf08c65];
  for (let i = -2; i <= 2; i++) {
    const bloom = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 6, 6),
      new THREE.MeshStandardMaterial({ color: blossomColors[i + 2], roughness: 0.65 }),
    );
    bloom.position.set(2.2 + i * 0.24, 1.4, -5.3);
    group.add(bloom);
  }

  const sideWin = createWindow(1.3, 1.05);
  sideWin.rotation.y = Math.PI / 2;
  sideWin.position.set(4.06, 1.9, -8.3);
  group.add(sideWin);

  // Wooden window bench on east side
  const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 1.75), timberMat);
  benchSeat.position.set(4.55, 0.56, -8.3);
  benchSeat.castShadow = true;
  group.add(benchSeat);
  for (const bz of [-8.95, -7.65]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.52, 0.14), darkBeamMat);
    leg.position.set(4.55, 0.26, bz);
    group.add(leg);
  }

  // 7. Sunlit Porch Deck + Steps + Railings + Rug
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.34, 3.1), timberMat);
  porchDeck.position.set(0, 0.17, -3.95);
  porchDeck.receiveShadow = true;
  porchDeck.castShadow = true;
  group.add(porchDeck);

  // Front steps
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.16, 0.55), timberMat);
  step1.position.set(0, 0.08, -1.75);
  step1.receiveShadow = true;
  group.add(step1);

  const step2 = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.25, 0.52), timberMat);
  step2.position.set(0, 0.125, -2.22);
  step2.receiveShadow = true;
  group.add(step2);

  // Porch posts supporting overhanging roof
  for (const px of [-3.9, 3.9]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.25, 0.22), darkBeamMat);
    post.position.set(px, 1.92, -2.6);
    post.castShadow = true;
    group.add(post);
  }

  // Side porch railings with balusters (open center entrance)
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 0.12), darkBeamMat);
    rail.position.set(side * 2.75, 1.05, -2.6);
    group.add(rail);
    for (let b = 0; b < 4; b++) {
      const baluster = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.68, 0.07), darkBeamMat);
      baluster.position.set(side * (1.85 + b * 0.58), 0.68, -2.6);
      group.add(baluster);
    }
  }

  // Woven porch rug (offset Y >= 0.025 above porch top 0.34)
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.025, 1.65),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.rugAlbedo,
      roughness: 0.92,
      metalness: 0.0,
    }),
  );
  rug.position.set(0.2, 0.365, -3.95);
  rug.receiveShadow = true;
  group.add(rug);

  // 8. Hanging porch lantern with wooden bracket arm + soft radial glow halo
  const bracketArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.42), darkBeamMat);
  bracketArm.position.set(-1.3, 2.95, -5.25);
  group.add(bracketArm);

  const lanternBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.12, 0.26, 8),
    windowGlowMat,
  );
  lanternBody.position.set(-1.3, 2.72, -5.06);
  group.add(lanternBody);

  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.12, 8), darkBeamMat);
  lanternCap.position.set(-1.3, 2.89, -5.06);
  group.add(lanternCap);

  const lanternHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.glowHalo,
      color: 0xffc573,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  lanternHalo.position.set(-1.3, 2.72, -5.02);
  lanternHalo.scale.setScalar(1.65);
  group.add(lanternHalo);

  const porchLight = new THREE.PointLight(0xffb45c, 2.6, 15, 1.5);
  porchLight.position.set(-1.3, 2.55, -3.1);
  group.add(porchLight);

  // 9. Tea Kettle & Cozy Stove Table on left side of porch
  const tableGroup = new THREE.Group();
  tableGroup.position.set(-2.4, 0.34, -3.65);

  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 12), darkBeamMat);
  tableTop.position.y = 0.72;
  tableTop.castShadow = true;
  tableGroup.add(tableTop);

  const tablePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 0.7, 10), timberMat);
  tablePedestal.position.y = 0.35;
  tableGroup.add(tablePedestal);

  // Warm stove trivet glow ring under kettle
  const trivet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.26, 0.03, 12),
    new THREE.MeshStandardMaterial({
      color: 0x3b2a22,
      emissive: 0xff6e2b,
      emissiveIntensity: 0.55,
      roughness: 0.7,
    }),
  );
  trivet.position.set(0, 0.77, 0);
  tableGroup.add(trivet);

  // Copper Kettle (Lathe body + lid + curved spout)
  const kettlePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.19, 0),
    new THREE.Vector2(0.22, 0.12),
    new THREE.Vector2(0.15, 0.26),
    new THREE.Vector2(0.08, 0.3),
    new THREE.Vector2(0, 0.3),
  ];
  const kettleBody = new THREE.Mesh(new THREE.LatheGeometry(kettlePts, 14), copperMat);
  kettleBody.position.set(0, 0.78, 0);
  kettleBody.castShadow = true;
  tableGroup.add(kettleBody);

  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.16, 0.9, 0),
    new THREE.Vector3(0.28, 0.98, 0),
    new THREE.Vector3(0.32, 1.09, 0),
  ]);
  const spout = new THREE.Mesh(new THREE.TubeGeometry(spoutCurve, 10, 0.028, 8, false), copperMat);
  tableGroup.add(spout);

  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.02, 8, 16, Math.PI), darkBeamMat);
  handle.position.set(0, 1.04, 0);
  tableGroup.add(handle);

  group.add(tableGroup);

  return {
    group,
    porchLight,
    kettlePos: new THREE.Vector3(-2.4, 0.34, -3.65),
    windowBenchPos: new THREE.Vector3(4.55, 0, -8.3),
    porchSlotPositions: {
      porch_left: new THREE.Vector3(-3.35, 0.34, -4.45),
      porch_center: new THREE.Vector3(1.8, 0.34, -3.6),
      porch_right: new THREE.Vector3(3.3, 0.34, -4.45),
    },
    chimneyTop: new THREE.Vector3(2.85, 6.25, -9.3),
  };
}

/**
 * 4-part composite herb cluster grounded at bottom-center.
 */
export function createHerbCluster(herbId: HerbId): THREE.Group {
  const g = new THREE.Group();

  const stemMat = new THREE.MeshStandardMaterial({ color: 0x4b7444, roughness: 0.88, metalness: 0 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x628c52, roughness: 0.82, metalness: 0 });

  const blossomColor =
    herbId === 'chamomile'
      ? 0xf7cf60
      : herbId === 'mint'
        ? 0x87d09c
        : herbId === 'lavender'
          ? 0xa48bd1
          : 0xd96b52;

  const blossomMat = new THREE.MeshStandardMaterial({
    color: blossomColor,
    emissive: blossomColor,
    emissiveIntensity: 0.18,
    roughness: 0.55,
    metalness: 0,
  });

  // Grounded leaf tuft base
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + 0.3;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.32, 6), leafMat);
    leaf.position.set(Math.cos(angle) * 0.14, 0.11, Math.sin(angle) * 0.14);
    leaf.rotation.z = -Math.cos(angle) * 0.6;
    leaf.rotation.x = Math.sin(angle) * 0.6;
    g.add(leaf);
  }

  // 3 stems with distinctive botanical tips
  const offsets: [number, number, number][] = [
    [0, 0.44, 0],
    [-0.12, 0.36, 0.09],
    [0.11, 0.39, -0.08],
  ];

  for (const [ox, h, oz] of offsets) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, h, 6), stemMat);
    stem.position.set(ox, h * 0.5, oz);
    g.add(stem);

    if (herbId === 'lavender') {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.22, 6), blossomMat);
      spike.position.set(ox, h + 0.08, oz);
      g.add(spike);
    } else if (herbId === 'mint') {
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 0), blossomMat);
      crown.position.set(ox, h + 0.02, oz);
      g.add(crown);
    } else {
      const bud = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), blossomMat);
      bud.position.set(ox, h + 0.04, oz);
      g.add(bud);
    }
  }

  return g;
}

/**
 * 3-to-8 part craftable & purchasable artifacts for porch and yard pedestals.
 */
export function createArtifactMesh(
  artifactId: ArtifactId,
  textures?: ProceduralTextureSet,
): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xc9a882, roughness: 0.78, metalness: 0.02 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3e2b, roughness: 0.8, metalness: 0.05 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8d877d, roughness: 0.9, metalness: 0.04 });

  if (artifactId === 'birch_stool') {
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.07, 12), woodMat);
    seat.position.y = 0.42;
    seat.castShadow = true;
    g.add(seat);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.44, 8), darkWoodMat);
      leg.position.set(Math.cos(a) * 0.16, 0.21, Math.sin(a) * 0.16);
      leg.rotation.z = -Math.cos(a) * 0.14;
      leg.rotation.x = Math.sin(a) * 0.14;
      g.add(leg);
    }
    return g;
  }

  if (artifactId === 'amber_lantern') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.1, 8), darkWoodMat);
    base.position.y = 0.05;
    g.add(base);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.75, 8), darkWoodMat);
    post.position.y = 0.42;
    post.castShadow = true;
    g.add(post);
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.14, 0.3, 10),
      new THREE.MeshStandardMaterial({
        color: 0xffdea6,
        emissive: 0xffa73d,
        emissiveIntensity: 1.5,
        roughness: 0.4,
      }),
    );
    shade.position.y = 0.9;
    g.add(shade);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.13, 10), darkWoodMat);
    cap.position.y = 1.1;
    g.add(cap);
    if (textures) {
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: textures.glowHalo,
          color: 0xffc36d,
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      halo.position.y = 0.9;
      halo.scale.setScalar(1.3);
      g.add(halo);
    }
    return g;
  }

  if (artifactId === 'clay_planter') {
    const potPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.18, 0),
      new THREE.Vector2(0.24, 0.34),
      new THREE.Vector2(0.26, 0.4),
      new THREE.Vector2(0.21, 0.4),
      new THREE.Vector2(0.19, 0.34),
      new THREE.Vector2(0, 0.34),
    ];
    const pot = new THREE.Mesh(
      new THREE.LatheGeometry(potPts, 14),
      new THREE.MeshStandardMaterial({ color: 0xc26c4b, roughness: 0.7, metalness: 0.05 }),
    );
    pot.castShadow = true;
    g.add(pot);
    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.19, 0.04, 12),
      new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.95 }),
    );
    soil.position.y = 0.34;
    g.add(soil);
    const sprouts = createHerbCluster('chamomile');
    sprouts.position.y = 0.35;
    sprouts.scale.setScalar(0.85);
    g.add(sprouts);
    return g;
  }

  if (artifactId === 'tea_cushion') {
    const cushion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.38, 0.14, 14),
      new THREE.MeshStandardMaterial({ color: 0xcf7254, roughness: 0.92 }),
    );
    cushion.position.set(-0.12, 0.07, 0);
    cushion.castShadow = true;
    g.add(cushion);

    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.28), darkWoodMat);
    tray.position.set(0.24, 0.02, 0.1);
    g.add(tray);

    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.045, 0.09, 10),
      new THREE.MeshStandardMaterial({ color: 0xf0e4cf, roughness: 0.3 }),
    );
    cup.position.set(0.24, 0.085, 0.1);
    g.add(cup);
    return g;
  }

  if (artifactId === 'stone_birdbath') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.14, 10), stoneMat);
    base.position.y = 0.07;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.56, 10), stoneMat);
    stem.position.y = 0.42;
    stem.castShadow = true;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.18, 0.16, 14), stoneMat);
    bowl.position.y = 0.74;
    bowl.castShadow = true;
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.35, 0.03, 14),
      new THREE.MeshStandardMaterial({ color: 0x6fb7c2, roughness: 0.12, metalness: 0.2 }),
    );
    water.position.y = 0.81;
    // Tiny carved songbird perched on rim
    const birdBody = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xd9734e, roughness: 0.7 }),
    );
    birdBody.position.set(0.32, 0.88, 0);
    const birdHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.048, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xd9734e, roughness: 0.7 }),
    );
    birdHead.position.set(0.27, 0.94, 0);
    g.add(base, stem, bowl, water, birdBody, birdHead);
    return g;
  }

  if (artifactId === 'mushroom_totem') {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.62, 10), darkWoodMat);
    log.rotation.z = Math.PI / 2;
    log.position.y = 0.18;
    log.castShadow = true;
    g.add(log);

    const stemMat = new THREE.MeshStandardMaterial({ color: 0xf4ead8, roughness: 0.85 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0xd65342, roughness: 0.65 });
    const spotMat = new THREE.MeshStandardMaterial({ color: 0xfff8ec, roughness: 0.6 });
    const specs: [number, number, number, number][] = [
      [-0.12, 0.56, 0.04, 1.0],
      [0.14, 0.44, -0.05, 0.76],
      [0.02, 0.36, 0.12, 0.62],
    ];
    for (const [mx, mh, mz, sc] of specs) {
      const mStem = new THREE.Mesh(new THREE.CylinderGeometry(0.045 * sc, 0.06 * sc, mh, 8), stemMat);
      mStem.position.set(mx, 0.18 + mh * 0.5, mz);
      const mCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.18 * sc, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
        capMat,
      );
      mCap.position.set(mx, 0.18 + mh, mz);
      const spot = new THREE.Mesh(new THREE.SphereGeometry(0.035 * sc, 6, 6), spotMat);
      spot.position.set(mx + 0.06 * sc, 0.18 + mh + 0.09 * sc, mz + 0.05 * sc);
      g.add(mStem, mCap, spot);
    }
    return g;
  }

  if (artifactId === 'windmill_pinwheel') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.12, 8), stoneMat);
    base.position.y = 0.06;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 1.25, 8), darkWoodMat);
    post.position.y = 0.68;
    post.castShadow = true;
    const rotor = new THREE.Group();
    rotor.position.set(0, 1.25, 0.08);
    rotor.name = 'pinwheelRotor';
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.1, 10), woodMat);
    hub.rotation.x = Math.PI / 2;
    rotor.add(hub);
    const vaneColors = [0xe87b54, 0xf4c95d, 0x6ea68c, 0x9b80c7];
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i / 4) * Math.PI * 2;
      const sail = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.38, 0.025),
        new THREE.MeshStandardMaterial({ color: vaneColors[i], roughness: 0.6 }),
      );
      sail.position.set(0.05, 0.22, 0);
      sail.rotation.y = 0.28;
      arm.add(sail);
      rotor.add(arm);
    }
    g.add(base, post, rotor);
    return g;
  }

  if (artifactId === 'copper_sundial') {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.46), stoneMat);
    plinth.position.y = 0.07;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.72, 10), stoneMat);
    col.position.y = 0.5;
    col.castShadow = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.1, 12), stoneMat);
    cap.position.y = 0.9;
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xd18249, roughness: 0.22, metalness: 0.85 });
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 14), copperMat);
    plate.position.y = 0.96;
    const gnomon = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 4), copperMat);
    gnomon.position.set(0, 1.04, -0.02);
    gnomon.rotation.x = -0.35;
    g.add(plinth, col, cap, plate, gnomon);
    return g;
  }

  // honeybee_hive
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.24, 8), darkWoodMat);
  stand.position.y = 0.12;
  stand.castShadow = true;
  const skepPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.3, 0),
    new THREE.Vector2(0.33, 0.22),
    new THREE.Vector2(0.26, 0.46),
    new THREE.Vector2(0.14, 0.62),
    new THREE.Vector2(0, 0.66),
  ];
  const skep = new THREE.Mesh(
    new THREE.LatheGeometry(skepPts, 14),
    new THREE.MeshStandardMaterial({ color: 0xe3b964, roughness: 0.88 }),
  );
  skep.position.y = 0.24;
  skep.castShadow = true;
  const hole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.08, 8),
    new THREE.MeshStandardMaterial({ color: 0x2a1b12, roughness: 0.95 }),
  );
  hole.rotation.x = Math.PI / 2;
  hole.position.set(0, 0.34, 0.29);
  g.add(stand, skep, hole);
  return g;
}

/**
 * Woodland Trading Stall (x = 6.4, z = -4.2) where players buy artifacts & sell surplus herbs.
 */
export function createTradingStallGroup(textures: ProceduralTextureSet): {
  group: THREE.Group;
  position: THREE.Vector3;
} {
  const group = new THREE.Group();
  const position = new THREE.Vector3(6.4, 0, -4.2);
  group.position.copy(position);
  group.rotation.y = -0.35;

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.woodAlbedo,
    roughness: 0.78,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x513424, roughness: 0.82 });
  const awningMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.awningAlbedo,
    roughness: 0.85,
  });

  // Counter body
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.92, 0.95), woodMat);
  counter.position.y = 0.46;
  counter.castShadow = true;
  counter.receiveShadow = true;
  group.add(counter);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.1, 1.1), darkWoodMat);
  counterTop.position.y = 0.96;
  counterTop.castShadow = true;
  group.add(counterTop);

  // Two corner canopy posts
  for (const px of [-0.95, 0.95]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.25, 0.12), darkWoodMat);
    post.position.set(px, 1.12, -0.38);
    post.castShadow = true;
    group.add(post);
  }

  // Sloped striped awning roof
  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.08, 1.55), awningMat);
  awning.position.set(0, 2.18, 0.05);
  awning.rotation.x = 0.24;
  awning.castShadow = true;
  group.add(awning);

  // Display jars, herb basket & brass coin dish on counter
  const jarMat = new THREE.MeshStandardMaterial({ color: 0x8cc2b8, roughness: 0.25, metalness: 0.1 });
  const coinMat = new THREE.MeshStandardMaterial({ color: 0xf4c44e, roughness: 0.25, metalness: 0.8 });
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.24, 10), jarMat);
  jar.position.set(-0.62, 1.13, 0.12);
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.36), woodMat);
  crate.position.set(0.48, 1.12, 0.08);
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.05, 10), coinMat);
  dish.position.set(-0.05, 1.03, 0.22);
  group.add(jar, crate, dish);

  // Hanging stall lantern + glow halo
  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.09, 0.2, 8),
    new THREE.MeshStandardMaterial({ color: 0xffdf9e, emissive: 0xffa63b, emissiveIntensity: 1.4 }),
  );
  lantern.position.set(-0.88, 1.8, 0.45);
  group.add(lantern);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.glowHalo,
      color: 0xffc670,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.position.set(-0.88, 1.8, 0.45);
  halo.scale.setScalar(1.3);
  group.add(halo);

  return { group, position };
}

/**
 * Stone & Timber Wishing Well (x = -6.4, z = -4.2) adding silhouette depth on the west yard.
 */
export function createWishingWellGroup(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();
  group.position.set(-6.4, 0, -4.2);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x878077,
    bumpMap: textures.stoneBump,
    bumpScale: 0.04,
    roughness: 0.9,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x543625, roughness: 0.82 });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.roofAlbedo,
    roughness: 0.85,
  });

  // Stone wall ring
  const wallPts = [
    new THREE.Vector2(0.54, 0),
    new THREE.Vector2(0.82, 0),
    new THREE.Vector2(0.82, 0.72),
    new THREE.Vector2(0.56, 0.72),
    new THREE.Vector2(0.56, 0.15),
    new THREE.Vector2(0, 0.15),
  ];
  const stoneRing = new THREE.Mesh(new THREE.LatheGeometry(wallPts, 14), stoneMat);
  stoneRing.castShadow = true;
  stoneRing.receiveShadow = true;
  group.add(stoneRing);

  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.54, 0.04, 14),
    new THREE.MeshStandardMaterial({ color: 0x5c9ca6, roughness: 0.15, metalness: 0.2 }),
  );
  water.position.y = 0.42;
  group.add(water);

  // Upright posts + gable cap
  for (const px of [-0.66, 0.66]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.35, 0.12), darkWoodMat);
    post.position.set(px, 1.32, 0);
    post.castShadow = true;
    group.add(post);
  }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.25, 8), darkWoodMat);
  beam.rotation.z = Math.PI / 2;
  beam.position.set(0, 1.48, 0);
  group.add(beam);

  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.22, 8), darkWoodMat);
  bucket.position.set(0, 0.96, 0);
  group.add(bucket);

  const wellRoofL = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.08, 0.85), roofMat);
  wellRoofL.position.set(0, 2.15, 0.26);
  wellRoofL.rotation.x = 0.55;
  wellRoofL.castShadow = true;
  const wellRoofR = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.08, 0.85), roofMat);
  wellRoofR.position.set(0, 2.15, -0.26);
  wellRoofR.rotation.x = -0.55;
  wellRoofR.castShadow = true;
  group.add(wellRoofL, wellRoofR);

  return group;
}

/**
 * Raised Timber Garden Planter Bed (x = 6.2, z = 0.2) with blooming golden flowers.
 */
export function createGardenBedGroup(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();
  group.position.set(6.2, 0, 0.2);

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.woodAlbedo,
    roughness: 0.8,
  });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x453122, roughness: 0.95 });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.36, 1.15), woodMat);
  frame.position.y = 0.18;
  frame.castShadow = true;
  frame.receiveShadow = true;
  const soil = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.06, 0.96), soilMat);
  soil.position.y = 0.35;
  group.add(frame, soil);

  const stemMat = new THREE.MeshStandardMaterial({ color: 0x4f7842, roughness: 0.85 });
  const petalColors = [0xf5c84c, 0xe87b54, 0xf5c84c, 0xa48bd1];
  for (let i = 0; i < 4; i++) {
    const fx = -0.52 + i * 0.35;
    const fz = (i % 2 === 0 ? -0.18 : 0.18);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.42, 6), stemMat);
    stem.position.set(fx, 0.56, fz);
    const head = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.11, 0),
      new THREE.MeshStandardMaterial({ color: petalColors[i], roughness: 0.6 }),
    );
    head.position.set(fx, 0.78, fz);
    group.add(stem, head);
  }

  return group;
}

/**
 * Trail Signpost at path junction (x = -2.4, z = 1.6).
 */
export function createSignpostGroup(): THREE.Group {
  const group = new THREE.Group();
  group.position.set(-2.4, 0, 1.6);

  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3d2a, roughness: 0.85 });
  const signMat = new THREE.MeshStandardMaterial({ color: 0xc9a176, roughness: 0.8 });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 1.35, 7), darkWoodMat);
  post.position.y = 0.67;
  post.castShadow = true;
  group.add(post);

  const board1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.05), signMat);
  board1.position.set(-0.18, 1.18, 0);
  board1.rotation.y = 0.25;
  const board2 = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.16, 0.05), signMat);
  board2.position.set(0.2, 0.96, 0.02);
  board2.rotation.y = -0.3;
  group.add(board1, board2);

  return group;
}

export interface CampfireResult {
  group: THREE.Group;
  fireLight: THREE.PointLight;
  flameGroup: THREE.Group;
  position: THREE.Vector3;
}

/**
 * 10-stone campfire ring, crossed logs, animated flame cones, and cozy log bench.
 */
export function createCampfireGroup(textures: ProceduralTextureSet): CampfireResult {
  const group = new THREE.Group();
  const basePos = new THREE.Vector3(7.4, 0, 3.6);
  group.position.copy(basePos);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x7d766e,
    bumpMap: textures.stoneBump,
    bumpScale: 0.04,
    roughness: 0.92,
  });
  const logMat = new THREE.MeshStandardMaterial({ color: 0x5c3c27, roughness: 0.88 });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xff6b2b,
    emissive: 0xff5a1f,
    emissiveIntensity: 1.5,
    roughness: 0.7,
  });

  // 10 stones around ring
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.23 + (i % 3) * 0.03, 0), stoneMat);
    stone.position.set(Math.cos(a) * 0.92, 0.12, Math.sin(a) * 0.92);
    stone.rotation.set(i * 0.5, a, 0.2);
    stone.castShadow = true;
    group.add(stone);
  }

  // Ember bed
  const embers = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.75, 0.08, 12), emberMat);
  embers.position.y = 0.04;
  group.add(embers);

  // Crossed logs
  for (let i = 0; i < 3; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 1.1, 8), logMat);
    log.position.y = 0.16;
    log.rotation.z = Math.PI / 2 - 0.28;
    log.rotation.y = (i / 3) * Math.PI;
    log.castShadow = true;
    group.add(log);
  }

  // Animated flame cones
  const flameGroup = new THREE.Group();
  const outerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.72, 7),
    new THREE.MeshBasicMaterial({ color: 0xff8b33, transparent: true, opacity: 0.88 }),
  );
  outerFlame.position.y = 0.42;
  const innerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.48, 7),
    new THREE.MeshBasicMaterial({ color: 0xffe07a, transparent: true, opacity: 0.94 }),
  );
  innerFlame.position.y = 0.34;
  flameGroup.add(outerFlame, innerFlame);
  group.add(flameGroup);

  const fireLight = new THREE.PointLight(0xff9843, 3.2, 16, 1.5);
  fireLight.position.set(0, 1.1, 0);
  group.add(fireLight);

  // Cozy carved log bench nearby
  const bench = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 2.2, 10), logMat);
  bench.rotation.z = Math.PI / 2;
  bench.rotation.y = -0.55;
  bench.position.set(-1.35, 0.23, 1.45);
  bench.castShadow = true;
  group.add(bench);

  return { group, fireLight, flameGroup, position: basePos };
}
