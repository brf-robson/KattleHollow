import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialProgress, isArtifactForSale, isSlotAvailable, minutesUntilWake, sleepInBed } from './cozyLoop';
import { BEDROOM, BEDROOM_BED, BEDROOM_BED_SPOT, BEDROOM_DOOR, isInBedroom, resolveInteriorCollision } from './interior';
import { SLOT_DATA } from '../data/slots';
import type { CozyProgressState, PlacementSlotId } from './types';

const withBedroom = (s: CozyProgressState): CozyProgressState => ({ ...s, upgrades: ['stall_awning', 'cabin_shelf', 'cabin_bedroom'] });
const at = (s: CozyProgressState, minute: number, day = 2): CozyProgressState => ({ ...s, clock: { day, minute } });

test('sleeping wakes at 07:00 (next day from the evening), napping at 19:00', () => {
  assert.equal(minutesUntilWake(22 * 60, 'sleep'), 9 * 60);
  assert.equal(minutesUntilWake(2 * 60, 'sleep'), 5 * 60);
  assert.equal(minutesUntilWake(13 * 60, 'nap'), 6 * 60);
  assert.equal(minutesUntilWake(20 * 60, 'nap'), 0);

  const night = sleepInBed(withBedroom(at(createInitialProgress(), 22 * 60, 2)), 'sleep');
  assert.deepEqual(night.clock, { day: 3, minute: 7 * 60 });
  const early = sleepInBed(withBedroom(at(createInitialProgress(), 3 * 60, 2)), 'sleep');
  assert.deepEqual(early.clock, { day: 2, minute: 7 * 60 });
  const nap = sleepInBed(withBedroom(at(createInitialProgress(), 10 * 60, 2)), 'nap');
  assert.deepEqual(nap.clock, { day: 2, minute: 19 * 60 });
});

test('sleeping needs the bedroom, and the garden grows overnight', () => {
  const noRoom = at(createInitialProgress(), 22 * 60);
  assert.equal(sleepInBed(noRoom, 'sleep'), noRoom);
  const planted = withBedroom({ ...noRoom, garden: [{ herb: 'mint', growth: 0 }, null, null, null] });
  const after = sleepInBed(planted, 'sleep');
  assert.ok((after.garden[0]?.growth ?? 0) > 0.9, 'nine hours of sleep grows the garden');
});

test('bedroom spots and bedroom furniture open with the bedroom', () => {
  const base = { ...createInitialProgress(), coins: 1000 };
  const ids = (Object.keys(SLOT_DATA) as PlacementSlotId[]).filter((id) => id.startsWith('bedroom_'));
  assert.equal(ids.length, 5);
  for (const id of ids) {
    assert.equal(isSlotAvailable(base, id), false, id);
    assert.equal(isSlotAvailable(withBedroom(base), id), true, id);
    const s = SLOT_DATA[id] as { x: number; z: number };
    assert.ok(isInBedroom(s.x), `${id} is in the bedroom`);
  }
  assert.equal(isArtifactForSale(base, 'teddy_bear'), false);
  assert.equal(isArtifactForSale(withBedroom(base), 'teddy_bear'), true);
  assert.equal(isArtifactForSale(base, 'floor_lamp'), true);
});

test('the bedroom door is shut until bought, then the player walks through it but not through the bed', () => {
  const doorZ = (BEDROOM_DOOR.minZ + BEDROOM_DOOR.maxZ) / 2;
  // Closed: the east wall stops the player
  const shut = resolveInteriorCollision(5, doorZ, 0.42);
  assert.ok(!isInBedroom(shut.x));
  // Open: through the doorway into the bedroom
  const through = resolveInteriorCollision(5, doorZ, 0.42, { bedroom: true });
  assert.ok(isInBedroom(through.x));
  assert.ok(Math.abs(through.x - 5) < 1e-9);
  // ...but not through the wall beside the door
  const wall = resolveInteriorCollision(3.3, -1.5, 0.42, { bedroom: true });
  assert.ok(wall.x <= 3.5 - 0.42 + 1e-9, 'pushed back from the wall');
  const wallFromBedroom = resolveInteriorCollision(3.8, -1.5, 0.42, { bedroom: true });
  assert.ok(wallFromBedroom.x >= 3.62 + 0.42 - 1e-9, 'pushed back from the wall (bedroom side)');
  // and not into the bed or out past the east wall
  const bed = resolveInteriorCollision((BEDROOM_BED.minX + BEDROOM_BED.maxX) / 2, -1.5, 0.42, { bedroom: true });
  assert.ok(bed.z > BEDROOM_BED.maxZ, 'pushed off the bed');
  const east = resolveInteriorCollision(20, 0, 0.42, { bedroom: true });
  assert.ok(east.x <= BEDROOM.x + BEDROOM.halfW - 0.42 + 1e-9);
  // the spot at the foot of the bed can be reached
  const foot = resolveInteriorCollision(BEDROOM_BED_SPOT.x, BEDROOM_BED_SPOT.z, 0.42, { bedroom: true });
  assert.ok(Math.hypot(foot.x - BEDROOM_BED_SPOT.x, foot.z - BEDROOM_BED_SPOT.z) < 0.5);
});
