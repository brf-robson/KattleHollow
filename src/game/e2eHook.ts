/**
 * Read-only view of the running game for the browser tests in tests/e2e/.
 * Only installed when the page is opened with `?e2e=1`, so players never get
 * it; it reads state and cannot change anything (no teleport, no cheats).
 */
export interface E2ESnapshot {
  x: number;
  y: number;
  z: number;
  yaw: number;
  insideCabin: boolean;
}

declare global {
  interface Window {
    __kattlehollowE2E?: { snapshot: () => E2ESnapshot };
  }
}

export function isE2EMode(search: string): boolean {
  return new URLSearchParams(search).get('e2e') === '1';
}

export function installE2EHook(read: () => E2ESnapshot): () => void {
  if (typeof window === 'undefined' || !isE2EMode(window.location.search)) return () => {};
  window.__kattlehollowE2E = { snapshot: read };
  return () => {
    delete window.__kattlehollowE2E;
  };
}
