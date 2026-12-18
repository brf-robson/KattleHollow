import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HERB_DATA } from './herbs';
import { TEA_DATA } from './teas';
import { DECOR_DATA, DECOR_STORE_REQUIRES } from './decor';
import { POND, UPGRADE_DATA } from './upgrades';
import { TASK_DATA } from './tasks';
import { HERB_SPAWNS, GROVE, BUILD_PLOTS, COPSE_TREES } from './world';
import { SLOT_DATA } from './slots';
import { VISITOR_DATA } from './visitors';
import { MILESTONES } from './milestones';

const herbs = Object.keys(HERB_DATA);

test('every wild herb grows somewhere, seed-only herbs nowhere, and spawns name real herbs with unique ids', () => {
  for (const [h, d] of Object.entries(HERB_DATA)) {
    assert.equal(HERB_SPAWNS.some((s) => s.herbId === h), !d.seedOnly, `${h}: spawns must match seedOnly`);
  }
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
  const notGrove = Object.values(SLOT_DATA).filter((s) => s.area !== 'grove' && !('upgrade' in s)).length;
  assert.ok(MILESTONES.cabin.spots <= notGrove, 'the first milestone must not need grove spots');
  const groveHerbs = new Set<string>(HERB_SPAWNS.filter((s) => s.area !== 'clearing').map((s) => s.herbId));
  for (const [h, d] of Object.entries(HERB_DATA)) if (d.seedOnly) groveHerbs.add(h);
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

test('pond herbs float inside the pond, within reach of its shore', () => {
  const pondSpawns = HERB_SPAWNS.filter((s) => s.area === 'pond');
  assert.ok(pondSpawns.length > 0);
  for (const s of pondSpawns) {
    const d = Math.hypot(s.x - POND.x, s.z - POND.z);
    assert.ok(d < POND.radius, `${s.id} is outside the water`);
    // the player stops at radius - 0.6 + 0.42 and picks herbs within 2.2 m
    assert.ok(POND.radius - 0.6 + 0.42 - d < 2.0, `${s.id} is out of reach`);
  }
  const lot = BUILD_PLOTS.find((p) => p.id === 'west_bank')!;
  assert.ok(Math.hypot(POND.x - lot.x, POND.z - lot.z) + POND.radius < lot.radius, 'the pond fits its lot');
});

test('upgrade decor spots name a real upgrade, and pond spots stand on dry ground', () => {
  for (const [id, s] of Object.entries(SLOT_DATA)) {
    const up = (s as { upgrade?: string }).upgrade;
    if (up) assert.ok(up in UPGRADE_DATA, id);
    if (up === 'pond') {
      const p = s as { x: number; z: number };
      assert.ok(Math.hypot(p.x - POND.x, p.z - POND.z) > POND.radius + 0.5, `${id} is in the water`);
    }
  }
});

test('build lots do not overlap each other and stay inside the world', () => {
  for (const a of BUILD_PLOTS) {
    assert.ok(Math.hypot(a.x, a.z) + a.radius < 44, `${a.id} reaches past the edge`);
    for (const b of BUILD_PLOTS) {
      if (a === b) continue;
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > a.radius + b.radius, `${a.id} overlaps ${b.id}`);
    }
  }
});

test('store decor that waits for an upgrade is sold and names a real upgrade', () => {
  for (const [id, up] of Object.entries(DECOR_STORE_REQUIRES)) {
    assert.ok(DECOR_DATA[id as keyof typeof DECOR_DATA].storePrice !== null, id);
    assert.ok(up! in UPGRADE_DATA, id);
  }
});

test('every control in the Controls tab has a name in both languages', async () => {
  const { PLAY_CONTROLS, MENU_CONTROLS } = await import('./controls');
  const { en } = await import('../i18n/en');
  const { ptBR } = await import('../i18n/pt-BR');
  for (const row of [...PLAY_CONTROLS, ...MENU_CONTROLS]) {
    assert.ok(en.settings.keys[row.action], row.action);
    assert.ok(ptBR.settings.keys[row.action], row.action);
    assert.ok(row.keys || row.pad, `${row.action} has no binding`);
  }
});

test('clearing herbs: one spot near the cabin each, the rest out in the meadow, clear of lots, creek and each other', async () => {
  const { creekCenterX, PLAYABLE_RADIUS } = await import('../game/worldMath');
  const CABIN = { x: 0, z: -8 };
  const clearing = HERB_SPAWNS.filter((s) => s.area === 'clearing');
  const far = clearing.filter((s) => Math.hypot(s.x - CABIN.x, s.z - CABIN.z) > 16);
  assert.ok(far.length >= clearing.length / 2, `only ${far.length} of ${clearing.length} herbs are away from the cabin`);
  for (const h of new Set(clearing.map((s) => s.herbId))) {
    const first = clearing.find((s) => s.herbId === h)!;
    assert.ok(Math.hypot(first.x - CABIN.x, first.z - CABIN.z) < 24, `${h}: its first (off-season) spot should stay near the cabin`);
  }
  for (const s of clearing) {
    assert.ok(s.x > creekCenterX(s.z) + 2, `${s.id} is in the creek or across it`);
    assert.ok(Math.hypot(s.x, s.z) < PLAYABLE_RADIUS - 6, `${s.id} is at the edge of the world`);
    for (const p of BUILD_PLOTS) assert.ok(Math.hypot(s.x - p.x, s.z - p.z) > p.radius + 1, `${s.id} is on lot ${p.id}`);
    for (const o of HERB_SPAWNS) if (o !== s) assert.ok(Math.hypot(s.x - o.x, s.z - o.z) > 3, `${s.id} too close to ${o.id}`);
  }
});

test('every store item has a category with a name in both languages, and each category is used', async () => {
  const { DECOR_CATEGORIES } = await import('./decor');
  const { UPGRADE_CATEGORIES } = await import('./upgrades');
  const { HERB_CATEGORIES } = await import('./herbs');
  const { CLOTHING_CATEGORIES } = await import('./wardrobe');
  const { en } = await import('../i18n/en');
  const { ptBR } = await import('../i18n/pt-BR');
  const tables: [string, readonly string[], string[], keyof typeof en.categories][] = [
    ['decor', DECOR_CATEGORIES, Object.values(DECOR_DATA).map((d) => d.category), 'decor'],
    ['upgrades', UPGRADE_CATEGORIES, Object.values(UPGRADE_DATA).map((u) => u.category), 'upgrades'],
    ['herbs', HERB_CATEGORIES, Object.values(HERB_DATA).map((h) => h.category), 'herbs'],
  ];
  for (const [name, order, used, key] of tables) {
    for (const c of used) assert.ok(order.includes(c), `${name}: ${c} is not in its category list`);
    for (const c of order) {
      assert.ok(used.includes(c), `${name}: ${c} has no items`);
      assert.ok((en.categories[key] as Record<string, string>)[c], `en ${name}.${c}`);
      assert.ok((ptBR.categories[key] as Record<string, string>)[c], `pt-BR ${name}.${c}`);
    }
  }
  for (const c of CLOTHING_CATEGORIES) assert.ok(en.categories.clothes[c] && ptBR.categories.clothes[c], c);
  // Store furniture: every subcategory has something on sale, so no chip is empty.
  for (const c of DECOR_CATEGORIES) {
    assert.ok(Object.values(DECOR_DATA).some((d) => d.category === c && d.storePrice !== null), `nothing on sale in ${c}`);
  }
});
