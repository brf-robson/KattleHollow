import { useCallback, useEffect, useState } from 'react';

type WebkitDocument = Document & {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};
type WebkitElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };

function fullscreenElement(): Element | null {
  const d = document as WebkitDocument;
  return d.fullscreenElement ?? d.webkitFullscreenElement ?? null;
}

/** True when the page already runs without browser bars (installed to the home screen). */
export function isStandaloneDisplay(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches === true;
}

/**
 * Fullscreen on and off for the whole page. `supported` is false where the
 * browser does not allow it (Safari on iPhone): the caller can explain the
 * Add to Home Screen route instead.
 */
export function useFullscreen() {
  const d = typeof document !== 'undefined' ? (document as WebkitDocument) : null;
  const supported = !!d && (d.fullscreenEnabled === true || d.webkitFullscreenEnabled === true);
  const [active, setActive] = useState(() => (d ? fullscreenElement() !== null : false));

  useEffect(() => {
    const onChange = () => setActive(fullscreenElement() !== null);
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange);
    };
  }, []);

  const toggle = useCallback(async () => {
    const doc = document as WebkitDocument;
    try {
      if (fullscreenElement()) {
        await (doc.exitFullscreen ? doc.exitFullscreen() : doc.webkitExitFullscreen?.());
      } else {
        const el = document.documentElement as WebkitElement;
        await (el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen?.());
      }
    } catch {
      // Refused (no user gesture, or blocked by the browser): nothing to undo.
    }
  }, []);

  return { supported, active, toggle };
}
