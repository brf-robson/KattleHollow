/**
 * Secret dev mode and its mod menu (v0.7.3).
 *
 * How it opens: the game's address with `#dev=<passphrase>` at the end, for
 * example `/play/#dev=my-long-phrase`. The passphrase itself is never in the
 * code (the repository is public): only DEV_KEY_HASH, a slow SHA-256 of it.
 * Anyone reading this file sees that a dev mode exists but cannot work out the
 * passphrase. Once the passphrase is right it is remembered on that device
 * (only there), and `#dev=off` turns the mode off again.
 *
 * To change the passphrase: `npm run dev-hash -- "new phrase"` prints the new
 * DEV_KEY_HASH to paste below.
 *
 * The game is single player and the save lives on each device, so the mod
 * menu can only change your own game.
 */
import { DECOR_DATA } from '../data/decor';
import { SEASONS, DAYS_PER_SEASON, type Season, type Weather } from '../data/seasons';
import { TEA_DATA } from '../data/teas';
import { TEA_SHELF_MAX } from '../data/upgrades';
import { DYE_IDS, HAT_IDS } from '../data/wardrobe';
import { HERB_IDS, JOURNAL_TASKS, UPGRADE_IDS, gardenPlotCount, hasUpgrade } from './cozyLoop';
import { sha256Hex } from './sha256';
import type { ArtifactId, CozyProgressState, HerbId, TeaId } from './types';
import { MINUTES_PER_DAY, seasonOfDay } from './worldTime';

/** Slow hash of the passphrase (see deriveDevKeyHash). Not the passphrase. */
export const DEV_KEY_HASH = 'e663898296d7950ae7bca486c8b7cfe4072726c39295cfd4deabc7aedc9fe2ff';
const DEV_KEY_SALT = 'kattlehollow-dev-v1';
/** Rounds of SHA-256: makes guessing the passphrase by brute force much slower. */
export const DEV_KEY_ROUNDS = 20000;

const STORAGE_KEY = 'kattlehollow-dev-key';
const SETTINGS_KEY = 'kattlehollow-dev-settings';

export function deriveDevKeyHash(passphrase: string, rounds = DEV_KEY_ROUNDS): string {
  let h = sha256Hex(`${DEV_KEY_SALT}:${passphrase}`);
  for (let i = 1; i < rounds; i++) h = sha256Hex(`${DEV_KEY_SALT}:${h}`);
  return h;
}

export function isDevKey(passphrase: string, expected = DEV_KEY_HASH): boolean {
  if (!passphrase) return false;
  return deriveDevKeyHash(passphrase.trim()) === expected;
}

/**
 * Reads `dev=` from an address fragment like `#dev=phrase` (other fragment
 * parts are kept). Returns the value, decoded, and the fragment without it.
 */
export function readDevFragment(hash: string): { value: string | null; rest: string } {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!raw) return { value: null, rest: '' };
  let value: string | null = null;
  const kept: string[] = [];
  for (const part of raw.split('&')) {
    if (part.startsWith('dev=')) {
      try {
        value = decodeURIComponent(part.slice(4).replace(/\+/g, ' '));
      } catch {
        value = part.slice(4);
      }
    } else if (part) {
      kept.push(part);
    }
  }
  return { value, rest: kept.length ? `#${kept.join('&')}` : '' };
}

export type DevUnlockResult = 'on' | 'off' | 'wrong' | 'none';

/**
 * Runs once when the game opens: checks `#dev=` in the address (and takes it
 * out of the address bar, so it does not show in screenshots or history), or
 * the passphrase remembered on this device.
 */
export function initDevMode(): { active: boolean; result: DevUnlockResult } {
  if (typeof window === 'undefined') return { active: false, result: 'none' };
  const { value, rest } = readDevFragment(window.location.hash);
  let result: DevUnlockResult = 'none';
  if (value !== null) {
    try {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${rest}`);
    } catch {
      // history unavailable: the fragment just stays
    }
    if (value === 'off') {
      writeStorage(STORAGE_KEY, null);
      result = 'off';
    } else if (isDevKey(value)) {
      writeStorage(STORAGE_KEY, value.trim());
      result = 'on';
    } else {
      result = 'wrong';
    }
  }
  if (result === 'on') return { active: true, result };
  if (result === 'off') return { active: false, result };
  const saved = readStorage(STORAGE_KEY);
  return { active: saved !== null && isDevKey(saved), result };
}

export function turnDevModeOff(): void {
  writeStorage(STORAGE_KEY, null);
}

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // storage unavailable: lasts for this visit only
  }
}

// ---------------------------------------------------------------------------
// Settings of the mod menu that last between visits
// ---------------------------------------------------------------------------

export interface DevSettings {
  /** Keeps the purse full. */
  infiniteCoins: boolean;
  /** Walking speed multiplier. */
  speed: number;
  /** Weather forced by the menu, or null for the normal weather. */
  weather: Weather | null;
}

export const DEFAULT_DEV_SETTINGS: DevSettings = { infiniteCoins: false, speed: 1, weather: null };
export const DEV_SPEEDS = [1, 2, 3, 5] as const;
export const INFINITE_COINS = 999_999;

export function loadDevSettings(): DevSettings {
  const raw = readStorage(SETTINGS_KEY);
  if (!raw) return { ...DEFAULT_DEV_SETTINGS };
  try {
    const p = JSON.parse(raw) as Partial<DevSettings>;
    return {
      infiniteCoins: p.infiniteCoins === true,
      speed: typeof p.speed === 'number' && (DEV_SPEEDS as readonly number[]).includes(p.speed) ? p.speed : 1,
      weather: p.weather === 'clear' || p.weather === 'rain' || p.weather === 'fog' || p.weather === 'snow' ? p.weather : null,
    };
  } catch {
    return { ...DEFAULT_DEV_SETTINGS };
  }
}

export function saveDevSettings(s: DevSettings): void {
  writeStorage(SETTINGS_KEY, JSON.stringify(s));
}

export { devTuning } from './devTuning';

/** Places the mod menu can send the player to. */
export const TELEPORT_SPOTS = ['cabin', 'campfire', 'store', 'garden', 'grove', 'pond', 'spring', 'bridge'] as const;
export type TeleportSpot = (typeof TELEPORT_SPOTS)[number];

/** Actions the 3D scene registers while it runs (GameCanvas). */
export const devSceneHooks: {
  teleport?: (spot: TeleportSpot) => void;
  respawnHerbs?: () => void;
} = {};

// ---------------------------------------------------------------------------
// Cheats: pure functions on the save, so they are easy to test
// ---------------------------------------------------------------------------

const TEA_IDS = Object.keys(TEA_DATA) as TeaId[];
const DECOR_IDS = Object.keys(DECOR_DATA) as ArtifactId[];

function union<T>(have: readonly T[], all: readonly T[]): T[] {
  return [...have, ...all.filter((x) => !have.includes(x))];
}

export function addCoins(s: CozyProgressState, amount: number): CozyProgressState {
  return { ...s, coins: Math.max(0, Math.min(INFINITE_COINS, Math.floor(s.coins + amount))) };
}

export function setCoins(s: CozyProgressState, amount: number): CozyProgressState {
  return addCoins({ ...s, coins: 0 }, amount);
}

export function addAllHerbs(s: CozyProgressState, amount: number): CozyProgressState {
  const herbs = { ...s.herbs };
  for (const id of HERB_IDS) herbs[id] = herbs[id] + amount;
  return { ...s, herbs };
}

export function addAllSeeds(s: CozyProgressState, amount: number): CozyProgressState {
  const seeds = { ...s.seeds };
  for (const id of HERB_IDS) seeds[id] = seeds[id] + amount;
  return { ...s, seeds };
}

/** Every tea known (secret ones too), with the decor gift each first brew gives. */
export function unlockAllTeas(s: CozyProgressState): CozyProgressState {
  return {
    ...s,
    brewedTeas: union(s.brewedTeas, TEA_IDS),
    ownedArtifacts: union(
      s.ownedArtifacts,
      TEA_IDS.map((t) => TEA_DATA[t].unlocksDecor as ArtifactId),
    ),
  };
}

export function unlockAllDecor(s: CozyProgressState): CozyProgressState {
  return { ...s, ownedArtifacts: union(s.ownedArtifacts, DECOR_IDS) };
}

/** Both milestones reached: the grove opens and milestone-locked items can be bought. */
export function skipMilestones(s: CozyProgressState): CozyProgressState {
  return { ...s, milestoneShown: true, bloomShown: true };
}

/** Every upgrade bought, free; the garden grows to its new number of plots. */
export function unlockAllUpgrades(s: CozyProgressState): CozyProgressState {
  const upgrades = union(s.upgrades, UPGRADE_IDS);
  const plots = gardenPlotCount(upgrades);
  const garden =
    plots > s.garden.length ? [...s.garden, ...Array.from({ length: plots - s.garden.length }, () => null)] : s.garden;
  return { ...s, upgrades, garden };
}

export function unlockAllClothes(s: CozyProgressState): CozyProgressState {
  return { ...s, ownedHats: union(s.ownedHats, HAT_IDS), ownedDyes: union(s.ownedDyes, DYE_IDS) };
}

/** Every journal task claimed, with its coins. */
export function completeAllTasks(s: CozyProgressState): CozyProgressState {
  const open = JOURNAL_TASKS.filter((t) => !s.claimedTasks.includes(t.id));
  const reward = open.reduce((sum, t) => sum + t.rewardCoins, 0);
  return addCoins({ ...s, claimedTasks: [...s.claimedTasks, ...open.map((t) => t.id)] }, reward);
}

export function unlockEverything(s: CozyProgressState): CozyProgressState {
  return unlockAllClothes(unlockAllUpgrades(unlockAllDecor(unlockAllTeas(skipMilestones(s)))));
}

/** Growing plants are ready now; empty plots get a ready plant too when `fillEmpty`. */
export function growGarden(s: CozyProgressState, fillEmpty: boolean): CozyProgressState {
  let i = 0;
  const garden = s.garden.map((plot) => {
    if (plot) return { ...plot, growth: 1 };
    if (!fillEmpty) return plot;
    const herb: HerbId = HERB_IDS[i++ % HERB_IDS.length];
    return { herb, growth: 1 };
  });
  return { ...s, garden };
}

/** A full shelf of every known tea (needs the store's awning). */
export function fillTeaShelf(s: CozyProgressState): CozyProgressState {
  if (!hasUpgrade(s, 'stall_awning')) return s;
  const teaShelf = { ...s.teaShelf };
  for (const t of s.brewedTeas) teaShelf[t] = TEA_SHELF_MAX;
  return { ...s, teaShelf };
}

/** The daily order can be filled again today. */
export function resetDailyOrder(s: CozyProgressState): CozyProgressState {
  return { ...s, dailyOrderDay: -1 };
}

export function setClockMinute(s: CozyProgressState, minute: number): CozyProgressState {
  const m = ((Math.floor(minute) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return { ...s, clock: { day: s.clock.day, minute: m } };
}

export function skipDays(s: CozyProgressState, days: number): CozyProgressState {
  return { ...s, clock: { day: Math.max(0, s.clock.day + days), minute: s.clock.minute } };
}

/** Jumps forward to the first day of `season` (this year, or the next if it has passed). */
export function goToSeason(s: CozyProgressState, season: Season): CozyProgressState {
  if (seasonOfDay(s.clock.day) === season) return s;
  const yearLength = DAYS_PER_SEASON * SEASONS.length;
  const yearStart = Math.floor(s.clock.day / yearLength) * yearLength;
  let day = yearStart + SEASONS.indexOf(season) * DAYS_PER_SEASON;
  if (day <= s.clock.day) day += yearLength;
  return { ...s, clock: { day, minute: s.clock.minute } };
}
