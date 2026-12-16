import type { CozyProgressState } from '../game/types';
import { MILESTONES } from '../data/milestones';
import { useI18n } from '../i18n';
import { useModalFocus } from '../hooks/useModalFocus';

interface MilestoneModalProps {
  kind: keyof typeof MILESTONES;
  progress: CozyProgressState;
  filledSpots: number;
  onKeepWandering: () => void;
  onNewGame: () => void;
}

/** Shown once when a milestone is reached: "cabin" (opens the grove), then "bloom". */
export function MilestoneModal({ kind, progress, filledSpots, onKeepWandering, onNewGame }: MilestoneModalProps) {
  const { t } = useI18n();
  const goal = MILESTONES[kind];
  const text = t.milestone[kind];
  const dialogRef = useModalFocus();
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#18120e]/75 p-4 pointer-events-auto">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={text.title}
        className="w-full max-w-md rounded-xl border border-[#e6a845]/45 bg-[#241b15] p-6 text-[#f7efe4] shadow-2xl"
      >
        <h2
          className="text-2xl font-semibold text-[#fff4e4]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {text.title}
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-[#d4c2ae]">
          {text.body}
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-lg border border-[#8e6e53]/30 bg-[#1b1410] p-3">
            <div className="font-mono text-xl font-semibold tabular-nums text-[#f4c95d]">
              {progress.brewedTeas.length}/{goal.teas}
            </div>
            <div className="mt-0.5 text-[11px] text-[#b7a38f]">{t.milestone.teasBrewed}</div>
          </div>
          <div className="rounded-lg border border-[#8e6e53]/30 bg-[#1b1410] p-3">
            <div className="font-mono text-xl font-semibold tabular-nums text-[#9ec78d]">
              {filledSpots}/{goal.spots}
            </div>
            <div className="mt-0.5 text-[11px] text-[#b7a38f]">{t.milestone.artifactsPlaced}</div>
          </div>
          <div className="rounded-lg border border-[#8e6e53]/30 bg-[#1b1410] p-3">
            <div className="font-mono text-xl font-semibold tabular-nums text-[#e6a845]">
              {kind === 'bloom' ? `${progress.visitorsServed}/${goal.visitors}` : progress.coins}
            </div>
            <div className="mt-0.5 text-[11px] text-[#b7a38f]">
              {kind === 'bloom' ? t.milestone.visitorsServed : t.common.coins}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onKeepWandering}
            className="rounded-lg border border-[#8e6e53]/40 px-4 py-2 text-xs font-medium text-[#d8c6b4] hover:bg-[#32261e]"
          >
            {t.milestone.keepWandering}
          </button>
          <button
            type="button"
            data-start="true"
            onClick={onNewGame}
            className="rounded-lg bg-[#e6a845] px-5 py-2 text-xs font-semibold text-[#1a110b] hover:bg-[#f2ba5e]"
          >
            {t.milestone.newAfternoon}
          </button>
        </div>
      </div>
    </div>
  );
}
