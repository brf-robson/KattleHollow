import type { HerbId } from '../game/types';

/**
 * Where herbs grow. `id` must be unique; x/z are world coordinates
 * (the cabin is around z = -8, the campfire at x 7.4, z 3.6).
 */
export const HERB_SPAWNS: readonly { id: string; herbId: HerbId; x: number; z: number }[] = [
  { id: 'cham_1', herbId: 'chamomile', x: 3.4, z: 2.2 },
  { id: 'cham_2', herbId: 'chamomile', x: 4.8, z: -0.6 },
  { id: 'cham_3', herbId: 'chamomile', x: -3.2, z: 5.4 },
  { id: 'rose_1', herbId: 'rosehip', x: 10.1, z: -4.8 },
  { id: 'rose_2', herbId: 'rosehip', x: -8.2, z: -6.1 },
  { id: 'rose_3', herbId: 'rosehip', x: 11.4, z: 6.2 },
  { id: 'mint_1', herbId: 'mint', x: -8.6, z: 2.5 },
  { id: 'mint_2', herbId: 'mint', x: -9.4, z: -1.4 },
  { id: 'mint_3', herbId: 'mint', x: -8.8, z: 7.4 },
  { id: 'lav_1', herbId: 'lavender', x: 13.6, z: -0.5 },
  { id: 'lav_2', herbId: 'lavender', x: 1.8, z: 10.6 },
  { id: 'lav_3', herbId: 'lavender', x: -5.4, z: 11.8 },
];

/** Seconds before a picked herb grows back. */
export const HERB_RESPAWN_SECONDS = 28;
