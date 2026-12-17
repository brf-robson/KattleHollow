import * as THREE from 'three';

/**
 * Rain, snow, falling leaves and petals around the camera. Each drop or
 * flake is placed once; the vertex shader makes it fall and wraps it inside
 * a box that follows the camera, so nothing is updated on the CPU. One draw
 * call each while it is falling, none when the sky is clear.
 */
export type PrecipKind = 'rain' | 'snow' | 'leaves' | 'petals';

const BOX = 16; // half size of the box around the camera, in metres

export interface Precipitation {
  group: THREE.Group;
  /** How many drops or flakes may be drawn at most (scaled by quality). */
  setBudget: (ratio: number) => void;
  /** kind and amount 0..1 (0 hides it). */
  update: (time: number, camera: THREE.Camera, kind: PrecipKind, amount: number, pixelRatio: number) => void;
  dispose: () => void;
}

export function createPrecipitation(maxDrops = 1400): Precipitation {
  const group = new THREE.Group();
  group.name = 'precipitation';

  const rand = (k: number) => {
    const x = Math.sin(k * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  // Rain: two vertices per drop, the tail one flagged with aTail = 1.
  const rainPos = new Float32Array(maxDrops * 2 * 3);
  const rainSeed = new Float32Array(maxDrops * 2);
  const rainTail = new Float32Array(maxDrops * 2);
  for (let i = 0; i < maxDrops; i++) {
    const x = (rand(i) * 2 - 1) * BOX;
    const y = rand(i + 0.37) * BOX * 2;
    const z = (rand(i + 0.71) * 2 - 1) * BOX;
    for (let k = 0; k < 2; k++) {
      rainPos.set([x, y, z], (i * 2 + k) * 3);
      rainSeed[i * 2 + k] = rand(i + 0.13);
      rainTail[i * 2 + k] = k;
    }
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  rainGeo.setAttribute('aSeed', new THREE.BufferAttribute(rainSeed, 1));
  rainGeo.setAttribute('aTail', new THREE.BufferAttribute(rainTail, 1));
  const shared = {
    uTime: { value: 0 },
    uCenter: { value: new THREE.Vector3() },
    uOpacity: { value: 0 },
  };
  const rainMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...shared, uColor: { value: new THREE.Color(0xdfe8f4) } },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uCenter;
      attribute float aSeed;
      attribute float aTail;
      varying float vTail;
      const float R = ${BOX.toFixed(1)};
      void main() {
        vec3 p = position;
        float speed = 9.0 + aSeed * 4.0;
        p.y = mod(p.y - uTime * speed, 2.0 * R);
        vec2 wind = vec2(0.9, 0.35);
        p.xz += wind * (2.0 * R - p.y) * 0.08;
        vec3 w;
        w.xz = uCenter.xz + mod(p.xz - uCenter.xz + R, 2.0 * R) - R;
        w.y = uCenter.y - R * 0.6 + p.y;
        // The tail sits a little up and against the wind.
        w += vec3(wind.x * 0.08, 1.0, wind.y * 0.08) * aTail * 0.55;
        vTail = aTail;
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vTail;
      void main() {
        gl_FragColor = vec4(uColor, uOpacity * (1.0 - vTail * 0.7));
      }
    `,
  });
  const rain = new THREE.LineSegments(rainGeo, rainMat);
  rain.frustumCulled = false;
  rain.visible = false;
  rain.userData.noGBuffer = true;
  group.add(rain);

  // Flakes: points that drift and sway. Colour varies per flake for leaves and petals.
  const flakePos = new Float32Array(maxDrops * 3);
  const flakeSeed = new Float32Array(maxDrops);
  for (let i = 0; i < maxDrops; i++) {
    flakePos.set([(rand(i + 3.1) * 2 - 1) * BOX, rand(i + 5.3) * BOX * 2, (rand(i + 7.7) * 2 - 1) * BOX], i * 3);
    flakeSeed[i] = rand(i + 9.9);
  }
  const flakeGeo = new THREE.BufferGeometry();
  flakeGeo.setAttribute('position', new THREE.BufferAttribute(flakePos, 3));
  flakeGeo.setAttribute('aSeed', new THREE.BufferAttribute(flakeSeed, 1));
  const flakeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      ...shared,
      uColorA: { value: new THREE.Color(0xffffff) },
      uColorB: { value: new THREE.Color(0xffffff) },
      uSpeed: { value: 1 },
      uSize: { value: 0.1 },
      uSway: { value: 0.5 },
      uPixelRatio: { value: 1 },
      uSoft: { value: 1 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uCenter;
      uniform float uSpeed;
      uniform float uSize;
      uniform float uSway;
      uniform float uPixelRatio;
      attribute float aSeed;
      varying float vSeed;
      const float R = ${BOX.toFixed(1)};
      void main() {
        vec3 p = position;
        p.y = mod(p.y - uTime * uSpeed * (0.7 + aSeed * 0.6), 2.0 * R);
        float phase = uTime * (0.8 + aSeed) + aSeed * 40.0;
        p.x += sin(phase) * uSway;
        p.z += cos(phase * 0.7) * uSway;
        vec3 w;
        w.xz = uCenter.xz + mod(p.xz - uCenter.xz + R, 2.0 * R) - R;
        w.y = uCenter.y - R * 0.6 + p.y;
        vec4 mv = viewMatrix * vec4(w, 1.0);
        vSeed = aSeed;
        gl_PointSize = uSize * (0.7 + aSeed * 0.6) * uPixelRatio * 600.0 / max(-mv.z, 0.5);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uOpacity;
      uniform float uSoft;
      varying float vSeed;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        float a = 1.0 - smoothstep(0.5 - 0.45 * uSoft, 0.5, d);
        if (a <= 0.01) discard;
        gl_FragColor = vec4(mix(uColorA, uColorB, vSeed), a * uOpacity);
      }
    `,
  });
  const flakes = new THREE.Points(flakeGeo, flakeMat);
  flakes.frustumCulled = false;
  flakes.visible = false;
  flakes.userData.noGBuffer = true;
  group.add(flakes);

  let budget = maxDrops;
  const looks: Record<Exclude<PrecipKind, 'rain'>, { a: number; b: number; speed: number; size: number; sway: number; soft: number; share: number }> = {
    snow: { a: 0xffffff, b: 0xe6eeff, speed: 1.3, size: 0.12, sway: 0.6, soft: 1, share: 0.8 },
    leaves: { a: 0xd9772e, b: 0xe8b23c, speed: 1.1, size: 0.15, sway: 1.1, soft: 0.25, share: 0.16 },
    petals: { a: 0xf6c1d2, b: 0xfff0f4, speed: 0.8, size: 0.11, sway: 1.0, soft: 0.35, share: 0.16 },
  };

  return {
    group,
    setBudget: (ratio) => {
      budget = Math.max(150, Math.round(maxDrops * Math.min(1, ratio)));
    },
    update: (time, camera, kind, amount, pixelRatio) => {
      shared.uTime.value = time;
      shared.uCenter.value.copy(camera.position);
      shared.uOpacity.value = kind === 'rain' ? 0.6 * Math.min(1, amount * 1.5) : Math.min(1, amount * 1.5) * 0.9;
      const showRain = kind === 'rain' && amount > 0.01;
      const showFlakes = kind !== 'rain' && amount > 0.01;
      rain.visible = showRain;
      flakes.visible = showFlakes;
      if (showRain) rainGeo.setDrawRange(0, Math.round(budget * amount) * 2);
      if (showFlakes) {
        const look = looks[kind];
        flakeMat.uniforms.uColorA.value.setHex(look.a);
        flakeMat.uniforms.uColorB.value.setHex(look.b);
        flakeMat.uniforms.uSpeed.value = look.speed;
        flakeMat.uniforms.uSize.value = look.size;
        flakeMat.uniforms.uSway.value = look.sway;
        flakeMat.uniforms.uSoft.value = look.soft;
        flakeMat.uniforms.uPixelRatio.value = pixelRatio;
        flakeGeo.setDrawRange(0, Math.round(budget * amount * look.share));
      }
    },
    dispose: () => {
      rainGeo.dispose();
      rainMat.dispose();
      flakeGeo.dispose();
      flakeMat.dispose();
    },
  };
}
