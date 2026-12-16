import type { ArtifactId, HerbId } from '../game/types';

/**
 * Teas brewed at the porch kettle. Order here is the order in the kettle menu.
 *
 * To add a tea: add an entry here and its name in both dictionaries.
 * `unlocksDecor` is the decor piece the first brew gives as a gift.
 */
export const TEA_DATA = {
  golden_chamomile: {
    ingredients: { chamomile: 2, rosehip: 1 },
    unlocksDecor: 'amber_lantern',
    cupColor: '#E6A845',
  },
  woodland_mint: {
    ingredients: { mint: 2, chamomile: 1 },
    unlocksDecor: 'clay_planter',
    cupColor: '#7BB68D',
  },
  twilight_lavender: {
    ingredients: { lavender: 2, rosehip: 1 },
    unlocksDecor: 'tea_cushion',
    cupColor: '#9D84C9',
  },
} as const satisfies Record<
  string,
  { ingredients: Partial<Record<HerbId, number>>; unlocksDecor: ArtifactId; cupColor: string }
>;
