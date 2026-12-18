import {
  BookOpen,
  Camera,
  CloudFog,
  CloudRain,
  Coins,
  Flower2,
  Leaf,
  Maximize,
  Minimize,
  Moon,
  Pause,
  ShoppingBag,
  Snowflake,
  Sun,
  Sunrise,
  Sunset,
  TreePine,
  Volume2,
  VolumeX,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-react';
import { clockParts, dayOfSeason, periodOfMinute, seasonOfDay, weatherAt } from '../game/worldTime';
import { isStandaloneDisplay, useFullscreen } from '../hooks/useFullscreen';
import type { ActivePrompt, CozyProgressState, HerbId, JournalTaskId } from '../game/types';
import type { Dictionary } from '../i18n/en';
import type { TutorialStep } from '../game/tutorial';
import { HERB_DEFINITIONS, JOURNAL_TASKS, currentMilestone, getJournalTaskProgress } from '../game/cozyLoop';
import { MILESTONES } from '../data/milestones';
import { HerbIcon } from './GameIcons';
import { useI18n } from '../i18n';

interface GameHudProps {
  progress: CozyProgressState;
  /** H hides the screen info (the interaction prompt stays). */
  hidden?: boolean;
  /** The info panel is folded down to clock and coins; the arrow button toggles it. */
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
  /** Journal task shown on screen (T cycles through them). */
  trackedTask?: JournalTaskId | null;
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
  onPhotoMode: () => void;
  onStandUp: () => void;
  onInteract: () => void;
  /** On-screen controls are showing: touch wording, room for the stick. */
  touchMode: boolean;
  /** A game controller is in use: show its buttons instead of keys. */
  padMode?: boolean;
  /** Fullscreen is not available here: show how to get it instead. */
  onFullscreenUnavailable: () => void;
  /** Mouse capture hint: how to capture, or how to let go right after capturing. */
  cameraHint?: 'capture' | 'release' | null;
}

/** In-game overlay: satchel and coins, utility buttons, interaction prompt. */
export function GameHud({
  progress,
  hidden = false,
  collapsed = false,
  onToggleCollapsed,
  trackedTask = null,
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
  onPhotoMode,
  onStandUp,
  onInteract,
  touchMode,
  padMode = false,
  onFullscreenUnavailable,
  cameraHint = null,
}: GameHudProps) {
  const { t } = useI18n();
  const fullscreen = useFullscreen();
  // Installed to the home screen there are no browser bars to hide.
  const showFullscreen = fullscreen.supported || !isStandaloneDisplay();
  const promptTitle = activePrompt ? describePromptTarget(activePrompt, t) : '';
  const goal = MILESTONES[currentMilestone(progress)];
  const { clock } = progress;
  const season = seasonOfDay(clock.day);
  const weather = weatherAt(clock);
  const period = periodOfMinute(clock.minute);
  const { hours, minutes } = clockParts(clock.minute);
  const SeasonIcon = { summer: Sun, autumn: Leaf, winter: TreePine, spring: Flower2 }[season];
  const SkyIcon =
    weather === 'rain'
      ? CloudRain
      : weather === 'fog'
        ? CloudFog
        : weather === 'snow'
          ? Snowflake
          : { dawn: Sunrise, day: Sun, dusk: Sunset, night: Moon }[period];
  const iconButton =
    'flex h-10 w-10 short:h-8 short:w-8 items-center justify-center rounded-lg border border-[#8e6e53]/40 bg-[#221914]/88 text-[#f7efe4] transition-colors hover:bg-[#32251d]';
  const tip = tutorialStep && !modalOpen && !hidden && (
    <div
      role="status"
      data-testid="tutorial-tip"
      className="flex w-full max-w-md items-start gap-2.5 rounded-lg border border-[#e6a845]/45 bg-[#221914]/92 px-3 py-2 shadow-md pointer-events-auto sm:gap-3 sm:px-4 sm:py-2.5 short:max-w-sm short:gap-2 short:px-2.5 short:py-1.5 max-sm:gap-2 max-sm:px-2.5 max-sm:py-1.5"
    >
      <span className="mt-0.5 shrink-0 rounded bg-[#e6a845] px-1.5 py-0.5 text-[10px] short:text-[9px] font-bold uppercase tracking-wide text-[#1a110b]">
        {t.tutorial.label}
      </span>
      <span className="min-w-0 flex-1 text-xs leading-relaxed text-[#fff3e2] short:text-[11px] short:leading-snug max-sm:text-[11px] max-sm:leading-snug">
        {(padMode ? t.tutorial.stepsPad : touchMode ? t.tutorial.stepsTouch : t.tutorial.steps)[tutorialStep]}
      </span>
      <button
        type="button"
        tabIndex={-1}
        onClick={(e) => {
          e.currentTarget.blur();
          onHideTutorial();
        }}
        className="shrink-0 py-0.5 text-[11px] short:text-[10px] font-medium text-[#cbb8a3] underline-offset-2 hover:text-white hover:underline"
      >
        {t.tutorial.hide}
      </button>
    </div>
  );
  // With touch controls the bottom corners belong to the stick and buttons:
  // on a tall screen the prompt sits above them, on a wide one between them.
  const bottomPos = touchMode ? 'bottom-44 landscape:bottom-6' : 'bottom-7';
  return (
    <div className="fixed inset-0 z-10 pointer-events-none safe-inset">
      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3 sm:p-5 short:p-2.5">
        {/* Left column: satchel, coins and goal, then toast (and the tip on smaller screens) */}
        <div className="flex min-w-0 max-w-full flex-1 flex-col items-start gap-2 short:gap-1.5">
          <div
            data-testid="hud-info"
            data-collapsed={collapsed ? 'true' : 'false'}
            className={`relative max-w-full rounded-lg border border-[#8e6e53]/40 bg-[#221914]/88 py-2 pl-3 pr-10 shadow-md sm:py-2.5 sm:pl-4 sm:pr-11 short:py-1.5 short:pl-2.5 short:pr-9 ${hidden ? 'hidden' : ''}`}
          >
            {onToggleCollapsed && (
              <button
                type="button"
                data-testid="hud-collapse"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleCollapsed();
                }}
                aria-expanded={!collapsed}
                aria-label={collapsed ? t.hud.expand : t.hud.collapse}
                title={collapsed ? t.hud.expand : t.hud.collapse}
                className="pointer-events-auto absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-md border border-[#e6a845]/70 text-[#ffe6be] transition-colors hover:bg-[#3a2a1f] short:right-1 short:top-1 short:h-6 short:w-6"
              >
                {collapsed ? (
                  <ArrowUpRight className="h-4 w-4 short:h-3.5 short:w-3.5" aria-hidden="true" />
                ) : (
                  <ArrowDownLeft className="h-4 w-4 short:h-3.5 short:w-3.5" aria-hidden="true" />
                )}
              </button>
            )}
            <div
              data-testid="hud-clock"
              className={`flex items-center gap-1.5 text-[11px] font-medium text-[#ffe6be] short:text-[10px] ${collapsed ? 'min-h-7 short:min-h-6' : 'mb-1.5 short:mb-0.5'}`}
            >
              <SeasonIcon className="h-3.5 w-3.5 shrink-0 text-[#e6a845] short:h-3 short:w-3" aria-hidden="true" />
              <span className="tabular-nums">
                {t.time.clock(t.seasons[season], dayOfSeason(clock.day), t.time.format(hours, minutes))}
              </span>
              <SkyIcon className="h-3.5 w-3.5 shrink-0 text-[#cbb8a3] short:h-3 short:w-3" aria-label={t.weather[weather]} />
              {collapsed && (
                <span className="ml-1.5 flex items-center gap-1 border-l border-[#8e6e53]/35 pl-2 text-[#f4c95d]" title={t.common.coins}>
                  <Coins className="h-3.5 w-3.5 shrink-0 short:h-3 short:w-3" />
                  <span className="font-mono text-xs font-semibold tabular-nums short:text-[11px]">{progress.coins}</span>
                </span>
              )}
            </div>
            {!collapsed && (
              <>
            <div className="grid grid-cols-5 gap-x-3 gap-y-1 sm:flex sm:flex-wrap sm:items-center sm:gap-4 short:gap-2.5">
              {(Object.keys(HERB_DEFINITIONS) as HerbId[]).map((herbId) => (
                <div key={herbId} className="flex items-center gap-1.5" title={t.herbs[herbId].name}>
                  <HerbIcon herbId={herbId} className="h-4 w-4 shrink-0 short:h-3 short:w-3" />
                  <span
                    data-testid={`herb-count-${herbId}`}
                    className="font-mono text-xs font-semibold tabular-nums text-[#fff3e2] sm:text-sm short:text-[11px]"
                  >
                    {progress.herbs[herbId]}
                  </span>
                </div>
              ))}
              <div
                className="flex items-center gap-1.5 text-[#f4c95d] sm:border-l sm:border-[#8e6e53]/35 sm:pl-3"
                title={t.common.coins}
              >
                <Coins className="h-4 w-4 shrink-0 short:h-3 short:w-3" />
                <span data-testid="coin-balance" className="font-mono text-xs font-semibold tabular-nums sm:text-sm short:text-[11px]">
                  {progress.coins}
                </span>
              </div>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[11px] font-medium text-[#d4bfa9] short:mt-0.5 short:text-[10px]">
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
              </>
            )}
            {trackedTask && (
              <div
                data-testid="hud-tracked-task"
                className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-[#ffe6be] short:mt-0.5 short:text-[10px]"
              >
                <span className="text-[#e6a845]">{t.hud.tracking}:</span>
                <span>{t.tasks[trackedTask].title}</span>
                <span className="tabular-nums text-[#d4bfa9]">
                  {Math.min(getJournalTaskProgress(progress, trackedTask), JOURNAL_TASKS.find((j) => j.id === trackedTask)?.target ?? 0)}/
                  {JOURNAL_TASKS.find((j) => j.id === trackedTask)?.target ?? 0}
                </span>
              </div>
            )}
          </div>

          {toastText && (
            <div
              role="status"
              className="max-w-md rounded-lg border border-[#e6a845]/45 bg-[#261b14]/92 px-3.5 py-2 short:max-w-xs short:px-2.5 short:py-1.5 short:text-[11px] max-sm:px-2.5 max-sm:py-1.5 max-sm:text-[11px] max-sm:leading-snug text-xs font-medium text-[#ffe6be] shadow-md"
            >
              {toastText}
            </div>
          )}

          {/* Small screens show one message at a time: a fresh toast hides the tip for a moment */}
          {tip && <div className={`w-full 2xl:hidden ${toastText ? 'max-sm:hidden short:hidden' : ''}`}>{tip}</div>}
        </div>

        {/* Beginner tip, centred when there is room for it */}
        {tip && <div className="absolute left-1/2 top-5 hidden w-full max-w-md -translate-x-1/2 2xl:block">{tip}</div>}

        {/* Utility buttons: a row on wide screens, a column on narrow ones */}
        <div className="flex shrink-0 flex-col gap-1.5 pointer-events-auto sm:flex-row sm:items-center sm:gap-2">
          <button
            type="button"
            tabIndex={-1}
            data-testid="open-journal-btn"
            aria-label={t.hud.journal}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenJournal();
            }}
            className={`relative ${iconButton}`}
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
            className={iconButton}
          >
            <ShoppingBag className="h-4 w-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            data-testid="photo-mode-btn"
            aria-label={t.hud.photoMode}
            title={t.hud.photoMode}
            onClick={(e) => {
              e.currentTarget.blur();
              onPhotoMode();
            }}
            className={iconButton}
          >
            <Camera className="h-4 w-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? t.hud.unmute : t.hud.mute}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className={iconButton}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          {showFullscreen && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="fullscreen-btn"
              aria-label={fullscreen.active ? t.hud.exitFullscreen : t.hud.fullscreen}
              aria-pressed={fullscreen.active}
              onClick={(e) => {
                e.currentTarget.blur();
                if (fullscreen.supported) void fullscreen.toggle();
                else onFullscreenUnavailable();
              }}
              className={iconButton}
            >
              {fullscreen.active ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            aria-label={t.hud.pause}
            title={t.hud.pause}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className={iconButton}
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {cameraHint && (
        <div
          data-testid="mouse-capture-hint"
          role="status"
          className="absolute bottom-7 left-5 max-w-[calc(50%-8rem)] rounded-md bg-[#1a120d]/70 px-3 py-1.5 text-[11px] font-medium text-[#e7d6c3] shadow max-lg:bottom-20 max-lg:left-1/2 max-lg:max-w-[calc(100%-2rem)] max-lg:-translate-x-1/2"
        >
          {cameraHint === 'capture' ? t.hud.mouseCaptureHint : t.hud.mouseReleaseHint}
        </div>
      )}

      {/* Bottom-Center Contextual Interact Prompt or Relax Banner */}
      {relaxSpot && !modalOpen && (
        <div className={`absolute ${bottomPos} left-1/2 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 pointer-events-auto`}>
          <button
            type="button"
            onClick={onStandUp}
            className="rounded-lg border border-[#e6a845]/55 bg-[#221914]/92 px-5 py-2.5 text-xs font-semibold text-[#ffdf9e] shadow-lg transition-colors hover:bg-[#32251d]"
          >
            {relaxSpot === 'campfire'
              ? padMode
                ? t.hud.relaxingFirePad
                : touchMode
                ? t.hud.relaxingFireTouch
                : t.hud.relaxingFire
              : padMode
                ? t.hud.restingWindowPad
                : touchMode
                ? t.hud.restingWindowTouch
                : t.hud.restingWindow}
          </button>
        </div>
      )}

      {!relaxSpot && activePrompt && !modalOpen && (
        <div className={`absolute ${bottomPos} left-1/2 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 pointer-events-auto`}>
          <button
            type="button"
            data-testid="interact-prompt"
            onClick={onInteract}
            className="flex items-center gap-2.5 rounded-lg border border-[#e6a845]/60 bg-[#221914]/92 px-4 py-2.5 text-left text-xs font-semibold text-[#fff3e2] shadow-lg transition-colors hover:bg-[#32251d]"
          >
            {padMode ? (
              <span
                aria-hidden="true"
                className="flex h-5 w-5 items-center justify-center rounded-full bg-[#5fae5a] font-mono text-[11px] font-bold text-[#10200f]"
              >
                A
              </span>
            ) : (
              !touchMode && (
                <span className="rounded bg-[#e6a845] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#1a110b]">
                  E
                </span>
              )
            )}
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
    case 'garden':
      return t.prompts.garden;
    case 'wardrobe':
      return t.prompts.wardrobe;
    case 'bed':
      return t.prompts.bed;
    case 'bedroom_door':
      return t.prompts.bedroomDoor;
  }
}
