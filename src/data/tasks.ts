import type { HerbId } from '../game/types';

/**
 * What a journal task counts.
 * - totalGathered: every herb ever picked
 * - herbGathered: picks of one herb (`herb`)
 * - teasBrewed: different teas brewed so far
 * - secretTeas: secret teas discovered
 * - slotsFilled: decor spots with something in them
 * - visitorsServed: cups served to visitors
 * - gardenHarvests: grown plants picked from the garden bed
 */
export type TaskGoal =
  | { kind: 'totalGathered' }
  | { kind: 'herbGathered'; herb: HerbId }
  | { kind: 'teasBrewed' }
  | { kind: 'secretTeas' }
  | { kind: 'slotsFilled' }
  | { kind: 'visitorsServed' }
  | { kind: 'gardenHarvests' };

export interface TaskData {
  goal: TaskGoal;
  target: number;
  rewardCoins: number;
}

/**
 * Journal tasks, in the order the journal lists them. Each is claimed once.
 * (The repeatable commissions of v0.3 were replaced by visitors.)
 * To add one: add an entry here and its title and description in both dictionaries.
 */
export const TASK_DATA = {
  morning_harvest: { goal: { kind: 'totalGathered' }, target: 3, rewardCoins: 20 },
  creek_forager: { goal: { kind: 'herbGathered', herb: 'mint' }, target: 2, rewardCoins: 25 },
  first_steep: { goal: { kind: 'teasBrewed' }, target: 1, rewardCoins: 30 },
  porch_maker: { goal: { kind: 'slotsFilled' }, target: 2, rewardCoins: 35 },
  master_brewer: { goal: { kind: 'teasBrewed' }, target: 3, rewardCoins: 50 },
  cozy_sanctuary: { goal: { kind: 'slotsFilled' }, target: 5, rewardCoins: 65 },
  first_guest: { goal: { kind: 'visitorsServed' }, target: 1, rewardCoins: 25 },
  grove_forager: { goal: { kind: 'herbGathered', herb: 'ginger' }, target: 3, rewardCoins: 40 },
  secret_blend: { goal: { kind: 'secretTeas' }, target: 1, rewardCoins: 45 },
  good_neighbor: { goal: { kind: 'visitorsServed' }, target: 5, rewardCoins: 60 },
  tea_collector: { goal: { kind: 'teasBrewed' }, target: 7, rewardCoins: 80 },
  hollow_in_bloom: { goal: { kind: 'slotsFilled' }, target: 10, rewardCoins: 90 },
  night_forager: { goal: { kind: 'herbGathered', herb: 'jasmine' }, target: 3, rewardCoins: 40 },
  green_thumb: { goal: { kind: 'gardenHarvests' }, target: 3, rewardCoins: 50 },
} as const satisfies Record<string, TaskData>;
