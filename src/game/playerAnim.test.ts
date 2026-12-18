import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHEER_DURATION,
  GATHER_DURATION,
  PlayerAnimator,
  cheerAmount,
  cupArm,
  gatherDepth,
  yawnAmount,
  type AnimInput,
} from './playerAnim';

const base: AnimInput = {
  dt: 1 / 60,
  elapsed: 0,
  speed: 0,
  grounded: true,
  vy: 0,
  wading: false,
  indoors: false,
  sitting: false,
  tending: false,
  hasWateringCan: false,
  rain: 0,
  night: 0,
  cold: 0,
  drinkTime: -1,
};

/** Runs the animator for `seconds` with the same input and returns the last pose. */
function run(anim: PlayerAnimator, input: Partial<AnimInput>, seconds: number) {
  let pose = anim.update({ ...base, ...input });
  let t = 0;
  for (let i = 0; i < seconds * 60; i++) {
    t += 1 / 60;
    pose = anim.update({ ...base, ...input, elapsed: t });
  }
  return pose;
}

const fixed = () => 0.5;

test('character: gathering crouches and comes back up', () => {
    assert.equal(gatherDepth(-1), 0);
    assert.ok(gatherDepth(0.42) > 0.9);
    assert.equal(gatherDepth(GATHER_DURATION), 0);
  });

test('character: cheer and yawn start and end at rest', () => {
    assert.equal(cheerAmount(0), 0);
    assert.equal(cheerAmount(CHEER_DURATION / 2), 1);
    assert.equal(cheerAmount(CHEER_DURATION), 0);
    assert.equal(yawnAmount(1), 1);
  });

test('character: brings the cup higher as it is lifted', () => {
    assert.ok(cupArm(1).pitch < cupArm(0).pitch);
  });

test('character: swings the arms more when running than walking', () => {
    const walk = new PlayerAnimator(fixed);
    const jog = new PlayerAnimator(fixed);
    let walkMax = 0;
    let jogMax = 0;
    for (let i = 0; i < 180; i++) {
      walkMax = Math.max(walkMax, Math.abs(walk.update({ ...base, speed: 3.9 }).armL.pitch));
      jogMax = Math.max(jogMax, Math.abs(jog.update({ ...base, speed: 5.6 }).armL.pitch));
    }
    assert.ok(jogMax > walkMax + 0.2);
    assert.ok(run(jog, { speed: 5.6 }, 1).lean > 0.1);
  });

test('character: smiles after gathering and shows the basket', () => {
    const anim = new PlayerAnimator(fixed);
    anim.gather();
    const pose = run(anim, {}, 0.4);
    assert.equal(pose.eyes, 'happy');
    assert.equal(pose.items.basket, true);
    assert.ok(pose.bodyY < -0.1);
    const later = run(anim, {}, 2);
    assert.notEqual(later.eyes, 'happy');
    assert.equal(later.items.basket, false);
  });

test('character: holds the cup only while drinking, eyes shut at the sip', () => {
    const anim = new PlayerAnimator(fixed);
    const pose = anim.update({ ...base, drinkTime: 1.2 });
    assert.equal(pose.items.cup, true);
    assert.equal(pose.eyes, 'closed');
    assert.equal(anim.update({ ...base }).items.cup, false);
  });

test('character: opens the umbrella in the rain outdoors, not indoors', () => {
    assert.equal(run(new PlayerAnimator(fixed), { rain: 1 }, 2).items.umbrella, true);
    assert.equal(run(new PlayerAnimator(fixed), { rain: 1, indoors: true }, 2).items.umbrella, false);
  });

test('character: uses the watering can only when it has been bought', () => {
    assert.equal(run(new PlayerAnimator(fixed), { tending: true, hasWateringCan: true }, 1).items.can, true);
    assert.equal(run(new PlayerAnimator(fixed), { tending: true }, 1).items.can, false);
  });

test('character: lights the lantern at night and wraps up in winter', () => {
    const night = run(new PlayerAnimator(fixed), { night: 1, cold: 1 }, 4);
    assert.ok(night.lanternGlow > 0.9);
    assert.ok(night.scarfScale > 1.2);
    const day = run(new PlayerAnimator(fixed), {}, 4);
    assert.ok(day.lanternGlow < 0.01);
    assert.ok(Math.abs(day.scarfScale - 1) < 0.01);
  });

test('character: sits with the boots forward and the body low', () => {
    const pose = run(new PlayerAnimator(fixed), { sitting: true }, 2);
    assert.ok(pose.bodyY < -0.2);
    assert.ok(pose.bootL.z > 0.2);
  });

test('character: blinks now and then and looks round when idle', () => {
    const anim = new PlayerAnimator(fixed);
    let blinked = false;
    let looked = false;
    for (let i = 0; i < 60 * 12; i++) {
      const pose = anim.update({ ...base, elapsed: i / 60 });
      if (pose.eyeOpen < 0.5) blinked = true;
      if (Math.abs(pose.headYaw) > 0.3) looked = true;
    }
    assert.equal(blinked, true);
    assert.equal(looked, true);
  });

test('character: cheers with both arms up', () => {
    const anim = new PlayerAnimator(fixed);
    anim.cheer();
    const pose = run(anim, {}, 0.6);
    assert.ok(pose.armL.pitch < -2.5);
    assert.ok(pose.armR.pitch < -2.5);
    assert.equal(pose.eyes, 'happy');
  });
