import * as THREE from 'three';
import type { ArtifactId } from './types';
import { createArtifactMesh } from './artifactModels';
import { buildHats } from './hatModels';
import type { HatId } from '../data/wardrobe';

/**
 * Small pictures of decor pieces for the store, the placement list and the
 * Album (Phase 4.5), and of hats and dyes for the Clothes tab (v0.6.0). Each one is drawn once from its 3D model on a small
 * offscreen canvas and kept as an image URL, so lists stay light.
 *
 * Drawing happens a few at a time between frames; the canvas and its WebGL
 * context are released when nothing has been asked for a while.
 */
export const THUMB_PIXELS = 112;

const cache = new Map<string, string>();
const waiting = new Map<string, ((url: string) => void)[]>();
const queue: { key: string; build: () => THREE.Object3D }[] = [];

let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let releaseTimer: ReturnType<typeof setTimeout> | null = null;
let scheduled = false;

const keyOf = (artifactId: ArtifactId, color: string) => `${artifactId}|${color}`;

/** The picture if it is ready, or null. */
export function cachedThumb(artifactId: ArtifactId, color: string): string | null {
  return cache.get(keyOf(artifactId, color)) ?? null;
}

/** Asks for a picture; `done` is called once it is drawn (at once if it is ready). */
export function requestThumb(artifactId: ArtifactId, color: string, done: (url: string) => void): () => void {
  return requestModelThumb(keyOf(artifactId, color), () => createArtifactMesh(artifactId, undefined, color), done);
}

/** Any model's picture, cached under `key` (build is only called if it is not drawn yet). */
export function cachedModelThumb(key: string): string | null {
  return cache.get(key) ?? null;
}

export function requestModelThumb(key: string, build: () => THREE.Object3D, done: (url: string) => void): () => void {
  const ready = cache.get(key);
  if (ready) {
    done(ready);
    return () => {};
  }
  const list = waiting.get(key);
  if (list) list.push(done);
  else {
    waiting.set(key, [done]);
    queue.push({ key, build });
  }
  schedule();
  return () => {
    const l = waiting.get(key);
    if (l) waiting.set(key, l.filter((f) => f !== done));
  };
}

/** Cache key and model of a hat, painted in the given hat and band colours. */
export function hatThumbKey(hatId: HatId, hatColor: string, bandColor: string): string {
  return `hat:${hatId}|${hatColor}|${bandColor}`;
}

export function buildHatModel(hatId: HatId, hatColor: string, bandColor: string): THREE.Object3D {
  const hats = buildHats({
    hat: new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.9 }),
    scarf: new THREE.MeshStandardMaterial({ color: bandColor, roughness: 0.85 }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x6f9a4f, roughness: 0.8 }),
    hair: new THREE.MeshStandardMaterial({ color: 0x5a3a26, roughness: 0.9 }),
  });
  const g = new THREE.Group();
  // On a little wooden stand shaped like a head, so the hat reads at a glance
  const stand = new THREE.MeshStandardMaterial({ color: 0xd9b48a, roughness: 0.8 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), stand);
  head.position.y = 0.19;
  head.scale.set(1, 1.05, 1);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.16, 12), stand);
  neck.position.y = -0.02;
  g.add(head, neck, hats[hatId]);
  // Turned a little so the brim and the front both show
  g.rotation.y = -0.35;
  return g;
}

/** Cache key and model of a dye: a folded scarf and a ball of wool in that colour. */
export function dyeThumbKey(hex: string): string {
  return `dye:${hex}`;
}

export function buildDyeModel(hex: string): THREE.Object3D {
  const g = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.95 });
  const light = new THREE.MeshStandardMaterial({ color: new THREE.Color(hex).offsetHSL(0, 0, 0.08), roughness: 0.95 });
  for (let i = 0; i < 3; i++) {
    const fold = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.3), i % 2 ? light : cloth);
    fold.position.set(-0.1 + i * 0.012, 0.04 + i * 0.08, 0);
    fold.rotation.y = 0.05 * (i - 1);
    g.add(fold);
  }
  // Fringe hanging over the front of the folds
  for (let k = 0; k < 5; k++) {
    const tassel = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.02), cloth);
    tassel.position.set(-0.26 + k * 0.08, 0.14, 0.16);
    g.add(tassel);
  }
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), cloth);
  ball.position.set(0.18, 0.15, 0.12);
  g.add(ball);
  for (let k = 0; k < 3; k++) {
    const wind = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.012, 6, 20), light);
    wind.position.copy(ball.position);
    wind.rotation.set(0.6 + k * 0.7, k * 0.9, 0.3);
    g.add(wind);
  }
  return g;
}

function schedule() {
  if (scheduled || typeof window === 'undefined') return;
  scheduled = true;
  requestAnimationFrame(drawSome);
}

function setup(): boolean {
  if (renderer) return true;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = THUMB_PIXELS;
    canvas.height = THUMB_PIXELS;
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(THUMB_PIXELS, THUMB_PIXELS, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
  } catch {
    renderer = null;
    return false;
  }
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x5a4636, 1.6));
  const sun = new THREE.DirectionalLight(0xffe2b8, 2.2);
  sun.position.set(2, 4, 3);
  scene.add(sun);
  camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
  return true;
}

function release() {
  renderer?.dispose();
  renderer?.forceContextLoss();
  renderer = null;
  scene = null;
  camera = null;
}

function drawSome() {
  scheduled = false;
  if (!queue.length) return;
  if (!setup() || !renderer || !scene || !camera) {
    // No WebGL for pictures: leave the plain row as it was.
    queue.length = 0;
    waiting.clear();
    return;
  }
  const started = performance.now();
  while (queue.length && performance.now() - started < 12) {
    const job = queue.shift()!;
    const url = draw(job.build());
    cache.set(job.key, url);
    for (const done of waiting.get(job.key) ?? []) done(url);
    waiting.delete(job.key);
  }
  if (queue.length) schedule();
  if (releaseTimer) clearTimeout(releaseTimer);
  releaseTimer = setTimeout(release, 4000);
}

const _box = new THREE.Box3();
const _size = new THREE.Vector3();
const _centre = new THREE.Vector3();

function draw(mesh: THREE.Object3D): string {
  scene!.add(mesh);
  _box.setFromObject(mesh);
  _box.getSize(_size);
  _box.getCenter(_centre);
  const radius = Math.max(_size.x, _size.y, _size.z) * 0.62 + 0.05;
  const dist = radius / Math.sin(THREE.MathUtils.degToRad(15));
  camera!.position.set(_centre.x + dist * 0.55, _centre.y + dist * 0.42, _centre.z + dist * 0.72);
  camera!.lookAt(_centre);
  renderer!.setClearColor(0x000000, 0);
  renderer!.render(scene!, camera!);
  const url = renderer!.domElement.toDataURL('image/png');
  scene!.remove(mesh);
  mesh.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
    else mat?.dispose();
  });
  return url;
}
