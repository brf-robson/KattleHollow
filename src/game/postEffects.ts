import * as THREE from 'three';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

/**
 * Final colour grade, run after tone mapping (sRGB values): a little more
 * colour and contrast, shadows lifted towards warm brown instead of grey,
 * and a soft vignette. One full-screen pass, so it costs next to nothing.
 */
export const CozyGradeShader = {
  name: 'CozyGradeShader',
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    saturation: { value: 1.14 },
    contrast: { value: 1.07 },
    shadowTint: { value: new THREE.Color(0.075, 0.045, 0.03) },
    highlightTint: { value: new THREE.Color(1.0, 0.975, 0.93) },
    vignette: { value: 0.28 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float saturation;
    uniform float contrast;
    uniform vec3 shadowTint;
    uniform vec3 highlightTint;
    uniform float vignette;
    varying vec2 vUv;
    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 c = tex.rgb;
      float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(luma), c, saturation);
      c = (c - 0.5) * contrast + 0.5;
      // Warm lift in the darks, a touch of cream in the lights.
      c = c * mix(vec3(1.0), highlightTint, smoothstep(0.55, 1.0, luma)) + shadowTint * (1.0 - smoothstep(0.0, 0.45, luma));
      vec2 d = vUv - 0.5;
      float v = 1.0 - vignette * smoothstep(0.32, 0.85, length(d * vec2(1.15, 1.0)));
      c *= v;
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), tex.a);
    }
  `,
};

/**
 * Soft hand-drawn outlines from the depth and normal buffers that the
 * ambient occlusion pass already renders, so the lines need no extra scene pass.
 */
export const SoftOutlineShader = {
  name: 'SoftOutlineShader',
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    tDepth: { value: null as THREE.Texture | null },
    tNormal: { value: null as THREE.Texture | null },
    resolution: { value: new THREE.Vector2(1, 1) },
    cameraNear: { value: 0.2 },
    cameraFar: { value: 120 },
    lineColor: { value: new THREE.Color(0x3b2417) },
    strength: { value: 0.55 },
    fadeStart: { value: 14 },
    fadeEnd: { value: 42 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    #include <packing>
    uniform sampler2D tDiffuse;
    uniform sampler2D tDepth;
    uniform sampler2D tNormal;
    uniform vec2 resolution;
    uniform float cameraNear;
    uniform float cameraFar;
    uniform vec3 lineColor;
    uniform float strength;
    uniform float fadeStart;
    uniform float fadeEnd;
    varying vec2 vUv;

    float viewDepth(vec2 uv) {
      float d = texture2D(tDepth, uv).x;
      return -perspectiveDepthToViewZ(d, cameraNear, cameraFar);
    }
    vec3 viewNormal(vec2 uv) {
      return texture2D(tNormal, uv).xyz * 2.0 - 1.0;
    }

    void main() {
      vec4 base = texture2D(tDiffuse, vUv);
      vec2 px = 1.0 / resolution;
      float dc = viewDepth(vUv);
      if (dc > fadeEnd) { gl_FragColor = base; return; }

      float dl = viewDepth(vUv - vec2(px.x, 0.0));
      float dr = viewDepth(vUv + vec2(px.x, 0.0));
      float du = viewDepth(vUv + vec2(0.0, px.y));
      float dd = viewDepth(vUv - vec2(0.0, px.y));
      // Only the far side of a step draws the line, so lines stay one pixel thin.
      float step = max(max(dl, dr), max(du, dd)) - dc;
      float depthEdge = smoothstep(0.06, 0.16, step / max(dc, 0.5));

      vec3 nc = viewNormal(vUv);
      float nEdge = 0.0;
      nEdge = max(nEdge, 1.0 - dot(nc, viewNormal(vUv + vec2(px.x, 0.0))));
      nEdge = max(nEdge, 1.0 - dot(nc, viewNormal(vUv + vec2(0.0, px.y))));
      float normalEdge = smoothstep(0.35, 0.7, nEdge) * 0.6;

      float edge = max(depthEdge, normalEdge);
      edge *= 1.0 - smoothstep(fadeStart, fadeEnd, dc);
      gl_FragColor = vec4(mix(base.rgb, base.rgb * lineColor * 2.2, clamp(edge * strength, 0.0, 1.0)), base.a);
    }
  `,
};

/** Objects the depth/normal pass must skip: glows, sprites, particles, see-through things. */
function skipInGBuffer(object: THREE.Object3D): boolean {
  if ((object as THREE.Sprite).isSprite || (object as THREE.Points).isPoints || (object as THREE.Line).isLine) return true;
  const mesh = object as THREE.Mesh;
  if (!mesh.isMesh) return false;
  if (object.userData.noGBuffer) return true;
  const mat = mesh.material;
  const list = Array.isArray(mat) ? mat : [mat];
  return list.some((m) => m.transparent || !m.depthWrite || (m as THREE.MeshBasicMaterial).isMeshBasicMaterial);
}

export interface ExtraEffects {
  ao: GTAOPass;
  outline: ShaderPass;
  setEnabled: (on: boolean) => void;
  setSize: (width: number, height: number, pixelRatio: number) => void;
  dispose: () => void;
}

/** Ambient occlusion (GTAO) plus outlines that reuse its depth and normals. */
export function createExtraEffects(
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
): ExtraEffects {
  const ao = new GTAOPass(scene, camera, width, height);
  ao.blendIntensity = 0.85;
  ao.updateGtaoMaterial({ radius: 0.55, distanceExponent: 1.6, thickness: 1.2, scale: 1.1, samples: 12 });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 8 });

  // The stock pass hides only points and lines while drawing depth and normals;
  // also hide glows, particles and see-through things so they cast no shading or lines.
  const hidden: THREE.Object3D[] = [];
  const internals = ao as unknown as { _overrideVisibility: () => void; _restoreVisibility: () => void };
  internals._overrideVisibility = () => {
    scene.traverseVisible((o) => {
      if (skipInGBuffer(o)) hidden.push(o);
    });
    for (const o of hidden) o.visible = false;
  };
  internals._restoreVisibility = () => {
    for (const o of hidden) o.visible = true;
    hidden.length = 0;
  };

  const outline = new ShaderPass(SoftOutlineShader);
  outline.uniforms.tDepth.value = ao.depthTexture;
  outline.uniforms.tNormal.value = ao.normalTexture;

  const setEnabled = (on: boolean) => {
    ao.enabled = on;
    outline.enabled = on;
  };
  const setSize = (w: number, h: number, pixelRatio: number) => {
    outline.uniforms.resolution.value.set(Math.max(1, Math.floor(w * pixelRatio)), Math.max(1, Math.floor(h * pixelRatio)));
  };

  return {
    ao,
    outline,
    setEnabled,
    setSize,
    dispose: () => {
      ao.dispose();
      outline.dispose();
    },
  };
}
