import type { UPGRADE_DATA } from './upgrades';

type SlotUpgrade = keyof typeof UPGRADE_DATA;

/** Where a decor spot is. Cabin spots are inside the cabin; grove spots open with the grove. */
export type SlotArea = 'porch' | 'yard' | 'cabin' | 'grove';

/**
 * Decor spots, in the order the game lists them.
 * - porch: positions come from the cabin model (src/game/models.ts)
 * - yard and grove: x/z are world coordinates; a stone plinth is drawn under them
 * - cabin: x/z are relative to the centre of the cabin's living room
 *   (src/game/interior.ts); the bedroom is east of it, x 3.6 to 8.6;
 *   `y` lifts a spot off the floor (the sideboard top); `turn` and `scale`
 *   turn and shrink the decor standing there
 * - `upgrade`: the spot only appears once that upgrade is bought (upgrades.ts)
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
  cabin_nook: { area: 'cabin', x: 2.5, z: 0.05 },
  cabin_rug: { area: 'cabin', x: 0.2, z: 0.4 },
  grove_shrine: { area: 'grove', x: -21.4, z: -1.0 },
  grove_pond: { area: 'grove', x: -17.4, z: 4.6 },
  // Phase 4.5: spots that come with upgrades
  yard_lane: { area: 'yard', x: -2.0, z: 9.6, upgrade: 'meadow_plinths' },
  yard_pasture: { area: 'yard', x: 8.0, z: 8.4, upgrade: 'meadow_plinths' },
  cabin_sideboard_left: { area: 'cabin', x: -3.26, z: -1.25, y: 0.86, turn: 0.25, scale: 0.7, upgrade: 'cabin_shelf' },
  cabin_sideboard_right: { area: 'cabin', x: -3.26, z: -0.55, y: 0.86, turn: 0.25, scale: 0.7, upgrade: 'cabin_shelf' },
  pond_reeds: { area: 'grove', x: -24.6, z: 12.3, upgrade: 'pond' },
  pond_willow: { area: 'grove', x: -20.4, z: 17.4, upgrade: 'pond' },
  // v0.6.0: the bedroom (upgrade cabin_bedroom)
  bedroom_corner: { area: 'cabin', x: 4.45, z: -1.95, upgrade: 'cabin_bedroom' },
  bedroom_nightstand: { area: 'cabin', x: 7.75, z: -2.45, y: 0.62, scale: 0.6, upgrade: 'cabin_bedroom' },
  bedroom_window: { area: 'cabin', x: 8.0, z: 0.2, turn: -0.25, upgrade: 'cabin_bedroom' },
  bedroom_rug: { area: 'cabin', x: 5.7, z: 1.0, upgrade: 'cabin_bedroom' },
  bedroom_nook: { area: 'cabin', x: 8.0, z: 2.15, upgrade: 'cabin_bedroom' },
} as const satisfies Record<
  string,
  {
    area: SlotArea;
    x?: number;
    z?: number;
    y?: number;
    /** Turns of the decor (0.25 = a quarter turn, to face into the room). */
    turn?: number;
    /** Size of the decor on this spot (smaller on furniture). */
    scale?: number;
    upgrade?: SlotUpgrade;
  }
>;

/** The upgrade a spot needs, or null when it is there from the start. */
export function slotUpgrade(slotId: keyof typeof SLOT_DATA): SlotUpgrade | null {
  const d = SLOT_DATA[slotId] as { upgrade?: SlotUpgrade };
  return d.upgrade ?? null;
}
