import test from 'node:test';
import assert from 'node:assert/strict';
import { isE2EMode } from './e2eHook';

test('the test hook only turns on with ?e2e=1', () => {
  assert.equal(isE2EMode('?e2e=1'), true);
  assert.equal(isE2EMode('?autostart=1&e2e=1'), true);
  assert.equal(isE2EMode(''), false);
  assert.equal(isE2EMode('?e2e=0'), false);
  assert.equal(isE2EMode('?e2e'), false);
});
