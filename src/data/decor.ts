/**
 * Decor pieces for the porch, yard, cabin and grove.
 *
 * `storePrice: null` means it is not sold: it is either owned from the start
 * (`startsOwned`), a gift from brewing a tea (see teas.ts) or a gift from a
 * visitor (see visitors.ts).
 * `variants` are the colour choices offered when placing it; the first is the
 * default. Each model paints its main part in the chosen colour.
 * `category` is the subcategory it is filed under in the store and in the
 * placement list (DECOR_CATEGORIES, in that order).
 * To add a piece: add an entry here, its name in both dictionaries, and its
 * model in createArtifactMesh (src/game/artifactModels.ts).
 */

/**
 * Subcategories of furniture and decor, in the order their chips show.
 * To add one: an id here and its label in both dictionaries
 * (categories.decor). A category with no piece on sale is simply not shown.
 */
export const DECOR_CATEGORIES = ['seating', 'furniture', 'lighting', 'garden', 'ornaments'] as const;
export type DecorCategory = (typeof DECOR_CATEGORIES)[number];

export const DECOR_DATA = {
  birch_stool: { category: 'seating', startsOwned: true, storePrice: null, variants: ['#C9A882', '#E8D8C0', '#7A5A44'] },
  amber_lantern: { category: 'lighting', startsOwned: false, storePrice: null, variants: ['#FFDEA6', '#FFB8A6', '#C8E6FF'] },
  clay_planter: { category: 'garden', startsOwned: false, storePrice: null, variants: ['#C26C4B', '#5E8DB8', '#E9DCC4'] },
  tea_cushion: { category: 'seating', startsOwned: false, storePrice: null, variants: ['#CF7254', '#6E9C78', '#8C79B8'] },
  stone_birdbath: { category: 'garden', startsOwned: false, storePrice: 25, variants: ['#8D877D', '#B8AE9C', '#6E7C86'] },
  mushroom_totem: { category: 'garden', startsOwned: false, storePrice: 30, variants: ['#D65342', '#E8A13C', '#7E6FC4'] },
  windmill_pinwheel: { category: 'garden', startsOwned: false, storePrice: 35, variants: ['#E87B54', '#5FA8C8', '#E6C14E'] },
  copper_sundial: { category: 'garden', startsOwned: false, storePrice: 45, variants: ['#D18249', '#C9C2B4', '#4F8F7A'] },
  honeybee_hive: { category: 'garden', startsOwned: false, storePrice: 55, variants: ['#E3B964', '#C98D4E', '#EAD9A8'] },
  // Phase 2: tea gifts
  porcelain_teapot: { category: 'ornaments', startsOwned: false, storePrice: null, variants: ['#F2EDE4', '#7FA7CF', '#D8899A'] },
  drying_rack: { category: 'furniture', startsOwned: false, storePrice: null, variants: ['#B8C45A', '#A48BD1', '#D96B52'] },
  quilted_armchair: { category: 'seating', startsOwned: false, storePrice: null, variants: ['#B5533F', '#4F7A9A', '#7C9A4F'] },
  moon_lamp: { category: 'lighting', startsOwned: false, storePrice: null, variants: ['#E6E0FF', '#FFE2A8', '#BFF2E4'] },
  firefly_jar: { category: 'lighting', startsOwned: false, storePrice: null, variants: ['#FFE493', '#B6FF9A', '#9AD8FF'] },
  // Phase 2: visitor gifts
  wind_chime: { category: 'ornaments', startsOwned: false, storePrice: null, variants: ['#D18249', '#C9C2B4', '#6FB7C2'] },
  apple_basket: { category: 'ornaments', startsOwned: false, storePrice: null, variants: ['#D9473A', '#9CC24E', '#E8C14A'] },
  book_stack: { category: 'ornaments', startsOwned: false, storePrice: null, variants: ['#7A4E8C', '#3F6E8C', '#8C4E3F'] },
  flower_wreath: { category: 'ornaments', startsOwned: false, storePrice: null, variants: ['#F2A7B8', '#F4C95D', '#A9C8F0'] },
  // Phase 2: sold at the stall
  potted_fern: { category: 'garden', startsOwned: false, storePrice: 40, variants: ['#C26C4B', '#2F5D6E', '#E9DCC4'] },
  stone_lantern: { category: 'lighting', startsOwned: false, storePrice: 60, variants: ['#9A948A', '#B9B1A0', '#6F7A72'] },
  rocking_chair: { category: 'seating', startsOwned: false, storePrice: 75, variants: ['#8A5A3C', '#C9A882', '#4B3A2E'] },
  star_lantern: { category: 'lighting', startsOwned: false, storePrice: null, variants: ['#FFE9A8', '#BFD8FF', '#F6B8D0'] },
  // Phase 4.5: tea gifts from the new herbs
  flower_wheelbarrow: { category: 'garden', startsOwned: false, storePrice: null, variants: ['#C9573F', '#4F86A8', '#7A9A4F'] },
  lotus_lamp: { category: 'lighting', startsOwned: false, storePrice: null, variants: ['#F6B8D0', '#FFF1C9', '#C9B8F6'] },
  // Phase 4.5: sold once the store has its awning (DECOR_STORE_REQUIRES)
  bird_house: { category: 'garden', startsOwned: false, storePrice: 50, variants: ['#C9573F', '#5E8DB8', '#E8C14A'] },
  tea_cart: { category: 'furniture', startsOwned: false, storePrice: 80, variants: ['#7FA27A', '#C98D4E', '#D8899A'] },
  garden_bench: { category: 'seating', startsOwned: false, storePrice: 65, variants: ['#8A5A3C', '#5E7C5A', '#E9DCC4'] },
  // v0.6.0: furniture for the living room and the bedroom
  yarn_basket: { category: 'ornaments', startsOwned: false, storePrice: 30, variants: ['#C96444', '#6F9EC2', '#9A86C4'] },
  round_rug: { category: 'ornaments', startsOwned: false, storePrice: 40, variants: ['#C98A5B', '#6E9C78', '#9A86C4'] },
  side_table: { category: 'furniture', startsOwned: false, storePrice: 45, variants: ['#5E8DB8', '#C26C4B', '#E9DCC4'] },
  floor_lamp: { category: 'lighting', startsOwned: false, storePrice: 60, variants: ['#F2DDB0', '#E8A9A0', '#B8D4C8'] },
  teddy_bear: { category: 'ornaments', startsOwned: false, storePrice: 35, variants: ['#A8774F', '#E8D8C0', '#D98A96'] },
  dresser: { category: 'furniture', startsOwned: false, storePrice: 90, variants: ['#9A6A46', '#7FA27A', '#E9DCC4'] },
  loveseat: { category: 'seating', startsOwned: false, storePrice: 110, variants: ['#B5533F', '#4F7A9A', '#7C9A4F'] },
  grandfather_clock: { category: 'furniture', startsOwned: false, storePrice: 120, variants: ['#6B4630', '#8A5A3C', '#3F5A4E'] },
} as const satisfies Record<
  string,
  {
    category: DecorCategory;
    startsOwned: boolean;
    storePrice: number | null;
    variants: readonly [string, string, string];
  }
>;

/** Store decor that only goes on sale after an upgrade (Phase 4.5; bedroom pieces v0.6.0). */
export const DECOR_STORE_REQUIRES: Partial<Record<keyof typeof DECOR_DATA, 'stall_awning' | 'cabin_bedroom'>> = {
  bird_house: 'stall_awning',
  tea_cart: 'stall_awning',
  garden_bench: 'stall_awning',
  teddy_bear: 'cabin_bedroom',
  dresser: 'cabin_bedroom',
};
