import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { sha256Hex } from './sha256';
import {
  DEV_KEY_HASH,
  addAllHerbs,
  addCoins,
  completeAllTasks,
  deriveDevKeyHash,
  goToSeason,
  growGarden,
  isDevKey,
  readDevFragment,
  setClockMinute,
  unlockAllUpgrades,
  unlockEverything,
  INFINITE_COINS,
} from './devMode';
import { JOURNAL_TASKS, UPGRADE_IDS, createInitialProgress } from './cozyLoop';
import { TEA_DATA } from '../data/teas';
import { seasonOfDay } from './worldTime';

test('sha256 matches node crypto', () => {
  for (const msg of ['', 'abc', 'chá de camomila ☕', 'x'.repeat(55), 'y'.repeat(64), 'z'.repeat(200)]) {
    assert.equal(sha256Hex(msg), createHash('sha256').update(msg, 'utf8').digest('hex'), msg);
  }
});

test('dev key: only the hash is in the code, and a wrong phrase fails', () => {
  assert.match(DEV_KEY_HASH, /^[0-9a-f]{64}$/);
  assert.equal(isDevKey(''), false);
  assert.equal(isDevKey('password'), false);
  assert.equal(isDevKey('1234', deriveDevKeyHash('1234')), true);
  assert.notEqual(deriveDevKeyHash('a'), deriveDevKeyHash('b'));
});

test('dev fragment is read and taken out, other parts kept', () => {
  assert.deepEqual(readDevFragment('#dev=minha%20frase'), { value: 'minha frase', rest: '' });
  assert.deepEqual(readDevFragment('#a=1&dev=x&b=2'), { value: 'x', rest: '#a=1&b=2' });
  assert.deepEqual(readDevFragment('#a=1'), { value: null, rest: '#a=1' });
  assert.deepEqual(readDevFragment(''), { value: null, rest: '' });
});

test('coins stay between 0 and the infinite amount', () => {
  const s = createInitialProgress();
  assert.equal(addCoins(s, 1000).coins, s.coins + 1000);
  assert.equal(addCoins(s, -99999).coins, 0);
  assert.equal(addCoins(s, 1e9).coins, INFINITE_COINS);
  assert.equal(addAllHerbs(s, 10).herbs.mint, 10);
});

test('unlock everything opens teas, decor gifts, upgrades with garden plots, and milestones', () => {
  const s = unlockEverything(createInitialProgress());
  assert.equal(s.brewedTeas.length, Object.keys(TEA_DATA).length);
  assert.ok(s.ownedArtifacts.includes('amber_lantern'));
  assert.deepEqual([...s.upgrades].sort(), [...UPGRADE_IDS].sort());
  assert.equal(s.garden.length, 8);
  assert.ok(s.milestoneShown && s.bloomShown);
  // Running it twice changes nothing more.
  assert.deepEqual(unlockEverything(s), s);
  assert.equal(unlockAllUpgrades(s).garden.length, 8);
});

test('all tasks claimed once, with their coins', () => {
  const s = createInitialProgress();
  const done = completeAllTasks(s);
  assert.equal(done.claimedTasks.length, JOURNAL_TASKS.length);
  assert.equal(done.coins, s.coins + JOURNAL_TASKS.reduce((a, t) => a + t.rewardCoins, 0));
  assert.equal(completeAllTasks(done).coins, done.coins);
});

test('garden, clock and seasons', () => {
  const s = createInitialProgress();
  const full = growGarden(s, true);
  assert.ok(full.garden.every((p) => p && p.growth === 1));
  assert.ok(growGarden(s, false).garden.every((p) => p === null));
  assert.equal(setClockMinute(s, -60).clock.minute, 1380);
  for (const season of ['summer', 'autumn', 'winter', 'spring'] as const) {
    const next = goToSeason(s, season);
    assert.equal(seasonOfDay(next.clock.day), season);
    assert.ok(next.clock.day >= s.clock.day);
  }
});
