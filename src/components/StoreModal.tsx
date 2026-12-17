import { useState } from 'react';
import { Coins } from 'lucide-react';
import type { ArtifactId, CozyProgressState, HerbId } from '../game/types';
import { ARTIFACT_ITEMS, HERB_DEFINITIONS, isSeedAvailable, seedPrice } from '../game/cozyLoop';
import { HerbIcon } from './GameIcons';
import { useI18n } from '../i18n';
import { useModalFocus } from '../hooks/useModalFocus';

interface StoreModalProps {
  progress: CozyProgressState;
  onBuyArtifact: (artifactId: ArtifactId) => void;
  onSellHerb: (herbId: HerbId) => void;
  onBuySeed: (herbId: HerbId) => void;
  onClose: () => void;
  initialTab?: StoreTab;
}

export type StoreTab = 'buy' | 'sell' | 'seeds';

export function StoreModal({
  progress,
  onBuyArtifact,
  onSellHerb,
  onBuySeed,
  onClose,
  initialTab = 'buy',
}: StoreModalProps) {
  const { t } = useI18n();
  const dialogRef = useModalFocus();
  const [tab, setTab] = useState<StoreTab>(initialTab);

  const storeItems = (Object.keys(ARTIFACT_ITEMS) as ArtifactId[]).filter(
    (id) => ARTIFACT_ITEMS[id].storePrice !== null,
  );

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

        {tab === 'buy' ? (
          <div className="max-h-[58vh] space-y-2.5 overflow-y-auto px-4 sm:px-6 py-4">
            {storeItems.map((artifactId) => {
              const item = ARTIFACT_ITEMS[artifactId];
              const price = item.storePrice ?? 0;
              const owned = progress.ownedArtifacts.includes(artifactId);
              const affordable = progress.coins >= price;

              return (
                <div
                  key={artifactId}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 rounded-lg border border-[#8e6e53]/30 bg-[#1b1410] p-3.5"
                >
                  <div className="min-w-[12rem] flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#fff2df]">{t.artifacts[artifactId].name}</span>
                      {owned && (
                        <span className="text-[11px] font-medium text-[#9ec78d]">· {t.common.owned}</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[#bfa993]">{t.artifacts[artifactId].description}</p>
                  </div>

                  <button
                    type="button"
                    disabled={owned || !affordable}
                    onClick={() => onBuyArtifact(artifactId)}
                    className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                      owned
                        ? 'cursor-default border border-[#8e6e53]/30 bg-[#241b15] text-[#9ec78d]'
                        : affordable
                          ? 'bg-[#e6a845] text-[#1a110b] hover:bg-[#f2ba5e]'
                          : 'cursor-not-allowed bg-[#33271f] text-[#7a6857]'
                    }`}
                  >
                    {owned ? t.common.owned : t.common.buyFor(price)}
                  </button>
                </div>
              );
            })}
          </div>
        ) : tab === 'seeds' ? (
          <div className="max-h-[58vh] space-y-2.5 overflow-y-auto px-4 sm:px-6 py-4">
            <p className="text-xs text-[#cbb8a3]">{t.store.seedNote}</p>
            {(Object.keys(HERB_DEFINITIONS) as HerbId[]).map((herbId) => {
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
                        {available ? t.store.seedOwned(progress.seeds[herbId]) : t.store.seedLocked}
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
          </div>
        ) : (
          <div className="max-h-[58vh] space-y-2.5 overflow-y-auto px-4 sm:px-6 py-4">
            {(Object.keys(HERB_DEFINITIONS) as HerbId[]).map((herbId) => {
              const def = HERB_DEFINITIONS[herbId];
              const count = progress.herbs[herbId];

              return (
                <div
                  key={herbId}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 rounded-lg border border-[#8e6e53]/30 bg-[#1b1410] p-3.5"
                >
                  <div className="flex items-center gap-3">
                    <HerbIcon herbId={herbId} className="h-5 w-5 shrink-0" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#fff2df]">{t.herbs[herbId].name}</span>
                        <span className="font-mono text-xs tabular-nums text-[#d6c2ac]">
                          x{count}
                        </span>
                      </div>
                      <p className="text-xs text-[#bfa993]">{t.herbs[herbId].note}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={count < 1}
                    onClick={() => onSellHerb(herbId)}
                    className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                      count >= 1
                        ? 'bg-[#e6a845] text-[#1a110b] hover:bg-[#f2ba5e]'
                        : 'cursor-not-allowed bg-[#33271f] text-[#7a6857]'
                    }`}
                  >
                    {t.store.sellOne(def.sellPrice)}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
