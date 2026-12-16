import * as THREE from 'three';

/** Smooth 2D value noise in [0, 1]; deterministic, for painting the ground and scattering grass. */
export function valueNoise2(x: number, z: number): number {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = x - xi;
  const zf = z - zi;
  const h = (a: number, b: number) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const u = xf * xf * (3 - 2 * xf);
  const v = zf * zf * (3 - 2 * zf);
  const a = h(xi, zi);
  const b = h(xi + 1, zi);
  const c = h(xi, zi + 1);
  const d = h(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Three octaves of value noise, in [0, 1]. */
export function fbm2(x: number, z: number): number {
  return (valueNoise2(x, z) * 0.57 + valueNoise2(x * 2.03 + 17.1, z * 2.03 - 9.2) * 0.29 + valueNoise2(x * 4.1 - 3.3, z * 4.1 + 5.7) * 0.14);
}

/** Small seeded random generator (mulberry32). */
export function seededRandom(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A soft tuft of curved grass blades in one geometry. Blades are darker at the
 * root and lighter at the tip (vertex colours), and every normal points up so
 * the tuft is lit like the ground under it instead of showing hard facets.
 */
export function createGrassTuftGeometry(blades = 5, height = 0.3): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const segments = 3;
  const rand = seededRandom(7);
  for (let b = 0; b < blades; b++) {
    const angle = (b / blades) * Math.PI * 2 + rand() * 0.6;
    const lean = 0.18 + rand() * 0.22;
    const h = height * (0.7 + rand() * 0.45);
    const w = 0.045 + rand() * 0.02;
    const ox = Math.cos(angle) * 0.05;
    const oz = Math.sin(angle) * 0.05;
    const dirX = Math.cos(angle);
    const dirZ = Math.sin(angle);
    // Blade faces sideways to its lean so the curve shows.
    const sideX = -dirZ;
    const sideZ = dirX;
    const base = positions.length / 3;
    for (let s = 0; s <= segments; s++) {
      const t = s / segments;
      const bend = lean * t * t;
      const y = h * t;
      const cx = ox + dirX * bend;
      const cz = oz + dirZ * bend;
      const halfW = w * (1 - t * 0.92);
      positions.push(cx - sideX * halfW, y, cz - sideZ * halfW, cx + sideX * halfW, y, cz + sideZ * halfW);
      // Shaded root, sunlit tip a touch warmer: reads as soft grass against the ground.
      const shade = 0.64 + t * 0.56;
      const warm = 1 - t * 0.12;
      colors.push(shade, shade, shade * warm, shade, shade, shade * warm);
      normals.push(0, 1, 0, 0, 1, 0);
    }
    for (let s = 0; s < segments; s++) {
      const i0 = base + s * 2;
      indices.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

/** Wind sway for instanced grass: bends the tips, in gusts that roll across the meadow. */
export function addGrassWind(material: THREE.MeshStandardMaterial, uTime: { value: number }): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uTime;
    shader.vertexShader = `uniform float uTime;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 rootPos = instanceMatrix[3].xyz;
      #else
        vec3 rootPos = vec3(0.0);
      #endif
      float tip = position.y * position.y * 9.0;
      float gust = sin(uTime * 1.3 + rootPos.x * 0.22 + rootPos.z * 0.15) * 0.5 + 0.5;
      float flutter = sin(uTime * 3.1 + rootPos.x * 1.7 + rootPos.z * 1.3);
      vec3 windWorld = vec3(gust * 0.09 + flutter * 0.025, 0.0, flutter * 0.02) * tip;
      #ifdef USE_INSTANCING
        // Same direction for every tuft, whatever its own rotation and size.
        mat3 tuftMat = mat3(instanceMatrix);
        windWorld = transpose(tuftMat) * windWorld / max(dot(tuftMat[0], tuftMat[0]), 1e-4);
      #endif
      transformed += windWorld;`,
    );
  };
}
