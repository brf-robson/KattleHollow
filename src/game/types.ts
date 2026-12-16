import type { HERB_DATA } from '../data/herbs';
import type { TEA_DATA } from '../data/teas';
import type { DECOR_DATA } from '../data/decor';
import type { TASK_DATA, TaskGoal } from '../data/tasks';

export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

// Content ids come from the data files in src/data, so adding an entry there
// is enough for the types to follow.
export type HerbId = keyof typeof HERB_DATA;
export type TeaId = keyof typeof TEA_DATA;
export type ArtifactId = keyof typeof DECOR_DATA;
export type JournalTaskId = keyof typeof TASK_DATA;

export type PlacementSlotId =
  | 'porch_left'
  | 'porch_center'
  | 'porch_right'
  | 'yard_garden'
  | 'yard_creek'
  | 'yard_hearth';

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
  pixelRatio: number;
  instancedFoliageRatio: number;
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
}

export interface ArtifactItem {
  id: ArtifactId;
  unlockedByDefault: boolean;
  storePrice: number | null;
}

export interface JournalTaskDef {
  id: JournalTaskId;
  goal: TaskGoal;
  rewardCoins: number;
  target: number;
  repeatable: boolean;
}

export interface CozyProgressState {
  coins: number;
  herbs: Record<HerbId, number>;
  herbCountsById: Record<HerbId, number>;
  brewedTeas: TeaId[];
  ownedArtifacts: ArtifactId[];
  placedArtifacts: Record<PlacementSlotId, ArtifactId | null>;
  claimedTasks: JournalTaskId[];
  commissionsCompleted: number;
  serenityMoments: number;
  totalGathered: number;
  milestoneShown: boolean;
  restReady: boolean;
}

export type InteractableKind =
  | 'herb'
  | 'kettle'
  | 'placement_slot'
  | 'store_stall'
  | 'campfire'
  | 'window_bench';

export type PromptAction =
  | 'gather'
  | 'open_store'
  | 'brew'
  | 'place'
  | 'swap'
  | 'relax_fire'
  | 'rest_window'
  | 'stand_up';

/** What the player can do right now. Text is looked up from the dictionary when shown. */
export interface ActivePrompt {
  id: string;
  kind: InteractableKind;
  action: PromptAction;
  herbId?: HerbId;
  slotId?: PlacementSlotId;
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
