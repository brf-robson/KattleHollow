/** Grouping store and placement lists by subcategory (see src/data: DECOR_CATEGORIES etc.). */

/** The chip for every category at once. */
export const ALL_CATEGORIES = 'all';

/**
 * Splits ids into their categories, in category order, keeping data order
 * inside each one. With a category chosen, only that group comes back.
 */
export function groupByCategory<I extends string, C extends string>(
  ids: readonly I[],
  categoryOf: (id: I) => C,
  order: readonly C[],
  chosen: string,
): [C, I[]][] {
  const groups = order
    .map((c) => [c, ids.filter((id) => categoryOf(id) === c)] as [C, I[]])
    .filter(([, list]) => list.length > 0);
  const picked = groups.filter(([c]) => c === chosen);
  // A category that has nothing (any more) falls back to all of them.
  return picked.length > 0 ? picked : groups;
}
