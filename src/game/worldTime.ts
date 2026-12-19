import {
  CLEAR_START_HALF_DAYS,
  DAYS_PER_SEASON,
  DAY_REAL_SECONDS,
  NIGHT_END_MINUTE,
  NIGHT_START_MINUTE,
  SEASONS,
  START_MINUTE,
  WEATHER_WEIGHTS,
  type Season,
  type Weather,
} from '../data/seasons';
import { HERB_DATA } from '../data/herbs';
import type { HerbId } from './types';
import { devTuning } from './devTuning';

export const MINUTES_PER_DAY = 1440;

/** In-game clock: whole days since the game began, and the minute of the day. */
export interface GameClock {
  day: number;
  /** 0 ≤ minute < 1440 */
  minute: number;
}

/** What the sky is doing: used for icons, lighting keyframes and fireflies. */
export type DayPeriod = 'dawn' | 'day' | 'dusk' | 'night';

/** Player setting for how fast the clock runs. */
export type TimeFlow = 'normal' | 'slow' | 'still';

export function createStartClock(): GameClock {
  return { day: 0, minute: START_MINUTE };
}

/** In-game minutes that pass in one real second at this speed. */
export function minutesPerRealSecond(flow: TimeFlow): number {
  const base = MINUTES_PER_DAY / DAY_REAL_SECONDS;
  return flow === 'normal' ? base : flow === 'slow' ? base / 2 : 0;
}

export function advanceClock(clock: GameClock, minutes: number): GameClock {
  if (!(minutes > 0)) return clock;
  const total = clock.minute + minutes;
  const days = Math.floor(total / MINUTES_PER_DAY);
  return { day: clock.day + days, minute: total - days * MINUTES_PER_DAY };
}

export function seasonOfDay(day: number): Season {
  return SEASONS[Math.floor(Math.max(0, day) / DAYS_PER_SEASON) % SEASONS.length];
}

/** 1-based day within its season. */
export function dayOfSeason(day: number): number {
  return (Math.max(0, Math.floor(day)) % DAYS_PER_SEASON) + 1;
}

/** 1-based year. */
export function yearOfDay(day: number): number {
  return Math.floor(Math.max(0, day) / (DAYS_PER_SEASON * SEASONS.length)) + 1;
}

export function isNightMinute(minute: number): boolean {
  return minute >= NIGHT_START_MINUTE || minute < NIGHT_END_MINUTE;
}

export function periodOfMinute(minute: number): DayPeriod {
  const h = minute / 60;
  if (h >= 5 && h < 7.5) return 'dawn';
  if (h >= 7.5 && h < 17.5) return 'day';
  if (h >= 17.5 && h < 20.5) return 'dusk';
  return 'night';
}

/** Small deterministic hash in [0, 1), so weather is the same every time a day is played. */
function hash01(n: number): number {
  let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/** The weather for a half day (morning half and afternoon half). */
export function weatherAt(clock: GameClock): Weather {
  if (devTuning.weather) return devTuning.weather;
  const half = clock.day * 2 + (clock.minute >= MINUTES_PER_DAY / 2 ? 1 : 0);
  if (half < CLEAR_START_HALF_DAYS) return 'clear';
  const weights = WEATHER_WEIGHTS[seasonOfDay(clock.day)];
  const entries = Object.entries(weights) as [Weather, number][];
  const total = entries.reduce((a, [, w]) => a + w, 0);
  let r = hash01(half) * total;
  for (const [w, weight] of entries) {
    r -= weight;
    if (r < 0) return w;
  }
  return entries[entries.length - 1]?.[0] ?? 'clear';
}

/** Fireflies come out on mild nights. */
export function firefliesOut(clock: GameClock, weather: Weather): boolean {
  const p = periodOfMinute(clock.minute);
  return (p === 'night' || p === 'dusk') && seasonOfDay(clock.day) !== 'winter' && weather !== 'rain' && weather !== 'snow';
}

export function isHerbInSeason(herbId: HerbId, season: Season): boolean {
  return (HERB_DATA[herbId].seasons as readonly Season[]).includes(season);
}

/**
 * Whether a wild herb plant shows right now. `indexOfHerb` is the spawn's
 * position among that herb's spawns (0 for the first). Out of season only the
 * first plant of each herb stays, so every recipe can still be made.
 */
export function isHerbSpawnActive(herbId: HerbId, indexOfHerb: number, clock: GameClock): boolean {
  if (HERB_DATA[herbId].night && !isNightMinute(clock.minute)) return false;
  return indexOfHerb === 0 || isHerbInSeason(herbId, seasonOfDay(clock.day));
}

/** Clock as hours and minutes, for display. */
export function clockParts(minute: number): { hours: number; minutes: number } {
  const m = Math.floor(minute) % MINUTES_PER_DAY;
  return { hours: Math.floor(m / 60), minutes: m % 60 };
}
