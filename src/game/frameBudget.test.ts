import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FrameLimiter,
  autoQualityOptionsFor,
  batterySaverActive,
  frameCapFor,
  playFpsCap,
} from './frameBudget';
import { AutoQualityController } from './autoQuality';

test('auto battery saver follows the kind of screen', () => {
  assert.equal(batterySaverActive('auto', true), true);
  assert.equal(batterySaverActive('auto', false), false);
  assert.equal(batterySaverActive('on', false), true);
  assert.equal(batterySaverActive('off', true), false);
});

test('frame caps per screen', () => {
  assert.equal(playFpsCap(true), 30);
  assert.equal(playFpsCap(false), 60);
  assert.equal(frameCapFor({ saver: false, phase: 'playing', modalOpen: false }), 60);
  assert.equal(frameCapFor({ saver: true, phase: 'playing', modalOpen: false }), 30);
  assert.equal(frameCapFor({ saver: false, phase: 'playing', modalOpen: true }), 30);
  assert.equal(frameCapFor({ saver: false, phase: 'title', modalOpen: false }), 30);
  assert.equal(frameCapFor({ saver: false, phase: 'paused', modalOpen: true }), 15);
});

function countFrames(hz: number, cap: number, seconds = 2, jitter = 0): number {
  const limiter = new FrameLimiter();
  let drawn = 0;
  const step = 1000 / hz;
  for (let i = 0; i < hz * seconds; i++) {
    const wobble = jitter ? Math.sin(i * 12.9898) * jitter : 0;
    if (limiter.shouldDraw(i * step + wobble, cap)) drawn++;
  }
  return drawn / seconds;
}

test('the limiter keeps the cap on 60, 90 and 120 Hz screens', () => {
  assert.ok(Math.abs(countFrames(60, 60, 2, 1.5) - 60) <= 1, 'no dropped frames at 60 on 60 Hz');
  assert.ok(Math.abs(countFrames(60, 30) - 30) <= 1);
  assert.ok(Math.abs(countFrames(120, 30, 2, 1) - 30) <= 1);
  assert.ok(Math.abs(countFrames(120, 60, 2, 1) - 60) <= 1);
  assert.ok(countFrames(90, 30) <= 31);
  assert.ok(Math.abs(countFrames(60, 15) - 15) <= 1);
});

test('the limiter restarts its rhythm after a stall', () => {
  const limiter = new FrameLimiter();
  assert.equal(limiter.shouldDraw(0, 30), true);
  assert.equal(limiter.shouldDraw(5000, 30), true);
  assert.equal(limiter.shouldDraw(5016, 30), false);
  assert.equal(limiter.shouldDraw(5034, 30), true);
});

test('under a 30 fps cap auto quality does not drop at a steady 30 and never climbs', () => {
  const ctrl = new AutoQualityController('low', autoQualityOptionsFor(30));
  for (let i = 0; i < 120; i++) assert.equal(ctrl.sample(30, 0.5), null);
  const mid = new AutoQualityController('medium', autoQualityOptionsFor(30));
  let changed = null;
  for (let i = 0; i < 20 && !changed; i++) changed = mid.sample(18, 0.5);
  assert.equal(changed, 'low');
});
