import { HERB_DATA } from '../data/herbs';
import { isHerbInSeason, seasonOfDay } from '../game/worldTime';
import type {
  ArtifactId,
  CozyProgressState,
  HerbId,
  PlacementSlotId,
  TeaId,
  VisitorId,
} from '../game/types';
import { Fragment, useEffect, useState } from 'react';
import { DECOR_CATEGORIES, DECOR_DATA, type DecorCategory } from '../data/decor';
import { ALL_CATEGORIES, CategoryChips, CategoryHeading, groupByCategory } from './CategoryChips';
import {
  ARTIFACT_ITEMS,
  HERB_IDS,
  TEA_RECIPES,
  artifactColor,
  canBrewTea,
  closestSecretMatch,
  findRecipeForMix,
  isTeaKnown,
  secretTeasFound,
  visitorReward,
  canServeVisitor,
  shelfCount,
  storeLevel,
  artifactStoreRequirement,
  isArtifactForSale,
} from '../game/cozyLoop';
import { EXPERIMENT_HERB_COUNT } from '../data/teas';
import { VISITOR_DATA, VISITOR_GIFT_AFTER } from '../data/visitors';
import { ArtifactThumb } from './ArtifactThumb';
import { HerbIcon } from './GameIcons';
import { useI18n } from '../i18n';
import { useModalFocus } from '../hooks/useModalFocus';

interface KettleModalProps {
  progress: CozyProgressState;
  onBrew: (teaId: TeaId) => void;
  /** Brew from a free mix of herbs; only called when the mix matches a recipe. */
  onBrewMix: (mix: HerbId[]) => void;
  onClose: () => void;
  /** The last tea brewed: R (or X on a controller) brews it again (Phase 4.5). */
  lastTea?: TeaId | null;
}

export function KettleModal({ progress, onBrew, onBrewMix, onClose, lastTea = null }: KettleModalProps) {
  const { t } = useI18n();
  const dialogRef = useModalFocus();
  const [tab, setTab] = useState<'recipes' | 'experiment'>('recipes');
  const secretsTotal = TEA_RECIPES.filter((r) => r.secret).length;
  const canRepeat = lastTea !== null && canBrewTea(progress, lastTea);

  useEffect(() => {
    if (!canRepeat || !lastTea) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'KeyR' || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, select')) return;
      e.preventDefault();
      onBrew(lastTea);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canRepeat, lastTea, onBrew]);

  const tabButton = (id: 'recipes' | 'experiment', label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === id}
      data-testid={`kettle-tab-${id}`}
      onClick={() => setTab(id)}
      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
        tab === id ? 'bg-[#e6a845] text-[#1a110b]' : 'border border-[#8e6e53]/35 text-[#d9c7b4] hover:bg-[#32261e]'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#18120e]/70 p-4 pointer-events-auto">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={t.kettle.title}
        className="w-full max-w-lg rounded-xl border border-[#9e7756]/45 bg-[#241b15] text-[#f7efe4] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#8e6e53]/25 px-4 sm:px-6 py-4">
          <div>
            <h2
              className="text-xl font-semibold text-[#fff4e4]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {t.kettle.title}
            </h2>
            <p className="text-xs text-[#cbb8a3]">
              {t.kettle.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#8e6e53]/35 px-3 py-1.5 text-xs font-medium text-[#d9c7b4] hover:bg-[#32261e]"
          >
            {t.common.close}
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 px-4 sm:px-6 pt-4" role="tablist">
          <div className="flex gap-2">
            {tabButton('recipes', t.kettle.recipesTab)}
            {tabButton('experiment', t.kettle.experimentTab)}
          </div>
          <span className="text-[11px] text-[#bfa993]">{t.kettle.secretsFound(secretTeasFound(progress), secretsTotal)}</span>
        </div>
        {canRepeat && lastTea && (
          <p className="px-4 sm:px-6 pt-2 text-[11px] text-[#e0c49a]" data-testid="kettle-repeat-hint">
            {t.kettle.repeatHint(t.teas[lastTea].name)}
          </p>
        )}

        {tab === 'recipes' ? (
          <div className="max-h-[60vh] space-y-3 overflow-y-auto px-4 sm:px-6 py-4">
            {TEA_RECIPES.map((recipe) =>
              isTeaKnown(progress, recipe.id) ? (
                <RecipeRow key={recipe.id} recipe={recipe} progress={progress} onBrew={onBrew} />
              ) : (
                <div
                  key={recipe.id}
                  data-testid={`kettle-secret-${recipe.id}`}
                  className="rounded-lg border border-dashed border-[#8e6e53]/40 bg-[#1b1410] p-3.5"
                >
                  <div className="text-sm font-semibold text-[#d9c7b4]">{t.kettle.secretUnknown}</div>
                  <p className="mt-1 text-xs italic text-[#bfa993]">
                    {t.secretHints[recipe.id as keyof typeof t.secretHints]}
                  </p>
                </div>
              ),
            )}
          </div>
        ) : (
          <ExperimentPanel progress={progress} onBrewMix={onBrewMix} />
        )}
      </div>
    </div>
  );
}

function RecipeRow({
  recipe,
  progress,
  onBrew,
}: {
  recipe: (typeof TEA_RECIPES)[number];
  progress: CozyProgressState;
  onBrew: (teaId: TeaId) => void;
}) {
  const { t } = useI18n();
  const ready = canBrewTea(progress, recipe.id);
  const alreadyBrewed = progress.brewedTeas.includes(recipe.id);
  const unlockItem = ARTIFACT_ITEMS[recipe.unlocksDecor];
  const missing = (Object.entries(recipe.ingredients) as [HerbId, number][])
    .filter(([herbId, needed]) => progress.herbs[herbId] < needed)
    .map(([herbId]) => herbId);

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 rounded-lg border border-[#8e6e53]/30 bg-[#1b1410] p-3.5">
      <div className="min-w-[12rem] flex-1">
        {/* The name wraps instead of being cut on phones; the badges follow it and wrap as a group. */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: recipe.cupColorCss }} />
          <span className="text-sm font-semibold text-[#fff2df]">{t.teas[recipe.id].name}</span>
          {recipe.secret && <span className="whitespace-nowrap text-[11px] font-medium text-[#c9a8f0]">· {t.kettle.secretFound}</span>}
          {alreadyBrewed && <span className="whitespace-nowrap text-[11px] font-medium text-[#9ec78d]">· {t.kettle.brewed}</span>}
          {storeLevel(progress) >= 2 && shelfCount(progress, recipe.id) > 0 && (
            <span className="whitespace-nowrap text-[11px] font-medium text-[#d6be9c]">
              · {t.kettle.onShelf(shelfCount(progress, recipe.id))}
            </span>
          )}
        </div>
        <p className="mt-1 text-xs text-[#bfa993]">{t.teas[recipe.id].description}</p>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
          {(Object.entries(recipe.ingredients) as [HerbId, number][]).map(([herbId, needed]) => {
            const have = progress.herbs[herbId];
            return (
              <span
                key={herbId}
                className={`inline-flex items-center gap-1 font-mono tabular-nums ${
                  have >= needed ? 'text-[#a5d395]' : 'text-[#c98b78]'
                }`}
              >
                <HerbIcon herbId={herbId} className="h-3.5 w-3.5" />
                <span>
                  {t.herbs[herbId].short} {have}/{needed}
                </span>
              </span>
            );
          })}
          <span className="text-[#d6be9c]">· {t.kettle.unlocks(t.artifacts[unlockItem.id].name)}</span>
        </div>
        {missing.length > 0 && (
          <ul className="mt-1.5 space-y-0.5 text-[11px] text-[#c9a58f]" data-testid={`kettle-hint-${recipe.id}`}>
            {missing.map((herbId) => (
              <li key={herbId}>
                {t.kettle.findHerb(t.herbs[herbId].name, t.herbs[herbId].where)}
                {HERB_DATA[herbId].night && ` ${t.kettle.nightOnly}`}
                {!isHerbInSeason(herbId, seasonOfDay(progress.clock.day)) && ` ${t.kettle.outOfSeason}`}
              </li>
            ))}
          </ul>
        )}
      </div>

      <button
        type="button"
        disabled={!ready}
        onClick={() => onBrew(recipe.id)}
        className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
          ready ? 'bg-[#e6a845] text-[#1a110b] hover:bg-[#f2ba5e]' : 'cursor-not-allowed bg-[#33271f] text-[#7a6857]'
        }`}
      >
        {t.kettle.brew}
      </button>
    </div>
  );
}

function ExperimentPanel({
  progress,
  onBrewMix,
}: {
  progress: CozyProgressState;
  onBrewMix: (mix: HerbId[]) => void;
}) {
  const { t } = useI18n();
  const [pot, setPot] = useState<HerbId[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const left = (h: HerbId) => progress.herbs[h] - pot.filter((p) => p === h).length;
  const full = pot.length >= EXPERIMENT_HERB_COUNT;

  const steep = () => {
    if (findRecipeForMix(pot)) {
      onBrewMix(pot);
      setPot([]);
      return;
    }
    setMessage(closestSecretMatch(progress, pot) >= 2 ? t.kettle.closeMatch : t.kettle.noMatch);
    setPot([]);
  };

  return (
    <div className="space-y-4 px-4 sm:px-6 py-4">
      <p className="text-xs text-[#cbb8a3]">{t.kettle.experimentHint}</p>
      <div className="flex flex-wrap gap-2">
        {HERB_IDS.map((h) => (
          <button
            key={h}
            type="button"
            data-testid={`experiment-add-${h}`}
            disabled={full || left(h) < 1}
            aria-label={t.kettle.addHerb(t.herbs[h].name, left(h))}
            onClick={() => {
              setMessage(null);
              setPot((p) => [...p, h]);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#8e6e53]/40 bg-[#1b1410] px-2.5 py-1.5 text-xs font-medium text-[#f7efe4] transition-colors hover:bg-[#32261e] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <HerbIcon herbId={h} className="h-4 w-4" />
            <span>{t.herbs[h].short}</span>
            <span className="font-mono tabular-nums text-[#cbb8a3]">{left(h)}</span>
          </button>
        ))}
      </div>

      <div>
        <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-[#bfa993]">{t.kettle.potLabel}</div>
        <div className="flex items-center gap-2">
          {Array.from({ length: EXPERIMENT_HERB_COUNT }, (_, i) => {
            const h = pot[i];
            return h ? (
              <button
                key={i}
                type="button"
                aria-label={t.kettle.removeHerb(t.herbs[h].name)}
                onClick={() => setPot((p) => p.filter((_, j) => j !== i))}
                className="flex h-12 w-12 items-center justify-center rounded-full border border-[#e6a845]/60 bg-[#2a1f16] hover:bg-[#36281c]"
              >
                <HerbIcon herbId={h} className="h-6 w-6" />
              </button>
            ) : (
              <span
                key={i}
                className="flex h-12 w-12 items-center justify-center rounded-full border border-dashed border-[#8e6e53]/45 text-[10px] text-[#8e7a66]"
              >
                {t.kettle.emptyPot}
              </span>
            );
          })}
          <div className="ml-auto flex gap-2">
            <button
              type="button"
              disabled={pot.length === 0}
              onClick={() => setPot([])}
              className="rounded-lg border border-[#8e6e53]/35 px-3 py-2 text-xs font-medium text-[#d9c7b4] hover:bg-[#32261e] disabled:opacity-40"
            >
              {t.kettle.clearPot}
            </button>
            <button
              type="button"
              data-testid="experiment-steep"
              disabled={!full}
              onClick={steep}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                full ? 'bg-[#e6a845] text-[#1a110b] hover:bg-[#f2ba5e]' : 'cursor-not-allowed bg-[#33271f] text-[#7a6857]'
              }`}
            >
              {t.kettle.steepMix}
            </button>
          </div>
        </div>
      </div>
      {message && (
        <p role="status" data-testid="experiment-message" className="rounded-lg border border-[#8e6e53]/30 bg-[#1b1410] px-3 py-2 text-xs text-[#e8d6c0]">
          {message}
        </p>
      )}
    </div>
  );
}

interface ArtifactPlacementModalProps {
  slotId: PlacementSlotId;
  progress: CozyProgressState;
  onSelectArtifact: (slotId: PlacementSlotId, artifactId: ArtifactId | null) => void;
  onSetVariant: (artifactId: ArtifactId, variant: number) => void;
  onOpenStore: () => void;
  onClose: () => void;
}

export function ArtifactPlacementModal({
  slotId,
  progress,
  onSelectArtifact,
  onSetVariant,
  onOpenStore,
  onClose,
}: ArtifactPlacementModalProps) {
  const { t } = useI18n();
  const dialogRef = useModalFocus();
  const current = progress.placedArtifacts[slotId];
  const spotLabel = t.slots[slotId];
  const [category, setCategory] = useState<string>(placementCategory.value);
  const all = sortedArtifacts(progress);
  const decorCategory = (id: ArtifactId) => DECOR_DATA[id].category;
  const counts: Partial<Record<DecorCategory, number>> = {};
  for (const id of all) counts[decorCategory(id)] = (counts[decorCategory(id)] ?? 0) + 1;
  const groups = groupByCategory(all, decorCategory, DECOR_CATEGORIES, category);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#18120e]/70 p-4 pointer-events-auto">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={t.placement.dialogLabel(spotLabel)}
        className="w-full max-w-lg rounded-xl border border-[#9e7756]/45 bg-[#241b15] text-[#f7efe4] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#8e6e53]/25 px-4 sm:px-6 py-4">
          <div>
            <h2
              className="text-xl font-semibold text-[#fff4e4]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {spotLabel}
            </h2>
            <p className="text-xs text-[#cbb8a3]">
              {t.placement.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#8e6e53]/35 px-3 py-1.5 text-xs font-medium text-[#d9c7b4] hover:bg-[#32261e]"
          >
            {t.common.close}
          </button>
        </div>

        <CategoryChips
          categories={DECOR_CATEGORIES}
          labels={t.categories.decor}
          counts={counts}
          value={category as never}
          onChange={(value) => {
            placementCategory.value = value;
            setCategory(value);
          }}
          testId="placement-cat"
        />

        <div className="max-h-[62vh] space-y-2.5 overflow-y-auto px-4 sm:px-6 py-4">
          {groups.map(([cat, ids]) => (
            <Fragment key={cat}>
            {category === ALL_CATEGORIES && <CategoryHeading>{t.categories.decor[cat]}</CategoryHeading>}
          {ids.map((artifactId) => {
            const item = ARTIFACT_ITEMS[artifactId];
            const owned = progress.ownedArtifacts.includes(artifactId);
            const active = current === artifactId;

            return (
              <div
                key={artifactId}
                className={`flex items-center justify-between gap-3 rounded-lg border p-3 ${
                  active
                    ? 'border-[#e6a845]/70 bg-[#2a1f16]'
                    : 'border-[#8e6e53]/30 bg-[#1b1410]'
                }`}
              >
                <ArtifactThumb
                  artifactId={artifactId}
                  color={artifactColor(progress, artifactId)}
                  locked={!owned}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#fff2df]">{t.artifacts[artifactId].name}</span>
                    {active && (
                      <span className="text-[11px] font-medium text-[#f4c95d]">· {t.placement.placedHere}</span>
                    )}
                  </div>
                  <div className="text-xs text-[#b7a38f]">
                    {owned
                      ? t.artifacts[artifactId].description
                      : item.storePrice !== null
                        ? isArtifactForSale(progress, artifactId)
                          ? t.placement.availableInStore(item.storePrice)
                          : t.store.needsUpgrades(t.upgrades[artifactStoreRequirement(artifactId)!].name)
                        : unlockText(artifactId, t)}
                  </div>
                  {owned && (
                    <div className="mt-1.5 flex items-center gap-1.5" role="group" aria-label={t.placement.colour}>
                      {item.variants.map((colour, i) => {
                        const chosen = (progress.artifactVariants[artifactId] ?? 0) === i;
                        return (
                          <button
                            key={colour}
                            type="button"
                            data-testid={`variant-${artifactId}-${i}`}
                            aria-label={t.placement.colourOption(i + 1)}
                            aria-pressed={chosen}
                            onClick={() => onSetVariant(artifactId, i)}
                            className={`h-5 w-5 rounded-full border-2 transition-transform ${
                              chosen ? 'scale-110 border-[#fff2df]' : 'border-[#5b4636] hover:border-[#cbb8a3]'
                            }`}
                            style={{ backgroundColor: colour }}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Store pieces waiting for an upgrade stay locked here too, as in the store. */}
                {!owned && item.storePrice !== null && isArtifactForSale(progress, artifactId) ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenStore();
                    }}
                    className="shrink-0 rounded-lg border border-[#8e6e53]/45 bg-[#2a1f18] px-3 py-1.5 text-xs font-semibold text-[#f4cc7a] transition-colors hover:bg-[#38291f] whitespace-nowrap"
                  >
                    {t.common.buyFor(item.storePrice)}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!owned}
                    onClick={() => {
                      onSelectArtifact(slotId, active ? null : artifactId);
                      onClose();
                    }}
                    className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      !owned
                        ? 'cursor-not-allowed bg-[#33271f] text-[#7a6857]'
                        : active
                          ? 'border border-[#e6a845] bg-[#36281c] text-[#ffdf9e] hover:bg-[#443222]'
                          : 'bg-[#e6a845] text-[#1a110b] hover:bg-[#f2ba5e]'
                    }`}
                  >
                    {active
                      ? t.placement.remove
                      : !owned
                        ? t.placement.locked
                        : Object.values(progress.placedArtifacts).includes(artifactId)
                          ? t.placement.moveHere
                          : current
                            ? t.placement.replace
                            : t.placement.place}
                  </button>
                )}
              </div>
            );
          })}
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}

/** The subcategory last picked in the placement list, kept while the game is open. */
const placementCategory = { value: ALL_CATEGORIES as string };

/** Owned pieces first, then the rest, each in data order. */
function sortedArtifacts(progress: CozyProgressState): ArtifactId[] {
  const all = Object.keys(ARTIFACT_ITEMS) as ArtifactId[];
  return [...all.filter((a) => progress.ownedArtifacts.includes(a)), ...all.filter((a) => !progress.ownedArtifacts.includes(a))];
}

/** How to get a piece that is not sold: brew a tea, find a secret, or befriend a visitor. */
function unlockText(artifactId: ArtifactId, t: ReturnType<typeof useI18n>['t']): string {
  const visitor = (Object.keys(VISITOR_DATA) as VisitorId[]).find((v) => VISITOR_DATA[v].gift === artifactId);
  if (visitor) return t.placement.unlockByVisitor(t.visitors[visitor].name);
  const tea = TEA_RECIPES.find((r) => r.unlocksDecor === artifactId);
  return tea?.secret ? t.placement.unlockBySecret : t.placement.unlockByBrewing;
}

interface VisitorModalProps {
  progress: CozyProgressState;
  onServe: () => void;
  onClose: () => void;
}

/** A visitor's request: their tea, what it needs, and a button to brew and serve it. */
export function VisitorModal({ progress, onServe, onClose }: VisitorModalProps) {
  const { t } = useI18n();
  const dialogRef = useModalFocus();
  const v = progress.visitor;
  if (!v) return null;
  const recipe = TEA_RECIPES.find((r) => r.id === v.tea)!;
  const onShelf = shelfCount(progress, v.tea);
  const ready = canServeVisitor(progress);
  const name = t.visitors[v.id].name;
  const cups = progress.visitorVisits[v.id];
  const giftGiven = progress.ownedArtifacts.includes(VISITOR_DATA[v.id].gift);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#18120e]/70 p-4 pointer-events-auto">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={t.visitor.dialogLabel(name)}
        data-testid="visitor-modal"
        className="w-full max-w-md rounded-xl border border-[#9e7756]/45 bg-[#241b15] p-6 text-[#f7efe4] shadow-2xl"
      >
        <h2 className="text-xl font-semibold text-[#fff4e4]" style={{ fontFamily: 'var(--font-display)' }}>
          {name}
        </h2>
        <p className="mt-1 text-xs italic text-[#cbb8a3]">{t.visitors[v.id].hello}</p>
        <p className="mt-3 text-sm text-[#fff2df]">“{t.visitor.asks(t.teas[v.tea].name)}”</p>

        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-[#8e6e53]/30 bg-[#1b1410] p-3 text-xs">
          <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: recipe.cupColorCss }} />
          {(Object.entries(recipe.ingredients) as [HerbId, number][]).map(([h, n]) => (
            <span
              key={h}
              className={`inline-flex items-center gap-1 font-mono tabular-nums ${progress.herbs[h] >= n ? 'text-[#a5d395]' : 'text-[#c98b78]'}`}
            >
              <HerbIcon herbId={h} className="h-3.5 w-3.5" />
              {t.herbs[h].short} {progress.herbs[h]}/{n}
            </span>
          ))}
          <span className="text-[#f4c95d]">· {t.visitor.reward(visitorReward(v.tea))}</span>
        </div>
        {onShelf > 0 && (
          <p className="mt-1.5 text-[11px] text-[#a5d395]" data-testid="visitor-from-shelf">
            {t.visitor.fromShelf(onShelf)}
          </p>
        )}
        {!ready && (
          <ul className="mt-1.5 space-y-0.5 text-[11px] text-[#c9a58f]">
            {(Object.entries(recipe.ingredients) as [HerbId, number][])
              .filter(([h, n]) => progress.herbs[h] < n)
              .map(([h]) => (
                <li key={h}>
                  {t.kettle.findHerb(t.herbs[h].name, t.herbs[h].where)}
                  {HERB_DATA[h].night && ` ${t.kettle.nightOnly}`}
                  {!isHerbInSeason(h, seasonOfDay(progress.clock.day)) && ` ${t.kettle.outOfSeason}`}
                </li>
              ))}
          </ul>
        )}
        <p className="mt-3 text-[11px] text-[#bfa993]">
          {giftGiven ? t.visitor.giftGiven : t.visitor.giftProgress(cups, VISITOR_GIFT_AFTER)}
        </p>

        <div className="mt-5 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#8e6e53]/40 px-4 py-2 text-xs font-medium text-[#d8c6b4] hover:bg-[#32261e]"
          >
            {t.visitor.notNow}
          </button>
          <button
            type="button"
            data-testid="visitor-serve"
            disabled={!ready}
            onClick={onServe}
            className={`rounded-lg px-5 py-2 text-xs font-semibold ${
              ready ? 'bg-[#e6a845] text-[#1a110b] hover:bg-[#f2ba5e]' : 'cursor-not-allowed bg-[#33271f] text-[#7a6857]'
            }`}
          >
            {t.visitor.serve}
          </button>
        </div>
      </div>
    </div>
  );
}
