import { useEffect, useRef, useState } from 'react';
import {
  PAD,
  lookVector,
  navDirection,
  navRepeat,
  padAnalog,
  pickInDirection,
  resetPadAnalog,
  stickVector,
  type NavDirection,
} from '../game/gamepadInput';
import { FOCUSABLE, topModal } from './useModalFocus';

/**
 * What the pad should do right now:
 * - play: walk, look, interact, open store/journal/photo, pause;
 * - photo: move the photo camera, A takes the picture, B leaves;
 * - title: the title menu (d-pad moves focus, A presses).
 * Any open dialog switches to menu navigation on its own.
 */
export type PadContext = 'play' | 'photo' | 'title' | 'none';

export interface GamepadActions {
  context: () => PadContext;
  relaxing: () => boolean;
  onCapturePhoto: () => void;
}

/** Sends the same key the keyboard would, so pad and keyboard share one code path. */
function sendKey(code: string, type: 'keydown' | 'keyup' = 'keydown'): void {
  const key = code === 'Escape' ? 'Escape' : code === 'Space' ? ' ' : code === 'Enter' ? 'Enter' : code.replace(/^Key/, '').toLowerCase();
  window.dispatchEvent(new KeyboardEvent(type, { code, key, bubbles: true, cancelable: true }));
}

function visibleFocusables(scope: ParentNode): HTMLElement[] {
  return Array.from(scope.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => {
    if (el.closest('[aria-hidden="true"], [inert]')) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
}

function focusEl(el: HTMLElement): void {
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

const canScroll = (el: Element): el is HTMLElement => {
  if (!(el instanceof HTMLElement) || el.scrollHeight <= el.clientHeight + 1) return false;
  const oy = getComputedStyle(el).overflowY;
  return oy === 'auto' || oy === 'scroll';
};

/**
 * The list that scrolls in the open dialog: the one around the focused
 * control, otherwise the first one in the dialog that has more to show.
 */
export function scrollAreaOf(scope: ParentNode): HTMLElement | null {
  for (let el = document.activeElement; el && scope.contains(el); el = el.parentElement) {
    if (canScroll(el)) return el;
  }
  if (canScroll(scope as Element)) return scope as HTMLElement;
  return Array.from(scope.querySelectorAll('*')).find(canScroll) ?? null;
}

/** Pixels one d-pad press scrolls when there is no control further that way. */
const NAV_SCROLL_STEP = 120;
/** Pixels per second the right stick scrolls a list at full tilt. */
const STICK_SCROLL_SPEED = 900;

/**
 * Moves focus to the nearest control in a direction inside the open dialog (or
 * the page). When there is none that way (rows with no button, like journal
 * tasks still in progress, or the album), up and down scroll the list instead.
 */
function moveFocus(scope: ParentNode, dir: NavDirection): void {
  const items = visibleFocusables(scope);
  const active = document.activeElement as HTMLElement | null;
  if (items.length > 0 && (!active || !items.includes(active))) {
    focusEl(items[0]);
    return;
  }
  const others = items.filter((el) => el !== active);
  const idx = active
    ? pickInDirection(active.getBoundingClientRect(), others.map((el) => el.getBoundingClientRect()), dir)
    : -1;
  if (idx >= 0) {
    const area = scrollAreaOf(scope);
    const next = others[idx];
    // A control far below the fold: scroll a step towards it, not a jump past the rows between.
    if (area && area.contains(next) && (dir === 'up' || dir === 'down')) {
      const box = area.getBoundingClientRect();
      const r = next.getBoundingClientRect();
      const beyond = dir === 'down' ? r.bottom - box.bottom : box.top - r.top;
      if (beyond > NAV_SCROLL_STEP * 1.5) {
        area.scrollBy({ top: dir === 'down' ? NAV_SCROLL_STEP : -NAV_SCROLL_STEP });
        return;
      }
    }
    focusEl(next);
    return;
  }
  if (dir === 'up' || dir === 'down') {
    scrollAreaOf(scope)?.scrollBy({ top: dir === 'down' ? NAV_SCROLL_STEP : -NAV_SCROLL_STEP });
  }
}

function adjustRange(el: HTMLInputElement, dir: 'left' | 'right'): void {
  if (dir === 'right') el.stepUp();
  else el.stepDown();
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

/**
 * Polls connected gamepads every frame and turns them into game input:
 * analog sticks go to `padAnalog` (read by the game loop), buttons become the
 * same key presses the keyboard sends, and inside menus the d-pad moves focus.
 *
 * Returns true while the pad is the last thing the player used, so the HUD
 * can show pad buttons instead of keys.
 */
export function useGamepad(actions: GamepadActions): boolean {
  const actionsRef = useRef(actions);
  actionsRef.current = actions;
  const [padInUse, setPadInUse] = useState(false);
  const padInUseRef = useRef(false);

  useEffect(() => {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;

    let raf = 0;
    let running = false;
    let prevButtons: boolean[] = [];
    let prevDir: NavDirection | null = null;
    let navTimer = 0;
    let last = performance.now();
    /** Keys sent as "held" (hop) so the key-up follows the button release. */
    let hopHeld = false;

    const markPad = (on: boolean) => {
      if (padInUseRef.current === on) return;
      padInUseRef.current = on;
      document.body.dataset.input = on ? 'pad' : '';
      setPadInUse(on);
    };

    const readPad = (): Gamepad | null => {
      const pads = navigator.getGamepads?.() ?? [];
      // The most recently used connected pad wins.
      let best: Gamepad | null = null;
      for (const p of pads) {
        if (p && p.connected && (!best || p.timestamp > best.timestamp)) best = p;
      }
      return best;
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const pad = readPad();
      if (!pad) {
        resetPadAnalog();
        prevButtons = [];
        return;
      }

      const buttons = pad.buttons.map((b) => b.pressed || b.value > 0.5);
      const pressed = (i: number) => !!buttons[i] && !prevButtons[i];
      const released = (i: number) => !buttons[i] && !!prevButtons[i];
      const [lx = 0, ly = 0, rx = 0, ry = 0] = pad.axes;
      const move = stickVector(lx, ly);
      const look = lookVector(rx, ry);
      const lt = pad.buttons[PAD.LT]?.value ?? 0;
      const rt = pad.buttons[PAD.RT]?.value ?? 0;
      const anyActivity =
        buttons.some(Boolean) || move.magnitude > 0 || look.x !== 0 || look.y !== 0;
      if (anyActivity) markPad(true);

      const a = actionsRef.current;
      const modal = topModal();
      const ctx = a.context();
      const menuScope: ParentNode | null = modal ?? (ctx === 'title' ? document.body : null);

      if (menuScope) {
        resetPadAnalog();
        if (hopHeld) {
          sendKey('Space', 'keyup');
          hopHeld = false;
        }
        // The right stick scrolls the dialog's list, like a mouse wheel.
        if (Math.abs(ry) > 0.25) {
          scrollAreaOf(menuScope)?.scrollBy({ top: ry * STICK_SCROLL_SPEED * dt });
        }
        const dir = navDirection(buttons, lx, ly);
        const rep = navRepeat(dir, prevDir, navTimer, dt);
        navTimer = rep.timer;
        prevDir = dir;
        if (rep.fire && dir) {
          const active = document.activeElement;
          if (
            active instanceof HTMLInputElement &&
            active.type === 'range' &&
            (dir === 'left' || dir === 'right') &&
            menuScope.contains(active)
          ) {
            adjustRange(active, dir);
          } else {
            moveFocus(menuScope, dir);
          }
        }
        if (pressed(PAD.A)) {
          const active = document.activeElement as HTMLElement | null;
          if (active && active !== document.body && menuScope.contains(active) && active.matches(FOCUSABLE)) {
            active.click();
          } else if (!modal && ctx === 'title') {
            sendKey('Enter');
          } else {
            const first = visibleFocusables(menuScope)[0];
            if (first) focusEl(first);
          }
        }
        if (pressed(PAD.B)) sendKey('Escape');
        if (pressed(PAD.START)) sendKey(modal ? 'Escape' : 'Enter');
        // Bumpers flip between the tabs of a dialog (settings, store, kettle...).
        if (pressed(PAD.LB) || pressed(PAD.RB)) cycleTabs(menuScope, pressed(PAD.RB) ? 1 : -1);
        // Triggers flip between the subcategory chips under the tabs (store, decor list).
        if (pressed(PAD.LT) || pressed(PAD.RT)) cycleSubtabs(menuScope, pressed(PAD.RT) ? 1 : -1);
        // X brews the last tea again at the kettle (R on the keyboard).
        if (pressed(PAD.X)) {
          sendKey('KeyR');
          sendKey('KeyR', 'keyup');
        }
        // Y is the row's second action: sell 5 at the store (Shift + Enter on the keyboard).
        if (pressed(PAD.Y)) {
          const active = document.activeElement as HTMLElement | null;
          const alt = active?.closest<HTMLElement>('[data-pad-row]')?.querySelector<HTMLElement>('[data-pad-y]');
          if (alt && !(alt as HTMLButtonElement).disabled) alt.click();
        }
      } else if (ctx === 'play' || ctx === 'photo') {
        prevDir = null;
        padAnalog.moveX = move.x;
        padAnalog.moveZ = move.z;
        padAnalog.moveMagnitude = move.magnitude;
        padAnalog.lookX = look.x;
        padAnalog.lookY = look.y;
        padAnalog.zoom = lt > 0.1 || rt > 0.1 ? lt - rt : 0;

        if (ctx === 'photo') {
          if (pressed(PAD.A)) a.onCapturePhoto();
          if (pressed(PAD.B) || pressed(PAD.Y) || pressed(PAD.START)) sendKey('Escape');
          if (pressed(PAD.X)) sendKey('KeyH');
        } else {
          if (pressed(PAD.A)) sendKey('KeyE');
          if (pressed(PAD.X)) {
            sendKey('Space');
            hopHeld = true;
          }
          if (released(PAD.X) && hopHeld) {
            sendKey('Space', 'keyup');
            hopHeld = false;
          }
          if (pressed(PAD.B) && a.relaxing()) sendKey('Escape');
          if (pressed(PAD.Y)) sendKey('KeyC');
          if (pressed(PAD.LB)) sendKey('KeyB');
          if (pressed(PAD.RB) || pressed(PAD.BACK)) sendKey('KeyJ');
          if (pressed(PAD.START)) sendKey('Escape');
          // Phase 4.5: D-pad shortcuts and the right stick click
          if (pressed(PAD.UP)) sendKey('KeyL');
          if (pressed(PAD.DOWN)) sendKey('KeyH');
          if (pressed(PAD.LEFT) || pressed(PAD.RIGHT)) sendKey('KeyT');
          if (pressed(PAD.R3)) {
            sendKey('KeyV');
            sendKey('KeyV', 'keyup');
          }
        }
      } else {
        resetPadAnalog();
      }

      prevButtons = buttons;
    };

    const start = () => {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const stop = () => {
      const anyLeft = Array.from(navigator.getGamepads?.() ?? []).some((p) => p && p.connected);
      if (anyLeft) return;
      running = false;
      cancelAnimationFrame(raf);
      resetPadAnalog();
      markPad(false);
    };

    // Keyboard, mouse or touch take the HUD back from the pad (our own
    // synthetic key presses are untrusted and do not count).
    const onOtherInput = (e: Event) => {
      if (e.isTrusted) markPad(false);
    };

    window.addEventListener('gamepadconnected', start);
    window.addEventListener('gamepaddisconnected', stop);
    window.addEventListener('keydown', onOtherInput, true);
    window.addEventListener('pointerdown', onOtherInput, true);
    // A pad already connected before the page loaded.
    if (Array.from(navigator.getGamepads?.() ?? []).some((p) => p && p.connected)) start();

    return () => {
      cancelAnimationFrame(raf);
      running = false;
      resetPadAnalog();
      window.removeEventListener('gamepadconnected', start);
      window.removeEventListener('gamepaddisconnected', stop);
      window.removeEventListener('keydown', onOtherInput, true);
      window.removeEventListener('pointerdown', onOtherInput, true);
    };
  }, []);

  return padInUse;
}

/** Presses the next (or previous) tab button: buttons in a row that use aria-pressed. */
/** LT / RT: the next or previous chip of the dialog's subcategory row (CategoryChips). */
function cycleSubtabs(scope: ParentNode, step: 1 | -1): void {
  const chips = Array.from(scope.querySelectorAll<HTMLElement>('[data-subtabs] button[aria-pressed]'));
  if (chips.length < 2) return;
  const current = chips.findIndex((el) => el.getAttribute('aria-pressed') === 'true');
  const next = chips[(current + step + chips.length) % chips.length];
  next.click();
  focusEl(next);
}

function cycleTabs(scope: ParentNode, step: 1 | -1): void {
  const groups = new Map<Element, HTMLElement[]>();
  for (const el of Array.from(scope.querySelectorAll<HTMLElement>('button[aria-pressed], [role="tab"]'))) {
    const parent = el.parentElement;
    if (!parent) continue;
    const list = groups.get(parent) ?? [];
    list.push(el);
    groups.set(parent, list);
  }
  // Every dialog puts its tab bar first, before any other pressable group.
  const tabs = [...groups.values()].find((g) => g.length >= 2);
  if (!tabs) return;
  const current = tabs.findIndex((el) => el.getAttribute('aria-pressed') === 'true' || el.getAttribute('aria-selected') === 'true');
  const next = tabs[(current + step + tabs.length) % tabs.length];
  next.click();
  focusEl(next);
}
