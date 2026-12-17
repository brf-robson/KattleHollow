import { Camera, Eye, EyeOff, User, UserX, X } from 'lucide-react';
import { useI18n } from '../i18n';
import { clockParts } from '../game/worldTime';
import type { PhotoModeState } from './GameCanvas';

interface PhotoModeOverlayProps {
  photo: PhotoModeState;
  /** Minute of the day on the game clock, shown when the slider is on "now". */
  clockMinute: number;
  touchMode: boolean;
  padMode?: boolean;
  uiHidden: boolean;
  flash: boolean;
  onChange: (next: PhotoModeState) => void;
  onToggleUi: () => void;
  onCapture: () => void;
  onExit: () => void;
}

/**
 * Photo mode controls: take a picture, scrub the time of day (view only, the
 * clock does not change), show or hide the character, hide these buttons.
 */
export function PhotoModeOverlay({
  photo,
  clockMinute,
  touchMode,
  padMode = false,
  uiHidden,
  flash,
  onChange,
  onToggleUi,
  onCapture,
  onExit,
}: PhotoModeOverlayProps) {
  const { t } = useI18n();
  const shown = photo.minuteOverride ?? clockMinute;
  const { hours, minutes } = clockParts(shown);
  const button =
    'flex h-10 items-center gap-2 rounded-lg border border-[#8e6e53]/40 bg-[#221914]/88 px-3 text-xs font-medium text-[#f7efe4] transition-colors hover:bg-[#32251d] short:h-8';

  return (
    <div className="fixed inset-0 z-20 pointer-events-none safe-inset" data-testid="photo-mode">
      <div
        className={`absolute inset-0 bg-white transition-opacity duration-300 ${flash ? 'opacity-70' : 'opacity-0'}`}
        aria-hidden="true"
      />
      {uiHidden ? (
        <button
          type="button"
          onClick={onToggleUi}
          aria-label={t.photo.showUi}
          className={`pointer-events-auto absolute right-3 top-3 ${button} opacity-60 hover:opacity-100`}
        >
          <Eye className="h-4 w-4" />
        </button>
      ) : (
        <>
          <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3 sm:p-5 short:p-2">
            <div className="rounded-lg border border-[#8e6e53]/40 bg-[#221914]/80 px-3 py-2 text-xs text-[#e9d9c6] short:py-1.5">
              <div className="font-semibold text-[#fff3e2]">{t.photo.title}</div>
              <div className="max-sm:hidden">{padMode ? t.photo.hintPad : touchMode ? t.photo.hintTouch : t.photo.hint}</div>
            </div>
            <div className="pointer-events-auto flex gap-2">
              <button type="button" onClick={onToggleUi} className={button} aria-label={t.photo.hideUi}>
                <EyeOff className="h-4 w-4" />
                <span className="max-sm:hidden">{t.photo.hideUi}</span>
              </button>
              <button type="button" onClick={onExit} className={button} data-testid="photo-exit">
                <X className="h-4 w-4" />
                {t.photo.exit}
              </button>
            </div>
          </div>

          <div
            className={`absolute left-1/2 flex w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-xl border border-[#8e6e53]/40 bg-[#221914]/85 p-2 pointer-events-auto ${
              touchMode ? 'bottom-40 landscape:bottom-4' : 'bottom-6'
            }`}
          >
            <label className="flex items-center gap-2 px-1 text-xs text-[#e9d9c6]">
              <span className="max-sm:hidden">{t.photo.time}</span>
              <input
                type="range"
                min={0}
                max={1439}
                step={5}
                value={Math.round(shown)}
                aria-label={t.photo.time}
                data-testid="photo-time"
                onChange={(e) => onChange({ ...photo, minuteOverride: Number(e.target.value) })}
                className="w-28 accent-[#e6a845] sm:w-40"
              />
              <span className="w-10 font-mono tabular-nums text-[#fff3e2]">
                {String(hours).padStart(2, '0')}:{String(minutes).padStart(2, '0')}
              </span>
            </label>
            <button
              type="button"
              disabled={photo.minuteOverride === null}
              onClick={() => onChange({ ...photo, minuteOverride: null })}
              className={`${button} disabled:opacity-40`}
            >
              {t.photo.timeLive}
            </button>
            <button
              type="button"
              aria-pressed={!photo.hidePlayer}
              aria-label={t.photo.character}
              title={t.photo.character}
              onClick={() => onChange({ ...photo, hidePlayer: !photo.hidePlayer })}
              className={button}
            >
              {photo.hidePlayer ? <UserX className="h-4 w-4" /> : <User className="h-4 w-4" />}
            </button>
            <button
              type="button"
              data-testid="photo-capture"
              onClick={onCapture}
              className="flex h-10 items-center gap-2 rounded-lg bg-[#e6a845] px-4 text-xs font-semibold text-[#1a110b] transition-colors hover:bg-[#f2ba5e] short:h-8"
            >
              <Camera className="h-4 w-4" />
              {t.photo.capture}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
