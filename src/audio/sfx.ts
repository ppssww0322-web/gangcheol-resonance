import type { BattleEvent } from '../sim/state';
import { type Clip, type Family, type Layer, scatter, SOUND_FILES, SOUNDS, ULT_COLORS } from './sounds';

/** 상우님이 들어보기 화면에서 고른 후보 번호(0부터). */
export type SoundPicks = Readonly<Record<Family, number>>;
export const DEFAULT_PICKS: SoundPicks = { punch: 4, kick: 4, blast: 4, smash: 4, thud: 4 };

/** 타격음은 녹음(sounds.ts)을 겹쳐 내고, 기운과 버튼 소리는 즉석에서 합성한다. */
export class Sfx {
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private noise!: AudioBuffer;
  private bus!: AudioNode;
  private room!: GainNode;
  private gate!: GainNode;
  private riser: AudioScheduledSourceNode[] = [];
  private cutAt = -1;
  private beat = 0;
  /** 큰 한 방에서 음악을 잠깐 낮춘다(크기, 되돌아올 때까지 초). */
  onDip: (level: number, seconds: number) => void = () => {};
  private volume = 0.7;
  private hum: { gain: GainNode; osc: OscillatorNode; low: OscillatorNode } | null = null;
  private readonly last = new Map<string, number>();
  private readonly files = new Map<string, Promise<ArrayBuffer | null>>();
  private readonly clips = new Map<string, { buffer: AudioBuffer; start: number }>();
  /** 녹음을 모두 읽었을 때 끝난다. */
  ready: Promise<unknown> = Promise.resolve();
  picks: SoundPicks = DEFAULT_PICKS;
  get context(): AudioContext | null { return this.ctx; }

  /** 첫 클릭 전에 녹음 파일을 미리 받아 둔다. 못 받은 파일은 그 겹만 빠진다. */
  load(): void {
    for (const f of SOUND_FILES) if (!this.files.has(f)) this.files.set(f, fetch(`sounds/${f}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null));
  }

  /** 다른 창에 다녀왔거나 시계가 멈춰서, 다음 터치 때 소리 장치를 새로 만들어야 하는가. */
  private stale = false;
  /** 소리 장치를 새로 만든 뒤 부른다. 음악도 새 장치로 옮겨야 한다. */
  onRenew: () => void = () => {};

  /** 화면이 가려질 때. */
  sleep(): void { this.ctx?.suspend().catch(() => {}); }
  /**
   * 화면으로 돌아왔을 때. 아이폰은 다른 앱에 다녀온 소리 장치가 '재생 중'이라고 하면서도 소리를 내지 않을 때가 있다.
   * 겉으로는 구별할 수 없으므로 손으로 쓰는 기기는 무조건 다음 터치에 새로 만든다.
   */
  awake(): void {
    if (!this.ctx) return;
    if (matchMedia('(pointer: coarse)').matches) this.stale = true;
    this.ctx.resume().catch(() => {});
    this.watch();
  }
  /** 켠 뒤에도 소리 시계가 가지 않으면 다음 터치에 새로 만든다. */
  private watch(): void {
    const c = this.ctx!;
    const from = c.currentTime;
    setTimeout(() => { if (this.ctx === c && !document.hidden && c.currentTime === from) this.stale = true; }, 700);
  }
  private drop(): void {
    this.hum = null;
    this.riser = [];
    this.cutAt = -1;
    this.ctx!.close().catch(() => {});
    this.ctx = null;
    this.stale = false;
  }

  /** 브라우저 규칙상 첫 클릭·터치 뒤에 불러야 소리가 난다. */
  unlock(): void {
    const renew = this.ctx !== null && (this.stale || this.ctx.state === 'closed');
    if (renew) this.drop();
    this.open();
    if (renew && this.ctx) this.onRenew();
  }

  private open(): void {
    if (this.ctx) {
      // 아이폰은 전화나 다른 앱을 다녀오면 'interrupted'가 된다. 'running'이 아니면 다시 켠다.
      if (this.ctx.state !== 'running') { this.ctx.resume().catch(() => {}); this.watch(); }
      return;
    }
    // 아이폰은 무음 모드에서 웹 소리를 끈다. 영상처럼 '재생'으로 알리면 무음 모드에서도 난다.
    const session = (navigator as { audioSession?: { type: string } }).audioSession;
    if (session) try { session.type = 'playback'; } catch { /* 지원하지 않는 버전은 그대로 둔다. */ }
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
    // 필살기 마지막 한 방 직전에 모든 소리를 닫는 문.
    this.gate = c.createGain();
    this.gate.connect(squeeze);
    this.bus = this.gate;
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
    this.room.connect(echo).connect(this.gate);
    this.load();
    this.ready = Promise.all([...this.files].map(async ([name, file]) => {
      // 이미 풀어 둔 녹음은 새 장치에서도 그대로 쓴다.
      if (this.clips.has(name)) return;
      const bytes = await file;
      if (!bytes) return;
      const buffer = await c.decodeAudioData(bytes.slice(0)).catch(() => null);
      if (!buffer) return;
      // 앞쪽 빈 부분을 건너뛰어 때리는 순간과 소리가 어긋나지 않게 한다.
      const d = buffer.getChannelData(0);
      let i = 0;
      while (i < d.length && Math.abs(d[i]!) < 0.05) i++;
      this.clips.set(name, { buffer, start: i < d.length ? Math.max(0, i / buffer.sampleRate - 0.001) : 0 });
    }));
  }

  setVolume(percent: number): void {
    this.volume = (percent / 100) ** 1.5;
    if (this.ctx) this.out.gain.value = this.volume;
  }

  /** 녹음 한 겹을 낸다. */
  private clip(l: Clip, gain: number, pitch = 1, delay = 0): void {
    const clip = this.clips.get(l.file);
    if (!this.ctx || !clip) return;
    const c = this.ctx;
    const t = c.currentTime + delay + (l.at ?? 0);
    const s = c.createBufferSource();
    s.buffer = clip.buffer;
    s.playbackRate.value = (l.rate ?? 1) * pitch;
    let head: AudioNode = s;
    if (l.high) {
      const f = c.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = l.high;
      head = head.connect(f);
    }
    if (l.drive) {
      const shaper = c.createWaveShaper();
      shaper.curve = curve(l.drive);
      head = head.connect(shaper);
    }
    const g = c.createGain();
    g.gain.setValueAtTime(l.gain * gain, t);
    if (l.time) {
      g.gain.setValueAtTime(l.gain * gain, t + l.time * 0.6);
      g.gain.linearRampToValueAtTime(0, t + l.time);
    }
    head.connect(g).connect(this.bus);
    if (l.wet) {
      const w = c.createGain();
      w.gain.value = l.wet;
      g.connect(w).connect(this.room);
    }
    s.start(t, clip.start);
    if (l.time) s.stop(t + l.time + 0.01);
  }

  /** 이름이 같은 녹음 여러 벌을 번갈아 낸다. */
  private turn(name: string, count: number, gain: number, more: Partial<Clip> = {}): void {
    const n = ((this.last.get(name) ?? -1) + 1) % count;
    this.last.set(name, n);
    this.clip({ file: `${name}${n}`, gain, ...more }, 1, 0.95 + Math.random() * 0.1);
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
      o.frequency.exponentialRampToValueAtTime(Math.max(24, l.to * pitch), t + l.time);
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
    for (const l of set.variants[n % set.variants.length]!) this.clip(l, (0.45 + power * 0.55) * set.level, pitch, delay);
    for (const l of set.body ?? []) this.layer({ ...l, time: l.time * (0.75 + power * 0.35) }, (0.3 + power * 0.7) * set.level, pitch, delay);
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
    // 칼은 쫙 갈라지고, 방패는 쇠판이 울린다.
    if (feel === 'blade') this.turn('metal-mid', 5, heavy ? 0.7 : 0.4, { rate: 1.6 });
    if (feel === 'shield') this.turn('plate-light', 5, heavy ? 1 : 0.6);
    const family = feel === 'foot' || feel === 'blade' ? 'kick' : 'punch';
    this.strike(family, heavy ? 1 : 0.35 + e.n * 0.05);
    if (heavy) {
      // 강한 한 방: 때리는 소리 위에 띄우면 폭발, 내리꽂으면 쿵, 날리면 깨지는 소리를 겹친다.
      if (e.id === 'slam') this.strike('thud', 0.9, undefined, 0.02);
      else if (e.id === 'blow') this.strike('smash', 0.65, undefined, 0.015);
      else if (e.id === 'launch') this.strike('blast', 0.5, undefined, 0.015);
    }
  }

  /** 컷신이 도는 동안 매 프레임 부른다. t는 컷신 프레임(아니면 -1), last는 마지막 한 방의 프레임. */
  cutscene(t: number, last: number): void {
    const c = this.ctx;
    if (!c || t === this.cutAt) return;
    const before = this.cutAt;
    this.cutAt = t;
    if (t < 0) {
      this.gate.gain.cancelScheduledValues(c.currentTime);
      this.gate.gain.setValueAtTime(1, c.currentTime);
      this.stopRiser();
      this.beat = 0;
      return;
    }
    // 마지막 한 방 1초 전부터 소리가 차오르고, 0.13초 전에 뚝 끊긴다. 이 정적이 있어야 한 방이 크게 들린다.
    if (before < last - 62 && t >= last - 62 && t < last - 8) this.rise((last - 8 - t) / 60);
    if (before < last - 8 && t >= last - 8 && t < last) { this.stopRiser(); this.gate.gain.setTargetAtTime(0, c.currentTime, 0.012); this.onDip(0.04, 0.9); }
  }

  private stopRiser(): void {
    for (const n of this.riser) try { n.stop(); } catch { /* 이미 끝남 */ }
    this.riser = [];
  }
  private rise(seconds: number): void {
    const c = this.ctx!;
    const t = c.currentTime;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + seconds);
    g.connect(this.bus);
    const n = c.createBufferSource();
    n.buffer = this.noise;
    n.loop = true;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.6;
    f.frequency.setValueAtTime(260, t);
    f.frequency.exponentialRampToValueAtTime(5200, t + seconds);
    n.connect(f).connect(g);
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(48, t);
    o.frequency.exponentialRampToValueAtTime(210, t + seconds);
    const low = c.createGain();
    low.gain.value = 0.35;
    o.connect(low).connect(g);
    n.start(t);
    o.start(t);
    this.riser = [n, o];
    for (const x of this.riser) x.stop(t + seconds + 0.1);
  }

  /** 필살기의 타격 하나. 뒤로 갈수록 낮고 무거워진다. */
  private ultHit(final: boolean, char: string): void {
    const c = this.ctx;
    if (!c) return;
    const color = ULT_COLORS[char] ?? ULT_COLORS['gangrim']!;
    if (!final) {
      const n = this.beat++;
      const power = Math.min(1.1, 0.72 + n * 0.05);
      const down = 1 - Math.min(0.28, n * 0.035);
      this.strike(color.family, power);
      this.layer({ kind: 'sine', from: 170, to: 42, time: 0.24, gain: 0.75, drive: 2.2 }, power, down, 0);
      for (const l of color.beat) this.layer(l, power, down, 0);
      if (n % 3 === 2) this.strike('blast', 0.3, undefined, 0.01);
      return;
    }
    this.stopRiser();
    this.gate.gain.cancelScheduledValues(c.currentTime);
    this.gate.gain.setValueAtTime(1, c.currentTime);
    this.onDip(0.12, 1.5);
    // 첫머리의 찢는 소리 → 배를 울리는 저음 → 폭발 → 파편 → 멀리 구르는 울림
    this.strike(color.family, 0.8);
    this.strike('blast', 0.75, undefined, 0.012);
    this.strike('smash', 0.6, undefined, 0.07);
    this.strike('thud', 0.7, undefined, 0.34);
    for (const l of FINALE) this.layer(l, 0.55, 1, 0);
    for (const l of color.last) this.layer(l, 0.7, 1, 0.02);
    this.clip({ file: 'explode4', gain: 0.6, rate: 0.62, drive: 2, wet: 0.7, at: 0.04 }, 1);
    this.clip({ file: 'rumble0', gain: 0.55, rate: 0.6, drive: 2.5, wet: 0.6, at: 0.3 }, 1);
  }

  play(e: BattleEvent, char = ''): void {
    switch (e.k) {
      case 'hit': this.hit(e); break;
      case 'guard':
        this.turn('metal-mid', 5, 1, { rate: 1.15, wet: 0.4 });
        this.turn('plate-light', 5, 1.1);
        break;
      case 'break': this.strike('smash', 1); this.strike('blast', 0.7); break;
      case 'wall': this.strike('thud', 1); this.strike('smash', 0.6, undefined, 0.03); break;
      case 'land': if (e.n) this.strike('thud', e.n === 2 ? 0.9 : 0.5); else this.turn('step', 5, 0.45); break;
      case 'dash':
        if (e.n) {
          // 방향 대시: 짧게 바람을 가르는 소리. 탈출은 더 크고 높다
          const up = e.id === 'escape' ? 1.5 : 1;
          this.turn('cloth', 4, 0.9 * up, { rate: 1.7 * up, time: 0.22 });
          this.turn('step', 5, 0.5);
          if (up > 1) this.one('triangle', 500, 1500, 0.16, 0.2, { wet: 0.5 });
        } else {
          this.one('noise', 500, 5200, 0.26, 0.6, { q: 1.2, attack: 0.03 });
          this.one('sawtooth', 110, 420, 0.2, 0.12, { attack: 0.02 });
          this.turn('mining', 5, 0.6, { rate: 1.5, drive: 2, time: 0.2 });
        }
        break;
      case 'clash': this.strike('blast', 0.8); this.strike('smash', 0.9); break;
      case 'sub': if (e.n) { this.one('noise', 4200, 700, 0.18, 0.5, { attack: 0.01 }); this.one('noise', 900, 300, 0.12, 0.4); } break;
      case 'quake': {
        // 땅 깨기: 쿵 + 폭발 + 돌이 부서져 떨어지는 소리
        const big = Math.min(1.2, e.n / 20);
        this.strike('thud', 0.6 + big * 0.5);
        if (e.n >= 15) this.strike('blast', big * 0.5, undefined, 0.02);
        for (const l of [...scatter('mining', 3, 0.35 * big, 0.6, e.n % 5, { drive: 3, rate: 1.7 }), ...scatter('plank', 5, 0.5 * big, 0.6, e.n % 4), ...scatter('generic', 7, 0.7 * big, 0.55, e.n % 3)]) this.clip(l, 1);
        break;
      }
      case 'jump': this.turn('cloth', 4, 0.5, { rate: 1.5, time: 0.2 }); break;
      case 'swing': {
        const foot = e.id.startsWith('y_');
        // 휘두르는 소리: 발은 날카롭게, 주먹은 옷자락처럼 낮게
        if (foot) this.turn('slice', 2, 0.3, { rate: 1.6, time: 0.16 });
        this.turn('cloth', 4, foot ? 0.5 : 0.7, { rate: 1.8, time: 0.18 });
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
        this.ultHit(e.n > 1000, char);
        break;
      case 'ko': this.strike('blast', 1.2); this.strike('smash', 1, undefined, 0.08); this.strike('thud', 1, undefined, 0.35); break;
      case 'start': this.strike('thud', 1); this.one('triangle', 196, 192, 1.1, 0.3, { wet: 0.8 }); this.one('sine', 523, 519, 0.7, 0.12, { wet: 0.8 }); break;
      case 'overtime': this.one('triangle', 262, 258, 1, 0.3, { wet: 0.8 }); this.strike('thud', 0.6); break;
      case 'nope': if (e.who >= 0) this.one('square', 170, 130, 0.09, 0.09); break;
      case 'fizzle': this.one('noise', 2400, 700, 0.07, 0.24); break;
    }
  }
}

/** 필살기 마지막 한 방에 까는 저음과 여운. */
const FINALE: readonly Layer[] = [
  { kind: 'noise', filter: 'highpass', from: 2400, to: 900, time: 0.05, gain: 0.9 },
  { kind: 'sine', from: 120, to: 26, time: 1.15, gain: 1.25, drive: 2.6 },
  { kind: 'triangle', from: 240, to: 52, time: 0.3, gain: 0.7, drive: 2 },
  { kind: 'noise', filter: 'lowpass', from: 3200, to: 110, time: 0.75, gain: 0.95, wet: 0.5 },
  { kind: 'noise', filter: 'lowpass', from: 700, to: 60, time: 2.4, gain: 0.5, at: 0.12, attack: 0.1, wet: 0.8 },
];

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
