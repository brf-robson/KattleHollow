import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceWorld,
  brewTea,
  buyUpgrade,
  canServeVisitor,
  createInitialProgress,
  dailyOrder,
  dailyOrderPrice,
  gardenPlotCount,
  gatherHerb,
  isDailyOrderOpen,
  isUpgradeUnlocked,
  migrateSave,
  missingForUpgrade,
  sellHerb,
  sellTea,
  serveVisitor,
  storeLevel,
  teaStorePrice,
  UPGRADE_IDS,
  visitorReward,
  availableSlots,
  buyArtifact,
  buySeed,
  isArtifactForSale,
  isSeedAvailable,
  placeArtifact,
} from './cozyLoop';
import { upgradeColliders } from './worldMath';
import { POND } from '../data/upgrades';
import { GARDEN_GROW_MINUTES } from '../data/garden';
import { TEA_SHELF_MAX, UPGRADE_DATA, WATERING_CAN_SPEED } from '../data/upgrades';
import type { CozyProgressState, UpgradeId } from './types';

const rich = (s: CozyProgressState): CozyProgressState => ({ ...s, coins: 5000 });
const withUpgrades = (s: CozyProgressState, ...ids: UpgradeId[]): CozyProgressState => ({ ...s, upgrades: ids });
const herbsFor = (s: CozyProgressState) =>
  ['chamomile', 'chamomile', 'rosehip', 'chamomile', 'chamomile', 'rosehip'].reduce(
    (acc, h) => gatherHerb(acc, h as 'chamomile' | 'rosehip'),
    s,
  );

test('upgrades wait for their milestone, garden harvests and earlier upgrades', () => {
  const s = rich(createInitialProgress());
  assert.deepEqual(missingForUpgrade(s, 'stall_awning'), { milestone: 'cabin' });
  assert.deepEqual(missingForUpgrade(s, 'garden_six'), { gardenHarvests: 1 });
  assert.deepEqual(missingForUpgrade(s, 'garden_eight'), { upgrades: ['garden_six', 'stall_market'] });
  assert.equal(buyUpgrade(s, 'stall_awning').purchased, false);

  const opened = { ...s, milestoneShown: true };
  const res = buyUpgrade(opened, 'stall_awning');
  assert.equal(res.purchased, true);
  assert.equal(res.next.coins, 5000 - UPGRADE_DATA.stall_awning.price);
  assert.equal(buyUpgrade(res.next, 'stall_awning').purchased, false, 'bought only once');
  assert.equal(isUpgradeUnlocked(res.next, 'stall_market'), false, 'market waits for the second milestone');
  assert.equal(isUpgradeUnlocked({ ...res.next, bloomShown: true }, 'stall_market'), true);
});

test('an upgrade the player cannot afford is not bought', () => {
  const s = { ...createInitialProgress(), milestoneShown: true, coins: 149 };
  assert.equal(buyUpgrade(s, 'stall_awning').purchased, false);
});

test('garden upgrades add plots and keep what is growing', () => {
  let s = rich({ ...createInitialProgress(), gardenHarvests: 1 });
  s = { ...s, garden: [{ herb: 'mint', growth: 0.5 }, null, null, null] };
  s = buyUpgrade(s, 'garden_six').next;
  assert.equal(s.garden.length, 6);
  assert.deepEqual(s.garden[0], { herb: 'mint', growth: 0.5 });
  s = { ...s, milestoneShown: true, bloomShown: true };
  s = buyUpgrade(s, 'stall_awning').next;
  s = buyUpgrade(s, 'stall_market').next;
  s = buyUpgrade(s, 'garden_eight').next;
  assert.equal(s.garden.length, 8);
  assert.equal(gardenPlotCount(s.upgrades), 8);
});

test('the watering can makes the garden grow faster', () => {
  const plant = { ...createInitialProgress(), garden: [{ herb: 'mint' as const, growth: 0 }, null, null, null] };
  // Day 0 is always clear, so rain does not change the speed here.
  const plain = advanceWorld(plant, GARDEN_GROW_MINUTES / 2).garden[0]!.growth;
  const watered = advanceWorld(withUpgrades(plant, 'garden_six', 'watering_can'), GARDEN_GROW_MINUTES / 2).garden[0]!.growth;
  assert.ok(Math.abs(watered - plain * WATERING_CAN_SPEED) < 1e-9);
});

test('store level 2 puts brewed cups on a shelf (up to the limit) to sell below the visitor price', () => {
  let s = herbsFor(createInitialProgress());
  s = brewTea(s, 'golden_chamomile').next;
  assert.equal(storeLevel(s), 1);
  assert.deepEqual(s.teaShelf, {}, 'no shelf before the upgrade');

  s = withUpgrades(herbsFor(s), 'stall_awning');
  s = brewTea(s, 'golden_chamomile').next;
  assert.equal(s.teaShelf.golden_chamomile, 1);
  s = { ...s, teaShelf: { golden_chamomile: TEA_SHELF_MAX } };
  s = brewTea(herbsFor(s), 'golden_chamomile').next;
  assert.equal(s.teaShelf.golden_chamomile, TEA_SHELF_MAX);

  const price = teaStorePrice('golden_chamomile');
  assert.equal(price, 22);
  assert.ok(price < visitorReward('golden_chamomile'));
  const sold = sellTea(s, 'golden_chamomile', 2);
  assert.equal(sold.sold, true);
  assert.equal(sold.amount, 2);
  assert.equal(sold.earned, price * 2);
  assert.equal(sold.next.teaShelf.golden_chamomile, TEA_SHELF_MAX - 2);
  assert.equal(sellTea(withUpgrades(s), 'golden_chamomile').sold, false, 'level 1 stall buys no teas');
});

test('selling many herbs stops at what is in the basket', () => {
  const s = gatherHerb(createInitialProgress(), 'mint', 3);
  const res = sellHerb(s, 'mint', 5);
  assert.equal(res.amount, 3);
  assert.equal(res.earned, 18);
  assert.equal(res.next.herbs.mint, 0);
});

test('a visitor is served from the shelf first, keeping the herbs', () => {
  const s: CozyProgressState = {
    ...withUpgrades(createInitialProgress(), 'stall_awning'),
    brewedTeas: ['golden_chamomile'],
    teaShelf: { golden_chamomile: 1 },
    visitor: { id: 'fox', tea: 'golden_chamomile' },
  };
  assert.equal(canServeVisitor(s), true);
  const res = serveVisitor(s);
  assert.equal(res.served, true);
  assert.deepEqual(res.next.teaShelf, {});
  assert.equal(res.next.herbs.chamomile, 0);
  assert.equal(res.reward, visitorReward('golden_chamomile'));
});

test('the daily order asks for something known, pays 50% more once a day', () => {
  let s = gatherHerb(createInitialProgress(), 'mint', 4);
  assert.equal(dailyOrder(withUpgrades(s, 'stall_awning')), null, 'only the market has orders');
  s = withUpgrades(s, 'stall_awning', 'stall_market');
  const order = dailyOrder(s);
  assert.deepEqual(order, { kind: 'herb', id: 'mint' }, 'mint is the only thing known');
  assert.equal(dailyOrderPrice(order!), 9);
  assert.equal(isDailyOrderOpen(s), true);

  const first = sellHerb(s, 'mint', 2);
  assert.equal(first.filledOrder, true);
  assert.equal(first.earned, 9 + 6);
  assert.equal(isDailyOrderOpen(first.next), false);
  const second = sellHerb(first.next, 'mint');
  assert.equal(second.filledOrder, false);
  assert.equal(second.earned, 6);

  const tomorrow = { ...second.next, clock: { day: second.next.clock.day + 1, minute: 600 } };
  assert.equal(isDailyOrderOpen(tomorrow), true);
});

test('the daily order is the same all day and changes between days', () => {
  let s = withUpgrades(createInitialProgress(), 'stall_awning', 'stall_market');
  for (const h of ['mint', 'chamomile', 'lavender', 'rosehip', 'hibiscus'] as const) s = gatherHerb(s, h);
  const seen = new Set<string>();
  for (let day = 0; day < 12; day++) {
    const a = dailyOrder({ ...s, clock: { day, minute: 10 } });
    const b = dailyOrder({ ...s, clock: { day, minute: 1300 } });
    assert.deepEqual(a, b);
    seen.add(a!.id);
  }
  assert.ok(seen.size >= 3, 'orders vary over the days');
});

test('v3 saves load as v4 with no upgrades; v4 fields are checked', () => {
  const v3 = migrateSave({ version: 3, state: { coins: 80, garden: [null, { herb: 'mint', growth: 0.2 }, null, null] } });
  assert.deepEqual(v3.upgrades, []);
  assert.deepEqual(v3.teaShelf, {});
  assert.equal(v3.dailyOrderDay, -1);
  assert.equal(v3.garden.length, 4);

  const v4 = migrateSave({
    version: 4,
    state: {
      upgrades: ['garden_six', 'nonsense', 'garden_six'],
      teaShelf: { golden_chamomile: 99, woodland_mint: 0, fake_tea: 2 },
      dailyOrderDay: 3,
      garden: [null, null, null, null, { herb: 'mint', growth: 1 }, null],
    },
  });
  assert.deepEqual(v4.upgrades, ['garden_six']);
  assert.deepEqual(v4.teaShelf, { golden_chamomile: TEA_SHELF_MAX });
  assert.equal(v4.dailyOrderDay, 3);
  assert.equal(v4.garden.length, 6);
  assert.deepEqual(v4.garden[4], { herb: 'mint', growth: 1 });
  assert.equal(migrateSave({ version: 4, state: { dailyOrderDay: -7 } }).dailyOrderDay, -1);
});

test('every upgrade has a positive price and requires only real upgrades', () => {
  for (const id of UPGRADE_IDS) {
    assert.ok(UPGRADE_DATA[id].price > 0, id);
    const req = UPGRADE_DATA[id].requires as { upgrades?: readonly string[] };
    for (const u of req.upgrades ?? []) assert.ok(UPGRADE_IDS.includes(u as UpgradeId), `${id} requires unknown ${u}`);
  }
});

test('upgrade decor spots appear with their upgrade, pond spots also need the grove', () => {
  const s = createInitialProgress();
  const base = availableSlots(s);
  assert.ok(!base.includes('yard_lane') && !base.includes('cabin_sideboard_left') && !base.includes('pond_reeds'));
  const plinths = availableSlots(withUpgrades(s, 'meadow_plinths'));
  assert.ok(plinths.includes('yard_lane') && plinths.includes('yard_pasture'));
  assert.ok(availableSlots(withUpgrades(s, 'cabin_shelf')).includes('cabin_sideboard_right'));
  assert.ok(!availableSlots(withUpgrades(s, 'pond')).includes('pond_reeds'), 'grove still closed');
  const open = { ...withUpgrades(s, 'pond'), milestoneShown: true };
  assert.ok(availableSlots(open).includes('pond_reeds') && availableSlots(open).includes('pond_willow'));
});

test('decor cannot be placed on a spot that is not there yet', () => {
  const s = createInitialProgress();
  assert.equal(placeArtifact(s, 'yard_lane', 'birch_stool'), s);
  const after = placeArtifact(withUpgrades(s, 'meadow_plinths'), 'yard_lane', 'birch_stool');
  assert.equal(after.placedArtifacts.yard_lane, 'birch_stool');
});

test('calendula seeds come with the Market; lotus seeds once picked', () => {
  const s = rich(createInitialProgress());
  assert.ok(!isSeedAvailable(s, 'calendula'));
  assert.ok(!buySeed(s, 'calendula').purchased);
  const market = withUpgrades(s, 'stall_awning', 'stall_market');
  assert.ok(isSeedAvailable(market, 'calendula'));
  assert.equal(buySeed(market, 'calendula').next.seeds.calendula, 1);
  assert.ok(!isSeedAvailable(market, 'lotus'));
  assert.ok(isSeedAvailable(gatherHerb(market, 'lotus'), 'lotus'));
});

test('new store decor waits for the awning', () => {
  const s = rich(createInitialProgress());
  assert.ok(!isArtifactForSale(s, 'tea_cart'));
  assert.ok(!buyArtifact(s, 'tea_cart').purchased);
  assert.ok(isArtifactForSale(s, 'stone_lantern'), 'older store decor is on sale from the start');
  const awning = withUpgrades(s, 'stall_awning');
  assert.ok(buyArtifact(awning, 'tea_cart').purchased);
});

test('the pond blocks the player only once it is dug', () => {
  assert.ok(!upgradeColliders([]).some((c) => c.x === POND.x && c.z === POND.z));
  const c = upgradeColliders(['pond']).find((k) => k.x === POND.x && k.z === POND.z);
  assert.ok(c && c.radius < POND.radius);
});
