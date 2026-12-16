import test from 'node:test';
import assert from 'node:assert/strict';
import {
  brewTea,
  buyArtifact,
  canBrewTea,
  canClaimJournalTask,
  claimJournalTask,
  createInitialProgress,
  gatherHerb,
  getFilledSlotCount,
  isCozyMilestoneComplete,
  placeArtifact,
  sellHerb,
} from './cozyLoop';

test('gathering herbs updates inventory and allows claiming Journal tasks for coins', () => {
  let state = createInitialProgress();
  assert.equal(state.coins, 20);
  state = gatherHerb(state, 'chamomile', 1);
  state = gatherHerb(state, 'mint', 2);
  assert.equal(state.totalGathered, 3);
  assert.equal(canClaimJournalTask(state, 'morning_harvest'), true);
  assert.equal(canClaimJournalTask(state, 'creek_forager'), true);

  const res = claimJournalTask(state, 'morning_harvest');
  assert.equal(res.claimed, true);
  assert.equal(res.next.coins, 40);
  assert.equal(canClaimJournalTask(res.next, 'morning_harvest'), false);
});

test('store lets player buy new artifacts and sell surplus herbs', () => {
  let state = createInitialProgress();
  // Cannot buy 35-coin pinwheel with 20 starter coins
  assert.equal(buyArtifact(state, 'windmill_pinwheel').purchased, false);

  // Can buy 25-coin birdbath after selling a chamomile
  state = gatherHerb(state, 'chamomile', 1);
  const sold = sellHerb(state, 'chamomile');
  assert.equal(sold.sold, true);
  assert.equal(sold.next.coins, 25);

  const bought = buyArtifact(sold.next, 'stone_birdbath');
  assert.equal(bought.purchased, true);
  assert.equal(bought.next.coins, 0);
  assert.ok(bought.next.ownedArtifacts.includes('stone_birdbath'));
});

test('artifacts can be placed and replaced across porch and yard slots', () => {
  let state = createInitialProgress();
  state = gatherHerb(state, 'chamomile', 2);
  state = gatherHerb(state, 'rosehip', 1);
  assert.equal(canBrewTea(state, 'golden_chamomile'), true);
  state = brewTea(state, 'golden_chamomile').next;

  state = placeArtifact(state, 'porch_left', 'birch_stool');
  assert.equal(state.placedArtifacts.porch_left, 'birch_stool');

  // Replace existing artifact with amber lantern
  state = placeArtifact(state, 'porch_left', 'amber_lantern');
  assert.equal(state.placedArtifacts.porch_left, 'amber_lantern');
  assert.equal(getFilledSlotCount(state), 1);
});

test('repeatable merchant herb bundle deducts herbs and pays coins', () => {
  let state = createInitialProgress();
  state = gatherHerb(state, 'lavender', 2);
  assert.equal(canClaimJournalTask(state, 'comm_herb_bundle'), true);
  const claimed = claimJournalTask(state, 'comm_herb_bundle');
  assert.equal(claimed.claimed, true);
  assert.equal(claimed.next.coins, 38);
  assert.equal(claimed.next.herbs.lavender, 0);
});

test('milestone completes when all 3 teas brewed and 5+ artifact spots filled', () => {
  let state = createInitialProgress();
  state = { ...state, coins: 200 };
  state = gatherHerb(state, 'chamomile', 3);
  state = gatherHerb(state, 'rosehip', 2);
  state = gatherHerb(state, 'mint', 2);
  state = gatherHerb(state, 'lavender', 2);
  state = brewTea(state, 'golden_chamomile').next;
  state = brewTea(state, 'woodland_mint').next;
  state = brewTea(state, 'twilight_lavender').next;
  state = buyArtifact(state, 'stone_birdbath').next;

  state = placeArtifact(state, 'porch_left', 'birch_stool');
  state = placeArtifact(state, 'porch_center', 'tea_cushion');
  state = placeArtifact(state, 'porch_right', 'amber_lantern');
  state = placeArtifact(state, 'yard_garden', 'clay_planter');
  state = placeArtifact(state, 'yard_creek', 'stone_birdbath');

  assert.equal(isCozyMilestoneComplete(state), true);
});
