import type { Weather } from '../data/seasons';

/**
 * Live values the game reads every frame, changed only by the dev mod menu
 * (devMode.ts). With dev mode off they stay at these defaults, so the game
 * plays as usual. Kept apart from devMode.ts so worldTime and the player
 * motion can read it without import cycles.
 */
export const devTuning: { speed: number; weather: Weather | null } = { speed: 1, weather: null };
