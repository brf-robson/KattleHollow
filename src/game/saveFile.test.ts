import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialProgress,
  exportSaveFile,
  gatherHerb,
  parseSaveFile,
  placeArtifact,
  saveFileName,
  serializeSave,
  SAVE_VERSION,
} from './cozyLoop';

test('an exported save imports back to the same game', () => {
  let state = createInitialProgress();
  state = gatherHerb(state, 'mint', 3);
  state = placeArtifact(state, 'porch_center', 'birch_stool');
  state = { ...state, coins: 123, clock: { day: 4, minute: 600 } };
  const text = exportSaveFile(state, new Date('2027-01-10T12:00:00Z'));
  const file = JSON.parse(text);
  assert.equal(file.game, 'kattlehollow-save');
  assert.equal(file.version, SAVE_VERSION);
  assert.deepEqual(parseSaveFile(text), state);
});

test('the raw localStorage text of a save imports too', () => {
  const state = { ...createInitialProgress(), coins: 55 };
  assert.deepEqual(parseSaveFile(serializeSave(state)), state);
});

test('v0, v1, v2 and v3 saves all import', () => {
  const fresh = createInitialProgress();
  // v0 (v0.2): bare state, no wrapper, no Phase 2/3 fields.
  const v0 = parseSaveFile(
    JSON.stringify({ coins: 40, herbs: { chamomile: 2 }, brewedTeas: ['golden_chamomile'], ownedArtifacts: [], placedArtifacts: {} }),
  );
  assert.ok(v0);
  assert.equal(v0.coins, 40);
  assert.deepEqual(v0.brewedTeas, ['golden_chamomile']);
  assert.deepEqual(v0.clock, fresh.clock, 'old saves start on the first afternoon');

  const v1 = parseSaveFile(JSON.stringify({ version: 1, state: { coins: 70, herbs: {}, brewedTeas: [], restReady: true } }));
  assert.equal(v1?.coins, 70);

  const v2 = parseSaveFile(
    JSON.stringify({ version: 2, state: { coins: 90, herbs: {}, visitorsServed: 3, bloomShown: false } }),
  );
  assert.equal(v2?.visitorsServed, 3);
  assert.deepEqual(v2?.garden, fresh.garden);

  const v3 = parseSaveFile(
    JSON.stringify({ version: 3, state: { coins: 5, herbs: {}, clock: { day: 7, minute: 100 }, gardenHarvests: 2 } }),
  );
  assert.deepEqual(v3?.clock, { day: 7, minute: 100 });
  assert.equal(v3?.gardenHarvests, 2);
});

test('files that are not saves are refused', () => {
  for (const text of [
    '',
    'not json',
    '42',
    '[]',
    '{}',
    JSON.stringify({ name: 'package', version: '1.0.0' }),
    JSON.stringify({ game: 'other-game', version: 1, state: { coins: 1, herbs: {} } }),
    JSON.stringify({ version: SAVE_VERSION + 1, state: { coins: 1, herbs: {} } }),
  ]) {
    assert.equal(parseSaveFile(text), null, text);
  }
});

test('export file name carries the date', () => {
  assert.equal(saveFileName(new Date(2027, 0, 9)), 'kattlehollow-save-2027-01-09.json');
});
