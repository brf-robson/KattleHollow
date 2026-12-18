import { useState } from 'react';
import { Coins, Check, Moon } from 'lucide-react';
import type { CozyProgressState, JournalTaskId } from '../game/types';
import {
  ARTIFACT_ITEMS,
  HERB_IDS,
  TEA_RECIPES,
  VISITOR_IDS,
  albumProgress,
  JOURNAL_TASKS,
  canClaimJournalTask,
  getJournalTaskProgress,
} from '../game/cozyLoop';
import { ArtifactThumb } from './ArtifactThumb';
import { useI18n } from '../i18n';
import { useModalFocus } from '../hooks/useModalFocus';
import { HerbIcon } from './GameIcons';
import { HERB_DATA } from '../data/herbs';
import { VISITOR_DATA } from '../data/visitors';
import { SEASONS, type Season } from '../data/seasons';
import type { Dictionary } from '../i18n/en';

interface JournalModalProps {
  progress: CozyProgressState;
  onClaimTask: (taskId: JournalTaskId) => void;
  onClose: () => void;
  initialTab?: 'tasks' | 'album';
}

export function JournalModal({ progress, onClaimTask, onClose, initialTab = 'tasks' }: JournalModalProps) {
  const { t } = useI18n();
  const dialogRef = useModalFocus();
  const [tab, setTab] = useState<'tasks' | 'album'>(initialTab);
  const album = albumProgress(progress);
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#18120e]/70 p-4 pointer-events-auto">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={t.journal.title}
        className="w-full max-w-xl rounded-xl border border-[#9e7756]/45 bg-[#241b15] text-[#f7efe4] shadow-2xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-[#8e6e53]/25 px-4 sm:px-6 py-4">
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

        <div className="flex flex-wrap items-center gap-2 border-b border-[#8e6e53]/20 px-4 py-2.5 sm:px-6">
          {(
            [
              ['tasks', t.journal.tasksTab],
              ['album', t.journal.albumTab],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              data-testid={`journal-tab-${id}`}
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                tab === id ? 'bg-[#e6a845] text-[#1a110b]' : 'text-[#d4c1ac] hover:bg-[#32251d]'
              }`}
            >
              {label}
            </button>
          ))}
          {tab === 'album' && (
            <span className="ml-auto text-xs font-medium tabular-nums text-[#cbb8a3]" data-testid="album-progress">
              {t.album.progress(album.found, album.total)}
            </span>
          )}
        </div>

        {tab === 'album' ? (
          <AlbumView progress={progress} t={t} counts={album} />
        ) : (
        <div className="max-h-[62vh] space-y-2.5 overflow-y-auto px-4 sm:px-6 py-4">
          {JOURNAL_TASKS.map((task) => {
            const rawProgress = getJournalTaskProgress(progress, task.id);
            const capped = Math.min(rawProgress, task.target);
            const isClaimed = progress.claimedTasks.includes(task.id);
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
        )}
      </div>
    </div>
  );
}

function seasonList(seasons: readonly Season[], t: Dictionary): string {
  if (seasons.length === SEASONS.length) return t.album.allYear;
  return SEASONS.filter((s) => seasons.includes(s))
    .map((s) => t.seasons[s].toLowerCase())
    .join(', ');
}

/** What the player has found: herbs picked, teas brewed and visitors served. */
function AlbumView({
  progress,
  t,
  counts,
}: {
  progress: CozyProgressState;
  t: Dictionary;
  counts: ReturnType<typeof albumProgress>;
}) {
  const card = 'rounded-lg border border-[#8e6e53]/30 bg-[#1b1410] p-3';
  const heading = 'mb-2 flex items-baseline justify-between text-sm font-semibold text-[#fff2df]';
  return (
    <div className="max-h-[62vh] space-y-5 overflow-y-auto px-4 py-4 sm:px-6" data-testid="album">
      <section>
        <h3 className={heading}>
          {t.album.herbs}
          <span className="text-xs font-medium tabular-nums text-[#bfa993]">
            {counts.herbs.found}/{counts.herbs.total}
          </span>
        </h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {HERB_IDS.map((h) => {
            const found = progress.herbCountsById[h] > 0;
            const data = HERB_DATA[h];
            return (
              <div key={h} className={`${card} flex gap-3`}>
                <HerbIcon herbId={h} className={`h-7 w-7 shrink-0 ${found ? '' : 'opacity-30 grayscale'}`} />
                <div className="min-w-0 text-xs text-[#bfa993]">
                  <div className="text-sm font-semibold text-[#fff2df]">{found ? t.herbs[h].name : t.album.unknown}</div>
                  <div>{found ? t.album.picked(progress.herbCountsById[h]) : t.album.herbNotFound}</div>
                  <div>{t.album.wildIn(seasonList(data.seasons, t))}</div>
                  {data.night && (
                    <div className="flex items-center gap-1 text-[#c9cdf2]">
                      <Moon className="h-3 w-3" aria-hidden="true" />
                      {t.album.nightOnly}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h3 className={heading}>
          {t.album.teas}
          <span className="text-xs font-medium tabular-nums text-[#bfa993]">
            {counts.teas.found}/{counts.teas.total}
          </span>
        </h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {TEA_RECIPES.map((r) => {
            const found = progress.brewedTeas.includes(r.id);
            return (
              <div key={r.id} className={`${card} flex gap-3`}>
                <span
                  className="mt-0.5 h-6 w-6 shrink-0 rounded-full border border-[#2a1d14]"
                  style={{ background: found ? r.cupColorCss : '#3a2c22' }}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1 text-xs text-[#bfa993]">
                  <div className="text-sm font-semibold text-[#fff2df]">
                    {found ? t.teas[r.id].name : t.album.unknown}
                  </div>
                  <div>{found ? t.teas[r.id].description : r.secret ? t.album.secretTea : t.album.teaNotBrewed}</div>
                  {found && <div className="mt-0.5 text-[#d6be9c]">{t.kettle.unlocks(t.artifacts[r.unlocksDecor].name)}</div>}
                </div>
                {found && (
                  <ArtifactThumb
                    artifactId={r.unlocksDecor}
                    color={ARTIFACT_ITEMS[r.unlocksDecor].variants[progress.artifactVariants[r.unlocksDecor] ?? 0]}
                    className="h-11 w-11"
                  />
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h3 className={heading}>
          {t.album.visitors}
          <span className="text-xs font-medium tabular-nums text-[#bfa993]">
            {counts.visitors.found}/{counts.visitors.total}
          </span>
        </h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {VISITOR_IDS.map((v) => {
            const cups = progress.visitorVisits[v];
            const found = cups > 0;
            const favourites = (VISITOR_DATA[v].favorites as readonly (keyof Dictionary['teas'])[])
              .filter((tea) => progress.brewedTeas.includes(tea))
              .map((tea) => t.teas[tea].name);
            return (
              <div key={v} className={`${card} flex gap-3`}>
                <span
                  className="mt-0.5 h-6 w-6 shrink-0 rounded-full border border-[#2a1d14]"
                  style={{ background: found ? VISITOR_DATA[v].color : '#3a2c22' }}
                  aria-hidden="true"
                />
                <div className="min-w-0 text-xs text-[#bfa993]">
                  <div className="text-sm font-semibold text-[#fff2df]">{found ? t.visitors[v].name : t.album.unknown}</div>
                  <div>{found ? t.album.cups(cups) : t.album.visitorUnknown}</div>
                  {found && favourites.length > 0 && <div>{t.album.favourites(favourites.join(', '))}</div>}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
