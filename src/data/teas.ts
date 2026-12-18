import type { ArtifactId, HerbId } from '../game/types';

/**
 * Teas brewed at the porch kettle. Order here is the order in the kettle menu.
 *
 * To add a tea: add an entry here and its name in both dictionaries.
 * `unlocksDecor` is the decor piece the first brew gives as a gift.
 * `secret` teas stay hidden in the menu until the player finds them by
 * mixing herbs in the kettle's Experiment mode. Every recipe uses 3 herbs in
 * total, and no two recipes may use the same mix (a test checks this).
 */
export const TEA_DATA = {
  golden_chamomile: {
    ingredients: { chamomile: 2, rosehip: 1 },
    unlocksDecor: 'amber_lantern',
    cupColor: '#E6A845',
    secret: false,
  },
  woodland_mint: {
    ingredients: { mint: 2, chamomile: 1 },
    unlocksDecor: 'clay_planter',
    cupColor: '#7BB68D',
    secret: false,
  },
  twilight_lavender: {
    ingredients: { lavender: 2, rosehip: 1 },
    unlocksDecor: 'tea_cushion',
    cupColor: '#9D84C9',
    secret: false,
  },
  crimson_hibiscus: {
    ingredients: { hibiscus: 2, rosehip: 1 },
    unlocksDecor: 'porcelain_teapot',
    cupColor: '#C8405A',
    secret: false,
  },
  meadow_lemongrass: {
    ingredients: { lemongrass: 2, chamomile: 1 },
    unlocksDecor: 'drying_rack',
    cupColor: '#C9C76A',
    secret: false,
  },
  grove_ginger: {
    ingredients: { ginger: 2, lavender: 1 },
    unlocksDecor: 'quilted_armchair',
    cupColor: '#D9A35B',
    secret: false,
  },
  midnight_jasmine: {
    ingredients: { jasmine: 2, chamomile: 1 },
    unlocksDecor: 'star_lantern',
    cupColor: '#E9DFB4',
    secret: false,
  },
  // Phase 4.5: from the new herbs
  sunny_calendula: {
    ingredients: { calendula: 2, chamomile: 1 },
    unlocksDecor: 'flower_wheelbarrow',
    cupColor: '#F0A23A',
    secret: false,
  },
  serene_lotus: {
    ingredients: { lotus: 2, lavender: 1 },
    unlocksDecor: 'lotus_lamp',
    cupColor: '#F0B6CF',
    secret: false,
  },
  moonlit_bloom: {
    ingredients: { lavender: 1, hibiscus: 1, lemongrass: 1 },
    unlocksDecor: 'moon_lamp',
    cupColor: '#B48FD8',
    secret: true,
  },
  forest_spice: {
    ingredients: { ginger: 1, mint: 1, rosehip: 1 },
    unlocksDecor: 'firefly_jar',
    cupColor: '#C9783F',
    secret: true,
  },
} as const satisfies Record<
  string,
  { ingredients: Partial<Record<HerbId, number>>; unlocksDecor: ArtifactId; cupColor: string; secret: boolean }
>;

/** How many herbs go into one pot in Experiment mode. */
export const EXPERIMENT_HERB_COUNT = 3;
