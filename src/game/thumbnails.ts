import * as THREE from 'three';
import type { ArtifactId } from './types';
import { createArtifactMesh } from './artifactModels';

/**
 * Small pictures of decor pieces for the store, the placement list and the
 * Album (Phase 4.5). Each one is drawn once from its 3D model on a small
 * offscreen canvas and kept as an image URL, so lists stay light.
 *
 * Drawing happens a few at a time between frames; the canvas and its WebGL
 * context are released when nothing has been asked for a while.
 */
export const THUMB_PIXELS = 112;

const cache = new Map<string, string>();
const waiting = new Map<string, ((url: string) => void)[]>();
const queue: { key: string; artifactId: ArtifactId; color: string }[] = [];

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
  const key = keyOf(artifactId, color);
  const ready = cache.get(key);
  if (ready) {
    done(ready);
    return () => {};
  }
  const list = waiting.get(key);
  if (list) list.push(done);
  else {
    waiting.set(key, [done]);
    queue.push({ key, artifactId, color });
  }
  schedule();
  return () => {
    const l = waiting.get(key);
    if (l) waiting.set(key, l.filter((f) => f !== done));
  };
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
    const url = draw(job.artifactId, job.color);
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

function draw(artifactId: ArtifactId, color: string): string {
  const mesh = createArtifactMesh(artifactId, undefined, color);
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
