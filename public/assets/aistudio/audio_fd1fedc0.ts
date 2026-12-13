import type { SoundName } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(val: boolean): void {
    this.muted = val;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensure(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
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
          // Warm earthy frame drum double tap
          this.tone(132, 76, 0.16, 'sine', 0.1, 0);
          this.noise(0.07, 420, 0.045, 0, 1.0);
          this.tone(168, 98, 0.18, 'sine', 0.085, 0.12);
          break;
        case 'turn_late':
          // Bright resonant bronze fifth chime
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
