import test from 'node:test';
import assert from 'node:assert/strict';
import { buyDye, buyHat, createInitialProgress, dyePart, hatLockedBy, migrateSave, wearHat } from './cozyLoop';
import { DEFAULT_OUTFIT, DYE_DATA, FREE_DYES, HAT_DATA } from '../data/wardrobe';

test('wardrobe: a new game wears the starting clothes and owns the free ones', () => {
  const s = createInitialProgress();
  assert.deepEqual(s.outfit, DEFAULT_OUTFIT);
  assert.deepEqual(s.ownedHats, ['pointed']);
  assert.deepEqual(s.ownedDyes, FREE_DYES);
  for (const part of Object.keys(DEFAULT_OUTFIT.colors) as (keyof typeof DEFAULT_OUTFIT.colors)[]) {
    assert.ok(s.ownedDyes.includes(DEFAULT_OUTFIT.colors[part]));
  }
});

test('wardrobe: buying a hat costs coins and puts it on', () => {
  const s = { ...createInitialProgress(), coins: 500 };
  const res = buyHat(s, 'beanie');
  assert.equal(res.purchased, true);
  assert.equal(res.next.coins, 500 - HAT_DATA.beanie.price);
  assert.equal(res.next.outfit.hat, 'beanie');
  assert.equal(buyHat(res.next, 'beanie').purchased, false, 'not twice');
  assert.equal(buyHat({ ...s, coins: 10 }, 'beanie').purchased, false, 'not without coins');
});

test('wardrobe: milestone hats wait for their milestone', () => {
  const s = { ...createInitialProgress(), coins: 999 };
  assert.equal(hatLockedBy(s, 'sunhat'), 'cabin');
  assert.equal(buyHat(s, 'sunhat').purchased, false);
  assert.equal(buyHat({ ...s, milestoneShown: true }, 'sunhat').purchased, true);
  assert.equal(hatLockedBy({ ...s, milestoneShown: true }, 'flowercrown'), 'bloom');
});

test('wardrobe: dyes are bought once and only owned ones can be worn', () => {
  const s = { ...createInitialProgress(), coins: 200 };
  assert.equal(dyePart(s, 'scarf', 'sky'), s, 'not owned yet');
  const res = buyDye(s, 'sky');
  assert.equal(res.next.coins, 200 - DYE_DATA.sky.price);
  const dyed = dyePart(res.next, 'scarf', 'sky');
  assert.equal(dyed.outfit.colors.scarf, 'sky');
  assert.equal(dyed.outfit.colors.cloak, 'moss');
  assert.equal(wearHat(dyed, 'beanie'), dyed, 'hat not owned');
});

test('wardrobe: saves keep the outfit, older saves get the starting clothes', () => {
  let s = { ...createInitialProgress(), coins: 300 };
  s = buyDye(s, 'plum').next;
  s = dyePart(s, 'cloak', 'plum');
  s = buyHat(s, 'beanie').next;
  const back = migrateSave(JSON.parse(JSON.stringify({ version: 5, state: s })));
  assert.deepEqual(back.outfit, s.outfit);
  assert.deepEqual(back.ownedDyes, s.ownedDyes);

  const old = migrateSave({ version: 4, state: { coins: 12 } });
  assert.deepEqual(old.outfit, DEFAULT_OUTFIT);
  assert.ok(old.ownedHats.includes('pointed'));

  // A worn colour that is not owned (edited save) falls back to the default.
  const odd = migrateSave({ version: 5, state: { ...s, ownedDyes: ['bark'], outfit: { hat: 'beanie', colors: { cloak: 'plum' } } } });
  assert.equal(odd.outfit.colors.cloak, 'moss');
  assert.equal(odd.outfit.hat, 'beanie');
});
