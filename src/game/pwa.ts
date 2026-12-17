/**
 * Installable app (PWA): registers the offline service worker built by
 * tools/serviceWorker.ts and keeps the browser's install prompt for the
 * "Install app" button. The game keeps working the same in a normal tab.
 */

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((fn) => fn());

/** Running as an installed app (its own window, or home-screen on iOS). */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    nav.standalone === true ||
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    false
  );
}

/** iPhone / iPad: no install prompt, the player uses Share → Add to Home Screen. */
export function isIos(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac with touch.
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

export function canPromptInstall(): boolean {
  return deferredPrompt !== null;
}

export function onInstallAvailabilityChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Opens the browser's install dialog. Resolves true if the player accepted. */
export async function promptInstall(): Promise<boolean> {
  const ev = deferredPrompt;
  if (!ev) return false;
  deferredPrompt = null;
  notify();
  await ev.prompt();
  const choice = await ev.userChoice;
  return choice.outcome === 'accepted';
}

const offlineListeners = new Set<() => void>();

/** Runs the first time the game has been fully cached, so the player knows it now works offline. */
export function onOfflineReady(fn: () => void): () => void {
  offlineListeners.add(fn);
  return () => offlineListeners.delete(fn);
}

/** Call once at start-up, before React renders, so the install prompt is not missed. */
export function setupPwa(): void {
  if (typeof window === 'undefined') return;

  window.addEventListener('beforeinstallprompt', (e) => {
    // Keep it for our own button instead of the browser's mini bar.
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });

  // Only the production build has sw.js; in dev it would cache stale modules.
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const firstInstall = !navigator.serviceWorker.controller;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .then((reg) => {
        const worker = reg.installing;
        if (!worker || !firstInstall) return;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'activated') offlineListeners.forEach((fn) => fn());
        });
      })
      .catch(() => {
        // No offline cache (private mode, file://): the game still runs online.
      });
  });
}
