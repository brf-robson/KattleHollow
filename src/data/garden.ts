/**
 * The garden bed next to the cabin (Phase 3).
 *
 * Seeds are bought at the market stall once the player has picked that herb
 * at least once. A seed grows in any season (the bed is sheltered), so the
 * garden is the way to get herbs that are out of season in the wild.
 */

// Planting spots in the bed: 4 to start, more with upgrades (GARDEN_PLOTS_* in upgrades.ts).

/** In-game minutes for a seed to grow, in clear weather (8 hours: 4 real minutes). */
export const GARDEN_GROW_MINUTES = 480;

/** Rain waters the garden: it grows this much faster while it rains. */
export const GARDEN_RAIN_BONUS = 1.5;

/** Herbs picked from one grown plant. */
export const GARDEN_HARVEST_YIELD = 3;

/** A seed costs the herb's sell price minus this (at least GARDEN_MIN_SEED_PRICE). */
export const GARDEN_SEED_DISCOUNT = 2;
export const GARDEN_MIN_SEED_PRICE = 3;

/**
 * Centres (x, z) of the extra garden bed stretches east of the main bed, each
 * with two plots: the first comes with garden_six, the second with garden_eight.
 */
export const GARDEN_EXTENSIONS: readonly [number, number][] = [
  [7.655, 0.2],
  [8.625, 0.2],
];
