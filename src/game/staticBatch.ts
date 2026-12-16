import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Static batching: merges meshes that never move into one mesh per material.
 *
 * The world is built from hundreds of small meshes (planks, stones, posts,
 * cloud puffs...). Each one costs a draw call per pass, and with shadows on
 * every pass is paid twice. Meshes that share a material and shadow flags can
 * be baked into a single geometry with no visual change.
 *
 * Skipped: anything under an excluded object (animated or toggled at runtime),
 * instanced meshes (already one draw call), meshes with children (lights or
 * other objects hang off them), meshes with several materials, and groups
 * with a single mesh (nothing to gain).
 */
export interface StaticBatchOptions {
  /** Objects that move, hide or change at runtime; their whole subtree is left alone. */
  exclude?: Iterable<THREE.Object3D>;
}

export interface StaticBatchResult {
  /** Meshes removed from the scene graph. */
  mergedMeshes: number;
  /** Batched meshes added in their place. */
  batches: number;
  /** Geometries created by the merge, to dispose with the world. */
  geometries: THREE.BufferGeometry[];
}

const KEPT_ATTRIBUTES = ['position', 'normal', 'uv', 'color'] as const;

function isExcluded(obj: THREE.Object3D, root: THREE.Object3D, excluded: Set<THREE.Object3D>): boolean {
  for (let o: THREE.Object3D | null = obj; o && o !== root; o = o.parent) {
    if (excluded.has(o) || !o.visible) return true;
  }
  return false;
}

function isBatchable(obj: THREE.Object3D): obj is THREE.Mesh {
  const mesh = obj as THREE.Mesh;
  return (
    mesh.isMesh === true &&
    !(mesh as THREE.InstancedMesh).isInstancedMesh &&
    !(mesh as unknown as THREE.SkinnedMesh).isSkinnedMesh &&
    !Array.isArray(mesh.material) &&
    mesh.children.length === 0 &&
    !mesh.morphTargetInfluences &&
    mesh.geometry.getAttribute('position') !== undefined
  );
}

/** Reverses triangle winding of a non-indexed geometry (needed after a mirroring transform). */
function flipWinding(geo: THREE.BufferGeometry): void {
  for (const name of Object.keys(geo.attributes)) {
    const attr = geo.getAttribute(name) as THREE.BufferAttribute;
    const size = attr.itemSize;
    const arr = attr.array as Float32Array;
    for (let v = 0; v + 2 < attr.count; v += 3) {
      for (let k = 0; k < size; k++) {
        const a = (v + 1) * size + k;
        const b = (v + 2) * size + k;
        const tmp = arr[a];
        arr[a] = arr[b];
        arr[b] = tmp;
      }
    }
    attr.needsUpdate = true;
  }
}

/**
 * Prepares a copy of the mesh geometry in the root's space: non-indexed, with
 * only the shared attributes, transform baked in.
 */
function bakeGeometry(mesh: THREE.Mesh, toRoot: THREE.Matrix4, attributes: string[]): THREE.BufferGeometry {
  let geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  for (const name of Object.keys(geo.attributes)) {
    if (!attributes.includes(name)) geo.deleteAttribute(name);
  }
  geo.morphAttributes = {};
  geo.clearGroups();
  geo.applyMatrix4(toRoot);
  if (toRoot.determinant() < 0) flipWinding(geo);
  return geo;
}

export function batchStaticMeshes(root: THREE.Object3D, options: StaticBatchOptions = {}): StaticBatchResult {
  const excluded = new Set(options.exclude ?? []);
  root.updateMatrixWorld(true);
  const rootInverse = new THREE.Matrix4().copy(root.matrixWorld).invert();

  const buckets = new Map<string, THREE.Mesh[]>();
  root.traverse((obj) => {
    if (obj === root || !isBatchable(obj) || isExcluded(obj, root, excluded)) return;
    const mat = obj.material as THREE.Material;
    const key = `${mat.uuid}|${obj.castShadow ? 1 : 0}${obj.receiveShadow ? 1 : 0}|${obj.renderOrder}`;
    const list = buckets.get(key);
    if (list) list.push(obj);
    else buckets.set(key, [obj]);
  });

  const result: StaticBatchResult = { mergedMeshes: 0, batches: 0, geometries: [] };
  const toRoot = new THREE.Matrix4();

  for (const meshes of buckets.values()) {
    if (meshes.length < 2) continue;
    // Keep only the attributes every member has, so the merge is valid.
    const attributes = KEPT_ATTRIBUTES.filter((name) =>
      meshes.every((m) => m.geometry.getAttribute(name) !== undefined),
    ) as string[];
    if (!attributes.includes('position')) continue;

    const parts = meshes.map((m) => {
      toRoot.multiplyMatrices(rootInverse, m.matrixWorld);
      return bakeGeometry(m, toRoot, attributes);
    });
    const merged = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    if (!merged) continue;
    merged.computeBoundingBox();
    merged.computeBoundingSphere();

    const first = meshes[0];
    const batch = new THREE.Mesh(merged, first.material);
    batch.name = `staticBatch:${(first.material as THREE.Material).type}`;
    batch.castShadow = first.castShadow;
    batch.receiveShadow = first.receiveShadow;
    batch.renderOrder = first.renderOrder;
    batch.matrixAutoUpdate = false;
    root.add(batch);
    batch.updateMatrixWorld(true);

    for (const m of meshes) m.removeFromParent();
    result.mergedMeshes += meshes.length;
    result.batches += 1;
    result.geometries.push(merged);
  }

  return result;
}
