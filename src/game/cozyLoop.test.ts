import test from 'node:test';
import assert from 'node:assert/strict';
import {
  brewTea,
  buyArtifact,
  canBrewTea,
  canClaimJournalTask,
  claimJournalTask,
  createInitialProgress,
  deductFromLargestStacks,
  gatherHerb,
  isFreshProgress,
  migrateSave,
  recordRelaxMoment,
  serializeSave,
  SAVE_VERSION,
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

test('merchant herb bundle takes from the largest stacks first', () => {
  let state = createInitialProgress();
  state = gatherHerb(state, 'chamomile', 1);
  state = gatherHerb(state, 'rosehip', 3);
  const claimed = claimJournalTask(state, 'comm_herb_bundle');
  assert.equal(claimed.claimed, true);
  assert.equal(claimed.next.herbs.chamomile, 1);
  assert.equal(claimed.next.herbs.rosehip, 1);
});

test('deductFromLargestStacks spreads across stacks and stops when empty', () => {
  const herbs = { chamomile: 2, mint: 2, lavender: 0, rosehip: 1 };
  assert.deepEqual(deductFromLargestStacks(herbs, 2), { chamomile: 1, mint: 1, lavender: 0, rosehip: 1 });
  assert.deepEqual(deductFromLargestStacks(herbs, 10), { chamomile: 0, mint: 0, lavender: 0, rosehip: 0 });
  assert.equal(herbs.chamomile, 2, 'input is not mutated');
});

test('an artifact occupies only one slot: placing it again moves it', () => {
  let state = createInitialProgress();
  state = placeArtifact(state, 'porch_left', 'birch_stool');
  state = placeArtifact(state, 'yard_creek', 'birch_stool');
  assert.equal(state.placedArtifacts.porch_left, null);
  assert.equal(state.placedArtifacts.yard_creek, 'birch_stool');
  assert.equal(getFilledSlotCount(state), 1);
});

test('Fireside Pause is unlocked only by resting, once per rest', () => {
  let state = createInitialProgress();
  state = { ...state, coins: 0 };
  state = gatherHerb(state, 'chamomile', 3);
  state = brewTea(state, 'golden_chamomile').next;
  assert.equal(canClaimJournalTask(state, 'comm_campfire_rest'), false, 'brewing does not count as rest');

  state = recordRelaxMoment(state);
  assert.equal(canClaimJournalTask(state, 'comm_campfire_rest'), true);
  state = claimJournalTask(state, 'comm_campfire_rest').next;
  assert.equal(canClaimJournalTask(state, 'comm_campfire_rest'), false, 'reward does not stack');
});

test('save round-trips through serializeSave and migrateSave', () => {
  let state = createInitialProgress();
  state = gatherHerb(state, 'mint', 2);
  state = placeArtifact(state, 'porch_center', 'birch_stool');
  const raw = JSON.parse(serializeSave(state));
  assert.equal(raw.version, SAVE_VERSION);
  assert.deepEqual(migrateSave(raw), state);
});

test('v0.2 saves (bare state, no version) still load', () => {
  let state = createInitialProgress();
  state = gatherHerb(state, 'lavender', 4);
  state = { ...state, coins: 77, brewedTeas: ['golden_chamomile'] };
  const legacy = JSON.parse(JSON.stringify(state));
  assert.deepEqual(migrateSave(legacy), state);
});

test('migrateSave fills missing fields and drops unknown or invalid data', () => {
  const fresh = createInitialProgress();
  const loaded = migrateSave({
    version: 1,
    state: {
      coins: -5,
      herbs: { chamomile: 3, dragonfruit: 9 },
      brewedTeas: ['golden_chamomile', 'not_a_tea', 'golden_chamomile'],
      ownedArtifacts: ['amber_lantern'],
      placedArtifacts: { porch_left: 'amber_lantern', porch_right: 'amber_lantern', yard_garden: 'honeybee_hive' },
    },
  });
  assert.equal(loaded.coins, fresh.coins);
  assert.deepEqual(loaded.herbs, { ...fresh.herbs, chamomile: 3 });
  assert.deepEqual(loaded.brewedTeas, ['golden_chamomile']);
  assert.ok(loaded.ownedArtifacts.includes('birch_stool'), 'default artifact is always owned');
  assert.equal(loaded.placedArtifacts.porch_left, 'amber_lantern');
  assert.equal(loaded.placedArtifacts.porch_right, null, 'duplicate placement removed');
  assert.equal(loaded.placedArtifacts.yard_garden, null, 'unowned artifact removed');
  assert.deepEqual(loaded.claimedTasks, []);
});

test('migrateSave returns a fresh game for garbage', () => {
  for (const junk of [null, 42, 'save', [], { version: 1, state: 'oops' }]) {
    assert.deepEqual(migrateSave(junk), createInitialProgress());
  }
});

test('isFreshProgress is true only before anything happens', () => {
  assert.equal(isFreshProgress(createInitialProgress()), true);
  assert.equal(isFreshProgress(gatherHerb(createInitialProgress(), 'mint', 1)), false);
});
