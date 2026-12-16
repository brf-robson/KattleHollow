/**
 * English text. This file is the reference: pt-BR.ts must have exactly the
 * same keys (TypeScript and a test enforce it). Functions are used where a
 * sentence needs numbers or names inserted.
 */
export const en = {
  languageName: 'English',

  common: {
    close: 'Close',
    cancel: 'Cancel',
    coins: 'Acorn Coins',
    owned: 'Owned',
    buyFor: (price: number) => `Buy · ${price}`,
  },

  herbs: {
    chamomile: {
      name: 'Sun Chamomile',
      short: 'Chamomile',
      note: 'Warm apple-sweet blossoms from the sunlit meadow.',
      where: 'in the sunlit meadow',
    },
    mint: {
      name: 'Brook Mint',
      short: 'Mint',
      note: 'Cool crisp leaves growing along the shallow creek.',
      where: 'along the creek, near the footbridge',
    },
    lavender: {
      name: 'Dusk Lavender',
      short: 'Lavender',
      note: 'Fragrant violet spires near the mossy pines.',
      where: 'near the mossy pines',
    },
    rosehip: {
      name: 'Autumn Rosehip',
      short: 'Rosehip',
      note: 'Bright ember berries tucked beside warm boulders.',
      where: 'beside the warm boulders',
    },
  },

  teas: {
    golden_chamomile: {
      name: 'Golden Hearth Chamomile',
      description: 'Steeps sunlit chamomile with a drop of rosehip warmth.',
    },
    woodland_mint: {
      name: 'Woodland Brook Mint',
      description: 'Fresh creekside mint balanced with gentle chamomile petals.',
    },
    twilight_lavender: {
      name: 'Twilight Pine Lavender',
      description: 'Calming lavender blossoms steeped with wild rosehip.',
    },
  },

  artifacts: {
    birch_stool: {
      name: 'Carved Birch Stool',
      description: 'A sturdy low wooden stool sanded smooth by hand.',
    },
    amber_lantern: {
      name: 'Amber Paper Lantern',
      description: 'Warm rice-paper lantern casting a honeyed evening glow.',
    },
    clay_planter: {
      name: 'Terracotta Herb Planter',
      description: 'A glazed clay pot brimming with fragrant blossoms.',
    },
    tea_cushion: {
      name: 'Woven Cushion & Tea Tray',
      description: 'Cozy quilted cushion beside a small cedar tea tray.',
    },
    stone_birdbath: {
      name: 'Mossy Stone Birdbath',
      description: 'Carved stone basin with fresh creek water and a carved songbird.',
    },
    mushroom_totem: {
      name: 'Spotted Mushroom Log',
      description: 'Whimsical cluster of scarlet woodland toadstools on cedar bark.',
    },
    windmill_pinwheel: {
      name: 'Breeze Pinwheel Post',
      description: 'Painted wooden garden pinwheel that turns gently in the wind.',
    },
    copper_sundial: {
      name: 'Copper Meadow Sundial',
      description: 'Polished brass dial mounted atop a fluted garden column.',
    },
    honeybee_hive: {
      name: 'Woven Skep Beehive',
      description: 'Warm straw bee skep on a timber stand for sweet meadow clover.',
    },
  },

  slots: {
    porch_left: 'Porch West Corner',
    porch_center: 'Porch Hearth Rug',
    porch_right: 'Porch East Corner',
    yard_garden: 'Meadow Garden Pedestal',
    yard_creek: 'Creekside View Spot',
    yard_hearth: 'Campfire Clearing Spot',
  },

  tasks: {
    morning_harvest: {
      title: 'Morning Harvest',
      description: 'Gather 3 wild herbs anywhere in the clearing.',
    },
    creek_forager: {
      title: 'Creekside Forager',
      description: 'Gather 2 Brook Mint near the wooden footbridge.',
    },
    first_steep: {
      title: 'Kettle Whistle',
      description: 'Brew your first herbal tea at the porch kettle.',
    },
    porch_maker: {
      title: 'Homestead Touch',
      description: 'Place 2 artifacts on porch or yard pedestals.',
    },
    master_brewer: {
      title: 'Tea Sommelier',
      description: 'Brew all 3 signature herbal tea blends.',
    },
    cozy_sanctuary: {
      title: 'Vivid Sanctuary',
      description: 'Fill 5 artifact spots across your cabin porch and yard.',
    },
    comm_herb_bundle: {
      title: 'Merchant Herb Bundle',
      description: 'Deliver 2 herbs from your satchel to the Trading Stall.',
    },
    comm_campfire_rest: {
      title: 'Fireside Pause',
      description: 'Relax beside the campfire or sunlit window bench.',
    },
  },

  title: {
    subtitle: 'WOODLAND CABIN · HERBAL HEARTH',
    tagline:
      'Gather wild herbs across the sunlit clearing, steep soothing teas, trade at the market stall, and decorate your cabin grounds.',
    enter: 'Enter Clearing',
    continue: 'Continue',
    newGame: 'New Game',
    settings: 'Settings',
    controls: {
      move: 'Move',
      look: 'Look',
      hop: 'Hop',
      interact: 'Interact',
      store: 'Store',
      journal: 'Journal',
      pause: 'Pause',
    },
    controlsLabel: 'Controls',
    drag: 'Drag',
    space: 'Space',
    saveSummary: (teas: number, spots: number, coins: number) =>
      `${teas}/3 teas · ${spots}/6 spots decorated · ${coins} coins`,
    languageLabel: 'Language',
  },

  hud: {
    teas: (done: number, total: number) => `Teas ${done}/${total}`,
    artifacts: (done: number, total: number) => `Artifacts ${done}/${total}`,
    journal: 'Task Journal (J)',
    store: 'Woodland Store (B)',
    mute: 'Mute audio (M)',
    unmute: 'Unmute audio (M)',
    settings: 'Graphics settings and scene guide',
    pause: 'Pause game (Esc)',
    relaxingFire: 'Relaxing by the Campfire · Press Esc or Click to Stand',
    restingWindow: 'Resting on Window Bench · Press Esc or Click to Stand',
  },

  prompts: {
    store: 'Woodland Market Stall',
    kettle: 'Copper Tea Kettle',
    campfire: 'Hearth Campfire',
    window: 'Sunlit Window Bench',
    actions: {
      gather: 'Gather Herb',
      open_store: 'Open Store',
      brew: 'Brew Herbal Tea',
      place: 'Place Artifact',
      swap: 'Replace / Swap Artifact',
      relax_fire: 'Relax by Fire',
      rest_window: 'Rest by Window',
      stand_up: 'Stand Up',
    },
  },

  tutorial: {
    label: 'Tip',
    hide: 'Hide tips',
    steps: {
      gather: 'Walk up to a glowing herb and press E to gather it.',
      brew: 'Gather a few herbs, then press E at the copper kettle on the cabin porch to brew tea.',
      journal: 'Press J to open your journal and claim coins for finished tasks.',
      place: 'Walk to a stone pedestal or the porch and press E to place an artifact.',
      store: 'Visit the market stall (or press B) to sell herbs and buy new decorations.',
    },
  },

  kettle: {
    title: 'Copper Tea Kettle',
    subtitle: 'Steep gathered herbs to brew warm blends and unlock cozy artifacts.',
    brewed: 'Brewed',
    unlocks: (artifact: string) => `Unlocks ${artifact}`,
    brew: 'Brew Tea',
    findHerb: (herb: string, where: string) => `Find ${herb} ${where}.`,
  },

  placement: {
    dialogLabel: (spot: string) => `Arrange ${spot}`,
    subtitle: 'Place or replace woodland artifacts across your porch and clearing pedestals.',
    placedHere: 'Placed Here',
    availableInStore: (price: number) => `Available at Woodland Store (${price} Coins)`,
    unlockByBrewing: 'Brew a tea blend at the copper kettle to unlock.',
    remove: 'Remove',
    locked: 'Locked',
    moveHere: 'Move here',
    replace: 'Replace',
    place: 'Place',
  },

  store: {
    dialogLabel: 'Woodland Market Store',
    title: 'Woodland Market',
    subtitle: 'Trade herbs for Acorn Coins and buy new yard artifacts.',
    buyTab: 'Buy Artifacts',
    sellTab: 'Sell Herbs',
    sellOne: (price: number) => `Sell 1 · +${price}`,
  },

  journal: {
    title: 'Cozy Task Journal',
    subtitle: 'Complete tasks and commissions to earn Acorn Coins.',
    repeatable: 'Repeatable',
    claimed: 'Claimed',
    claim: (reward: number) => `Claim +${reward}`,
  },

  settings: {
    pauseTitle: 'Cabin Pause',
    pauseLabel: 'Cabin Pause and Settings',
    title: 'Settings',
    subtitle: 'Adjust visuals, audio and camera, or browse the herbalist field guide.',
    optionsTab: 'Options',
    guideTab: 'Field Guide',
    audioTab: 'Audio & Camera',
    masterVolume: 'Main volume',
    ambienceVolume: 'Ambience',
    ambienceHint: 'Breeze and woodland sounds.',
    effectsVolume: 'Effects',
    effectsHint: 'Footsteps, chimes, brewing and coins.',
    cameraSensitivity: 'Camera speed',
    cameraSensitivityHint: 'How fast the camera turns when you drag.',
    invertX: 'Invert horizontal',
    invertY: 'Invert vertical',
    invertHint: 'Flip the drag direction for the camera.',
    tips: 'Beginner tips',
    tipsHint: 'Short hints at the top of the screen while you learn the ropes.',
    showFps: 'Show FPS',
    showFpsHint: 'A small counter with frames per second and draw calls, to check performance.',
    on: 'On',
    off: 'Off',
    language: 'Language',
    languageHint: 'Text in menus, journal and store.',
    preset: 'Quality Preset',
    presets: { auto: 'Auto', low: 'Low', medium: 'Balanced', high: 'High' },
    autoHint: (tier: string) => `Adjusts itself to keep the game smooth. Right now: ${tier}.`,
    shadows: 'Shadows',
    shadowsHint: 'Soft sunlight shadows cast across the clearing and porch.',
    shadowOptions: { off: 'Off', low: 'Low', medium: 'Medium', high: 'High' },
    viewDistance: 'View Distance',
    viewDistanceHint: 'Controls woodland mist and distant pine tree visibility.',
    distanceOptions: { near: 'Near', medium: 'Medium', far: 'Far' },
    resolution: 'Resolution Scale',
    resolutionHint: 'Adjust rendering crispness to match your display.',
    glow: 'Warm Glow',
    glowHint: 'Adds a soft golden-hour bloom to lanterns, windows, and embers.',
    enabled: 'Enabled',
    disabled: 'Disabled',
    guideHerbs: 'Wild Herbs of the Clearing',
    guideTeas: 'Porch Tea Blends',
    titleScreen: 'Title Screen',
    restart: 'Restart',
    resume: 'Resume',
    done: 'Done',
  },

  milestone: {
    title: 'A Warm Sanctuary at Dusk',
    body: 'You steeped every woodland tea blend and adorned your cabin grounds with curated artifacts. Keep wandering beside the fire, or begin a fresh afternoon.',
    teasBrewed: 'Teas Brewed',
    artifactsPlaced: 'Artifacts Placed',
    keepWandering: 'Keep Wandering',
    newAfternoon: 'New Afternoon',
  },

  confirmNewGame: {
    title: 'Start a new game?',
    message:
      'Your herbs, teas, coins and cabin decorations will be erased. This cannot be undone.',
    confirm: 'Erase and start over',
  },

  toasts: {
    gathered: (herb: string) => `Gathered ${herb}`,
    brewedUnlocked: (tea: string, artifact: string) => `Brewed ${tea} · Unlocked ${artifact}`,
    brewedAgain: (tea: string) => `Steeped a fresh cup of ${tea}`,
    placed: (artifact: string, spot: string) => `Placed ${artifact} at ${spot}`,
    cleared: (spot: string) => `Cleared ${spot}`,
    purchased: (artifact: string) => `Purchased ${artifact}`,
    sold: (herb: string, coins: number) => `Sold ${herb} for +${coins} Coins`,
    taskDone: (task: string, coins: number) => `Completed ${task} (+${coins} Coins)`,
    relaxFire: 'Warming up by the crackling campfire',
    restWindow: 'Watching golden hour from the cabin window bench',
  },
};

export type Dictionary = typeof en;
