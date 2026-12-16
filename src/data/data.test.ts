import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HERB_DATA } from './herbs';
import { TEA_DATA } from './teas';
import { DECOR_DATA } from './decor';
import { TASK_DATA } from './tasks';
import { HERB_SPAWNS, GROVE, BUILD_PLOTS, COPSE_TREES } from './world';
import { SLOT_DATA } from './slots';
import { VISITOR_DATA } from './visitors';
import { MILESTONES } from './milestones';

const herbs = Object.keys(HERB_DATA);

test('every herb grows somewhere, and spawns name real herbs with unique ids', () => {
  for (const h of herbs) assert.ok(HERB_SPAWNS.some((s) => s.herbId === h), `${h} has no spawn`);
  for (const s of HERB_SPAWNS) assert.ok(herbs.includes(s.herbId), s.id);
  assert.equal(new Set(HERB_SPAWNS.map((s) => s.id)).size, HERB_SPAWNS.length);
});

test('herb colours are #RRGGBB and prices are positive', () => {
  for (const [id, h] of Object.entries(HERB_DATA)) {
    assert.match(h.color, /^#[0-9A-Fa-f]{6}$/, id);
    assert.ok(h.sellPrice > 0, id);
  }
});

test('teas use real herbs and gift a decor piece that is not also sold', () => {
  const gifts = new Set<string>();
  for (const [id, tea] of Object.entries(TEA_DATA)) {
    for (const [h, n] of Object.entries(tea.ingredients)) {
      assert.ok(herbs.includes(h), `${id} uses unknown herb ${h}`);
      assert.ok((n ?? 0) > 0, id);
    }
    const decor = DECOR_DATA[tea.unlocksDecor];
    assert.ok(decor, `${id} unlocks unknown decor`);
    assert.equal(decor.storePrice, null, `${tea.unlocksDecor} is a gift, so it should not be sold`);
    assert.ok(!gifts.has(tea.unlocksDecor), `${tea.unlocksDecor} is gifted twice`);
    gifts.add(tea.unlocksDecor);
  }
});

test('every decor piece can be obtained', () => {
  for (const [id, d] of Object.entries(DECOR_DATA)) {
    assert.ok(d.startsOwned || d.storePrice !== null || gifted(id), `${id} can never be obtained`);
  }
  function gifted(id: string) {
    return (
      Object.values(TEA_DATA).some((t) => t.unlocksDecor === id) ||
      Object.values(VISITOR_DATA).some((v) => v.gift === id)
    );
  }
});

test('every recipe uses 3 herbs, and no two recipes share a mix', () => {
  const mixes = new Set<string>();
  for (const [id, tea] of Object.entries(TEA_DATA)) {
    const entries = Object.entries(tea.ingredients).sort();
    assert.equal(entries.reduce((a, [, n]) => a + (n ?? 0), 0), 3, id);
    const key = JSON.stringify(entries);
    assert.ok(!mixes.has(key), `${id} has the same mix as another tea`);
    mixes.add(key);
  }
  assert.ok(Object.values(TEA_DATA).filter((t) => t.secret).length >= 2);
});

test('decor has 3 colour variants in #RRGGBB', () => {
  for (const [id, d] of Object.entries(DECOR_DATA)) {
    assert.equal(d.variants.length, 3, id);
    for (const c of d.variants) assert.match(c, /^#[0-9A-Fa-f]{6}$/, id);
  }
});

test('visitor gifts are real, unsold, not tea gifts, and favourites are real teas', () => {
  const teaGifts = new Set(Object.values(TEA_DATA).map((t) => t.unlocksDecor as string));
  for (const [id, v] of Object.entries(VISITOR_DATA)) {
    const d = DECOR_DATA[v.gift];
    assert.ok(d, id);
    assert.equal(d.storePrice, null, id);
    assert.ok(!teaGifts.has(v.gift), `${id}'s gift is also a tea gift`);
    for (const f of v.favorites) assert.ok(f in TEA_DATA, `${id} likes unknown tea ${f}`);
  }
});

test('grove herbs grow inside the grove and other herbs outside it', () => {
  for (const s of HERB_SPAWNS) {
    const inside = Math.hypot(s.x - GROVE.x, s.z - GROVE.z) < GROVE.radius;
    assert.equal(inside, s.area === 'grove', s.id);
  }
});

test('milestones can be reached with the content there is', () => {
  const slots = Object.keys(SLOT_DATA).length;
  const decor = Object.keys(DECOR_DATA).length;
  for (const m of Object.values(MILESTONES)) {
    assert.ok(m.teas <= Object.keys(TEA_DATA).length);
    assert.ok(m.spots <= Math.min(slots, decor));
  }
  const notGrove = Object.values(SLOT_DATA).filter((s) => s.area !== 'grove').length;
  assert.ok(MILESTONES.cabin.spots <= notGrove, 'the first milestone must not need grove spots');
  const groveHerbs = new Set(HERB_SPAWNS.filter((s) => s.area === 'grove').map((s) => s.herbId));
  const teasWithoutGrove = Object.values(TEA_DATA).filter(
    (t) => !t.secret && Object.keys(t.ingredients).every((h) => !groveHerbs.has(h as never)),
  ).length;
  assert.ok(MILESTONES.cabin.teas <= teasWithoutGrove, 'the first milestone must not need grove herbs');
});

test('tasks have positive targets and rewards, and herb goals name real herbs', () => {
  for (const [id, task] of Object.entries(TASK_DATA)) {
    assert.ok(task.target > 0 && task.rewardCoins > 0, id);
    if (task.goal.kind === 'herbGathered') assert.ok(herbs.includes(task.goal.herb), id);
  }
});

test('copse trees stay off the build plots, the grove and the herb spots', () => {
  for (const [x, z] of COPSE_TREES) {
    for (const p of BUILD_PLOTS) assert.ok(Math.hypot(x - p.x, z - p.z) > p.radius + 1, `tree at ${x},${z} on ${p.id}`);
    assert.ok(Math.hypot(x - GROVE.x, z - GROVE.z) > GROVE.radius + 2);
    for (const h of HERB_SPAWNS) assert.ok(Math.hypot(x - h.x, z - h.z) > 2.5, `tree on ${h.id}`);
    assert.ok(Math.hypot(x, z) < 44, 'inside the walkable meadow');
  }
});
