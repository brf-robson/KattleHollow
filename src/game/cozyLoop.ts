import type {
  ArtifactId,
  ArtifactItem,
  CozyProgressState,
  DailyOrder,
  GardenPlot,
  HerbDefinition,
  HerbId,
  JournalTaskDef,
  JournalTaskId,
  PlacementSlotId,
  TeaId,
  TeaRecipe,
  UpgradeId,
  VisitorId,
  VisitorRequest,
} from './types';
import { HERB_DATA } from '../data/herbs';
import { TEA_DATA } from '../data/teas';
import { DECOR_DATA, DECOR_STORE_REQUIRES } from '../data/decor';
import { TASK_DATA, type TaskGoal } from '../data/tasks';
import { SLOT_DATA, slotUpgrade, type SlotArea } from '../data/slots';
import { VISITOR_BASE_REWARD, VISITOR_DATA, VISITOR_GIFT_AFTER } from '../data/visitors';
import { MILESTONES } from '../data/milestones';
import {
  DEFAULT_OUTFIT,
  DYE_DATA,
  DYE_IDS,
  FREE_DYES,
  FREE_HATS,
  HAT_DATA,
  HAT_IDS,
  OUTFIT_PARTS,
  type DyeId,
  type HatId,
  type Outfit,
  type OutfitPart,
} from '../data/wardrobe';
import {
  GARDEN_GROW_MINUTES,
  GARDEN_HARVEST_YIELD,
  GARDEN_MIN_SEED_PRICE,
  GARDEN_RAIN_BONUS,
  GARDEN_SEED_DISCOUNT,
} from '../data/garden';
import {
  DAILY_ORDER_MULTIPLIER,
  GARDEN_PLOTS_BASE,
  GARDEN_PLOTS_EIGHT,
  GARDEN_PLOTS_SIX,
  TEA_SHELF_MAX,
  TEA_STORE_BONUS,
  UPGRADE_DATA,
  WATERING_CAN_SPEED,
} from '../data/upgrades';
import { advanceClock, createStartClock, weatherAt, MINUTES_PER_DAY, type GameClock } from './worldTime';

// Content tables, built from the data files in src/data.

export const HERB_DEFINITIONS = Object.fromEntries(
  Object.entries(HERB_DATA).map(([id, h]) => [
    id,
    { id: id as HerbId, colorHex: parseInt(h.color.slice(1), 16), accentCss: h.color, sellPrice: h.sellPrice },
  ]),
) as Record<HerbId, HerbDefinition>;

export const HERB_IDS = Object.keys(HERB_DATA) as HerbId[];

export const TEA_RECIPES: TeaRecipe[] = Object.entries(TEA_DATA).map(([id, t]) => ({
  id: id as TeaId,
  ingredients: t.ingredients,
  unlocksDecor: t.unlocksDecor,
  cupColorCss: t.cupColor,
  secret: t.secret,
}));

export const ARTIFACT_ITEMS = Object.fromEntries(
  Object.entries(DECOR_DATA).map(([id, d]) => [
    id,
    {
      id: id as ArtifactId,
      unlockedByDefault: d.startsOwned,
      storePrice: d.storePrice as number | null,
      variants: d.variants as readonly string[],
    },
  ]),
) as Record<ArtifactId, ArtifactItem>;

export const JOURNAL_TASKS: JournalTaskDef[] = Object.entries(TASK_DATA).map(([id, t]) => ({
  id: id as JournalTaskId,
  goal: t.goal,
  rewardCoins: t.rewardCoins,
  target: t.target,
}));

export const SLOT_IDS = Object.keys(SLOT_DATA) as PlacementSlotId[];
export const VISITOR_IDS = Object.keys(VISITOR_DATA) as VisitorId[];

export function slotArea(slotId: PlacementSlotId): SlotArea {
  return SLOT_DATA[slotId].area;
}

/**
 * Spots the player can use now: grove spots wait for the grove to open, and
 * upgrade spots (Phase 4.5) for their upgrade.
 */
export function availableSlots(state: CozyProgressState): PlacementSlotId[] {
  return SLOT_IDS.filter((id) => isSlotAvailable(state, id));
}

export function isSlotAvailable(state: CozyProgressState, slotId: PlacementSlotId): boolean {
  if (slotArea(slotId) === 'grove' && !isGroveOpen(state)) return false;
  const upgrade = slotUpgrade(slotId);
  return upgrade === null || hasUpgrade(state, upgrade);
}

/** The grove across the creek opens with the first milestone. */
export function isGroveOpen(state: CozyProgressState): boolean {
  return state.milestoneShown;
}

const zeroHerbs = (): Record<HerbId, number> =>
  Object.fromEntries(HERB_IDS.map((h) => [h, 0])) as Record<HerbId, number>;

export function createInitialProgress(): CozyProgressState {
  return {
    coins: 20,
    herbs: zeroHerbs(),
    herbCountsById: zeroHerbs(),
    brewedTeas: [],
    ownedArtifacts: (Object.keys(ARTIFACT_ITEMS) as ArtifactId[]).filter((id) => ARTIFACT_ITEMS[id].unlockedByDefault),
    placedArtifacts: Object.fromEntries(SLOT_IDS.map((id) => [id, null])) as Record<
      PlacementSlotId,
      ArtifactId | null
    >,
    claimedTasks: [],
    commissionsCompleted: 0,
    serenityMoments: 0,
    totalGathered: 0,
    milestoneShown: false,
    bloomShown: false,
    artifactVariants: {},
    visitor: null,
    visitorVisits: Object.fromEntries(VISITOR_IDS.map((id) => [id, 0])) as Record<VisitorId, number>,
    visitorsServed: 0,
    clock: createStartClock(),
    seeds: zeroHerbs(),
    garden: Array.from({ length: GARDEN_PLOTS_BASE }, () => null),
    gardenHarvests: 0,
    upgrades: [],
    teaShelf: {},
    dailyOrderDay: -1,
    outfit: { hat: DEFAULT_OUTFIT.hat, colors: { ...DEFAULT_OUTFIT.colors } },
    ownedHats: [...FREE_HATS],
    ownedDyes: [...FREE_DYES],
  };
}

export function gatherHerb(
  state: CozyProgressState,
  herbId: HerbId,
  amount: number = 1,
): CozyProgressState {
  return {
    ...state,
    herbs: {
      ...state.herbs,
      [herbId]: state.herbs[herbId] + amount,
    },
    herbCountsById: {
      ...state.herbCountsById,
      [herbId]: state.herbCountsById[herbId] + amount,
    },
    totalGathered: state.totalGathered + amount,
  };
}

export function canBrewTea(state: CozyProgressState, teaId: TeaId): boolean {
  const recipe = TEA_RECIPES.find((r) => r.id === teaId);
  if (!recipe) return false;
  for (const [herb, needed] of Object.entries(recipe.ingredients) as [HerbId, number][]) {
    if ((state.herbs[herb] ?? 0) < needed) {
      return false;
    }
  }
  return true;
}

/** The recipe whose herbs are exactly this mix (order does not matter), if any. */
export function findRecipeForMix(mix: readonly HerbId[]): TeaRecipe | null {
  const counts: Partial<Record<HerbId, number>> = {};
  for (const h of mix) counts[h] = (counts[h] ?? 0) + 1;
  return (
    TEA_RECIPES.find((r) => {
      const entries = Object.entries(r.ingredients) as [HerbId, number][];
      const total = entries.reduce((a, [, n]) => a + n, 0);
      return total === mix.length && entries.every(([h, n]) => counts[h] === n);
    }) ?? null
  );
}

/**
 * How close a failed mix is to a secret tea not found yet: the most herbs it
 * shares with one (0 to 3). Used only to give a gentle hint.
 */
export function closestSecretMatch(state: CozyProgressState, mix: readonly HerbId[]): number {
  let best = 0;
  for (const r of TEA_RECIPES) {
    if (!r.secret || state.brewedTeas.includes(r.id)) continue;
    const left: Partial<Record<HerbId, number>> = { ...r.ingredients };
    let shared = 0;
    for (const h of mix) {
      if ((left[h] ?? 0) > 0) {
        left[h]! -= 1;
        shared++;
      }
    }
    best = Math.max(best, shared);
  }
  return best;
}

/** A tea is shown in the kettle menu once it is not secret, or once found. */
export function isTeaKnown(state: CozyProgressState, teaId: TeaId): boolean {
  return !TEA_DATA[teaId].secret || state.brewedTeas.includes(teaId);
}

export function secretTeasFound(state: CozyProgressState): number {
  return TEA_RECIPES.filter((r) => r.secret && state.brewedTeas.includes(r.id)).length;
}

/**
 * Experiment mode: brew whatever recipe the mix matches. A mix that matches
 * nothing uses no herbs (nothing in KattleHollow punishes the player).
 */
export function brewExperiment(
  state: CozyProgressState,
  mix: readonly HerbId[],
): ReturnType<typeof brewTea> & { teaId: TeaId | null; discovered: boolean } {
  const recipe = findRecipeForMix(mix);
  if (!recipe) return { next: state, brewed: false, newlyUnlockedArtifact: null, teaId: null, discovered: false };
  const res = brewTea(state, recipe.id);
  return { ...res, teaId: recipe.id, discovered: res.brewed && recipe.secret && !state.brewedTeas.includes(recipe.id) };
}

export function brewTea(
  state: CozyProgressState,
  teaId: TeaId,
): { next: CozyProgressState; brewed: boolean; newlyUnlockedArtifact: ArtifactId | null } {
  const recipe = TEA_RECIPES.find((r) => r.id === teaId);
  if (!recipe || !canBrewTea(state, teaId)) {
    return { next: state, brewed: false, newlyUnlockedArtifact: null };
  }

  const nextHerbs = { ...state.herbs };
  for (const [herb, needed] of Object.entries(recipe.ingredients) as [HerbId, number][]) {
    nextHerbs[herb] = Math.max(0, nextHerbs[herb] - needed);
  }

  const alreadyBrewed = state.brewedTeas.includes(teaId);
  const nextBrewed = alreadyBrewed ? state.brewedTeas : [...state.brewedTeas, teaId];

  const alreadyOwned = state.ownedArtifacts.includes(recipe.unlocksDecor);
  const nextOwned = alreadyOwned
    ? state.ownedArtifacts
    : [...state.ownedArtifacts, recipe.unlocksDecor];

  // With the store's shelf (level 2) every brewed cup also waits there to be sold.
  const shelved = storeLevel(state) >= 2 ? Math.min(TEA_SHELF_MAX, (state.teaShelf[teaId] ?? 0) + 1) : null;

  return {
    next: {
      ...state,
      herbs: nextHerbs,
      brewedTeas: nextBrewed,
      ownedArtifacts: nextOwned,
      serenityMoments: state.serenityMoments + 1,
      teaShelf: shelved === null ? state.teaShelf : { ...state.teaShelf, [teaId]: shelved },
    },
    brewed: true,
    newlyUnlockedArtifact: alreadyOwned ? null : recipe.unlocksDecor,
  };
}

export function placeArtifact(
  state: CozyProgressState,
  slotId: PlacementSlotId,
  artifactId: ArtifactId | null,
): CozyProgressState {
  if (artifactId !== null && !state.ownedArtifacts.includes(artifactId)) {
    return state;
  }
  if (!availableSlots(state).includes(slotId)) return state;
  const placedArtifacts = { ...state.placedArtifacts };
  if (artifactId !== null) {
    for (const slot of Object.keys(placedArtifacts) as PlacementSlotId[]) {
      if (placedArtifacts[slot] === artifactId) placedArtifacts[slot] = null;
    }
  }
  placedArtifacts[slotId] = artifactId;
  return { ...state, placedArtifacts };
}

/** Picks one of the artifact's colours; applies wherever it is placed. */
export function setArtifactVariant(
  state: CozyProgressState,
  artifactId: ArtifactId,
  variant: number,
): CozyProgressState {
  const count = ARTIFACT_ITEMS[artifactId].variants.length;
  if (!Number.isInteger(variant) || variant < 0 || variant >= count) return state;
  return { ...state, artifactVariants: { ...state.artifactVariants, [artifactId]: variant } };
}

export function artifactColor(state: CozyProgressState, artifactId: ArtifactId): string {
  const item = ARTIFACT_ITEMS[artifactId];
  return item.variants[state.artifactVariants[artifactId] ?? 0] ?? item.variants[0];
}

/** The upgrade a store decor piece waits for, or null when it is on sale from the start. */
export function artifactStoreRequirement(artifactId: ArtifactId): UpgradeId | null {
  return DECOR_STORE_REQUIRES[artifactId] ?? null;
}

/** Sold at the store and, for Phase 4.5 pieces, the store upgrade is bought. */
export function isArtifactForSale(state: CozyProgressState, artifactId: ArtifactId): boolean {
  const item = ARTIFACT_ITEMS[artifactId];
  if (!item || item.storePrice === null) return false;
  const needs = artifactStoreRequirement(artifactId);
  return needs === null || hasUpgrade(state, needs);
}

export function buyArtifact(
  state: CozyProgressState,
  artifactId: ArtifactId,
): { next: CozyProgressState; purchased: boolean } {
  const item = ARTIFACT_ITEMS[artifactId];
  if (!item || item.storePrice === null || !isArtifactForSale(state, artifactId)) {
    return { next: state, purchased: false };
  }
  if (state.ownedArtifacts.includes(artifactId) || state.coins < item.storePrice) {
    return { next: state, purchased: false };
  }
  return {
    next: {
      ...state,
      coins: state.coins - item.storePrice,
      ownedArtifacts: [...state.ownedArtifacts, artifactId],
    },
    purchased: true,
  };
}

/**
 * Sells up to `count` of a herb. If it is today's open order (store level 3),
 * the first one pays DAILY_ORDER_MULTIPLIER times its price.
 */
export function sellHerb(
  state: CozyProgressState,
  herbId: HerbId,
  count: number = 1,
): { next: CozyProgressState; sold: boolean; earned: number; amount: number; filledOrder: boolean } {
  const amount = Math.min(Math.max(0, Math.floor(count)), state.herbs[herbId] ?? 0);
  if (amount < 1) {
    return { next: state, sold: false, earned: 0, amount: 0, filledOrder: false };
  }
  const price = HERB_DEFINITIONS[herbId].sellPrice;
  const filledOrder = isOpenDailyOrder(state, { kind: 'herb', id: herbId });
  const earned = price * amount + (filledOrder ? orderBonus(price) : 0);
  return {
    next: {
      ...state,
      coins: state.coins + earned,
      herbs: {
        ...state.herbs,
        [herbId]: state.herbs[herbId] - amount,
      },
      dailyOrderDay: filledOrder ? state.clock.day : state.dailyOrderDay,
    },
    sold: true,
    earned,
    amount,
    filledOrder,
  };
}

// ---------------------------------------------------------------------------
// Upgrades, the tea shelf and the daily order (Phase 4.5)
// ---------------------------------------------------------------------------

export const UPGRADE_IDS = Object.keys(UPGRADE_DATA) as UpgradeId[];

export function hasUpgrade(state: CozyProgressState, id: UpgradeId): boolean {
  return state.upgrades.includes(id);
}

/** 1 = the starting stall, 2 = refurbished (sells teas), 3 = market (daily order). */
export function storeLevel(state: CozyProgressState): 1 | 2 | 3 {
  if (hasUpgrade(state, 'stall_market')) return 3;
  if (hasUpgrade(state, 'stall_awning')) return 2;
  return 1;
}

export function gardenPlotCount(upgrades: readonly UpgradeId[]): number {
  if (upgrades.includes('garden_eight')) return GARDEN_PLOTS_EIGHT;
  if (upgrades.includes('garden_six')) return GARDEN_PLOTS_SIX;
  return GARDEN_PLOTS_BASE;
}

/** What is still missing before an upgrade can be bought (empty when it is unlocked). */
export function missingForUpgrade(
  state: CozyProgressState,
  id: UpgradeId,
): { milestone?: 'cabin' | 'bloom'; gardenHarvests?: number; upgrades?: UpgradeId[] } {
  const req: { milestone?: 'cabin' | 'bloom'; gardenHarvests?: number; upgrades?: readonly string[] } =
    UPGRADE_DATA[id].requires;
  const missing: { milestone?: 'cabin' | 'bloom'; gardenHarvests?: number; upgrades?: UpgradeId[] } = {};
  if (req.milestone === 'cabin' && !state.milestoneShown) missing.milestone = 'cabin';
  if (req.milestone === 'bloom' && !state.bloomShown) missing.milestone = 'bloom';
  if (req.gardenHarvests !== undefined && state.gardenHarvests < req.gardenHarvests) {
    missing.gardenHarvests = req.gardenHarvests - state.gardenHarvests;
  }
  const ups = (req.upgrades ?? []).filter((u) => !hasUpgrade(state, u as UpgradeId)) as UpgradeId[];
  if (ups.length > 0) missing.upgrades = ups;
  return missing;
}

export function isUpgradeUnlocked(state: CozyProgressState, id: UpgradeId): boolean {
  return Object.keys(missingForUpgrade(state, id)).length === 0;
}

export function buyUpgrade(state: CozyProgressState, id: UpgradeId): { next: CozyProgressState; purchased: boolean } {
  const price = UPGRADE_DATA[id].price;
  if (hasUpgrade(state, id) || !isUpgradeUnlocked(state, id) || state.coins < price) {
    return { next: state, purchased: false };
  }
  const upgrades = [...state.upgrades, id];
  const plots = gardenPlotCount(upgrades);
  const garden =
    plots > state.garden.length
      ? [...state.garden, ...Array.from({ length: plots - state.garden.length }, () => null)]
      : state.garden;
  return { next: { ...state, coins: state.coins - price, upgrades, garden }, purchased: true };
}

/** A hat that needs a milestone first, and which one; null if it can be bought now. */
export function hatLockedBy(state: CozyProgressState, id: HatId): 'cabin' | 'bloom' | null {
  const req = (HAT_DATA[id] as { requires?: 'cabin' | 'bloom' }).requires;
  if (req === 'cabin' && !state.milestoneShown) return 'cabin';
  if (req === 'bloom' && !state.bloomShown) return 'bloom';
  return null;
}

export function buyHat(state: CozyProgressState, id: HatId): { next: CozyProgressState; purchased: boolean } {
  const price = HAT_DATA[id].price;
  if (state.ownedHats.includes(id) || hatLockedBy(state, id) || state.coins < price) return { next: state, purchased: false };
  return {
    next: { ...state, coins: state.coins - price, ownedHats: [...state.ownedHats, id], outfit: { ...state.outfit, hat: id } },
    purchased: true,
  };
}

export function buyDye(state: CozyProgressState, id: DyeId): { next: CozyProgressState; purchased: boolean } {
  const price = DYE_DATA[id].price;
  if (state.ownedDyes.includes(id) || state.coins < price) return { next: state, purchased: false };
  return { next: { ...state, coins: state.coins - price, ownedDyes: [...state.ownedDyes, id] }, purchased: true };
}

/** Puts on an owned hat; anything else leaves the state as it is. */
export function wearHat(state: CozyProgressState, id: HatId): CozyProgressState {
  if (!state.ownedHats.includes(id) || state.outfit.hat === id) return state;
  return { ...state, outfit: { ...state.outfit, hat: id } };
}

/** Dyes one part of the outfit with an owned colour. */
export function dyePart(state: CozyProgressState, part: OutfitPart, dye: DyeId): CozyProgressState {
  if (!state.ownedDyes.includes(dye) || state.outfit.colors[part] === dye) return state;
  return { ...state, outfit: { ...state.outfit, colors: { ...state.outfit.colors, [part]: dye } } };
}

/** What a tea's herbs would sell for. */
export function teaHerbValue(teaId: TeaId): number {
  const recipe = TEA_RECIPES.find((r) => r.id === teaId)!;
  let value = 0;
  for (const [h, n] of Object.entries(recipe.ingredients) as [HerbId, number][]) {
    value += HERB_DEFINITIONS[h].sellPrice * n;
  }
  return value;
}

/** A cup sold at the store: always a little less than a visitor pays for it. */
export function teaStorePrice(teaId: TeaId): number {
  return teaHerbValue(teaId) + TEA_STORE_BONUS;
}

export function shelfCount(state: CozyProgressState, teaId: TeaId): number {
  return state.teaShelf[teaId] ?? 0;
}

/** Sells up to `count` cups from the shelf; today's open order pays extra for the first. */
export function sellTea(
  state: CozyProgressState,
  teaId: TeaId,
  count: number = 1,
): { next: CozyProgressState; sold: boolean; earned: number; amount: number; filledOrder: boolean } {
  const amount = Math.min(Math.max(0, Math.floor(count)), shelfCount(state, teaId));
  if (storeLevel(state) < 2 || amount < 1) {
    return { next: state, sold: false, earned: 0, amount: 0, filledOrder: false };
  }
  const price = teaStorePrice(teaId);
  const filledOrder = isOpenDailyOrder(state, { kind: 'tea', id: teaId });
  const earned = price * amount + (filledOrder ? orderBonus(price) : 0);
  const left = shelfCount(state, teaId) - amount;
  const teaShelf = { ...state.teaShelf };
  if (left > 0) teaShelf[teaId] = left;
  else delete teaShelf[teaId];
  return {
    next: {
      ...state,
      coins: state.coins + earned,
      teaShelf,
      dailyOrderDay: filledOrder ? state.clock.day : state.dailyOrderDay,
    },
    sold: true,
    earned,
    amount,
    filledOrder,
  };
}

/** Extra coins the daily order adds on top of the usual price. */
function orderBonus(price: number): number {
  return Math.round(price * DAILY_ORDER_MULTIPLIER) - price;
}

/** A small, stable hash so the same day always asks for the same thing. */
function dayHash(day: number): number {
  let h = (day + 1) * 2654435761;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h ^= h >>> 12;
  return h >>> 0;
}

/**
 * Today's order at the market (store level 3), or null. It asks for a herb the
 * player has picked or a tea they have brewed, so it can always be filled.
 */
export function dailyOrder(state: CozyProgressState): DailyOrder | null {
  if (storeLevel(state) < 3) return null;
  const options: DailyOrder[] = [
    ...HERB_IDS.filter((h) => state.herbCountsById[h] > 0).map((id) => ({ kind: 'herb' as const, id })),
    ...TEA_RECIPES.filter((r) => state.brewedTeas.includes(r.id)).map((r) => ({ kind: 'tea' as const, id: r.id })),
  ];
  if (options.length === 0) return null;
  return options[dayHash(state.clock.day) % options.length];
}

/** The order is open until filled once today. */
export function isDailyOrderOpen(state: CozyProgressState): boolean {
  return dailyOrder(state) !== null && state.dailyOrderDay !== state.clock.day;
}

function isOpenDailyOrder(state: CozyProgressState, item: DailyOrder): boolean {
  const order = dailyOrder(state);
  return order !== null && order.kind === item.kind && order.id === item.id && state.dailyOrderDay !== state.clock.day;
}

/** What today's order pays for one (price with the bonus). */
export function dailyOrderPrice(order: DailyOrder): number {
  const price = order.kind === 'herb' ? HERB_DEFINITIONS[order.id].sellPrice : teaStorePrice(order.id);
  return price + orderBonus(price);
}

export function getJournalTaskProgress(state: CozyProgressState, taskId: JournalTaskId): number {
  const goal = TASK_DATA[taskId].goal as TaskGoal;
  switch (goal.kind) {
    case 'totalGathered':
      return state.totalGathered;
    case 'herbGathered':
      return state.herbCountsById[goal.herb];
    case 'teasBrewed':
      return state.brewedTeas.length;
    case 'secretTeas':
      return secretTeasFound(state);
    case 'slotsFilled':
      return getFilledSlotCount(state);
    case 'visitorsServed':
      return state.visitorsServed;
    case 'gardenHarvests':
      return state.gardenHarvests;
  }
}

export function canClaimJournalTask(state: CozyProgressState, taskId: JournalTaskId): boolean {
  const def = JOURNAL_TASKS.find((t) => t.id === taskId);
  if (!def) return false;
  if (state.claimedTasks.includes(taskId)) return false;
  return getJournalTaskProgress(state, taskId) >= def.target;
}

export function claimJournalTask(
  state: CozyProgressState,
  taskId: JournalTaskId,
): { next: CozyProgressState; claimed: boolean; reward: number } {
  const def = JOURNAL_TASKS.find((t) => t.id === taskId);
  if (!def || !canClaimJournalTask(state, taskId)) {
    return { next: state, claimed: false, reward: 0 };
  }

  return {
    next: {
      ...state,
      coins: state.coins + def.rewardCoins,
      claimedTasks: [...state.claimedTasks, taskId],
    },
    claimed: true,
    reward: def.rewardCoins,
  };
}

export function recordRelaxMoment(state: CozyProgressState): CozyProgressState {
  return {
    ...state,
    serenityMoments: state.serenityMoments + 1,
  };
}

export function getFilledSlotCount(state: CozyProgressState): number {
  return Object.values(state.placedArtifacts).filter((v) => v !== null).length;
}

export function getClaimableTaskCount(state: CozyProgressState): number {
  return JOURNAL_TASKS.filter((t) => canClaimJournalTask(state, t.id)).length;
}

function meets(state: CozyProgressState, goal: (typeof MILESTONES)[keyof typeof MILESTONES]): boolean {
  return (
    state.brewedTeas.length >= goal.teas &&
    getFilledSlotCount(state) >= goal.spots &&
    state.visitorsServed >= goal.visitors
  );
}

/** First milestone: "Cabin complete". Opens the grove. */
export function isCozyMilestoneComplete(state: CozyProgressState): boolean {
  return meets(state, MILESTONES.cabin);
}

/** Second milestone: "Hollow in Bloom". */
export function isBloomMilestoneComplete(state: CozyProgressState): boolean {
  return meets(state, MILESTONES.bloom);
}

/** The milestone the player is working towards now (the last one once both are done). */
export function currentMilestone(state: CozyProgressState): keyof typeof MILESTONES {
  return state.milestoneShown ? 'bloom' : 'cabin';
}

/**
 * Which milestone screen to show after a change, if one was just reached,
 * and the state with its flag set so it shows only once.
 */
export function checkMilestones(
  state: CozyProgressState,
): { next: CozyProgressState; reached: keyof typeof MILESTONES | null } {
  if (!state.milestoneShown && isCozyMilestoneComplete(state)) {
    return { next: { ...state, milestoneShown: true }, reached: 'cabin' };
  }
  if (state.milestoneShown && !state.bloomShown && isBloomMilestoneComplete(state)) {
    return { next: { ...state, bloomShown: true }, reached: 'bloom' };
  }
  return { next: state, reached: null };
}

// ---------------------------------------------------------------------------
// Visitors
// ---------------------------------------------------------------------------

/**
 * Chooses the next visitor and the tea they ask for, or null if the player
 * has not brewed any tea yet. `random` returns numbers in [0, 1).
 * Never the same visitor twice in a row; favourites are asked for more often.
 */
export function pickVisitor(
  state: CozyProgressState,
  random: () => number = Math.random,
  lastVisitor: VisitorId | null = null,
): VisitorRequest | null {
  const known = state.brewedTeas;
  if (known.length === 0) return null;
  const pool = VISITOR_IDS.filter((v) => v !== lastVisitor);
  const id = pool[Math.floor(random() * pool.length) % pool.length];
  const favorites = (VISITOR_DATA[id].favorites as readonly TeaId[]).filter((t) => known.includes(t));
  const choices = favorites.length > 0 && random() < 0.65 ? favorites : known;
  const tea = choices[Math.floor(random() * choices.length) % choices.length];
  return { id, tea };
}

export function visitorReward(teaId: TeaId): number {
  return VISITOR_BASE_REWARD + teaHerbValue(teaId);
}

/** A visitor can be served from the basket or, when there is one, a cup on the shelf. */
export function canServeVisitor(state: CozyProgressState): boolean {
  const v = state.visitor;
  return v !== null && (shelfCount(state, v.tea) > 0 || canBrewTea(state, v.tea));
}

/**
 * Brews the waiting visitor's tea from the basket and serves it.
 * On their VISITOR_GIFT_AFTER-th cup they also leave their gift.
 */
export function serveVisitor(state: CozyProgressState): {
  next: CozyProgressState;
  served: boolean;
  reward: number;
  gift: ArtifactId | null;
} {
  const v = state.visitor;
  if (!v || !canServeVisitor(state)) return { next: state, served: false, reward: 0, gift: null };
  const recipe = TEA_RECIPES.find((r) => r.id === v.tea)!;
  // A cup already on the shelf is served first, so the basket is kept.
  const fromShelf = shelfCount(state, v.tea) > 0;
  const herbs = { ...state.herbs };
  const teaShelf = { ...state.teaShelf };
  if (fromShelf) {
    const left = shelfCount(state, v.tea) - 1;
    if (left > 0) teaShelf[v.tea] = left;
    else delete teaShelf[v.tea];
  } else {
    for (const [h, n] of Object.entries(recipe.ingredients) as [HerbId, number][]) herbs[h] -= n;
  }

  const visits = state.visitorVisits[v.id] + 1;
  const giftId = VISITOR_DATA[v.id].gift as ArtifactId;
  const gift = visits >= VISITOR_GIFT_AFTER && !state.ownedArtifacts.includes(giftId) ? giftId : null;
  const reward = visitorReward(v.tea);
  return {
    next: {
      ...state,
      herbs,
      teaShelf: fromShelf ? teaShelf : state.teaShelf,
      coins: state.coins + reward,
      visitor: null,
      visitorVisits: { ...state.visitorVisits, [v.id]: visits },
      visitorsServed: state.visitorsServed + 1,
      ownedArtifacts: gift ? [...state.ownedArtifacts, gift] : state.ownedArtifacts,
    },
    served: true,
    reward,
    gift,
  };
}

// ---------------------------------------------------------------------------
// Time and the garden (Phase 3)
// ---------------------------------------------------------------------------

/**
 * Moves the clock on by `minutes` of game time and grows the garden.
 * Rain waters the garden, so it grows faster while it rains.
 */
export function advanceWorld(state: CozyProgressState, minutes: number): CozyProgressState {
  if (!(minutes > 0)) return state;
  const weather = weatherAt(state.clock);
  const rate =
    (minutes / GARDEN_GROW_MINUTES) *
    (weather === 'rain' ? GARDEN_RAIN_BONUS : 1) *
    (hasUpgrade(state, 'watering_can') ? WATERING_CAN_SPEED : 1);
  let gardenChanged = false;
  const garden = state.garden.map((plot) => {
    if (!plot || plot.growth >= 1) return plot;
    gardenChanged = true;
    return { ...plot, growth: Math.min(1, plot.growth + rate) };
  });
  return { ...state, clock: advanceClock(state.clock, minutes), garden: gardenChanged ? garden : state.garden };
}

/** When sleeping in the bedroom ends: 07:00 the next morning, or 19:00 after a nap (v0.6.0). */
export const WAKE_MINUTE = 7 * 60;
export const NAP_WAKE_MINUTE = 19 * 60;

/**
 * Minutes until the player wakes: `sleep` until 07:00 (the next day when it
 * is still evening), `nap` until 19:00. Zero when that hour has passed.
 */
export function minutesUntilWake(minute: number, kind: 'sleep' | 'nap'): number {
  const target = kind === 'sleep' ? WAKE_MINUTE : NAP_WAKE_MINUTE;
  let d = target - minute;
  if (kind === 'sleep' && d < 0) d += 1440;
  return Math.max(0, d);
}

/** Sleeps in the bedroom's bed: time passes (the garden grows) until waking up. */
export function sleepInBed(state: CozyProgressState, kind: 'sleep' | 'nap'): CozyProgressState {
  if (!hasUpgrade(state, 'cabin_bedroom')) return state;
  let left = minutesUntilWake(state.clock.minute, kind);
  let next = state;
  // An hour at a time, so rain that starts or stops on the way counts.
  while (left > 0) {
    const step = Math.min(60, left);
    next = advanceWorld(next, step);
    left -= step;
  }
  return next;
}

/**
 * Seeds are sold for herbs the player has picked at least once. Herbs that
 * never grow wild (seedOnly, like calendula) come with the Market (store level 3).
 */
export function isSeedAvailable(state: CozyProgressState, herbId: HerbId): boolean {
  if (HERB_DATA[herbId].seedOnly) return storeLevel(state) >= 3;
  return state.herbCountsById[herbId] > 0;
}

export function seedPrice(herbId: HerbId): number {
  return Math.max(GARDEN_MIN_SEED_PRICE, HERB_DATA[herbId].sellPrice - GARDEN_SEED_DISCOUNT);
}

export function buySeed(state: CozyProgressState, herbId: HerbId): { next: CozyProgressState; purchased: boolean } {
  const price = seedPrice(herbId);
  if (!isSeedAvailable(state, herbId) || state.coins < price) return { next: state, purchased: false };
  return {
    next: { ...state, coins: state.coins - price, seeds: { ...state.seeds, [herbId]: state.seeds[herbId] + 1 } },
    purchased: true,
  };
}

export function plantSeed(
  state: CozyProgressState,
  plot: number,
  herbId: HerbId,
): { next: CozyProgressState; planted: boolean } {
  if (!Number.isInteger(plot) || plot < 0 || plot >= state.garden.length) return { next: state, planted: false };
  if (state.garden[plot] !== null || state.seeds[herbId] < 1) return { next: state, planted: false };
  const garden = [...state.garden];
  garden[plot] = { herb: herbId, growth: 0 };
  return {
    next: { ...state, garden, seeds: { ...state.seeds, [herbId]: state.seeds[herbId] - 1 } },
    planted: true,
  };
}

/** Picks every fully grown plant. Each gives GARDEN_HARVEST_YIELD herbs. */
export function harvestGarden(state: CozyProgressState): {
  next: CozyProgressState;
  harvested: Partial<Record<HerbId, number>>;
  count: number;
} {
  let next = state;
  const harvested: Partial<Record<HerbId, number>> = {};
  let count = 0;
  const garden = [...state.garden];
  garden.forEach((plot, i) => {
    if (!plot || plot.growth < 1) return;
    next = gatherHerb(next, plot.herb, GARDEN_HARVEST_YIELD);
    harvested[plot.herb] = (harvested[plot.herb] ?? 0) + GARDEN_HARVEST_YIELD;
    garden[i] = null;
    count++;
  });
  if (count === 0) return { next: state, harvested, count };
  return { next: { ...next, garden, gardenHarvests: state.gardenHarvests + count }, harvested, count };
}

export function readyPlotCount(state: CozyProgressState): number {
  return state.garden.filter((p) => p !== null && p.growth >= 1).length;
}

/** Real minutes left for a plot at normal speed in clear weather (rounded up). */
export function plotMinutesLeft(plot: GardenPlot, minutesPerRealSecond: number, speed: number = 1): number {
  if (plot.growth >= 1 || minutesPerRealSecond <= 0) return 0;
  return Math.ceil(((1 - plot.growth) * GARDEN_GROW_MINUTES) / speed / minutesPerRealSecond / 60);
}

/** How fast the garden grows in clear weather (1, or more with the watering can). */
export function gardenSpeed(state: CozyProgressState): number {
  return hasUpgrade(state, 'watering_can') ? WATERING_CAN_SPEED : 1;
}

// ---------------------------------------------------------------------------
// Album: what the player has found so far
// ---------------------------------------------------------------------------

export function albumProgress(state: CozyProgressState): {
  herbs: { found: number; total: number };
  teas: { found: number; total: number };
  visitors: { found: number; total: number };
  found: number;
  total: number;
} {
  const herbs = { found: HERB_IDS.filter((h) => state.herbCountsById[h] > 0).length, total: HERB_IDS.length };
  const teas = { found: state.brewedTeas.length, total: TEA_RECIPES.length };
  const visitors = { found: VISITOR_IDS.filter((v) => state.visitorVisits[v] > 0).length, total: VISITOR_IDS.length };
  return {
    herbs,
    teas,
    visitors,
    found: herbs.found + teas.found + visitors.found,
    total: herbs.total + teas.total + visitors.total,
  };
}

// ---------------------------------------------------------------------------
// Save / load
// ---------------------------------------------------------------------------

/**
 * localStorage key. Kept from v0.2 so existing saves keep loading; the format
 * version now lives inside the stored object.
 */
export const SAVE_KEY = 'kettlehollow-save-v1';

/** Bump when CozyProgressState changes shape, and handle the old shape in migrateSave. */
export const SAVE_VERSION = 5;

export interface SaveFile {
  version: number;
  state: CozyProgressState;
}

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : fallback;
const bool = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);

function knownList<T extends string>(v: unknown, known: readonly string[], fallback: T[]): T[] {
  if (!Array.isArray(v)) return fallback;
  const out: T[] = [];
  for (const item of v) {
    if (typeof item === 'string' && known.includes(item) && !out.includes(item as T)) out.push(item as T);
  }
  return out;
}

function herbRecord(v: unknown, fallback: Record<HerbId, number>): Record<HerbId, number> {
  const out = { ...fallback };
  if (!isObject(v)) return out;
  for (const h of Object.keys(fallback) as HerbId[]) out[h] = num(v[h], fallback[h]);
  return out;
}

function variantRecord(v: unknown): Partial<Record<ArtifactId, number>> {
  const out: Partial<Record<ArtifactId, number>> = {};
  if (!isObject(v)) return out;
  for (const id of Object.keys(ARTIFACT_ITEMS) as ArtifactId[]) {
    const n = v[id];
    if (typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < ARTIFACT_ITEMS[id].variants.length) out[id] = n;
  }
  return out;
}

function visitRecord(v: unknown, fallback: Record<VisitorId, number>): Record<VisitorId, number> {
  const out = { ...fallback };
  if (!isObject(v)) return out;
  for (const id of VISITOR_IDS) out[id] = Math.floor(num(v[id], fallback[id]));
  return out;
}

function clockValue(v: unknown, fallback: GameClock): GameClock {
  if (!isObject(v)) return fallback;
  const day = v.day;
  const minute = v.minute;
  if (typeof day !== 'number' || !Number.isInteger(day) || day < 0) return fallback;
  if (typeof minute !== 'number' || !Number.isFinite(minute) || minute < 0 || minute >= MINUTES_PER_DAY) return fallback;
  return { day, minute };
}

function gardenValue(v: unknown, fallback: (GardenPlot | null)[]): (GardenPlot | null)[] {
  if (!Array.isArray(v)) return fallback;
  return fallback.map((_, i) => {
    const p = v[i];
    if (!isObject(p) || typeof p.herb !== 'string' || !HERB_IDS.includes(p.herb as HerbId)) return null;
    const growth = typeof p.growth === 'number' && Number.isFinite(p.growth) ? Math.min(1, Math.max(0, p.growth)) : 0;
    return { herb: p.herb as HerbId, growth };
  });
}

function shelfRecord(v: unknown): Partial<Record<TeaId, number>> {
  const out: Partial<Record<TeaId, number>> = {};
  if (!isObject(v)) return out;
  for (const r of TEA_RECIPES) {
    const n = v[r.id];
    if (typeof n === 'number' && Number.isFinite(n) && n >= 1) out[r.id] = Math.min(TEA_SHELF_MAX, Math.floor(n));
  }
  return out;
}

function visitorRequest(v: unknown): VisitorRequest | null {
  if (!isObject(v)) return null;
  const id = v.id;
  const tea = v.tea;
  if (typeof id !== 'string' || !VISITOR_IDS.includes(id as VisitorId)) return null;
  if (typeof tea !== 'string' || !TEA_RECIPES.some((r) => r.id === tea)) return null;
  return { id: id as VisitorId, tea: tea as TeaId };
}

/**
 * Turns whatever was stored (any past format, or garbage) into a valid,
 * current CozyProgressState. Fields that are missing or invalid take their
 * starting value, so adding herbs, slots or tasks never breaks an old save.
 *
 * Formats:
 * - v0 (v0.2): the bare CozyProgressState object, no wrapper.
 * - v1: { version: 1, state: CozyProgressState } (v0.3).
 * - v2: same wrapper; adds bloomShown, artifactVariants, visitor,
 *   visitorVisits, visitorsServed and 8 decor spots (Phase 2). Missing
 *   fields simply start fresh; restReady is dropped.
 * - v3: adds clock, seeds, garden and gardenHarvests (Phase 3). Older saves
 *   start on the first summer afternoon with an empty garden.
 * - v4: adds upgrades, teaShelf and dailyOrderDay (Phase 4.5). The garden has
 *   as many plots as the upgrades give (4, 6 or 8).
 * - v5: adds outfit, ownedHats and ownedDyes (the wardrobe). Older saves wear
 *   the starting clothes.
 */
export function migrateSave(raw: unknown): CozyProgressState {
  const fresh = createInitialProgress();
  if (!isObject(raw)) return fresh;

  const s: Json = typeof raw.version === 'number' && isObject(raw.state) ? raw.state : raw;

  const artifactIds = Object.keys(ARTIFACT_ITEMS);
  const ownedArtifacts = knownList<ArtifactId>(s.ownedArtifacts, artifactIds, fresh.ownedArtifacts);
  for (const a of fresh.ownedArtifacts) if (!ownedArtifacts.includes(a)) ownedArtifacts.unshift(a);

  // Each artifact may sit in one slot only (the v0.2 duplicate fix); keep the first.
  const placedArtifacts = { ...fresh.placedArtifacts };
  const placed = new Set<ArtifactId>();
  if (isObject(s.placedArtifacts)) {
    for (const slot of Object.keys(placedArtifacts) as PlacementSlotId[]) {
      const a = s.placedArtifacts[slot];
      if (typeof a === 'string' && ownedArtifacts.includes(a as ArtifactId) && !placed.has(a as ArtifactId)) {
        placedArtifacts[slot] = a as ArtifactId;
        placed.add(a as ArtifactId);
      }
    }
  }

  const upgrades = knownList<UpgradeId>(s.upgrades, UPGRADE_IDS, fresh.upgrades);
  const ownedHats = knownList<HatId>(s.ownedHats, HAT_IDS, fresh.ownedHats);
  for (const h of FREE_HATS) if (!ownedHats.includes(h)) ownedHats.unshift(h);
  const ownedDyes = knownList<DyeId>(s.ownedDyes, DYE_IDS, fresh.ownedDyes);
  for (const d of FREE_DYES) if (!ownedDyes.includes(d)) ownedDyes.unshift(d);

  return {
    coins: num(s.coins, fresh.coins),
    herbs: herbRecord(s.herbs, fresh.herbs),
    herbCountsById: herbRecord(s.herbCountsById, fresh.herbCountsById),
    brewedTeas: knownList<TeaId>(s.brewedTeas, TEA_RECIPES.map((t) => t.id), fresh.brewedTeas),
    ownedArtifacts,
    placedArtifacts,
    claimedTasks: knownList<JournalTaskId>(s.claimedTasks, JOURNAL_TASKS.map((t) => t.id), fresh.claimedTasks),
    commissionsCompleted: num(s.commissionsCompleted, fresh.commissionsCompleted),
    serenityMoments: num(s.serenityMoments, fresh.serenityMoments),
    totalGathered: num(s.totalGathered, fresh.totalGathered),
    milestoneShown: bool(s.milestoneShown, fresh.milestoneShown),
    bloomShown: bool(s.bloomShown, fresh.bloomShown),
    artifactVariants: variantRecord(s.artifactVariants),
    visitor: visitorRequest(s.visitor),
    visitorVisits: visitRecord(s.visitorVisits, fresh.visitorVisits),
    visitorsServed: num(s.visitorsServed, fresh.visitorsServed),
    clock: clockValue(s.clock, fresh.clock),
    seeds: herbRecord(s.seeds, fresh.seeds),
    garden: gardenValue(s.garden, Array.from({ length: gardenPlotCount(upgrades) }, () => null)),
    gardenHarvests: Math.floor(num(s.gardenHarvests, fresh.gardenHarvests)),
    upgrades,
    teaShelf: shelfRecord(s.teaShelf),
    dailyOrderDay:
      typeof s.dailyOrderDay === 'number' && Number.isInteger(s.dailyOrderDay) && s.dailyOrderDay >= -1
        ? s.dailyOrderDay
        : fresh.dailyOrderDay,
    ownedHats,
    ownedDyes,
    outfit: outfitValue(s.outfit, ownedHats, ownedDyes),
  };
}

function outfitValue(v: unknown, hats: HatId[], dyes: DyeId[]): Outfit {
  const out: Outfit = { hat: DEFAULT_OUTFIT.hat, colors: { ...DEFAULT_OUTFIT.colors } };
  if (!isObject(v)) return out;
  if (typeof v.hat === 'string' && hats.includes(v.hat as HatId)) out.hat = v.hat as HatId;
  if (isObject(v.colors)) {
    for (const part of OUTFIT_PARTS) {
      const c = v.colors[part];
      if (typeof c === 'string' && dyes.includes(c as DyeId)) out.colors[part] = c as DyeId;
    }
  }
  return out;
}

export function serializeSave(state: CozyProgressState): string {
  const file: SaveFile = { version: SAVE_VERSION, state };
  return JSON.stringify(file);
}

/** Marks an exported file, so import can tell a save from any other JSON. */
export const SAVE_FILE_TAG = 'kattlehollow-save';

/** Text of an exported save file: the stored format plus a tag and the export time. */
export function exportSaveFile(state: CozyProgressState, now: Date = new Date()): string {
  return JSON.stringify(
    { game: SAVE_FILE_TAG, version: SAVE_VERSION, exportedAt: now.toISOString(), state },
    null,
    2,
  );
}

/** File name for an export, e.g. kattlehollow-save-2027-01-10.json */
export function saveFileName(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `kattlehollow-save-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}

const SAVE_FIELDS = ['coins', 'herbs', 'brewedTeas', 'ownedArtifacts', 'placedArtifacts'];

/**
 * Reads an imported file. Accepts an exported file, or the raw text of any
 * stored save (v0 bare object, v1 to v4), and runs it through migrateSave.
 * Returns null when the text is not a KattleHollow save at all.
 */
export function parseSaveFile(text: string): CozyProgressState | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(raw)) return null;
  if (typeof raw.game === 'string' && raw.game !== SAVE_FILE_TAG) return null;
  if (typeof raw.version === 'number' && raw.version > SAVE_VERSION) return null;
  const state = typeof raw.version === 'number' && isObject(raw.state) ? raw.state : raw;
  // A save has at least a couple of the core fields; anything else is some other file.
  const known = SAVE_FIELDS.filter((k) => k in state).length;
  if (known < 2) return null;
  return migrateSave(raw);
}

export function hasSavedProgress(): boolean {
  try {
    return localStorage.getItem(SAVE_KEY) !== null;
  } catch {
    return false;
  }
}

export function loadProgress(): CozyProgressState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? migrateSave(JSON.parse(raw)) : createInitialProgress();
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(state: CozyProgressState): void {
  try {
    localStorage.setItem(SAVE_KEY, serializeSave(state));
  } catch {
    // storage unavailable: the game keeps running without saving
  }
}

export function clearProgress(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // storage unavailable: nothing to clear
  }
}

/** True when nothing has happened yet, so starting over would lose nothing. */
export function isFreshProgress(state: CozyProgressState): boolean {
  // The clock runs on its own, so time passing alone does not count as progress.
  const fresh = createInitialProgress();
  return JSON.stringify({ ...state, clock: fresh.clock }) === JSON.stringify(fresh);
}
