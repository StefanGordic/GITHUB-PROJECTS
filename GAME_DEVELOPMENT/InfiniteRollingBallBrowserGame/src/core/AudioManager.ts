/**
 * AudioManager – everything is synthesised with the Web Audio API, so the game ships with
 * zero audio assets. Any sound can be replaced by a real file through `AUDIO_FILES`
 * in constants.ts (the file is decoded at start-up and used instead of the synth).
 *
 * Graph:
 *   music voices → musicBus → musicFilter (low-pass, muffles on pause) ┐
 *   sfx voices   → sfxBus ───────────────────────────────────────────── ├→ master → compressor → out
 *   roll/wind loops → loopBus → sfxBus                                   ┘
 */
import { AUDIO_FILES } from '../utils/constants';
import { clamp } from '../utils/math';

export type SfxName =
  | 'jump' | 'land' | 'crash' | 'fall' | 'boost' | 'slow' | 'gameover' | 'gem'
  | 'click' | 'unlock' | 'nearmiss' | 'tick' | 'go' | 'highscore' | 'combo';

const midi = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);

// Am – F – C – G (classic synthwave progression), as MIDI notes
const CHORDS = [
  [57, 60, 64],
  [53, 57, 60],
  [48, 52, 55],
  [55, 59, 62],
];
const BASS = [33, 29, 36, 31];

export class AudioManager {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private musicFilter!: BiquadFilterNode;
  private sfxBus!: GainNode;
  private drumBus!: GainNode;
  private bassBus!: GainNode;
  private arpBus!: GainNode;
  private noise!: AudioBuffer;
  private readonly buffers = new Map<string, AudioBuffer>();

  // rolling loop
  private rollGain!: GainNode;
  private rollFilter!: BiquadFilterNode;
  private rumble!: OscillatorNode;
  private rumbleGain!: GainNode;
  private windGain!: GainNode;
  private rollFileSrc: AudioBufferSourceNode | null = null;

  // music scheduler
  private musicTimer: number | null = null;
  private nextNoteTime = 0;
  private step = 0;
  private musicFileSrc: AudioBufferSourceNode | null = null;
  private readonly bpm = 112;

  private vol = { master: 0.8, music: 0.6, sfx: 0.8 };

  /** Must be called from a user gesture (browser autoplay policy). Safe to call repeatedly. */
  unlock(): void {
    if (!this.ctx) this.build();
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  private build(): void {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    this.ctx = ctx;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    comp.connect(ctx.destination);

    this.master = ctx.createGain();
    this.master.connect(comp);

    this.musicFilter = ctx.createBiquadFilter();
    this.musicFilter.type = 'lowpass';
    this.musicFilter.frequency.value = 18000;
    this.musicFilter.connect(this.master);
    this.musicBus = ctx.createGain();
    this.musicBus.connect(this.musicFilter);

    this.sfxBus = ctx.createGain();
    this.sfxBus.connect(this.master);

    // music sub-buses so intensity can be faded per layer
    this.drumBus = ctx.createGain();
    this.drumBus.gain.value = 0;
    this.drumBus.connect(this.musicBus);
    this.bassBus = ctx.createGain();
    this.bassBus.gain.value = 0;
    this.bassBus.connect(this.musicBus);
    this.arpBus = ctx.createGain();
    this.arpBus.gain.value = 0.8;
    const delay = ctx.createDelay(1);
    delay.delayTime.value = (60 / this.bpm) * 0.75;
    const fb = ctx.createGain();
    fb.gain.value = 0.32;
    const delayLp = ctx.createBiquadFilter();
    delayLp.frequency.value = 2500;
    this.arpBus.connect(this.musicBus);
    this.arpBus.connect(delay);
    delay.connect(delayLp);
    delayLp.connect(fb);
    fb.connect(delay);
    delayLp.connect(this.musicBus);

    // 2 s of white noise, reused by every noise-based sound
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    this.buildLoops();
    this.applyVolumes();
    void this.loadFiles();
  }

  private buildLoops(): void {
    const ctx = this.ctx!;
    // rolling: band-passed noise + low rumble oscillator, both scaled by speed
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    this.rollFilter = ctx.createBiquadFilter();
    this.rollFilter.type = 'bandpass';
    this.rollFilter.Q.value = 1.4;
    this.rollFilter.frequency.value = 300;
    this.rollGain = ctx.createGain();
    this.rollGain.gain.value = 0;
    src.connect(this.rollFilter).connect(this.rollGain).connect(this.sfxBus);
    src.start();

    this.rumble = ctx.createOscillator();
    this.rumble.type = 'triangle';
    this.rumble.frequency.value = 40;
    this.rumbleGain = ctx.createGain();
    this.rumbleGain.gain.value = 0;
    this.rumble.connect(this.rumbleGain).connect(this.sfxBus);
    this.rumble.start();

    // wind: high-passed noise, louder at speed
    const wsrc = ctx.createBufferSource();
    wsrc.buffer = this.noise;
    wsrc.loop = true;
    wsrc.playbackRate.value = 0.7;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    wsrc.connect(hp).connect(this.windGain).connect(this.sfxBus);
    wsrc.start();
  }

  /** Optional audio files (AUDIO_FILES) replace synthesised sounds once decoded. */
  private async loadFiles(): Promise<void> {
    const ctx = this.ctx!;
    await Promise.all(
      Object.entries(AUDIO_FILES).map(async ([name, url]) => {
        if (!url) return;
        try {
          const res = await fetch(url);
          const buf = await ctx.decodeAudioData(await res.arrayBuffer());
          this.buffers.set(name, buf);
        } catch (e) {
          console.warn(`[Audio] could not load ${url}, using synth`, e);
        }
      }),
    );
    if (this.buffers.has('roll')) {
      this.rollFileSrc = ctx.createBufferSource();
      this.rollFileSrc.buffer = this.buffers.get('roll')!;
      this.rollFileSrc.loop = true;
      this.rollFileSrc.connect(this.rollGain);
      this.rollFileSrc.start();
    }
    if (this.musicTimer !== null && this.buffers.has('music')) {
      this.stopMusic();
      this.startMusic();
    }
  }

  // ───────────────────────────── volumes ─────────────────────────────

  setVolumes(master: number, music: number, sfx: number): void {
    this.vol.master = clamp(master / 100, 0, 1);
    this.vol.music = clamp(music / 100, 0, 1);
    this.vol.sfx = clamp(sfx / 100, 0, 1);
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // squared curve feels more natural than linear for loudness
    this.master.gain.setTargetAtTime(this.vol.master * this.vol.master, t, 0.03);
    this.musicBus.gain.setTargetAtTime(this.vol.music * this.vol.music * 0.55, t, 0.03);
    this.sfxBus.gain.setTargetAtTime(this.vol.sfx * this.vol.sfx, t, 0.03);
  }

  // ───────────────────────────── music ─────────────────────────────

  startMusic(): void {
    if (!this.ctx) return;
    if (this.buffers.has('music')) {
      if (this.musicFileSrc) return;
      this.musicFileSrc = this.ctx.createBufferSource();
      this.musicFileSrc.buffer = this.buffers.get('music')!;
      this.musicFileSrc.loop = true;
      this.musicFileSrc.connect(this.musicBus);
      this.musicFileSrc.start();
      return;
    }
    if (this.musicTimer !== null) return;
    this.nextNoteTime = this.ctx.currentTime + 0.1;
    this.step = 0;
    // Look-ahead scheduler: every 25 ms schedule all notes that fall in the next 120 ms.
    this.musicTimer = window.setInterval(() => this.scheduleMusic(), 25);
  }

  stopMusic(): void {
    if (this.musicTimer !== null) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
    this.musicFileSrc?.stop();
    this.musicFileSrc = null;
  }

  /** 0 = menu (pad + arp), 1 = gameplay (adds drums and bass). */
  setMusicIntensity(level: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.drumBus.gain.setTargetAtTime(level, t, 0.4);
    this.bassBus.gain.setTargetAtTime(level, t, 0.4);
  }

  /** Low-pass the music (pause / game over). */
  setMuffled(on: boolean): void {
    if (!this.ctx) return;
    this.musicFilter.frequency.setTargetAtTime(on ? 700 : 18000, this.ctx.currentTime, 0.15);
  }

  private scheduleMusic(): void {
    const ctx = this.ctx!;
    const sixteenth = 60 / this.bpm / 4;
    while (this.nextNoteTime < ctx.currentTime + 0.12) {
      this.playStep(this.step, this.nextNoteTime, sixteenth);
      this.nextNoteTime += sixteenth;
      this.step++;
    }
  }

  private playStep(step: number, t: number, len: number): void {
    const s = step % 16;
    const bar = Math.floor(step / 16) % 4;
    const chord = CHORDS[bar];

    // arpeggio (16ths), octave jump every 3 notes
    const note = chord[s % 3] + 12 + (Math.floor(s / 3) % 2) * 12;
    this.tone(this.arpBus, 'square', midi(note), t, len * 0.9, 0.035, 0.004, 3200);

    // pad on bar start
    if (s === 0) {
      for (const n of chord) {
        this.tone(this.musicBus, 'sawtooth', midi(n), t, len * 16, 0.018, 0.6, 1100, 4);
        this.tone(this.musicBus, 'sawtooth', midi(n) * 1.005, t, len * 16, 0.018, 0.6, 1100, -4);
      }
    }
    // bass (8ths, octave pop on the "and" of beat 4)
    if (s % 2 === 0) {
      const b = BASS[bar] + (s === 14 ? 12 : 0);
      this.tone(this.bassBus, 'sawtooth', midi(b), t, len * 1.8, 0.11, 0.005, 420);
    }
    // drums
    if (s % 4 === 0) this.kick(t);
    if (s === 4 || s === 12) this.snare(t);
    if (s % 2 === 1) this.hat(t, s % 4 === 3 ? 0.05 : 0.03);
  }

  private tone(
    out: AudioNode, type: OscillatorType, freq: number, t: number, dur: number,
    gain: number, attack: number, cutoff: number, detune = 0,
  ): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.detune.value = detune;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = cutoff;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f).connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private kick(t: number): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g).connect(this.drumBus);
    o.start(t);
    o.stop(t + 0.32);
  }

  private snare(t: number): void {
    this.noiseHit(this.drumBus, t, 0.18, 0.16, 'bandpass', 1900, 0.8);
    this.tone(this.drumBus, 'triangle', 190, t, 0.1, 0.08, 0.002, 2000);
  }

  private hat(t: number, gain: number): void {
    this.noiseHit(this.drumBus, t, 0.05, gain, 'highpass', 7000, 0.7);
  }

  private noiseHit(out: AudioNode, t: number, dur: number, gain: number, type: BiquadFilterType, freq: number, q: number): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(out);
    src.start(t, Math.random() * 1.5);
    src.stop(t + dur + 0.02);
  }

  private sweep(type: OscillatorType, f0: number, f1: number, t: number, dur: number, gain: number): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  // ───────────────────────────── sfx ─────────────────────────────

  play(name: SfxName, intensity = 1): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const file = this.buffers.get(name);
    if (file) {
      const src = ctx.createBufferSource();
      src.buffer = file;
      const g = ctx.createGain();
      g.gain.value = intensity;
      src.connect(g).connect(this.sfxBus);
      src.start();
      return;
    }
    const t = ctx.currentTime;
    switch (name) {
      case 'jump':
        this.sweep('sine', 260, 720, t, 0.18, 0.28);
        this.sweep('triangle', 520, 1300, t, 0.12, 0.08);
        break;
      case 'land':
        this.sweep('sine', 120, 45, t, 0.18, 0.35 * intensity);
        this.noiseHit(this.sfxBus, t, 0.12, 0.12 * intensity, 'lowpass', 900, 0.7);
        break;
      case 'crash':
        this.noiseHit(this.sfxBus, t, 0.9, 0.7, 'lowpass', 2600, 0.5);
        this.noiseHit(this.sfxBus, t, 0.25, 0.4, 'bandpass', 5000, 1.5);
        this.sweep('sawtooth', 180, 30, t, 0.7, 0.35);
        this.sweep('sine', 90, 25, t, 0.9, 0.6);
        break;
      case 'fall':
        this.sweep('sine', 700, 60, t, 1.2, 0.25);
        this.sweep('triangle', 350, 40, t + 0.05, 1.2, 0.12);
        break;
      case 'boost':
        this.sweep('sawtooth', 160, 1400, t, 0.45, 0.13);
        this.sweep('square', 320, 2400, t + 0.05, 0.35, 0.05);
        this.noiseHit(this.sfxBus, t, 0.5, 0.15, 'bandpass', 3000, 0.6);
        break;
      case 'slow':
        this.sweep('sawtooth', 600, 90, t, 0.5, 0.14);
        this.sweep('sine', 300, 60, t, 0.5, 0.2);
        break;
      case 'gameover': {
        const notes = [64, 60, 57, 52];
        notes.forEach((n, i) => this.tone(this.sfxBus, 'triangle', midi(n), t + i * 0.18, 0.5, 0.18, 0.01, 3000));
        this.tone(this.sfxBus, 'sawtooth', midi(40), t + 0.72, 1.4, 0.1, 0.02, 800);
        break;
      }
      case 'highscore': {
        const notes = [72, 76, 79, 84, 88];
        notes.forEach((n, i) => this.tone(this.sfxBus, 'square', midi(n), t + i * 0.09, 0.35, 0.08, 0.005, 5000));
        break;
      }
      case 'gem': {
        const base = 84 + Math.min(7, Math.round(intensity));
        this.tone(this.sfxBus, 'sine', midi(base), t, 0.25, 0.2, 0.003, 9000);
        this.tone(this.sfxBus, 'sine', midi(base + 7), t + 0.06, 0.3, 0.14, 0.003, 9000);
        break;
      }
      case 'combo':
        this.tone(this.sfxBus, 'square', midi(76 + intensity * 2), t, 0.12, 0.06, 0.003, 6000);
        break;
      case 'click':
        this.tone(this.sfxBus, 'square', 880, t, 0.06, 0.06, 0.002, 5000);
        break;
      case 'unlock': {
        const notes = [67, 71, 74, 79];
        notes.forEach((n, i) => this.tone(this.sfxBus, 'triangle', midi(n), t + i * 0.07, 0.4, 0.12, 0.005, 6000));
        break;
      }
      case 'nearmiss':
        this.noiseHit(this.sfxBus, t, 0.35, 0.3, 'bandpass', 2200, 2.5);
        this.sweep('sine', 900, 1600, t, 0.15, 0.06);
        break;
      case 'tick':
        this.tone(this.sfxBus, 'square', 660, t, 0.12, 0.12, 0.002, 4000);
        break;
      case 'go':
        this.tone(this.sfxBus, 'square', 1320, t, 0.35, 0.14, 0.002, 6000);
        this.tone(this.sfxBus, 'square', 990, t, 0.35, 0.08, 0.002, 6000);
        break;
    }
  }

  /**
   * Continuous sounds, called every frame.
   * @param speed ball speed m/s   @param grounded ball touching ground   @param active false → fade out
   */
  updateLoops(speed: number, grounded: boolean, active: boolean): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const n = clamp(speed / 40, 0, 1.4);
    // No synthesised rolling noise (it read as hiss). Only a real 'roll' file, if provided, plays here.
    const roll = this.rollFileSrc && active && grounded ? 0.08 + n * 0.32 : 0;
    this.rollGain.gain.setTargetAtTime(roll, t, 0.05);
    this.rollFilter.frequency.setTargetAtTime(180 + n * 900, t, 0.1);
    if (this.rollFileSrc) this.rollFileSrc.playbackRate.setTargetAtTime(0.6 + n * 0.9, t, 0.1);
    this.rumble.frequency.setTargetAtTime(28 + n * 60, t, 0.1);
    this.rumbleGain.gain.setTargetAtTime(active && grounded ? 0.03 + n * 0.05 : 0, t, 0.08); // soft low hum, no hiss
    this.windGain.gain.setTargetAtTime(active ? n * n * 0.02 : 0, t, 0.2); // barely audible, only at top speed
  }
}
