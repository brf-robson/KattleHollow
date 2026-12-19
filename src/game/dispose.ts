import * as THREE from 'three';

/**
 * Geometries and materials used by many models at once (the herb materials,
 * the visitor's cup) carry this flag. Freeing one would make every other
 * model using it upload it again, so `disposeObject` leaves them alone.
 */
export function markShared<T extends THREE.Material | THREE.BufferGeometry>(resource: T): T {
  resource.userData.shared = true;
  return resource;
}

export function isShared(resource: THREE.Material | THREE.BufferGeometry): boolean {
  return resource.userData.shared === true;
}

/** Frees the GPU memory of every mesh under `root`, except shared resources. Textures are left alone. */
export function disposeObject(root: THREE.Object3D): void {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh && !(o as THREE.Points).isPoints && !(o as THREE.Line).isLine) return;
    if (m.geometry && !isShared(m.geometry)) m.geometry.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const mat of mats) if (!isShared(mat)) mat.dispose();
  });
}
