/**
 * Upgrades bought with coins (Phase 4.5, "economy and expansion").
 *
 * Order here is the order in the store's Upgrades tab. Each one changes
 * something the player can see in the valley. `requires` lists what must be
 * true before it can be bought:
 * - `milestone`: 'cabin' (first milestone) or 'bloom' (second)
 * - `gardenHarvests`: plants picked from the garden so far
 * - `upgrades`: other upgrades bought first
 * To add one: an entry here, its name and description in both dictionaries
 * (upgrades), and what it does in cozyLoop.ts.
 */
export const UPGRADE_DATA = {
  /** Store level 2: teas can be sold, and brewed cups wait on a shelf. */
  stall_awning: { price: 150, requires: { milestone: 'cabin' } },
  /** Two more garden plots (6). */
  garden_six: { price: 120, requires: { gardenHarvests: 1 } },
  /** Garden plants grow faster. */
  watering_can: { price: 180, requires: { upgrades: ['garden_six'] } },
  /** Store level 3: a daily order that pays extra. */
  stall_market: { price: 400, requires: { milestone: 'bloom', upgrades: ['stall_awning'] } },
  /** Two more garden plots (8). */
  garden_eight: { price: 250, requires: { upgrades: ['garden_six', 'stall_market'] } },
} as const satisfies Record<
  string,
  {
    price: number;
    requires: { milestone?: 'cabin' | 'bloom'; gardenHarvests?: number; upgrades?: readonly string[] };
  }
>;

/** Garden plots with no upgrade, with garden_six and with garden_eight. */
export const GARDEN_PLOTS_BASE = 4;
export const GARDEN_PLOTS_SIX = 6;
export const GARDEN_PLOTS_EIGHT = 8;

/** The watering can makes garden plants grow this much faster (stacks with rain). */
export const WATERING_CAN_SPEED = 1.25;

/** Cups of each tea the shelf holds (store level 2). */
export const TEA_SHELF_MAX = 5;

/** A tea sold at the store pays its herbs plus this; a visitor pays herbs + VISITOR_BASE_REWARD. */
export const TEA_STORE_BONUS = 6;

/** The daily order (store level 3) pays this times the usual price, once a day. */
export const DAILY_ORDER_MULTIPLIER = 1.5;
