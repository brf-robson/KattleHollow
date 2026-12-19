import type { Surface } from '../data/surfaces';
import {
  musicMood,
  nextMelodyIndex,
  semitone,
  soundscapeLevels,
  type MusicMood,
  type SoundscapeInput,
  type SoundscapeLevels,
} from './soundscape';

const TITLE_SCAPE: SoundscapeInput = { rain: 0, snow: 0, night: 0, season: 'summer', indoors: false, onTitle: true };

export class CozyAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  /** Player volume buses: everything ambient goes through one, every effect through the other. */
  private ambienceBus: GainNode | null = null;
  private effectsBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private volumes = { master: 0.8, ambience: 0.8, effects: 0.8, music: 0.55 };
  private ambientStarted = false;
  /** Layers of the world's soundscape (all go through the outdoor filter). */
  private outdoorFilter: BiquadFilterNode | null = null;
  private breezeGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private creatureGain: GainNode | null = null;
  private levels: SoundscapeLevels = soundscapeLevels(TITLE_SCAPE);
  private mood: MusicMood = musicMood('summer', 0, 0);
  private tickTimer: number | null = null;
  private lastTick = 0;
  /** Music clock: when the next beat is due (AudioContext time). */
  private nextBeatAt = 0;
  private beatIndex = 0;
  private melodyIndex = 3;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  private masterLevel(): number {
    return this.muted ? 0 : 0.45 * this.volumes.master;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyVolumes();
  }

  /** Each value 0..1. Safe to call before audio is unlocked. */
  public setVolumes(master: number, ambience: number, effects: number, music: number): void {
    this.volumes = { master, ambience, effects, music };
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterGain?.gain.setTargetAtTime(this.masterLevel(), now, 0.06);
    this.ambienceBus?.gain.setTargetAtTime(this.volumes.ambience, now, 0.06);
    this.effectsBus?.gain.setTargetAtTime(this.volumes.effects, now, 0.06);
    this.musicBus?.gain.setTargetAtTime(this.volumes.music * this.mood.level * 0.5, now, 0.4);
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public unlockAndStartAmbience(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterLevel();
      this.masterGain.connect(this.ctx.destination);
      this.ambienceBus = this.ctx.createGain();
      this.ambienceBus.gain.value = this.volumes.ambience;
      this.ambienceBus.connect(this.masterGain);
      this.effectsBus = this.ctx.createGain();
      this.effectsBus.gain.value = this.volumes.effects;
      this.effectsBus.connect(this.masterGain);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = this.volumes.music * this.mood.level * 0.5;
      this.musicBus.connect(this.masterGain);
      // Nobody hears the woods from another app or tab: stop the synth
      // there so the phone's processor can rest.
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) void this.ctx.suspend();
        else void this.ctx.resume();
      });
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.ambientStarted) {
      this.startWoodlandAmbience();
      this.ambientStarted = true;
      this.nextBeatAt = this.ctx.currentTime + 0.6;
      this.lastTick = this.ctx.currentTime;
      this.tickTimer = window.setInterval(() => this.tick(), 120);
    }
  }

  /**
   * Tell the soundscape what the world looks like. Cheap to call every frame:
   * levels only move when they change noticeably.
   */
  public setSoundscape(input: SoundscapeInput): void {
    const next = soundscapeLevels(input);
    const prev = this.levels;
    this.levels = next;
    const prevMusic = this.mood.level;
    this.mood = musicMood(input.onTitle ? 'summer' : input.season, input.onTitle ? 0 : input.night, input.rain);
    if (!this.ctx) return;
    const changed =
      Math.abs(next.breeze - prev.breeze) > 0.01 ||
      Math.abs(next.rain - prev.rain) > 0.01 ||
      Math.abs(next.wind - prev.wind) > 0.01 ||
      next.muffle !== prev.muffle ||
      Math.abs(this.mood.level - prevMusic) > 0.02;
    if (changed) this.applyLayerLevels();
  }

  private applyLayerLevels(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const l = this.levels;
    this.breezeGain?.gain.setTargetAtTime(l.breeze, now, 0.8);
    this.rainGain?.gain.setTargetAtTime(l.rain * 0.9, now, 0.8);
    this.windGain?.gain.setTargetAtTime(l.wind * 0.8, now, 1.2);
    this.outdoorFilter?.frequency.setTargetAtTime(l.muffle, now, 0.15);
    this.musicBus?.gain.setTargetAtTime(this.volumes.music * this.mood.level * 0.5, now, 1.5);
  }

  /** Runs a few times a second: random wildlife calls and the music scheduler. */
  private tick(): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const dt = Math.min(0.5, now - this.lastTick);
    this.lastTick = now;
    const l = this.levels;
    if (Math.random() < l.birds * dt) this.playBirdCall();
    if (Math.random() < l.crickets * dt) this.playCricketBurst();
    if (Math.random() < l.owl * dt) this.playOwlHoot();
    this.scheduleMusic(now);
  }

  private makeNoiseBuffer(seconds: number, brown: boolean): AudioBuffer {
    const ctx = this.ctx as AudioContext;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      if (brown) {
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 2.2;
      } else {
        data[i] = white * 0.5;
      }
    }
    return buffer;
  }

  private loopNoise(buffer: AudioBuffer, filter: BiquadFilterNode, gain: GainNode): void {
    const ctx = this.ctx as AudioContext;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    // Start each loop at a different point so layers sharing a buffer don't phase.
    src.connect(filter);
    filter.connect(gain);
    src.start(ctx.currentTime, Math.random() * buffer.duration);
  }

  /** Short pitched chirps, two or three notes. */
  private playBirdCall(): void {
    if (!this.ctx || !this.creatureGain) return;
    const ctx = this.ctx;
    const notes = 2 + Math.floor(Math.random() * 3);
    const base = 2200 + Math.random() * 1600;
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.random() * 1.6 - 0.8;
    pan.connect(this.creatureGain);
    for (let i = 0; i < notes; i++) {
      const start = ctx.currentTime + i * (0.09 + Math.random() * 0.05);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const f = base * (0.9 + Math.random() * 0.25);
      osc.frequency.setValueAtTime(f, start);
      osc.frequency.exponentialRampToValueAtTime(f * (Math.random() < 0.5 ? 1.35 : 0.75), start + 0.07);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.035, start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.08);
      osc.connect(g);
      g.connect(pan);
      osc.start(start);
      osc.stop(start + 0.1);
    }
  }

  /** A cricket: a quick train of high pulses. */
  private playCricketBurst(): void {
    if (!this.ctx || !this.creatureGain) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + Math.random() * 0.1;
    const pulses = 3 + Math.floor(Math.random() * 4);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.random() * 1.8 - 0.9;
    osc.type = 'sine';
    osc.frequency.value = 4300 + Math.random() * 500;
    g.gain.setValueAtTime(0, start);
    for (let i = 0; i < pulses; i++) {
      const t = start + i * 0.055;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.012, t + 0.008);
      g.gain.linearRampToValueAtTime(0, t + 0.03);
    }
    osc.connect(g);
    g.connect(pan);
    pan.connect(this.creatureGain);
    osc.start(start);
    osc.stop(start + pulses * 0.055 + 0.05);
  }

  /** A soft two-note owl call, far away. */
  private playOwlHoot(): void {
    if (!this.ctx || !this.creatureGain) return;
    const ctx = this.ctx;
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.random() * 1.4 - 0.7;
    pan.connect(this.creatureGain);
    const hoot = (start: number, freq: number, dur: number) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 1.04, start);
      osc.frequency.exponentialRampToValueAtTime(freq, start + dur);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.05, start + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(g);
      g.connect(pan);
      osc.start(start);
      osc.stop(start + dur + 0.05);
    };
    const t = ctx.currentTime + 0.05;
    hoot(t, 370, 0.35);
    hoot(t + 0.55, 340, 0.6);
  }

  /** Schedules music a little ahead of time so timers never stutter it. */
  private scheduleMusic(now: number): void {
    if (!this.ctx || !this.musicBus) return;
    const m = this.mood;
    if (this.nextBeatAt < now) this.nextBeatAt = now + 0.05;
    while (this.nextBeatAt < now + 0.4) {
      const t = this.nextBeatAt;
      const barBeat = this.beatIndex % 8;
      const chord = m.chords[Math.floor(this.beatIndex / 8) % m.chords.length];
      if (barBeat === 0) this.playPadChord(t, chord, m);
      // A music-box melody, sparser at night and in the rain; it rests every few bars.
      const phrase = Math.floor(this.beatIndex / 16) % 4;
      if (phrase !== 3 && barBeat !== 7 && Math.random() < m.density) {
        this.melodyIndex = nextMelodyIndex(this.melodyIndex, m.scale.length, Math.random(), Math.random());
        this.playMusicBoxNote(t, semitone(m.root * 2, m.scale[this.melodyIndex]));
      }
      this.beatIndex++;
      this.nextBeatAt += m.beat;
    }
  }

  private playPadChord(start: number, chord: number[], m: MusicMood): void {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;
    const dur = m.beat * 8 + 1.2;
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(0.06, start + 1.6);
    g.gain.setValueAtTime(0.06, start + dur - 1.6);
    g.gain.linearRampToValueAtTime(0.0001, start + dur);
    lp.connect(g);
    g.connect(this.musicBus);
    const voices = [chord[0] - 12, ...chord];
    for (const step of voices) {
      for (const detune of [-4, 4]) {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = semitone(m.root, step);
        osc.detune.value = detune;
        osc.connect(lp);
        osc.start(start);
        osc.stop(start + dur + 0.05);
      }
    }
  }

  private playMusicBoxNote(start: number, freq: number): void {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;
    const partials: Array<[number, number, number]> = [
      [1, 0.09, 1.6],
      [2, 0.03, 0.7],
      [3.01, 0.012, 0.35],
    ];
    for (const [mul, vol, dur] of partials) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq * mul;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(vol, start + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(g);
      g.connect(this.musicBus);
      osc.start(start);
      osc.stop(start + dur + 0.05);
    }
  }

  public setAmbienceActive(active: boolean): void {
    if (!this.ctx || !this.ambientGain) return;
    this.ambientGain.gain.setTargetAtTime(active ? 0.14 : 0.05, this.ctx.currentTime, 0.25);
  }

  private startWoodlandAmbience(): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    // Master ambient level (quiet on the title and in menus), then a shared
    // lowpass that cabin walls close down, then the layers.
    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.value = 0.04;
    this.ambientGain.connect(this.ambienceBus ?? this.masterGain);
    this.outdoorFilter = ctx.createBiquadFilter();
    this.outdoorFilter.type = 'lowpass';
    this.outdoorFilter.frequency.value = this.levels.muffle;
    this.outdoorFilter.connect(this.ambientGain);

    const brown = this.makeNoiseBuffer(3, true);
    const white = this.makeNoiseBuffer(2, false);

    // Soft breeze bed.
    this.breezeGain = ctx.createGain();
    this.breezeGain.gain.value = this.levels.breeze;
    this.breezeGain.connect(this.outdoorFilter);
    const breezeFilter = ctx.createBiquadFilter();
    breezeFilter.type = 'lowpass';
    breezeFilter.frequency.value = 380;
    this.loopNoise(brown, breezeFilter, this.breezeGain);

    // Rain: bright hiss on leaves and the porch roof.
    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = this.levels.rain;
    this.rainGain.connect(this.outdoorFilter);
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 2400;
    rainFilter.Q.value = 0.5;
    this.loopNoise(white, rainFilter, this.rainGain);

    // Winter wind: low noise whose filter drifts slowly, so it gusts.
    this.windGain = ctx.createGain();
    this.windGain.gain.value = this.levels.wind;
    this.windGain.connect(this.outdoorFilter);
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 520;
    windFilter.Q.value = 1.4;
    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();
    lfo.frequency.value = 0.09;
    lfoDepth.gain.value = 260;
    lfo.connect(lfoDepth);
    lfoDepth.connect(windFilter.frequency);
    lfo.start();
    this.loopNoise(brown, windFilter, this.windGain);

    // Birds, crickets and owls are one-shot calls through this.
    this.creatureGain = ctx.createGain();
    this.creatureGain.gain.value = 1.6;
    this.creatureGain.connect(this.outdoorFilter);
  }

  /** A soft step that sounds like what the player walks on (Phase 4.5). */
  public playFootstep(surface: Surface): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const pitchVar = 0.92 + Math.random() * 0.16;
    const look = FOOTSTEP_LOOK[surface];

    osc.type = look.wave;
    osc.frequency.setValueAtTime(look.from * pitchVar, now);
    osc.frequency.exponentialRampToValueAtTime(look.to, now + look.length * 0.9);

    gain.gain.setValueAtTime(look.gain, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + look.length);

    osc.connect(gain);
    gain.connect(this.effectsBus ?? this.masterGain);
    osc.start(now);
    osc.stop(now + look.length + 0.005);
  }

  public playHop(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.11);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.effectsBus ?? this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playGatherChime(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const notes = [523.25, 659.25, 783.99, 880.0];
    const base = notes[Math.floor(Math.random() * notes.length)] * (0.96 + Math.random() * 0.08);
    this.playBellNote(base, 0.14, 0.35, 0);
    this.playBellNote(base * 1.25, 0.1, 0.42, 0.06);
  }

  public playBrewTeaChord(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const chord = [392.0, 493.88, 587.33, 783.99];
    chord.forEach((freq, idx) => {
      this.playBellNote(freq, 0.12, 0.85, idx * 0.07);
    });
  }

  public playPlaceDecor(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.09);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.effectsBus ?? this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
    this.playBellNote(587.33, 0.1, 0.4, 0.04);
  }

  public playRelaxSwell(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const chord = [261.63, 329.63, 392.0, 523.25];
    chord.forEach((freq, idx) => {
      this.playBellNote(freq, 0.08, 1.35, idx * 0.12);
    });
  }

  public playCoinChime(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    this.playBellNote(880.0, 0.11, 0.22, 0);
    this.playBellNote(1174.66, 0.12, 0.34, 0.06);
  }

  private playBellNote(freq: number, volume: number, duration: number, delay: number): void {
    if (!this.ctx || !this.masterGain) return;
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    osc.connect(gain);
    gain.connect(this.effectsBus ?? this.masterGain);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  public dispose(): void {
    if (this.tickTimer !== null) {
      window.clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

/** Footstep tone per surface: grass is soft and low, wood knocks, stone clicks, water plops. */
const FOOTSTEP_LOOK: Record<Surface, { wave: OscillatorType; from: number; to: number; length: number; gain: number }> = {
  grass: { wave: 'sine', from: 95, to: 42, length: 0.07, gain: 0.06 },
  wood: { wave: 'triangle', from: 155, to: 42, length: 0.07, gain: 0.06 },
  stone: { wave: 'triangle', from: 260, to: 120, length: 0.045, gain: 0.05 },
  water: { wave: 'sine', from: 180, to: 420, length: 0.11, gain: 0.05 },
};
