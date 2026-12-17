import type { CozyProgressState } from './types';
import { ARTIFACT_ITEMS, getFilledSlotCount } from './cozyLoop';
import { isNightMinute, weatherAt } from './worldTime';

export type TutorialStep =
  | 'gather'
  | 'brew'
  | 'journal'
  | 'place'
  | 'store'
  | 'night'
  | 'rain'
  | 'garden'
  | 'photo';

export interface TutorialExtras {
  /** The player has opened photo mode at least once. */
  photoTried: boolean;
}

/**
 * The next hint to show a new player, or null once they have tried every
 * part of the loop. Derived from progress, so it survives reloads and never
 * asks for something already done.
 */
export function getTutorialStep(
  state: CozyProgressState,
  extras: TutorialExtras = { photoTried: false },
): TutorialStep | null {
  if (state.totalGathered === 0) return 'gather';
  if (state.brewedTeas.length === 0) return 'brew';
  if (state.claimedTasks.length === 0 && state.commissionsCompleted === 0) return 'journal';
  if (getFilledSlotCount(state) === 0) return 'place';
  if (!state.ownedArtifacts.some((id) => ARTIFACT_ITEMS[id].storePrice !== null)) return 'store';
  return getWorldTip(state, extras);
}

/**
 * Tips for the world systems (Phase 3), shown once the basic loop is known.
 * Timely ones first: night and rain only appear while they are happening.
 */
function getWorldTip(state: CozyProgressState, extras: TutorialExtras): TutorialStep | null {
  if (isNightMinute(state.clock.minute) && state.herbCountsById.jasmine === 0) return 'night';
  const growing = state.garden.some((plot) => plot !== null && plot.growth < 1);
  if (growing && state.gardenHarvests === 0 && weatherAt(state.clock) === 'rain') return 'rain';
  const everPlanted =
    state.gardenHarvests > 0 || state.garden.some((plot) => plot !== null) || Object.values(state.seeds).some((n) => n > 0);
  if (!everPlanted) return 'garden';
  if (!extras.photoTried) return 'photo';
  return null;
}
