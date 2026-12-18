import type { HerbId } from '../game/types';

/**
 * Where a herb grows: the starting clearing, the grove across the creek, or
 * the pond on the west bank (only once the pond upgrade is bought).
 */
export type WorldArea = 'clearing' | 'grove' | 'pond';

/**
 * Where herbs grow. `id` must be unique; x/z are world coordinates
 * (the cabin is around z = -8, the campfire at x 7.4, z 3.6).
 * Grove herbs only appear once the grove is open (after the first milestone).
 */
export const HERB_SPAWNS: readonly { id: string; herbId: HerbId; x: number; z: number; area: WorldArea }[] = [
  { id: 'cham_1', herbId: 'chamomile', x: 3.4, z: 2.2, area: 'clearing' },
  { id: 'cham_2', herbId: 'chamomile', x: 4.8, z: -0.6, area: 'clearing' },
  { id: 'cham_3', herbId: 'chamomile', x: -3.2, z: 5.4, area: 'clearing' },
  { id: 'rose_1', herbId: 'rosehip', x: 10.1, z: -4.8, area: 'clearing' },
  { id: 'rose_2', herbId: 'rosehip', x: -8.2, z: -6.1, area: 'clearing' },
  { id: 'rose_3', herbId: 'rosehip', x: 11.4, z: 6.2, area: 'clearing' },
  { id: 'mint_1', herbId: 'mint', x: -8.6, z: 2.5, area: 'clearing' },
  { id: 'mint_2', herbId: 'mint', x: -9.4, z: -1.4, area: 'clearing' },
  { id: 'mint_3', herbId: 'mint', x: -8.8, z: 7.4, area: 'clearing' },
  { id: 'lav_1', herbId: 'lavender', x: 13.6, z: -0.5, area: 'clearing' },
  { id: 'lav_2', herbId: 'lavender', x: 1.8, z: 10.6, area: 'clearing' },
  { id: 'lav_3', herbId: 'lavender', x: -5.4, z: 11.8, area: 'clearing' },
  // Behind the cabin and by the east boulders
  { id: 'hib_1', herbId: 'hibiscus', x: -2.4, z: -14.0, area: 'clearing' },
  { id: 'hib_2', herbId: 'hibiscus', x: 2.8, z: -14.6, area: 'clearing' },
  { id: 'hib_3', herbId: 'hibiscus', x: 15.2, z: 3.4, area: 'clearing' },
  // South meadow
  { id: 'lem_1', herbId: 'lemongrass', x: 6.4, z: 13.4, area: 'clearing' },
  { id: 'lem_2', herbId: 'lemongrass', x: -1.2, z: 15.8, area: 'clearing' },
  { id: 'lem_3', herbId: 'lemongrass', x: 10.6, z: 10.4, area: 'clearing' },
  // Night jasmine: east of the cabin, the west meadow and the east boulders (opens at dusk)
  { id: 'jas_1', herbId: 'jasmine', x: 8.6, z: -8.6, area: 'clearing' },
  { id: 'jas_2', herbId: 'jasmine', x: -5.6, z: 8.8, area: 'clearing' },
  { id: 'jas_3', herbId: 'jasmine', x: 16.2, z: -3.6, area: 'clearing' },
  // The grove across the creek
  { id: 'gin_1', herbId: 'ginger', x: -18.0, z: -1.9, area: 'grove' },
  { id: 'gin_2', herbId: 'ginger', x: -22.4, z: 1.6, area: 'grove' },
  { id: 'gin_3', herbId: 'ginger', x: -16.6, z: 3.4, area: 'grove' },
  // Lotus floats near the edge of the pond (upgrade), within reach from the shore
  { id: 'lot_1', herbId: 'lotus', x: -26.2, z: 15.4, area: 'pond' },
  { id: 'lot_2', herbId: 'lotus', x: -22.0, z: 16.9, area: 'pond' },
  { id: 'lot_3', herbId: 'lotus', x: -24.3, z: 18.2, area: 'pond' },
];

/** Seconds before a picked herb grows back. */
export const HERB_RESPAWN_SECONDS = 28;

/** The grove west of the creek, reached over the stepping stones at z ≈ 1.5. */
export const GROVE = { x: -19.2, z: 1.2, radius: 5.4 } as const;

/** Where a visitor stands while waiting for their tea. */
export const VISITOR_SPOT = { x: -1.4, z: 5.8 } as const;

/**
 * Open plots kept free of trees and foliage for future buildings and
 * characters (Phase 2 widened the world for them). x/z are the centre.
 */
export const BUILD_PLOTS: readonly { id: string; x: number; z: number; radius: number }[] = [
  { id: 'east_meadow', x: 25, z: -4, radius: 8 }, // barn and pen (1.1)
  { id: 'south_hill', x: 8, z: 28, radius: 6 }, // apiary (1.1)
  { id: 'north_glade', x: 1, z: -27, radius: 6 }, // greenhouse (1.2)
  { id: 'west_bank', x: -24, z: 16, radius: 5.5 }, // pond (Phase 4.5)
  // Kept free for later
  { id: 'north_east', x: 32, z: -16, radius: 5 },
  { id: 'south_edge', x: 0, z: 39, radius: 4.5 },
];

/** Small groups of trees dotted around the wider meadow (centre x/z). */
export const COPSES: readonly [number, number][] = [
  [-16, 17], [18, 15], [22, -16], [-13, -19], [12, -24], [-30, -8], [30, 8], [-14, 30], [24, 26], [-33, 18], [-22, -24],
];

/** Every tree in the copses, as [x, z, seed]. The player bumps into these. */
export const COPSE_TREES: readonly [number, number, number][] = COPSES.flatMap(([cx, cz], c) =>
  [0, 1, 2, 3].map((k): [number, number, number] => {
    const a = k * 2.1 + c;
    const r = 1.6 + (k % 2);
    return [cx + Math.cos(a) * r, cz + Math.sin(a) * r, 200 + c * 4 + k];
  }),
);
