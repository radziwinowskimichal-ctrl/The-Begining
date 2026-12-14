import type { EraId, SoundName } from './types';

export type MusicScene = 'none' | 'menu' | 'playing';

// Frequencies (Hz) in D Dorian / Pentatonic / Aeolian palette
const NOTE = {
  A1: 55.0,
  Bb1: 58.27,
  C2: 65.41,
  D2: 73.42,
  E2: 82.41,
  F2: 87.31,
  G2: 98.0,
  A2: 110.0,
  Bb2: 116.54,
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  Bb3: 233.08,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
} as const;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private tabHidden = false;

  private musicScene: MusicScene = 'none';
  private musicEra: EraId = 0;
  private musicMaster: GainNode | null = null;
  private musicDry: GainNode | null = null;
  private musicEcho: GainNode | null = null;
  private musicTimer: number | null = null;
  private nextStepTime = 0;
  private stepIdx = 0;

  public setMuted(val: boolean): void {
    this.muted = val;
    this.syncMusicGain();
    if (!val && this.musicScene !== 'none') {
      this.tryStartMusicLoop();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVisibilityHidden(hidden: boolean): void {
    this.tabHidden = hidden;
    this.syncMusicGain();
    if (!hidden && !this.muted && this.musicScene !== 'none') {
      this.tryStartMusicLoop();
    }
  }

  public setMusicScene(scene: MusicScene, era: EraId = 0): void {
    const changed = this.musicScene !== scene;
    this.musicScene = scene;
    this.musicEra = era;
    if (changed) {
      this.stepIdx = 0;
      if (this.ctx) {
        this.nextStepTime = this.ctx.currentTime + 0.08;
      }
    }
    this.syncMusicGain();
    if (scene !== 'none' && !this.muted && !this.tabHidden) {
      this.tryStartMusicLoop();
    } else if (scene === 'none') {
      this.stopMusicLoop();
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (this.muted) return;
    const ctx = this.ensureContext(true);
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume()
        .then(() => {
          this.syncMusicGain();
          if (this.musicScene !== 'none' && !this.muted && !this.tabHidden) {
            this.tryStartMusicLoop();
          }
        })
        .catch(() => {});
    } else {
      this.syncMusicGain();
      if (this.musicScene !== 'none' && !this.muted && !this.tabHidden) {
        this.tryStartMusicLoop();
      }
    }
  }

  public getMusicState(): {
    scene: MusicScene;
    era: EraId;
    muted: boolean;
    active: boolean;
  } {
    return {
      scene: this.musicScene,
      era: this.musicEra,
      muted: this.muted,
      active: Boolean(
        !this.muted &&
          !this.tabHidden &&
          this.musicScene !== 'none' &&
          this.musicTimer !== null &&
          this.ctx?.state === 'running'
      ),
    };
  }

  private ensureContext(createIfMissing = true): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx && createIfMissing) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  private ensureMusicBus(ctx: AudioContext): { dry: GainNode; echo: GainNode } | null {
    if (this.musicMaster && this.musicDry && this.musicEcho) {
      return { dry: this.musicDry, echo: this.musicEcho };
    }
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 2100;
    lowpass.Q.value = 0.65;
    lowpass.connect(master);

    const dry = ctx.createGain();
    dry.gain.value = 0.9;
    dry.connect(lowpass);

    const echo = ctx.createGain();
    echo.gain.value = 0.42;

    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.36;
    const echoTone = ctx.createBiquadFilter();
    echoTone.type = 'lowpass';
    echoTone.frequency.value = 1350;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.28;

    echo.connect(delay);
    delay.connect(echoTone);
    echoTone.connect(lowpass);
    echoTone.connect(feedback);
    feedback.connect(delay);

    this.musicMaster = master;
    this.musicDry = dry;
    this.musicEcho = echo;
    return { dry, echo };
  }

  private syncMusicGain(): void {
    if (!this.ctx || !this.musicMaster) return;
    const now = this.ctx.currentTime;
    const shouldPlay = !this.muted && !this.tabHidden && this.musicScene !== 'none';
    const target = shouldPlay ? (this.musicScene === 'menu' ? 0.165 : 0.14) : 0;
    this.musicMaster.gain.cancelScheduledValues(now);
    this.musicMaster.gain.setTargetAtTime(target, now, shouldPlay ? 0.45 : 0.08);
  }

  private tryStartMusicLoop(): void {
    if (typeof window === 'undefined' || this.muted || this.tabHidden || this.musicScene === 'none') {
      return;
    }
    const ctx = this.ensureContext(true);
    if (!ctx) return;
    this.ensureMusicBus(ctx);
    this.syncMusicGain();

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    if (this.musicTimer === null) {
      this.nextStepTime = ctx.currentTime + 0.06;
      this.musicTimer = window.setInterval(() => this.schedulerTick(), 160);
    }
  }

  private stopMusicLoop(): void {
    if (typeof window !== 'undefined' && this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.syncMusicGain();
  }

  private schedulerTick(): void {
    if (!this.ctx || this.muted || this.tabHidden || this.musicScene === 'none') return;
    if (this.ctx.state !== 'running') return;

    const stepSec = this.musicScene === 'menu' ? 60 / 64 / 2 : 60 / 74 / 2; // 8th-note steps
    const lookAhead = 0.34;
    if (this.nextStepTime < this.ctx.currentTime) {
      this.nextStepTime = this.ctx.currentTime + 0.04;
    }
    while (this.nextStepTime < this.ctx.currentTime + lookAhead) {
      this.scheduleMusicStep(this.stepIdx, this.nextStepTime, stepSec);
      this.nextStepTime += stepSec;
      this.stepIdx = (this.stepIdx + 1) % 64;
    }
  }

  private musicPad(at: number, freq: number, duration: number, gainVal: number, type: OscillatorType = 'triangle'): void {
    if (!this.ctx) return;
    const bus = this.ensureMusicBus(this.ctx);
    if (!bus) return;

    const oscA = this.ctx.createOscillator();
    const oscB = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    oscA.type = type;
    oscB.type = 'sine';
    oscA.frequency.setValueAtTime(freq, at);
    oscB.frequency.setValueAtTime(freq * 1.003, at); // subtle chorus warmth

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.max(260, freq * 3.2), at);

    const fadeIn = Math.min(1.1, duration * 0.35);
    const fadeOut = Math.min(1.4, duration * 0.45);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(gainVal, at + fadeIn);
    g.gain.setValueAtTime(gainVal, Math.max(at + fadeIn, at + duration - fadeOut));
    g.gain.exponentialRampToValueAtTime(0.0001, at + duration);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(g);
    g.connect(bus.dry);
    g.connect(bus.echo);

    oscA.start(at);
    oscB.start(at);
    oscA.stop(at + duration + 0.05);
    oscB.stop(at + duration + 0.05);
  }

  private musicPluck(at: number, freq: number, duration: number, gainVal: number, brightness = 4.2): void {
    if (!this.ctx) return;
    const bus = this.ensureMusicBus(this.ctx);
    if (!bus) return;

    const osc = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = 'triangle';
    harmonic.type = 'sine';
    osc.frequency.setValueAtTime(freq, at);
    harmonic.frequency.setValueAtTime(freq * 2, at);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(3600, freq * brightness), at);
    filter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.4), at + duration);

    const harmGain = this.ctx.createGain();
    harmGain.gain.value = 0.22;

    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(gainVal, at + 0.016);
    g.gain.exponentialRampToValueAtTime(0.0001, at + duration);

    osc.connect(filter);
    harmonic.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(g);
    g.connect(bus.dry);
    g.connect(bus.echo);

    osc.start(at);
    harmonic.start(at);
    osc.stop(at + duration + 0.04);
    harmonic.stop(at + duration + 0.04);
  }

  private musicFlute(at: number, freq: number, duration: number, gainVal: number): void {
    if (!this.ctx) return;
    const bus = this.ensureMusicBus(this.ctx);
    if (!bus) return;

    const osc = this.ctx.createOscillator();
    const vib = this.ctx.createOscillator();
    const vibGain = this.ctx.createGain();
    const g = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.985, at);
    osc.frequency.exponentialRampToValueAtTime(freq, at + 0.09);

    vib.type = 'sine';
    vib.frequency.setValueAtTime(4.8, at);
    vibGain.gain.setValueAtTime(freq * 0.007, at);
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    const attack = Math.min(0.22, duration * 0.26);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(gainVal, at + attack);
    g.gain.setValueAtTime(gainVal * 0.88, Math.max(at + attack, at + duration * 0.72));
    g.gain.exponentialRampToValueAtTime(0.0001, at + duration);

    osc.connect(g);
    g.connect(bus.dry);
    g.connect(bus.echo);

    osc.start(at);
    vib.start(at);
    osc.stop(at + duration + 0.05);
    vib.stop(at + duration + 0.05);
  }

  private musicDrum(at: number, freq: number, gainVal: number, shaker = false): void {
    if (!this.ctx) return;
    const bus = this.ensureMusicBus(this.ctx);
    if (!bus) return;

    if (shaker) {
      const length = Math.max(1, Math.floor(this.ctx.sampleRate * 0.055));
      const buf = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 3200;
      bp.Q.value = 1.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(gainVal, at);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.055);
      src.connect(bp);
      bp.connect(g);
      g.connect(bus.dry);
      src.start(at);
      src.stop(at + 0.06);
      return;
    }

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, at);
    osc.frequency.exponentialRampToValueAtTime(Math.max(38, freq * 0.56), at + 0.22);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(gainVal, at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.24);
    osc.connect(g);
    g.connect(bus.dry);
    osc.start(at);
    osc.stop(at + 0.25);
  }

  private scheduleMusicStep(step: number, at: number, stepSec: number): void {
    if (this.musicScene === 'menu') {
      // "Świt Epok" — slow, evocative D-Dorian dawn theme (8 bars of 8 steps = 64 steps)
      const chordBar = Math.floor(step / 16); // 4 chords across 64 steps
      const padRoots = [NOTE.D2, NOTE.C2, NOTE.Bb1, NOTE.A1];
      const padFifths = [NOTE.A2, NOTE.G2, NOTE.F2, NOTE.E2];
      if (step % 16 === 0) {
        const dur = stepSec * 16.4;
        this.musicPad(at, padRoots[chordBar], dur, 0.22, 'triangle');
        this.musicPad(at, padFifths[chordBar], dur, 0.13, 'sine');
      }

      // Gentle ancient harp/lyre arpeggios
      const arp: (number | null)[] = [
        NOTE.D4, null, NOTE.A4, null, NOTE.F4, null, NOTE.E4, null,
        NOTE.D4, null, NOTE.A4, NOTE.C5, NOTE.A4, null, NOTE.F4, null,
        NOTE.C4, null, NOTE.G4, null, NOTE.E4, null, NOTE.G4, null,
        NOTE.C4, null, NOTE.G4, NOTE.B3, NOTE.G4, null, NOTE.E4, null,
        NOTE.Bb3, null, NOTE.F4, null, NOTE.D4, null, NOTE.F4, null,
        NOTE.Bb3, null, NOTE.F4, NOTE.A4, NOTE.F4, null, NOTE.D4, null,
        NOTE.A3, null, NOTE.E4, null, NOTE.C4, null, NOTE.E4, null,
        NOTE.A3, null, NOTE.E4, null, NOTE.A4, null, NOTE.E4, null,
      ];
      const arpNote = arp[step];
      if (arpNote) {
        this.musicPluck(at, arpNote, stepSec * 4.5, 0.14, 3.6);
      }

      // Expressive bamboo/bone flute melody with spacious rests
      const fluteNotes: Record<number, [number, number]> = {
        4: [NOTE.A4, 5.2],
        10: [NOTE.C5, 2.2],
        12: [NOTE.D5, 4.4],
        22: [NOTE.G4, 4.0],
        28: [NOTE.A4, 4.4],
        36: [NOTE.F4, 4.8],
        42: [NOTE.G4, 2.4],
        44: [NOTE.A4, 4.6],
        52: [NOTE.E4, 5.0],
        58: [NOTE.D4, 5.5],
      };
      const f = fluteNotes[step];
      if (f) {
        this.musicFlute(at, f[0], stepSec * f[1], 0.125);
      }

      // Deep distant ceremonial heartbeat drum
      if (step % 16 === 0) this.musicDrum(at, 86, 0.2);
      if (step % 16 === 10) this.musicDrum(at, 74, 0.12);
      return;
    }

    if (this.musicScene === 'playing') {
      // "Kronika Cywilizacji" — calm exploratory 4X civilization motif, voiced by era
      const era = this.musicEra;
      const bar = Math.floor(step / 16);
      const droneRoots =
        era === 0
          ? [NOTE.D2, NOTE.D2, NOTE.C2, NOTE.D2]
          : era === 1
          ? [NOTE.F2, NOTE.C2, NOTE.D2, NOTE.C2]
          : era === 2
          ? [NOTE.D2, NOTE.G2, NOTE.C2, NOTE.A1]
          : [NOTE.D2, NOTE.Bb1, NOTE.G2, NOTE.A1];
      const droneFifths =
        era === 0
          ? [NOTE.A2, NOTE.A2, NOTE.G2, NOTE.A2]
          : era === 1
          ? [NOTE.C3, NOTE.G2, NOTE.A2, NOTE.G2]
          : era === 2
          ? [NOTE.A2, NOTE.D3, NOTE.G2, NOTE.E2]
          : [NOTE.A2, NOTE.F2, NOTE.D3, NOTE.E2];

      if (step % 16 === 0) {
        const dur = stepSec * 16.3;
        this.musicPad(at, droneRoots[bar], dur, era >= 2 ? 0.19 : 0.16, era >= 2 ? 'triangle' : 'sine');
        this.musicPad(at, droneFifths[bar], dur, 0.11, 'sine');
      }

      // Plucked rhythm / ostinato layer
      const gamePluckByEra: (number | null)[][] = [
        // Era 0 Paleolithic: earthy pentatonic wooden lute & hearth stones
        [
          NOTE.D3, null, NOTE.A3, null, NOTE.F3, null, NOTE.G3, null,
          NOTE.D3, null, NOTE.A3, null, NOTE.C4, null, NOTE.A3, null,
          NOTE.D3, null, NOTE.F3, null, NOTE.A3, null, NOTE.G3, null,
          NOTE.C3, null, NOTE.G3, null, NOTE.D3, null, NOTE.A3, null,
          NOTE.C3, null, NOTE.G3, null, NOTE.E3, null, NOTE.G3, null,
          NOTE.C3, null, NOTE.G3, null, NOTE.C4, null, NOTE.G3, null,
          NOTE.D3, null, NOTE.A3, null, NOTE.F3, null, NOTE.C4, null,
          NOTE.D3, null, NOTE.A3, null, NOTE.F3, null, NOTE.D3, null,
        ],
        // Era 1 Neolithic: pastoral harvest chords
        [
          NOTE.F3, null, NOTE.C4, NOTE.A3, NOTE.F3, null, NOTE.C4, null,
          NOTE.F3, null, NOTE.C4, NOTE.E4, NOTE.C4, null, NOTE.A3, null,
          NOTE.C3, null, NOTE.G3, NOTE.E3, NOTE.G3, null, NOTE.C4, null,
          NOTE.C3, null, NOTE.G3, NOTE.C4, NOTE.G3, null, NOTE.E3, null,
          NOTE.D3, null, NOTE.A3, NOTE.F3, NOTE.A3, null, NOTE.D4, null,
          NOTE.D3, null, NOTE.A3, NOTE.F4, NOTE.D4, null, NOTE.A3, null,
          NOTE.C3, null, NOTE.G3, NOTE.E3, NOTE.G3, null, NOTE.B3, null,
          NOTE.C3, null, NOTE.G3, null, NOTE.E3, null, NOTE.G3, null,
        ],
        // Era 2 Bronze Age: Caravan & citadel motif
        [
          NOTE.D3, null, NOTE.A3, NOTE.D4, NOTE.F4, null, NOTE.D4, null,
          NOTE.D3, null, NOTE.A3, NOTE.C4, NOTE.A3, null, NOTE.F3, null,
          NOTE.G3, null, NOTE.D4, NOTE.B3, NOTE.G3, null, NOTE.D4, null,
          NOTE.G3, null, NOTE.D4, NOTE.G4, NOTE.D4, null, NOTE.A3, null,
          NOTE.C3, null, NOTE.G3, NOTE.C4, NOTE.E4, null, NOTE.C4, null,
          NOTE.C3, null, NOTE.G3, NOTE.C4, NOTE.G3, null, NOTE.E3, null,
          NOTE.A3, null, NOTE.E4, NOTE.C4, NOTE.A3, null, NOTE.E4, null,
          NOTE.A3, null, NOTE.E4, NOTE.A4, NOTE.E4, null, NOTE.C4, null,
        ],
        // Era 3 Classical Age: Marble Polis lyre & counterpoint
        [
          NOTE.D4, null, NOTE.A4, NOTE.F4, NOTE.D4, null, NOTE.A4, NOTE.E4,
          NOTE.D4, null, NOTE.A4, NOTE.C5, NOTE.A4, null, NOTE.F4, null,
          NOTE.Bb3, null, NOTE.F4, NOTE.D4, NOTE.F4, null, NOTE.Bb3, NOTE.D4,
          NOTE.Bb3, null, NOTE.F4, NOTE.A4, NOTE.F4, null, NOTE.D4, null,
          NOTE.G3, null, NOTE.D4, NOTE.Bb3, NOTE.D4, null, NOTE.G4, NOTE.D4,
          NOTE.G3, null, NOTE.D4, NOTE.F4, NOTE.D4, null, NOTE.Bb3, null,
          NOTE.A3, null, NOTE.E4, NOTE.C4, NOTE.A3, null, NOTE.E4, null,
          NOTE.A3, null, NOTE.E4, NOTE.A4, NOTE.E4, null, NOTE.C4, null,
        ],
      ];

      const pNote = gamePluckByEra[era][step];
      if (pNote) {
        this.musicPluck(at, pNote, stepSec * 3.4, 0.115, era >= 2 ? 4.8 : 3.4);
      }

      // Gentle wandering flute/chime phrases (leaves space so UI SFX stay distinct)
      const melody: Record<number, [number, number]> =
        era === 0
          ? { 8: [NOTE.D4, 3.6], 20: [NOTE.F4, 3.4], 38: [NOTE.G4, 3.8], 52: [NOTE.F4, 4.0], 58: [NOTE.D4, 4.2] }
          : era === 1
          ? { 6: [NOTE.A4, 3.8], 18: [NOTE.G4, 3.6], 34: [NOTE.F4, 4.0], 46: [NOTE.E4, 3.6], 56: [NOTE.G4, 4.2] }
          : era === 2
          ? { 4: [NOTE.A4, 4.0], 12: [NOTE.F4, 3.2], 24: [NOTE.G4, 3.8], 38: [NOTE.E4, 3.6], 52: [NOTE.A4, 4.4] }
          : { 4: [NOTE.A4, 4.0], 14: [NOTE.C5, 3.2], 24: [NOTE.D5, 4.2], 40: [NOTE.Bb3 * 2, 3.6], 54: [NOTE.A4, 4.8] };

      const m = melody[step];
      if (m) {
        this.musicFlute(at, m[0], stepSec * m[1], 0.095);
      }

      // Soft travel percussion
      if (step % 8 === 0) this.musicDrum(at, era === 0 ? 92 : 82, 0.15);
      if (step % 8 === 4 && era <= 2) this.musicDrum(at, 0, 0.022, true);
      if (step % 16 === 6) this.musicDrum(at, 78, 0.09);
    }
  }

  private ensure(): AudioContext | null {
    if (this.muted) return null;
    const ctx = this.ensureContext(true);
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.08,
    delay = 0
  ): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + Math.min(0.015, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noise(duration: number, filterFreq: number, gainVal = 0.06, delay = 0, q = 1.2): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  public play(name: SoundName): void {
    if (this.muted) return;
    try {
      switch (name) {
        case 'click':
          this.tone(520, 410, 0.055, 'triangle', 0.055);
          break;
        case 'select':
          this.tone(440, 590, 0.07, 'sine', 0.055);
          break;
        case 'move':
          this.tone(180, 120, 0.075, 'sine', 0.07);
          this.noise(0.055, 700, 0.032, 0.01, 0.9);
          break;
        case 'forage':
          this.noise(0.11, 1400, 0.04, 0, 1.5);
          this.tone(523, 659, 0.14, 'triangle', 0.065, 0.04);
          this.tone(784, 880, 0.16, 'sine', 0.05, 0.11);
          break;
        case 'build':
          this.tone(310, 220, 0.08, 'square', 0.038, 0);
          this.noise(0.06, 1800, 0.045, 0, 2);
          this.tone(420, 320, 0.09, 'square', 0.035, 0.11);
          this.tone(620, 740, 0.18, 'triangle', 0.055, 0.2);
          break;
        case 'found':
          this.tone(262, 262, 0.28, 'triangle', 0.08, 0);
          this.tone(330, 330, 0.28, 'triangle', 0.075, 0.08);
          this.tone(392, 392, 0.34, 'triangle', 0.075, 0.16);
          this.tone(523, 528, 0.48, 'sine', 0.085, 0.24);
          break;
        case 'pack':
          this.noise(0.14, 620, 0.055, 0, 0.9);
          this.tone(360, 240, 0.16, 'triangle', 0.065, 0.02);
          this.tone(290, 350, 0.14, 'sine', 0.05, 0.14);
          break;
        case 'attack_melee':
          this.noise(0.11, 2200, 0.08, 0, 1.8);
          this.tone(220, 92, 0.15, 'sawtooth', 0.065, 0.02);
          break;
        case 'attack_bow':
          this.tone(480, 220, 0.11, 'triangle', 0.065, 0);
          this.noise(0.08, 2800, 0.04, 0.03, 2.5);
          break;
        case 'attack_siege':
          this.tone(130, 56, 0.28, 'sawtooth', 0.085, 0);
          this.noise(0.24, 340, 0.1, 0.02, 0.8);
          break;
        case 'hit':
          this.tone(155, 72, 0.12, 'triangle', 0.08, 0);
          this.noise(0.09, 950, 0.06, 0, 1.1);
          break;
        case 'kill':
          this.tone(190, 68, 0.22, 'sawtooth', 0.065, 0);
          this.tone(392, 523, 0.2, 'triangle', 0.06, 0.12);
          break;
        case 'relic':
          [523, 659, 784, 1047].forEach((f, i) => {
            this.tone(f, f * 1.01, 0.28, 'sine', 0.068, i * 0.075);
          });
          break;
        case 'eureka':
          [587, 740, 880, 1175].forEach((f, i) => {
            this.tone(f, f, 0.3, 'triangle', 0.068, i * 0.065);
          });
          break;
        case 'spark':
          [440, 554, 659, 880].forEach((f, i) => {
            this.tone(f, f, 0.34, 'triangle', 0.072, i * 0.07);
          });
          break;
        case 'border':
          this.tone(330, 440, 0.22, 'sine', 0.045, 0);
          this.tone(494, 587, 0.24, 'sine', 0.04, 0.08);
          break;
        case 'trade':
          [523, 659, 587, 784].forEach((f, i) => {
            this.tone(f, f, 0.2, 'triangle', 0.06, i * 0.08);
          });
          break;
        case 'turn_early':
          this.tone(132, 76, 0.16, 'sine', 0.1, 0);
          this.noise(0.07, 420, 0.045, 0, 1.0);
          this.tone(168, 98, 0.18, 'sine', 0.085, 0.12);
          break;
        case 'turn_late':
          this.tone(293.66, 293.66, 0.32, 'triangle', 0.075, 0);
          this.tone(440, 440, 0.38, 'sine', 0.065, 0.09);
          break;
        case 'era_up':
          [261.6, 329.6, 392.0, 523.3, 659.3, 784.0].forEach((f, i) => {
            this.tone(f, f, 0.68, i < 3 ? 'triangle' : 'sine', 0.075, i * 0.085);
          });
          break;
        case 'victory':
          [392, 493.9, 587.3, 784, 987.8].forEach((f, i) => {
            this.tone(f, f, 0.72, 'triangle', 0.08, i * 0.1);
          });
          break;
        case 'defeat':
          [329.6, 293.7, 261.6, 196].forEach((f, i) => {
            this.tone(f, f * 0.98, 0.45, 'triangle', 0.07, i * 0.14);
          });
          break;
        case 'diplomacy':
          this.tone(349.2, 349.2, 0.22, 'triangle', 0.06, 0);
          this.tone(440, 523.3, 0.28, 'sine', 0.055, 0.11);
          break;
        case 'error':
          this.tone(210, 165, 0.12, 'triangle', 0.06);
          break;
      }
    } catch {
      // Ignore Web Audio edge errors in restricted tabs
    }
  }
}

export const sound = new SoundEngine();
