import type { CozyProgressState } from './types';
import { ARTIFACT_ITEMS, getFilledSlotCount } from './cozyLoop';

export type TutorialStep = 'gather' | 'brew' | 'journal' | 'place' | 'store';

/**
 * The next hint to show a new player, or null once they have tried every
 * part of the loop. Derived from progress, so it survives reloads and never
 * asks for something already done.
 */
export function getTutorialStep(state: CozyProgressState): TutorialStep | null {
  if (state.totalGathered === 0) return 'gather';
  if (state.brewedTeas.length === 0) return 'brew';
  if (state.claimedTasks.length === 0 && state.commissionsCompleted === 0) return 'journal';
  if (getFilledSlotCount(state) === 0) return 'place';
  if (!state.ownedArtifacts.some((id) => ARTIFACT_ITEMS[id].storePrice !== null)) return 'store';
  return null;
}
