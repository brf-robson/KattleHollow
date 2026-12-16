import type { HerbId } from '../game/types';

/**
 * What a journal task counts.
 * - totalGathered: every herb ever picked
 * - herbGathered: picks of one herb (`herb`)
 * - teasBrewed: different teas brewed so far
 * - slotsFilled: porch and yard spots with decor
 * - herbsInBasket: herbs held right now (a commission takes them when claimed)
 * - restReady: rested at the campfire or window since the last claim
 */
export type TaskGoal =
  | { kind: 'totalGathered' }
  | { kind: 'herbGathered'; herb: HerbId }
  | { kind: 'teasBrewed' }
  | { kind: 'slotsFilled' }
  | { kind: 'herbsInBasket' }
  | { kind: 'restReady' };

export interface TaskData {
  goal: TaskGoal;
  target: number;
  rewardCoins: number;
  /** Commissions can be claimed again and again; journal tasks once. */
  repeatable: boolean;
}

/**
 * Journal tasks and repeatable commissions, in the order the journal lists them.
 * To add one: add an entry here and its title and description in both dictionaries.
 */
export const TASK_DATA = {
  morning_harvest: { goal: { kind: 'totalGathered' }, target: 3, rewardCoins: 20, repeatable: false },
  creek_forager: { goal: { kind: 'herbGathered', herb: 'mint' }, target: 2, rewardCoins: 25, repeatable: false },
  first_steep: { goal: { kind: 'teasBrewed' }, target: 1, rewardCoins: 30, repeatable: false },
  porch_maker: { goal: { kind: 'slotsFilled' }, target: 2, rewardCoins: 35, repeatable: false },
  master_brewer: { goal: { kind: 'teasBrewed' }, target: 3, rewardCoins: 50, repeatable: false },
  cozy_sanctuary: { goal: { kind: 'slotsFilled' }, target: 5, rewardCoins: 65, repeatable: false },
  comm_herb_bundle: { goal: { kind: 'herbsInBasket' }, target: 2, rewardCoins: 18, repeatable: true },
  comm_campfire_rest: { goal: { kind: 'restReady' }, target: 1, rewardCoins: 15, repeatable: true },
} as const satisfies Record<string, TaskData>;
