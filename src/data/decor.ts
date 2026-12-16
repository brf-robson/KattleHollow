/**
 * Decor pieces for the porch and yard.
 *
 * `storePrice: null` means it is not sold: it is either owned from the start
 * (`startsOwned`) or a gift from brewing a tea (see teas.ts).
 * To add a piece: add an entry here, its name in both dictionaries, and its
 * model in createArtifactMesh (src/game/models.ts).
 */
export const DECOR_DATA = {
  birch_stool: { startsOwned: true, storePrice: null },
  amber_lantern: { startsOwned: false, storePrice: null },
  clay_planter: { startsOwned: false, storePrice: null },
  tea_cushion: { startsOwned: false, storePrice: null },
  stone_birdbath: { startsOwned: false, storePrice: 25 },
  mushroom_totem: { startsOwned: false, storePrice: 30 },
  windmill_pinwheel: { startsOwned: false, storePrice: 35 },
  copper_sundial: { startsOwned: false, storePrice: 45 },
  honeybee_hive: { startsOwned: false, storePrice: 55 },
} as const satisfies Record<string, { startsOwned: boolean; storePrice: number | null }>;
