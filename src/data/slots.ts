/** Where a decor spot is. Cabin spots are inside the cabin; grove spots open with the grove. */
export type SlotArea = 'porch' | 'yard' | 'cabin' | 'grove';

/**
 * Decor spots, in the order the game lists them.
 * - porch: positions come from the cabin model (src/game/models.ts)
 * - yard and grove: x/z are world coordinates; a stone plinth is drawn under them
 * - cabin: x/z are relative to the centre of the cabin room (src/game/interior.ts)
 * To add a spot: add an entry here and its name in both dictionaries (slots).
 */
export const SLOT_DATA = {
  porch_left: { area: 'porch' },
  porch_center: { area: 'porch' },
  porch_right: { area: 'porch' },
  yard_garden: { area: 'yard', x: 4.4, z: 2.8 },
  yard_creek: { area: 'yard', x: -7.2, z: 0.2 },
  yard_hearth: { area: 'yard', x: 4.6, z: 5.4 },
  yard_well: { area: 'yard', x: -4.4, z: -1.6 },
  yard_meadow: { area: 'yard', x: 3.2, z: 9.0 },
  cabin_hearth: { area: 'cabin', x: -1.7, z: -1.7 },
  cabin_window: { area: 'cabin', x: 2.2, z: -1.8 },
  cabin_nook: { area: 'cabin', x: 2.6, z: 1.2 },
  cabin_rug: { area: 'cabin', x: 0.2, z: 0.4 },
  grove_shrine: { area: 'grove', x: -21.4, z: -1.0 },
  grove_pond: { area: 'grove', x: -17.4, z: 4.6 },
} as const satisfies Record<string, { area: SlotArea; x?: number; z?: number }>;
