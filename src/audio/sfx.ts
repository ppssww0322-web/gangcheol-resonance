import type { BattleEvent } from '../sim/state';

/** 효과음을 파일 없이 즉석에서 합성한다. 금속음은 서로 어긋난 높이의 울림을 겹쳐 만든다. */
export class Sfx {
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private noise!: AudioBuffer;
  private volume = 0.7;
  private hum: { gain: GainNode; osc: OscillatorNode; low: OscillatorNode } | null = null;

  /** 브라우저 규칙상 첫 클릭·터치 뒤에 불러야 소리가 난다. */
  unlock(): void {
    if (this.ctx) return void this.ctx.resume();
    try { this.ctx = new AudioContext({ latencyHint: 'interactive' }); } catch { return; }
    const c = this.ctx;
    const squeeze = c.createDynamicsCompressor();
    squeeze.threshold.value = -16;
    squeeze.ratio.value = 6;
    squeeze.attack.value = 0.002;
    squeeze.release.value = 0.12;
    this.out = c.createGain();
    this.out.gain.value = this.volume;
    squeeze.connect(this.out).connect(c.destination);
    this.bus = squeeze;
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  private bus!: AudioNode;

  setVolume(percent: number): void {
    this.volume = (percent / 100) ** 1.5;
    if (this.ctx) this.out.gain.value = this.volume;
  }

  private hiss(freq: number, to: number, time: number, gain: number, type: BiquadFilterType = 'bandpass', q = 1, delay = 0): void {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + time);
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + time);
    src.connect(f).connect(g).connect(this.bus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + time);
  }

  private tone(freq: number, to: number, time: number, gain: number, type: OscillatorType = 'sine', delay = 0, attack = 0.001): void {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + time);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0006, t + time);
    o.connect(g).connect(this.bus);
    o.start(t);
    o.stop(t + time);
  }

  private metal(base: number, time: number, gain: number): void {
    const r = 0.94 + Math.random() * 0.12;
    [1, 1.52, 2.31, 3.17, 4.63].forEach((k, i) => this.tone(base * k * r, base * k * r * 0.985, time / (1 + i * 0.35), gain / (1 + i * 0.7), i % 2 ? 'triangle' : 'sine'));
  }

  private boom(gain: number, time: number): void {
    this.tone(120, 34, time, gain, 'sine');
    this.hiss(900, 70, time * 0.9, gain * 0.7, 'lowpass');
  }

  ui(high = false): void { this.metal(high ? 880 : 620, 0.09, 0.09); }

  charge(on: boolean): void {
    const c = this.ctx;
    if (!c) return;
    if (on && !this.hum) {
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.0001, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.13, c.currentTime + 0.25);
      const osc = c.createOscillator();
      const low = c.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(150, c.currentTime);
      osc.frequency.linearRampToValueAtTime(430, c.currentTime + 2.2);
      low.frequency.value = 62;
      osc.connect(gain);
      low.connect(gain);
      gain.connect(this.bus);
      osc.start();
      low.start();
      this.hum = { gain, osc, low };
    } else if (!on && this.hum) {
      const { gain, osc, low } = this.hum;
      gain.gain.cancelScheduledValues(c.currentTime);
      gain.gain.setTargetAtTime(0.0001, c.currentTime, 0.04);
      osc.stop(c.currentTime + 0.25);
      low.stop(c.currentTime + 0.25);
      this.hum = null;
    }
  }

  play(e: BattleEvent): void {
    switch (e.k) {
      case 'hit':
        if (e.n >= 9) {
          this.boom(0.95, 0.42);
          this.metal(185, 0.55, 0.3);
          this.hiss(4200, 500, 0.13, 0.55, 'bandpass', 0.7);
        } else {
          this.tone(210, 62, 0.1, 0.6);
          this.hiss(2800, 700, 0.07, 0.5, 'bandpass', 0.8);
          this.metal(390 + e.n * 12, 0.14, 0.12);
        }
        break;
      case 'guard': this.metal(520, 0.24, 0.16); this.hiss(1900, 900, 0.06, 0.25); break;
      case 'break': this.boom(0.9, 0.5); this.metal(300, 0.9, 0.26); this.hiss(6000, 900, 0.4, 0.5, 'highpass'); break;
      case 'wall': this.boom(1, 0.6); this.metal(120, 0.8, 0.3); break;
      case 'land': if (e.n) this.boom(e.n === 2 ? 0.9 : 0.5, 0.3); else this.tone(120, 60, 0.07, 0.22); break;
      case 'dash': this.hiss(500, 5200, 0.26, 0.42, 'bandpass', 1.4); this.tone(130, 620, 0.2, 0.16, 'sawtooth'); break;
      case 'clash': this.boom(0.9, 0.45); this.metal(440, 0.8, 0.3); break;
      case 'sub': if (e.n) { this.hiss(3800, 600, 0.2, 0.42, 'bandpass', 0.8); this.tone(900, 220, 0.14, 0.16, 'triangle'); } break;
      case 'jump': this.hiss(700, 2200, 0.13, 0.2); this.tone(170, 330, 0.1, 0.12); break;
      case 'swing': this.hiss(1500, 520, 0.1, 0.17, 'bandpass', 1.6); break;
      case 'shot':
        if (e.n) { this.boom(0.55, 0.3); this.tone(720, 130, 0.32, 0.25, 'sawtooth'); } else this.tone(1250, 320, 0.11, 0.2, 'square');
        break;
      case 'skill': this.tone(180, 900, 0.3, 0.2, 'sawtooth'); this.metal(660, 0.4, 0.13); break;
      case 'awaken': this.boom(1, 0.9); this.metal(220, 1.4, 0.3); this.tone(110, 880, 0.7, 0.22, 'sawtooth'); break;
      case 'assist': this.hiss(900, 3000, 0.16, 0.3); this.metal(740, 0.2, 0.12); break;
      case 'cut': this.metal(98, 2, 0.4); this.boom(0.8, 0.8); this.tone(60, 240, 1.9, 0.2, 'sawtooth', 0.9, 1.2); break;
      case 'cutHit':
        if (e.n > 1000) { this.boom(1.2, 1.3); this.metal(92, 2, 0.45); this.hiss(5000, 200, 0.7, 0.7, 'lowpass'); }
        else { this.tone(190, 60, 0.11, 0.7); this.metal(330, 0.2, 0.16); this.hiss(3000, 700, 0.08, 0.5); }
        break;
      case 'ko': this.boom(1.2, 1.4); this.metal(82, 2.4, 0.45); break;
      case 'start': this.metal(147, 1.6, 0.4); this.boom(0.5, 0.4); break;
      case 'overtime': this.metal(196, 1.4, 0.35); break;
      case 'nope': if (e.who >= 0) this.tone(170, 130, 0.09, 0.1, 'square'); break;
      case 'fizzle': this.hiss(2400, 700, 0.07, 0.14); break;
    }
  }
}
