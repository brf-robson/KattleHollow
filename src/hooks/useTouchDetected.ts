import { useEffect, useState } from 'react';

/**
 * True on touch screens. Starts from the media query (phones and tablets
 * report a coarse pointer) and follows what the player actually uses: a tap
 * turns it on, a mouse click turns it off (touch laptops, desktop emulators).
 */
export function useTouchDetected(): boolean {
  const [touch, setTouch] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(pointer: coarse)').matches;
  });

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') setTouch(true);
      else if (e.pointerType === 'mouse') setTouch(false);
    };
    window.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true });
    return () => window.removeEventListener('pointerdown', onPointerDown, { capture: true });
  }, []);

  return touch;
}
