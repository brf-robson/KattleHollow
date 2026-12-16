import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HERB_DATA } from './herbs';
import { TEA_DATA } from './teas';
import { DECOR_DATA } from './decor';
import { TASK_DATA } from './tasks';
import { HERB_SPAWNS } from './world';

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
    return Object.values(TEA_DATA).some((t) => t.unlocksDecor === id);
  }
});

test('tasks have positive targets and rewards, and herb goals name real herbs', () => {
  for (const [id, task] of Object.entries(TASK_DATA)) {
    assert.ok(task.target > 0 && task.rewardCoins > 0, id);
    if (task.goal.kind === 'herbGathered') assert.ok(herbs.includes(task.goal.herb), id);
  }
});
