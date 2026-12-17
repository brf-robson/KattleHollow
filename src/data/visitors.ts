import type { ArtifactId, TeaId } from '../game/types';

/**
 * Animal neighbours who stop by and ask for a tea. They only ask for teas the
 * player has already brewed, preferring their `favorites`.
 * After `giftAfterVisits` cups they leave `gift` (a decor piece, not sold).
 * To add one: add an entry here, its name and lines in both dictionaries
 * (visitors), and its model in createVisitorMesh (src/game/visitorModels.ts).
 */
export const VISITOR_DATA = {
  fox: { favorites: ['golden_chamomile', 'crimson_hibiscus', 'forest_spice'], gift: 'wind_chime', color: '#D9763E' },
  hedgehog: { favorites: ['woodland_mint', 'grove_ginger'], gift: 'apple_basket', color: '#8A6A4E' },
  owl: { favorites: ['twilight_lavender', 'moonlit_bloom', 'midnight_jasmine'], gift: 'book_stack', color: '#A68A66' },
  rabbit: { favorites: ['meadow_lemongrass', 'golden_chamomile'], gift: 'flower_wreath', color: '#CFC6BA' },
} as const satisfies Record<string, { favorites: readonly TeaId[]; gift: ArtifactId; color: string }>;

/** Cups served to one visitor before they leave their gift. */
export const VISITOR_GIFT_AFTER = 3;

/** Seconds of play before the first visitor shows up, and between visitors. */
export const VISITOR_FIRST_DELAY_SECONDS = 20;
export const VISITOR_DELAY_SECONDS = 40;

/** Coins for a cup: this base plus what its herbs would sell for. */
export const VISITOR_BASE_REWARD = 10;
