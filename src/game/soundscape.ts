import type { Season } from '../data/seasons';

/** What the world looks like right now, as far as sound cares. All mixes 0..1. */
export interface SoundscapeInput {
  rain: number;
  snow: number;
  /** 0 = full day, 1 = deep night (the sky's star amount works well). */
  night: number;
  season: Season;
  indoors: boolean;
  /** Title screen: a calm, fixed golden-hour mood. */
  onTitle: boolean;
}

/** Target level of each ambient layer, 0..1, before the player's volume. */
export interface SoundscapeLevels {
  breeze: number;
  rain: number;
  wind: number;
  /** Chance per second that a bird chirps. */
  birds: number;
  /** Chance per second that a cricket burst plays. */
  crickets: number;
  /** Chance per second that an owl hoots. */
  owl: number;
  /** Lowpass cutoff in Hz for the outdoor layers (walls muffle them). */
  muffle: number;
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

export function soundscapeLevels(input: SoundscapeInput): SoundscapeLevels {
  if (input.onTitle) {
    return { breeze: 0.6, rain: 0, wind: 0, birds: 0.18, crickets: 0, owl: 0, muffle: 20000 };
  }
  const night = clamp01(input.night);
  const wet = clamp01(input.rain + input.snow);
  const day = 1 - night;
  const winter = input.season === 'winter';
  // Birds sing by day, less in winter, and hide from rain.
  const birdSeason = winter ? 0.35 : input.season === 'spring' ? 1.25 : 1;
  const birds = 0.32 * day * birdSeason * (1 - clamp01(input.rain * 1.4));
  // Crickets are a summer and early autumn night thing.
  const cricketSeason = input.season === 'summer' ? 1 : input.season === 'autumn' ? 0.55 : input.season === 'spring' ? 0.4 : 0;
  const crickets = 1.6 * night * cricketSeason * (1 - wet);
  const owl = 0.035 * night * (1 - clamp01(input.rain * 1.5));
  const wind = clamp01(input.snow * 0.85 + (winter ? 0.25 : 0) + input.rain * 0.15);
  const indoor = input.indoors ? 0.45 : 1;
  return {
    breeze: (0.55 + 0.25 * day) * (1 - 0.5 * wet) * indoor,
    rain: clamp01(input.rain) * (input.indoors ? 0.55 : 1),
    wind: wind * indoor,
    birds: birds * indoor,
    crickets: crickets * indoor,
    owl: owl * indoor,
    muffle: input.indoors ? 650 : 20000,
  };
}

/** A gentle generative music mood: key, chords and pace. */
export interface MusicMood {
  /** Frequency of the key's root, Hz. */
  root: number;
  /** Chord progression as scale degrees of a major pentatonic-friendly key (semitones from root). */
  chords: number[][];
  /** Seconds per beat. */
  beat: number;
  /** 0..1: how often a melody note plays on a beat. */
  density: number;
  /** Melody notes, semitones from root, all consonant over every chord. */
  scale: number[];
  /** Overall music level 0..1 before the player's volume. */
  level: number;
}

const MAJOR_PENTA = [0, 2, 4, 7, 9, 12, 14, 16];
const MINORISH_PENTA = [0, 3, 5, 7, 10, 12, 15, 17];

/** Each season has its own key; night slows things down and softens them. */
export function musicMood(season: Season, night: number, rain: number): MusicMood {
  const n = clamp01(night);
  const roots: Record<Season, number> = { summer: 196.0, autumn: 174.61, winter: 164.81, spring: 220.0 };
  const progressions: Record<Season, number[][]> = {
    summer: [[0, 4, 7], [5, 9, 12], [9, 12, 16], [7, 11, 14]],
    autumn: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]],
    winter: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]],
    spring: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]],
  };
  return {
    root: roots[season],
    chords: progressions[season],
    beat: 0.75 + 0.35 * n,
    density: (0.55 - 0.25 * n) * (1 - 0.35 * clamp01(rain)),
    scale: season === 'winter' ? MINORISH_PENTA : MAJOR_PENTA,
    level: 0.85 - 0.25 * n,
  };
}

/** Semitones to a frequency ratio. */
export function semitone(root: number, steps: number): number {
  return root * Math.pow(2, steps / 12);
}

/**
 * Next melody note: mostly small steps along the scale, now and then a leap,
 * never leaving the scale. `roll` values are 0..1 random numbers.
 */
export function nextMelodyIndex(prev: number, scaleLength: number, roll: number, leapRoll: number): number {
  let step = roll < 0.4 ? -1 : roll < 0.8 ? 1 : 0;
  if (leapRoll > 0.85) step *= 2;
  let next = prev + step;
  if (next < 0) next = 1;
  if (next >= scaleLength) next = scaleLength - 2;
  return next;
}
