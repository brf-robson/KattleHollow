import { Fragment, useState, type ReactNode } from 'react';
import { Coins } from 'lucide-react';
import type { ArtifactId, CozyProgressState, HerbId, TeaId, UpgradeId } from '../game/types';
import {
  ARTIFACT_ITEMS,
  HERB_DEFINITIONS,
  TEA_RECIPES,
  UPGRADE_IDS,
  dailyOrder,
  dailyOrderPrice,
  hatLockedBy,
  hasUpgrade,
  isDailyOrderOpen,
  isSeedAvailable,
  isArtifactForSale,
  artifactStoreRequirement,
  missingForUpgrade,
  seedPrice,
  shelfCount,
  storeLevel,
  teaStorePrice,
} from '../game/cozyLoop';
import { TEA_SHELF_MAX, UPGRADE_CATEGORIES, UPGRADE_DATA } from '../data/upgrades';
import { HERB_CATEGORIES, HERB_DATA } from '../data/herbs';
import { DECOR_CATEGORIES, DECOR_DATA } from '../data/decor';
import { CLOTHING_CATEGORIES, DYE_DATA, DYE_IDS, HAT_DATA, HAT_IDS, type DyeId, type HatId } from '../data/wardrobe';
import { ALL_CATEGORIES, CategoryChips, CategoryHeading, groupByCategory } from './CategoryChips';
import { HerbIcon } from './GameIcons';
import { ArtifactThumb, ModelThumb } from './ArtifactThumb';
import { buildDyeModel, buildHatModel, dyeThumbKey, hatThumbKey } from '../game/thumbnails';
import { useI18n } from '../i18n';
import { useModalFocus } from '../hooks/useModalFocus';

interface StoreModalProps {
  progress: CozyProgressState;
  onBuyArtifact: (artifactId: ArtifactId) => void;
  onSellHerb: (herbId: HerbId, count: number) => void;
  onSellTea: (teaId: TeaId, count: number) => void;
  onBuyUpgrade: (upgradeId: UpgradeId) => void;
  onBuySeed: (herbId: HerbId) => void;
  onBuyHat: (hatId: HatId) => void;
  onBuyDye: (dyeId: DyeId) => void;
  onClose: () => void;
  initialTab?: StoreTab;
}

export type StoreTab = 'buy' | 'sell' | 'seeds' | 'upgrades' | 'clothes';

/** Sell 5 at once (button, Shift + click or Shift + Enter). */
const SELL_MANY = 5;

const SELL_CATEGORIES = ['teas', 'herbs'] as const;

/** The subcategory chosen in each tab, kept while the game is open. */
const chosenCategory: Record<StoreTab, string> = {
  buy: ALL_CATEGORIES,
  sell: ALL_CATEGORIES,
  seeds: ALL_CATEGORIES,
  upgrades: ALL_CATEGORIES,
  clothes: ALL_CATEGORIES,
};

/** How many ids fall in each category (for the chips). */
function countByCategory<I extends string, C extends string>(ids: readonly I[], categoryOf: (id: I) => C) {
  const counts: Partial<Record<C, number>> = {};
  for (const id of ids) counts[categoryOf(id)] = (counts[categoryOf(id)] ?? 0) + 1;
  return counts;
}

export function StoreModal({
  progress,
  onBuyArtifact,
  onSellHerb,
  onSellTea,
  onBuyUpgrade,
  onBuySeed,
  onBuyHat,
  onBuyDye,
  onClose,
  initialTab = 'buy',
}: StoreModalProps) {
  const { t } = useI18n();
  const dialogRef = useModalFocus();
  const [tab, setTab] = useState<StoreTab>(initialTab);
  const [categories, setCategories] = useState<Record<StoreTab, string>>(() => ({ ...chosenCategory }));
  const category = categories[tab];
  const pickCategory = (value: string) => {
    chosenCategory[tab] = value;
    setCategories((c) => ({ ...c, [tab]: value }));
  };
  /** A heading per group, only when every category is shown at once. */
  const showHeadings = category === ALL_CATEGORIES;
  // Hats are pictured in the colours the character wears now.
  const hatColor = DYE_DATA[progress.outfit.colors.hat].hex;
  const bandColor = DYE_DATA[progress.outfit.colors.scarf].hex;

  const level = storeLevel(progress);
  const order = dailyOrder(progress);
  const orderOpen = isDailyOrderOpen(progress);
  const shelfTeas = TEA_RECIPES.filter((r) => shelfCount(progress, r.id) > 0);

  const storeItems = (Object.keys(ARTIFACT_ITEMS) as ArtifactId[]).filter(
    (id) => ARTIFACT_ITEMS[id].storePrice !== null,
  );
  const decorCategory = (id: ArtifactId) => DECOR_DATA[id].category;
  const herbIds = Object.keys(HERB_DEFINITIONS) as HerbId[];
  const herbCategory = (id: HerbId) => HERB_DATA[id].category;
  const upgradeCategory = (id: UpgradeId) => UPGRADE_DATA[id].category;
  const hatsForSale = HAT_IDS.filter((id) => HAT_DATA[id].price > 0);
  const dyesForSale = DYE_IDS.filter((id) => DYE_DATA[id].price > 0);
  const showTeas = level >= 2;

  const chips =
    tab === 'buy' ? (
      <CategoryChips
        categories={DECOR_CATEGORIES}
        labels={t.categories.decor}
        counts={countByCategory(storeItems, decorCategory)}
        value={category as never}
        onChange={pickCategory}
        testId="store-cat"
      />
    ) : tab === 'seeds' ? (
      <CategoryChips
        categories={HERB_CATEGORIES}
        labels={t.categories.herbs}
        counts={countByCategory(herbIds, herbCategory)}
        value={category as never}
        onChange={pickCategory}
        testId="store-cat"
      />
    ) : tab === 'upgrades' ? (
      <CategoryChips
        categories={UPGRADE_CATEGORIES}
        labels={t.categories.upgrades}
        counts={countByCategory(UPGRADE_IDS, upgradeCategory)}
        value={category as never}
        onChange={pickCategory}
        testId="store-cat"
      />
    ) : tab === 'clothes' ? (
      <CategoryChips
        categories={CLOTHING_CATEGORIES}
        labels={t.categories.clothes}
        counts={{ hats: hatsForSale.length, dyes: dyesForSale.length }}
        value={category as never}
        onChange={pickCategory}
        testId="store-cat"
      />
    ) : (
      <CategoryChips
        categories={SELL_CATEGORIES}
        labels={t.categories.sell}
        counts={{ teas: showTeas ? shelfTeas.length : 0, herbs: herbIds.length }}
        value={category as never}
        onChange={pickCategory}
        testId="store-cat"
      />
    );
  const sellShows = (c: (typeof SELL_CATEGORIES)[number]) =>
    shelfTeas.length === 0 || category === ALL_CATEGORIES || category === c;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#18120e]/70 p-4 pointer-events-auto">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={t.store.dialogLabel}
        className="w-full max-w-xl rounded-xl border border-[#9e7756]/45 bg-[#241b15] text-[#f7efe4] shadow-2xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-[#8e6e53]/25 px-4 sm:px-6 py-4">
          <div>
            <h2
              className="text-xl font-semibold text-[#fff4e4]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {t.store.title}
            </h2>
            <p className="text-xs text-[#cbb8a3]">
              {t.store.subtitle}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-lg border border-[#e6a845]/45 bg-[#1b1410] px-3 py-1.5 text-xs font-semibold text-[#f4c95d]">
              <Coins className="h-3.5 w-3.5" />
              <span className="font-mono tabular-nums">{progress.coins}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#8e6e53]/35 px-3 py-1.5 text-xs font-medium text-[#d9c7b4] hover:bg-[#32261e]"
            >
              {t.common.close}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-[#8e6e53]/20 px-4 sm:px-6 py-2.5">
          {(
            [
              ['buy', t.store.buyTab],
              ['sell', t.store.sellTab],
              ['seeds', t.store.seedsTab],
              ['upgrades', t.store.upgradesTab],
              ['clothes', t.store.clothesTab],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              data-testid={`store-tab-${id}`}
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                tab === id ? 'bg-[#e6a845] text-[#1a110b]' : 'text-[#d4c1ac] hover:bg-[#32251d]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {chips}

        {tab === 'buy' ? (
          <div className="h-[58vh] space-y-2.5 overflow-y-auto px-4 sm:px-6 py-4">
            {groupByCategory(storeItems, decorCategory, DECOR_CATEGORIES, category).map(([cat, ids]) => (
              <Fragment key={cat}>
              {showHeadings && <CategoryHeading>{t.categories.decor[cat]}</CategoryHeading>}
            {ids.map((artifactId) => {
              const item = ARTIFACT_ITEMS[artifactId];
              const price = item.storePrice ?? 0;
              const owned = progress.ownedArtifacts.includes(artifactId);
              const affordable = progress.coins >= price;
              const forSale = isArtifactForSale(progress, artifactId);
              const needs = artifactStoreRequirement(artifactId);

              return (
                <div
                  key={artifactId}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 rounded-lg border border-[#8e6e53]/30 bg-[#1b1410] p-3.5"
                >
                  <ArtifactThumb
                    artifactId={artifactId}
                    color={item.variants[progress.artifactVariants[artifactId] ?? 0]}
                    locked={!forSale && !owned}
                  />
                  <div className="min-w-[10rem] flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#fff2df]">{t.artifacts[artifactId].name}</span>
                      {owned && (
                        <span className="text-[11px] font-medium text-[#9ec78d]">· {t.common.owned}</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[#bfa993]">{t.artifacts[artifactId].description}</p>
                    {!forSale && !owned && needs && (
                      <p className="mt-1 text-[11px] text-[#e0b98c]">{t.store.needsUpgrades(t.upgrades[needs].name)}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={owned || !affordable || !forSale}
                    onClick={() => onBuyArtifact(artifactId)}
                    className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                      owned
                        ? 'cursor-default border border-[#8e6e53]/30 bg-[#241b15] text-[#9ec78d]'
                        : affordable && forSale
                          ? 'bg-[#e6a845] text-[#1a110b] hover:bg-[#f2ba5e]'
                          : 'cursor-not-allowed bg-[#33271f] text-[#7a6857]'
                    }`}
                  >
                    {owned ? t.common.owned : t.common.buyFor(price)}
                  </button>
                </div>
              );
            })}
              </Fragment>
            ))}
          </div>
        ) : tab === 'seeds' ? (
          <div className="h-[58vh] space-y-2.5 overflow-y-auto px-4 sm:px-6 py-4">
            <p className="text-xs text-[#cbb8a3]">{t.store.seedNote}</p>
            {groupByCategory(herbIds, herbCategory, HERB_CATEGORIES, category).map(([cat, ids]) => (
              <Fragment key={cat}>
              {showHeadings && <CategoryHeading>{t.categories.herbs[cat]}</CategoryHeading>}
            {ids.map((herbId) => {
              const available = isSeedAvailable(progress, herbId);
              const price = seedPrice(herbId);
              const affordable = progress.coins >= price;
              return (
                <div
                  key={herbId}
                  data-testid={`seed-row-${herbId}`}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 rounded-lg border border-[#8e6e53]/30 bg-[#1b1410] p-3.5"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <HerbIcon herbId={herbId} className={`h-5 w-5 shrink-0 ${available ? '' : 'opacity-40 grayscale'}`} />
                    <div className="min-w-0">
                      <span className="text-sm font-semibold text-[#fff2df]">
                        {available ? t.herbs[herbId].name : t.album.unknown}
                      </span>
                      <p className="text-xs text-[#bfa993]">
                        {available
                          ? t.store.seedOwned(progress.seeds[herbId])
                          : HERB_DATA[herbId].seedOnly
                            ? t.store.seedNeedsMarket
                            : t.store.seedLocked}
                      </p>
                    </div>
                  </div>
                  {available && (
                    <button
                      type="button"
                      disabled={!affordable}
                      onClick={() => onBuySeed(herbId)}
                      className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                        affordable ? 'bg-[#e6a845] text-[#1a110b] hover:bg-[#f2ba5e]' : 'cursor-not-allowed bg-[#33271f] text-[#7a6857]'
                      }`}
                    >
                      {t.common.buyFor(price)}
                    </button>
                  )}
                </div>
              );
            })}
              </Fragment>
            ))}
          </div>
        ) : tab === 'clothes' ? (
          <div className="h-[58vh] space-y-2.5 overflow-y-auto px-4 sm:px-6 py-4">
            <p className="text-xs text-[#cbb8a3]">{t.store.clothesNote}</p>
            {category !== 'dyes' && showHeadings && <CategoryHeading>{t.store.hatsHeading}</CategoryHeading>}
            {category !== 'dyes' && hatsForSale.map((hatId) => {
              const lock = hatLockedBy(progress, hatId);
              return (
                <ClothingRow
                  key={hatId}
                  testId={`hat-buy-${hatId}`}
                  name={t.wardrobe.hats[hatId]}
                  thumb={
                    <ModelThumb
                      thumbKey={hatThumbKey(hatId, hatColor, bandColor)}
                      build={() => buildHatModel(hatId, hatColor, bandColor)}
                      fallbackColor={hatColor}
                      locked={lock !== null && !progress.ownedHats.includes(hatId)}
                      testId={`thumb-hat-${hatId}`}
                    />
                  }
                  note={lock ? t.store.needsMilestone(t.milestone[lock].title) : null}
                  price={HAT_DATA[hatId].price}
                  owned={progress.ownedHats.includes(hatId)}
                  locked={lock !== null}
                  coins={progress.coins}
                  onBuy={() => onBuyHat(hatId)}
                />
              );
            })}
            {category !== 'hats' && showHeadings && <CategoryHeading>{t.store.dyesHeading}</CategoryHeading>}
            {category !== 'hats' && dyesForSale.map((dyeId) => (
              <ClothingRow
                key={dyeId}
                testId={`dye-buy-${dyeId}`}
                thumb={
                  <ModelThumb
                    thumbKey={dyeThumbKey(DYE_DATA[dyeId].hex)}
                    build={() => buildDyeModel(DYE_DATA[dyeId].hex)}
                    fallbackColor={DYE_DATA[dyeId].hex}
                    testId={`thumb-dye-${dyeId}`}
                  />
                }
                name={t.wardrobe.dyes[dyeId]}
                note={null}
                price={DYE_DATA[dyeId].price}
                owned={progress.ownedDyes.includes(dyeId)}
                locked={false}
                coins={progress.coins}
                onBuy={() => onBuyDye(dyeId)}
              />
            ))}
          </div>
        ) : tab === 'upgrades' ? (
          <div className="h-[58vh] space-y-2.5 overflow-y-auto px-4 sm:px-6 py-4">
            <p className="text-xs text-[#cbb8a3]">{t.store.upgradesNote}</p>
            {groupByCategory(UPGRADE_IDS, upgradeCategory, UPGRADE_CATEGORIES, category).map(([cat, ids]) => (
              <Fragment key={cat}>
              {showHeadings && <CategoryHeading>{t.categories.upgrades[cat]}</CategoryHeading>}
            {ids.map((upgradeId) => {
              const price = UPGRADE_DATA[upgradeId].price;
              const owned = hasUpgrade(progress, upgradeId);
              const missing = missingForUpgrade(progress, upgradeId);
              const locked = !owned && Object.keys(missing).length > 0;
              const affordable = progress.coins >= price;
              const reasons: string[] = [];
              if (missing.milestone) reasons.push(t.store.needsMilestone(t.milestone[missing.milestone].title));
              if (missing.gardenHarvests) reasons.push(t.store.needsHarvests(missing.gardenHarvests));
              if (missing.upgrades) {
                reasons.push(t.store.needsUpgrades(missing.upgrades.map((u) => t.upgrades[u].name).join(', ')));
              }
              return (
                <div
                  key={upgradeId}
                  data-testid={`upgrade-row-${upgradeId}`}
                  className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 rounded-lg border border-[#8e6e53]/30 bg-[#1b1410] p-3.5 ${
                    locked ? 'opacity-70' : ''
                  }`}
                >
                  <div className="min-w-[12rem] flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#fff2df]">{t.upgrades[upgradeId].name}</span>
                      {owned && <span className="text-[11px] font-medium text-[#9ec78d]">· {t.store.upgradeOwned}</span>}
                    </div>
                    <p className="mt-0.5 text-xs text-[#bfa993]">{t.upgrades[upgradeId].description}</p>
                    {locked && <p className="mt-1 text-[11px] text-[#e0b48a]">{reasons.join(' ')}</p>}
                  </div>
                  <button
                    type="button"
                    data-testid={`upgrade-buy-${upgradeId}`}
                    disabled={owned || locked || !affordable}
                    onClick={() => onBuyUpgrade(upgradeId)}
                    className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                      owned
                        ? 'cursor-default border border-[#8e6e53]/30 bg-[#241b15] text-[#9ec78d]'
                        : !locked && affordable
                          ? 'bg-[#e6a845] text-[#1a110b] hover:bg-[#f2ba5e]'
                          : 'cursor-not-allowed bg-[#33271f] text-[#7a6857]'
                    }`}
                  >
                    {owned ? t.store.upgradeOwned : t.common.buyFor(price)}
                  </button>
                </div>
              );
            })}
              </Fragment>
            ))}
          </div>
        ) : (
          <div className="h-[58vh] space-y-2.5 overflow-y-auto px-4 sm:px-6 py-4">
            {order && (
              <p
                data-testid="daily-order"
                className={`rounded-lg border px-3.5 py-2.5 text-xs ${
                  orderOpen ? 'border-[#e6a845]/55 bg-[#3a2a17] text-[#f8dca6]' : 'border-[#8e6e53]/30 text-[#bfa993]'
                }`}
              >
                {orderOpen
                  ? t.store.order(order.kind === 'herb' ? t.herbs[order.id].name : t.teas[order.id].name, dailyOrderPrice(order))
                  : t.store.orderDone}
              </p>
            )}
            {showTeas && sellShows('teas') && (
              <>
                <h3 className="pt-1 text-xs font-semibold uppercase tracking-wide text-[#d6be9c]">{t.store.teasHeading}</h3>
                <p className="text-xs text-[#bfa993]">{t.store.shelfNote(TEA_SHELF_MAX)}</p>
                {shelfTeas.length === 0 && <p className="text-xs text-[#9d8a77]">{t.store.shelfEmpty}</p>}
                {shelfTeas.map((recipe) => {
                  const count = shelfCount(progress, recipe.id);
                  const isOrder = orderOpen && order?.kind === 'tea' && order.id === recipe.id;
                  return (
                    <SellRow
                      key={recipe.id}
                      testId={`sell-tea-${recipe.id}`}
                      icon={<span className="inline-block h-4 w-4 shrink-0 rounded-sm" style={{ backgroundColor: recipe.cupColorCss }} />}
                      name={t.teas[recipe.id].name}
                      count={count}
                      note={t.store.shelfCount(count)}
                      price={teaStorePrice(recipe.id)}
                      orderBadge={isOrder ? t.store.orderBadge : null}
                      onSell={(n) => onSellTea(recipe.id, n)}
                    />
                  );
                })}
              </>
            )}
            {showTeas && showHeadings && <h3 className="pt-2 text-xs font-semibold uppercase tracking-wide text-[#d6be9c]">{t.store.herbsHeading}</h3>}
            {sellShows('herbs') && herbIds.map((herbId) => {
              const isOrder = orderOpen && order?.kind === 'herb' && order.id === herbId;
              return (
                <SellRow
                  key={herbId}
                  testId={`sell-herb-${herbId}`}
                  icon={<HerbIcon herbId={herbId} className="h-5 w-5 shrink-0" />}
                  name={t.herbs[herbId].name}
                  count={progress.herbs[herbId]}
                  note={t.herbs[herbId].note}
                  price={HERB_DEFINITIONS[herbId].sellPrice}
                  orderBadge={isOrder ? t.store.orderBadge : null}
                  onSell={(n) => onSellHerb(herbId, n)}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/** One thing to sell: a herb, or a tea from the shelf. Shift + click sells 5. */
function SellRow({
  testId,
  icon,
  name,
  count,
  note,
  price,
  orderBadge,
  onSell,
}: {
  testId: string;
  icon: ReactNode;
  name: string;
  count: number;
  note: string;
  price: number;
  orderBadge: string | null;
  onSell: (count: number) => void;
}) {
  const { t } = useI18n();
  const enabled = 'bg-[#e6a845] text-[#1a110b] hover:bg-[#f2ba5e]';
  const disabled = 'cursor-not-allowed bg-[#33271f] text-[#7a6857]';
  return (
    <div
      data-testid={testId}
      data-pad-row
      className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 rounded-lg border bg-[#1b1410] p-3.5 ${
        orderBadge ? 'border-[#e6a845]/60' : 'border-[#8e6e53]/30'
      }`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {icon}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-[#fff2df]">{name}</span>
            <span className="font-mono text-xs tabular-nums text-[#d6c2ac]">x{count}</span>
            {orderBadge && (
              <span className="rounded bg-[#e6a845]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#f4c95d]">{orderBadge}</span>
            )}
          </div>
          <p className="text-xs text-[#bfa993]">{note}</p>
        </div>
      </div>
      <div className="flex shrink-0 gap-2">
        {count >= 2 && (
          <button
            type="button"
            data-testid={`${testId}-five`}
            data-pad-y
            onClick={() => onSell(SELL_MANY)}
            className={`rounded-lg border border-[#e6a845]/45 px-3 py-2 text-xs font-semibold text-[#f4c95d] hover:bg-[#32251d]`}
          >
            {t.store.sellFive}
          </button>
        )}
        <button
          type="button"
          disabled={count < 1}
          onClick={(e) => onSell(e.shiftKey ? SELL_MANY : 1)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && e.shiftKey && count >= 1) {
              e.preventDefault();
              onSell(SELL_MANY);
            }
          }}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
            count >= 1 ? enabled : disabled
          }`}
        >
          {t.store.sellOne(price)}
        </button>
      </div>
    </div>
  );
}

/** A hat or dye in the Clothes tab. */
function ClothingRow({
  testId,
  name,
  note,
  thumb,
  price,
  owned,
  locked,
  coins,
  onBuy,
}: {
  testId: string;
  name: string;
  note: string | null;
  thumb: ReactNode;
  price: number;
  owned: boolean;
  locked: boolean;
  coins: number;
  onBuy: () => void;
}) {
  const { t } = useI18n();
  const canBuy = !owned && !locked && coins >= price;
  return (
    <div
      className={`flex items-center justify-between gap-4 rounded-lg border border-[#8e6e53]/30 bg-[#1b1410] p-3 ${locked ? 'opacity-70' : ''}`}
    >
      <div className="flex min-w-0 items-center gap-3">
        {thumb}
        <div className="min-w-0">
          <span className="text-sm font-semibold text-[#fff2df]">{name}</span>
          {note && <p className="mt-0.5 text-[11px] text-[#e0b48a]">{note}</p>}
        </div>
      </div>
      <button
        type="button"
        data-testid={testId}
        disabled={!canBuy}
        onClick={onBuy}
        className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap tabular-nums transition-colors ${
          owned
            ? 'cursor-default border border-[#8e6e53]/30 bg-[#241b15] text-[#9ec78d]'
            : canBuy
              ? 'bg-[#e6a845] text-[#1a110b] hover:bg-[#f2ba5e]'
              : 'cursor-not-allowed bg-[#33271f] text-[#7a6857]'
        }`}
      >
        {owned ? t.store.clothingOwned : t.common.buyFor(price)}
      </button>
    </div>
  );
}
