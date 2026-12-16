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

export const HERB_DEFINITIONS: Record<HerbId, HerbDefinition> = {
  chamomile: {
    id: 'chamomile',
    name: 'Sun Chamomile',
    colorHex: 0xf4c95d,
    accentCss: '#F4C95D',
    sellPrice: 5,
    note: 'Warm apple-sweet blossoms from the sunlit meadow.',
  },
  mint: {
    id: 'mint',
    name: 'Brook Mint',
    colorHex: 0x76b889,
    accentCss: '#76B889',
    sellPrice: 6,
    note: 'Cool crisp leaves growing along the shallow creek.',
  },
  lavender: {
    id: 'lavender',
    name: 'Dusk Lavender',
    colorHex: 0xa48bd1,
    accentCss: '#A48BD1',
    sellPrice: 7,
    note: 'Fragrant violet spires near the mossy pines.',
  },
  rosehip: {
    id: 'rosehip',
    name: 'Autumn Rosehip',
    colorHex: 0xd96b52,
    accentCss: '#D96B52',
    sellPrice: 6,
    note: 'Bright ember berries tucked beside warm boulders.',
  },
};

export const TEA_RECIPES: TeaRecipe[] = [
  {
    id: 'golden_chamomile',
    name: 'Golden Hearth Chamomile',
    description: 'Steeps sunlit chamomile with a drop of rosehip warmth.',
    ingredients: { chamomile: 2, rosehip: 1 },
    unlocksDecor: 'amber_lantern',
    cupColorCss: '#E6A845',
  },
  {
    id: 'woodland_mint',
    name: 'Woodland Brook Mint',
    description: 'Fresh creekside mint balanced with gentle chamomile petals.',
    ingredients: { mint: 2, chamomile: 1 },
    unlocksDecor: 'clay_planter',
    cupColorCss: '#7BB68D',
  },
  {
    id: 'twilight_lavender',
    name: 'Twilight Pine Lavender',
    description: 'Calming lavender blossoms steeped with wild rosehip.',
    ingredients: { lavender: 2, rosehip: 1 },
    unlocksDecor: 'tea_cushion',
    cupColorCss: '#9D84C9',
  },
];

export const ARTIFACT_ITEMS: Record<ArtifactId, ArtifactItem> = {
  birch_stool: {
    id: 'birch_stool',
    name: 'Carved Birch Stool',
    description: 'A sturdy low wooden stool sanded smooth by hand.',
    unlockedByDefault: true,
    storePrice: null,
  },
  amber_lantern: {
    id: 'amber_lantern',
    name: 'Amber Paper Lantern',
    description: 'Warm rice-paper lantern casting a honeyed evening glow.',
    unlockedByDefault: false,
    storePrice: null,
  },
  clay_planter: {
    id: 'clay_planter',
    name: 'Terracotta Herb Planter',
    description: 'A glazed clay pot brimming with fragrant blossoms.',
    unlockedByDefault: false,
    storePrice: null,
  },
  tea_cushion: {
    id: 'tea_cushion',
    name: 'Woven Cushion & Tea Tray',
    description: 'Cozy quilted cushion beside a small cedar tea tray.',
    unlockedByDefault: false,
    storePrice: null,
  },
  stone_birdbath: {
    id: 'stone_birdbath',
    name: 'Mossy Stone Birdbath',
    description: 'Carved stone basin with fresh creek water and a carved songbird.',
    unlockedByDefault: false,
    storePrice: 25,
  },
  mushroom_totem: {
    id: 'mushroom_totem',
    name: 'Spotted Mushroom Log',
    description: 'Whimsical cluster of scarlet woodland toadstools on cedar bark.',
    unlockedByDefault: false,
    storePrice: 30,
  },
  windmill_pinwheel: {
    id: 'windmill_pinwheel',
    name: 'Breeze Pinwheel Post',
    description: 'Painted wooden garden pinwheel that turns gently in the wind.',
    unlockedByDefault: false,
    storePrice: 35,
  },
  copper_sundial: {
    id: 'copper_sundial',
    name: 'Copper Meadow Sundial',
    description: 'Polished brass dial mounted atop a fluted garden column.',
    unlockedByDefault: false,
    storePrice: 45,
  },
  honeybee_hive: {
    id: 'honeybee_hive',
    name: 'Woven Skep Beehive',
    description: 'Warm straw bee skep on a timber stand for sweet meadow clover.',
    unlockedByDefault: false,
    storePrice: 55,
  },
};

export const PLACEMENT_SLOT_LABELS: Record<PlacementSlotId, string> = {
  porch_left: 'Porch West Corner',
  porch_center: 'Porch Hearth Rug',
  porch_right: 'Porch East Corner',
  yard_garden: 'Meadow Garden Pedestal',
  yard_creek: 'Creekside View Spot',
  yard_hearth: 'Campfire Clearing Spot',
};

export const JOURNAL_TASKS: JournalTaskDef[] = [
  {
    id: 'morning_harvest',
    title: 'Morning Harvest',
    description: 'Gather 3 wild herbs anywhere in the clearing.',
    rewardCoins: 20,
    target: 3,
    repeatable: false,
  },
  {
    id: 'creek_forager',
    title: 'Creekside Forager',
    description: 'Gather 2 Brook Mint near the wooden footbridge.',
    rewardCoins: 25,
    target: 2,
    repeatable: false,
  },
  {
    id: 'first_steep',
    title: 'Kettle Whistle',
    description: 'Brew your first herbal tea at the porch kettle.',
    rewardCoins: 30,
    target: 1,
    repeatable: false,
  },
  {
    id: 'porch_maker',
    title: 'Homestead Touch',
    description: 'Place 2 artifacts on porch or yard pedestals.',
    rewardCoins: 35,
    target: 2,
    repeatable: false,
  },
  {
    id: 'master_brewer',
    title: 'Tea Sommelier',
    description: 'Brew all 3 signature herbal tea blends.',
    rewardCoins: 50,
    target: 3,
    repeatable: false,
  },
  {
    id: 'cozy_sanctuary',
    title: 'Vivid Sanctuary',
    description: 'Fill 5 artifact spots across your cabin porch and yard.',
    rewardCoins: 65,
    target: 5,
    repeatable: false,
  },
  {
    id: 'comm_herb_bundle',
    title: 'Merchant Herb Bundle',
    description: 'Deliver 2 herbs from your satchel to the Trading Stall.',
    rewardCoins: 18,
    target: 2,
    repeatable: true,
  },
  {
    id: 'comm_campfire_rest',
    title: 'Fireside Pause',
    description: 'Relax beside the campfire or sunlit window bench.',
    rewardCoins: 15,
    target: 1,
    repeatable: true,
  },
];

export function createInitialProgress(): CozyProgressState {
  return {
    coins: 20,
    herbs: {
      chamomile: 0,
      mint: 0,
      lavender: 0,
      rosehip: 0,
    },
    herbCountsById: {
      chamomile: 0,
      mint: 0,
      lavender: 0,
      rosehip: 0,
    },
    brewedTeas: [],
    ownedArtifacts: ['birch_stool'],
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
  switch (taskId) {
    case 'morning_harvest':
      return state.totalGathered;
    case 'creek_forager':
      return state.herbCountsById.mint;
    case 'first_steep':
    case 'master_brewer':
      return state.brewedTeas.length;
    case 'porch_maker':
    case 'cozy_sanctuary':
      return getFilledSlotCount(state);
    case 'comm_herb_bundle':
      return Object.values(state.herbs).reduce((acc, n) => acc + n, 0);
    case 'comm_campfire_rest':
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

  let nextHerbs = state.herbs;
  if (taskId === 'comm_herb_bundle') {
    // Deduct 2 herbs from highest stacks cleanly
    nextHerbs = { ...state.herbs };
    let remaining = 2;
    for (const h of ['chamomile', 'mint', 'lavender', 'rosehip'] as HerbId[]) {
      while (nextHerbs[h] > 0 && remaining > 0) {
        nextHerbs[h] -= 1;
        remaining -= 1;
      }
    }
  }

  return {
    next: {
      ...state,
      coins: state.coins + def.rewardCoins,
      herbs: nextHerbs,
      restReady: taskId === 'comm_campfire_rest' ? false : state.restReady,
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

const SAVE_KEY = 'kettlehollow-save-v1';

export function loadProgress(): CozyProgressState {
  const fresh = createInitialProgress();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? { ...fresh, ...JSON.parse(raw) } : fresh;
  } catch {
    return fresh;
  }
}

export function saveProgress(state: CozyProgressState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // armazenamento indisponível: o jogo segue sem salvar
  }
}
