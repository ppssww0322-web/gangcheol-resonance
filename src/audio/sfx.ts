import type { BattleEvent } from '../sim/state';
import { type Family, type Layer, SOUNDS } from './sounds';

/** 상우님이 들어보기 화면에서 고른 후보 번호(0부터). */
export type SoundPicks = Readonly<Record<Family, number>>;
export const DEFAULT_PICKS: SoundPicks = { punch: 0, kick: 0, blast: 0, smash: 0, thud: 0 };

/** 효과음을 파일 없이 즉석에서 합성한다. 소리의 재료와 후보는 sounds.ts에 있다. */
export class Sfx {
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private noise!: AudioBuffer;
  private bus!: AudioNode;
  private room!: GainNode;
  private volume = 0.7;
  private hum: { gain: GainNode; osc: OscillatorNode; low: OscillatorNode } | null = null;
  private readonly last = new Map<Family, number>();
  picks: SoundPicks = DEFAULT_PICKS;

  /** 브라우저 규칙상 첫 클릭·터치 뒤에 불러야 소리가 난다. */
  unlock(): void {
    if (this.ctx) return void this.ctx.resume();
    try { this.ctx = new AudioContext({ latencyHint: 'interactive' }); } catch { return; }
    const c = this.ctx;
    const squeeze = c.createDynamicsCompressor();
    squeeze.threshold.value = -9;
    squeeze.ratio.value = 5;
    // 너무 빨리 누르면 "퍽" 하는 첫머리가 죽는다.
    squeeze.attack.value = 0.006;
    squeeze.release.value = 0.09;
    this.out = c.createGain();
    this.out.gain.value = this.volume;
    // 여러 소리가 겹쳐 최대 크기를 넘으면 찢어지므로 끝을 둥글게 눌러 준다. 0.6까지는 그대로 둔다.
    const soft = c.createWaveShaper();
    soft.curve = Float32Array.from({ length: 2049 }, (_, i) => {
      const x = (i / 1024 - 1) * 3;
      const a = Math.abs(x);
      return Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.36 * Math.tanh((a - 0.6) / 0.36));
    });
    const fit = c.createGain();
    fit.gain.value = 1 / 3;
    squeeze.connect(fit).connect(soft).connect(this.out).connect(c.destination);
    this.bus = squeeze;
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    // 경기장 울림: 잡음을 점점 줄여 만든 짧은 잔향
    const tail = c.createBuffer(2, Math.floor(c.sampleRate * 0.7), c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = tail.getChannelData(ch);
      let low = 0;
      for (let i = 0; i < d.length; i++) {
        low += ((Math.random() * 2 - 1) - low) * 0.45;
        d[i] = low * (1 - i / d.length) ** 3.2;
      }
    }
    const echo = c.createConvolver();
    echo.buffer = tail;
    this.room = c.createGain();
    this.room.gain.value = 0.32;
    this.room.connect(echo).connect(squeeze);
  }

  setVolume(percent: number): void {
    this.volume = (percent / 100) ** 1.5;
    if (this.ctx) this.out.gain.value = this.volume;
  }

  /** 소리 재료 한 겹을 낸다. pitch는 높낮이 배율. */
  private layer(l: Layer, gain: number, pitch: number, delay: number): void {
    const c = this.ctx!;
    const t = c.currentTime + delay + (l.at ?? 0);
    const g = c.createGain();
    const level = Math.max(0.0002, l.gain * gain);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + (l.attack ?? 0.001));
    const end = t + l.time;
    if (l.hold) g.gain.setValueAtTime(level, t + (l.attack ?? 0.001) + l.hold);
    // 몸통이 들리도록 4분의 3 지점까지는 천천히, 끝은 빠르게 줄인다.
    g.gain.exponentialRampToValueAtTime(level * 0.09, end - l.time * 0.25);
    g.gain.linearRampToValueAtTime(0, end);
    let source: AudioScheduledSourceNode;
    let head: AudioNode;
    if (l.kind === 'noise') {
      const n = c.createBufferSource();
      n.buffer = this.noise;
      n.loop = true;
      const f = c.createBiquadFilter();
      f.type = l.filter ?? 'bandpass';
      f.Q.value = l.q ?? 0.8;
      f.frequency.setValueAtTime(l.from * pitch, t);
      f.frequency.exponentialRampToValueAtTime(Math.max(30, l.to * pitch), t + l.time);
      n.connect(f);
      source = n;
      head = f;
      n.start(t, Math.random() * 0.9);
    } else {
      const o = c.createOscillator();
      o.type = l.kind;
      o.frequency.setValueAtTime(l.from * pitch, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(24, l.to * pitch), t + (l.drop ?? l.time));
      source = o;
      head = o;
      o.start(t);
    }
    if (l.drive) {
      // 일부러 찌그러뜨려 배음을 만든다. 폰의 작은 스피커에서도 저음 타격이 들린다.
      const shaper = c.createWaveShaper();
      shaper.curve = curve(l.drive);
      head.connect(shaper);
      head = shaper;
    }
    head.connect(g);
    g.connect(this.bus);
    if (l.wet) {
      const w = c.createGain();
      w.gain.value = l.wet;
      g.connect(w).connect(this.room);
    }
    source.stop(end + 0.01);
  }

  /** 한 계열의 소리를 낸다. 같은 계열은 변형을 번갈아 내고 높낮이도 조금씩 다르다. */
  strike(family: Family, power = 1, pick = this.picks[family], delay = 0, variant = -1): void {
    if (!this.ctx) return;
    const set = SOUNDS[family].picks[pick] ?? SOUNDS[family].picks[0]!;
    const n = variant >= 0 ? variant : ((this.last.get(family) ?? -1) + 1) % set.variants.length;
    this.last.set(family, n);
    const pitch = (0.96 + Math.random() * 0.08) * (1.06 - power * 0.06);
    for (const l of set.variants[n % set.variants.length]!) this.layer(l, (0.55 + power * 0.45) * SOUNDS[family].level, pitch, delay);
  }

  private one(kind: Layer['kind'], from: number, to: number, time: number, gain: number, more: Partial<Layer> = {}): void {
    if (this.ctx) this.layer({ kind, from, to, time, gain, ...more }, 1, 1, 0);
  }

  ui(high = false): void {
    this.one('triangle', high ? 980 : 700, high ? 1240 : 660, 0.06, 0.12);
    this.one('noise', 5200, 3000, 0.02, 0.1);
  }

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

  private hit(e: BattleEvent): void {
    const feel = e.by.split(':')[1];
    const heavy = e.n >= 9;
    if (feel === 'ice') return void (this.strike('smash', 0.8), this.strike('punch', 0.6));
    if (feel === 'blast') return this.strike(e.n >= 4 ? 'blast' : 'punch', e.n >= 4 ? 0.55 : 0.3);
    const family = feel === 'foot' ? 'kick' : 'punch';
    this.strike(family, heavy ? 1 : 0.35 + e.n * 0.05);
    if (heavy) {
      // 강한 한 방: 때리는 소리 위에 띄우면 폭발, 내리꽂으면 쿵, 날리면 깨지는 소리를 겹친다.
      if (e.id === 'slam') this.strike('thud', 0.9, undefined, 0.02);
      else if (e.id === 'blow') this.strike('smash', 0.65, undefined, 0.015);
      else if (e.id === 'launch') this.strike('blast', 0.5, undefined, 0.015);
    }
  }

  play(e: BattleEvent): void {
    switch (e.k) {
      case 'hit': this.hit(e); break;
      case 'guard':
        this.one('triangle', 1450, 1320, 0.16, 0.24, { wet: 0.4 });
        this.one('sine', 2230, 2100, 0.11, 0.14);
        this.one('noise', 3400, 1500, 0.05, 0.55, { q: 1.2 });
        this.one('triangle', 260, 120, 0.07, 0.4, { drive: 3 });
        break;
      case 'break': this.strike('smash', 1); this.strike('blast', 0.7); break;
      case 'wall': this.strike('thud', 1); this.strike('smash', 0.6, undefined, 0.03); break;
      case 'land': if (e.n) this.strike('thud', e.n === 2 ? 0.9 : 0.5); else this.one('noise', 700, 200, 0.06, 0.35, { filter: 'lowpass' }); break;
      case 'dash':
        if (e.n) {
          // 방향 대시: 짧게 바람을 가르는 소리. 탈출은 더 크고 높다
          const up = e.id === 'escape' ? 1.5 : 1;
          this.one('noise', 1300 * up, 4200 * up, 0.13, 0.5, { q: 1.1, attack: 0.02 });
          this.one('noise', 420, 160, 0.06, 0.5, { filter: 'lowpass' });
          if (up > 1) this.one('triangle', 500, 1500, 0.16, 0.2, { wet: 0.5 });
        } else {
          this.one('noise', 500, 5200, 0.26, 0.6, { q: 1.2, attack: 0.03 });
          this.one('sawtooth', 110, 420, 0.2, 0.12, { attack: 0.02 });
          this.one('noise', 900, 120, 0.12, 0.5, { filter: 'lowpass' });
        }
        break;
      case 'clash': this.strike('blast', 0.8); this.strike('smash', 0.9); break;
      case 'sub': if (e.n) { this.one('noise', 4200, 700, 0.18, 0.5, { attack: 0.01 }); this.one('noise', 900, 300, 0.12, 0.4); } break;
      case 'quake': {
        // 땅 깨기: 쿵 + 폭발 + 돌이 부서져 떨어지는 소리
        const big = Math.min(1.2, e.n / 20);
        this.strike('thud', 0.6 + big * 0.5);
        if (e.n >= 15) this.strike('blast', big * 0.5, undefined, 0.02);
        for (let i = 0; i < 5 + e.n / 4; i++) this.one('noise', 700 + Math.random() * 1800, 300, 0.05 + Math.random() * 0.06, 0.5 + Math.random() * 0.8, { at: 0.06 + Math.random() * 0.5 * big, q: 1.4, wet: 0.3 });
        break;
      }
      case 'jump': this.one('noise', 600, 2000, 0.12, 0.3, { attack: 0.015 }); break;
      case 'swing': {
        const foot = e.id.startsWith('y_');
        this.one('noise', foot ? 1700 : 1000, foot ? 700 : 420, foot ? 0.13 : 0.1, 0.24, { q: 1.4, attack: 0.03 });
        break;
      }
      case 'shot':
        if (e.n) { this.strike('blast', 0.45); this.one('sawtooth', 620, 120, 0.25, 0.16, { drive: 2 }); }
        else { this.one('square', 980, 240, 0.09, 0.14); this.one('noise', 3200, 900, 0.06, 0.4); }
        break;
      case 'skill': this.one('noise', 700, 5200, 0.3, 0.42, { attack: 0.12, q: 1.2 }); this.one('sawtooth', 120, 480, 0.28, 0.13, { attack: 0.08 }); break;
      case 'awaken': this.strike('blast', 1); this.strike('smash', 0.6, undefined, 0.06); this.one('sawtooth', 90, 640, 0.8, 0.16, { attack: 0.3, wet: 0.6 }); break;
      case 'assist': this.one('noise', 900, 3000, 0.16, 0.4, { attack: 0.03 }); this.strike('thud', 0.35, undefined, 0.12); break;
      case 'cut': this.strike('blast', 0.7); this.one('sawtooth', 55, 260, 2.2, 0.2, { attack: 1.8, wet: 0.5 }); this.one('noise', 200, 3800, 2.2, 0.3, { attack: 1.9, q: 1.4 }); break;
      case 'cutHit':
        if (e.n > 1000) { this.strike('blast', 1.3); this.strike('smash', 1, undefined, 0.05); this.strike('thud', 1, undefined, 0.1); }
        else this.strike(Math.random() < 0.5 ? 'punch' : 'kick', 0.8);
        break;
      case 'ko': this.strike('blast', 1.2); this.strike('smash', 1, undefined, 0.08); this.strike('thud', 1, undefined, 0.35); break;
      case 'start': this.strike('thud', 1); this.one('triangle', 196, 192, 1.1, 0.3, { wet: 0.8 }); this.one('sine', 523, 519, 0.7, 0.12, { wet: 0.8 }); break;
      case 'overtime': this.one('triangle', 262, 258, 1, 0.3, { wet: 0.8 }); this.strike('thud', 0.6); break;
      case 'nope': if (e.who >= 0) this.one('square', 170, 130, 0.09, 0.09); break;
      case 'fizzle': this.one('noise', 2400, 700, 0.07, 0.24); break;
    }
  }
}

const curves = new Map<number, Float32Array<ArrayBuffer>>();
function curve(amount: number): Float32Array<ArrayBuffer> {
  let c = curves.get(amount);
  if (!c) {
    c = new Float32Array(1025);
    for (let i = 0; i < c.length; i++) c[i] = Math.tanh((i / 512 - 1) * amount) / Math.tanh(amount);
    curves.set(amount, c);
  }
  return c;
}
