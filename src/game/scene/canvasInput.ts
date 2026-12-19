import type { GamePhase } from '../types';
import type { PlayerPreferences } from '../preferences';
import type { CameraControls } from './cameraRig';
import {
  captureMouse,
  isMouseCaptured,
  lockedStep,
  noteMouseReleased,
  releaseMouse,
  shouldCaptureMouse,
} from '../pointerCapture';
import { resetTouchMove } from '../touchInput';
import { resetPadAnalog } from '../gamepadInput';

export interface CanvasInputDeps {
  canvas: HTMLCanvasElement;
  cam: CameraControls;
  phase: () => GamePhase;
  modalOpen: () => boolean;
  preferences: () => PlayerPreferences;
  photoActive: () => boolean;
  /** Called on the first touch or click, so sound can start. */
  onFirstGesture: () => void;
  /** Space pressed: buffer a hop. */
  onJumpPressed: () => void;
  /** Space let go early: a shorter hop. */
  onJumpReleased: () => void;
  /** V pressed: ease the camera behind the player (not indoors). */
  onRecenter: () => void;
  onMouseCaptureChange: (captured: boolean) => void;
  onResize: () => void;
}

/**
 * Keyboard, mouse, touch and wheel input on the game canvas. Movement keys
 * are read each frame from `keys`; camera turns and zoom go straight to the
 * camera controls. Call `dispose` to remove every listener.
 */
export function attachCanvasInput(d: CanvasInputDeps) {
  const keys = new Set<string>();
  let interactPressed = false;
  /** Pointers that went down on the canvas: one drags the camera, two pinch-zoom. */
  const pointers = new Map<number, { x: number; y: number }>();
  let pinchSpan = 0;
  let mouseCaptured = false;
  const canTurn = () => d.phase() === 'playing' && !d.modalOpen();

  const currentPinchSpan = () => {
    const [a, b] = [...pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'KeyE' || e.code === 'KeyF') interactPressed = true;
    if (e.code === 'Space') d.onJumpPressed();
    if (e.code === 'KeyV' && !d.modalOpen()) d.onRecenter();
  };

  const onKeyUp = (e: KeyboardEvent) => {
    keys.delete(e.code);
    if (e.code === 'Space') d.onJumpReleased();
  };

  const clear = () => {
    keys.clear();
    pointers.clear();
    resetTouchMove();
    resetPadAnalog();
  };

  const onPointerDown = (e: PointerEvent) => {
    if (!canTurn()) return;
    d.onFirstGesture();
    if (isMouseCaptured(d.canvas)) return;
    if (
      shouldCaptureMouse({
        enabled: d.preferences().mouseCapture,
        pointerType: e.pointerType,
        button: e.button,
        playing: true,
        modalOpen: false,
        photoActive: d.photoActive(),
      })
    ) {
      captureMouse(d.canvas);
      return;
    }
    if (pointers.size >= 2) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    pinchSpan = currentPinchSpan();
  };

  const onPointerMove = (e: PointerEvent) => {
    if (isMouseCaptured(d.canvas)) {
      if (!canTurn()) return;
      const step = lockedStep(e.movementX, e.movementY);
      d.cam.drag(step.dx, step.dy, d.preferences());
      return;
    }
    // Only fingers that started on the canvas move the camera, so the joystick
    // thumb never turns it.
    const last = pointers.get(e.pointerId);
    if (!last || !canTurn()) return;
    const dx = e.clientX - last.x;
    const dy = e.clientY - last.y;
    last.x = e.clientX;
    last.y = e.clientY;
    if (pointers.size >= 2) {
      const span = currentPinchSpan();
      d.cam.pinch(pinchSpan, span);
      pinchSpan = span;
      return;
    }
    // Fingers cover more pixels than a mouse for the same intent; soften them a little.
    const scale = e.pointerType === 'touch' ? 0.8 : 1;
    d.cam.drag(dx * scale, dy * scale, d.preferences());
  };

  const onPointerLockChange = () => {
    const now = isMouseCaptured(d.canvas);
    if (now === mouseCaptured) return;
    mouseCaptured = now;
    if (!now) noteMouseReleased();
    pointers.clear();
    d.onMouseCaptureChange(now);
  };

  const onPointerUp = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    pinchSpan = currentPinchSpan();
  };

  const onWheel = (e: WheelEvent) => {
    if (canTurn()) d.cam.wheel(e.deltaY);
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', clear);
  d.canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  d.canvas.addEventListener('wheel', onWheel, { passive: true });
  document.addEventListener('pointerlockchange', onPointerLockChange);
  window.addEventListener('resize', d.onResize);

  return {
    keys: keys as ReadonlySet<string>,
    /** True once after E or F was pressed. */
    takeInteract(): boolean {
      const pressed = interactPressed;
      interactPressed = false;
      return pressed;
    },
    /** Drops held keys and pointers (window lost focus, photo mode ended). */
    clear(): void {
      clear();
      interactPressed = false;
    },
    dispose(): void {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clear);
      document.removeEventListener('visibilitychange', clear);
      d.canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      d.canvas.removeEventListener('wheel', onWheel);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      releaseMouse();
      window.removeEventListener('resize', d.onResize);
    },
  };
}
