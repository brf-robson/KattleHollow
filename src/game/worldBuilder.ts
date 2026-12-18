import * as THREE from 'three';
import type { HerbId, PlacementSlotId } from './types';
import type { ProceduralTextureSet } from './textures';
import {
  CabinResult,
  CampfireResult,
  createCabinGroup,
  createCampfireGroup,
  createGardenBedGroup,
  createGardenExtensionGroup,
  createHerbCluster,
  createSignpostGroup,
  createTradingStallGroup,
  createWishingWellGroup,
} from './models';
import {
  BRIDGE_X,
  BRIDGE_Z,
  POND_WATER_LIFT,
  STEPPING_STONE_SPOTS,
  creekCenterX,
  creekMask,
  creekWaterY,
  groundHeightAt,
  westBankX,
  type CameraObstacle,
} from './worldMath';
import { BRIDGE, CREEK_NORTH_Z, CREEK_SOUTH_Z, STEPPING_STONE_LIFT } from '../data/surfaces';
import { batchStaticMeshes } from './staticBatch';
import { BUILD_PLOTS, COPSE_TREES, GROVE, HERB_SPAWNS, type WorldArea } from '../data/world';
import { SLOT_DATA, slotUpgrade } from '../data/slots';
import { POND } from '../data/upgrades';
import { GARDEN_EXTENSIONS } from '../data/garden';
import { buildCabinInterior, type InteriorHandles } from './interior';
import { addSeasonTint, createSeasonTint, type SeasonTint } from './seasonMaterials';
import { addGrassWind, createGrassTuftGeometry, fbm2, seededRandom } from './foliage';

export interface HerbNode {
  id: string;
  herbId: HerbId;
  /** Position among this herb's spawns (0 = first): out of season only the first grows. */
  indexOfHerb: number;
  area: WorldArea;
  mesh: THREE.Group;
  ring: THREE.Mesh;
  position: THREE.Vector3;
  respawnTimer: number;
  collected: boolean;
  /** Growing right now (grove open, in season, night herbs at night). */
  active: boolean;
}

export interface WorldHandles {
  cabin: CabinResult;
  campfire: CampfireResult;
  herbNodes: HerbNode[];
  placementSlots: Record<PlacementSlotId, THREE.Group>;
  placementMarkers: Record<PlacementSlotId, THREE.Mesh>;
  placementSlotPositions: Record<PlacementSlotId, THREE.Vector3>;
  storeStallPos: THREE.Vector3;
  interior: InteriorHandles;
  /** Bramble wall across the footbridge; hidden once the far bank opens. */
  groveGate: THREE.Group;
  groveGatePos: THREE.Vector3;
  /** Outside of the cabin door, where the player appears when leaving the room. */
  cabinDoorPos: THREE.Vector3;
  creekUniforms: { uTime: { value: number } };
  clouds: THREE.Group;
  cloudMat: THREE.MeshStandardMaterial;
  /** Sky dome: follows the camera and is sized to stay inside the far plane. */
  skyDome: THREE.Mesh;
  skyUniforms: {
    uHorizon: { value: THREE.Color };
    uMid: { value: THREE.Color };
    uZenith: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uSunColor: { value: THREE.Color };
    uStars: { value: number };
  };
  /** Sun (or moon) disc in the sky. */
  sunSprite: THREE.Sprite;
  /** Glow of the stone lanterns by the footbridge; brightened at night. */
  lanternGlowMat: THREE.MeshStandardMaterial;
  /** Season colouring: ground, meadow grass, pine crowns, birch canopies. */
  seasonTints: { ground: SeasonTint; grass: SeasonTint; pines: SeasonTint; birches: SeasonTint };
  flowers: THREE.InstancedMesh;
  totalFlowerCount: number;
  /** Centre of each plot in the garden bed (world space, on the soil). */
  gardenPlots: THREE.Vector3[];
  gardenBedPos: THREE.Vector3;
  /** Tree trunks and crowns the camera keeps out of. */
  cameraObstacles: CameraObstacle[];
  /** Extra garden bed stretches (plots 5–6 and 7–8), shown once bought. */
  gardenExtensions: THREE.Group[];
  /** The stall's level 2 and level 3 parts, shown once bought. */
  stallLevel2: THREE.Group;
  stallLevel3: THREE.Group;
  /** Plinths of decor spots that come with an upgrade (yard and pond); hidden until bought. */
  upgradeSlotPlinths: Partial<Record<PlacementSlotId, THREE.Mesh>>;
  /** The pond on the west bank (upgrade pond); hidden until bought. */
  pond: THREE.Group;
  setSkyRadius: (radius: number) => void;
  grass: THREE.InstancedMesh;
  totalGrassCount: number;
  treeTrunks: THREE.InstancedMesh;
  treeCrownsLower: THREE.InstancedMesh;
  treeCrownsMid: THREE.InstancedMesh;
  treeCrownsUpper: THREE.InstancedMesh;
  birchTrunks: THREE.InstancedMesh;
  birchCanopies: THREE.InstancedMesh;
  totalTreeCount: number;
  totalBirchCount: number;
  dispose: () => void;
}


export function buildCozyWorld(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
): WorldHandles {
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  // 0. Golden-hour Twilight Gradient Sky Dome + Glowing Sun Halo + Soft Drifting Clouds
  const skyGeo = new THREE.SphereGeometry(1, 32, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uHorizon: { value: new THREE.Color(0xf0c997) },
      uMid: { value: new THREE.Color(0xe3b38f) },
      uZenith: { value: new THREE.Color(0x7b9cc4) },
      uSunDir: { value: new THREE.Vector3(-55, 24, -46).normalize() },
      uSunColor: { value: new THREE.Color(0xffe2a6) },
      uStars: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = position;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uHorizon;
      uniform vec3 uMid;
      uniform vec3 uZenith;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uStars;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.02, 0.26, h));
        col = mix(col, uZenith, smoothstep(0.2, 0.85, h));
        // Warm glow around the low sun, wide and soft.
        float sun = max(dot(dir, uSunDir), 0.0);
        col += uSunColor * (pow(sun, 6.0) * 0.28 + pow(sun, 48.0) * 0.35);
        // Stars at night: a sparse hashed field that twinkles a little.
        if (uStars > 0.001) {
          vec3 cell = floor(dir * 150.0);
          float hsh = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
          float star = smoothstep(0.9955, 1.0, hsh) * smoothstep(0.04, 0.3, dir.y);
          col += vec3(0.95, 0.97, 1.0) * star * uStars * 1.4;
        }
        // Below the horizon, fade into the fog colour.
        col = mix(col, uHorizon, smoothstep(0.0, -0.08, dir.y));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.scale.setScalar(100);
  skyDome.renderOrder = -1;
  skyDome.frustumCulled = false;
  skyDome.userData.noGBuffer = true;
  scene.add(skyDome);
  disposableGeos.push(skyGeo);
  disposableMats.push(skyMat);

  // Soft golden sun disc & halo on the western sky
  const sunSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.glowHalo,
      color: 0xffe5a8,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  sunSprite.position.set(-55, 24, -46);
  sunSprite.scale.set(36, 36, 1);
  scene.add(sunSprite);
  disposableMats.push(sunSprite.material);

  // Low-poly puffy clouds
  const clouds = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xfbe9d4,
    emissive: 0xf2c39a,
    emissiveIntensity: 0.5,
    roughness: 0.95,
    metalness: 0,
    fog: false,
  });
  const puffGeo = new THREE.IcosahedronGeometry(1, 1);
  disposableGeos.push(puffGeo);
  disposableMats.push(cloudMat);

  const cloudSeeds: [number, number, number, number][] = [
    [-28, 22, -38, 2.4],
    [12, 26, -46, 2.8],
    [38, 21, -24, 2.0],
    [-42, 24, 14, 2.5],
    [28, 25, 34, 2.2],
    [-12, 27, 42, 2.6],
  ];
  for (const [cx, cy, cz, cs] of cloudSeeds) {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    const offsets: [number, number, number, number][] = [
      [0, 0, 0, 1.35],
      [-1.3, -0.25, 0.2, 0.95],
      [1.35, -0.2, -0.15, 1.05],
      [0.4, 0.45, 0.1, 0.85],
    ];
    for (const [ox, oy, oz, r] of offsets) {
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      puff.position.set(ox * cs, oy * cs, oz * cs);
      puff.scale.set(r * cs * 1.25, r * cs * 0.78, r * cs);
      cg.add(puff);
    }
    clouds.add(cg);
  }
  scene.add(clouds);

  // 1. Hand-painted vertex-colored meadow terrain with subtle micro-bump
  const terrainGeo = new THREE.PlaneGeometry(212, 212, 118, 118);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const cTmp = new THREE.Color();
  const tmpPath = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = groundHeightAt(x, z);
    posAttr.setY(i, y);

    const creekDist = Math.abs(x - creekCenterX(z)) / Math.max(0.01, creekMask(z));
    const distPathCabinToFire = pointToSegmentDist(x, z, 0, -2.0, 7.2, 3.4);
    const distPathCabinToStore = pointToSegmentDist(x, z, 0, -2.0, 6.2, -3.5);
    const distPathYard = pointToSegmentDist(x, z, 0, -2.0, -8.5, 1.5);
    const onPath = Math.min(distPathCabinToFire, distPathCabinToStore, distPathYard);

    // Painted meadow: broad patches of deep and sunny green, warm straw tones,
    // darker clover, then worn dirt paths and a sandy creek bank blended in softly.
    const broad = fbm2(x * 0.045 + 3.1, z * 0.045 - 1.7);
    const fine = fbm2(x * 0.19 - 7.3, z * 0.19 + 2.2);
    cTmp.copy(GRASS_DEEP).lerp(GRASS_SUNNY, smoothstep01(0.3, 0.7, broad));
    cTmp.lerp(GRASS_STRAW, smoothstep01(0.58, 0.8, fine) * 0.55);
    cTmp.lerp(GRASS_CLOVER, smoothstep01(0.45, 0.2, fine) * 0.45);
    if (y > 1.0) cTmp.lerp(GRASS_CLOVER, Math.min(1, (y - 1.0) * 0.5) * 0.6);
    const pathEdge = 1.05 + (fine - 0.5) * 0.7;
    const pathMix = smoothstep01(pathEdge + 0.55, pathEdge - 0.15, onPath);
    if (pathMix > 0) {
      tmpPath.copy(PATH_DIRT).lerp(PATH_DIRT_DARK, fine);
      cTmp.lerp(tmpPath, pathMix);
    }
    const bankMix = smoothstep01(2.9, 2.0, creekDist);
    if (bankMix > 0) {
      tmpPath.copy(CREEK_BANK).lerp(GRASS_CLOVER, (1 - fine) * 0.25);
      cTmp.lerp(tmpPath, bankMix);
    }
    colors[i * 3] = cTmp.r;
    colors[i * 3 + 1] = cTmp.g;
    colors[i * 3 + 2] = cTmp.b;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();
  disposableGeos.push(terrainGeo);

  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.meadowAlbedo,
    bumpMap: textures.meadowBump,
    bumpScale: 0.025,
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.0,
  });
  disposableMats.push(terrainMat);
  const seasonTints = {
    ground: createSeasonTint(),
    grass: createSeasonTint(),
    pines: createSeasonTint(),
    birches: createSeasonTint(),
  };
  addSeasonTint(terrainMat, seasonTints.ground, 0.82, 'ground');

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // 2. Stylized shallow woodland creek + Wooden Footbridge + Stone Bridge Lanterns
  // The water runs from the spring in the north to the woods in the south and
  // follows the hills (Phase 4.5: it used to be one flat sheet that stuck out
  // of the slopes past the meadow).
  const creekLength = CREEK_SOUTH_Z - CREEK_NORTH_Z;
  const creekGeo = new THREE.PlaneGeometry(3.3, creekLength, 8, Math.round(creekLength));
  creekGeo.rotateX(-Math.PI / 2);
  creekGeo.translate(0, 0, (CREEK_NORTH_Z + CREEK_SOUTH_Z) / 2);
  const cPos = creekGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const localX = cPos.getX(i);
    const z = cPos.getZ(i);
    // Narrows to a trickle where it fades into the woods
    const width = 0.35 + 0.65 * creekMask(z);
    cPos.setX(i, localX * width + creekCenterX(z));
    cPos.setY(i, creekWaterY(z));
  }
  creekGeo.computeVertexNormals();
  disposableGeos.push(creekGeo);

  const creekUniforms = { uTime: { value: 0 } };
  const creekMat = new THREE.MeshStandardMaterial({
    color: 0x4f9aa6,
    roughness: 0.18,
    metalness: 0.1,
    transparent: true,
    opacity: 0.88,
  });
  creekMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = creekUniforms.uTime;
    shader.vertexShader = `uniform float uTime;\nvarying vec3 vWaterPos;\n${shader.vertexShader}`
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      transformed.y += sin(transformed.z * 1.4 + uTime * 2.2) * 0.026;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
      vWaterPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );
    shader.fragmentShader = `uniform float uTime;\nvarying vec3 vWaterPos;\n${shader.fragmentShader}`
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      // Lighter, greener shallows at the banks; deeper teal mid-stream.
      float across = abs(vWaterPos.x - (-11.5 + sin(vWaterPos.z * 0.14) * 1.8));
      // Fades out among the trees in the south
      diffuseColor.a *= 1.0 - smoothstep(${(CREEK_SOUTH_Z - 5).toFixed(1)}, ${(CREEK_SOUTH_Z - 0.5).toFixed(1)}, vWaterPos.z);
      float shallow = smoothstep(0.6, 1.6, across);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.78, 0.7), shallow * 0.55);
      // Soft ripple bands drifting downstream.
      float ripple = sin(vWaterPos.z * 3.2 - uTime * 1.6 + sin(vWaterPos.x * 2.3) * 1.5);
      diffuseColor.rgb += smoothstep(0.75, 1.0, ripple) * 0.07;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
      // Little sun glints that twinkle as the water moves.
      float glint = sin(vWaterPos.x * 9.1 + uTime * 2.3) * sin(vWaterPos.z * 7.3 - uTime * 3.1);
      totalEmissiveRadiance += vec3(1.0, 0.93, 0.78) * smoothstep(0.95, 1.0, glint) * 0.3;
      // Foam line where water meets the bank.
      float bank = abs(vWaterPos.x - (-11.5 + sin(vWaterPos.z * 0.14) * 1.8));
      totalEmissiveRadiance += vec3(0.95, 0.92, 0.85) * smoothstep(1.35, 1.6, bank) * 0.12;
      totalEmissiveRadiance *= 1.0 - smoothstep(${(CREEK_SOUTH_Z - 7).toFixed(1)}, ${(CREEK_SOUTH_Z - 2).toFixed(1)}, vWaterPos.z);`,
      );
  };
  disposableMats.push(creekMat);

  const creekMesh = new THREE.Mesh(creekGeo, creekMat);
  creekMesh.receiveShadow = true;
  scene.add(creekMesh);

  const bridgeGroup = new THREE.Group();
  const bridgeCenterX = BRIDGE_X;
  // The deck's top matches bridgeDeckY (worldMath), so the player walks on it
  bridgeGroup.position.set(bridgeCenterX, BRIDGE.deckY - 0.04, BRIDGE.z);
  const bridgeWoodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.woodAlbedo,
    roughness: 0.8,
  });
  const bridgeDarkMat = new THREE.MeshStandardMaterial({ color: 0x523625, roughness: 0.85 });
  disposableMats.push(bridgeWoodMat, bridgeDarkMat);

  const plankGeo = new THREE.BoxGeometry(0.45, 0.08, 1.65);
  disposableGeos.push(plankGeo);
  for (let i = -4; i <= 4; i++) {
    const arch = Math.cos((i / 4) * 1.1) * 0.2;
    const plank = new THREE.Mesh(plankGeo, bridgeWoodMat);
    plank.position.set(i * 0.48, arch, 0);
    plank.rotation.z = -(i / 4) * 0.09;
    plank.castShadow = true;
    plank.receiveShadow = true;
    bridgeGroup.add(plank);
  }
  const postGeo = new THREE.BoxGeometry(0.14, 0.82, 0.14);
  disposableGeos.push(postGeo);
  const railZ = BRIDGE.halfWidth - BRIDGE.railInset;
  for (const bx of [-1.85, 1.85]) {
    for (const bz of [-railZ, railZ]) {
      const p = new THREE.Mesh(postGeo, bridgeDarkMat);
      p.position.set(bx, 0.34, bz);
      p.castShadow = true;
      bridgeGroup.add(p);
    }
  }
  const railGeo = new THREE.BoxGeometry(3.85, 0.08, 0.08);
  disposableGeos.push(railGeo);
  for (const bz of [-railZ, railZ]) {
    const r = new THREE.Mesh(railGeo, bridgeDarkMat);
    r.position.set(0, 0.7, bz);
    bridgeGroup.add(r);
  }
  scene.add(bridgeGroup);

  // Carved stone lanterns flanking the wooden footbridge
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x978a7a,
    bumpMap: textures.stoneBump,
    bumpScale: 0.035,
    roughness: 0.88,
  });
  // Boulders and standing stones: warm grey with moss on the faces that look up.
  const mossyStoneMat = new THREE.MeshStandardMaterial({
    color: 0x9a8b78,
    bumpMap: textures.stoneBump,
    bumpScale: 0.035,
    roughness: 0.9,
  });
  mossyStoneMat.onBeforeCompile = (shader) => {
    shader.vertexShader = `varying vec3 vMossNormal;\nvarying vec3 vMossPos;\n${shader.vertexShader}`.replace(
      '#include <worldpos_vertex>',
      `#include <worldpos_vertex>
      vMossNormal = normalize(mat3(modelMatrix) * objectNormal);
      vMossPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
    );
    shader.fragmentShader = `varying vec3 vMossNormal;\nvarying vec3 vMossPos;\n${shader.fragmentShader}`.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      float mossNoise = sin(vMossPos.x * 3.1) * sin(vMossPos.z * 2.7) * 0.18;
      float moss = smoothstep(0.35, 0.75, vMossNormal.y + mossNoise);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.25, 0.37, 0.17), moss * 0.8);`,
    );
  };
  disposableMats.push(mossyStoneMat);
  const pondMat = new THREE.MeshStandardMaterial({ color: 0x4f97a0, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.9 });
  disposableMats.push(pondMat);
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe09c,
    emissive: 0xffa73d,
    emissiveIntensity: 1.35,
    roughness: 0.3,
  });
  const lanternBaseGeo = new THREE.CylinderGeometry(0.18, 0.24, 0.56, 8);
  const lanternCoreGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
  const lanternCapGeo = new THREE.ConeGeometry(0.28, 0.18, 6);
  disposableGeos.push(lanternBaseGeo, lanternCoreGeo, lanternCapGeo);
  disposableMats.push(stoneMat, lanternGlowMat);

  const bridgeLanternSpots: [number, number][] = [
    [bridgeCenterX + 2.2, 0.3],
    [bridgeCenterX - 2.2, 2.7],
  ];
  for (const [lx, lz] of bridgeLanternSpots) {
    const gy = groundHeightAt(lx, lz);
    const lg = new THREE.Group();
    lg.position.set(lx, gy, lz);
    const lBase = new THREE.Mesh(lanternBaseGeo, stoneMat);
    lBase.position.y = 0.28;
    lBase.castShadow = true;
    const lCore = new THREE.Mesh(lanternCoreGeo, lanternGlowMat);
    lCore.position.y = 0.67;
    const lCap = new THREE.Mesh(lanternCapGeo, stoneMat);
    lCap.position.y = 0.86;
    lg.add(lBase, lCore, lCap);
    scene.add(lg);
  }

  // The spring: a mossy rock ledge where the creek begins, with a little waterfall
  {
    const springY = groundHeightAt(SPRING.x, SPRING.z);
    const waterTop = creekWaterY(CREEK_NORTH_Z + 0.6);
    const rockGeo = new THREE.DodecahedronGeometry(1, 0);
    disposableGeos.push(rockGeo);
    const rocks: [number, number, number, number, number, number][] = [
      // x, z offsets from the spring, y, scale x/y/z
      [0, 0, 0.5, 2.3, 1.5, 1.4],
      [-2.0, 0.5, 0.3, 1.5, 1.1, 1.3],
      [2.0, 0.4, 0.3, 1.6, 1.0, 1.2],
      [-0.6, -1.4, 1.2, 1.7, 1.3, 1.2],
      [1.1, -1.2, 1.0, 1.3, 1.0, 1.0],
      [-2.9, 1.8, 0.1, 0.9, 0.6, 0.8],
      [2.8, 1.7, 0.1, 0.8, 0.55, 0.8],
    ];
    rocks.forEach(([ox, oz, oy, sx, sy, sz], i) => {
      const rock = new THREE.Mesh(rockGeo, i % 2 ? stoneMat : mossyStoneMat);
      rock.position.set(SPRING.x + ox, springY + oy, SPRING.z + oz);
      rock.scale.set(sx, sy, sz);
      rock.rotation.set(0.2 * i, 0.7 * i, 0.1 * i);
      rock.castShadow = true;
      rock.receiveShadow = true;
      scene.add(rock);
    });
    // Falling water: a sheet from the ledge down to the creek, with foam at its foot
    const fallTop = springY + 1.55;
    const fallHeight = fallTop - waterTop;
    const fallGeo = new THREE.PlaneGeometry(1.1, fallHeight, 1, 6);
    disposableGeos.push(fallGeo);
    const fallMat = new THREE.MeshStandardMaterial({
      color: 0xbfe6ea,
      emissive: 0x6fa9b4,
      emissiveIntensity: 0.25,
      roughness: 0.2,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
    });
    fallMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = creekUniforms.uTime;
      shader.fragmentShader = `uniform float uTime;\n${shader.fragmentShader}`.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float streak = sin(vViewPosition.x * 9.0) * 0.5 + 0.5;
        float flow = fract(vViewPosition.y * 1.6 + uTime * 1.8);
        diffuseColor.rgb += vec3(0.25) * smoothstep(0.7, 1.0, streak * flow);`,
      );
    };
    disposableMats.push(fallMat);
    const fall = new THREE.Mesh(fallGeo, fallMat);
    fall.position.set(creekCenterX(CREEK_NORTH_Z + 0.4), waterTop + fallHeight / 2, CREEK_NORTH_Z + 0.4);
    fall.rotation.x = -0.12;
    scene.add(fall);
    const foamGeo = new THREE.CircleGeometry(0.9, 18);
    foamGeo.rotateX(-Math.PI / 2);
    disposableGeos.push(foamGeo);
    const foamMat = new THREE.MeshStandardMaterial({ color: 0xf2f7f2, transparent: true, opacity: 0.55, roughness: 0.4 });
    disposableMats.push(foamMat);
    const foam = new THREE.Mesh(foamGeo, foamMat);
    foam.position.set(creekCenterX(CREEK_NORTH_Z + 0.9), waterTop + 0.03, CREEK_NORTH_Z + 0.9);
    foam.scale.set(1.3, 1, 0.8);
    scene.add(foam);
  }

  // The second crossing: flat stepping stones near the spring
  {
    const stoneTopGeo = new THREE.CylinderGeometry(1, 1.15, 0.3, 9);
    disposableGeos.push(stoneTopGeo);
    for (const st of STEPPING_STONE_SPOTS) {
      const top = creekWaterY(st.z) + STEPPING_STONE_LIFT;
      const stone = new THREE.Mesh(stoneTopGeo, mossyStoneMat);
      stone.scale.set(st.radius, 1, st.radius * 0.9);
      stone.position.set(st.x, top - 0.15, st.z);
      stone.rotation.y = st.x * 3.1;
      stone.castShadow = true;
      stone.receiveShadow = true;
      scene.add(stone);
    }
  }

  // 3. Woodland Cabin, Campfire, Trading Stall, Wishing Well, Garden Bed & Signpost
  const cabin = createCabinGroup(textures);
  scene.add(cabin.group);

  const campfire = createCampfireGroup(textures);
  scene.add(campfire.group);

  const tradingStall = createTradingStallGroup(textures);
  scene.add(tradingStall.group);

  const wishingWell = createWishingWellGroup(textures);
  scene.add(wishingWell);

  const gardenBed = createGardenBedGroup(textures);
  scene.add(gardenBed);
  // Extra stretches of bed east of it, bought as upgrades (6 and 8 plots).
  const gardenExtensions = GARDEN_EXTENSIONS.map(([x, z]) => {
    const g = createGardenExtensionGroup(textures, x, z);
    scene.add(g);
    return g;
  });

  const signpost = createSignpostGroup();
  scene.add(signpost);

  // 4. Instanced 3-Tier Pine Grove + Warm Autumn Birch Trees
  const treeCoords: { x: number; z: number; scale: number; tint: number }[] = [];
  const birchCoords: { x: number; z: number; scale: number; tint: number }[] = [];
  // Keep trees off the grove glade, the build plots and the creek.
  const keepTreeOut = (x: number, z: number): boolean => {
    if (Math.hypot(x - GROVE.x, z - GROVE.z) < GROVE.radius + 2.5) return true;
    if (BUILD_PLOTS.some((p) => Math.hypot(x - p.x, z - p.z) < p.radius + 1.5)) return true;
    if (Math.hypot(x - SPRING.x, z - SPRING.z) < 4.5) return true;
    return creekMask(z) > 0.05 && Math.abs(x - creekCenterX(z)) < 2.6;
  };
  const treeSpots: [number, number, number][] = [];
  // Outer tree line beyond the playable meadow
  for (let i = 0; i < 128; i++) {
    const angle = (i / 128) * Math.PI * 2 + (i % 3) * 0.03;
    const ringRadius = 48 + (i % 4) * 5.5 + Math.sin(i * 2.3) * 2.2;
    treeSpots.push([Math.cos(angle) * ringRadius, Math.sin(angle) * ringRadius, i]);
  }
  // Small copses dotted around the wider meadow (they have colliders, see worldMath)
  treeSpots.push(...COPSE_TREES);
  // Woods closing in where the creek fades out in the south (past the walkable edge)
  for (let k = 0; k < 14; k++) {
    const tz = CREEK_SOUTH_Z - 7 + k * 0.9;
    const side = k % 2 ? 1 : -1;
    const off = tz > CREEK_SOUTH_Z - 1 ? (k % 3) - 1 : side * (2.9 + (k % 3) * 0.8);
    treeSpots.push([creekCenterX(tz) + off, tz, 300 + k]);
  }
  for (const [x, z, i] of treeSpots) {
    if (keepTreeOut(x, z)) continue;

    if (i % 4 === 1) {
      birchCoords.push({
        x,
        z,
        scale: 0.88 + ((i * 29) % 26) / 100,
        tint: i % 8 === 1 ? 0xe6a84c : 0xd98448,
      });
    } else {
      treeCoords.push({
        x,
        z,
        scale: 0.86 + ((i * 37) % 30) / 100,
        tint: i % 3 === 0 ? 0x456944 : i % 3 === 1 ? 0x54784a : 0x3b5c40,
      });
    }
  }

  const totalTreeCount = treeCoords.length;
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.36, 2.3, 7);
  trunkGeo.translate(0, 1.15, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5d402c, roughness: 0.92 });
  const treeTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, totalTreeCount);
  treeTrunks.castShadow = true;

  const crownLowerGeo = new THREE.ConeGeometry(1.9, 2.8, 8);
  crownLowerGeo.translate(0, 2.9, 0);
  const crownMidGeo = new THREE.ConeGeometry(1.5, 2.4, 8);
  crownMidGeo.translate(0, 4.35, 0);
  const crownUpperGeo = new THREE.ConeGeometry(1.05, 2.1, 8);
  crownUpperGeo.translate(0, 5.7, 0);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 });
  addSeasonTint(crownMat, seasonTints.pines, 0.5, 'pines');

  const treeCrownsLower = new THREE.InstancedMesh(crownLowerGeo, crownMat, totalTreeCount);
  const treeCrownsMid = new THREE.InstancedMesh(crownMidGeo, crownMat, totalTreeCount);
  const treeCrownsUpper = new THREE.InstancedMesh(crownUpperGeo, crownMat, totalTreeCount);
  treeCrownsLower.castShadow = true;
  treeCrownsMid.castShadow = true;
  treeCrownsUpper.castShadow = true;

  disposableGeos.push(trunkGeo, crownLowerGeo, crownMidGeo, crownUpperGeo);
  disposableMats.push(trunkMat, crownMat);

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  treeCoords.forEach((t, idx) => {
    const gy = groundHeightAt(t.x, t.z);
    dummy.position.set(t.x, gy - 0.1, t.z);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    treeTrunks.setMatrixAt(idx, dummy.matrix);
    treeCrownsLower.setMatrixAt(idx, dummy.matrix);
    treeCrownsMid.setMatrixAt(idx, dummy.matrix);
    treeCrownsUpper.setMatrixAt(idx, dummy.matrix);
    col.setHex(t.tint);
    treeCrownsLower.setColorAt(idx, col);
    treeCrownsMid.setColorAt(idx, col.clone().offsetHSL(0, 0, 0.03));
    treeCrownsUpper.setColorAt(idx, col.clone().offsetHSL(0, 0, 0.06));
  });
  [treeTrunks, treeCrownsLower, treeCrownsMid, treeCrownsUpper].forEach((im) => {
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
  });
  scene.add(treeTrunks, treeCrownsLower, treeCrownsMid, treeCrownsUpper);

  const totalBirchCount = birchCoords.length;
  const birchTrunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 2.8, 7);
  birchTrunkGeo.translate(0, 1.4, 0);
  const birchTrunkMat = new THREE.MeshStandardMaterial({ color: 0xe6ddd0, roughness: 0.85 });
  const birchCanopyGeo = new THREE.DodecahedronGeometry(1.55, 1);
  birchCanopyGeo.translate(0, 3.65, 0);
  const birchCanopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 });
  addSeasonTint(birchCanopyMat, seasonTints.birches, 0.55, 'birches');

  const birchTrunks = new THREE.InstancedMesh(birchTrunkGeo, birchTrunkMat, totalBirchCount);
  const birchCanopies = new THREE.InstancedMesh(birchCanopyGeo, birchCanopyMat, totalBirchCount);
  birchTrunks.castShadow = true;
  birchCanopies.castShadow = true;
  disposableGeos.push(birchTrunkGeo, birchCanopyGeo);
  disposableMats.push(birchTrunkMat, birchCanopyMat);

  birchCoords.forEach((b, idx) => {
    const gy = groundHeightAt(b.x, b.z);
    dummy.position.set(b.x, gy - 0.08, b.z);
    dummy.rotation.set(0, idx * 1.1, 0);
    dummy.scale.set(b.scale, b.scale * 1.08, b.scale);
    dummy.updateMatrix();
    birchTrunks.setMatrixAt(idx, dummy.matrix);
    birchCanopies.setMatrixAt(idx, dummy.matrix);
    birchCanopies.setColorAt(idx, col.setHex(b.tint));
  });
  birchTrunks.instanceMatrix.needsUpdate = true;
  birchCanopies.instanceMatrix.needsUpdate = true;
  if (birchCanopies.instanceColor) birchCanopies.instanceColor.needsUpdate = true;
  birchTrunks.computeBoundingSphere();
  birchCanopies.computeBoundingSphere();
  scene.add(birchTrunks, birchCanopies);

  // 5. Swaying Instanced Meadow Grass Tufts + Vibrant Wildflowers (2 instanced draw calls)
  const grassCount = 2600;
  const grassGeo = createGrassTuftGeometry();
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.88,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  addGrassWind(grassMat, creekUniforms.uTime);
  addSeasonTint(grassMat, seasonTints.grass, 0.9, 'grass');
  const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
  grassInst.receiveShadow = true;
  // No corner shading or outlines on grass blades: they would read as dark scribbles.
  grassInst.userData.noGBuffer = true;
  disposableGeos.push(grassGeo);
  disposableMats.push(grassMat);

  const foliageKeepOutZones: [number, number, number][] = [
    [4.4, 2.8, 1.15],   // yard_garden plinth
    [-7.2, 0.2, 1.15],  // yard_creek plinth
    [4.6, 5.4, 1.15],   // yard_hearth plinth
    [6.4, -4.2, 1.8],   // trading stall
    [-6.4, -4.2, 1.6],  // wishing well
    [6.2, 0.2, 1.5],    // garden bed
    ...GARDEN_EXTENSIONS.map(([x, z]) => [x, z, 1.0] as [number, number, number]), // garden bed upgrades
    [7.82, -3.57, 0.8], // stall tea shelf (store level 2)
    [7.4, 3.6, 1.8],    // campfire
    [-2.4, 1.6, 0.9],   // signpost
    ...Object.values(SLOT_DATA)
      .filter((d): d is (typeof d & { x: number; z: number }) => (d.area === 'yard' || d.area === 'grove') && 'x' in d)
      .map((d) => [d.x, d.z, 1.15] as [number, number, number]),
    ...BUILD_PLOTS.map((p) => [p.x, p.z, p.radius] as [number, number, number]),
  ];
  const isClearForFoliage = (fx: number, fz: number): boolean => {
    if (fx > -5.5 && fx < 5.5 && fz > -12.5 && fz < -1.8) return false;
    if (creekMask(fz) > 0.05 && Math.abs(fx - creekCenterX(fz)) < 2.4) return false;
    if (STEPPING_STONE_SPOTS.some((st) => Math.hypot(fx - st.x, fz - st.z) < 1.0)) return false;
    for (const [kx, kz, kr] of foliageKeepOutZones) {
      if (Math.hypot(fx - kx, fz - kz) < kr) return false;
    }
    return true;
  };

  // Tufts gather in drifts (noise), thin out on paths, and take the ground's own
  // tint so they melt into it. Placement order is random, so drawing fewer on
  // lower quality thins them evenly.
  const grassRand = seededRandom(1337);
  const grassTint = new THREE.Color();
  let placedGrass = 0;
  for (let i = 0; i < 16000 && placedGrass < grassCount; i++) {
    const a = grassRand() * Math.PI * 2;
    const r = 2.6 + Math.sqrt(grassRand()) * 41;
    const gx = Math.cos(a) * r;
    const gz = Math.sin(a) * r;
    const drift = fbm2(gx * 0.16 + 11.0, gz * 0.16 - 4.0);
    if (grassRand() > smoothstep01(0.25, 0.62, drift)) continue;
    if (!isClearForFoliage(gx, gz)) continue;
    const onPath = Math.min(
      pointToSegmentDist(gx, gz, 0, -2.0, 7.2, 3.4),
      pointToSegmentDist(gx, gz, 0, -2.0, 6.2, -3.5),
      pointToSegmentDist(gx, gz, 0, -2.0, -8.5, 1.5),
    );
    if (onPath < 1.2) continue;
    // Keep herbs clear so they stay easy to spot.
    if (HERB_SPAWNS.some((h) => Math.hypot(gx - h.x, gz - h.z) < 0.9)) continue;

    const gy = groundHeightAt(gx, gz);
    dummy.position.set(gx, gy - 0.03, gz);
    dummy.rotation.set(0, grassRand() * Math.PI * 2, 0);
    const sz = 0.7 + grassRand() * 0.45;
    dummy.scale.set(sz, sz * (0.75 + drift * 0.55), sz);
    dummy.updateMatrix();
    grassInst.setMatrixAt(placedGrass, dummy.matrix);
    const tone = fbm2(gx * 0.19 - 7.3, gz * 0.19 + 2.2);
    grassTint.copy(GRASS_DEEP).lerp(GRASS_SUNNY, 0.35 + drift * 0.5).lerp(GRASS_STRAW, smoothstep01(0.6, 0.85, tone) * 0.5);
    grassTint.offsetHSL(0, 0.04, 0.05);
    grassInst.setColorAt(placedGrass, grassTint);
    placedGrass++;
  }
  grassInst.count = placedGrass;
  const totalGrassCount = placedGrass;
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  grassInst.computeBoundingSphere();
  scene.add(grassInst);

  // Wildflower blossoms dotted across meadow clearing
  const flowerCount = 240;
  const flowerGeo = new THREE.DodecahedronGeometry(0.085, 0);
  flowerGeo.translate(0, 0.2, 0);
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  disposableGeos.push(flowerGeo);
  disposableMats.push(flowerMat);
  const flowerPalette = [0xf7cf5c, 0xf08c65, 0xb59ae0, 0xfdf1d6];

  let placedFlowers = 0;
  for (let i = 0; i < 640 && placedFlowers < flowerCount; i++) {
    const a = (i * 2.39996 + 0.8) % (Math.PI * 2);
    const r = 4.2 + ((i * 13.7) % 38);
    const fx = Math.cos(a) * r;
    const fz = Math.sin(a) * r;
    if (!isClearForFoliage(fx, fz)) continue;

    const fy = groundHeightAt(fx, fz);
    dummy.position.set(fx, fy, fz);
    dummy.rotation.set(0, i * 1.3, 0);
    dummy.scale.setScalar(0.85 + (i % 4) * 0.14);
    dummy.updateMatrix();
    flowerInst.setMatrixAt(placedFlowers, dummy.matrix);
    flowerInst.setColorAt(placedFlowers, col.setHex(flowerPalette[i % flowerPalette.length]));
    placedFlowers++;
  }
  flowerInst.count = placedFlowers;
  flowerInst.instanceMatrix.needsUpdate = true;
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
  flowerInst.computeBoundingSphere();
  scene.add(flowerInst);

  // Decorative perimeter boulders + mossy fallen logs + scarlet mushrooms
  const rockGeo = new THREE.DodecahedronGeometry(1.05, 0);
  const rockCoords: [number, number, number][] = [
    [-9.5, -7.5, 1.15],
    [11.2, -6.4, 1.3],
    [12.6, 7.2, 1.1],
    [-13.8, 6.4, 1.2],
  ];
  disposableGeos.push(rockGeo);
  for (const [rx, rz, rs] of rockCoords) {
    const rock = new THREE.Mesh(rockGeo, mossyStoneMat);
    rock.position.set(rx, groundHeightAt(rx, rz) + 0.4 * rs, rz);
    rock.scale.set(rs, rs * 0.72, rs * 0.9);
    rock.rotation.set(0.2, rx, 0.15);
    rock.castShadow = true;
    rock.receiveShadow = true;
    scene.add(rock);
  }

  const fallenLogGeo = new THREE.CylinderGeometry(0.18, 0.22, 2.2, 8);
  const shroomStemGeo = new THREE.CylinderGeometry(0.035, 0.045, 0.18, 6);
  const shroomCapGeo = new THREE.SphereGeometry(0.11, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const shroomStemMat = new THREE.MeshStandardMaterial({ color: 0xf4ead8, roughness: 0.85 });
  const shroomCapMat = new THREE.MeshStandardMaterial({ color: 0xd95843, roughness: 0.65 });
  disposableGeos.push(fallenLogGeo, shroomStemGeo, shroomCapGeo);
  disposableMats.push(shroomStemMat, shroomCapMat);

  const logSpots: [number, number, number][] = [
    [-15.2, -3.5, 0.4],
    [13.4, 3.2, -0.7],
    [-4.2, 14.5, 1.1],
  ];
  for (const [lx, lz, rot] of logSpots) {
    const gy = groundHeightAt(lx, lz);
    const log = new THREE.Mesh(fallenLogGeo, trunkMat);
    log.position.set(lx, gy + 0.15, lz);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = rot;
    log.castShadow = true;
    scene.add(log);

    for (let m = 0; m < 2; m++) {
      const mx = lx + (m === 0 ? -0.35 : 0.35);
      const mz = lz + (m === 0 ? 0.3 : -0.25);
      const my = groundHeightAt(mx, mz);
      const st = new THREE.Mesh(shroomStemGeo, shroomStemMat);
      st.position.set(mx, my + 0.09, mz);
      const cp = new THREE.Mesh(shroomCapGeo, shroomCapMat);
      cp.position.set(mx, my + 0.18, mz);
      scene.add(st, cp);
    }
  }

  // 6. Gatherable Herb Nodes
  const ringGeo = new THREE.RingGeometry(0.42, 0.52, 20);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffdf8d,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  disposableGeos.push(ringGeo);
  disposableMats.push(ringMat);

  const herbNodes: HerbNode[] = HERB_SPAWNS.map((spawn, i) => {
    // Lotus floats on the pond's water, the rest grows on the ground
    const gy = groundHeightAt(spawn.x, spawn.z) + (spawn.area === 'pond' ? POND_WATER_LIFT : 0);
    const mesh = createHerbCluster(spawn.herbId);
    mesh.position.set(spawn.x, gy, spawn.z);
    scene.add(mesh);

    const ring = new THREE.Mesh(ringGeo, ringMat.clone());
    ring.position.set(spawn.x, gy + 0.03, spawn.z);
    scene.add(ring);

    return {
      id: spawn.id,
      herbId: spawn.herbId,
      indexOfHerb: HERB_SPAWNS.slice(0, i).filter((s) => s.herbId === spawn.herbId).length,
      area: spawn.area,
      mesh,
      ring,
      position: new THREE.Vector3(spawn.x, gy, spawn.z),
      respawnTimer: 0,
      collected: false,
      active: true,
    };
  });

  // 7. Decor spots: porch (from the cabin model), yard and grove plinths, and the cabin room
  const yardPlinthGeo = new THREE.CylinderGeometry(0.55, 0.62, 0.1, 12);
  disposableGeos.push(yardPlinthGeo);

  const interior = buildCabinInterior(textures, disposableGeos, disposableMats);
  scene.add(interior.group);

  const placementSlotPositions = {} as Record<PlacementSlotId, THREE.Vector3>;
  const upgradeSlotPlinths: Partial<Record<PlacementSlotId, THREE.Mesh>> = {};
  for (const slotId of Object.keys(SLOT_DATA) as PlacementSlotId[]) {
    const d = SLOT_DATA[slotId] as { area: string; x?: number; z?: number };
    if (d.area === 'porch') {
      placementSlotPositions[slotId] = cabin.porchSlotPositions[slotId as 'porch_left'].clone();
    } else if (d.area === 'cabin') {
      placementSlotPositions[slotId] = interior.slotPositions[slotId as keyof typeof interior.slotPositions].clone();
    } else {
      const x = d.x!;
      const z = d.z!;
      const pos = new THREE.Vector3(x, groundHeightAt(x, z) + 0.1, z);
      placementSlotPositions[slotId] = pos;
      const plinth = new THREE.Mesh(yardPlinthGeo, stoneMat);
      plinth.position.set(pos.x, pos.y - 0.05, pos.z);
      plinth.receiveShadow = true;
      plinth.castShadow = true;
      scene.add(plinth);
      if (slotUpgrade(slotId)) {
        // Shown once its upgrade is bought, so it stays out of the static batch
        plinth.visible = false;
        upgradeSlotPlinths[slotId] = plinth;
      }
    }
  }

  // The pond on the west bank lot (upgrade pond): water, a ring of stones and reeds
  const westPond = new THREE.Group();
  westPond.visible = false;
  {
    const py = groundHeightAt(POND.x, POND.z);
    westPond.position.set(POND.x, py, POND.z);
    const waterGeo = new THREE.CircleGeometry(POND.radius, 36);
    waterGeo.rotateX(-Math.PI / 2);
    disposableGeos.push(waterGeo);
    const water = new THREE.Mesh(waterGeo, pondMat);
    water.position.y = POND_WATER_LIFT;
    water.receiveShadow = true;
    westPond.add(water);
    const rimGeo = new THREE.DodecahedronGeometry(0.32, 0);
    disposableGeos.push(rimGeo);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      const rr = POND.radius + 0.08 + (i % 3) * 0.06;
      const stone = new THREE.Mesh(rimGeo, i % 4 === 0 ? mossyStoneMat : stoneMat);
      stone.position.set(Math.cos(a) * rr, 0.04, Math.sin(a) * rr);
      stone.scale.set(1 + (i % 2) * 0.3, 0.45, 0.8);
      stone.rotation.y = a;
      stone.receiveShadow = true;
      westPond.add(stone);
    }
    const reedMat = new THREE.MeshStandardMaterial({ color: 0x6f8f4a, roughness: 0.85 });
    const cattailMat = new THREE.MeshStandardMaterial({ color: 0x6b4428, roughness: 0.9 });
    disposableMats.push(reedMat, cattailMat);
    const reedGeo = new THREE.CylinderGeometry(0.015, 0.025, 1, 4);
    const cattailGeo = new THREE.CapsuleGeometry(0.035, 0.14, 2, 6);
    disposableGeos.push(reedGeo, cattailGeo);
    for (const [ang, count] of [[2.2, 7], [4.0, 5], [5.6, 6]] as const) {
      for (let k = 0; k < count; k++) {
        const a = ang + (k - count / 2) * 0.07;
        const rr = POND.radius - 0.25 + (k % 2) * 0.2;
        const h = 0.8 + (k % 3) * 0.25;
        const reed = new THREE.Mesh(reedGeo, reedMat);
        reed.scale.y = h;
        reed.position.set(Math.cos(a) * rr, h / 2, Math.sin(a) * rr);
        reed.rotation.z = ((k % 3) - 1) * 0.08;
        westPond.add(reed);
        if (k % 2 === 0) {
          const tail = new THREE.Mesh(cattailGeo, cattailMat);
          tail.position.set(reed.position.x, h - 0.05, reed.position.z);
          westPond.add(tail);
        }
      }
    }
  }
  // A little brook from the creek feeds the pond (shown with it)
  {
    const startZ = 13.4;
    const start = new THREE.Vector2(creekCenterX(startZ) - 1.0, startZ);
    const end = new THREE.Vector2(POND.x + POND.radius - 0.3, POND.z - 0.3);
    const steps = 28;
    const brookPos: number[] = [];
    const brookIdx: number[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cx = start.x + (end.x - start.x) * t;
      const cz = start.y + (end.y - start.y) * t + Math.sin(t * Math.PI * 2) * 0.9;
      // direction for the ribbon's sides
      const nt = Math.min(1, t + 1 / steps);
      const nx = start.x + (end.x - start.x) * nt - cx;
      const nz = start.y + (end.y - start.y) * nt + Math.sin(nt * Math.PI * 2) * 0.9 - cz;
      const nl = Math.hypot(nx, nz) || 1;
      const half = 0.32 + 0.12 * Math.sin(t * 9);
      for (const side of [-1, 1]) {
        const px = cx + (-nz / nl) * half * side;
        const pz = cz + (nx / nl) * half * side;
        const py = Math.max(groundHeightAt(px, pz), creekWaterY(pz) + 0.01) + 0.035;
        brookPos.push(px - westPond.position.x, py - westPond.position.y, pz - westPond.position.z);
      }
      if (i < steps) {
        const k = i * 2;
        brookIdx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    const brookGeo = new THREE.BufferGeometry();
    brookGeo.setAttribute('position', new THREE.Float32BufferAttribute(brookPos, 3));
    brookGeo.setIndex(brookIdx);
    brookGeo.computeVertexNormals();
    disposableGeos.push(brookGeo);
    const brookMat = pondMat.clone();
    brookMat.side = THREE.DoubleSide;
    disposableMats.push(brookMat);
    const brook = new THREE.Mesh(brookGeo, brookMat);
    brook.receiveShadow = true;
    westPond.add(brook);
  }
  scene.add(westPond);

  // 8. The grove across the creek: a ring of standing stones, a pond and glowing mushrooms
  const grovePondGeo = new THREE.CircleGeometry(1.5, 24);
  grovePondGeo.rotateX(-Math.PI / 2);
  disposableGeos.push(grovePondGeo);
  const pondX = GROVE.x - 1.0;
  const pondZ = GROVE.z + 2.6;
  const pond = new THREE.Mesh(grovePondGeo, pondMat);
  pond.position.set(pondX, groundHeightAt(pondX, pondZ) + 0.03, pondZ);
  scene.add(pond);
  const standingStoneGeo = new THREE.BoxGeometry(0.5, 1.6, 0.36);
  disposableGeos.push(standingStoneGeo);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.4;
    const sx = GROVE.x + Math.cos(a) * (GROVE.radius + 0.6);
    const sz = GROVE.z + Math.sin(a) * (GROVE.radius + 0.6);
    if (Math.abs(sz - BRIDGE_Z) < 1.8 && sx > GROVE.x) continue; // leave the path from the bridge open
    const stone = new THREE.Mesh(standingStoneGeo, mossyStoneMat);
    stone.position.set(sx, groundHeightAt(sx, sz) + 0.7, sz);
    stone.rotation.set(0.05, -a, 0.04 * (i % 3));
    stone.scale.y = 0.75 + (i % 3) * 0.2;
    stone.castShadow = true;
    scene.add(stone);
  }
  const glowCapMat = new THREE.MeshStandardMaterial({ color: 0x9ad8ff, emissive: 0x5fb8ff, emissiveIntensity: 1.3, roughness: 0.5 });
  disposableMats.push(glowCapMat);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const r = 1.4 + (i % 4) * 0.9;
    const mx = GROVE.x + Math.cos(a) * r;
    const mz = GROVE.z + Math.sin(a) * r;
    if (Math.hypot(mx - pondX, mz - pondZ) < 1.8) continue;
    const my = groundHeightAt(mx, mz);
    const st = new THREE.Mesh(shroomStemGeo, shroomStemMat);
    st.position.set(mx, my + 0.09, mz);
    const cp = new THREE.Mesh(shroomCapGeo, glowCapMat);
    cp.position.set(mx, my + 0.18, mz);
    scene.add(st, cp);
  }

  // Bramble wall on the far side of the footbridge, until the first milestone
  const groveGate = new THREE.Group();
  const gateX = westBankX(BRIDGE_Z) + 0.6;
  const groveGatePos = new THREE.Vector3(gateX, groundHeightAt(gateX, BRIDGE_Z), BRIDGE_Z);
  groveGate.position.copy(groveGatePos);
  const brambleGeo = new THREE.DodecahedronGeometry(0.55, 0);
  const berryGeo = new THREE.SphereGeometry(0.06, 6, 5);
  const brambleMat = new THREE.MeshStandardMaterial({ color: 0x3f5a35, roughness: 0.95 });
  const berryMat = new THREE.MeshStandardMaterial({ color: 0xb3324a, roughness: 0.5 });
  disposableGeos.push(brambleGeo, berryGeo);
  disposableMats.push(brambleMat, berryMat);
  for (let i = -3; i <= 3; i++) {
    const b = new THREE.Mesh(brambleGeo, brambleMat);
    b.position.set((i % 2) * 0.2, 0.45 + (i % 2 ? 0.1 : 0), i * 0.55);
    b.scale.set(0.9, 1.1 + (Math.abs(i) % 2) * 0.3, 0.9);
    b.rotation.y = i;
    b.castShadow = true;
    groveGate.add(b);
    const berry = new THREE.Mesh(berryGeo, berryMat);
    berry.position.set(0.45, 0.6 + (i % 3) * 0.15, i * 0.55 + 0.1);
    groveGate.add(berry);
  }
  scene.add(groveGate);

  const slotMarkerGeo = new THREE.RingGeometry(0.32, 0.4, 18);
  slotMarkerGeo.rotateX(-Math.PI / 2);
  disposableGeos.push(slotMarkerGeo);

  const placementSlots = {} as Record<PlacementSlotId, THREE.Group>;
  const placementMarkers = {} as Record<PlacementSlotId, THREE.Mesh>;

  (Object.keys(placementSlotPositions) as PlacementSlotId[]).forEach((slotId) => {
    const pos = placementSlotPositions[slotId];
    const slotGroup = new THREE.Group();
    slotGroup.position.copy(pos);
    const look = SLOT_DATA[slotId] as { turn?: number; scale?: number };
    slotGroup.rotation.y = (look.turn ?? 0) * Math.PI * 2;
    slotGroup.scale.setScalar(look.scale ?? 1);
    scene.add(slotGroup);
    placementSlots[slotId] = slotGroup;

    const markerMat = new THREE.MeshBasicMaterial({
      color: 0xf4cc7a,
      transparent: true,
      opacity: 0.46,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    disposableMats.push(markerMat);

    const marker = new THREE.Mesh(slotMarkerGeo, markerMat);
    marker.position.set(pos.x, pos.y + 0.03, pos.z);
    scene.add(marker);
    placementMarkers[slotId] = marker;
  });

  // Bake everything that never moves into one mesh per material.
  // Clouds rotate as a whole, so their puffs are batched inside their own group.
  const cloudBatch = batchStaticMeshes(clouds);
  // Herb clusters sway and hide as a whole: batch each one inside its own group.
  for (const node of herbNodes) {
    disposableGeos.push(...batchStaticMeshes(node.mesh).geometries);
  }
  const sceneBatch = batchStaticMeshes(scene, {
    exclude: [
      clouds,
      campfire.flameGroup,
      ...herbNodes.flatMap((n) => [n.mesh, n.ring]),
      groveGate,
      ...Object.values(placementSlots),
      ...Object.values(placementMarkers),
    ],
  });
  disposableGeos.push(...cloudBatch.geometries, ...sceneBatch.geometries);

  // Pine crowns are widest low down; birch crowns are round and sit higher.
  const cameraObstacles: CameraObstacle[] = [
    ...treeCoords.map((t) => {
      const gy = groundHeightAt(t.x, t.z);
      return { x: t.x, z: t.z, radius: 1.15 * t.scale, base: gy - 0.5, top: gy + 6.6 * t.scale };
    }),
    ...birchCoords.map((b) => {
      const gy = groundHeightAt(b.x, b.z);
      return { x: b.x, z: b.z, radius: 1.1 * b.scale, base: gy - 0.5, top: gy + 5.2 * b.scale * 1.08 };
    }),
  ];

  return {
    cameraObstacles,
    cabin,
    campfire,
    herbNodes,
    placementSlots,
    placementMarkers,
    placementSlotPositions,
    storeStallPos: tradingStall.position,
    interior,
    groveGate,
    groveGatePos,
    cabinDoorPos: new THREE.Vector3(0, 0.34, -4.7),
    creekUniforms,
    clouds,
    cloudMat,
    skyDome,
    skyUniforms: skyMat.uniforms as WorldHandles['skyUniforms'],
    sunSprite,
    lanternGlowMat,
    seasonTints,
    flowers: flowerInst,
    totalFlowerCount: placedFlowers,
    gardenPlots: [
      [6.2 - 0.52, 0.2 - 0.18],
      [6.2 - 0.17, 0.2 + 0.18],
      [6.2 + 0.18, 0.2 - 0.18],
      [6.2 + 0.53, 0.2 + 0.18],
      ...GARDEN_EXTENSIONS.flatMap(([x, z]) => [
        [x - 0.18, z - 0.18],
        [x + 0.18, z + 0.18],
      ]),
    ].map(([x, z]) => new THREE.Vector3(x, 0.38, z)),
    gardenBedPos: new THREE.Vector3(6.2, 0, 0.2),
    gardenExtensions,
    stallLevel2: tradingStall.level2,
    stallLevel3: tradingStall.level3,
    upgradeSlotPlinths,
    pond: westPond,
    setSkyRadius: (radius: number) => skyDome.scale.setScalar(radius),
    grass: grassInst,
    totalGrassCount,
    treeTrunks,
    treeCrownsLower,
    treeCrownsMid,
    treeCrownsUpper,
    birchTrunks,
    birchCanopies,
    totalTreeCount,
    totalBirchCount,
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}

function pointToSegmentDist(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq)) : 0;
  const cx = ax + t * vx;
  const cz = az + t * vz;
  return Math.hypot(px - cx, pz - cz);
}

const GRASS_DEEP = new THREE.Color(0x58823f);
const GRASS_SUNNY = new THREE.Color(0x8fb257);
const GRASS_STRAW = new THREE.Color(0xb5b065);
const GRASS_CLOVER = new THREE.Color(0x4a7038);
const PATH_DIRT = new THREE.Color(0xb88f62);
const PATH_DIRT_DARK = new THREE.Color(0x9a7450);
const CREEK_BANK = new THREE.Color(0xa99272);
/** The rocks the creek springs from, just north of where its water starts. */
const SPRING = { x: creekCenterX(CREEK_NORTH_Z - 1.6), z: CREEK_NORTH_Z - 1.6 };

/** smoothstep that also works with edge0 > edge1 (falling edge). */
function smoothstep01(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
