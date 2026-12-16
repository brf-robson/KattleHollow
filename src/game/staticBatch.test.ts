import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { batchStaticMeshes } from './staticBatch';

function worldBox(obj: THREE.Object3D): THREE.Box3 {
  obj.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(obj);
}

test('merges meshes that share a material, keeping their place in the world', () => {
  const scene = new THREE.Scene();
  const mat = new THREE.MeshStandardMaterial();
  const other = new THREE.MeshStandardMaterial();
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const group = new THREE.Group();
  group.position.set(5, 0, 0);
  group.rotation.y = Math.PI / 2;
  scene.add(group);
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(i * 2, 0, 0);
    m.castShadow = true;
    group.add(m);
  }
  const lone = new THREE.Mesh(geo, other);
  scene.add(lone);
  const before = worldBox(scene);

  const result = batchStaticMeshes(scene);

  assert.equal(result.batches, 1);
  assert.equal(result.mergedMeshes, 4);
  const meshes: THREE.Mesh[] = [];
  scene.traverse((o) => (o as THREE.Mesh).isMesh && meshes.push(o as THREE.Mesh));
  assert.equal(meshes.length, 2, 'one batch plus the mesh with its own material');
  const batch = meshes.find((m) => m.material === mat)!;
  assert.equal(batch.castShadow, true);
  const after = worldBox(scene);
  assert.ok(before.min.distanceTo(after.min) < 1e-6 && before.max.distanceTo(after.max) < 1e-6);
});

test('leaves excluded subtrees, hidden meshes and meshes with children alone', () => {
  const scene = new THREE.Scene();
  const mat = new THREE.MeshStandardMaterial();
  const geo = new THREE.BoxGeometry();
  const animated = new THREE.Group();
  animated.add(new THREE.Mesh(geo, mat), new THREE.Mesh(geo, mat));
  const hidden = new THREE.Mesh(geo, mat);
  hidden.visible = false;
  const parent = new THREE.Mesh(geo, mat);
  parent.add(new THREE.PointLight());
  scene.add(animated, hidden, parent, new THREE.Mesh(geo, mat));

  const result = batchStaticMeshes(scene, { exclude: [animated] });
  assert.equal(result.batches, 0, 'only one free mesh is left, nothing to merge');
  assert.equal(animated.children.length, 2);
});

test('mirrored meshes keep their faces pointing outwards', () => {
  const root = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial();
  const geo = new THREE.PlaneGeometry(1, 1); // faces +z
  const a = new THREE.Mesh(geo, mat);
  const b = new THREE.Mesh(geo, mat);
  b.scale.x = -1;
  root.add(a, b);
  const { geometries } = batchStaticMeshes(root);
  const pos = geometries[0].getAttribute('position');
  const n = new THREE.Vector3();
  const tri = new THREE.Triangle();
  for (let v = 0; v < pos.count; v += 3) {
    tri.set(
      new THREE.Vector3().fromBufferAttribute(pos, v),
      new THREE.Vector3().fromBufferAttribute(pos, v + 1),
      new THREE.Vector3().fromBufferAttribute(pos, v + 2),
    );
    tri.getNormal(n);
    assert.ok(n.z > 0.99, `triangle ${v / 3} faces ${n.z}`);
  }
});
