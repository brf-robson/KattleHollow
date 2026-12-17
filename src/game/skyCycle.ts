import * as THREE from 'three';
import type { Season } from '../data/seasons';

/**
 * Lighting for every hour of the day, as keyframes that blend into each
 * other. The 17:30 keyframe is exactly the golden-hour look of the cozy
 * visual pass (PR 14), held from 16:45 to 18:15, so that look is still the
 * heart of the day. Everything here is a handful of colours and numbers set
 * on lights and uniforms each frame, so it costs nothing on Low quality.
 */
export interface LightingFrame {
  sunColor: THREE.Color;
  sunIntensity: number;
  /** Direction the sun (or moon) light comes from, scaled to the old offset length. */
  sunOffset: THREE.Vector3;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  horizon: THREE.Color;
  mid: THREE.Color;
  zenith: THREE.Color;
  /** Glow around the sun or moon in the sky. */
  glow: THREE.Color;
  /** Where that glow sits in the sky. */
  skyDir: THREE.Vector3;
  fog: THREE.Color;
  cloud: THREE.Color;
  cloudEmissive: THREE.Color;
  cloudEmissiveIntensity: number;
  envIntensity: number;
  /** 0 by day, 1 at golden hour (the PR 14 values), a bit more at night. */
  lamps: number;
  stars: number;
  shadow: number;
  /** Sun or moon disc colour and size. */
  discColor: THREE.Color;
  discOpacity: number;
  discScale: number;
}

interface KeySpec {
  hour: number;
  sun: number;
  sunI: number;
  sunDir: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiI: number;
  horizon: number;
  mid: number;
  zenith: number;
  glow: number;
  skyDir: [number, number, number];
  fog: number;
  cloud: number;
  cloudE: number;
  cloudEI: number;
  env: number;
  lamps: number;
  stars: number;
  shadow: number;
  disc: number;
  discO: number;
  discS: number;
}

const NIGHT: Omit<KeySpec, 'hour'> = {
  sun: 0x8ea6dc,
  sunI: 0.55,
  sunDir: [14, 26, -12],
  hemiSky: 0x3e5088,
  hemiGround: 0x241e2e,
  hemiI: 0.5,
  horizon: 0x33406a,
  mid: 0x243259,
  zenith: 0x111a38,
  glow: 0x9fb4e0,
  skyDir: [40, 30, -45],
  fog: 0x2c3758,
  cloud: 0x46507a,
  cloudE: 0x222a4c,
  cloudEI: 0.5,
  env: 0.11,
  lamps: 1.3,
  stars: 1,
  shadow: 0.45,
  disc: 0xdfe8ff,
  discO: 0.75,
  discS: 12,
};

const GOLDEN: Omit<KeySpec, 'hour'> = {
  sun: 0xffcc88,
  sunI: 2.7,
  sunDir: [-18, 22, 16],
  hemiSky: 0xb9cde0,
  hemiGround: 0x7a5a3c,
  hemiI: 0.72,
  horizon: 0xf0c997,
  mid: 0xe3b38f,
  zenith: 0x7b9cc4,
  glow: 0xffe2a6,
  skyDir: [-55, 24, -46],
  fog: 0xeec59a,
  cloud: 0xfbe9d4,
  cloudE: 0xf2c39a,
  cloudEI: 0.5,
  env: 0.32,
  lamps: 1,
  stars: 0,
  shadow: 0.85,
  disc: 0xffe5a8,
  discO: 0.85,
  discS: 36,
};

const KEYS: KeySpec[] = [
  { hour: 0, ...NIGHT },
  { hour: 4.6, ...NIGHT },
  {
    hour: 6.2,
    sun: 0xffb59a,
    sunI: 1.5,
    sunDir: [22, 9, 10],
    hemiSky: 0xc2b4d4,
    hemiGround: 0x6a5048,
    hemiI: 0.6,
    horizon: 0xf6b89c,
    mid: 0xcfa4b6,
    zenith: 0x6c82b4,
    glow: 0xffc8a2,
    skyDir: [55, 12, 40],
    fog: 0xe6b6a4,
    cloud: 0xf8d4ca,
    cloudE: 0xeaa290,
    cloudEI: 0.45,
    env: 0.22,
    lamps: 0.6,
    stars: 0.15,
    shadow: 0.7,
    disc: 0xffd2b0,
    discO: 0.85,
    discS: 34,
  },
  {
    hour: 8.2,
    sun: 0xfff0d6,
    sunI: 2.6,
    sunDir: [16, 21, 14],
    hemiSky: 0xc4daf0,
    hemiGround: 0x7a6a4c,
    hemiI: 0.8,
    horizon: 0xf2dcc0,
    mid: 0xc9d5e2,
    zenith: 0x6f9ad0,
    glow: 0xfff0c8,
    skyDir: [50, 30, 30],
    fog: 0xe8dcc8,
    cloud: 0xffffff,
    cloudE: 0xf0e0d0,
    cloudEI: 0.35,
    env: 0.36,
    lamps: 0,
    stars: 0,
    shadow: 0.85,
    disc: 0xfff4d8,
    discO: 0.7,
    discS: 30,
  },
  {
    hour: 12.5,
    sun: 0xfff3dc,
    sunI: 2.85,
    sunDir: [4, 30, 10],
    hemiSky: 0xc8dcf0,
    hemiGround: 0x7d6c4c,
    hemiI: 0.84,
    horizon: 0xf0e0c6,
    mid: 0xbdd0e4,
    zenith: 0x6290d0,
    glow: 0xfff4d8,
    skyDir: [5, 70, -20],
    fog: 0xe6dccb,
    cloud: 0xffffff,
    cloudE: 0xf0e4d8,
    cloudEI: 0.3,
    env: 0.38,
    lamps: 0,
    stars: 0,
    shadow: 0.85,
    disc: 0xfff8e4,
    discO: 0.65,
    discS: 28,
  },
  {
    hour: 15.4,
    sun: 0xffdcaa,
    sunI: 2.8,
    sunDir: [-13, 24, 15],
    hemiSky: 0xbfd2e4,
    hemiGround: 0x7b6040,
    hemiI: 0.77,
    horizon: 0xf0d2a6,
    mid: 0xdcc2a2,
    zenith: 0x7298c8,
    glow: 0xffe8b8,
    skyDir: [-45, 34, -38],
    fog: 0xecd0a8,
    cloud: 0xfcefe0,
    cloudE: 0xf2cfaa,
    cloudEI: 0.45,
    env: 0.34,
    lamps: 0,
    stars: 0,
    shadow: 0.85,
    disc: 0xffeab8,
    discO: 0.8,
    discS: 34,
  },
  { hour: 16.75, ...GOLDEN },
  { hour: 18.25, ...GOLDEN },
  {
    hour: 19.6,
    sun: 0xff9a6c,
    sunI: 1.6,
    sunDir: [-24, 9, 14],
    hemiSky: 0x8c8eb4,
    hemiGround: 0x5a4038,
    hemiI: 0.6,
    horizon: 0xf2a482,
    mid: 0xbb8ca2,
    zenith: 0x415282,
    glow: 0xffb282,
    skyDir: [-60, 8, -40],
    fog: 0xcc9488,
    cloud: 0xeab2a8,
    cloudE: 0xd28272,
    cloudEI: 0.45,
    env: 0.22,
    lamps: 1.15,
    stars: 0.25,
    shadow: 0.75,
    disc: 0xffb890,
    discO: 0.85,
    discS: 38,
  },
  { hour: 21, ...NIGHT },
  { hour: 24, ...NIGHT },
];

const _a = new THREE.Color();
const _b = new THREE.Color();

function lerpHex(out: THREE.Color, a: number, b: number, t: number): void {
  out.copy(_a.setHex(a)).lerp(_b.setHex(b), t);
}

const OFFSET_LENGTH = Math.hypot(-18, 22, 16);

export function createLightingFrame(): LightingFrame {
  return {
    sunColor: new THREE.Color(),
    sunIntensity: 0,
    sunOffset: new THREE.Vector3(),
    hemiSky: new THREE.Color(),
    hemiGround: new THREE.Color(),
    hemiIntensity: 0,
    horizon: new THREE.Color(),
    mid: new THREE.Color(),
    zenith: new THREE.Color(),
    glow: new THREE.Color(),
    skyDir: new THREE.Vector3(),
    fog: new THREE.Color(),
    cloud: new THREE.Color(),
    cloudEmissive: new THREE.Color(),
    cloudEmissiveIntensity: 0,
    envIntensity: 0,
    lamps: 0,
    stars: 0,
    shadow: 0,
    discColor: new THREE.Color(),
    discOpacity: 0,
    discScale: 0,
  };
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();

/** Fills `out` with the clear-sky lighting for this minute of the day. */
export function sampleLighting(minute: number, out: LightingFrame): LightingFrame {
  const hour = (((minute / 60) % 24) + 24) % 24;
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].hour <= hour) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const raw = b.hour > a.hour ? (hour - a.hour) / (b.hour - a.hour) : 0;
  const t = raw * raw * (3 - 2 * raw);
  const n = (x: number, y: number) => x + (y - x) * t;
  lerpHex(out.sunColor, a.sun, b.sun, t);
  out.sunIntensity = n(a.sunI, b.sunI);
  _v1.set(...a.sunDir).normalize();
  _v2.set(...b.sunDir).normalize();
  out.sunOffset.copy(_v1).lerp(_v2, t).normalize().multiplyScalar(OFFSET_LENGTH);
  lerpHex(out.hemiSky, a.hemiSky, b.hemiSky, t);
  lerpHex(out.hemiGround, a.hemiGround, b.hemiGround, t);
  out.hemiIntensity = n(a.hemiI, b.hemiI);
  lerpHex(out.horizon, a.horizon, b.horizon, t);
  lerpHex(out.mid, a.mid, b.mid, t);
  lerpHex(out.zenith, a.zenith, b.zenith, t);
  lerpHex(out.glow, a.glow, b.glow, t);
  _v1.set(...a.skyDir).normalize();
  _v2.set(...b.skyDir).normalize();
  out.skyDir.copy(_v1).lerp(_v2, t).normalize();
  lerpHex(out.fog, a.fog, b.fog, t);
  lerpHex(out.cloud, a.cloud, b.cloud, t);
  lerpHex(out.cloudEmissive, a.cloudE, b.cloudE, t);
  out.cloudEmissiveIntensity = n(a.cloudEI, b.cloudEI);
  out.envIntensity = n(a.env, b.env);
  out.lamps = n(a.lamps, b.lamps);
  out.stars = n(a.stars, b.stars);
  out.shadow = n(a.shadow, b.shadow);
  lerpHex(out.discColor, a.disc, b.disc, t);
  out.discOpacity = n(a.discO, b.discO);
  out.discScale = n(a.discS, b.discS);
  return out;
}

const _grey = new THREE.Color();

function towardGrey(c: THREE.Color, amount: number, brightness: number): void {
  const l = (c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722) * brightness;
  _grey.setRGB(l * 0.97, l, l * 1.04);
  c.lerp(_grey, amount);
}

/**
 * Overcast weather on top of the clear-sky frame: rain greys and dims the
 * light, mist softens it and thickens the fog, snow brightens it a little.
 * Amounts go from 0 to 1 and are eased in over a few seconds by the caller.
 */
export function applyWeather(out: LightingFrame, rain: number, mist: number, snow: number): number {
  const overcast = Math.min(1, rain + snow * 0.85 + mist * 0.55);
  if (overcast <= 0) return 1;
  const g = overcast * 0.65;
  for (const c of [out.sunColor, out.hemiSky, out.horizon, out.mid, out.zenith, out.glow, out.fog, out.cloud, out.cloudEmissive]) {
    towardGrey(c, g, 1 - rain * 0.12);
  }
  out.sunIntensity *= 1 - overcast * 0.68;
  out.hemiIntensity *= 1 - rain * 0.15 - snow * 0.12;
  out.envIntensity *= 1 - overcast * 0.3;
  out.shadow *= 1 - overcast * 0.6;
  out.discOpacity *= 1 - overcast;
  out.stars *= 1 - overcast;
  out.lamps = Math.max(out.lamps, overcast * 0.45);
  // Fog density multiplier
  return 1 + rain * 0.9 + mist * 3.4 + snow * 0.5;
}

/**
 * Colour multipliers for each season, on the ground, the meadow grass, the
 * pine crowns and the birch canopies, plus how much snow covers them.
 * Summer is all ones: exactly the look the game had before seasons.
 */
export interface SeasonLook {
  ground: [number, number, number];
  grass: [number, number, number];
  pines: [number, number, number];
  birches: [number, number, number];
  snow: number;
  flowers: number;
}

export const SEASON_LOOKS: Record<Season, SeasonLook> = {
  summer: { ground: [1, 1, 1], grass: [1, 1, 1], pines: [1, 1, 1], birches: [1, 1, 1], snow: 0, flowers: 1 },
  autumn: {
    ground: [1.28, 0.92, 0.52],
    grass: [1.5, 0.95, 0.4],
    pines: [1.12, 0.88, 0.62],
    birches: [1.65, 1.1, 0.36],
    snow: 0,
    flowers: 0.35,
  },
  winter: { ground: [0.95, 0.97, 1.02], grass: [0.9, 0.94, 1], pines: [0.82, 0.92, 0.98], birches: [0.9, 0.92, 1], snow: 1, flowers: 0 },
  spring: {
    ground: [0.96, 1.06, 0.92],
    grass: [0.92, 1.1, 0.86],
    pines: [0.94, 1.1, 0.88],
    birches: [1.5, 1.0, 1.2],
    snow: 0,
    flowers: 1,
  },
};
