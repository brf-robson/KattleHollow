import { BookOpen, Coins, Pause, ShoppingBag, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import type { ActivePrompt, CozyProgressState, HerbId } from '../game/types';
import { HERB_DEFINITIONS } from '../game/cozyLoop';
import { HerbIcon } from './GameIcons';

interface GameHudProps {
  progress: CozyProgressState;
  filledSpots: number;
  claimableTasks: number;
  toastText: string | null;
  muted: boolean;
  modalOpen: boolean;
  relaxSpot: 'campfire' | 'window' | null;
  activePrompt: ActivePrompt | null;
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
  onOpenJournal,
  onOpenStore,
  onToggleMute,
  onPause,
  onStandUp,
  onInteract,
}: GameHudProps) {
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
                title={HERB_DEFINITIONS[herbId].name}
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
              title="Acorn Coins"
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
            <span className="tabular-nums">Teas {progress.brewedTeas.length}/3</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Artifacts {filledSpots}/6</span>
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

      {/* Top-Right Compact Utility Icon Buttons */}
      <div className="absolute right-5 top-5 flex items-center gap-2 pointer-events-auto">
        <button
          type="button"
          tabIndex={-1}
          data-testid="open-journal-btn"
          aria-label="Task Journal (J)"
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
          aria-label="Woodland Store (B)"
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
          aria-label={muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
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
          aria-label="Graphics settings and scene guide"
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
          aria-label="Pause game (Esc)"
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
              ? 'Relaxing by the Campfire · Press Esc or Click to Stand'
              : 'Resting on Window Bench · Press Esc or Click to Stand'}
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
            <span>{activePrompt.actionLabel}</span>
            <span className="text-[#cbb8a3]">· {activePrompt.title}</span>
          </button>
        </div>
      )}
    </div>
  );
}
