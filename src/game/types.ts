import type { HERB_DATA } from '../data/herbs';
import type { TEA_DATA } from '../data/teas';
import type { DECOR_DATA } from '../data/decor';
import type { TASK_DATA, TaskGoal } from '../data/tasks';
import type { SLOT_DATA } from '../data/slots';
import type { VISITOR_DATA } from '../data/visitors';
import type { UPGRADE_DATA } from '../data/upgrades';
import type { GameClock } from './worldTime';
import type { DyeId, HatId, Outfit } from '../data/wardrobe';

export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

// Content ids come from the data files in src/data, so adding an entry there
// is enough for the types to follow.
export type HerbId = keyof typeof HERB_DATA;
export type TeaId = keyof typeof TEA_DATA;
export type ArtifactId = keyof typeof DECOR_DATA;
export type JournalTaskId = keyof typeof TASK_DATA;
export type PlacementSlotId = keyof typeof SLOT_DATA;
export type VisitorId = keyof typeof VISITOR_DATA;
export type UpgradeId = keyof typeof UPGRADE_DATA;

export type ShadowQuality = 'off' | 'low' | 'medium' | 'high';
export type DrawDistancePreset = 'near' | 'medium' | 'far';
export type RenderScalePreset = 0.75 | 1 | 1.25;

export interface GraphicsSettings {
  /** 'auto' adjusts the other fields to the frame rate; they always match a preset tier. */
  presetName: 'auto' | 'low' | 'medium' | 'high' | 'custom';
  shadowQuality: ShadowQuality;
  drawDistance: DrawDistancePreset;
  postProcessing: boolean;
  renderScale: RenderScalePreset;
}

export interface EffectiveGraphicsConfig {
  shadowsEnabled: boolean;
  shadowMapSize: number;
  farPlane: number;
  fogDensity: number;
  postProcessingEnabled: boolean;
  /** Ambient occlusion and soft outlines (High only). */
  extraEffectsEnabled: boolean;
  pixelRatio: number;
  instancedFoliageRatio: number;
  /** Share of the meadow grass tufts drawn. */
  grassRatio: number;
}

export interface HerbDefinition {
  id: HerbId;
  colorHex: number;
  accentCss: string;
  sellPrice: number;
}

export interface TeaRecipe {
  id: TeaId;
  ingredients: Partial<Record<HerbId, number>>;
  unlocksDecor: ArtifactId;
  cupColorCss: string;
  secret: boolean;
}

export interface ArtifactItem {
  id: ArtifactId;
  unlockedByDefault: boolean;
  storePrice: number | null;
  /** Colour choices, #RRGGBB; the first is the default. */
  variants: readonly string[];
}

export interface JournalTaskDef {
  id: JournalTaskId;
  goal: TaskGoal;
  rewardCoins: number;
  target: number;
}

/** A visitor waiting by the path for a cup of `tea`. */
export interface VisitorRequest {
  id: VisitorId;
  tea: TeaId;
}

export interface CozyProgressState {
  coins: number;
  herbs: Record<HerbId, number>;
  herbCountsById: Record<HerbId, number>;
  brewedTeas: TeaId[];
  ownedArtifacts: ArtifactId[];
  placedArtifacts: Record<PlacementSlotId, ArtifactId | null>;
  claimedTasks: JournalTaskId[];
  /** Kept from v0.3 saves (repeatable commissions); no longer grows. */
  commissionsCompleted: number;
  serenityMoments: number;
  totalGathered: number;
  /** First milestone reached; this also opens the grove. */
  milestoneShown: boolean;
  /** Second milestone ("Hollow in Bloom") reached. */
  bloomShown: boolean;
  /** Chosen colour per artifact (index into its variants); missing means 0. */
  artifactVariants: Partial<Record<ArtifactId, number>>;
  /** Who is waiting for tea right now, if anyone. */
  visitor: VisitorRequest | null;
  /** Cups served per visitor. */
  visitorVisits: Record<VisitorId, number>;
  visitorsServed: number;
  /** In-game day and minute (Phase 3). */
  clock: GameClock;
  /** Seeds in the satchel, per herb. */
  seeds: Record<HerbId, number>;
  /** The garden bed's plots, in order: empty or a growing herb. */
  garden: (GardenPlot | null)[];
  /** Grown plants picked from the garden. */
  gardenHarvests: number;
  /** Upgrades bought with coins (v4), in the order bought. */
  upgrades: UpgradeId[];
  /** Brewed cups waiting on the stall's shelf, per tea (v4, store level 2). */
  teaShelf: Partial<Record<TeaId, number>>;
  /** Game day on which the daily order was last filled; -1 if never (v4, store level 3). */
  dailyOrderDay: number;
  /** What the character wears (v5). */
  outfit: Outfit;
  /** Hats and dyes owned, the free ones included (v5). */
  ownedHats: HatId[];
  ownedDyes: DyeId[];
}

/** What the store asks for today (store level 3). */
export type DailyOrder = { kind: 'herb'; id: HerbId } | { kind: 'tea'; id: TeaId };

/** A seed growing in the garden bed. `growth` goes from 0 to 1 (ready). */
export interface GardenPlot {
  herb: HerbId;
  growth: number;
}

export type InteractableKind =
  | 'herb'
  | 'kettle'
  | 'placement_slot'
  | 'store_stall'
  | 'campfire'
  | 'window_bench'
  | 'cabin_door'
  | 'visitor'
  | 'grove_gate'
  | 'garden'
  | 'wardrobe'
  | 'bed'
  | 'bedroom_door';

export type PromptAction =
  | 'gather'
  | 'open_store'
  | 'brew'
  | 'place'
  | 'swap'
  | 'relax_fire'
  | 'rest_window'
  | 'stand_up'
  | 'enter_cabin'
  | 'leave_cabin'
  | 'greet_visitor'
  | 'inspect'
  | 'tend_garden'
  | 'harvest_garden'
  | 'open_wardrobe'
  | 'sleep'
  | 'nap';

/** What the player can do right now. Text is looked up from the dictionary when shown. */
export interface ActivePrompt {
  id: string;
  kind: InteractableKind;
  action: PromptAction;
  herbId?: HerbId;
  slotId?: PlacementSlotId;
  visitorId?: VisitorId;
}

export interface CircleCollider {
  x: number;
  z: number;
  radius: number;
}

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface PlayerMotionState {
  x: number;
  y: number;
  z: number;
  vy: number;
  yaw: number;
  grounded: boolean;
  walkDistance: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  squashX: number;
  squashY: number;
}
