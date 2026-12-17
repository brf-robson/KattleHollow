/**
 * Time, seasons and weather (Phase 3).
 *
 * The clock only runs while the player is playing with no window open.
 * A new save starts on the first day of summer, late in the afternoon, so the
 * first thing a player sees is the warm golden hour the game is known for.
 */

/** Seasons in the order they follow each other. A new game starts in the first one. */
export const SEASONS = ['summer', 'autumn', 'winter', 'spring'] as const;
export type Season = (typeof SEASONS)[number];

export type Weather = 'clear' | 'rain' | 'fog' | 'snow';

/** Real seconds for one in-game day at normal speed (12 minutes). */
export const DAY_REAL_SECONDS = 720;

/** In-game days in each season. */
export const DAYS_PER_SEASON = 3;

/** Minute of the day (0–1439) a new game starts at: 16:30. */
export const START_MINUTE = 16 * 60 + 30;

/** Time runs this many times faster while resting by the campfire or the window. */
export const RELAX_TIME_MULTIPLIER = 6;

/** Night, for night herbs and fireflies: from 19:30 to 05:30. */
export const NIGHT_START_MINUTE = 19 * 60 + 30;
export const NIGHT_END_MINUTE = 5 * 60 + 30;

/**
 * Chance of each weather per half day (00:00–11:59 and 12:00–23:59).
 * Weights in a season do not need to add up to 1.
 */
export const WEATHER_WEIGHTS: Record<Season, Partial<Record<Weather, number>>> = {
  summer: { clear: 0.7, rain: 0.15, fog: 0.15 },
  autumn: { clear: 0.45, rain: 0.3, fog: 0.25 },
  winter: { clear: 0.4, snow: 0.45, fog: 0.15 },
  spring: { clear: 0.55, rain: 0.35, fog: 0.1 },
};

/** The first day of a new game is always clear. */
export const CLEAR_START_HALF_DAYS = 2;
