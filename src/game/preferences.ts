import type { TouchControlsMode } from './touchInput';
import type { TimeFlow } from './worldTime';
import type { BatterySaverMode } from './frameBudget';

/** Player preferences that are not part of the game save: audio and camera. */
export interface PlayerPreferences {
  /** 0..1 */
  masterVolume: number;
  /** 0..1, the woodland breeze bed */
  ambienceVolume: number;
  /** 0..1, footsteps, chimes, brewing, coins */
  effectsVolume: number;
  /** 0..1, the gentle generative music */
  musicVolume: number;
  /** Multiplier on mouse camera speed, 0.25..2 */
  cameraSensitivity: number;
  invertCameraX: boolean;
  invertCameraY: boolean;
  /** Mouse: a click on the game hides the cursor and the camera follows the mouse (Esc frees it). */
  mouseCapture: boolean;
  /** Player chose to hide the beginner tips. */
  tutorialHidden: boolean;
  /** Photo mode was opened once (its tip is no longer needed). */
  photoTried: boolean;
  /** The screen info panel is folded down to clock and coins (arrow button). */
  hudCollapsed: boolean;
  /** Small FPS / draw-call counter in the corner. */
  showFps: boolean;
  /** On-screen joystick and buttons: auto shows them on touch screens. */
  touchControls: TouchControlsMode;
  /** How fast the in-game clock runs. */
  timeFlow: TimeFlow;
  /** Fewer frames and pixels so phones stay cool: auto turns it on for touch screens. */
  batterySaver: BatterySaverMode;
}

export const DEFAULT_PREFERENCES: PlayerPreferences = {
  masterVolume: 0.8,
  ambienceVolume: 0.8,
  effectsVolume: 0.8,
  musicVolume: 0.55,
  cameraSensitivity: 1,
  invertCameraX: false,
  invertCameraY: false,
  mouseCapture: true,
  tutorialHidden: false,
  photoTried: false,
  hudCollapsed: false,
  showFps: false,
  touchControls: 'auto',
  timeFlow: 'normal',
  batterySaver: 'auto',
};

export const SENSITIVITY_MIN = 0.25;
export const SENSITIVITY_MAX = 2;

const PREFS_KEY = 'kattlehollow-preferences';

const clamp = (v: unknown, min: number, max: number, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
const bool = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);

/** Accepts anything (old or hand-edited storage) and returns valid preferences. */
export function sanitizePreferences(raw: unknown): PlayerPreferences {
  const d = DEFAULT_PREFERENCES;
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return { ...d };
  const r = raw as Record<string, unknown>;
  return {
    masterVolume: clamp(r.masterVolume, 0, 1, d.masterVolume),
    ambienceVolume: clamp(r.ambienceVolume, 0, 1, d.ambienceVolume),
    effectsVolume: clamp(r.effectsVolume, 0, 1, d.effectsVolume),
    musicVolume: clamp(r.musicVolume, 0, 1, d.musicVolume),
    cameraSensitivity: clamp(r.cameraSensitivity, SENSITIVITY_MIN, SENSITIVITY_MAX, d.cameraSensitivity),
    invertCameraX: bool(r.invertCameraX, d.invertCameraX),
    invertCameraY: bool(r.invertCameraY, d.invertCameraY),
    mouseCapture: bool(r.mouseCapture, d.mouseCapture),
    tutorialHidden: bool(r.tutorialHidden, d.tutorialHidden),
    photoTried: bool(r.photoTried, d.photoTried),
    hudCollapsed: bool(r.hudCollapsed, d.hudCollapsed),
    showFps: bool(r.showFps, d.showFps),
    touchControls:
      r.touchControls === 'on' || r.touchControls === 'off' || r.touchControls === 'auto'
        ? r.touchControls
        : d.touchControls,
    timeFlow: r.timeFlow === 'normal' || r.timeFlow === 'slow' || r.timeFlow === 'still' ? r.timeFlow : d.timeFlow,
    batterySaver:
      r.batterySaver === 'on' || r.batterySaver === 'off' || r.batterySaver === 'auto'
        ? r.batterySaver
        : d.batterySaver,
  };
}

export function loadPreferences(): PlayerPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return raw ? sanitizePreferences(JSON.parse(raw)) : { ...DEFAULT_PREFERENCES };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(prefs: PlayerPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // storage unavailable
  }
}

/** Camera change for a mouse drag of (dx, dy) pixels. */
export function dragToCameraDelta(
  dx: number,
  dy: number,
  prefs: Pick<PlayerPreferences, 'cameraSensitivity' | 'invertCameraX' | 'invertCameraY'>,
): { yaw: number; pitch: number } {
  const s = prefs.cameraSensitivity;
  return {
    yaw: -dx * 0.0055 * s * (prefs.invertCameraX ? -1 : 1),
    pitch: dy * 0.0045 * s * (prefs.invertCameraY ? -1 : 1),
  };
}
