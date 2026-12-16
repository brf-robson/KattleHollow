/**
 * Automatic graphics quality: watches the frame rate while playing and steps
 * the quality tier down when the game stutters, or up once when there is
 * plenty of headroom. Pure logic, so it can be tested without a GPU.
 */
export type QualityTier = 'low' | 'medium' | 'high';

const TIERS: QualityTier[] = ['low', 'medium', 'high'];

export interface AutoQualityOptions {
  /** Step down when the average FPS falls below this. */
  downFps: number;
  /** Step up when the average FPS stays at or above this... */
  upFps: number;
  /** ...for this many seconds in a row. */
  upHoldSec: number;
  /** Seconds to ignore after start or a change, while shaders compile and the frame rate settles. */
  settleSec: number;
  /** Seconds of samples averaged for the decision to go down. */
  averageSec: number;
}

export const DEFAULT_AUTO_QUALITY: AutoQualityOptions = {
  downFps: 45,
  upFps: 57,
  upHoldSec: 12,
  settleSec: 3,
  averageSec: 3,
};

export class AutoQualityController {
  tier: QualityTier;
  private settle: number;
  private samples: { fps: number; sec: number }[] = [];
  private goodSec = 0;
  /** A tier we had to leave for being too slow is never tried again this session. */
  private tooSlow = new Set<QualityTier>();

  constructor(
    initial: QualityTier,
    private readonly opts: AutoQualityOptions = DEFAULT_AUTO_QUALITY,
  ) {
    this.tier = initial;
    this.settle = opts.settleSec;
  }

  /**
   * Feed one FPS reading that covers `sec` seconds of play.
   * Returns the new tier when it changes, otherwise null.
   */
  sample(fps: number, sec: number): QualityTier | null {
    if (!(fps > 0) || !(sec > 0)) return null;
    if (this.settle > 0) {
      this.settle -= sec;
      return null;
    }

    this.samples.push({ fps, sec });
    let total = 0;
    for (let i = this.samples.length - 1; i >= 0; i--) {
      total += this.samples[i].sec;
      if (total >= this.opts.averageSec) {
        this.samples.splice(0, i);
        break;
      }
    }
    const span = this.samples.reduce((a, s) => a + s.sec, 0);
    const avg = this.samples.reduce((a, s) => a + s.fps * s.sec, 0) / span;

    const index = TIERS.indexOf(this.tier);
    if (span >= this.opts.averageSec && avg < this.opts.downFps && index > 0) {
      this.tooSlow.add(this.tier);
      return this.change(TIERS[index - 1]);
    }

    this.goodSec = fps >= this.opts.upFps ? this.goodSec + sec : 0;
    const up = TIERS[index + 1];
    if (up && !this.tooSlow.has(up) && this.goodSec >= this.opts.upHoldSec) {
      return this.change(up);
    }
    return null;
  }

  private change(next: QualityTier): QualityTier {
    this.tier = next;
    this.samples = [];
    this.goodSec = 0;
    this.settle = this.opts.settleSec;
    return next;
  }
}

/**
 * Starting tier before any measurement: low on phones, tablets and weak
 * machines, medium elsewhere. The controller can move up from there.
 */
export function initialAutoTier(env: {
  coarsePointer: boolean;
  cores: number | undefined;
  memoryGb: number | undefined;
}): QualityTier {
  if (env.coarsePointer) return 'low';
  if ((env.cores ?? 8) <= 2 || (env.memoryGb ?? 8) <= 2) return 'low';
  return 'medium';
}
