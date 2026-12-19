import type { EffectiveGraphicsConfig, GraphicsSettings } from './types';
import { initialAutoTier, type QualityTier } from './autoQuality';
import { SAVER_MAX_PIXEL_RATIO } from './frameBudget';

/** Device pixel ratio used at 100% render scale is capped at this. */
export const MAX_BASE_PIXEL_RATIO = 1.5;

export const QUALITY_PRESETS: Record<QualityTier, GraphicsSettings> = {
  low: {
    presetName: 'low',
    shadowQuality: 'off',
    drawDistance: 'near',
    postProcessing: false,
    renderScale: 0.75,
  },
  medium: {
    presetName: 'medium',
    shadowQuality: 'medium',
    drawDistance: 'medium',
    postProcessing: true,
    renderScale: 1,
  },
  high: {
    presetName: 'high',
    shadowQuality: 'high',
    drawDistance: 'far',
    postProcessing: true,
    renderScale: 1,
  },
};

/**
 * Translates user graphics settings and WebGL capability probe into engine parameters.
 */
export function resolveGraphicsConfig(
  settings: GraphicsSettings,
  isSoftwareGl: boolean,
  devicePixelRatio: number,
  /** Battery saver caps the render resolution (fewer pixels, cooler phone). */
  batterySaver = false,
): EffectiveGraphicsConfig {
  const shadowSizeMap = {
    off: 0,
    low: 512,
    medium: 1024,
    high: 2048,
  } as const;

  const drawDistMap = {
    near: { farPlane: 62, fogDensity: 0.0165, foliageRatio: 0.7, grassRatio: 0.45 },
    medium: { farPlane: 88, fogDensity: 0.0112, foliageRatio: 0.88, grassRatio: 0.75 },
    far: { farPlane: 120, fogDensity: 0.0082, foliageRatio: 1.0, grassRatio: 1.0 },
  } as const;

  const distCfg = drawDistMap[settings.drawDistance];
  // Sharp screens (phones, retina laptops) have 2-3x as many pixels; past 1.5x
  // the difference is hard to see but the cost is not. 125% scale lifts the cap.
  const baseDpr = Math.min(Math.max(devicePixelRatio, 1), MAX_BASE_PIXEL_RATIO);

  if (isSoftwareGl) {
    return {
      shadowsEnabled: false,
      shadowMapSize: 0,
      farPlane: distCfg.farPlane,
      fogDensity: distCfg.fogDensity,
      postProcessingEnabled: false,
      extraEffectsEnabled: false,
      pixelRatio: 1,
      instancedFoliageRatio: 1.0,
      grassRatio: 0.45,
    };
  }

  const shadowMapSize = shadowSizeMap[settings.shadowQuality];
  return {
    shadowsEnabled: shadowMapSize > 0,
    shadowMapSize,
    farPlane: distCfg.farPlane,
    fogDensity: distCfg.fogDensity,
    postProcessingEnabled: settings.postProcessing,
    // Soft corner shading and outlines cost a second scene pass: only with
    // high shadows and effects on (the High preset, or a custom match).
    extraEffectsEnabled: settings.postProcessing && settings.shadowQuality === 'high',
    pixelRatio: Math.max(
      0.65,
      Math.min(batterySaver ? SAVER_MAX_PIXEL_RATIO : 2.0, baseDpr * settings.renderScale),
    ),
    instancedFoliageRatio: distCfg.foliageRatio,
    grassRatio: distCfg.grassRatio,
  };
}

/** Settings for automatic quality, currently at `tier`. */
export function autoGraphics(tier: QualityTier): GraphicsSettings {
  return { ...QUALITY_PRESETS[tier], presetName: 'auto' };
}

/** The tier whose values these settings match (used to resume auto mode). */
export function tierOf(settings: GraphicsSettings): QualityTier {
  const tiers: QualityTier[] = ['low', 'medium', 'high'];
  return (
    tiers.find((t) => {
      const p = QUALITY_PRESETS[t];
      return (
        p.shadowQuality === settings.shadowQuality &&
        p.drawDistance === settings.drawDistance &&
        p.postProcessing === settings.postProcessing &&
        p.renderScale === settings.renderScale
      );
    }) ?? 'medium'
  );
}

/** Starting tier for this device, before any measurement. */
export function detectInitialTier(): QualityTier {
  if (typeof window === 'undefined') return 'medium';
  const nav = navigator as Navigator & { deviceMemory?: number };
  return initialAutoTier({
    coarsePointer: window.matchMedia?.('(pointer: coarse)').matches ?? false,
    cores: nav.hardwareConcurrency,
    memoryGb: nav.deviceMemory,
  });
}

const GRAPHICS_KEY = 'kattlehollow-graphics';

const PRESET_NAMES = ['auto', 'low', 'medium', 'high', 'custom'] as const;
const SHADOWS = ['off', 'low', 'medium', 'high'] as const;
const DISTANCES = ['near', 'medium', 'far'] as const;
const SCALES = [0.75, 1, 1.25] as const;

function pick<T>(v: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(v as T) ? (v as T) : fallback;
}

/**
 * Accepts anything (old or hand-edited storage) and returns valid settings.
 * Nothing stored means automatic quality.
 */
export function sanitizeGraphics(raw: unknown, initialTier: QualityTier = 'medium'): GraphicsSettings {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return autoGraphics(initialTier);
  const r = raw as Record<string, unknown>;
  const presetName = pick(r.presetName, PRESET_NAMES, 'auto');
  if (presetName === 'low' || presetName === 'medium' || presetName === 'high') return { ...QUALITY_PRESETS[presetName] };
  const base = QUALITY_PRESETS[initialTier];
  const settings: GraphicsSettings = {
    presetName,
    shadowQuality: pick(r.shadowQuality, SHADOWS, base.shadowQuality),
    drawDistance: pick(r.drawDistance, DISTANCES, base.drawDistance),
    postProcessing: typeof r.postProcessing === 'boolean' ? r.postProcessing : base.postProcessing,
    renderScale: pick(r.renderScale, SCALES, base.renderScale),
  };
  // Auto always sits exactly on a tier; resume from the one it had reached.
  return presetName === 'auto' ? autoGraphics(tierOf(settings)) : settings;
}

export function loadGraphics(): GraphicsSettings {
  const initial = detectInitialTier();
  try {
    const raw = localStorage.getItem(GRAPHICS_KEY);
    return sanitizeGraphics(raw ? JSON.parse(raw) : null, initial);
  } catch {
    return autoGraphics(initial);
  }
}

export function saveGraphics(settings: GraphicsSettings): void {
  try {
    localStorage.setItem(GRAPHICS_KEY, JSON.stringify(settings));
  } catch {
    // storage unavailable
  }
}
