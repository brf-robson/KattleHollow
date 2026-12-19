/**
 * Writes the save at most once every `intervalMs`.
 *
 * The game clock changes the progress every second, and each change used to
 * serialise the whole save into localStorage. Now the first change is written
 * straight away, later ones wait until the interval has passed, and `flush`
 * writes whatever is pending (called when the tab is hidden or closed, so
 * nothing is lost).
 */
export interface SaveScheduler<T> {
  schedule(state: T): void;
  flush(): void;
  /** Stops the pending timer without writing. */
  cancel(): void;
}

export interface SaveSchedulerClock {
  now(): number;
  setTimeout(cb: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

const realClock: SaveSchedulerClock = {
  now: () => Date.now(),
  setTimeout: (cb, ms) => setTimeout(cb, ms),
  clearTimeout: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
};

export function createSaveScheduler<T>(
  write: (state: T) => void,
  intervalMs = 3000,
  clock: SaveSchedulerClock = realClock,
): SaveScheduler<T> {
  let lastWrite = -Infinity;
  let pending: { state: T } | null = null;
  let timer: unknown = null;

  const writeNow = () => {
    if (timer !== null) {
      clock.clearTimeout(timer);
      timer = null;
    }
    if (!pending) return;
    const { state } = pending;
    pending = null;
    lastWrite = clock.now();
    write(state);
  };

  return {
    schedule(state) {
      pending = { state };
      const wait = lastWrite + intervalMs - clock.now();
      if (wait <= 0) writeNow();
      else if (timer === null) timer = clock.setTimeout(writeNow, wait);
    },
    flush: writeNow,
    cancel() {
      if (timer !== null) clock.clearTimeout(timer);
      timer = null;
      pending = null;
    },
  };
}
