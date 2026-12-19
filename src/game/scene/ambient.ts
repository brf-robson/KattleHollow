import type { CozyProgressState, PlayerMotionState } from '../types';
import { SLOT_IDS, gardenPlotCount, hasUpgrade, isGroveOpen, isSlotAvailable, storeLevel } from '../cozyLoop';
import { slotUpgrade } from '../../data/slots';
import { INTERIOR, isInBedroom } from '../interior';
import { isHerbSpawnActive } from '../worldTime';
import { floorHeightAt } from '../worldMath';
import type { CozyParticlePool } from '../particles';
import type { buildCozyWorld } from '../worldBuilder';

type World = ReturnType<typeof buildCozyWorld>;

/** Decor spots that come with an upgrade: their plinth and marker show once it is bought. */
const UPGRADE_SLOT_IDS = SLOT_IDS.filter((id) => slotUpgrade(id) !== null);

export interface AmbientFrame {
  progress: CozyProgressState;
  player: PlayerMotionState;
  insideCabin: boolean;
  /** The fire and lamp lights have moved into the cabin room. */
  moodInside: boolean;
  lampLevel: number;
  fireflyWeather: boolean;
}

/**
 * Everything that lives on its own, on the title screen too: the creek,
 * clouds, fire flicker, chimney smoke, embers, fireflies, herbs swaying and
 * coming back, and the upgrades bought at the store showing up in the world.
 */
export function createAmbientScene(world: World, particles: CozyParticlePool) {
  let smokeTimer = 0;
  let emberTimer = 0;
  let fireflyTimer = 0;

  // A few fireflies are already out when the game opens.
  for (let i = 0; i < 14; i++) {
    particles.spawn(
      'firefly',
      (Math.random() - 0.5) * 18,
      0.9 + Math.random() * 1.8,
      (Math.random() - 0.5) * 16,
      (Math.random() - 0.5) * 0.25,
      0.04,
      (Math.random() - 0.5) * 0.25,
      5 + Math.random() * 4,
      0.35,
      0.1,
      0xffe493,
    );
  }

  const update = (dt: number, elapsedSec: number, f: AmbientFrame) => {
    const progress = f.progress;
    world.creekUniforms.uTime.value = elapsedSec;
    world.clouds.rotation.y = elapsedSec * 0.008;

    const flicker = Math.sin(elapsedSec * 7.2) * 0.22 + Math.sin(elapsedSec * 12.6) * 0.14;
    world.campfire.fireLight.intensity = (3.1 + flicker) * (f.moodInside ? 0.75 : 1);
    world.campfire.flameGroup.scale.set(1 + flicker * 0.14, 1 + flicker * 0.24, 1 + flicker * 0.14);
    world.cabin.porchLight.intensity =
      (2.35 + Math.sin(elapsedSec * 2.1) * 0.1) * (f.moodInside ? 0.7 : Math.min(1.3, Math.max(0.12, f.lampLevel)));

    const groveOpen = isGroveOpen(progress);
    const pondBuilt = hasUpgrade(progress, 'pond');
    world.groveGate.visible = !groveOpen;
    // Upgrades bought at the store show up in the world (Phase 4.5).
    const extraStretches = (gardenPlotCount(progress.upgrades) - 4) / 2;
    world.gardenExtensions.forEach((g, i) => (g.visible = i < extraStretches));
    const level = storeLevel(progress);
    world.stallLevel2.visible = level >= 2;
    world.stallLevel3.visible = level >= 3;
    world.pond.visible = pondBuilt;
    world.interior.sideboard.visible = hasUpgrade(progress, 'cabin_shelf');
    const bedroomOpen = hasUpgrade(progress, 'cabin_bedroom');
    world.interior.bedroom.visible = bedroomOpen;
    world.interior.bedroomDoor.visible = !bedroomOpen;
    if (f.moodInside) {
      // The hanging lamp's light follows the player into the bedroom.
      world.cabin.porchLight.position.copy(
        isInBedroom(f.player.x - INTERIOR.x) ? world.interior.bedroomLampLocal : world.interior.lampLightLocal,
      );
    }
    for (const slotId of UPGRADE_SLOT_IDS) {
      const open = isSlotAvailable(progress, slotId);
      const plinth = world.upgradeSlotPlinths[slotId];
      if (plinth) plinth.visible = open;
      world.placementMarkers[slotId].visible = open && !progress.placedArtifacts[slotId];
    }

    const clock = progress.clock;
    for (let i = 0; i < world.herbNodes.length; i++) {
      const node = world.herbNodes[i];
      const active =
        (node.area !== 'grove' || groveOpen) &&
        (node.area !== 'pond' || pondBuilt) &&
        isHerbSpawnActive(node.herbId, node.indexOfHerb, clock);
      node.active = active;
      if (node.collected) {
        node.respawnTimer -= dt;
        if (node.respawnTimer <= 0) node.collected = false;
      } else if (active) {
        node.mesh.rotation.z = Math.sin(elapsedSec * 1.6 + i) * 0.05;
      }
      node.mesh.visible = active && !node.collected;
    }

    smokeTimer += dt;
    if (smokeTimer >= 0.36) {
      smokeTimer = 0;
      const cTop = world.cabin.chimneyTop;
      particles.spawn(
        'smoke',
        cTop.x + (Math.random() - 0.5) * 0.25,
        cTop.y,
        cTop.z + (Math.random() - 0.5) * 0.25,
        0.18 + Math.random() * 0.12,
        0.85 + Math.random() * 0.25,
        -0.08,
        3.4,
        0.7,
        2.2,
        0xf2e4d5,
      );
    }

    emberTimer += dt;
    if (emberTimer >= 0.22) {
      emberTimer = 0;
      const fp = world.campfire.position;
      particles.spawn(
        'ember',
        fp.x + (Math.random() - 0.5) * 0.45,
        0.45,
        fp.z + (Math.random() - 0.5) * 0.45,
        (Math.random() - 0.5) * 0.35,
        1.1 + Math.random() * 0.6,
        (Math.random() - 0.5) * 0.35,
        1.4,
        0.32,
        0.03,
        0xffaa4c,
      );
    }

    fireflyTimer += dt;
    if (fireflyTimer >= 0.45 && f.fireflyWeather) {
      fireflyTimer = 0;
      // Around the player, so the wider meadow has fireflies too (none indoors)
      const fx = f.insideCabin ? 0 : f.player.x;
      const fz = f.insideCabin ? 0 : f.player.z;
      particles.spawn(
        'firefly',
        fx + (Math.random() - 0.5) * 22,
        0.7 + Math.random() * 1.9 + floorHeightAt(fx, fz),
        fz + (Math.random() - 0.5) * 20,
        (Math.random() - 0.5) * 0.28,
        0.05,
        (Math.random() - 0.5) * 0.28,
        5.2,
        0.32,
        0.05,
        0xffe597,
      );
    }
  };

  return { update };
}
