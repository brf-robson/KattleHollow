/**
 * The two milestones. Reaching `cabin` opens the grove across the creek;
 * `bloom` is the goal after that.
 */
export const MILESTONES = {
  cabin: { teas: 3, spots: 5, visitors: 0 },
  bloom: { teas: 7, spots: 10, visitors: 5 },
} as const satisfies Record<string, { teas: number; spots: number; visitors: number }>;
