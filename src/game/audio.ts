export class CozyAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  /** Player volume buses: everything ambient goes through one, every effect through the other. */
  private ambienceBus: GainNode | null = null;
  private effectsBus: GainNode | null = null;
  private volumes = { master: 0.8, ambience: 0.8, effects: 0.8 };
  private ambientStarted = false;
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
  public setVolumes(master: number, ambience: number, effects: number): void {
    this.volumes = { master, ambience, effects };
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterGain?.gain.setTargetAtTime(this.masterLevel(), now, 0.06);
    this.ambienceBus?.gain.setTargetAtTime(this.volumes.ambience, now, 0.06);
    this.effectsBus?.gain.setTargetAtTime(this.volumes.effects, now, 0.06);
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
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.ambientStarted) {
      this.startWoodlandAmbience();
      this.ambientStarted = true;
    }
  }

  public setAmbienceActive(active: boolean): void {
    if (!this.ctx || !this.ambientGain) return;
    this.ambientGain.gain.setTargetAtTime(active ? 0.14 : 0.03, this.ctx.currentTime, 0.25);
  }

  private startWoodlandAmbience(): void {
    if (!this.ctx || !this.masterGain) return;
    // Soft filtered breeze bed using a looping noise buffer
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.02 * white) / 1.02;
      data[i] = lastOut * 2.2;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380;

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = 0.04;

    noise.connect(filter);
    filter.connect(this.ambientGain);
    this.ambientGain.connect(this.ambienceBus ?? this.masterGain);
    noise.start();
  }

  public playFootstep(onWood: boolean): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const pitchVar = 0.92 + Math.random() * 0.16;

    osc.type = onWood ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime((onWood ? 155 : 95) * pitchVar, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.065);

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    gain.connect(this.effectsBus ?? this.masterGain);
    osc.start(now);
    osc.stop(now + 0.075);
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
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
