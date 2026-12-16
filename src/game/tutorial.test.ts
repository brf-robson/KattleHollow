import test from 'node:test';
import assert from 'node:assert/strict';
import { brewTea, buyArtifact, claimJournalTask, createInitialProgress, gatherHerb, placeArtifact } from './cozyLoop';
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
  assert.equal(getTutorialStep(s), null);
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
  assert.equal(getTutorialStep(s), null);
});
