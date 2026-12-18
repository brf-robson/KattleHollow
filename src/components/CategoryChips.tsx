import { useI18n } from '../i18n';
import { ALL_CATEGORIES } from '../game/categories';

export { ALL_CATEGORIES, groupByCategory } from '../game/categories';

interface CategoryChipsProps<C extends string> {
  /** Categories in display order; only the ones with a count above 0 show. */
  categories: readonly C[];
  labels: Record<C, string>;
  counts: Partial<Record<C, number>>;
  value: C | typeof ALL_CATEGORIES;
  onChange: (value: C | typeof ALL_CATEGORIES) => void;
  /** Prefix for data-testid: `${testId}-all`, `${testId}-${category}`. */
  testId: string;
}

/**
 * A row of selectable subcategory chips ("All" first), shown under a dialog's
 * tab bar. A gamepad flips through them with LT / RT (useGamepad, data-subtabs).
 * Nothing shows when there is only one category to pick from.
 */
export function CategoryChips<C extends string>({
  categories,
  labels,
  counts,
  value,
  onChange,
  testId,
}: CategoryChipsProps<C>) {
  const { t } = useI18n();
  const shown = categories.filter((c) => (counts[c] ?? 0) > 0);
  if (shown.length < 2) return null;
  const total = shown.reduce((sum, c) => sum + (counts[c] ?? 0), 0);
  const chips: [C | typeof ALL_CATEGORIES, string, number][] = [
    [ALL_CATEGORIES, t.categories.all, total],
    ...shown.map((c) => [c, labels[c], counts[c] ?? 0] as [C, string, number]),
  ];
  return (
    <div
      role="group"
      aria-label={t.categories.groupLabel}
      data-subtabs
      className="flex gap-1.5 overflow-x-auto px-4 sm:px-6 py-2 border-b border-[#8e6e53]/15 [scrollbar-width:none]"
    >
      {chips.map(([id, label, count]) => {
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            data-testid={`${testId}-${id}`}
            aria-pressed={active}
            onClick={() => onChange(id)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
              active
                ? 'border-[#e6a845] bg-[#3a2a17] text-[#ffdf9e]'
                : 'border-[#8e6e53]/35 text-[#cbb8a3] hover:bg-[#32251d]'
            }`}
          >
            {label}
            <span className={`font-mono tabular-nums ${active ? 'text-[#f4c95d]' : 'text-[#8f7b68]'}`}>{count}</span>
          </button>
        );
      })}
    </div>
  );
}

/** A small heading over each group when every category is shown at once. */
export function CategoryHeading({ children }: { children: string }) {
  return (
    <h3 className="pt-1 text-xs font-semibold uppercase tracking-wide text-[#d6be9c] first:pt-0">{children}</h3>
  );
}
