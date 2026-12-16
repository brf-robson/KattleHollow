import type {
  ArtifactId,
  ArtifactItem,
  CozyProgressState,
  HerbDefinition,
  HerbId,
  JournalTaskDef,
  JournalTaskId,
  PlacementSlotId,
  TeaId,
  TeaRecipe,
} from './types';
import { HERB_DATA } from '../data/herbs';
import { TEA_DATA } from '../data/teas';
import { DECOR_DATA } from '../data/decor';
import { TASK_DATA, type TaskGoal } from '../data/tasks';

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
}));

export const ARTIFACT_ITEMS = Object.fromEntries(
  Object.entries(DECOR_DATA).map(([id, d]) => [
    id,
    { id: id as ArtifactId, unlockedByDefault: d.startsOwned, storePrice: d.storePrice },
  ]),
) as Record<ArtifactId, ArtifactItem>;

export const JOURNAL_TASKS: JournalTaskDef[] = Object.entries(TASK_DATA).map(([id, t]) => ({
  id: id as JournalTaskId,
  goal: t.goal,
  rewardCoins: t.rewardCoins,
  target: t.target,
  repeatable: t.repeatable,
}));

const zeroHerbs = (): Record<HerbId, number> =>
  Object.fromEntries(HERB_IDS.map((h) => [h, 0])) as Record<HerbId, number>;

export function createInitialProgress(): CozyProgressState {
  return {
    coins: 20,
    herbs: zeroHerbs(),
    herbCountsById: zeroHerbs(),
    brewedTeas: [],
    ownedArtifacts: (Object.keys(ARTIFACT_ITEMS) as ArtifactId[]).filter((id) => ARTIFACT_ITEMS[id].unlockedByDefault),
    placedArtifacts: {
      porch_left: null,
      porch_center: null,
      porch_right: null,
      yard_garden: null,
      yard_creek: null,
      yard_hearth: null,
    },
    claimedTasks: [],
    commissionsCompleted: 0,
    serenityMoments: 0,
    totalGathered: 0,
    milestoneShown: false,
    restReady: false,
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

  return {
    next: {
      ...state,
      herbs: nextHerbs,
      brewedTeas: nextBrewed,
      ownedArtifacts: nextOwned,
      serenityMoments: state.serenityMoments + 1,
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
  const placedArtifacts = { ...state.placedArtifacts };
  if (artifactId !== null) {
    for (const slot of Object.keys(placedArtifacts) as PlacementSlotId[]) {
      if (placedArtifacts[slot] === artifactId) placedArtifacts[slot] = null;
    }
  }
  placedArtifacts[slotId] = artifactId;
  return { ...state, placedArtifacts };
}

export function buyArtifact(
  state: CozyProgressState,
  artifactId: ArtifactId,
): { next: CozyProgressState; purchased: boolean } {
  const item = ARTIFACT_ITEMS[artifactId];
  if (!item || item.storePrice === null) {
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

export function sellHerb(
  state: CozyProgressState,
  herbId: HerbId,
): { next: CozyProgressState; sold: boolean; earned: number } {
  if ((state.herbs[herbId] ?? 0) < 1) {
    return { next: state, sold: false, earned: 0 };
  }
  const earned = HERB_DEFINITIONS[herbId].sellPrice;
  return {
    next: {
      ...state,
      coins: state.coins + earned,
      herbs: {
        ...state.herbs,
        [herbId]: state.herbs[herbId] - 1,
      },
    },
    sold: true,
    earned,
  };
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
    case 'slotsFilled':
      return getFilledSlotCount(state);
    case 'herbsInBasket':
      return Object.values(state.herbs).reduce((acc, n) => acc + n, 0);
    case 'restReady':
      return state.restReady ? 1 : 0;
  }
}

export function canClaimJournalTask(state: CozyProgressState, taskId: JournalTaskId): boolean {
  const def = JOURNAL_TASKS.find((t) => t.id === taskId);
  if (!def) return false;
  if (!def.repeatable && state.claimedTasks.includes(taskId)) return false;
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

  // Basket and rest goals are spent when claimed.
  const nextHerbs =
    def.goal.kind === 'herbsInBasket' ? deductFromLargestStacks(state.herbs, def.target) : state.herbs;

  return {
    next: {
      ...state,
      coins: state.coins + def.rewardCoins,
      herbs: nextHerbs,
      restReady: def.goal.kind === 'restReady' ? false : state.restReady,
      claimedTasks: def.repeatable ? state.claimedTasks : [...state.claimedTasks, taskId],
      commissionsCompleted: def.repeatable
        ? state.commissionsCompleted + 1
        : state.commissionsCompleted,
    },
    claimed: true,
    reward: def.rewardCoins,
  };
}

export function recordRelaxMoment(state: CozyProgressState): CozyProgressState {
  return {
    ...state,
    serenityMoments: state.serenityMoments + 1,
    restReady: true,
  };
}

export function getFilledSlotCount(state: CozyProgressState): number {
  return Object.values(state.placedArtifacts).filter((v) => v !== null).length;
}

export function getClaimableTaskCount(state: CozyProgressState): number {
  return JOURNAL_TASKS.filter((t) => canClaimJournalTask(state, t.id)).length;
}

export function isCozyMilestoneComplete(state: CozyProgressState): boolean {
  return state.brewedTeas.length >= 3 && getFilledSlotCount(state) >= 5;
}

/**
 * Takes `count` herbs one at a time, always from the currently largest stack,
 * so the merchant never empties a herb the player has little of.
 * Ties go to the herb listed first in HERB_DEFINITIONS.
 */
export function deductFromLargestStacks(
  herbs: Record<HerbId, number>,
  count: number,
): Record<HerbId, number> {
  const next = { ...herbs };
  const order = HERB_IDS;
  for (let i = 0; i < count; i++) {
    let largest: HerbId | null = null;
    for (const h of order) {
      if (next[h] > 0 && (largest === null || next[h] > next[largest])) largest = h;
    }
    if (largest === null) break;
    next[largest] -= 1;
  }
  return next;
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
export const SAVE_VERSION = 1;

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

/**
 * Turns whatever was stored (any past format, or garbage) into a valid,
 * current CozyProgressState. Fields that are missing or invalid take their
 * starting value, so adding herbs, slots or tasks never breaks an old save.
 *
 * Formats:
 * - v0 (v0.2): the bare CozyProgressState object, no wrapper.
 * - v1: { version: 1, state: CozyProgressState }.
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
    restReady: bool(s.restReady, fresh.restReady),
  };
}

export function serializeSave(state: CozyProgressState): string {
  const file: SaveFile = { version: SAVE_VERSION, state };
  return JSON.stringify(file);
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
  return JSON.stringify(state) === JSON.stringify(createInitialProgress());
}
