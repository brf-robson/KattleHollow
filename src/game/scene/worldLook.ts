import * as THREE from 'three';
import type { GamePhase, CozyProgressState } from '../types';
import { createLightingFrame, sampleLighting, applyWeather, SEASON_LOOKS } from '../skyCycle';
import type { createPrecipitation, PrecipKind } from '../precipitation';
import { firefliesOut, seasonOfDay, weatherAt } from '../worldTime';
import type { CozyAudioEngine } from '../audio';
import type { buildCozyWorld } from '../worldBuilder';

type World = ReturnType<typeof buildCozyWorld>;

/** The title screen always shows golden hour. */
const GOLDEN_MINUTE = 17.5 * 60;
const INTERIOR_SUN = new THREE.Color(0xffcc88);
const TINTED = ['ground', 'grass', 'pines', 'birches'] as const;

export interface WorldLookDeps {
  scene: THREE.Scene;
  fog: THREE.FogExp2;
  camera: THREE.PerspectiveCamera;
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  world: World;
  precipitation: ReturnType<typeof createPrecipitation>;
}

export interface WorldLookFrame {
  progress: CozyProgressState;
  phase: GamePhase;
  /** Photo mode's minute of the day to show instead of the clock, or null. */
  minuteOverride: number | null;
  insideCabin: boolean;
  audio: CozyAudioEngine;
  fogDensity: number;
  grassRatio: number;
  pixelRatio: number;
}

/**
 * Day and night, weather and seasons: eases the light, sky, fog, season
 * tints, rain or snow and the soundscape towards the save's clock.
 */
export function createWorldLook({ scene, fog, camera, sunLight, hemiLight, world, precipitation }: WorldLookDeps) {
  const light = createLightingFrame();
  let displayMinute = -1;
  let driftKind: PrecipKind = 'leaves';
  let seasonSnapped = false;
  const seasonTarget = new THREE.Vector3();

  /** What the rest of the scene reads from the current look. */
  const state = {
    weatherMix: { rain: 0, mist: 0, snow: 0, drift: 0 },
    season: {
      ground: new THREE.Vector3(1, 1, 1),
      grass: new THREE.Vector3(1, 1, 1),
      pines: new THREE.Vector3(1, 1, 1),
      birches: new THREE.Vector3(1, 1, 1),
      snow: 0,
    },
    /** Where the sun sits relative to the shadow target. */
    sunOffset: new THREE.Vector3(-18, 22, 16),
    /** 0 by day, 1 when lamps are fully lit. */
    lampLevel: 1,
    fireflyWeather: true,
    /** 0..1, read by the character (lantern, yawns). */
    night: 0,
  };

  const update = (dt: number, elapsedSec: number, f: WorldLookFrame) => {
    const { weatherMix, season: seasonNow } = state;
    const clock = f.progress.clock;
    const onTitle = f.phase === 'title';
    let targetMinute = onTitle ? GOLDEN_MINUTE : clock.minute;
    if (f.minuteOverride !== null) targetMinute = f.minuteOverride;
    const weather = onTitle ? 'clear' : weatherAt(clock);
    const season = seasonOfDay(clock.day);

    // Follow the clock smoothly (it ticks once a second), the short way round midnight.
    if (displayMinute < 0) displayMinute = targetMinute;
    const diff = ((targetMinute - displayMinute + 2160) % 1440) - 720;
    displayMinute = (displayMinute + diff * (1 - Math.exp(-dt * 2.5)) + 1440) % 1440;
    sampleLighting(displayMinute, light);
    const nightness = light.stars;
    state.night = onTitle ? 0 : nightness;

    // Weather fades in over a few seconds, except on the very first frame.
    const ease = seasonSnapped ? 1 - Math.exp(-dt * 0.45) : 1;
    weatherMix.rain += ((weather === 'rain' ? 1 : 0) - weatherMix.rain) * ease;
    weatherMix.mist += ((weather === 'fog' ? 1 : 0) - weatherMix.mist) * ease;
    weatherMix.snow += ((weather === 'snow' ? 1 : 0) - weatherMix.snow) * ease;
    const nextDrift: PrecipKind | null =
      weather === 'clear' && season === 'autumn' ? 'leaves' : weather === 'clear' && season === 'spring' ? 'petals' : null;
    if (nextDrift) driftKind = nextDrift;
    weatherMix.drift += ((nextDrift ? 0.7 : 0) - weatherMix.drift) * ease;
    const fogMul = applyWeather(light, weatherMix.rain, weatherMix.mist, weatherMix.snow);
    state.fireflyWeather = onTitle || firefliesOut({ day: clock.day, minute: displayMinute }, weather);

    // Snow and sun on a white world would glare: winter light is a little softer.
    const seasonLight = 1 - 0.28 * seasonNow.snow;
    light.sunIntensity *= seasonLight;
    light.hemiIntensity *= seasonLight;
    if (f.insideCabin) {
      // The room keeps its own warm firelit mood whatever the hour.
      sunLight.color.copy(INTERIOR_SUN);
      sunLight.intensity = 0.9;
      hemiLight.intensity = 0.38;
    } else {
      sunLight.color.copy(light.sunColor);
      sunLight.intensity = light.sunIntensity;
      hemiLight.color.copy(light.hemiSky);
      hemiLight.groundColor.copy(light.hemiGround);
      hemiLight.intensity = light.hemiIntensity;
    }
    sunLight.shadow.intensity = light.shadow;
    state.sunOffset.copy(light.sunOffset);
    (scene.background as THREE.Color).copy(light.fog);
    fog.color.copy(light.fog);
    fog.density = f.fogDensity * fogMul;
    scene.environmentIntensity = light.envIntensity;

    const sky = world.skyUniforms;
    sky.uHorizon.value.copy(light.horizon);
    sky.uMid.value.copy(light.mid);
    sky.uZenith.value.copy(light.zenith);
    sky.uSunColor.value.copy(light.glow);
    sky.uSunDir.value.copy(light.skyDir);
    sky.uStars.value = light.stars;
    const discDist = world.skyDome.scale.x * 0.8;
    world.sunSprite.position.copy(camera.position).addScaledVector(light.skyDir, discDist);
    world.sunSprite.scale.setScalar(light.discScale * (discDist / 76));
    world.sunSprite.material.color.copy(light.discColor);
    world.sunSprite.material.opacity = light.discOpacity;
    world.cloudMat.color.copy(light.cloud);
    world.cloudMat.emissive.copy(light.cloudEmissive);
    world.cloudMat.emissiveIntensity = light.cloudEmissiveIntensity;

    state.lampLevel = light.lamps;
    world.lanternGlowMat.emissiveIntensity = 0.25 + 1.1 * state.lampLevel;
    world.cabin.glowMat.emissiveIntensity = 0.35 + 1.1 * state.lampLevel;

    // Seasons ease in over a few seconds (the title shows the save's season straight away).
    const look = SEASON_LOOKS[season];
    const sEase = seasonSnapped ? 1 - Math.exp(-dt * 0.6) : 1;
    seasonSnapped = true;
    for (const key of TINTED) {
      seasonNow[key].lerp(seasonTarget.set(...look[key]), sEase);
      world.seasonTints[key].tint.value.copy(seasonNow[key]);
    }
    seasonNow.snow += (look.snow - seasonNow.snow) * sEase;
    for (const key of TINTED) world.seasonTints[key].snow.value = seasonNow.snow;
    world.flowers.count = Math.round(world.totalFlowerCount * look.flowers);
    // Under snow only the tallest tufts poke through.
    world.grass.count = Math.round(world.totalGrassCount * f.grassRatio * (1 - 0.8 * seasonNow.snow));

    let kind: PrecipKind = driftKind;
    let amount = weatherMix.drift;
    if (weatherMix.rain > 0.02) {
      kind = 'rain';
      amount = weatherMix.rain;
    } else if (weatherMix.snow > 0.02) {
      kind = 'snow';
      amount = weatherMix.snow;
    }
    if (f.insideCabin) amount = 0;
    precipitation.update(elapsedSec, camera, kind, amount, f.pixelRatio);
    f.audio.setSoundscape({
      rain: weatherMix.rain,
      snow: weatherMix.snow,
      night: nightness,
      season,
      indoors: f.insideCabin,
      onTitle,
    });
  };

  return { state, update };
}
