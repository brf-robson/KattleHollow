import { test } from 'node:test';
import assert from 'node:assert/strict';
import { musicMood, nextMelodyIndex, semitone, soundscapeLevels, type SoundscapeInput } from './soundscape';

const base: SoundscapeInput = { rain: 0, snow: 0, night: 0, season: 'summer', indoors: false, onTitle: false };

test('birds sing by day, crickets at night', () => {
  const day = soundscapeLevels(base);
  const night = soundscapeLevels({ ...base, night: 1 });
  assert.ok(day.birds > 0.2 && day.crickets === 0);
  assert.ok(night.birds === 0 && night.crickets > 1 && night.owl > 0);
});

test('rain silences birds and crickets and brings the rain layer', () => {
  const rainyDay = soundscapeLevels({ ...base, rain: 1 });
  const rainyNight = soundscapeLevels({ ...base, rain: 1, night: 1 });
  assert.equal(rainyDay.birds, 0);
  assert.equal(rainyNight.crickets, 0);
  assert.equal(rainyDay.rain, 1);
});

test('winter has no crickets and some wind; snow adds more', () => {
  const winterNight = soundscapeLevels({ ...base, season: 'winter', night: 1 });
  const snowy = soundscapeLevels({ ...base, season: 'winter', snow: 1 });
  assert.equal(winterNight.crickets, 0);
  assert.ok(winterNight.wind > 0 && snowy.wind > winterNight.wind);
});

test('the cabin muffles and softens the outdoors', () => {
  const out = soundscapeLevels({ ...base, rain: 1 });
  const inside = soundscapeLevels({ ...base, rain: 1, indoors: true });
  assert.ok(inside.muffle < 1000 && out.muffle > 10000);
  assert.ok(inside.rain < out.rain && inside.breeze < out.breeze);
});

test('title screen is a fixed calm mood', () => {
  const t = soundscapeLevels({ ...base, rain: 1, night: 1, season: 'winter', onTitle: true });
  assert.equal(t.rain, 0);
  assert.equal(t.crickets, 0);
});

test('music is slower, sparser and softer at night and in rain', () => {
  const day = musicMood('summer', 0, 0);
  const night = musicMood('summer', 1, 0);
  const rain = musicMood('summer', 0, 1);
  assert.ok(night.beat > day.beat && night.density < day.density && night.level < day.level);
  assert.ok(rain.density < day.density);
  assert.notEqual(musicMood('winter', 0, 0).root, day.root);
});

test('melody stays on the scale', () => {
  let idx = 3;
  for (let i = 0; i < 500; i++) {
    idx = nextMelodyIndex(idx, 8, Math.random(), Math.random());
    assert.ok(idx >= 0 && idx < 8);
  }
  assert.ok(Math.abs(semitone(220, 12) - 440) < 1e-9);
});
