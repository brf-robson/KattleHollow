import * as THREE from 'three';
import type { CozyProgressState, PlacementSlotId, VisitorId } from '../types';
import { HERB_DEFINITIONS, TEA_RECIPES, artifactColor } from '../cozyLoop';
import { createArtifactMesh } from '../artifactModels';
import { createHerbCluster } from '../models';
import { createVisitorMesh } from '../visitorModels';
import { floorHeightAt } from '../worldMath';
import { VISITOR_SPOT } from '../../data/world';
import { batchStaticMeshes } from '../staticBatch';
import { disposeObject, markShared } from '../dispose';
import type { CozyParticlePool } from '../particles';
import type { ProceduralTextureSet } from '../textures';
import type { buildCozyWorld } from '../worldBuilder';

type World = ReturnType<typeof buildCozyWorld>;

/**
 * The things in the world that follow the save: decor on its spots, the
 * visitor by the path and the plants in the garden bed. Each one is rebuilt
 * only when what it shows changes, and the old model is freed.
 */

/** Decor placed on the porch, yard, grove and cabin spots. */
export function createPlacedDecor(world: World, textures: ProceduralTextureSet) {
  const meshes: Partial<Record<PlacementSlotId, THREE.Group>> = {};
  const keys: Partial<Record<PlacementSlotId, string>> = {};
  const spinningRotors: THREE.Object3D[] = [];

  const sync = (progress: CozyProgressState) => {
    const slots = progress.placedArtifacts;
    for (const slotId of Object.keys(slots) as PlacementSlotId[]) {
      const artifactId = slots[slotId];
      const key = artifactId ? `${artifactId}:${artifactColor(progress, artifactId)}` : '';
      if ((keys[slotId] ?? '') === key) continue;
      keys[slotId] = key;
      const old = meshes[slotId];
      if (old) {
        world.placementSlots[slotId].remove(old);
        disposeObject(old);
        delete meshes[slotId];
      }
      if (artifactId) {
        const mesh = createArtifactMesh(artifactId, textures, artifactColor(progress, artifactId));
        world.placementSlots[slotId].add(mesh);
        meshes[slotId] = mesh;
      }
      world.placementMarkers[slotId].visible = !artifactId;
    }
    spinningRotors.length = 0;
    for (const mesh of Object.values(meshes)) {
      const rotor = mesh?.getObjectByName('pinwheelRotor');
      if (rotor) spinningRotors.push(rotor);
    }
  };

  const update = (dt: number) => {
    for (const rotor of spinningRotors) rotor.rotation.z -= dt * 2.4;
  };

  const dispose = () => {
    for (const mesh of Object.values(meshes)) if (mesh) disposeObject(mesh);
  };

  return { sync, update, dispose };
}

/** The visitor waiting by the path, with their tea floating above them. */
export function createVisitorSpot(scene: THREE.Scene, particles: CozyParticlePool) {
  const position = new THREE.Vector3(VISITOR_SPOT.x, floorHeightAt(VISITOR_SPOT.x, VISITOR_SPOT.z), VISITOR_SPOT.z);
  const cupGeo = markShared(new THREE.CylinderGeometry(0.11, 0.08, 0.14, 12));
  const cupMat = markShared(new THREE.MeshStandardMaterial({ color: 0xf0e4cf, roughness: 0.3 }));
  const teaMat = markShared(new THREE.MeshStandardMaterial({ color: 0xe6a845, emissive: 0xe6a845, emissiveIntensity: 0.6 }));
  const teaGeo = markShared(new THREE.CylinderGeometry(0.095, 0.095, 0.02, 12));

  const state = {
    group: null as THREE.Group | null,
    id: null as VisitorId | null,
    position,
  };
  let bob: THREE.Object3D | null = null;
  let cup: THREE.Object3D | null = null;

  const sync = (progress: CozyProgressState) => {
    const v = progress.visitor;
    if (state.group && (!v || v.id !== state.id)) {
      scene.remove(state.group);
      disposeObject(state.group);
      particles.spawnBurst(position.x, position.y + 0.5, position.z, 0xfff2df, 14);
      state.group = null;
      state.id = null;
      bob = cup = null;
    }
    if (v && !state.group) {
      const group = createVisitorMesh(v.id);
      group.position.copy(position);
      group.rotation.y = Math.PI * 0.85;
      cup = new THREE.Group();
      cup.name = 'cup';
      cup.add(new THREE.Mesh(cupGeo, cupMat));
      const tea = new THREE.Mesh(teaGeo, teaMat);
      tea.position.y = 0.06;
      cup.add(tea);
      cup.position.y = 1.25;
      group.add(cup);
      bob = group.getObjectByName('bob') ?? null;
      scene.add(group);
      state.group = group;
      state.id = v.id;
      particles.spawnBurst(position.x, position.y + 0.5, position.z, 0xffe493, 14);
    }
    if (v) {
      teaMat.color.set(TEA_RECIPES.find((r) => r.id === v.tea)?.cupColorCss ?? '#e6a845');
      teaMat.emissive.copy(teaMat.color);
    }
  };

  const update = (elapsedSec: number) => {
    if (bob) bob.position.y = Math.abs(Math.sin(elapsedSec * 2.6)) * 0.06;
    if (cup) {
      cup.position.y = 1.25 + Math.sin(elapsedSec * 1.8) * 0.05;
      cup.rotation.y = elapsedSec * 0.8;
    }
  };

  const dispose = () => {
    if (state.group) disposeObject(state.group);
    cupGeo.dispose();
    cupMat.dispose();
    teaGeo.dispose();
    teaMat.dispose();
  };

  return { state, sync, update, dispose };
}

/** Growth stage shown in the bed: 0 and 1 are buds, 2 is grown and ready to pick. */
export function gardenStage(growth: number): 0 | 1 | 2 {
  return growth >= 1 ? 2 : growth >= 0.34 ? 1 : 0;
}

/** The garden bed: one plant per plot, small while growing, full and bobbing when ready. */
export function createGardenPlants(scene: THREE.Scene, world: World, particles: CozyParticlePool) {
  const meshes: (THREE.Group | null)[] = world.gardenPlots.map(() => null);
  const keys: string[] = world.gardenPlots.map(() => '');

  const sync = (progress: CozyProgressState) => {
    const plots = progress.garden;
    world.gardenPlots.forEach((pos, i) => {
      const plot = plots[i] ?? null;
      const stage = plot ? gardenStage(plot.growth) : -1;
      const key = plot ? `${plot.herb}:${stage}` : '';
      if (key === keys[i]) return;
      const old = meshes[i];
      if (old) {
        scene.remove(old);
        disposeObject(old);
        meshes[i] = null;
      }
      keys[i] = key;
      if (!plot) return;
      // Still growing: green buds only, no blossom colour yet.
      const g = createHerbCluster(plot.herb, stage === 2 ? undefined : (stage as 0 | 1));
      // One draw call per material instead of one per petal.
      batchStaticMeshes(g);
      g.position.copy(pos);
      g.rotation.y = i * 1.7;
      g.scale.setScalar(stage === 0 ? 0.32 : stage === 1 ? 0.55 : 0.8);
      g.userData.ready = stage === 2;
      if (stage === 2) particles.spawnBurst(pos.x, pos.y + 0.3, pos.z, HERB_DEFINITIONS[plot.herb].colorHex, 8);
      scene.add(g);
      meshes[i] = g;
    });
  };

  /** Grown plants bob gently and sparkle now and then. */
  const update = (dt: number, elapsedSec: number) => {
    for (const g of meshes) {
      if (!g?.userData.ready) continue;
      g.rotation.z = Math.sin(elapsedSec * 2 + g.position.x * 3) * 0.06;
      if (Math.random() < dt * 0.8) particles.spawnBurst(g.position.x, g.position.y + 0.45, g.position.z, 0xfff2c0, 1);
    }
  };

  /** A little burst over each plant being picked. */
  const harvestBurst = () => {
    for (const g of meshes) {
      if (g?.userData.ready) particles.spawnBurst(g.position.x, g.position.y + 0.3, g.position.z, 0xfff2c0, 10);
    }
  };

  const dispose = () => {
    for (const g of meshes) if (g) disposeObject(g);
  };

  return { sync, update, harvestBurst, dispose };
}
