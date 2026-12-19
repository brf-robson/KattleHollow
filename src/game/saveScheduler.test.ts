import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSaveScheduler, type SaveSchedulerClock } from './saveScheduler';

function fakeClock() {
  let t = 0;
  let next = 1;
  const timers = new Map<number, { at: number; cb: () => void }>();
  const clock: SaveSchedulerClock = {
    now: () => t,
    setTimeout: (cb, ms) => {
      const id = next++;
      timers.set(id, { at: t + ms, cb });
      return id;
    },
    clearTimeout: (h) => void timers.delete(h as number),
  };
  const advance = (ms: number) => {
    t += ms;
    for (const [id, timer] of [...timers]) {
      if (timer.at <= t) {
        timers.delete(id);
        timer.cb();
      }
    }
  };
  return { clock, advance, pendingTimers: () => timers.size };
}

test('first change is written straight away', () => {
  const { clock } = fakeClock();
  const writes: number[] = [];
  const s = createSaveScheduler<number>((v) => writes.push(v), 3000, clock);
  s.schedule(1);
  assert.deepEqual(writes, [1]);
});

test('changes inside the interval are merged into one later write of the newest state', () => {
  const { clock, advance } = fakeClock();
  const writes: number[] = [];
  const s = createSaveScheduler<number>((v) => writes.push(v), 3000, clock);
  s.schedule(1);
  advance(1000);
  s.schedule(2);
  advance(1000);
  s.schedule(3);
  assert.deepEqual(writes, [1]);
  advance(1000);
  assert.deepEqual(writes, [1, 3]);
});

test('a clock ticking every second writes about once every three seconds', () => {
  const { clock, advance } = fakeClock();
  let writes = 0;
  const s = createSaveScheduler<number>(() => writes++, 3000, clock);
  for (let i = 0; i < 60; i++) {
    s.schedule(i);
    advance(1000);
  }
  assert.ok(writes <= 21, `wrote ${writes} times in a minute`);
  assert.ok(writes >= 19, `wrote ${writes} times in a minute`);
});

test('flush writes the pending state at once and clears the timer', () => {
  const { clock, advance, pendingTimers } = fakeClock();
  const writes: number[] = [];
  const s = createSaveScheduler<number>((v) => writes.push(v), 3000, clock);
  s.schedule(1);
  s.schedule(2);
  s.flush();
  assert.deepEqual(writes, [1, 2]);
  assert.equal(pendingTimers(), 0);
  s.flush();
  advance(5000);
  assert.deepEqual(writes, [1, 2]);
});

test('cancel drops the pending write', () => {
  const { clock, advance } = fakeClock();
  const writes: number[] = [];
  const s = createSaveScheduler<number>((v) => writes.push(v), 3000, clock);
  s.schedule(1);
  s.schedule(2);
  s.cancel();
  advance(5000);
  assert.deepEqual(writes, [1]);
});
