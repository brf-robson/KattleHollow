import { TitleLockup } from './GameIcons';

interface TitleScreenProps {
  /** True when a saved game exists: the main button continues it. */
  hasProgress: boolean;
  onStart: () => void;
  onNewGame: () => void;
  onOpenSettings: () => void;
}

export function TitleScreen({ hasProgress, onStart, onNewGame, onOpenSettings }: TitleScreenProps) {
  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between p-8 md:p-12 pointer-events-none"
      style={{
        background:
          'linear-gradient(90deg, rgba(24, 17, 12, 0.72) 0%, rgba(24, 17, 12, 0.36) 38%, rgba(24, 17, 12, 0) 68%)',
      }}
    >
      <div className="my-auto max-w-md space-y-6 pointer-events-auto">
        <TitleLockup />

        <p className="max-w-sm text-sm leading-relaxed text-[#fff2df] hud-text-shadow">
          Gather wild herbs across the sunlit clearing, steep soothing teas, trade at the market stall, and decorate your cabin grounds.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="rounded-lg bg-[#e6a845] px-6 py-3 text-sm font-semibold text-[#1a110b] shadow-lg transition-transform hover:scale-[1.02] hover:bg-[#f2ba5e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff2df]"
          >
            {hasProgress ? 'Continue' : 'Enter Clearing'}
          </button>
          {hasProgress && (
            <button
              type="button"
              data-testid="new-game-btn"
              onClick={onNewGame}
              className="rounded-lg border border-[#f5dfc0]/45 bg-[#241b15]/85 px-4 py-3 text-xs font-semibold text-[#fff2df] transition-colors hover:bg-[#32251d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff2df]"
            >
              New Game
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSettings}
            className="rounded-lg border border-[#f5dfc0]/45 bg-[#241b15]/85 px-4 py-3 text-xs font-semibold text-[#fff2df] transition-colors hover:bg-[#32251d]"
          >
            Settings
          </button>
        </div>
      </div>

      <div className="text-xs font-medium tracking-wide text-[#f7ead8] hud-text-shadow">
        WASD Move · Drag Look · Space Hop · E Interact · B Store · J Journal · Esc Pause
      </div>
    </div>
  );
}
