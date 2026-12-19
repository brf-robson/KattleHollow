/**
 * Lightweight frame statistics, shared between the render loop and the HUD.
 * The loop writes once per frame; readers poll a few times per second.
 */
export interface PerfSnapshot {
  /** Frames per second, averaged over the last half second. */
  fps: number;
  /** Average frame time in milliseconds over the same window. */
  frameMs: number;
  /** Draw calls of the last frame, all passes (shadows and bloom included). */
  drawCalls: number;
  /** Triangles of the last frame, all passes. */
  triangles: number;
  /** Geometries and textures held by the GPU. */
  geometries: number;
  textures: number;
  /** Milliseconds from page start until the first rendered frame. */
  firstFrameMs: number;
}

export function createPerfSnapshot(): PerfSnapshot {
  return { fps: 0, frameMs: 0, drawCalls: 0, triangles: 0, geometries: 0, textures: 0, firstFrameMs: 0 };
}

/**
 * Rolling FPS meter. Call `frame(now)` every frame; it returns true when
 * the averaged values were refreshed.
 */
export class FpsMeter {
  private windowStart = -1;
  private frames = 0;
  fps = 0;
  frameMs = 0;
  /** Seconds covered by the last refresh. */
  windowSec = 0;

  constructor(private readonly windowMs = 500) {}

  /** Start a fresh window (after the frame cap changes). */
  reset(): void {
    this.windowStart = -1;
    this.frames = 0;
  }

  frame(now: number): boolean {
    if (this.windowStart < 0) {
      this.windowStart = now;
      return false;
    }
    this.frames++;
    const elapsed = now - this.windowStart;
    if (elapsed < this.windowMs) return false;
    this.fps = (this.frames * 1000) / elapsed;
    this.frameMs = elapsed / this.frames;
    this.windowSec = elapsed / 1000;
    this.frames = 0;
    this.windowStart = now;
    return true;
  }
}

/** Global snapshot so the HUD, tests and the browser console can read it. */
export const perfStats: PerfSnapshot = createPerfSnapshot();

declare global {
  interface Window {
    __kattlehollowPerf?: PerfSnapshot;
  }
}

if (typeof window !== 'undefined') {
  window.__kattlehollowPerf = perfStats;
}
