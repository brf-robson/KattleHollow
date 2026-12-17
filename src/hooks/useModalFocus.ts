import { useEffect, useRef, type RefObject } from 'react';

/** Open dialogs, innermost last: only the top one traps Tab. */
const stack: HTMLElement[] = [];

/** The dialog on top, if any is open (the gamepad moves focus inside it). */
export function topModal(): HTMLElement | null {
  return stack.length > 0 ? stack[stack.length - 1] : null;
}

export const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Keyboard focus handling for a modal dialog:
 * - moves focus into the dialog when it opens (the `initial` element, or the first focusable one);
 * - keeps Tab / Shift+Tab cycling inside the dialog;
 * - gives focus back to whatever had it before the dialog opened.
 */
export function useModalFocus<T extends HTMLElement = HTMLDivElement>(
  initial?: RefObject<HTMLElement | null>,
) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const previous = document.activeElement as HTMLElement | null;
    stack.push(root);

    const focusables = () =>
      Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement,
      );

    const target = initial?.current ?? focusables()[0] ?? root;
    if (target === root && !root.hasAttribute('tabindex')) root.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || stack[stack.length - 1] !== root) return;
      const items = focusables();
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (!active || !root.contains(active)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      stack.splice(stack.indexOf(root), 1);
      if (previous && previous.isConnected && typeof previous.focus === 'function') {
        previous.focus({ preventScroll: true });
      }
    };
    // Run once per mount: the dialog is mounted when it opens and unmounted when it closes.
  }, []);

  return ref;
}
