/**
 * Alpha check (PLANO, "Marcos e critérios de pronto"): a robot player starts a
 * fresh game and, using only what the rules allow at each moment (herbs that
 * really grow at that hour and season, grove only after the first milestone,
 * lotus only with the pond, visitors only every 40 s, garden growing with the
 * clock), reaches "Vale em Flor" and buys every leva 1.0 upgrade.
 *
 * It is a model of a patient player, not a speed run: every pick costs a few
 * seconds of walking, and the clock runs at normal speed. If a change ever
 * makes progress impossible (a herb that never grows, an upgrade that needs
 * itself, a milestone that can't be met), this test fails and says where.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { HERB_SPAWNS, HERB_RESPAWN_SECONDS } from '../data/world';
import { VISITOR_DELAY_SECONDS, VISITOR_FIRST_DELAY_SECONDS } from '../data/visitors';
import { DECOR_DATA } from '../data/decor';
import { HAT_DATA, DYE_DATA, type HatId, type DyeId } from '../data/wardrobe';
import {
  ARTIFACT_ITEMS,
  HERB_IDS,
  JOURNAL_TASKS,
  TEA_RECIPES,
  UPGRADE_IDS,
  advanceWorld,
  availableSlots,
  brewExperiment,
  brewTea,
  buyArtifact,
  buyDye,
  buyHat,
  buySeed,
  buyUpgrade,
  canBrewTea,
  canClaimJournalTask,
  checkMilestones,
  claimJournalTask,
  createInitialProgress,
  gatherHerb,
  harvestGarden,
  hasUpgrade,
  isArtifactForSale,
  isGroveOpen,
  isSeedAvailable,
  isUpgradeUnlocked,
  pickVisitor,
  placeArtifact,
  plantSeed,
  sellHerb,
  sellTea,
  serveVisitor,
  shelfCount,
} from './cozyLoop';
import { isHerbSpawnActive, minutesPerRealSecond } from './worldTime';
import type { ArtifactId, CozyProgressState, HerbId, TeaId, VisitorId } from './types';

/** Real seconds one pick costs (walking to the plant and pressing E). */
const PICK_SECONDS = 6;
/** Cap: if the robot hasn't finished in this many real hours, something is stuck. */
const MAX_HOURS = 6;

/** Deterministic random numbers, so a failure can be replayed. */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

interface RunResult {
  state: CozyProgressState;
  cabinAt: number | null;
  bloomAt: number | null;
  allUpgradesAt: number | null;
  everythingAt: number | null;
  stuck: string | null;
}

function play(seed: number, buyEverything: boolean): RunResult {
  const random = rng(seed);
  let s = createInitialProgress();
  let t = 0;
  let nextVisitorAt = VISITOR_FIRST_DELAY_SECONDS;
  let lastVisitor: VisitorId | null = null;
  const respawnAt = new Map<string, number>();
  const spawnIndex = new Map<string, number>();
  const counts: Partial<Record<HerbId, number>> = {};
  for (const sp of HERB_SPAWNS) {
    spawnIndex.set(sp.id, counts[sp.herbId] ?? 0);
    counts[sp.herbId] = (counts[sp.herbId] ?? 0) + 1;
  }
  const res: RunResult = { state: s, cabinAt: null, bloomAt: null, allUpgradesAt: null, everythingAt: null, stuck: null };

  const passTime = (seconds: number) => {
    const before = t;
    t += seconds;
    s = advanceWorld(s, seconds * minutesPerRealSecond('normal'));
    if (s.visitor === null && s.brewedTeas.length > 0 && t >= nextVisitorAt) {
      const req = pickVisitor(s, random, lastVisitor);
      if (req) {
        s = { ...s, visitor: req };
        lastVisitor = req.id;
      }
    }
    void before;
  };

  const spawnOpen = (area: string) =>
    area === 'clearing' || (area === 'grove' && isGroveOpen(s)) || (area === 'pond' && hasUpgrade(s, 'pond'));

  /** Picks one of this herb if a plant is up right now; returns false if none is. */
  const pick = (herb: HerbId): boolean => {
    for (const sp of HERB_SPAWNS) {
      if (sp.herbId !== herb || !spawnOpen(sp.area)) continue;
      if (!isHerbSpawnActive(herb, spawnIndex.get(sp.id)!, s.clock)) continue;
      if ((respawnAt.get(sp.id) ?? 0) > t) continue;
      respawnAt.set(sp.id, t + HERB_RESPAWN_SECONDS);
      s = gatherHerb(s, herb, 1);
      passTime(PICK_SECONDS);
      return true;
    }
    return false;
  };

  /** Gathers whatever is missing for a recipe; true once it can be brewed. */
  const gatherFor = (tea: TeaId): boolean => {
    const recipe = TEA_RECIPES.find((r) => r.id === tea)!;
    let progressed = false;
    for (const [h, n] of Object.entries(recipe.ingredients) as [HerbId, number][]) {
      while (s.herbs[h] < n && pick(h)) progressed = true;
    }
    return canBrewTea(s, tea) || progressed;
  };

  const milestoneCheck = () => {
    const m = checkMilestones(s);
    s = m.next;
    if (m.reached === 'cabin') res.cabinAt = t;
    if (m.reached === 'bloom') res.bloomAt = t;
  };

  const fillSpots = () => {
    for (const slot of availableSlots(s)) {
      if (s.placedArtifacts[slot] !== null) continue;
      const placed = new Set(Object.values(s.placedArtifacts));
      const free = s.ownedArtifacts.find((a) => !placed.has(a));
      if (!free) return;
      s = placeArtifact(s, slot, free);
    }
  };

  const emptySpots = () => availableSlots(s).filter((sl) => s.placedArtifacts[sl] === null).length;
  const unplaced = () => {
    const placed = new Set(Object.values(s.placedArtifacts));
    return s.ownedArtifacts.filter((a) => !placed.has(a)).length;
  };

  const forSaleDecor = () =>
    (Object.keys(DECOR_DATA) as ArtifactId[])
      .filter((a) => isArtifactForSale(s, a) && !s.ownedArtifacts.includes(a))
      .sort((a, b) => (ARTIFACT_ITEMS[a].storePrice ?? 0) - (ARTIFACT_ITEMS[b].storePrice ?? 0));

  const done = () => {
    const ups = UPGRADE_IDS.every((u) => hasUpgrade(s, u));
    if (ups && res.allUpgradesAt === null && s.bloomShown) res.allUpgradesAt = t;
    if (!buyEverything) return s.bloomShown && ups;
    const decor = (Object.keys(DECOR_DATA) as ArtifactId[]).every(
      (a) => ARTIFACT_ITEMS[a].storePrice === null || s.ownedArtifacts.includes(a),
    );
    const hats = (Object.keys(HAT_DATA) as HatId[]).every((h) => s.ownedHats.includes(h));
    const dyes = (Object.keys(DYE_DATA) as DyeId[]).every((d) => s.ownedDyes.includes(d));
    const teas = TEA_RECIPES.every((r) => s.brewedTeas.includes(r.id));
    return s.bloomShown && ups && decor && hats && dyes && teas;
  };

  const secretMixes: Record<string, HerbId[]> = {
    moonlit_bloom: ['lavender', 'hibiscus', 'lemongrass'],
    forest_spice: ['ginger', 'mint', 'rosehip'],
  };

  while (!done()) {
    if (t > MAX_HOURS * 3600) {
      res.stuck = `after ${MAX_HOURS} h: teas ${s.brewedTeas.length}, spots ${emptySpots()} empty / ${unplaced()} unplaced, visitors ${s.visitorsServed}, upgrades [${s.upgrades.join(', ')}], coins ${s.coins}, bloom ${s.bloomShown}`;
      break;
    }
    const startT = t;

    // 1. Claim journal rewards, place decor, check milestones.
    for (const task of JOURNAL_TASKS) if (canClaimJournalTask(s, task.id)) s = claimJournalTask(s, task.id).next;
    fillSpots();
    milestoneCheck();

    // 2. Garden: harvest, then keep every plot planted.
    if (s.garden.some((p) => p && p.growth >= 1)) s = harvestGarden(s).next;
    s.garden.forEach((plot, i) => {
      if (plot !== null) return;
      const herb = (['calendula', 'lotus', 'hibiscus', 'jasmine', 'lavender', 'chamomile'] as HerbId[]).find((h) =>
        isSeedAvailable(s, h),
      );
      if (!herb) return;
      if (s.seeds[herb] < 1) s = buySeed(s, herb).next;
      s = plantSeed(s, i, herb).next;
    });

    // 3. Serve a waiting visitor.
    if (s.visitor) {
      const tea = s.visitor.tea;
      if (shelfCount(s, tea) > 0 || gatherFor(tea)) {
        const r = serveVisitor(s);
        if (r.served) {
          s = r.next;
          nextVisitorAt = t + VISITOR_DELAY_SECONDS;
        }
      }
    }

    // 4. Brew a tea not brewed yet (recipes first, then the two secret mixes).
    const unbrewed = TEA_RECIPES.filter((r) => !s.brewedTeas.includes(r.id));
    for (const r of unbrewed) {
      if (r.secret) {
        const mix = secretMixes[r.id];
        const need: Partial<Record<HerbId, number>> = {};
        for (const h of mix) need[h] = (need[h] ?? 0) + 1;
        for (const [h, n] of Object.entries(need) as [HerbId, number][]) while (s.herbs[h] < n && pick(h)) {}
        const e = brewExperiment(s, mix);
        if (e.brewed) s = e.next;
      } else {
        gatherFor(r.id);
        if (canBrewTea(s, r.id)) s = brewTea(s, r.id).next;
      }
    }

    // 5. Spend coins: upgrades first, then decor for empty spots, then the rest.
    for (const u of UPGRADE_IDS) if (isUpgradeUnlocked(s, u)) s = buyUpgrade(s, u).next;
    if (emptySpots() > unplaced()) {
      const d = forSaleDecor()[0];
      if (d) s = buyArtifact(s, d).next;
    }
    if (buyEverything && UPGRADE_IDS.every((u) => hasUpgrade(s, u))) {
      for (const d of forSaleDecor()) s = buyArtifact(s, d).next;
      for (const h of Object.keys(HAT_DATA) as HatId[]) s = buyHat(s, h).next;
      for (const d of Object.keys(DYE_DATA) as DyeId[]) s = buyDye(s, d).next;
    }

    // 6. Earn coins: sell shelf cups and spare herbs, pick more to sell.
    for (const id of Object.keys(s.teaShelf) as TeaId[]) {
      if (shelfCount(s, id) > 2) s = sellTea(s, id, shelfCount(s, id) - 2).next;
    }
    for (const h of HERB_IDS) if (s.herbs[h] > 4) s = sellHerb(s, h, s.herbs[h] - 4).next;
    if (s.brewedTeas.length > 0) {
      // Brew a cup of something brewable for the shelf, or just pick a herb up.
      const any = TEA_RECIPES.find((r) => s.brewedTeas.includes(r.id) && canBrewTea(s, r.id) && !r.secret);
      if (any && hasUpgrade(s, 'stall_awning')) s = brewTea(s, any.id).next;
      else {
        const h = HERB_IDS[Math.floor(random() * HERB_IDS.length)];
        pick(h);
      }
    }

    if (t === startT) passTime(5); // nothing to pick right now: wait a little
  }

  res.state = s;
  if (done()) res.everythingAt = t;
  return res;
}

const minutes = (sec: number | null) => (sec === null ? 'never' : `${Math.round(sec / 60)} min`);

test('alpha: a fresh game reaches Vale em Flor and buys every leva 1.0 upgrade', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const r = play(seed, false);
    assert.equal(r.stuck, null, `seed ${seed} got stuck ${r.stuck}`);
    assert.ok(r.state.milestoneShown, `seed ${seed}: first milestone never reached`);
    assert.ok(r.state.bloomShown, `seed ${seed}: Vale em Flor never reached`);
    for (const u of UPGRADE_IDS) assert.ok(hasUpgrade(r.state, u), `seed ${seed}: upgrade ${u} never bought`);
    if (process.env.ALPHA_REPORT) {
      console.log(
        `seed ${seed}: cabin ${minutes(r.cabinAt)}, Vale em Flor ${minutes(r.bloomAt)}, all upgrades ${minutes(r.allUpgradesAt)}`,
      );
    }
  }
});

test('alpha: everything in the store can be bought and every tea brewed in one save', () => {
  const r = play(7, true);
  assert.equal(r.stuck, null, `got stuck ${r.stuck}`);
  assert.ok(r.everythingAt !== null);
  if (process.env.ALPHA_REPORT) console.log(`buy everything: ${minutes(r.everythingAt)}, coins left ${r.state.coins}`);
});
