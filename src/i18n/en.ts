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
    hibiscus: {
      name: 'Crimson Hibiscus',
      short: 'Hibiscus',
      note: 'Deep red petals that love the shade behind the cabin.',
      where: 'behind the cabin and by the east boulders',
    },
    lemongrass: {
      name: 'Meadow Lemongrass',
      short: 'Lemongrass',
      note: 'Tall citrus-scented blades swaying in the south meadow.',
      where: 'in the south meadow',
    },
    ginger: {
      name: 'Grove Ginger',
      short: 'Ginger',
      note: 'Spicy roots under broad leaves, only in the old grove.',
      where: 'in the grove across the creek',
    },
    jasmine: {
      name: 'Night Jasmine',
      short: 'Jasmine',
      note: 'Starry white blossoms that only open after dusk.',
      where: 'east of the cabin, in the west meadow and by the east boulders, after dusk',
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
    crimson_hibiscus: {
      name: 'Crimson Hibiscus Glow',
      description: 'Tart ruby hibiscus softened with sweet rosehip.',
    },
    meadow_lemongrass: {
      name: 'Meadow Lemongrass Breeze',
      description: 'Bright lemongrass with a cushion of chamomile.',
    },
    grove_ginger: {
      name: 'Old Grove Ginger',
      description: 'Warming ginger root calmed by a sprig of lavender.',
    },
    moonlit_bloom: {
      name: 'Moonlit Bloom',
      description: 'A secret blend of three flowers that glows like moonlight.',
    },
    forest_spice: {
      name: 'Forest Spice',
      description: 'A secret blend: ginger warmth, mint cool and a rosehip spark.',
    },
    midnight_jasmine: {
      name: 'Midnight Jasmine',
      description: 'Night-blooming jasmine softened with sunny chamomile.',
    },
  },

  secretHints: {
    moonlit_bloom: 'A rumour: "three flowers of three colours: violet, crimson and a meadow blade."',
    forest_spice: 'A rumour: "something from the grove, something from the creek, something from the boulders."',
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
    porcelain_teapot: {
      name: 'Porcelain Teapot Stand',
      description: 'A painted teapot and two cups on a little wooden stand.',
    },
    drying_rack: {
      name: 'Herb Drying Rack',
      description: 'Bundles of herbs hung upside down to dry on a twig frame.',
    },
    quilted_armchair: {
      name: 'Quilted Armchair',
      description: 'A deep, patchwork armchair made for long afternoons.',
    },
    moon_lamp: {
      name: 'Moon Lamp',
      description: 'A pale glowing orb on a twisted branch stand.',
    },
    firefly_jar: {
      name: 'Firefly Jar',
      description: 'A glass jar of friendly fireflies that never stop glowing.',
    },
    wind_chime: {
      name: 'Fox Wind Chime',
      description: 'Hollow tubes that sing in the breeze. A gift from Fenna.',
    },
    apple_basket: {
      name: 'Apple Basket',
      description: 'A woven basket brimming with apples. A gift from Bramble.',
    },
    book_stack: {
      name: 'Stack of Old Books',
      description: 'Well-read books with a candle on top. A gift from Hoot.',
    },
    flower_wreath: {
      name: 'Flower Wreath',
      description: 'A ring of meadow flowers on a stand. A gift from Clover.',
    },
    potted_fern: {
      name: 'Potted Fern',
      description: 'A lush fern spilling over a glazed pot.',
    },
    stone_lantern: {
      name: 'Stone Garden Lantern',
      description: 'A stacked stone lantern with a warm light inside.',
    },
    rocking_chair: {
      name: 'Rocking Chair',
      description: 'A slatted rocking chair that creaks just a little.',
    },
    star_lantern: {
      name: 'Star Lantern',
      description: 'A little glass star on a post. It glows brighter after dark.',
    },
  },

  slots: {
    porch_left: 'Porch West Corner',
    porch_center: 'Porch Hearth Rug',
    porch_right: 'Porch East Corner',
    yard_garden: 'Meadow Garden Pedestal',
    yard_creek: 'Creekside View Spot',
    yard_hearth: 'Campfire Clearing Spot',
    yard_well: 'Wishing Well Corner',
    yard_meadow: 'South Meadow Spot',
    cabin_hearth: 'Cabin Fireside',
    cabin_window: 'Cabin Window Corner',
    cabin_nook: 'Cabin Reading Nook',
    cabin_rug: 'Cabin Rug',
    grove_shrine: 'Grove Stone Circle',
    grove_pond: 'Grove Pond Bank',
  },

  visitors: {
    fox: { name: 'Fenna the Fox', hello: 'Fenna flicks her tail and sniffs the air.' },
    hedgehog: { name: 'Bramble the Hedgehog', hello: 'Bramble shuffles up, leaves stuck in his spines.' },
    owl: { name: 'Hoot the Owl', hello: 'Hoot blinks slowly and fluffs his feathers.' },
    rabbit: { name: 'Clover the Rabbit', hello: 'Clover hops in place, ears twitching.' },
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
      description: 'Brew 3 different herbal teas.',
    },
    cozy_sanctuary: {
      title: 'Vivid Sanctuary',
      description: 'Fill 5 artifact spots across your cabin porch and yard.',
    },
    first_guest: {
      title: 'First Guest',
      description: 'Serve a cup of tea to a visitor by the path.',
    },
    grove_forager: {
      title: 'Into the Grove',
      description: 'Gather 3 Grove Ginger in the grove across the creek.',
    },
    secret_blend: {
      title: 'Secret Blend',
      description: 'Discover a secret tea in the kettle\'s Experiment mode.',
    },
    good_neighbor: {
      title: 'Good Neighbour',
      description: 'Serve 5 cups of tea to visitors.',
    },
    tea_collector: {
      title: 'Tea Collector',
      description: 'Brew 7 different teas.',
    },
    hollow_in_bloom: {
      title: 'Hollow in Bloom',
      description: 'Fill 10 decor spots around the cabin, inside it and in the grove.',
    },
    night_forager: {
      title: 'Night Forager',
      description: 'Gather 3 Night Jasmine after dusk.',
    },
    green_thumb: {
      title: 'Green Thumb',
      description: 'Harvest 3 grown plants from the garden bed.',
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
      photo: 'Photo',
    },
    controlsLabel: 'Controls',
    drag: 'Drag',
    space: 'Space',
    touchControls: {
      stick: 'Left stick',
      drag: 'Drag',
      pinch: 'Pinch',
      zoom: 'Zoom',
      hand: 'Hand button',
    },
    saveSummary: (teas: number, teaTotal: number, spots: number, spotTotal: number, coins: number) =>
      `${teas}/${teaTotal} teas · ${spots}/${spotTotal} spots decorated · ${coins} coins`,
    languageLabel: 'Language',
  },

  hud: {
    teas: (done: number, total: number) => `Teas ${done}/${total}`,
    artifacts: (done: number, total: number) => `Artifacts ${done}/${total}`,
    visitors: (done: number, total: number) => `Guests ${done}/${total}`,
    goal: 'Goal',
    journal: 'Task Journal (J)',
    store: 'Woodland Store (B)',
    mute: 'Mute audio (M)',
    unmute: 'Unmute audio (M)',
    settings: 'Graphics settings and scene guide',
    pause: 'Pause game (Esc)',
    fullscreen: 'Full screen',
    exitFullscreen: 'Leave full screen',
    relaxingFire: 'Relaxing by the Campfire · Press Esc or Click to Stand',
    restingWindow: 'Resting on Window Bench · Press Esc or Click to Stand',
    relaxingFireTouch: 'Relaxing by the Campfire · Tap to Stand',
    restingWindowTouch: 'Resting on Window Bench · Tap to Stand',
    photoMode: 'Photo mode (C)',
  },

  touch: {
    hop: 'Hop',
  },

  prompts: {
    store: 'Woodland Market Stall',
    kettle: 'Copper Tea Kettle',
    campfire: 'Hearth Campfire',
    window: 'Sunlit Window Bench',
    cabinDoor: 'Cabin Door',
    brambles: 'Thick Brambles',
    garden: 'Garden Bed',
    actions: {
      gather: 'Gather Herb',
      open_store: 'Open Store',
      brew: 'Brew Herbal Tea',
      place: 'Place Artifact',
      swap: 'Replace / Swap Artifact',
      relax_fire: 'Relax by Fire',
      rest_window: 'Rest by Window',
      stand_up: 'Stand Up',
      enter_cabin: 'Go Inside',
      leave_cabin: 'Go Outside',
      greet_visitor: 'Talk',
      inspect: 'Look',
      tend_garden: 'Tend Garden',
      harvest_garden: 'Harvest',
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
      night: 'Night has fallen. Night jasmine only blooms now: look for pale star-shaped flowers around the hollow.',
      rain: 'Rain waters the garden bed, so your seedlings grow faster while it falls.',
      garden: 'Buy seeds in the Seeds tab of the market (B), then plant them in the garden bed by the campfire.',
      photo: 'Press C for photo mode: hide the HUD, move the camera freely, pick the hour and save a picture.',
    },
    stepsTouch: {
      gather: 'Use the stick on the left to walk up to a glowing herb, then tap the hand button to gather it.',
      brew: 'Gather a few herbs, then tap the hand button at the copper kettle on the cabin porch to brew tea.',
      journal: 'Tap the book at the top to open your journal and claim coins for finished tasks.',
      place: 'Walk to a stone pedestal or the porch and tap the hand button to place an artifact.',
      store: 'Visit the market stall (or tap the bag at the top) to sell herbs and buy new decorations.',
      night: 'Night has fallen. Night jasmine only blooms now: look for pale star-shaped flowers around the hollow.',
      rain: 'Rain waters the garden bed, so your seedlings grow faster while it falls.',
      garden: 'Buy seeds in the Seeds tab of the market (the bag at the top), then plant them in the garden bed by the campfire.',
      photo: 'Tap the camera at the top for photo mode: move the view freely, pick the hour and save a picture.',
    },
  },

  kettle: {
    title: 'Copper Tea Kettle',
    subtitle: 'Steep gathered herbs to brew warm blends and unlock cozy artifacts.',
    brewed: 'Brewed',
    unlocks: (artifact: string) => `Unlocks ${artifact}`,
    brew: 'Brew Tea',
    findHerb: (herb: string, where: string) => `Find ${herb} ${where}.`,
    recipesTab: 'Recipes',
    experimentTab: 'Experiment',
    secretUnknown: 'Secret blend ???',
    secretFound: 'Secret',
    experimentHint: 'Pick 3 herbs from your basket and steep them together. If they make nothing, you keep your herbs.',
    potLabel: 'In the pot',
    emptyPot: 'Empty',
    addHerb: (herb: string, have: number) => `Add ${herb} (${have} left)`,
    removeHerb: (herb: string) => `Take out ${herb}`,
    clearPot: 'Empty the pot',
    steepMix: 'Steep the mix',
    noMatch: 'These herbs just float around. Nothing steeps, and your herbs are back in the basket.',
    closeMatch: 'Ooh, that almost smelled like something! Try swapping one herb.',
    secretsFound: (found: number, total: number) => `Secret blends found: ${found}/${total}`,
    outOfSeason: 'Out of season: only one plant grows wild now. The garden bed can grow more.',
    nightOnly: 'It opens only at night.',
  },

  visitor: {
    dialogLabel: (name: string) => `${name} is visiting`,
    asks: (tea: string) => `Could I please have a cup of ${tea}?`,
    reward: (coins: number) => `Pays ${coins} coins`,
    giftProgress: (cups: number, total: number) => `Cups served: ${cups}/${total} · a gift after ${total}`,
    giftGiven: 'Already left you a gift. Still loves a cup!',
    serve: 'Brew & serve',
    notNow: 'Not now',
  },

  placement: {
    dialogLabel: (spot: string) => `Arrange ${spot}`,
    subtitle: 'Place or replace artifacts, and pick a colour for each one.',
    placedHere: 'Placed Here',
    availableInStore: (price: number) => `Available at Woodland Store (${price} Coins)`,
    unlockByBrewing: 'Brew a tea blend at the copper kettle to unlock.',
    unlockBySecret: 'Discover a secret tea blend to unlock.',
    unlockByVisitor: (name: string) => `A gift from ${name} after a few cups of tea.`,
    colour: 'Colour',
    colourOption: (n: number) => `Colour ${n}`,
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
    seedsTab: 'Seeds',
    seedNote: 'Seeds of herbs you have picked. Plant them in the garden bed next to the campfire: they grow in any season.',
    seedLocked: 'Pick this herb in the wild once to unlock its seeds.',
    seedOwned: (n: number) => `In satchel: ${n}`,
  },

  journal: {
    title: 'Cozy Task Journal',
    subtitle: 'Complete tasks to earn Acorn Coins.',
    claimed: 'Claimed',
    claim: (reward: number) => `Claim +${reward}`,
    tasksTab: 'Tasks',
    albumTab: 'Album',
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
    ambienceHint: 'Breeze, rain, birds and crickets.',
    effectsVolume: 'Effects',
    effectsHint: 'Footsteps, chimes, brewing and coins.',
    musicVolume: 'Music',
    musicHint: 'A soft tune that follows the season and the hour.',
    cameraSensitivity: 'Camera speed',
    cameraSensitivityHint: 'How fast the camera turns when you drag.',
    invertX: 'Invert horizontal',
    invertY: 'Invert vertical',
    invertHint: 'Flip the drag direction for the camera.',
    tips: 'Beginner tips',
    tipsHint: 'Short hints at the top of the screen while you learn the ropes.',
    showFps: 'Show FPS',
    showFpsHint: 'A small counter with frames per second and draw calls, to check performance.',
    touchControls: 'Touch controls',
    touchControlsHint: 'On-screen stick and buttons. Auto shows them when you play with your fingers.',
    touchOptions: { auto: 'Auto', on: 'On', off: 'Off' },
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
    timeFlow: 'Passage of time',
    timeFlowHint: 'How fast the days go by. Still stops the clock, and garden plants stop growing too.',
    timeOptions: { normal: 'Normal', slow: 'Slow', still: 'Still' },
    photoMode: 'Photo mode',
  },

  seasons: { summer: 'Summer', autumn: 'Autumn', winter: 'Winter', spring: 'Spring' },

  weather: { clear: 'Clear', rain: 'Light rain', fog: 'Mist', snow: 'Snow' },

  time: {
    format: (hours: number, minutes: number) =>
      `${((hours + 11) % 12) + 1}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`,
    clock: (season: string, day: number, time: string) => `${season}, day ${day} · ${time}`,
    year: (year: number) => `Year ${year}`,
  },

  album: {
    progress: (found: number, total: number) => `${found} of ${total} recorded`,
    herbs: 'Herbs',
    teas: 'Teas',
    visitors: 'Visitors',
    unknown: '???',
    herbNotFound: 'Not found yet.',
    picked: (n: number) => `Picked ${n}`,
    wildIn: (seasons: string) => `Grows wild in: ${seasons}`,
    allYear: 'all year',
    nightOnly: 'Opens only at night',
    brewed: 'Brewed',
    teaNotBrewed: 'Not brewed yet.',
    secretTea: 'A secret blend still waiting to be found.',
    visitorUnknown: 'A neighbour you have not met yet.',
    cups: (n: number) => `Cups served: ${n}`,
    favourites: (teas: string) => `Favourites: ${teas}`,
  },

  garden: {
    title: 'Garden Bed',
    subtitle: 'Plant seeds and come back when they have grown. Rain helps them along.',
    plot: (n: number) => `Plot ${n}`,
    empty: 'Empty',
    chooseSeed: 'Plant a seed:',
    noSeeds: 'No seeds yet. Buy them at the market stall.',
    plantSeed: (herb: string, have: number) => `Plant ${herb} (${have} seeds)`,
    growing: 'Growing',
    ready: 'Ready to harvest',
    minutesLeft: (m: number) => `about ${m} min left`,
    harvestAll: (n: number) => `Harvest ${n}`,
    yieldNote: (n: number) => `Each plant gives ${n} herbs.`,
    timeStopped: 'Time is stopped in the settings, so plants are not growing.',
    buySeeds: 'Buy seeds',
  },

  photo: {
    title: 'Photo mode',
    capture: 'Take photo',
    exit: 'Leave',
    hideUi: 'Hide buttons',
    showUi: 'Show buttons',
    time: 'Time of day',
    timeLive: 'Now',
    character: 'Character',
    hint: 'Drag to turn · wheel to zoom · WASD to move · Esc to leave',
    hintTouch: 'Drag to turn · pinch to zoom · stick to move',
  },

  milestone: {
    cabin: {
      title: 'A Warm Sanctuary at Dusk',
      body: 'Your cabin glows with tea and treasures. Listen: the brambles by the creek have parted. Cross the stepping stones to find the old grove.',
    },
    bloom: {
      title: 'Hollow in Bloom',
      body: 'Every corner of the hollow is lived in and loved, and your neighbours know the way to your kettle. Thank you for playing!',
    },
    teasBrewed: 'Teas Brewed',
    artifactsPlaced: 'Spots Decorated',
    visitorsServed: 'Guests Served',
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
    fullscreenUnavailable:
      'No full screen here. On iPhone: Share → Add to Home Screen.',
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
    discovered: (tea: string, artifact: string) => `Secret discovered: ${tea}! · Unlocked ${artifact}`,
    noMatch: 'Nothing steeped. Your herbs are back in the basket.',
    visitorArrived: (name: string) => `${name} is waiting by the path`,
    served: (name: string, coins: number) => `${name} sips happily (+${coins} Coins)`,
    visitorGift: (name: string, artifact: string) => `${name} left you a gift: ${artifact}`,
    brambles: 'The brambles are too thick to pass. Finish your cabin first (3 teas, 5 spots).',
    seasonArrived: (season: string) => `${season} has come to the hollow`,
    harvested: (list: string) => `Harvested ${list}`,
    seedBought: (herb: string) => `Bought a ${herb} seed`,
    planted: (herb: string) => `Planted ${herb}`,
    photoSaved: 'Photo saved',
    photoReady: 'Photo ready to share',
    photoFailed: 'Could not save the photo',
  },
};

export type Dictionary = typeof en;
