import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { CozyGradeShader, createExtraEffects } from '../postEffects';
import { resolveGraphicsConfig } from '../graphics';
import type { GraphicsSettings } from '../types';
import type { createPrecipitation } from '../precipitation';
import type { buildCozyWorld } from '../worldBuilder';

type World = ReturnType<typeof buildCozyWorld>;
export type EffectiveGraphics = ReturnType<typeof resolveGraphicsConfig>;

export interface RenderPipelineDeps {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  fog: THREE.FogExp2;
  sunLight: THREE.DirectionalLight;
  world: World;
  precipitation: ReturnType<typeof createPrecipitation>;
  isSoftwareGl: boolean;
  width: number;
  height: number;
}

/** Half-resolution bloom keeps the glow soft and cheap. */
const bloomSize = (w: number, h: number) => new THREE.Vector2(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));

/**
 * Post-processing (ambient occlusion and outlines on High, bloom, colour
 * grade) and the graphics settings that size the world: resolution,
 * shadows, view distance, grass and tree counts, fog.
 */
export function createRenderPipeline(d: RenderPipelineDeps) {
  const { renderer, scene, camera, world } = d;
  const composer = new EffectComposer(renderer);
  const bloomPass = new UnrealBloomPass(bloomSize(d.width, d.height), 0.2, 0.4, 0.92);
  const gradePass = new ShaderPass(CozyGradeShader);
  const extraEffects = createExtraEffects(scene, camera, d.width, d.height);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(extraEffects.ao);
  composer.addPass(extraEffects.outline);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
  composer.addPass(gradePass);

  let config: EffectiveGraphics;

  /** Applies settings live, without tearing down the WebGL context. */
  const apply = (settings: GraphicsSettings, batterySaver: boolean, w: number, h: number): EffectiveGraphics => {
    config = resolveGraphicsConfig(settings, d.isSoftwareGl, window.devicePixelRatio || 1, batterySaver);

    renderer.setPixelRatio(config.pixelRatio);
    renderer.setSize(w, h);
    composer.setPixelRatio(config.pixelRatio);
    composer.setSize(w, h);
    bloomPass.resolution.copy(bloomSize(w, h));
    extraEffects.setEnabled(config.extraEffectsEnabled);
    extraEffects.setSize(w, h, config.pixelRatio);

    camera.far = config.farPlane;
    camera.updateProjectionMatrix();
    extraEffects.outline.uniforms.cameraNear.value = camera.near;
    extraEffects.outline.uniforms.cameraFar.value = camera.far;
    world.setSkyRadius(config.farPlane * 0.9);
    world.grass.count = Math.round(world.totalGrassCount * config.grassRatio);
    d.precipitation.setBudget(config.grassRatio);
    d.fog.density = config.fogDensity;

    const visibleTrees = Math.max(18, Math.round(world.totalTreeCount * config.instancedFoliageRatio));
    world.treeTrunks.count = visibleTrees;
    world.treeCrownsLower.count = visibleTrees;
    world.treeCrownsMid.count = visibleTrees;
    world.treeCrownsUpper.count = visibleTrees;

    const visibleBirch = Math.max(6, Math.round(world.totalBirchCount * config.instancedFoliageRatio));
    world.birchTrunks.count = visibleBirch;
    world.birchCanopies.count = visibleBirch;

    renderer.shadowMap.enabled = config.shadowsEnabled;
    d.sunLight.castShadow = config.shadowsEnabled;
    if (config.shadowsEnabled) {
      const size = config.shadowMapSize;
      if (d.sunLight.shadow.mapSize.width !== size) {
        d.sunLight.shadow.mapSize.set(size, size);
        d.sunLight.shadow.map?.dispose();
        d.sunLight.shadow.map = null;
      }
    }
    renderer.shadowMap.needsUpdate = true;
    return config;
  };

  const render = () => {
    if (config.postProcessingEnabled && !d.isSoftwareGl) composer.render();
    else renderer.render(scene, camera);
  };

  const dispose = () => {
    composer.dispose();
    extraEffects.dispose();
    gradePass.dispose();
  };

  return { apply, render, dispose };
}
