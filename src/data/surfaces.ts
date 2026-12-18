/**
 * The creek and the things built over it that the player walks on (Phase 4.5).
 *
 * The creek runs north to south along x ≈ -11.5 (creekCenterX in
 * src/game/worldMath.ts). It springs from a small waterfall in the north and
 * fades into the woods in the south. Water follows the terrain, so it stays
 * in its channel over the hills.
 *
 * Surfaces decide the footstep sound and walking speed: grass is the default,
 * wood is the porch, the cabin and the footbridge, stone is a stepping stone,
 * water is wading in the creek (slower, with splashes).
 */
export type Surface = 'grass' | 'wood' | 'stone' | 'water';

/** Where the creek starts (spring and waterfall) and where it fades out, as z. */
export const CREEK_NORTH_Z = -47;
export const CREEK_SOUTH_Z = 68;
/** The water is this far below the banks (the channel is 0.58 m deep at its centre). */
export const CREEK_WATER_DROP = 0.2;
/** Half the width of the water; within this the player is wading. */
export const CREEK_HALF_WIDTH = 1.5;

/** Walking speed while wading, as a share of the normal speed. */
export const WADE_SPEED = 0.6;

/**
 * The wooden footbridge: centred on the creek at z = BRIDGE.z, crossing along x.
 * The deck rises in an arch of `arch` metres; the rails run along both sides.
 */
export const BRIDGE = { z: 1.5, halfLength: 2.05, halfWidth: 0.82, deckY: 0.02, arch: 0.2, railInset: 0.07 } as const;

/** The second crossing: stepping stones near the spring. Offsets from the creek centre. */
export const STEPPING_STONES_Z = -34;
export const STEPPING_STONES: readonly { dx: number; dz: number; radius: number }[] = [
  { dx: -1.75, dz: 0.15, radius: 0.42 },
  { dx: -0.9, dz: -0.2, radius: 0.4 },
  { dx: 0, dz: 0.1, radius: 0.44 },
  { dx: 0.9, dz: -0.15, radius: 0.4 },
  { dx: 1.75, dz: 0.12, radius: 0.42 },
];
/** How high the top of a stepping stone stands above the water. */
export const STEPPING_STONE_LIFT = 0.1;
