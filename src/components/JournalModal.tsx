import { Coins, Check } from 'lucide-react';
import type { CozyProgressState, JournalTaskId } from '../game/types';
import {
  JOURNAL_TASKS,
  canClaimJournalTask,
  getJournalTaskProgress,
} from '../game/cozyLoop';
import { useI18n } from '../i18n';
import { useModalFocus } from '../hooks/useModalFocus';

interface JournalModalProps {
  progress: CozyProgressState;
  onClaimTask: (taskId: JournalTaskId) => void;
  onClose: () => void;
}

export function JournalModal({ progress, onClaimTask, onClose }: JournalModalProps) {
  const { t } = useI18n();
  const dialogRef = useModalFocus();
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#18120e]/70 p-4 pointer-events-auto">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={t.journal.title}
        className="w-full max-w-xl rounded-xl border border-[#9e7756]/45 bg-[#241b15] text-[#f7efe4] shadow-2xl"
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#8e6e53]/25 px-6 py-4">
          <div>
            <h2
              className="text-xl font-semibold text-[#fff4e4]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {t.journal.title}
            </h2>
            <p className="text-xs text-[#cbb8a3]">
              {t.journal.subtitle}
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

        <div className="max-h-[62vh] space-y-2.5 overflow-y-auto px-6 py-4">
          {JOURNAL_TASKS.map((task) => {
            const rawProgress = getJournalTaskProgress(progress, task.id);
            const capped = Math.min(rawProgress, task.target);
            const isClaimed = !task.repeatable && progress.claimedTasks.includes(task.id);
            const readyToClaim = canClaimJournalTask(progress, task.id);
            const pct = Math.round((capped / task.target) * 100);

            return (
              <div
                key={task.id}
                className={`rounded-lg border p-3.5 ${
                  readyToClaim
                    ? 'border-[#e6a845]/65 bg-[#281e16]'
                    : 'border-[#8e6e53]/30 bg-[#1b1410]'
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#fff2df]">{t.tasks[task.id].title}</span>
                      {task.repeatable && (
                        <span className="text-[11px] font-medium text-[#d6be9c]">
                          · {t.journal.repeatable}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[#bfa993]">{t.tasks[task.id].description}</p>
                  </div>

                  {isClaimed ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#7fa86f]/40 bg-[#232b1f] px-3 py-1.5 text-xs font-semibold text-[#9ec78d]">
                      <Check className="h-3.5 w-3.5" />
                      {t.journal.claimed}
                    </span>
                  ) : readyToClaim ? (
                    <button
                      type="button"
                      onClick={() => onClaimTask(task.id)}
                      className="shrink-0 rounded-lg bg-[#e6a845] px-3.5 py-1.5 text-xs font-semibold text-[#1a110b] transition-colors hover:bg-[#f2ba5e] whitespace-nowrap tabular-nums"
                    >
                      {t.journal.claim(task.rewardCoins)}
                    </button>
                  ) : (
                    <span className="shrink-0 rounded-lg border border-[#8e6e53]/30 bg-[#241b15] px-3 py-1.5 font-mono text-xs font-medium tabular-nums text-[#cbb8a3]">
                      +{task.rewardCoins}
                    </span>
                  )}
                </div>

                {!isClaimed && (
                  <div className="mt-2.5 flex items-center gap-2.5">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#2f231b]">
                      <div
                        className="h-full rounded-full bg-[#e6a845] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-[#cbb8a3]">
                      {capped}/{task.target}
                    </span>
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
