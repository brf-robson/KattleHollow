/**
 * Touch controls: shared state between the on-screen joystick (React) and the
 * game loop (GameCanvas), plus the pure maths behind them.
 */

export type TouchControlsMode = 'auto' | 'on' | 'off';

export interface TouchMoveState {
  /** -1 (left) .. 1 (right) */
  x: number;
  /** -1 (back) .. 1 (forward) */
  z: number;
  /** 0..1, how far the stick is pushed */
  magnitude: number;
  /** Set by the hop button, consumed by the game loop. */
  jumpRequested: boolean;
}

/** One shared instance; the joystick writes, the game loop reads. */
export const touchMove: TouchMoveState = {
  x: 0,
  z: 0,
  magnitude: 0,
  jumpRequested: false,
};

export function resetTouchMove(): void {
  touchMove.x = 0;
  touchMove.z = 0;
  touchMove.magnitude = 0;
  touchMove.jumpRequested = false;
}

/** Fraction of the stick radius that counts as "not pushed". */
export const JOYSTICK_DEADZONE = 0.18;
/** Pushed further than this, the herbalist jogs instead of walking. */
export const JOYSTICK_JOG_THRESHOLD = 0.9;

/**
 * Turns a finger offset from the stick centre (screen pixels, y down) into a
 * movement vector. The knob is clamped to the radius, the deadzone is removed
 * and the remaining range rescaled to 0..1, so small pushes walk slowly.
 */
export function joystickVector(
  dx: number,
  dy: number,
  radius: number,
  deadzone = JOYSTICK_DEADZONE,
): { x: number; z: number; magnitude: number; knobX: number; knobY: number } {
  const dist = Math.hypot(dx, dy);
  if (radius <= 0 || dist === 0) return { x: 0, z: 0, magnitude: 0, knobX: 0, knobY: 0 };
  const clamped = Math.min(dist, radius);
  const knobX = (dx / dist) * clamped;
  const knobY = (dy / dist) * clamped;
  const raw = clamped / radius;
  if (raw <= deadzone) return { x: 0, z: 0, magnitude: 0, knobX, knobY };
  const magnitude = Math.min(1, (raw - deadzone) / (1 - deadzone));
  return { x: (dx / dist) * magnitude, z: (-dy / dist) * magnitude, magnitude, knobX, knobY };
}

/** Walking speed for a stick push: slow creep up to walk, full push jogs. */
export function touchMoveSpeed(magnitude: number, walk: number, jog: number): number {
  if (magnitude <= 0) return 0;
  if (magnitude >= JOYSTICK_JOG_THRESHOLD) return jog;
  return walk * (0.35 + 0.65 * Math.min(1, magnitude / JOYSTICK_JOG_THRESHOLD));
}

/** Camera distance after a pinch, from the change in distance between two fingers. */
export function pinchZoom(camDist: number, prevSpan: number, span: number, min: number, max: number): number {
  if (prevSpan <= 0 || span <= 0) return camDist;
  const next = camDist * (prevSpan / span);
  return Math.min(max, Math.max(min, next));
}

/** Whether to show the on-screen controls. */
export function shouldShowTouchControls(mode: TouchControlsMode, touchDetected: boolean): boolean {
  if (mode === 'on') return true;
  if (mode === 'off') return false;
  return touchDetected;
}
