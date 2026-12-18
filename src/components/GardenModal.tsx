import { Sprout } from 'lucide-react';
import type { CozyProgressState, HerbId } from '../game/types';
import { HERB_IDS, gardenSpeed, plotMinutesLeft, readyPlotCount } from '../game/cozyLoop';
import { GARDEN_HARVEST_YIELD } from '../data/garden';
import { minutesPerRealSecond, type TimeFlow } from '../game/worldTime';
import { HerbIcon } from './GameIcons';
import { useI18n } from '../i18n';
import { useModalFocus } from '../hooks/useModalFocus';

interface GardenModalProps {
  progress: CozyProgressState;
  timeFlow: TimeFlow;
  onPlant: (plot: number, herbId: HerbId) => void;
  onHarvest: () => void;
  onBuySeeds: () => void;
  onClose: () => void;
}

/** The garden bed: four plots to plant seeds in and harvest when grown. */
export function GardenModal({ progress, timeFlow, onPlant, onHarvest, onBuySeeds, onClose }: GardenModalProps) {
  const { t } = useI18n();
  const dialogRef = useModalFocus();
  const ready = readyPlotCount(progress);
  const seedHerbs = HERB_IDS.filter((h) => progress.seeds[h] > 0);
  const rate = minutesPerRealSecond(timeFlow);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#18120e]/70 p-4 pointer-events-auto">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={t.garden.title}
        className="w-full max-w-xl rounded-xl border border-[#9e7756]/45 bg-[#241b15] text-[#f7efe4] shadow-2xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-[#8e6e53]/25 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold text-[#fff4e4]" style={{ fontFamily: 'var(--font-display)' }}>
              {t.garden.title}
            </h2>
            <p className="text-xs text-[#cbb8a3]">{t.garden.subtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            {ready > 0 && (
              <button
                type="button"
                data-testid="garden-harvest"
                onClick={onHarvest}
                className="rounded-lg bg-[#e6a845] px-3.5 py-1.5 text-xs font-semibold text-[#1a110b] hover:bg-[#f2ba5e]"
              >
                {t.garden.harvestAll(ready)}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#8e6e53]/35 px-3 py-1.5 text-xs font-medium text-[#d9c7b4] hover:bg-[#32261e]"
            >
              {t.common.close}
            </button>
          </div>
        </div>

        <div className="max-h-[62vh] space-y-2.5 overflow-y-auto px-4 py-4 sm:px-6">
          <p className="text-xs text-[#bfa993]">
            {t.garden.yieldNote(GARDEN_HARVEST_YIELD)}
            {timeFlow === 'still' && <span className="block text-[#f2b98a]">{t.garden.timeStopped}</span>}
          </p>
          {progress.garden.map((plot, i) => {
            const pct = plot ? Math.round(plot.growth * 100) : 0;
            return (
              <div
                key={i}
                data-testid={`garden-plot-${i}`}
                className={`rounded-lg border p-3.5 ${
                  plot && plot.growth >= 1 ? 'border-[#e6a845]/65 bg-[#281e16]' : 'border-[#8e6e53]/30 bg-[#1b1410]'
                }`}
              >
                <div className="flex items-center gap-3">
                  {plot ? (
                    <HerbIcon herbId={plot.herb} className="h-6 w-6 shrink-0" />
                  ) : (
                    <Sprout className="h-6 w-6 shrink-0 text-[#7a6857]" aria-hidden="true" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-[#fff2df]">
                      {t.garden.plot(i + 1)}
                      {plot && <span className="font-normal text-[#d6c2ac]"> · {t.herbs[plot.herb].name}</span>}
                    </div>
                    <div className="text-xs text-[#bfa993]">
                      {!plot
                        ? t.garden.empty
                        : plot.growth >= 1
                          ? t.garden.ready
                          : `${t.garden.growing} · ${pct}%${rate > 0 ? ` · ${t.garden.minutesLeft(plotMinutesLeft(plot, rate, gardenSpeed(progress)))}` : ''}`}
                    </div>
                  </div>
                </div>
                {plot && plot.growth < 1 && (
                  <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#2f231b]">
                    <div className="h-full rounded-full bg-[#8fbf6a] transition-all" style={{ width: `${pct}%` }} />
                  </div>
                )}
                {!plot && (
                  <div className="mt-2.5">
                    {seedHerbs.length > 0 ? (
                      <>
                        <div className="mb-1.5 text-[11px] font-medium text-[#cbb8a3]">{t.garden.chooseSeed}</div>
                        <div className="flex flex-wrap gap-2">
                          {seedHerbs.map((h) => (
                            <button
                              key={h}
                              type="button"
                              data-testid={`plant-${i}-${h}`}
                              onClick={() => onPlant(i, h)}
                              aria-label={t.garden.plantSeed(t.herbs[h].name, progress.seeds[h])}
                              className="flex items-center gap-1.5 rounded-lg border border-[#8e6e53]/40 bg-[#241b15] px-2.5 py-1.5 text-xs font-medium text-[#f0e2d0] hover:border-[#e6a845]"
                            >
                              <HerbIcon herbId={h} className="h-4 w-4" />
                              {t.herbs[h].short}
                              <span className="font-mono tabular-nums text-[#bfa993]">×{progress.seeds[h]}</span>
                            </button>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs text-[#bfa993]">{t.garden.noSeeds}</span>
                        <button
                          type="button"
                          onClick={onBuySeeds}
                          className="rounded-lg border border-[#e6a845]/50 px-3 py-1.5 text-xs font-semibold text-[#ffdf9e] hover:bg-[#32261e]"
                        >
                          {t.garden.buySeeds}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
