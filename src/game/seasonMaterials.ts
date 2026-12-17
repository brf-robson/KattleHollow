import * as THREE from 'three';

/**
 * Season colouring for a material: multiplies its colour by a tint and lays
 * a little snow over it. Two uniforms, two lines in the shader.
 */
export interface SeasonTint {
  tint: { value: THREE.Vector3 };
  snow: { value: number };
}

export function createSeasonTint(): SeasonTint {
  return { tint: { value: new THREE.Vector3(1, 1, 1) }, snow: { value: 0 } };
}

/**
 * Adds the season tint to a standard material, keeping any shader change it
 * already has (the grass wind). `snowCover` is how white full snow makes it.
 */
export function addSeasonTint(material: THREE.MeshStandardMaterial, tint: SeasonTint, snowCover: number, key: string): void {
  const previous = material.onBeforeCompile;
  const previousKey = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    shader.uniforms.uSeasonTint = tint.tint;
    shader.uniforms.uSeasonSnow = tint.snow;
    shader.fragmentShader = `uniform vec3 uSeasonTint;\nuniform float uSeasonSnow;\n${shader.fragmentShader}`.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      diffuseColor.rgb *= uSeasonTint;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.68, 0.72, 0.8), uSeasonSnow * ${snowCover.toFixed(3)});`,
    );
  };
  // Materials with different patches must not share a compiled program.
  material.customProgramCacheKey = () => `${previousKey}|season:${key}:${snowCover}`;
}
