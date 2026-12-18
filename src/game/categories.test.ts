import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_CATEGORIES, groupByCategory } from './categories';

const cat = (id: string) => (id.startsWith('lamp') ? 'lighting' : id.startsWith('chair') ? 'seating' : 'garden');
const ids = ['chair_a', 'lamp_a', 'fern', 'chair_b', 'lamp_b'];
const order = ['seating', 'lighting', 'garden', 'ornaments'] as const;

test('all: every non-empty category in order, data order inside each', () => {
  assert.deepEqual(groupByCategory(ids, cat, order, ALL_CATEGORIES), [
    ['seating', ['chair_a', 'chair_b']],
    ['lighting', ['lamp_a', 'lamp_b']],
    ['garden', ['fern']],
  ]);
});

test('one category: only that group', () => {
  assert.deepEqual(groupByCategory(ids, cat, order, 'lighting'), [['lighting', ['lamp_a', 'lamp_b']]]);
});

test('an empty or unknown category falls back to all', () => {
  assert.equal(groupByCategory(ids, cat, order, 'ornaments').length, 3);
  assert.equal(groupByCategory(ids, cat, order, 'nope').length, 3);
});
