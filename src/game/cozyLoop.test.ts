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
  isFreshProgress,
  migrateSave,
  brewExperiment,
  checkMilestones,
  closestSecretMatch,
  isTeaKnown,
  pickVisitor,
  serveVisitor,
  setArtifactVariant,
  artifactColor,
  availableSlots,
  visitorReward,
  serializeSave,
  SAVE_VERSION,
  getFilledSlotCount,
  isCozyMilestoneComplete,
  placeArtifact,
  sellHerb,
} from './cozyLoop';
import type { CozyProgressState } from './types';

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

test('first milestone completes with 3 teas brewed and 5+ artifact spots filled', () => {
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

test('an artifact occupies only one slot: placing it again moves it', () => {
  let state = createInitialProgress();
  state = placeArtifact(state, 'porch_left', 'birch_stool');
  state = placeArtifact(state, 'yard_creek', 'birch_stool');
  assert.equal(state.placedArtifacts.porch_left, null);
  assert.equal(state.placedArtifacts.yard_creek, 'birch_stool');
  assert.equal(getFilledSlotCount(state), 1);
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

test('experiment: a matching mix brews (and discovers a secret), a wrong mix keeps the herbs', () => {
  let state = createInitialProgress();
  state = gatherHerb(state, 'lavender', 1);
  state = gatherHerb(state, 'hibiscus', 2);
  state = gatherHerb(state, 'lemongrass', 1);
  assert.equal(isTeaKnown(state, 'moonlit_bloom'), false);

  const miss = brewExperiment(state, ['hibiscus', 'hibiscus', 'lemongrass']);
  assert.equal(miss.brewed, false);
  assert.equal(miss.next, state, 'nothing is used up');
  assert.equal(closestSecretMatch(state, ['hibiscus', 'hibiscus', 'lemongrass']), 2);

  const hit = brewExperiment(state, ['lemongrass', 'lavender', 'hibiscus']);
  assert.equal(hit.brewed, true);
  assert.equal(hit.teaId, 'moonlit_bloom');
  assert.equal(hit.discovered, true);
  assert.equal(hit.newlyUnlockedArtifact, 'moon_lamp');
  assert.equal(hit.next.herbs.hibiscus, 1);
  assert.equal(isTeaKnown(hit.next, 'moonlit_bloom'), true);
  assert.equal(canClaimJournalTask(hit.next, 'secret_blend'), true);
});

test('experiment also brews ordinary recipes, but not without the herbs', () => {
  let state = gatherHerb(createInitialProgress(), 'chamomile', 2);
  assert.equal(brewExperiment(state, ['chamomile', 'chamomile', 'rosehip']).brewed, false);
  state = gatherHerb(state, 'rosehip', 1);
  const res = brewExperiment(state, ['rosehip', 'chamomile', 'chamomile']);
  assert.equal(res.teaId, 'golden_chamomile');
  assert.equal(res.discovered, false);
});

test('visitors ask only for teas already brewed, never twice in a row', () => {
  let state = createInitialProgress();
  assert.equal(pickVisitor(state), null);
  state = gatherHerb(state, 'chamomile', 2);
  state = gatherHerb(state, 'rosehip', 1);
  state = brewTea(state, 'golden_chamomile').next;
  for (let i = 0; i < 40; i++) {
    const v = pickVisitor(state, Math.random, 'fox');
    assert.ok(v);
    assert.equal(v.tea, 'golden_chamomile');
    assert.notEqual(v.id, 'fox');
  }
});

test('serving a visitor uses the herbs, pays, and the third cup brings a gift', () => {
  let state: CozyProgressState = { ...createInitialProgress(), brewedTeas: ['woodland_mint'] };
  for (let cup = 1; cup <= 3; cup++) {
    state = { ...state, visitor: { id: 'hedgehog', tea: 'woodland_mint' } };
    assert.equal(serveVisitor(state).served, false, 'needs herbs');
    state = gatherHerb(state, 'mint', 2);
    state = gatherHerb(state, 'chamomile', 1);
    const coins = state.coins;
    const res = serveVisitor(state);
    assert.equal(res.served, true);
    assert.equal(res.reward, visitorReward('woodland_mint'));
    assert.equal(res.next.coins, coins + res.reward);
    assert.equal(res.next.herbs.mint, 0);
    assert.equal(res.next.visitor, null);
    assert.equal(res.gift, cup === 3 ? 'apple_basket' : null);
    state = res.next;
  }
  assert.equal(state.visitorsServed, 3);
  assert.ok(state.ownedArtifacts.includes('apple_basket'));
});

test('artifact colours: valid choices stick, invalid ones are ignored', () => {
  let state = createInitialProgress();
  assert.equal(artifactColor(state, 'birch_stool'), '#C9A882');
  state = setArtifactVariant(state, 'birch_stool', 2);
  assert.equal(artifactColor(state, 'birch_stool'), '#7A5A44');
  assert.equal(setArtifactVariant(state, 'birch_stool', 3), state);
  assert.equal(setArtifactVariant(state, 'birch_stool', -1), state);
});

test('grove spots open with the first milestone; the second milestone follows', () => {
  let state = createInitialProgress();
  assert.ok(!availableSlots(state).includes('grove_pond'));
  assert.equal(placeArtifact(state, 'grove_pond', 'birch_stool'), state);
  assert.ok(availableSlots(state).includes('cabin_rug'), 'the cabin room is open from the start');

  state = {
    ...state,
    brewedTeas: ['golden_chamomile', 'woodland_mint', 'twilight_lavender'],
    ownedArtifacts: ['birch_stool', 'amber_lantern', 'clay_planter', 'tea_cushion', 'stone_birdbath'],
  };
  state = placeArtifact(state, 'porch_left', 'birch_stool');
  state = placeArtifact(state, 'porch_center', 'amber_lantern');
  state = placeArtifact(state, 'cabin_rug', 'clay_planter');
  state = placeArtifact(state, 'yard_well', 'tea_cushion');
  state = placeArtifact(state, 'cabin_nook', 'stone_birdbath');
  const first = checkMilestones(state);
  assert.equal(first.reached, 'cabin');
  assert.equal(checkMilestones(first.next).reached, null, 'shown once');
  assert.ok(availableSlots(first.next).includes('grove_pond'));

  const bloomReady = {
    ...first.next,
    brewedTeas: [...first.next.brewedTeas, 'crimson_hibiscus', 'meadow_lemongrass', 'grove_ginger', 'moonlit_bloom'] as typeof state.brewedTeas,
    visitorsServed: 5,
  };
  assert.equal(checkMilestones(bloomReady).reached, null, 'needs 10 spots');
  const ids = ['wind_chime', 'apple_basket', 'book_stack', 'flower_wreath', 'potted_fern'] as const;
  let full = { ...bloomReady, ownedArtifacts: [...bloomReady.ownedArtifacts, ...ids] };
  const spots = ['yard_garden', 'yard_creek', 'grove_pond', 'grove_shrine', 'cabin_hearth'] as const;
  spots.forEach((slot, i) => (full = placeArtifact(full, slot, ids[i])));
  assert.equal(checkMilestones(full).reached, 'bloom');
});

test('v0.3 saves (version 1, commissions, restReady) load into the new format', () => {
  const fresh = createInitialProgress();
  const loaded = migrateSave({
    version: 1,
    state: {
      coins: 140,
      herbs: { chamomile: 2, mint: 1, lavender: 0, rosehip: 3 },
      brewedTeas: ['golden_chamomile', 'woodland_mint', 'twilight_lavender'],
      ownedArtifacts: ['birch_stool', 'amber_lantern'],
      placedArtifacts: { porch_left: 'birch_stool', porch_center: null, porch_right: 'amber_lantern', yard_garden: null, yard_creek: null, yard_hearth: null },
      claimedTasks: ['morning_harvest', 'comm_herb_bundle'],
      commissionsCompleted: 4,
      milestoneShown: true,
      restReady: true,
    },
  });
  assert.equal(loaded.coins, 140);
  assert.equal(loaded.herbs.ginger, 0);
  assert.deepEqual(loaded.claimedTasks, ['morning_harvest']);
  assert.equal(loaded.commissionsCompleted, 4);
  assert.equal(loaded.placedArtifacts.porch_right, 'amber_lantern');
  assert.equal(loaded.placedArtifacts.cabin_rug, null);
  assert.equal(loaded.milestoneShown, true, 'grove opens right away for players past the first milestone');
  assert.equal(loaded.bloomShown, false);
  assert.deepEqual(loaded.visitorVisits, fresh.visitorVisits);
  assert.equal('restReady' in loaded, false);
});

test('migrateSave keeps a valid waiting visitor and colours, and drops bad ones', () => {
  const ok = migrateSave({ version: 2, state: { visitor: { id: 'owl', tea: 'woodland_mint' }, artifactVariants: { birch_stool: 1, moon_lamp: 9, nope: 1 } } });
  assert.deepEqual(ok.visitor, { id: 'owl', tea: 'woodland_mint' });
  assert.deepEqual(ok.artifactVariants, { birch_stool: 1 });
  assert.equal(migrateSave({ visitor: { id: 'dragon', tea: 'woodland_mint' } }).visitor, null);
});
