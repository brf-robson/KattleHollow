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
 */
import type { Season } from './seasons';

export const HERB_DATA = {
  chamomile: { color: '#F4C95D', sellPrice: 5, seasons: ['summer', 'spring'], night: false },
  mint: { color: '#76B889', sellPrice: 6, seasons: ['summer', 'autumn', 'spring'], night: false },
  lavender: { color: '#A48BD1', sellPrice: 7, seasons: ['summer', 'spring'], night: false },
  rosehip: { color: '#D96B52', sellPrice: 6, seasons: ['summer', 'autumn', 'winter'], night: false },
  hibiscus: { color: '#C8405A', sellPrice: 8, seasons: ['summer', 'autumn'], night: false },
  lemongrass: { color: '#B8C45A', sellPrice: 7, seasons: ['summer', 'autumn'], night: false },
  ginger: { color: '#D9A35B', sellPrice: 9, seasons: ['summer', 'autumn', 'winter', 'spring'], night: false },
  jasmine: { color: '#F2EEDC', sellPrice: 9, seasons: ['summer', 'autumn', 'winter', 'spring'], night: true },
} as const satisfies Record<string, { color: string; sellPrice: number; seasons: readonly Season[]; night: boolean }>;
