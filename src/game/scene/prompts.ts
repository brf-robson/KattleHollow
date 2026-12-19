import type * as THREE from 'three';
import type { ActivePrompt, CozyProgressState, HerbId, PlacementSlotId, VisitorId } from '../types';
import { hasUpgrade, isGroveOpen, isSlotAvailable, readyPlotCount, slotArea } from '../cozyLoop';
import { BEDROOM_BED_SPOT, BEDROOM_DOOR, INTERIOR, INTERIOR_DOOR, INTERIOR_WARDROBE } from '../interior';
import { HERB_GATHER_RADIUS, herbRingOpacity } from '../worldMath';

/** Middle of the doorway between the living room and the bedroom (room-local z). */
const BEDROOM_DOOR_MID_Z = (BEDROOM_DOOR.minZ + BEDROOM_DOOR.maxZ) / 2;

type XZ = { x: number; z: number };

export interface PromptHerb {
  id: string;
  herbId: HerbId;
  position: XZ;
  collected: boolean;
  active: boolean;
}

/** Where the things the player can use stand in the world. */
export interface PromptWorld {
  herbNodes: readonly PromptHerb[];
  storeStallPos: XZ;
  kettlePos: XZ;
  windowBenchPos: XZ;
  campfirePos: XZ;
  cabinDoorPos: XZ;
  gardenBedPos: XZ;
  /** The extra garden stretches; only visible ones count. */
  gardenExtensions: readonly { visible: boolean; position: XZ }[];
  groveGatePos: XZ;
  placementSlotPositions: Readonly<Record<PlacementSlotId, XZ>>;
}

export interface PromptInput {
  x: number;
  z: number;
  insideCabin: boolean;
  relaxSpot: 'campfire' | 'window' | null;
  progress: CozyProgressState;
  /** The visitor waiting by the path, if any. */
  visitor: { id: VisitorId; position: XZ } | null;
}

/**
 * The nearest thing the player can use (herb, kettle, store, door...), or
 * null when nothing is in reach. Each kind has its own reach; the closest
 * one in reach wins, and on a tie the one listed first.
 */
export function findPrompt(world: PromptWorld, input: PromptInput): ActivePrompt | null {
  const { x, z, progress, relaxSpot } = input;
  let best: ActivePrompt | null = null;
  let bestDist = Infinity;
  const consider = (d: number, reach: number, prompt: ActivePrompt) => {
    if (d < reach && d < bestDist) {
      bestDist = d;
      best = prompt;
    }
  };
  const dist = (p: XZ, dx = 0, dz = 0) => Math.hypot(x - (p.x + dx), z - (p.z + dz));
  const placed = progress.placedArtifacts;
  const slotIds = Object.keys(world.placementSlotPositions) as PlacementSlotId[];

  if (input.insideCabin) {
    consider(dist(INTERIOR, INTERIOR_DOOR.x, INTERIOR_DOOR.z), 1.3, {
      id: 'cabin_exit',
      kind: 'cabin_door',
      action: 'leave_cabin',
    });
    consider(dist(INTERIOR, INTERIOR_WARDROBE.x, INTERIOR_WARDROBE.z + 0.55), 1.0, {
      id: 'wardrobe',
      kind: 'wardrobe',
      action: 'open_wardrobe',
    });
    if (hasUpgrade(progress, 'cabin_bedroom')) {
      const minute = progress.clock.minute;
      // Evening and night: sleep until morning. Daytime: nap until evening.
      const sleepy = minute >= 18 * 60 || minute < 5 * 60;
      consider(dist(INTERIOR, BEDROOM_BED_SPOT.x, BEDROOM_BED_SPOT.z), 1.1, {
        id: 'bed',
        kind: 'bed',
        action: sleepy ? 'sleep' : 'nap',
      });
    } else {
      // The closed door in the east wall: say how to open the bedroom.
      consider(dist(INTERIOR, INTERIOR.halfW, BEDROOM_DOOR_MID_Z), 1.2, {
        id: 'bedroom_door',
        kind: 'bedroom_door',
        action: 'inspect',
      });
    }
    for (const slotId of slotIds) {
      if (slotArea(slotId) !== 'cabin' || !isSlotAvailable(progress, slotId)) continue;
      consider(dist(world.placementSlotPositions[slotId]), 1.3, {
        id: slotId,
        kind: 'placement_slot',
        slotId,
        action: placed[slotId] ? 'swap' : 'place',
      });
    }
    return best;
  }

  for (const node of world.herbNodes) {
    if (node.collected || !node.active) continue;
    consider(dist(node.position), HERB_GATHER_RADIUS, { id: node.id, kind: 'herb', herbId: node.herbId, action: 'gather' });
  }
  consider(dist(world.storeStallPos), 2.6, { id: 'store_stall', kind: 'store_stall', action: 'open_store' });
  consider(dist(world.kettlePos), 2.0, { id: 'kettle', kind: 'kettle', action: 'brew' });
  // Decor spots outdoors (grove spots once the grove is open)
  for (const slotId of slotIds) {
    if (slotArea(slotId) === 'cabin' || !isSlotAvailable(progress, slotId)) continue;
    consider(dist(world.placementSlotPositions[slotId]), 1.85, {
      id: slotId,
      kind: 'placement_slot',
      slotId,
      action: placed[slotId] ? 'swap' : 'place',
    });
  }
  consider(dist(world.campfirePos, -1.2, 1.3), 2.35, {
    id: 'campfire_rest',
    kind: 'campfire',
    action: relaxSpot === 'campfire' ? 'stand_up' : 'relax_fire',
  });
  consider(dist(world.windowBenchPos), 2.1, {
    id: 'window_rest',
    kind: 'window_bench',
    action: relaxSpot === 'window' ? 'stand_up' : 'rest_window',
  });
  consider(dist(world.cabinDoorPos), 1.25, { id: 'cabin_door', kind: 'cabin_door', action: 'enter_cabin' });
  if (input.visitor) {
    consider(dist(input.visitor.position), 2.0, {
      id: `visitor_${input.visitor.id}`,
      kind: 'visitor',
      visitorId: input.visitor.id,
      action: 'greet_visitor',
    });
  }
  // The garden bed and its extra stretches: harvest what is ready, otherwise tend it.
  let dGarden = dist(world.gardenBedPos);
  for (const ext of world.gardenExtensions) {
    if (ext.visible) dGarden = Math.min(dGarden, dist(ext.position) + 0.4);
  }
  consider(dGarden, 2.0, {
    id: 'garden',
    kind: 'garden',
    action: readyPlotCount(progress) > 0 ? 'harvest_garden' : 'tend_garden',
  });
  // Brambles on the far side of the footbridge
  if (!isGroveOpen(progress)) {
    consider(dist(world.groveGatePos), 2.6, { id: 'grove_gate', kind: 'grove_gate', action: 'inspect' });
  }
  return best;
}

/** The glowing rings under herbs fade in as the player comes near (hidden indoors). */
export function updateHerbRings(
  nodes: readonly (PromptHerb & { ring: THREE.Mesh })[],
  x: number,
  z: number,
  insideCabin: boolean,
  elapsedSec: number,
): void {
  for (const node of nodes) {
    if (insideCabin || node.collected || !node.active) {
      node.ring.visible = false;
      continue;
    }
    const opacity = herbRingOpacity(Math.hypot(x - node.position.x, z - node.position.z), elapsedSec);
    node.ring.visible = opacity > 0;
    (node.ring.material as THREE.MeshBasicMaterial).opacity = opacity;
  }
}
