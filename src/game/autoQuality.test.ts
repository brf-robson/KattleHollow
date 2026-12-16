import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AutoQualityController, initialAutoTier } from './autoQuality';

const feed = (c: AutoQualityController, fps: number, seconds: number) => {
  const changes = [];
  for (let t = 0; t < seconds; t += 0.5) {
    const r = c.sample(fps, 0.5);
    if (r) changes.push(r);
  }
  return changes;
};

test('ignores the first seconds while the scene settles', () => {
  const c = new AutoQualityController('high');
  assert.deepEqual(feed(c, 10, 3), []);
  assert.equal(c.tier, 'high');
});

test('steps down when the frame rate stays low, one tier at a time', () => {
  const c = new AutoQualityController('high');
  assert.deepEqual(feed(c, 30, 6.5), ['medium']);
  assert.deepEqual(feed(c, 30, 6.5), ['low']);
  assert.deepEqual(feed(c, 30, 20), []);
  assert.equal(c.tier, 'low');
});

test('a short hitch does not drop quality', () => {
  const c = new AutoQualityController('medium');
  feed(c, 60, 4);
  assert.deepEqual(feed(c, 20, 1), []);
  assert.deepEqual(feed(c, 60, 4), []);
  assert.equal(c.tier, 'medium');
});

test('steps up after a long smooth stretch, but never back to a tier that was too slow', () => {
  const c = new AutoQualityController('medium');
  assert.deepEqual(feed(c, 60, 16), ['high']);
  assert.deepEqual(feed(c, 30, 7), ['medium']);
  assert.deepEqual(feed(c, 60, 60), []);
  assert.equal(c.tier, 'medium');
});

test('initial tier is low on touch or weak devices, medium otherwise', () => {
  assert.equal(initialAutoTier({ coarsePointer: true, cores: 8, memoryGb: 8 }), 'low');
  assert.equal(initialAutoTier({ coarsePointer: false, cores: 2, memoryGb: 8 }), 'low');
  assert.equal(initialAutoTier({ coarsePointer: false, cores: 8, memoryGb: undefined }), 'medium');
});
