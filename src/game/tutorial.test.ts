import test from 'node:test';
import assert from 'node:assert/strict';
import { brewTea, buyArtifact, buySeed, claimJournalTask, createInitialProgress, gatherHerb, placeArtifact, plantSeed } from './cozyLoop';
import type { CozyProgressState } from './types';
import { getTutorialStep } from './tutorial';

test('tutorial walks through the loop and then disappears', () => {
  let s = createInitialProgress();
  assert.equal(getTutorialStep(s), 'gather');

  s = gatherHerb(s, 'chamomile', 2);
  s = gatherHerb(s, 'rosehip', 1);
  assert.equal(getTutorialStep(s), 'brew');

  s = brewTea(s, 'golden_chamomile').next;
  assert.equal(getTutorialStep(s), 'journal');

  s = claimJournalTask(s, 'morning_harvest').next;
  assert.equal(getTutorialStep(s), 'place');

  s = placeArtifact(s, 'porch_left', 'birch_stool');
  assert.equal(getTutorialStep(s), 'store');

  s = { ...s, coins: 100 };
  s = buyArtifact(s, 'stone_birdbath').next;
  // The basic loop is done: the world tips take over.
  assert.equal(getTutorialStep(s), 'garden');
});

test('tutorial skips steps the player already did out of order', () => {
  let s = createInitialProgress();
  s = { ...s, coins: 100 };
  s = buyArtifact(s, 'stone_birdbath').next;
  s = placeArtifact(s, 'yard_creek', 'stone_birdbath');
  assert.equal(getTutorialStep(s), 'gather');
  s = gatherHerb(s, 'mint', 2);
  s = gatherHerb(s, 'chamomile', 1);
  s = brewTea(s, 'woodland_mint').next;
  s = claimJournalTask(s, 'morning_harvest').next;
  assert.equal(getTutorialStep(s), 'garden');
});

/** Basic loop finished, as a returning player would have it. */
function loopDone(): CozyProgressState {
  let s = createInitialProgress();
  s = { ...s, coins: 200 };
  s = buyArtifact(s, 'stone_birdbath').next;
  s = placeArtifact(s, 'yard_creek', 'stone_birdbath');
  s = gatherHerb(s, 'mint', 2);
  s = gatherHerb(s, 'chamomile', 1);
  s = brewTea(s, 'woodland_mint').next;
  s = claimJournalTask(s, 'morning_harvest').next;
  return s;
}

test('world tips: garden, then photo mode, then nothing', () => {
  let s = loopDone();
  assert.equal(getTutorialStep(s, { photoTried: false }), 'garden');
  s = buySeed(s, 'mint').next;
  assert.equal(getTutorialStep(s, { photoTried: false }), 'photo');
  assert.equal(getTutorialStep(s, { photoTried: true }), null);
});

test('night tip shows at night until jasmine is gathered', () => {
  let s = { ...loopDone(), clock: { day: 0, minute: 23 * 60 } };
  assert.equal(getTutorialStep(s, { photoTried: true }), 'night');
  s = gatherHerb(s, 'jasmine', 1);
  assert.notEqual(getTutorialStep(s, { photoTried: true }), 'night');
});

test('rain tip only while it rains on a growing garden', () => {
  let s = buySeed(loopDone(), 'mint').next;
  s = plantSeed(s, 0, 'mint').next;
  // Find a rainy daytime half-day.
  let rainy: CozyProgressState | null = null;
  for (let day = 0; day < 60 && !rainy; day++) {
    for (const minute of [9 * 60, 15 * 60]) {
      const t = { ...s, clock: { day, minute } };
      if (getTutorialStep(t, { photoTried: true }) === 'rain') {
        rainy = t;
        break;
      }
    }
  }
  assert.ok(rainy, 'some day in the first 60 should rain');
  assert.equal(getTutorialStep({ ...rainy!, gardenHarvests: 1 }, { photoTried: true }), null);
});
