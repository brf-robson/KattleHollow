import { BookOpen, Coins, Pause, ShoppingBag, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import type { ActivePrompt, CozyProgressState, HerbId } from '../game/types';
import type { Dictionary } from '../i18n/en';
import type { TutorialStep } from '../game/tutorial';
import { HERB_DEFINITIONS, currentMilestone } from '../game/cozyLoop';
import { MILESTONES } from '../data/milestones';
import { HerbIcon } from './GameIcons';
import { useI18n } from '../i18n';

interface GameHudProps {
  progress: CozyProgressState;
  filledSpots: number;
  claimableTasks: number;
  toastText: string | null;
  muted: boolean;
  modalOpen: boolean;
  relaxSpot: 'campfire' | 'window' | null;
  activePrompt: ActivePrompt | null;
  tutorialStep: TutorialStep | null;
  onHideTutorial: () => void;
  onOpenJournal: () => void;
  onOpenStore: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onStandUp: () => void;
  onInteract: () => void;
}

/** In-game overlay: satchel and coins, utility buttons, interaction prompt. */
export function GameHud({
  progress,
  filledSpots,
  claimableTasks,
  toastText,
  muted,
  modalOpen,
  relaxSpot,
  activePrompt,
  tutorialStep,
  onHideTutorial,
  onOpenJournal,
  onOpenStore,
  onToggleMute,
  onPause,
  onStandUp,
  onInteract,
}: GameHudProps) {
  const { t } = useI18n();
  const promptTitle = activePrompt ? describePromptTarget(activePrompt, t) : '';
  const goal = MILESTONES[currentMilestone(progress)];
  return (
    <div className="fixed inset-0 z-10 pointer-events-none">
      {/* Top-Left Satchel, Coins & Milestone Progress */}
      <div className="absolute left-5 top-5 flex flex-col gap-2">
        <div className="rounded-lg border border-[#8e6e53]/40 bg-[#221914]/88 px-4 py-2.5 shadow-md">
          <div className="flex items-center gap-4">
            {(Object.keys(HERB_DEFINITIONS) as HerbId[]).map((herbId) => (
              <div
                key={herbId}
                className="flex items-center gap-1.5"
                title={t.herbs[herbId].name}
              >
                <HerbIcon herbId={herbId} className="h-4 w-4" />
                <span
                  data-testid={`herb-count-${herbId}`}
                  className="font-mono text-sm font-semibold tabular-nums text-[#fff3e2]"
                >
                  {progress.herbs[herbId]}
                </span>
              </div>
            ))}
            <div
              className="flex items-center gap-1.5 border-l border-[#8e6e53]/35 pl-3 text-[#f4c95d]"
              title={t.common.coins}
            >
              <Coins className="h-4 w-4" />
              <span
                data-testid="coin-balance"
                className="font-mono text-sm font-semibold tabular-nums"
              >
                {progress.coins}
              </span>
            </div>
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-[11px] font-medium text-[#d4bfa9]">
            <span>{t.hud.goal}:</span>
            <span className="tabular-nums">{t.hud.teas(progress.brewedTeas.length, goal.teas)}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{t.hud.artifacts(filledSpots, goal.spots)}</span>
            {goal.visitors > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{t.hud.visitors(progress.visitorsServed, goal.visitors)}</span>
              </>
            )}
          </div>
        </div>

        {toastText && (
          <div
            role="status"
            className="rounded-lg border border-[#e6a845]/45 bg-[#261b14]/92 px-3.5 py-2 text-xs font-medium text-[#ffe6be] shadow-md"
          >
            {toastText}
          </div>
        )}
      </div>

      {/* Beginner tip */}
      {tutorialStep && !modalOpen && (
        <div
          role="status"
          data-testid="tutorial-tip"
          className="absolute left-1/2 top-5 flex max-w-md -translate-x-1/2 items-start gap-3 rounded-lg border border-[#e6a845]/45 bg-[#221914]/92 px-4 py-2.5 shadow-md pointer-events-auto"
        >
          <span className="mt-0.5 shrink-0 rounded bg-[#e6a845] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#1a110b]">
            {t.tutorial.label}
          </span>
          <span className="text-xs leading-relaxed text-[#fff3e2]">{t.tutorial.steps[tutorialStep]}</span>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onHideTutorial();
            }}
            className="shrink-0 text-[11px] font-medium text-[#cbb8a3] underline-offset-2 hover:text-white hover:underline"
          >
            {t.tutorial.hide}
          </button>
        </div>
      )}

      {/* Top-Right Compact Utility Icon Buttons */}
      <div className="absolute right-5 top-5 flex items-center gap-2 pointer-events-auto">
        <button
          type="button"
          tabIndex={-1}
          data-testid="open-journal-btn"
          aria-label={t.hud.journal}
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenJournal();
          }}
          className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-[#8e6e53]/40 bg-[#221914]/88 text-[#f7efe4] transition-colors hover:bg-[#32251d]"
        >
          <BookOpen className="h-4 w-4" />
          {claimableTasks > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded bg-[#e6a845] px-1 font-mono text-[10px] font-bold tabular-nums text-[#1a110b]">
              {claimableTasks}
            </span>
          )}
        </button>
        <button
          type="button"
          tabIndex={-1}
          data-testid="open-store-btn"
          aria-label={t.hud.store}
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenStore();
          }}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#8e6e53]/40 bg-[#221914]/88 text-[#f7efe4] transition-colors hover:bg-[#32251d]"
        >
          <ShoppingBag className="h-4 w-4" />
        </button>
        <button
          type="button"
          tabIndex={-1}
          aria-label={muted ? t.hud.unmute : t.hud.mute}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#8e6e53]/40 bg-[#221914]/88 text-[#f7efe4] transition-colors hover:bg-[#32251d]"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
        <button
          type="button"
          tabIndex={-1}
          aria-label={t.hud.settings}
          onClick={(e) => {
            e.currentTarget.blur();
            onPause();
          }}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#8e6e53]/40 bg-[#221914]/88 text-[#f7efe4] transition-colors hover:bg-[#32251d]"
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>
        <button
          type="button"
          tabIndex={-1}
          aria-label={t.hud.pause}
          onClick={(e) => {
            e.currentTarget.blur();
            onPause();
          }}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#8e6e53]/40 bg-[#221914]/88 text-[#f7efe4] transition-colors hover:bg-[#32251d]"
        >
          <Pause className="h-4 w-4" />
        </button>
      </div>

      {/* Bottom-Center Contextual Interact Prompt or Relax Banner */}
      {relaxSpot && !modalOpen && (
        <div className="absolute bottom-7 left-1/2 -translate-x-1/2 pointer-events-auto">
          <button
            type="button"
            onClick={onStandUp}
            className="rounded-lg border border-[#e6a845]/55 bg-[#221914]/92 px-5 py-2.5 text-xs font-semibold text-[#ffdf9e] shadow-lg transition-colors hover:bg-[#32251d]"
          >
            {relaxSpot === 'campfire'
              ? t.hud.relaxingFire
              : t.hud.restingWindow}
          </button>
        </div>
      )}

      {!relaxSpot && activePrompt && !modalOpen && (
        <div className="absolute bottom-7 left-1/2 -translate-x-1/2 pointer-events-auto">
          <button
            type="button"
            data-testid="interact-prompt"
            onClick={onInteract}
            className="flex items-center gap-2.5 rounded-lg border border-[#e6a845]/60 bg-[#221914]/92 px-4 py-2.5 text-xs font-semibold text-[#fff3e2] shadow-lg transition-colors hover:bg-[#32251d]"
          >
            <span className="rounded bg-[#e6a845] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#1a110b]">
              E
            </span>
            <span>{t.prompts.actions[activePrompt.action]}</span>
            <span className="text-[#cbb8a3]">· {promptTitle}</span>
          </button>
        </div>
      )}
    </div>
  );
}

/** Name of the thing the player is next to, in the current language. */
export function describePromptTarget(prompt: ActivePrompt, t: Dictionary): string {
  switch (prompt.kind) {
    case 'herb':
      return prompt.herbId ? t.herbs[prompt.herbId].name : '';
    case 'placement_slot':
      return prompt.slotId ? t.slots[prompt.slotId] : '';
    case 'store_stall':
      return t.prompts.store;
    case 'kettle':
      return t.prompts.kettle;
    case 'campfire':
      return t.prompts.campfire;
    case 'window_bench':
      return t.prompts.window;
    case 'cabin_door':
      return t.prompts.cabinDoor;
    case 'visitor':
      return prompt.visitorId ? t.visitors[prompt.visitorId].name : '';
    case 'grove_gate':
      return t.prompts.brambles;
  }
}
