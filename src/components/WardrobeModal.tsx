import { Shirt } from 'lucide-react';
import type { CozyProgressState } from '../game/types';
import { DYE_DATA, DYE_IDS, HAT_IDS, OUTFIT_PARTS, type DyeId, type HatId, type OutfitPart } from '../data/wardrobe';
import { useI18n } from '../i18n';
import { useModalFocus } from '../hooks/useModalFocus';

interface WardrobeModalProps {
  progress: CozyProgressState;
  onWearHat: (hat: HatId) => void;
  onDye: (part: OutfitPart, dye: DyeId) => void;
  onReset: () => void;
  onOpenStore: () => void;
  onClose: () => void;
}

/**
 * The wardrobe in the cabin: pick a hat and a colour for each piece. It sits at
 * the side (bottom on phones) so the character stays in view and shows each
 * change at once.
 */
export function WardrobeModal({ progress, onWearHat, onDye, onReset, onOpenStore, onClose }: WardrobeModalProps) {
  const { t } = useI18n();
  const dialogRef = useModalFocus();
  const hats = HAT_IDS.filter((h) => progress.ownedHats.includes(h));
  const dyes = DYE_IDS.filter((d) => progress.ownedDyes.includes(d));

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex items-end justify-center p-3 sm:items-center sm:justify-end sm:p-6">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={t.wardrobe.title}
        data-testid="wardrobe"
        className="pointer-events-auto flex max-h-[58vh] w-full max-w-sm flex-col rounded-xl border border-[#9e7756]/45 bg-[#241b15]/95 text-[#f7efe4] shadow-2xl sm:max-h-[86vh]"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#8e6e53]/25 px-4 py-3.5">
          <div className="min-w-0">
            <h2
              className="flex items-center gap-2 text-lg font-semibold text-[#fff4e4]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <Shirt className="h-4 w-4 text-[#e6a845]" aria-hidden />
              {t.wardrobe.title}
            </h2>
            <p className="text-xs text-[#cbb8a3] short:hidden">{t.wardrobe.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg border border-[#8e6e53]/35 px-3 py-1.5 text-xs font-medium text-[#d9c7b4] hover:bg-[#32261e]"
          >
            {t.common.close}
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-4 py-3.5">
          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#d6be9c]">{t.wardrobe.hatLabel}</h3>
            <div className="flex flex-wrap gap-2">
              {hats.map((hat) => {
                const on = progress.outfit.hat === hat;
                return (
                  <button
                    key={hat}
                    type="button"
                    data-testid={`wear-hat-${hat}`}
                    aria-pressed={on}
                    onClick={() => onWearHat(hat)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      on ? 'bg-[#e6a845] text-[#1a110b]' : 'border border-[#8e6e53]/35 text-[#e2d2bf] hover:bg-[#32261e]'
                    }`}
                  >
                    {t.wardrobe.hats[hat]}
                  </button>
                );
              })}
            </div>
          </section>

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#d6be9c]">{t.wardrobe.colourLabel}</h3>
            <div className="space-y-2.5">
              {OUTFIT_PARTS.map((part) => (
                <div key={part} className="flex items-center gap-3">
                  <span className="w-16 shrink-0 text-xs text-[#e2d2bf]">{t.wardrobe.parts[part]}</span>
                  <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t.wardrobe.parts[part]}>
                    {dyes.map((dye) => {
                      const on = progress.outfit.colors[part] === dye;
                      return (
                        <button
                          key={dye}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          aria-label={t.wardrobe.dyes[dye]}
                          title={t.wardrobe.dyes[dye]}
                          data-testid={`dye-${part}-${dye}`}
                          onClick={() => onDye(part, dye)}
                          className={`h-7 w-7 rounded-full border-2 transition-transform ${
                            on ? 'scale-110 border-[#fff2df]' : 'border-[#1a110b]/40 hover:scale-105'
                          }`}
                          style={{ backgroundColor: DYE_DATA[dye].hex }}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="flex flex-wrap justify-between gap-2 border-t border-[#8e6e53]/25 px-4 py-3">
          <button
            type="button"
            onClick={onReset}
            className="rounded-lg border border-[#8e6e53]/35 px-3 py-1.5 text-xs font-medium text-[#d9c7b4] hover:bg-[#32261e]"
          >
            {t.wardrobe.reset}
          </button>
          <button
            type="button"
            data-testid="wardrobe-store"
            onClick={onOpenStore}
            className="rounded-lg bg-[#e6a845] px-3.5 py-1.5 text-xs font-semibold text-[#1a110b] hover:bg-[#f2ba5e]"
          >
            {t.wardrobe.moreAtStore}
          </button>
        </div>
      </div>
    </div>
  );
}
