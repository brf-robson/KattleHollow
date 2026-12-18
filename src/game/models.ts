import * as THREE from 'three';
import type { HerbId } from './types';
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
  /** Window and porch lantern glow; brightened at night. */
  glowMat: THREE.MeshStandardMaterial;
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
    glowMat: windowGlowMat,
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
          : herbId === 'hibiscus'
            ? 0xc8405a
            : herbId === 'lemongrass'
              ? 0xb8c45a
              : herbId === 'ginger'
                ? 0xd9a35b
                : herbId === 'jasmine'
                  ? 0xf6f1dc
                  : herbId === 'calendula'
                    ? 0xf29a2e
                    : herbId === 'lotus'
                      ? 0xf3a6c4
                      : 0xd96b52;

  const blossomMat = new THREE.MeshStandardMaterial({
    color: blossomColor,
    emissive: blossomColor,
    emissiveIntensity: herbId === 'jasmine' ? 0.55 : 0.18,
    roughness: 0.55,
    metalness: 0,
  });

  if (herbId === 'lemongrass') {
    // Tall arching citrus blades
    const bladeMat = new THREE.MeshStandardMaterial({
      color: blossomColor,
      emissive: blossomColor,
      emissiveIntensity: 0.12,
      roughness: 0.7,
    });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const h = 0.62 + (i % 3) * 0.12;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.035, h, 4), i % 2 ? bladeMat : leafMat);
      blade.position.set(Math.cos(a) * 0.06, h * 0.5, Math.sin(a) * 0.06);
      blade.rotation.z = -Math.cos(a) * 0.32;
      blade.rotation.x = Math.sin(a) * 0.32;
      g.add(blade);
    }
    return g;
  }

  if (herbId === 'lotus') {
    // Floating lily pads with a cupped pink flower; the group sits on the water
    const padMat = new THREE.MeshStandardMaterial({ color: 0x4f8a4a, roughness: 0.6, side: THREE.DoubleSide });
    const pads: [number, number, number][] = [
      [0, 0, 0.3],
      [0.26, 0.14, 0.2],
      [-0.22, 0.18, 0.18],
    ];
    for (const [x, z, r] of pads) {
      const pad = new THREE.Mesh(new THREE.CircleGeometry(r, 14, 0.4, Math.PI * 2 - 0.5), padMat);
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(x, 0.02, z);
      g.add(pad);
    }
    for (let p = 0; p < 8; p++) {
      const pa = (p / 8) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), blossomMat);
      petal.scale.set(0.55, 1, 0.35);
      petal.position.set(Math.cos(pa) * 0.07, 0.11, Math.sin(pa) * 0.07);
      petal.rotation.set(Math.sin(pa) * 0.5, -pa, -Math.cos(pa) * 0.5);
      g.add(petal);
    }
    const heart = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.04, 0.05, 8),
      new THREE.MeshStandardMaterial({ color: 0xf6d26b, emissive: 0xf6d26b, emissiveIntensity: 0.3 }),
    );
    heart.position.y = 0.12;
    g.add(heart);
    return g;
  }

  if (herbId === 'ginger') {
    // Knobbly root on the soil under broad lance leaves
    const rootMat = new THREE.MeshStandardMaterial({
      color: blossomColor,
      emissive: blossomColor,
      emissiveIntensity: 0.15,
      roughness: 0.8,
    });
    const knobs: [number, number, number, number][] = [
      [0, 0.06, 0, 0.11],
      [0.13, 0.05, 0.04, 0.08],
      [-0.12, 0.05, -0.03, 0.08],
      [0.05, 0.05, -0.12, 0.07],
    ];
    for (const [x, y, z, r] of knobs) {
      const k = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), rootMat);
      k.position.set(x, y, z);
      k.scale.y = 0.7;
      g.add(k);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.5;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.62, 5), leafMat);
      leaf.scale.z = 0.3;
      leaf.position.set(Math.cos(a) * 0.08, 0.38, Math.sin(a) * 0.08);
      leaf.rotation.y = -a;
      leaf.rotation.z = -Math.cos(a) * 0.35;
      leaf.rotation.x = Math.sin(a) * 0.35;
      g.add(leaf);
    }
    return g;
  }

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

    if (herbId === 'jasmine') {
      // A little five-pointed star of petals, glowing softly in the dark
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 4), blossomMat);
        petal.position.set(ox + Math.cos(pa) * 0.055, h + 0.03, oz + Math.sin(pa) * 0.055);
        petal.rotation.z = -Math.PI / 2;
        petal.rotation.y = -pa;
        g.add(petal);
      }
      continue;
    }
    if (herbId === 'lavender') {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.22, 6), blossomMat);
      spike.position.set(ox, h + 0.08, oz);
      g.add(spike);
    } else if (herbId === 'hibiscus') {
      // Five flared petals around a golden stamen
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), blossomMat);
        petal.scale.set(1, 0.35, 0.6);
        petal.position.set(ox + Math.cos(pa) * 0.07, h + 0.04, oz + Math.sin(pa) * 0.07);
        petal.rotation.y = -pa;
        g.add(petal);
      }
      const stamen = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 0.12, 5),
        new THREE.MeshStandardMaterial({ color: 0xf6d26b, emissive: 0xf6d26b, emissiveIntensity: 0.3 }),
      );
      stamen.position.set(ox, h + 0.1, oz);
      g.add(stamen);
    } else if (herbId === 'calendula') {
      // A flat orange daisy: a ring of petals round a darker centre
      for (let p = 0; p < 9; p++) {
        const pa = (p / 9) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.012, 0.03), blossomMat);
        petal.position.set(ox + Math.cos(pa) * 0.055, h + 0.02, oz + Math.sin(pa) * 0.055);
        petal.rotation.y = -pa;
        g.add(petal);
      }
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.03, 6, 5),
        new THREE.MeshStandardMaterial({ color: 0x9a4a1c, roughness: 0.7 }),
      );
      eye.position.set(ox, h + 0.03, oz);
      g.add(eye);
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
 * Woodland Trading Stall (x = 6.4, z = -4.2) where players buy artifacts & sell surplus herbs.
 */
export function createTradingStallGroup(textures: ProceduralTextureSet): {
  group: THREE.Group;
  position: THREE.Vector3;
  /** Tea shelf and bunting (store level 2); hidden until bought. */
  level2: THREE.Group;
  /** Back cabinet, hanging sign and string lights (store level 3); hidden until bought. */
  level3: THREE.Group;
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

  const { level2, level3 } = createStallUpgradeParts(woodMat, darkWoodMat);
  group.add(level2, level3);

  return { group, position, level2, level3 };
}

/** Bright colours for cups, flags and jars on the upgraded stall. */
const STALL_COLOURS = [0xe6a845, 0x7bb68d, 0x9d84c9, 0xc8405a, 0xc9c76a, 0xd9a35b, 0xe9dfb4];

/**
 * What the stall gains with each store level (Phase 4.5). Level 2: a tea
 * shelf on the right with cups in every tea colour, and flags between the
 * posts. Level 3: a tall cabinet of seed jars behind the counter, a hanging
 * sign and a string of small lights.
 */
function createStallUpgradeParts(
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
): { level2: THREE.Group; level3: THREE.Group } {
  const level2 = new THREE.Group();
  level2.name = 'stallLevel2';
  level2.visible = false;
  const colourMats = STALL_COLOURS.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 }));

  // Two-shelf tea rack beside the counter
  const rack = new THREE.Group();
  rack.position.set(1.55, 0, 0.1);
  for (const sx of [-0.36, 0.36]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.25, 0.42), darkWoodMat);
    side.position.set(sx, 0.62, 0);
    side.castShadow = true;
    rack.add(side);
  }
  const cupGeo = new THREE.CylinderGeometry(0.07, 0.055, 0.12, 8);
  for (const [k, sy] of [0.42, 0.86, 1.22].entries()) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.05, 0.42), woodMat);
    board.position.set(0, sy, 0);
    board.castShadow = true;
    board.receiveShadow = true;
    rack.add(board);
    if (k === 2) continue;
    for (let i = 0; i < 4; i++) {
      const cup = new THREE.Mesh(cupGeo, colourMats[(i + k * 3) % colourMats.length]);
      cup.position.set(-0.24 + i * 0.16, sy + 0.085, 0.04 * (i % 2));
      rack.add(cup);
    }
  }
  level2.add(rack);

  // Bunting between the canopy posts
  const flagGeo = new THREE.ConeGeometry(0.075, 0.17, 3);
  for (let i = 0; i < 9; i++) {
    const x = -0.85 + i * 0.2125;
    const sag = 0.1 * Math.sin((i / 8) * Math.PI);
    const flag = new THREE.Mesh(flagGeo, colourMats[i % colourMats.length]);
    flag.position.set(x, 1.98 - sag, 0.62);
    flag.rotation.z = Math.PI;
    level2.add(flag);
  }

  const level3 = new THREE.Group();
  level3.name = 'stallLevel3';
  level3.visible = false;

  // Tall cabinet of seed jars behind the counter
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.55, 0.36), woodMat);
  cabinet.position.set(0, 0.78, -0.82);
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  level3.add(cabinet);
  const jarGeo = new THREE.CylinderGeometry(0.07, 0.075, 0.16, 8);
  for (let row = 0; row < 2; row++) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.04, 0.14), darkWoodMat);
    shelf.position.set(0, 0.98 + row * 0.38, -0.6);
    level3.add(shelf);
    for (let i = 0; i < 7; i++) {
      const jar = new THREE.Mesh(jarGeo, colourMats[(i + row * 2) % colourMats.length]);
      jar.position.set(-0.66 + i * 0.22, 1.08 + row * 0.38, -0.6);
      level3.add(jar);
    }
  }

  // Hanging sign over the front
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.3, 0.05), darkWoodMat);
  signBoard.position.set(0, 1.66, 0.66);
  signBoard.castShadow = true;
  const signFace = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.18, 0.02), colourMats[0]);
  signFace.position.set(0, 1.66, 0.695);
  level3.add(signBoard, signFace);
  const ropeGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.3, 4);
  for (const rx of [-0.42, 0.42]) {
    const rope = new THREE.Mesh(ropeGeo, darkWoodMat);
    rope.position.set(rx, 1.95, 0.66);
    level3.add(rope);
  }

  // String of little lights under the awning edge
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffe6a8, emissive: 0xffb24a, emissiveIntensity: 1.2 });
  const bulbGeo = new THREE.SphereGeometry(0.035, 6, 5);
  for (let i = 0; i < 11; i++) {
    const x = -1.1 + i * 0.22;
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(x, 2.02 - 0.06 * Math.sin((i / 10) * Math.PI), 0.86);
    level3.add(bulb);
  }

  return { level2, level3 };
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
 * Raised Timber Garden Planter Bed (x = 6.2, z = 0.2). Its four plots are the player's garden.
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

  // The plants in the bed are the player's garden (Phase 3), built in GameCanvas.
  return group;
}

/**
 * One extra stretch of garden bed with room for two plants (Phase 4.5
 * upgrades). Centred on x/z; hidden until bought.
 */
export function createGardenExtensionGroup(textures: ProceduralTextureSet, x: number, z: number): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.visible = false;
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.woodAlbedo, roughness: 0.8 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x453122, roughness: 0.95 });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.36, 1.15), woodMat);
  frame.position.y = 0.18;
  frame.castShadow = true;
  frame.receiveShadow = true;
  const soil = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.06, 0.96), soilMat);
  soil.position.y = 0.35;
  group.add(frame, soil);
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
