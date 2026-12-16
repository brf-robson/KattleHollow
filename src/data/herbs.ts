/**
 * Herbs that grow in the clearing.
 *
 * To add a herb: add an entry here, its spawn points in world.ts, its name
 * and hint in both dictionaries (src/i18n/en.ts and pt-BR.ts), and a look in
 * createHerbCluster (src/game/models.ts). Old saves pick it up at 0.
 */
export const HERB_DATA = {
  chamomile: { color: '#F4C95D', sellPrice: 5 },
  mint: { color: '#76B889', sellPrice: 6 },
  lavender: { color: '#A48BD1', sellPrice: 7 },
  rosehip: { color: '#D96B52', sellPrice: 6 },
} as const satisfies Record<string, { color: string; sellPrice: number }>;
