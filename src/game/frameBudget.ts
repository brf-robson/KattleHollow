/**
 * Frame budget: how often the game draws a new picture. Phones get hot and
 * drain the battery when the GPU draws 60 (or 120) frames a second for a
 * cozy scene that barely needs 30, so the render loop skips frames to stay
 * under a cap that depends on what the player is doing. Pure logic, tested
 * without a GPU.
 */
import { DEFAULT_AUTO_QUALITY, type AutoQualityOptions } from './autoQuality';
import type { GamePhase } from './types';

export type BatterySaverMode = 'auto' | 'on' | 'off';

/** Auto turns battery saving on for phones and tablets. */
export function batterySaverActive(mode: BatterySaverMode, coarsePointer: boolean): boolean {
  if (mode === 'on') return true;
  if (mode === 'off') return false;
  return coarsePointer;
}

/** Sharpest render resolution (device pixel ratio) allowed while saving battery. */
export const SAVER_MAX_PIXEL_RATIO = 1;

/** Frames per second while playing: 30 when saving battery, 60 otherwise. */
export function playFpsCap(saver: boolean): number {
  return saver ? 30 : 60;
}

/**
 * Frames per second for the current screen. The pause menu and the title
 * screen show a slow scene behind the menu, so they need far fewer frames.
 */
export function frameCapFor(state: { saver: boolean; phase: GamePhase; modalOpen: boolean }): number {
  const play = playFpsCap(state.saver);
  if (state.phase === 'paused' || state.phase === 'gameover') return 15;
  if (state.phase === 'title' || state.modalOpen) return Math.min(play, 30);
  return play;
}

/**
 * Decides, at each display refresh, whether to draw a frame so that the frame
 * rate stays at or under the cap. Works for any screen rate (60, 90, 120 Hz):
 * a small tolerance keeps a 60 cap on a 60 Hz screen from dropping frames to
 * timing jitter.
 */
export class FrameLimiter {
  private next = -1;

  /** True when a frame should be drawn at `now` (ms) under `capFps`. */
  shouldDraw(now: number, capFps: number): boolean {
    if (!(capFps > 0)) return true;
    const interval = 1000 / capFps;
    if (this.next < 0) {
      this.next = now + interval;
      return true;
    }
    // A quarter frame early still counts: refresh times wobble by a few ms.
    if (now < this.next - interval * 0.25) return false;
    this.next += interval;
    // After a long stall (tab hidden, slow frame) start the rhythm again.
    if (this.next < now) this.next = now + interval;
    return true;
  }

  reset(): void {
    this.next = -1;
  }
}

/**
 * Automatic quality thresholds for a frame cap. The defaults are for 60 fps;
 * under a lower cap the game must only step down when it falls well below the
 * cap, and it cannot measure spare headroom, so it never steps up.
 */
export function autoQualityOptionsFor(capFps: number): AutoQualityOptions {
  if (capFps >= 60) return DEFAULT_AUTO_QUALITY;
  return {
    ...DEFAULT_AUTO_QUALITY,
    downFps: capFps * 0.75,
    upFps: Number.POSITIVE_INFINITY,
  };
}
