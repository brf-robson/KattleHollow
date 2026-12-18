import { useEffect, useRef } from 'react';
import { Maximize, Minimize } from 'lucide-react';
import { TitleLockup } from './GameIcons';
import { FeedbackLink } from './FeedbackLink';
import { useFullscreen } from '../hooks/useFullscreen';
import { DICTIONARIES, LANGUAGES, useI18n } from '../i18n';
import type { CozyProgressState } from '../game/types';
import { SLOT_IDS, TEA_RECIPES } from '../game/cozyLoop';

interface TitleScreenProps {
  /** True when a saved game exists: the main button continues it. */
  hasProgress: boolean;
  progress: CozyProgressState;
  filledSpots: number;
  /** Hide the menu while another dialog (settings, confirm) is on top. */
  covered: boolean;
  onStart: () => void;
  onNewGame: () => void;
  onOpenSettings: () => void;
  /** Show the touch gestures instead of the keyboard keys. */
  touchMode: boolean;
  /** Show game controller buttons. */
  padMode?: boolean;
  /** The browser refused to open the feedback form in a new tab. */
  onFeedbackBlocked?: () => void;
}

const LANGUAGE_SHORT: Record<string, string> = { en: 'EN', 'pt-BR': 'PT' };

function Keycap({ children }: { children: string }) {
  return (
    <kbd className="inline-flex min-w-6 items-center justify-center rounded border border-[#f5dfc0]/35 bg-[#241b15]/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#ffe9c7]">
      {children}
    </kbd>
  );
}

export function TitleScreen({
  hasProgress,
  progress,
  filledSpots,
  covered,
  onStart,
  onNewGame,
  onOpenSettings,
  touchMode,
  padMode = false,
  onFeedbackBlocked,
}: TitleScreenProps) {
  const { t, lang, setLang } = useI18n();
  const primaryRef = useRef<HTMLButtonElement>(null);
  const fullscreen = useFullscreen();

  // Keyboard players land on the main button straight away.
  // When a dialog closes, it hands focus back to the button that opened it, so only
  // grab focus if nothing else on the page has it.
  useEffect(() => {
    if (covered) return;
    const active = document.activeElement;
    if (!active || active === document.body) primaryRef.current?.focus({ preventScroll: true });
  }, [covered]);

  const c = t.title.controls;
  const tc = t.title.touchControls;
  const controls: [string[], string][] = padMode
    ? [
        [['L'], c.move],
        [['R'], c.look],
        [['X'], c.hop],
        [['A'], c.interact],
        [['LB'], c.store],
        [['RB'], c.journal],
        [['R3'], c.recenter],
        [['D-pad ↑'], c.album],
        [['Y'], c.photo],
        [['Start'], c.pause],
      ]
    : touchMode
    ? [
        [[tc.stick], c.move],
        [[tc.drag], c.look],
        [[tc.pinch], tc.zoom],
        [['↑'], c.hop],
        [[tc.hand], c.interact],
      ]
    : [
        [['W', 'A', 'S', 'D'], c.move],
        [['Shift'], c.jog],
        [[t.title.drag], c.look],
        [['V'], c.recenter],
        [[t.title.space], c.hop],
        [['E'], c.interact],
        [['B'], c.store],
        [['J'], c.journal],
        [['L'], c.album],
        [['T'], c.track],
        [['H'], c.hideHud],
        [['C'], c.photo],
        [['Esc'], c.pause],
      ];

  const secondaryButton =
    'w-full rounded-lg border border-[#f5dfc0]/35 bg-[#241b15]/80 px-5 py-2.5 text-left text-sm font-semibold text-[#fff2df] transition-colors hover:border-[#f5dfc0]/60 hover:bg-[#32251d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff2df]';

  return (
    <div
      className="title-screen fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto p-6 pointer-events-none safe-inset md:p-12 short:p-4"
      style={{
        background:
          'linear-gradient(90deg, rgba(24, 17, 12, 0.82) 0%, rgba(24, 17, 12, 0.5) 34%, rgba(24, 17, 12, 0) 62%), linear-gradient(0deg, rgba(24, 17, 12, 0.55) 0%, rgba(24, 17, 12, 0) 28%)',
      }}
    >
      {/* Feedback link, full screen and language quick switch */}
      <div className="title-fade absolute right-6 top-6 flex items-center gap-2 pointer-events-auto md:right-10 md:top-8 short:right-4 short:top-4">
        <FeedbackLink
          compact
          testId="title-feedback"
          onBlocked={onFeedbackBlocked}
          className="h-9 justify-center rounded-lg border border-[#f5dfc0]/25 bg-[#19120e]/75 px-2.5 text-xs font-medium text-[#ffe9c7] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-[#fff2df]"
        />
        {fullscreen.supported && (
          <button
            type="button"
            data-testid="title-fullscreen-btn"
            aria-label={fullscreen.active ? t.hud.exitFullscreen : t.hud.fullscreen}
            title={fullscreen.active ? t.hud.exitFullscreen : t.hud.fullscreen}
            aria-pressed={fullscreen.active}
            onClick={() => void fullscreen.toggle()}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#f5dfc0]/25 bg-[#19120e]/75 text-[#ffe9c7] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-[#fff2df]"
          >
            {fullscreen.active ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </button>
        )}
        <div
          className="flex items-center gap-1 rounded-lg border border-[#f5dfc0]/25 bg-[#19120e]/75 p-1"
          role="group"
          aria-label={t.title.languageLabel}
        >
          {LANGUAGES.map((code) => (
            <button
              key={code}
              type="button"
              lang={code}
              title={DICTIONARIES[code].languageName}
              aria-label={DICTIONARIES[code].languageName}
              aria-pressed={lang === code}
              onClick={() => setLang(code)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-bold tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-[#fff2df] ${
                lang === code ? 'bg-[#e6a845] text-[#1a110b]' : 'text-[#cbb8a3] hover:text-white'
              }`}
            >
              {LANGUAGE_SHORT[code] ?? code}
            </button>
          ))}
        </div>
      </div>

      <div className="my-auto w-full max-w-sm space-y-7 pointer-events-auto short:space-y-3">
        <div className="title-rise">
          <TitleLockup />
        </div>

        <p className="title-rise title-delay-1 max-w-xs text-sm leading-relaxed text-[#fff2df] hud-text-shadow short:hidden">
          {t.title.tagline}
        </p>

        <nav className="title-rise title-delay-2 flex max-w-xs flex-col gap-2.5">
          <button
            ref={primaryRef}
            type="button"
            data-start="true"
            onClick={onStart}
            className="group w-full rounded-lg bg-[#e6a845] px-5 py-3.5 short:py-2.5 text-left shadow-lg transition-all hover:bg-[#f2ba5e] hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff2df]"
          >
            <span className="flex items-center justify-between text-base font-bold text-[#1a110b]">
              {hasProgress ? t.title.continue : t.title.enter}
              <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">
                →
              </span>
            </span>
            {hasProgress && (
              <span className="mt-0.5 block text-[11px] font-medium text-[#3b2716]">
                {t.title.saveSummary(progress.brewedTeas.length, TEA_RECIPES.length, filledSpots, SLOT_IDS.length, progress.coins)}
              </span>
            )}
          </button>
          {hasProgress && (
            <button type="button" data-testid="new-game-btn" onClick={onNewGame} className={secondaryButton}>
              {t.title.newGame}
            </button>
          )}
          <button type="button" onClick={onOpenSettings} className={secondaryButton}>
            {t.title.settings}
          </button>
        </nav>
      </div>

      <div className="title-fade title-delay-3 flex flex-wrap items-end justify-between gap-4 short:hidden">
        <ul aria-label={t.title.controlsLabel} className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-medium text-[#f7ead8] hud-text-shadow">
          {controls.map(([keys, label]) => (
            <li key={label} className="flex items-center gap-1.5">
              <span className="flex gap-0.5">
                {keys.map((k) => (
                  <Keycap key={k}>{k}</Keycap>
                ))}
              </span>
              <span>{label}</span>
            </li>
          ))}
        </ul>
        <span className="font-mono text-[10px] text-[#f7ead8]/70 hud-text-shadow">v{__APP_VERSION__}</span>
      </div>
    </div>
  );
}
