import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceClock,
  createStartClock,
  dayOfSeason,
  firefliesOut,
  isHerbSpawnActive,
  isNightMinute,
  minutesPerRealSecond,
  periodOfMinute,
  seasonOfDay,
  weatherAt,
  yearOfDay,
} from './worldTime';
import { DAYS_PER_SEASON, DAY_REAL_SECONDS, START_MINUTE, WEATHER_WEIGHTS } from '../data/seasons';
import { HERB_DATA } from '../data/herbs';
import type { HerbId } from './types';

test('a new game starts on a summer afternoon', () => {
  const c = createStartClock();
  assert.deepEqual(c, { day: 0, minute: START_MINUTE });
  assert.equal(seasonOfDay(c.day), 'summer');
  assert.equal(periodOfMinute(c.minute), 'day');
});

test('the clock rolls over midnight into the next day', () => {
  const c = advanceClock({ day: 2, minute: 1430 }, 20);
  assert.equal(c.day, 3);
  assert.ok(Math.abs(c.minute - 10) < 1e-9);
  assert.deepEqual(advanceClock({ day: 0, minute: 5 }, 0), { day: 0, minute: 5 });
  assert.deepEqual(advanceClock({ day: 0, minute: 5 }, -3), { day: 0, minute: 5 });
  assert.equal(advanceClock({ day: 0, minute: 0 }, 1440 * 3 + 60).day, 3);
});

test('a day lasts DAY_REAL_SECONDS at normal speed, twice that when slow, and never when still', () => {
  assert.equal(minutesPerRealSecond('normal') * DAY_REAL_SECONDS, 1440);
  assert.equal(minutesPerRealSecond('slow') * DAY_REAL_SECONDS, 720);
  assert.equal(minutesPerRealSecond('still'), 0);
});

test('seasons follow summer, autumn, winter, spring and wrap into a new year', () => {
  const order = [0, 1, 2, 3, 4].map((k) => seasonOfDay(k * DAYS_PER_SEASON));
  assert.deepEqual(order, ['summer', 'autumn', 'winter', 'spring', 'summer']);
  assert.equal(dayOfSeason(0), 1);
  assert.equal(dayOfSeason(DAYS_PER_SEASON - 1), DAYS_PER_SEASON);
  assert.equal(dayOfSeason(DAYS_PER_SEASON), 1);
  assert.equal(yearOfDay(0), 1);
  assert.equal(yearOfDay(DAYS_PER_SEASON * 4), 2);
});

test('night runs from dusk to dawn', () => {
  assert.ok(isNightMinute(22 * 60));
  assert.ok(isNightMinute(3 * 60));
  assert.ok(!isNightMinute(12 * 60));
  assert.ok(!isNightMinute(17 * 60));
  assert.equal(periodOfMinute(6 * 60), 'dawn');
  assert.equal(periodOfMinute(19 * 60), 'dusk');
  assert.equal(periodOfMinute(23 * 60), 'night');
});

test('weather is fixed per half day, clear on the first day, and only allowed kinds per season', () => {
  assert.equal(weatherAt({ day: 0, minute: 100 }), 'clear');
  assert.equal(weatherAt({ day: 0, minute: 1000 }), 'clear');
  assert.equal(weatherAt({ day: 5, minute: 100 }), weatherAt({ day: 5, minute: 700 }));
  const seen = new Set<string>();
  for (let day = 1; day < 400; day++) {
    for (const minute of [100, 900]) {
      const w = weatherAt({ day, minute });
      const allowed = Object.keys(WEATHER_WEIGHTS[seasonOfDay(day)]);
      assert.ok(allowed.includes(w), `${w} on day ${day}`);
      seen.add(w);
    }
  }
  assert.deepEqual([...seen].sort(), ['clear', 'fog', 'rain', 'snow']);
});

test('no snow outside winter and no rain in winter', () => {
  for (let day = 1; day < 300; day++) {
    const w = weatherAt({ day, minute: 900 });
    if (seasonOfDay(day) === 'winter') assert.notEqual(w, 'rain');
    else assert.notEqual(w, 'snow');
  }
});

test('fireflies come out on mild evenings, not by day, in rain or in winter', () => {
  const summerNight = { day: 1, minute: 22 * 60 };
  assert.ok(firefliesOut(summerNight, 'clear'));
  assert.ok(!firefliesOut(summerNight, 'rain'));
  assert.ok(!firefliesOut({ day: 1, minute: 12 * 60 }, 'clear'));
  assert.ok(!firefliesOut({ day: DAYS_PER_SEASON * 2, minute: 22 * 60 }, 'clear'));
});

test('night herbs show only at night; out of season only the first plant stays', () => {
  const noon = { day: 0, minute: 12 * 60 };
  const night = { day: 0, minute: 23 * 60 };
  assert.ok(!isHerbSpawnActive('jasmine', 0, noon));
  assert.ok(isHerbSpawnActive('jasmine', 2, night));
  const winterNoon = { day: DAYS_PER_SEASON * 2, minute: 12 * 60 };
  assert.ok(isHerbSpawnActive('chamomile', 0, winterNoon));
  assert.ok(!isHerbSpawnActive('chamomile', 1, winterNoon));
  assert.ok(isHerbSpawnActive('rosehip', 2, winterNoon));
});

test('every herb grows wild in summer, so a new game has everything', () => {
  for (const h of Object.keys(HERB_DATA) as HerbId[]) {
    if (HERB_DATA[h].seedOnly) continue; // grown from Market seeds, not found wild
    assert.ok((HERB_DATA[h].seasons as readonly string[]).includes('summer'), h);
  }
});
