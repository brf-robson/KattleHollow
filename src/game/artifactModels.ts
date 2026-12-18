import * as THREE from 'three';
import type { ArtifactId } from './types';
import type { ProceduralTextureSet } from './textures';
import { ARTIFACT_ITEMS } from './cozyLoop';
import { createHerbCluster } from './models';

/**
 * 3-to-8 part craftable & purchasable artifacts for porch and yard pedestals.
 */
export function createArtifactMesh(
  artifactId: ArtifactId,
  textures?: ProceduralTextureSet,
  accentCss: string = ARTIFACT_ITEMS[artifactId].variants[0],
): THREE.Group {
  const g = new THREE.Group();
  const accent = new THREE.Color(accentCss);
  const accentMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.7, metalness: 0.03 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xc9a882, roughness: 0.78, metalness: 0.02 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3e2b, roughness: 0.8, metalness: 0.05 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8d877d, roughness: 0.9, metalness: 0.04 });

  if (artifactId === 'star_lantern') {
    // A slim post with a hook, and a glass star that glows in the chosen colour
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 1.15, 7), darkWoodMat);
    post.position.y = 0.575;
    post.castShadow = true;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.08, 8), stoneMat);
    foot.position.y = 0.04;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.035, 0.035), darkWoodMat);
    arm.position.set(0.15, 1.12, 0);
    const starMat = new THREE.MeshStandardMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: 1.5,
      roughness: 0.25,
    });
    const star = new THREE.Group();
    star.position.set(0.3, 0.9, 0);
    for (let i = 0; i < 5; i++) {
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 4), starMat);
      const a = (i / 5) * Math.PI * 2;
      ray.position.set(Math.sin(a) * 0.07, Math.cos(a) * 0.07, 0);
      ray.rotation.z = -a;
      star.add(ray);
    }
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), starMat);
    core.scale.z = 0.6;
    star.add(core);
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 4), darkWoodMat);
    string.position.set(0.3, 1.05, 0);
    g.add(foot, post, arm, string, star);
    return g;
  }

  if (artifactId === 'birch_stool') {
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.07, 12), accentMat);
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
        color: accent,
        emissive: accent.clone().multiplyScalar(0.85),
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
          color: accent,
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
      accentMat,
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
      new THREE.MeshStandardMaterial({ color: accent, roughness: 0.92 }),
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
    stoneMat.color.copy(accent);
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
    const capMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.65 });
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
    const vaneColors = [accent.getHex(), 0xf4c95d, accent.getHex(), 0x9b80c7];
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
    const copperMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.22, metalness: 0.85 });
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 14), copperMat);
    plate.position.y = 0.96;
    const gnomon = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 4), copperMat);
    gnomon.position.set(0, 1.04, -0.02);
    gnomon.rotation.x = -0.35;
    g.add(plinth, col, cap, plate, gnomon);
    return g;
  }

  if (artifactId === 'honeybee_hive') {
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
    new THREE.MeshStandardMaterial({ color: accent, roughness: 0.88 }),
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

  return createPhase2Artifact(artifactId, g, accent, accentMat, { woodMat, darkWoodMat, stoneMat }, textures);
}


interface SharedMats {
  woodMat: THREE.MeshStandardMaterial;
  darkWoodMat: THREE.MeshStandardMaterial;
  stoneMat: THREE.MeshStandardMaterial;
}

function glowMat(color: THREE.Color, intensity: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.35 });
}

/** Adds each object; three.js logs an error for g.add() with nothing to add (store thumbnails have no halos). */
function addEach(g: THREE.Object3D, objects: THREE.Object3D[]): void {
  if (objects.length > 0) g.add(...objects);
}

function halo(textures: ProceduralTextureSet | undefined, color: THREE.Color, y: number, size: number): THREE.Object3D[] {
  if (!textures) return [];
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.glowHalo,
      color,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sprite.position.y = y;
  sprite.scale.setScalar(size);
  return [sprite];
}

function box(w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

function cyl(rt: number, rb: number, h: number, mat: THREE.Material, x = 0, y = 0, z = 0, seg = 10): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

function ball(r: number, mat: THREE.Material, x = 0, y = 0, z = 0, seg = 8): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(5, seg - 2)), mat);
  m.position.set(x, y, z);
  return m;
}

/** Models for the decor pieces added in Phase 2. `accent` paints the main part. */
function createPhase2Artifact(
  artifactId: ArtifactId,
  g: THREE.Group,
  accent: THREE.Color,
  accentMat: THREE.MeshStandardMaterial,
  { woodMat, darkWoodMat, stoneMat }: SharedMats,
  textures?: ProceduralTextureSet,
): THREE.Group {
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf2ede4, roughness: 0.25 });

  switch (artifactId) {
    case 'porcelain_teapot': {
      g.add(box(0.56, 0.05, 0.4, woodMat, 0, 0.42));
      for (const [x, z] of [[-0.24, -0.16], [0.24, -0.16], [-0.24, 0.16], [0.24, 0.16]]) {
        g.add(cyl(0.025, 0.025, 0.42, darkWoodMat, x, 0.21, z, 6));
      }
      const pot = ball(0.15, accentMat, -0.06, 0.58, 0, 12);
      pot.scale.y = 0.85;
      g.add(pot, ball(0.04, accentMat, -0.06, 0.72, 0));
      const spout = cyl(0.02, 0.035, 0.16, accentMat, 0.1, 0.6, 0, 6);
      spout.rotation.z = -0.9;
      g.add(spout);
      g.add(cyl(0.045, 0.035, 0.07, porcelain, 0.17, 0.48, 0.1), cyl(0.045, 0.035, 0.07, porcelain, 0.17, 0.48, -0.1));
      return g;
    }
    case 'drying_rack': {
      for (const x of [-0.42, 0.42]) {
        const leg = cyl(0.03, 0.035, 1.15, darkWoodMat, x, 0.57, 0, 6);
        g.add(leg);
      }
      g.add(cyl(0.025, 0.025, 0.95, woodMat, 0, 1.1, 0, 6));
      g.children[g.children.length - 1].rotation.z = Math.PI / 2;
      const leaf = new THREE.MeshStandardMaterial({ color: 0x6b8a4e, roughness: 0.85 });
      for (let i = 0; i < 4; i++) {
        const x = -0.3 + i * 0.2;
        const bundle = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 6), i % 2 ? accentMat : leaf);
        bundle.position.set(x, 0.88, 0);
        bundle.rotation.x = Math.PI;
        g.add(bundle, cyl(0.006, 0.006, 0.08, darkWoodMat, x, 1.06, 0, 4));
      }
      return g;
    }
    case 'quilted_armchair': {
      g.add(box(0.7, 0.26, 0.62, accentMat, 0, 0.27));
      g.add(box(0.7, 0.62, 0.16, accentMat, 0, 0.62, -0.25));
      g.add(box(0.14, 0.38, 0.62, accentMat, -0.33, 0.48), box(0.14, 0.38, 0.62, accentMat, 0.33, 0.48));
      const patch = new THREE.MeshStandardMaterial({ color: accent.clone().offsetHSL(0.08, 0, 0.12), roughness: 0.9 });
      g.add(box(0.5, 0.06, 0.46, patch, 0, 0.43, 0.04));
      for (const [x, z] of [[-0.28, -0.24], [0.28, -0.24], [-0.28, 0.24], [0.28, 0.24]]) {
        g.add(cyl(0.035, 0.03, 0.14, darkWoodMat, x, 0.07, z, 6));
      }
      return g;
    }
    case 'moon_lamp': {
      g.add(cyl(0.16, 0.2, 0.08, darkWoodMat, 0, 0.04, 0));
      const stem = cyl(0.035, 0.05, 0.9, darkWoodMat, 0.03, 0.48, 0, 6);
      stem.rotation.z = 0.08;
      g.add(stem);
      g.add(ball(0.2, glowMat(accent, 1.4), 0.08, 1.06, 0, 14));
      addEach(g, halo(textures, accent, 1.06, 1.4));
      return g;
    }
    case 'firefly_jar': {
      g.add(cyl(0.18, 0.2, 0.36, stoneMat, 0, 0.18, 0));
      const glass = new THREE.MeshStandardMaterial({
        color: 0xdff2f0,
        roughness: 0.05,
        transparent: true,
        opacity: 0.35,
      });
      g.add(cyl(0.13, 0.13, 0.3, glass, 0, 0.51, 0, 12));
      g.add(cyl(0.14, 0.14, 0.04, darkWoodMat, 0, 0.68, 0));
      const bug = glowMat(accent, 2);
      for (const [x, y, z] of [[0.04, 0.45, 0.03], [-0.05, 0.53, -0.02], [0.02, 0.6, -0.05], [-0.03, 0.42, 0.05]]) {
        g.add(ball(0.022, bug, x, y, z, 6));
      }
      addEach(g, halo(textures, accent, 0.52, 0.9));
      return g;
    }
    case 'wind_chime': {
      g.add(cyl(0.15, 0.2, 0.1, stoneMat, 0, 0.05, 0));
      g.add(cyl(0.035, 0.04, 1.3, darkWoodMat, 0, 0.7, 0, 6));
      const arm = box(0.6, 0.04, 0.04, darkWoodMat, 0.2, 1.32, 0);
      g.add(arm);
      g.add(cyl(0.12, 0.12, 0.03, woodMat, 0.36, 1.2, 0, 12));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const len = 0.22 + (i % 3) * 0.07;
        g.add(cyl(0.012, 0.012, len, accentMat, 0.36 + Math.cos(a) * 0.08, 1.15 - len / 2, Math.sin(a) * 0.08, 6));
      }
      const tail = ball(0.05, new THREE.MeshStandardMaterial({ color: 0xd9763e }), 0.36, 0.86, 0);
      g.add(tail);
      return g;
    }
    case 'apple_basket': {
      const basketMat = new THREE.MeshStandardMaterial({ color: 0xb98a52, roughness: 0.95 });
      const basket = cyl(0.3, 0.22, 0.28, basketMat, 0, 0.14, 0, 12);
      g.add(basket);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.02, 6, 16, Math.PI), basketMat);
      handle.position.y = 0.28;
      g.add(handle);
      const leaf = new THREE.MeshStandardMaterial({ color: 0x5f8a43 });
      const spots: [number, number][] = [[0, 0], [0.13, 0.08], [-0.12, 0.09], [0.08, -0.13], [-0.1, -0.1]];
      spots.forEach(([x, z], i) => {
        g.add(ball(0.09, accentMat, x, 0.32 + (i === 0 ? 0.05 : 0), z, 10));
        if (i < 2) g.add(ball(0.025, leaf, x + 0.03, 0.42 + (i === 0 ? 0.05 : 0), z));
      });
      return g;
    }
    case 'book_stack': {
      const colours = [accent, accent.clone().offsetHSL(0.1, 0, 0.08), accent.clone().offsetHSL(-0.1, -0.1, -0.05)];
      let y = 0;
      for (let i = 0; i < 4; i++) {
        const h = 0.08 + (i % 2) * 0.03;
        const book = box(0.5 - i * 0.04, h, 0.36 - i * 0.02, new THREE.MeshStandardMaterial({ color: colours[i % 3] }), 0, y + h / 2, 0);
        book.rotation.y = (i % 2 ? 0.18 : -0.12) * (i + 1) * 0.5;
        g.add(book);
        g.add(box(0.48 - i * 0.04, h * 0.8, 0.02, porcelain, 0, y + h / 2, 0.17 - i * 0.01));
        y += h;
      }
      g.add(cyl(0.04, 0.04, 0.14, porcelain, 0.05, y + 0.07, 0));
      const flame = glowMat(new THREE.Color(0xffc36d), 2);
      g.add(ball(0.025, flame, 0.05, y + 0.17, 0, 6));
      addEach(g, halo(textures, new THREE.Color(0xffc36d), y + 0.17, 0.5));
      return g;
    }
    case 'flower_wreath': {
      g.add(cyl(0.14, 0.18, 0.08, darkWoodMat, 0, 0.04, 0));
      g.add(cyl(0.025, 0.03, 0.62, darkWoodMat, 0, 0.35, 0, 6));
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.26, 0.05, 8, 20),
        new THREE.MeshStandardMaterial({ color: 0x6b8f4a, roughness: 0.9 }),
      );
      ring.position.y = 0.92;
      ring.castShadow = true;
      g.add(ring);
      const centre = new THREE.MeshStandardMaterial({ color: 0xfff2c6 });
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        g.add(ball(0.055, i % 3 === 2 ? centre : accentMat, Math.cos(a) * 0.26, 0.92 + Math.sin(a) * 0.26, 0.04, 6));
      }
      return g;
    }
    case 'potted_fern': {
      const pot = cyl(0.22, 0.16, 0.32, accentMat, 0, 0.16, 0, 12);
      g.add(pot, cyl(0.2, 0.2, 0.03, new THREE.MeshStandardMaterial({ color: 0x3b2a1e }), 0, 0.31, 0));
      const frond = new THREE.MeshStandardMaterial({ color: 0x4f8a45, roughness: 0.85 });
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.62, 4), frond);
        f.scale.z = 0.35;
        f.position.set(Math.cos(a) * 0.12, 0.55, Math.sin(a) * 0.12);
        f.rotation.y = -a;
        f.rotation.z = -Math.cos(a) * 0.7;
        f.rotation.x = Math.sin(a) * 0.7;
        g.add(f);
      }
      return g;
    }
    case 'stone_lantern': {
      stoneMat.color.copy(accent);
      g.add(box(0.46, 0.12, 0.46, stoneMat, 0, 0.06, 0));
      g.add(cyl(0.1, 0.13, 0.5, stoneMat, 0, 0.37, 0, 8));
      g.add(box(0.4, 0.08, 0.4, stoneMat, 0, 0.66, 0));
      const light = glowMat(new THREE.Color(0xffc36d), 1.6);
      g.add(box(0.24, 0.22, 0.24, light, 0, 0.81, 0));
      for (const [x, z] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) {
        g.add(box(0.06, 0.24, 0.06, stoneMat, x, 0.81, z));
      }
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.22, 4), stoneMat);
      roof.position.y = 1.04;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      g.add(roof, ball(0.05, stoneMat, 0, 1.18, 0));
      addEach(g, halo(textures, new THREE.Color(0xffc36d), 0.81, 1.1));
      return g;
    }
    case 'rocking_chair': {
      const frame = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.75 });
      for (const x of [-0.26, 0.26]) {
        const rocker = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.025, 6, 16, Math.PI * 0.42), frame);
        rocker.rotation.y = Math.PI / 2;
        rocker.rotation.x = Math.PI;
        rocker.rotation.z = -Math.PI * 0.29;
        rocker.position.set(x, 0.58, 0);
        g.add(rocker);
        g.add(cyl(0.025, 0.025, 0.38, frame, x, 0.24, 0.18, 6), cyl(0.025, 0.025, 0.9, frame, x, 0.48, -0.2, 6));
      }
      g.add(box(0.58, 0.04, 0.46, frame, 0, 0.42, 0));
      for (let i = 0; i < 4; i++) g.add(box(0.5, 0.06, 0.02, frame, 0, 0.6 + i * 0.12, -0.21));
      g.add(box(0.46, 0.05, 0.38, new THREE.MeshStandardMaterial({ color: 0xcf7254, roughness: 0.95 }), 0, 0.46, 0.02));
      return g;
    }
    // Phase 4.5
    case 'flower_wheelbarrow': {
      // A tilted barrow of the chosen colour, one wheel in front, full of calendula
      const tub = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.72 });
      const body = new THREE.Group();
      body.add(box(0.62, 0.06, 0.44, tub, 0, 0.3, 0));
      body.add(box(0.62, 0.22, 0.04, tub, 0, 0.4, 0.22), box(0.62, 0.22, 0.04, tub, 0, 0.4, -0.22));
      body.add(box(0.04, 0.22, 0.44, tub, 0.31, 0.4, 0), box(0.04, 0.22, 0.44, tub, -0.31, 0.4, 0));
      body.add(box(0.58, 0.08, 0.4, new THREE.MeshStandardMaterial({ color: 0x5a3b26, roughness: 1 }), 0, 0.48, 0));
      body.rotation.z = 0.08;
      g.add(body);
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 6, 14), darkWoodMat);
      wheel.position.set(0.44, 0.15, 0);
      wheel.castShadow = true;
      g.add(wheel, box(0.3, 0.035, 0.035, woodMat, 0.32, 0.22, 0));
      for (const z of [-0.16, 0.16]) {
        g.add(box(0.5, 0.035, 0.035, woodMat, -0.5, 0.36, z), cyl(0.02, 0.02, 0.28, woodMat, -0.2, 0.14, z, 5));
      }
      for (const [x, z] of [[-0.18, -0.1], [0.05, 0.1], [0.18, -0.08], [-0.05, -0.02], [-0.2, 0.12]] as const) {
        const flower = createHerbCluster('calendula');
        flower.scale.setScalar(0.6);
        flower.position.set(x, 0.5, z);
        g.add(flower);
      }
      return g;
    }
    case 'lotus_lamp': {
      // A round stone basin of water with a glowing lotus floating in it
      g.add(cyl(0.3, 0.24, 0.26, stoneMat, 0, 0.13, 0, 14));
      g.add(cyl(0.26, 0.26, 0.02, new THREE.MeshStandardMaterial({ color: 0x3e6f7c, roughness: 0.2 }), 0, 0.26, 0, 14));
      const petals = glowMat(accent, 0.9);
      for (let p = 0; p < 8; p++) {
        const pa = (p / 8) * Math.PI * 2;
        const petal = ball(0.09, petals, Math.cos(pa) * 0.08, 0.36, Math.sin(pa) * 0.08, 7);
        petal.scale.set(0.55, 1, 0.35);
        petal.rotation.set(Math.sin(pa) * 0.5, -pa, -Math.cos(pa) * 0.5);
        g.add(petal);
      }
      g.add(ball(0.05, glowMat(new THREE.Color(0xffe08a), 1.2), 0, 0.37, 0));
      addEach(g, halo(textures, accent, 0.4, 0.9));
      return g;
    }
    case 'bird_house': {
      g.add(cyl(0.035, 0.05, 1.0, darkWoodMat, 0, 0.5, 0, 7));
      g.add(box(0.3, 0.3, 0.28, new THREE.MeshStandardMaterial({ color: accent, roughness: 0.75 }), 0, 1.13, 0));
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.2, 4), woodMat);
      roof.position.y = 1.38;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.05, 10), new THREE.MeshStandardMaterial({ color: 0x1d140d }));
      hole.position.set(0, 1.16, 0.141);
      g.add(roof, hole, box(0.02, 0.02, 0.1, darkWoodMat, 0, 1.07, 0.18));
      return g;
    }
    case 'tea_cart': {
      const paint = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.7 });
      g.add(box(0.7, 0.04, 0.4, paint, 0, 0.5, 0), box(0.7, 0.04, 0.4, paint, 0, 0.2, 0));
      for (const x of [-0.33, 0.33]) for (const z of [-0.18, 0.18]) g.add(cyl(0.018, 0.018, 0.55, darkWoodMat, x, 0.36, z, 5));
      for (const x of [-0.3, 0.3]) {
        const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 6, 12), darkWoodMat);
        wheel.position.set(x, 0.09, 0.21);
        g.add(wheel);
      }
      g.add(cyl(0.012, 0.012, 0.44, darkWoodMat, -0.38, 0.62, 0, 5));
      const copper = new THREE.MeshStandardMaterial({ color: 0xc8743f, metalness: 0.6, roughness: 0.35 });
      g.add(ball(0.1, copper, -0.12, 0.6, 0), cyl(0.015, 0.02, 0.12, copper, -0.01, 0.63, 0, 5));
      const cup = new THREE.MeshStandardMaterial({ color: 0xf2ede4, roughness: 0.4 });
      g.add(cyl(0.04, 0.03, 0.06, cup, 0.12, 0.55, -0.06, 8), cyl(0.04, 0.03, 0.06, cup, 0.22, 0.55, 0.07, 8));
      return g;
    }
    case 'garden_bench': {
      const paint = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.75 });
      for (let i = 0; i < 3; i++) g.add(box(1.1, 0.04, 0.1, paint, 0, 0.42, -0.12 + i * 0.12));
      for (let i = 0; i < 2; i++) g.add(box(1.1, 0.08, 0.03, paint, 0, 0.62 + i * 0.14, -0.2));
      for (const x of [-0.48, 0.48]) {
        g.add(box(0.05, 0.42, 0.05, darkWoodMat, x, 0.21, 0.14), box(0.05, 0.82, 0.05, darkWoodMat, x, 0.41, -0.2));
        g.add(box(0.05, 0.04, 0.38, darkWoodMat, x, 0.56, -0.02));
      }
      return g;
    }
    // v0.6.0: furniture for the living room and the bedroom
    case 'floor_lamp': {
      g.add(cyl(0.16, 0.2, 0.06, darkWoodMat, 0, 0.03, 0, 12));
      g.add(cyl(0.025, 0.03, 1.25, darkWoodMat, 0, 0.65, 0, 6));
      const shade = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.5, roughness: 0.8, side: THREE.DoubleSide });
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.26, 14, 1, true), shade);
      s.position.y = 1.32;
      const bulb = new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffc06a, emissiveIntensity: 1.6 });
      g.add(s, ball(0.06, bulb, 0, 1.26, 0));
      return g;
    }
    case 'side_table': {
      const top = cyl(0.3, 0.3, 0.05, woodMat, 0, 0.55, 0, 16);
      g.add(top, cyl(0.04, 0.05, 0.5, darkWoodMat, 0, 0.28, 0, 8), cyl(0.18, 0.2, 0.04, darkWoodMat, 0, 0.02, 0, 12));
      const vase = cyl(0.06, 0.08, 0.18, accentMat, -0.06, 0.67, 0, 10);
      const leaf = new THREE.MeshStandardMaterial({ color: 0x6b8a4e, roughness: 0.85 });
      const bloom = new THREE.MeshStandardMaterial({ color: 0xf4c95d, roughness: 0.7 });
      g.add(vase, ball(0.07, leaf, -0.06, 0.82, 0), ball(0.035, bloom, -0.02, 0.88, 0.03), ball(0.03, bloom, -0.1, 0.86, -0.02));
      g.add(box(0.14, 0.03, 0.1, darkWoodMat, 0.13, 0.59, 0.04));
      return g;
    }
    case 'round_rug': {
      const rug = new THREE.MeshStandardMaterial({ color: accent, map: textures?.rugAlbedo ?? null, roughness: 0.95 });
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.025, 28), rug);
      r.position.y = 0.012;
      r.receiveShadow = true;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.56, 0.025, 6, 28),
        new THREE.MeshStandardMaterial({ color: accent.clone().offsetHSL(0, -0.05, 0.15), roughness: 0.95 }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.026;
      g.add(r, ring);
      return g;
    }
    case 'dresser': {
      const paint = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.75 });
      g.add(box(0.86, 0.72, 0.42, paint, 0, 0.44, 0), box(0.92, 0.04, 0.46, darkWoodMat, 0, 0.82, 0));
      for (let i = 0; i < 3; i++) {
        g.add(box(0.76, 0.18, 0.02, woodMat, 0, 0.22 + i * 0.22, 0.215));
        g.add(ball(0.025, darkWoodMat, -0.18, 0.22 + i * 0.22, 0.235), ball(0.025, darkWoodMat, 0.18, 0.22 + i * 0.22, 0.235));
      }
      for (const x of [-0.38, 0.38]) for (const z of [-0.16, 0.16]) g.add(cyl(0.03, 0.025, 0.08, darkWoodMat, x, 0.04, z, 6));
      const mirror = new THREE.MeshStandardMaterial({ color: 0xcfe3ea, metalness: 0.6, roughness: 0.15 });
      g.add(box(0.5, 0.42, 0.04, darkWoodMat, 0, 1.08, -0.17), box(0.42, 0.34, 0.02, mirror, 0, 1.08, -0.145));
      return g;
    }
    case 'loveseat': {
      const fabric = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.9 });
      g.add(box(1.1, 0.24, 0.6, fabric, 0, 0.26, 0), box(1.1, 0.5, 0.16, fabric, 0, 0.58, -0.24));
      g.add(box(0.14, 0.34, 0.62, fabric, -0.55, 0.42, 0), box(0.14, 0.34, 0.62, fabric, 0.55, 0.42, 0));
      const cushion = new THREE.MeshStandardMaterial({ color: accent.clone().offsetHSL(0, 0, 0.1), roughness: 0.9 });
      g.add(box(0.46, 0.08, 0.46, cushion, -0.24, 0.42, 0.04), box(0.46, 0.08, 0.46, cushion, 0.24, 0.42, 0.04));
      const pillow = box(0.26, 0.24, 0.08, new THREE.MeshStandardMaterial({ color: 0xf1e6d2, roughness: 0.95 }), 0.3, 0.58, -0.12);
      pillow.rotation.z = 0.2;
      g.add(pillow);
      for (const x of [-0.52, 0.52]) for (const z of [-0.24, 0.24]) g.add(cyl(0.03, 0.025, 0.14, darkWoodMat, x, 0.07, z, 6));
      return g;
    }
    case 'grandfather_clock': {
      const paint = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.7 });
      g.add(box(0.4, 0.3, 0.3, paint, 0, 0.15, 0), box(0.32, 0.95, 0.24, paint, 0, 0.77, 0), box(0.44, 0.46, 0.32, paint, 0, 1.47, 0));
      g.add(box(0.48, 0.06, 0.36, darkWoodMat, 0, 1.73, 0), box(0.46, 0.04, 0.34, darkWoodMat, 0, 1.24, 0));
      const face = new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: 0.5 });
      const dial = cyl(0.16, 0.16, 0.02, face, 0, 1.48, 0.165, 20);
      dial.rotation.x = Math.PI / 2;
      g.add(dial, box(0.012, 0.11, 0.01, darkWoodMat, 0, 1.52, 0.18), box(0.08, 0.012, 0.01, darkWoodMat, 0.035, 1.48, 0.18));
      const brass = new THREE.MeshStandardMaterial({ color: 0xd8a54a, metalness: 0.7, roughness: 0.3 });
      const glass = new THREE.MeshStandardMaterial({ color: 0x2a201a, roughness: 0.2 });
      g.add(box(0.2, 0.7, 0.02, glass, 0, 0.8, 0.12), cyl(0.008, 0.008, 0.46, brass, 0, 0.9, 0.125, 4), ball(0.05, brass, 0, 0.66, 0.13));
      return g;
    }
    case 'teddy_bear': {
      const fur = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.95 });
      const belly = new THREE.MeshStandardMaterial({ color: accent.clone().offsetHSL(0, -0.1, 0.18), roughness: 0.95 });
      const body = ball(0.16, fur, 0, 0.2, 0, 12);
      body.scale.set(1, 1.1, 0.9);
      const tummy = ball(0.1, belly, 0, 0.19, 0.08, 10);
      tummy.scale.z = 0.6;
      g.add(body, tummy, ball(0.12, fur, 0, 0.42, 0.01, 12));
      g.add(ball(0.045, fur, -0.09, 0.52, 0), ball(0.045, fur, 0.09, 0.52, 0), ball(0.05, belly, 0, 0.4, 0.1, 8));
      const eye = new THREE.MeshStandardMaterial({ color: 0x2b1d16, roughness: 0.4 });
      g.add(ball(0.016, eye, -0.04, 0.45, 0.105), ball(0.016, eye, 0.04, 0.45, 0.105), ball(0.018, eye, 0, 0.41, 0.145));
      g.add(ball(0.06, fur, -0.15, 0.24, 0.03), ball(0.06, fur, 0.15, 0.24, 0.03), ball(0.065, fur, -0.08, 0.06, 0.08), ball(0.065, fur, 0.08, 0.06, 0.08));
      const bow = new THREE.MeshStandardMaterial({ color: 0xc96444, roughness: 0.8 });
      g.add(box(0.12, 0.05, 0.03, bow, 0, 0.32, 0.12));
      return g;
    }
    case 'yarn_basket': {
      const wicker = new THREE.MeshStandardMaterial({ color: 0xb98a55, roughness: 0.95 });
      g.add(cyl(0.24, 0.19, 0.24, wicker, 0, 0.12, 0, 14));
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 6, 18), wicker);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.24;
      g.add(rim);
      const yarnB = new THREE.MeshStandardMaterial({ color: accent.clone().offsetHSL(0.12, 0, 0.05), roughness: 0.95 });
      const yarnC = new THREE.MeshStandardMaterial({ color: 0xf1e6d2, roughness: 0.95 });
      g.add(ball(0.1, accentMat, -0.07, 0.28, 0.02, 10), ball(0.09, yarnB, 0.09, 0.27, -0.04, 10), ball(0.08, yarnC, 0.02, 0.3, 0.1, 10));
      const needle = cyl(0.008, 0.008, 0.34, darkWoodMat, 0.0, 0.36, 0, 5);
      needle.rotation.z = 0.6;
      g.add(needle);
      return g;
    }
    default:
      return g;
  }
}
