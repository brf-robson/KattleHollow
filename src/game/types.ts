export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type HerbId = 'chamomile' | 'mint' | 'lavender' | 'rosehip';

export type TeaId = 'golden_chamomile' | 'woodland_mint' | 'twilight_lavender';

export type ArtifactId =
  | 'birch_stool'
  | 'amber_lantern'
  | 'clay_planter'
  | 'tea_cushion'
  | 'stone_birdbath'
  | 'windmill_pinwheel'
  | 'mushroom_totem'
  | 'copper_sundial'
  | 'honeybee_hive';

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
  presetName: 'low' | 'medium' | 'high' | 'custom';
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

export type JournalTaskId =
  | 'morning_harvest'
  | 'creek_forager'
  | 'first_steep'
  | 'porch_maker'
  | 'master_brewer'
  | 'cozy_sanctuary'
  | 'comm_herb_bundle'
  | 'comm_campfire_rest';

export interface JournalTaskDef {
  id: JournalTaskId;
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
