/**
 * Gamepad support: shared analog state between the polling hook (React side)
 * and the game loop (GameCanvas), plus the pure maths behind it.
 *
 * Uses the browser's "standard" button layout (Xbox naming: A at the bottom,
 * B on the right). PlayStation and Switch pads report the same positions.
 */

/** Standard-mapping button indices. */
export const PAD = {
  A: 0,
  B: 1,
  X: 2,
  Y: 3,
  LB: 4,
  RB: 5,
  LT: 6,
  RT: 7,
  BACK: 8,
  START: 9,
  L3: 10,
  R3: 11,
  UP: 12,
  DOWN: 13,
  LEFT: 14,
  RIGHT: 15,
} as const;

export interface PadAnalogState {
  /** Left stick: -1 (left) .. 1 (right) */
  moveX: number;
  /** Left stick: -1 (back) .. 1 (forward) */
  moveZ: number;
  /** 0..1, how far the left stick is pushed */
  moveMagnitude: number;
  /** Right stick after the deadzone, -1..1 (y down is positive, like the screen). */
  lookX: number;
  lookY: number;
  /** Triggers: positive zooms out (LT), negative zooms in (RT). */
  zoom: number;
  /** Set when hop is pressed, consumed by the game loop. */
  jumpRequested: boolean;
  /** Hop still held (a short tap makes a smaller hop, like the space bar). */
  jumpHeld: boolean;
}

export const padAnalog: PadAnalogState = {
  moveX: 0,
  moveZ: 0,
  moveMagnitude: 0,
  lookX: 0,
  lookY: 0,
  zoom: 0,
  jumpRequested: false,
  jumpHeld: false,
};

export function resetPadAnalog(): void {
  padAnalog.moveX = 0;
  padAnalog.moveZ = 0;
  padAnalog.moveMagnitude = 0;
  padAnalog.lookX = 0;
  padAnalog.lookY = 0;
  padAnalog.zoom = 0;
  padAnalog.jumpRequested = false;
  padAnalog.jumpHeld = false;
}

/** Stick travel ignored around the centre (worn sticks drift a little). */
export const STICK_DEADZONE = 0.2;

/**
 * Radial deadzone: the stick reads 0 inside the deadzone and the rest of the
 * range is rescaled to 0..1, keeping the direction. y is returned flipped so
 * that pushing up means forward (+z).
 */
export function stickVector(
  x: number,
  y: number,
  deadzone = STICK_DEADZONE,
): { x: number; z: number; magnitude: number } {
  const dist = Math.hypot(x, y);
  if (!Number.isFinite(dist) || dist <= deadzone) return { x: 0, z: 0, magnitude: 0 };
  const magnitude = Math.min(1, (Math.min(dist, 1) - deadzone) / (1 - deadzone));
  return { x: (x / dist) * magnitude, z: (-y / dist) * magnitude, magnitude };
}

/** Same deadzone, for the camera stick, in screen orientation (y down). */
export function lookVector(x: number, y: number, deadzone = STICK_DEADZONE): { x: number; y: number } {
  const v = stickVector(x, y, deadzone);
  // A gentle curve: small pushes turn slowly for fine aiming, a full push turns fast.
  const curve = v.magnitude * v.magnitude;
  if (v.magnitude === 0) return { x: 0, y: 0 };
  return { x: (v.x / v.magnitude) * curve, y: (-v.z / v.magnitude) * curve };
}

/** Radians per second the camera turns at full right-stick push (before sensitivity). */
export const PAD_LOOK_YAW_SPEED = 2.6;
export const PAD_LOOK_PITCH_SPEED = 1.5;

export type NavDirection = 'up' | 'down' | 'left' | 'right';

/** Direction for menu navigation from the d-pad or a firmly pushed left stick. */
export function navDirection(
  buttons: readonly boolean[],
  stickX: number,
  stickY: number,
  threshold = 0.6,
): NavDirection | null {
  if (buttons[PAD.UP]) return 'up';
  if (buttons[PAD.DOWN]) return 'down';
  if (buttons[PAD.LEFT]) return 'left';
  if (buttons[PAD.RIGHT]) return 'right';
  if (Math.abs(stickX) < threshold && Math.abs(stickY) < threshold) return null;
  if (Math.abs(stickX) > Math.abs(stickY)) return stickX > 0 ? 'right' : 'left';
  return stickY > 0 ? 'down' : 'up';
}

/** First repeat after holding a direction, then every REPEAT seconds. */
export const NAV_REPEAT_DELAY = 0.38;
export const NAV_REPEAT = 0.14;

/**
 * Held-direction auto repeat. Returns whether to move now, and the timer to
 * keep for the next frame.
 */
export function navRepeat(
  dir: NavDirection | null,
  prevDir: NavDirection | null,
  timer: number,
  dt: number,
): { fire: boolean; timer: number } {
  if (!dir) return { fire: false, timer: 0 };
  if (dir !== prevDir) return { fire: true, timer: NAV_REPEAT_DELAY };
  const next = timer - dt;
  if (next <= 0) return { fire: true, timer: NAV_REPEAT };
  return { fire: false, timer: next };
}

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Spatial navigation: the index of the best candidate in a direction from the
 * current element, or -1. Candidates must lie on that side of the current
 * element's centre; distance across the direction counts double, so moving
 * "down" prefers the item right below over one far to the side.
 */
export function pickInDirection(from: Rect, candidates: readonly Rect[], dir: NavDirection): number {
  const fx = from.left + from.width / 2;
  const fy = from.top + from.height / 2;
  let best = -1;
  let bestScore = Infinity;
  candidates.forEach((r, i) => {
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const dx = cx - fx;
    const dy = cy - fy;
    let along: number;
    let across: number;
    switch (dir) {
      case 'up':
        along = -dy;
        across = Math.abs(dx);
        break;
      case 'down':
        along = dy;
        across = Math.abs(dx);
        break;
      case 'left':
        along = -dx;
        across = Math.abs(dy);
        break;
      case 'right':
        along = dx;
        across = Math.abs(dy);
        break;
    }
    if (along <= 1) return;
    const score = along + across * 2;
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
}
