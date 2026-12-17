/**
 * Mouse capture (Pointer Lock) for the play camera: a left click on the game hides
 * the cursor and the camera follows the mouse; Esc gives the cursor back.
 */

/** Some browsers report a huge jump right after locking; one event beyond this is ignored. */
export const MAX_LOCKED_STEP = 250;

export interface CaptureContext {
  enabled: boolean;
  pointerType: string;
  button: number;
  playing: boolean;
  modalOpen: boolean;
  photoActive: boolean;
}

/** Should this pointerdown on the canvas capture the mouse? */
export function shouldCaptureMouse(c: CaptureContext): boolean {
  return (
    c.enabled &&
    c.pointerType === 'mouse' &&
    c.button === 0 &&
    c.playing &&
    !c.modalOpen &&
    !c.photoActive
  );
}

/** Movement of one locked mouse event, with the odd spike dropped. */
export function lockedStep(movementX: number, movementY: number): { dx: number; dy: number } {
  if (!Number.isFinite(movementX) || !Number.isFinite(movementY)) return { dx: 0, dy: 0 };
  if (Math.abs(movementX) > MAX_LOCKED_STEP || Math.abs(movementY) > MAX_LOCKED_STEP) return { dx: 0, dy: 0 };
  return { dx: movementX, dy: movementY };
}

/** When the mouse was last freed (ms, performance.now()). */
let lastReleaseAt = -Infinity;

export function noteMouseReleased(now = performance.now()): void {
  lastReleaseAt = now;
}

/**
 * The Esc that frees the mouse must not also open the pause menu. Some browsers
 * still deliver that keydown, just before or after the lock ends.
 */
export function escapeFreesMouse(locked: boolean, now = performance.now()): boolean {
  return locked || now - lastReleaseAt < 300;
}

export function isMouseCaptured(el?: Element | null): boolean {
  if (typeof document === 'undefined') return false;
  const locked = document.pointerLockElement;
  return el ? locked === el : !!locked;
}

export function releaseMouse(): void {
  if (typeof document !== 'undefined' && document.pointerLockElement) document.exitPointerLock();
}

/** Ask for the lock; browsers refuse for about a second after Esc, which is fine. */
export function captureMouse(el: HTMLElement): void {
  try {
    const res = el.requestPointerLock() as unknown;
    if (res && typeof (res as Promise<void>).catch === 'function') (res as Promise<void>).catch(() => {});
  } catch {
    // not supported or refused
  }
}
