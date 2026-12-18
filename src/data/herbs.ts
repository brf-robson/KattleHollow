/**
 * Herbs that grow in the clearing (and, later, in the grove).
 *
 * To add a herb: add an entry here, its spawn points in world.ts, its name
 * and hint in both dictionaries (src/i18n/en.ts and pt-BR.ts), and a look in
 * createHerbCluster (src/game/models.ts). Old saves pick it up at 0.
 *
 * `seasons`: when it grows wild everywhere. Out of season only its first
 * spawn point (in world.ts) keeps a plant, and the garden can grow it.
 * `night`: it only opens between dusk and dawn.
 * `seedOnly`: never grows wild; seeds come from the store (see
 * isSeedAvailable in cozyLoop.ts) and it is grown in the garden.
 * Lotus grows only at the pond (an upgrade), so it has spawns in world.ts.
 */
import type { Season } from './seasons';

export const HERB_DATA = {
  chamomile: { color: '#F4C95D', sellPrice: 5, seasons: ['summer', 'spring'], night: false, seedOnly: false },
  mint: { color: '#76B889', sellPrice: 6, seasons: ['summer', 'autumn', 'spring'], night: false, seedOnly: false },
  lavender: { color: '#A48BD1', sellPrice: 7, seasons: ['summer', 'spring'], night: false, seedOnly: false },
  rosehip: { color: '#D96B52', sellPrice: 6, seasons: ['summer', 'autumn', 'winter'], night: false, seedOnly: false },
  hibiscus: { color: '#C8405A', sellPrice: 8, seasons: ['summer', 'autumn'], night: false, seedOnly: false },
  lemongrass: { color: '#B8C45A', sellPrice: 7, seasons: ['summer', 'autumn'], night: false, seedOnly: false },
  ginger: { color: '#D9A35B', sellPrice: 9, seasons: ['summer', 'autumn', 'winter', 'spring'], night: false, seedOnly: false },
  jasmine: { color: '#F2EEDC', sellPrice: 9, seasons: ['summer', 'autumn', 'winter', 'spring'], night: true, seedOnly: false },
  // Phase 4.5: calendula from Market seeds, lotus from the pond
  calendula: { color: '#F29A2E', sellPrice: 8, seasons: ['autumn', 'spring'], night: false, seedOnly: true },
  lotus: { color: '#F3A6C4', sellPrice: 11, seasons: ['summer', 'spring'], night: false, seedOnly: false },
} as const satisfies Record<
  string,
  { color: string; sellPrice: number; seasons: readonly Season[]; night: boolean; seedOnly: boolean }
>;
