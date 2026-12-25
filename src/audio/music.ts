import { type Song, type SongId, SONGS, type Voice } from '../data/music';

const RATE = 32000;
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);

/** 음계의 몇 번째 음 → 음높이. 음계를 넘어가면 옥타브가 올라간다. */
export const pitchOf = (song: Song, degree: number): number => {
  const n = song.scale.length;
  return song.key + song.scale[((degree % n) + n) % n]! + Math.floor(degree / n) * 12;
};

/** 가락 한 줄을 [칸, 길이, 음]으로 푼다. 두 자리 숫자도 한 칸으로 센다. */
export function readTune(line: string): [number, number, number][] {
  const out: [number, number, number][] = [];
  let at = 0;
  for (const [token] of line.matchAll(/1[0-9](?=[-.]|$)|\d|-|\./g)) {
    if (token === '-') { if (out.length) out[out.length - 1]![1]++; }
    else if (token !== '.') out.push([at, 1, Number(token)]);
    at++;
    // 두 자리 음은 글자 두 개를 차지하므로 자리도 두 칸이다.
    if (token.length === 2) { out[out.length - 1]![1]++; at++; }
  }
  return out;
}

const TAIL = 2.4;
let noiseBuffer: AudioBuffer | null = null;
let seed = 1234567;
const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed / 0x3fffffff - 1; };
const noiseOf = (): AudioBuffer => {
  if (!noiseBuffer) {
    noiseBuffer = new AudioBuffer({ length: RATE * 2, sampleRate: RATE });
    const d = noiseBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = rnd();
  }
  return noiseBuffer;
};
/** 한 번 만든 현 소리는 다시 쓴다. */
const strings = new Map<number, AudioBuffer>();

/** 한 마디를 만든다. 0·1번 채널은 마른 소리, 2·3번 채널은 울림에 보낼 소리. */
async function renderBar(song: Song, bar: number): Promise<AudioBuffer> {
  const step = 60 / song.bpm / 4;
  const c = new OfflineAudioContext(4, Math.ceil((16 * step + TAIL) * RATE), RATE);
  const noise = noiseOf();
  const join = c.createChannelMerger(4);
  join.connect(c.destination);
  const pair = (from: number): GainNode => {
    const g = c.createGain();
    g.channelCount = 2;
    g.channelCountMode = 'explicit';
    const s = c.createChannelSplitter(2);
    g.connect(s);
    s.connect(join, 0, from);
    s.connect(join, 1, from + 1);
    return g;
  };
  const mix = pair(0);
  const room = pair(2);

  const out = (gain: number, pan: number, wet: number): GainNode => {
    const g = c.createGain();
    g.gain.value = gain;
    const p = c.createStereoPanner();
    p.pan.value = pan;
    g.connect(p).connect(mix);
    if (wet) { const w = c.createGain(); w.gain.value = wet; p.connect(w).connect(room); }
    return g;
  };
  const env = (to: AudioNode, t: number, peak: number, attack: number, hold: number, release: number): GainNode => {
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setValueAtTime(peak, t + Math.max(attack, hold));
    g.gain.exponentialRampToValueAtTime(0.0006, t + Math.max(attack, hold) + release);
    g.connect(to);
    return g;
  };
  const osc = (type: OscillatorType, f: number, t: number, end: number, to: AudioNode, detune = 0): OscillatorNode => {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.detune.value = detune;
    o.connect(to);
    o.start(t);
    o.stop(end);
    return o;
  };
  const hiss = (t: number, end: number, to: AudioNode, type: BiquadFilterType, f: number, q = 0.8): BiquadFilterNode => {
    const s = c.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    const b = c.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    s.connect(b).connect(to);
    s.start(t, (t * 7.3) % 1.5);
    s.stop(end);
    return b;
  };

  // 뜯는 현: 짧은 잡음을 되먹여 줄의 떨림을 흉내 낸다. 음마다 한 번만 만든다.
  const string = (note: number): AudioBuffer => {
    let b = strings.get(note);
    if (!b) {
      b = new AudioBuffer({ length: RATE * 1.6, sampleRate: RATE });
      const d = b.getChannelData(0);
      const period = RATE / hz(note);
      const n = Math.floor(period);
      const line = Float32Array.from({ length: n + 1 }, () => rnd());
      for (let k = 0; k < 2; k++) for (let i = 1; i <= n; i++) line[i] = (line[i]! + line[i - 1]!) / 2;
      for (let i = 0, at = 0; i < d.length; i++) {
        const next = (at + 1) % (n + 1);
        d[i] = line[at]!;
        line[at] = (line[at]! * 0.5 + line[next]! * 0.5) * 0.9965;
        at = next;
      }
      strings.set(note, b);
    }
    return b;
  };

  const play = (voice: Voice, note: number, t: number, len: number, to: AudioNode, gain: number) => {
    const f = hz(note);
    if (voice === 'pluck') {
      const s = c.createBufferSource();
      s.buffer = string(note);
      s.connect(env(to, t, gain * 1.5, 0.002, Math.max(len, 0.25), 0.35));
      s.start(t);
      s.stop(t + Math.max(len, 0.25) + 0.4);
    } else if (voice === 'flute') {
      const g = env(to, t, gain * 0.8, 0.045, len * 0.92, 0.16);
      const end = t + len + 0.2;
      const o = osc('triangle', f * 0.985, t, end, g);
      o.frequency.linearRampToValueAtTime(f, t + 0.05);
      const wob = c.createOscillator();
      wob.frequency.value = 5.4;
      const depth = c.createGain();
      depth.gain.setValueAtTime(0, t);
      depth.gain.linearRampToValueAtTime(f * 0.009, t + Math.max(0.12, len * 0.6));
      wob.connect(depth).connect(o.frequency);
      wob.start(t);
      wob.stop(end);
      hiss(t, t + len, env(to, t, gain * 0.13, 0.02, len * 0.5, 0.1), 'bandpass', f * 2, 3);
    } else if (voice === 'bell' || voice === 'glass') {
      const parts = voice === 'bell' ? [[1, 1, 1.5], [2.76, 0.35, 0.7], [5.4, 0.16, 0.3]] : [[1, 1, 0.9], [2, 0.4, 0.5], [4.01, 0.22, 0.25]];
      for (const [ratio, level, ring] of parts as [number, number, number][]) if (f * ratio < RATE * 0.45) osc('sine', f * ratio, t, t + ring + 0.05, env(to, t, gain * level * 0.7, 0.002, 0.004, ring));
    } else if (voice === 'lead') {
      const b = c.createBiquadFilter();
      b.type = 'lowpass';
      b.Q.value = 1.6;
      b.frequency.setValueAtTime(900, t);
      b.frequency.linearRampToValueAtTime(3200, t + 0.05);
      b.frequency.exponentialRampToValueAtTime(1300, t + Math.max(0.1, len));
      b.connect(env(to, t, gain * 0.42, 0.012, len * 0.9, 0.14));
      for (const d of [-9, 8]) osc('sawtooth', f, t, t + len + 0.2, b, d);
      osc('square', f / 2, t, t + len + 0.2, b);
    } else {
      const g = env(to, t, gain * 0.34, 0.05, len * 0.95, 0.3);
      for (const [r, v] of [[0.5, 0.9], [1, 1], [2, 0.6], [3, 0.3], [4, 0.22]] as const) {
        const k = c.createGain();
        k.gain.value = v;
        k.connect(g);
        osc('sine', f * r, t, t + len + 0.35, k, r * 2);
      }
      osc('sawtooth', f, t, t + len + 0.35, (() => { const b = c.createBiquadFilter(); b.frequency.value = 700; b.connect(g); return b; })());
    }
  };

  const bus = { tune: out(0.62, 0.08, 0.45), riff: out(0.34, -0.28, 0.35), riff2: out(0.34, 0.3, 0.35), bass: out(0.24, 0, 0), pad: out(0.14 * song.pad[0], 0, 0.5), drum: out(0.46, 0, 0.09), metal: out(0.34, 0.18, 0.1) };
  const thump = (t: number, hard: boolean) => {
    const k = song.kit;
    const [from, to, ring] = k === 'buk' ? [150, 62, 0.34] : k === 'forge' ? [120, 40, 0.4] : k === 'club' ? [170, 46, 0.24] : [130, 58, 0.2];
    const o = osc('sine', from, t, t + ring + 0.1, env(bus.drum, t, hard ? 0.95 : 0.5, 0.002, 0.02, ring));
    o.frequency.exponentialRampToValueAtTime(to, t + 0.07);
    hiss(t, t + 0.06, env(bus.drum, t, (hard ? 0.4 : 0.2) * (k === 'soft' ? 0.4 : 1), 0.001, 0.003, 0.035), 'lowpass', k === 'buk' ? 900 : 1800);
  };
  const snap = (t: number, hard: boolean) => {
    const v = hard ? 1 : 0.4;
    if (song.kit === 'forge') {
      for (const [f, r] of [[420, 0.35], [1130, 0.24], [2210, 0.14]] as const) osc('square', f, t, t + r + 0.02, env(bus.metal, t, 0.4 * v, 0.001, 0.003, r));
      hiss(t, t + 0.25, env(bus.drum, t, 0.45 * v, 0.001, 0.005, 0.2), 'bandpass', 1500);
    } else if (song.kit === 'buk') {
      osc('triangle', 260, t, t + 0.16, env(bus.drum, t, 0.45 * v, 0.001, 0.004, 0.12)).frequency.exponentialRampToValueAtTime(170, t + 0.08);
      hiss(t, t + 0.16, env(bus.drum, t, 0.42 * v, 0.001, 0.004, 0.12), 'bandpass', 2300);
    } else hiss(t, t + 0.22, env(bus.drum, t, (song.kit === 'soft' ? 0.3 : 0.5) * v, 0.001, 0.008, song.kit === 'soft' ? 0.09 : 0.17), 'highpass', 1500);
  };
  const tick = (t: number, hard: boolean) => {
    if (song.kit === 'forge') for (const f of [3170, 4710]) osc('square', f, t, t + 0.13, env(bus.metal, t, hard ? 0.22 : 0.1, 0.001, 0.002, 0.1));
    else hiss(t, t + 0.1, env(bus.metal, t, hard ? 0.6 : 0.28, 0.001, 0.003, hard ? 0.09 : 0.035), 'highpass', 7800);
  };

  {
    const t0 = 0;
    const root = song.chords[bar % song.chords.length]!;
    const second = bar >= song.tune.length;
    const last = bar % song.tune.length === song.tune.length - 1;
    // 앞의 두 마디는 반주만, 그 뒤로 가락이 들어온다. 되풀이할 때 숨 쉴 자리가 된다.
    const quiet = !second && bar < 2;
    if (!quiet) for (const [at, len, n] of readTune(song.tune[bar % song.tune.length]!)) {
      const note = pitchOf(song, n) + (song.key < 48 ? 12 : 0) + 12;
      play(song.voice, note, t0 + at * 2 * step, len * 2 * step, bus.tune, 0.8);
      if (second && song.voice !== 'organ') play(song.riffVoice === 'pluck' ? 'pluck' : 'glass', note + 12, t0 + at * 2 * step, len * 2 * step, bus.riff2, 0.4);
    }
    [...song.riff].forEach((ch, i) => { if (ch !== '.') play(song.riffVoice, pitchOf(song, root + Number(ch)) + (song.key < 48 ? 24 : 12), t0 + i * step, step * 1.6, i % 4 < 2 ? bus.riff : bus.riff2, 0.7); });
    [...song.bass].forEach((ch, i) => {
      if (ch === '.') return;
      let note = pitchOf(song, root);
      while (note > 45) note -= 12;
      while (note < 31) note += 12;
      const t = t0 + i * step;
      const b = c.createBiquadFilter();
      b.frequency.setValueAtTime(900, t);
      b.frequency.exponentialRampToValueAtTime(220, t + step * 1.8);
      b.connect(env(bus.bass, t, 0.75, 0.004, step * 1.2, 0.1));
      osc('sawtooth', hz(note + (ch === 'o' ? 12 : 0)), t, t + step * 2 + 0.15, b);
      osc('sine', hz(note), t, t + step * 2 + 0.15, b);
    });
    const soft = c.createBiquadFilter();
    soft.frequency.value = song.pad[1];
    soft.connect(env(bus.pad, t0, 1, 0.35, 16 * step, 0.7));
    for (const n of [0, 2, 4]) {
      let note = pitchOf(song, root + n);
      while (note > 66) note -= 12;
      while (note < 52) note += 12;
      for (const d of [-11, 10]) osc('sawtooth', hz(note), t0, t0 + 16 * step + 0.75, soft, d);
    }
    [...song.drums[0]].forEach((ch, i) => { if (ch !== '.') thump(t0 + i * step, ch === 'X'); });
    if (!quiet) [...song.drums[1]].forEach((ch, i) => { if (ch !== '.') snap(t0 + i * step, ch === 'X'); });
    [...song.drums[2]].forEach((ch, i) => { if (ch !== '.') tick(t0 + i * step, ch === 'X'); });
    // 마디 묶음 끝의 북 몰아치기
    if (last) for (let i = 8; i < 16; i++) snap(t0 + i * step, i % 2 === 0 || i > 12);
  }
  return c.startRendering();
}

/** 곡을 미리 만들어 이음매 없이 되풀이한다. 전투 중에는 틀기만 하므로 느린 폰에도 부담이 없다. */
export async function renderSong(song: Song): Promise<AudioBuffer> {
  const step = 60 / song.bpm / 4;
  const bars = song.tune.length * 2;
  const n = Math.round(bars * 16 * step * RATE);
  // 마디를 넘어간 여운은 다음 마디에, 마지막 마디의 여운은 첫머리에 겹친다. 그래서 되풀이하는 자리가 들리지 않는다.
  const sum = Array.from({ length: 4 }, () => new Float32Array(n));
  const list = Array.from({ length: bars }, (_, i) => i);
  await Promise.all([0, 1, 2].map(async () => {
    for (let bar = list.shift(); bar !== undefined; bar = list.shift()) {
      const part = await renderBar(song, bar);
      const at = Math.round(bar * 16 * step * RATE);
      sum.forEach((to, ch) => { const d = part.getChannelData(ch); for (let i = 0; i < d.length; i++) to[(at + i) % n]! += d[i]!; });
    }
  }));

  // 울림과 바탕 소리를 한 번에 입힌다. 울림도 한 바퀴 돌려 앞뒤가 이어지게 한다.
  const lead = RATE * 2;
  const c = new OfflineAudioContext(2, n + lead, RATE);
  const feed = (from: number): AudioBufferSourceNode => {
    const b = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: RATE });
    b.copyToChannel(sum[from]!, 0);
    b.copyToChannel(sum[from + 1]!, 1);
    const s = c.createBufferSource();
    s.buffer = b;
    s.loop = true;
    s.start(0, (n - lead) / RATE);
    return s;
  };
  const hall = new AudioBuffer({ numberOfChannels: 2, length: lead, sampleRate: RATE });
  for (let ch = 0; ch < 2; ch++) {
    const d = hall.getChannelData(ch);
    let low = 0;
    for (let i = 0; i < d.length; i++) { low += (rnd() - low) * 0.35; d[i] = low * (1 - i / d.length) ** 3.5; }
  }
  const echo = c.createConvolver();
  echo.buffer = hall;
  feed(0).connect(c.destination);
  feed(2).connect(echo).connect(c.destination);
  const [airType, airFreq] = ({ wind: ['bandpass', 420], rain: ['highpass', 3200], rumble: ['lowpass', 110], water: ['lowpass', 380] } as const)[song.air[0]];
  const air = c.createBufferSource();
  air.buffer = noiseOf();
  air.loop = true;
  const tone = c.createBiquadFilter();
  tone.type = airType;
  tone.frequency.value = airFreq;
  const airGain = c.createGain();
  airGain.gain.value = 0.045 * song.air[1];
  air.connect(tone).connect(airGain).connect(c.destination);
  air.start();
  const raw = await c.startRendering();

  const loop = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: RATE });
  let power = 0;
  const blend = Math.round(RATE * 0.05);
  for (let ch = 0; ch < 2; ch++) {
    const from = raw.getChannelData(ch);
    const to = loop.getChannelData(ch);
    to.set(from.subarray(lead));
    // 바탕의 바람 소리까지 이어지도록 끝의 0.05초를 첫머리 직전의 소리로 바꿔 간다.
    for (let i = 0; i < blend; i++) { const u = i / blend; to[n - blend + i] = to[n - blend + i]! * (1 - u) + from[lead - blend + i]! * u; }
    for (let i = 0; i < n; i++) power += to[i]! ** 2;
  }
  const level = 0.13 / Math.sqrt(power / (n * 2));
  for (let ch = 0; ch < 2; ch++) { const d = loop.getChannelData(ch); for (let i = 0; i < n; i++) { const x = d[i]! * level; const a = Math.abs(x); d[i] = a < 0.5 ? x : Math.sign(x) * (0.5 + 0.4 * Math.tanh((a - 0.5) / 0.4)); } }
  return loop;
}

/** 배경 음악을 틀고 끈다. */
export class Music {
  private readonly songs = new Map<SongId, Promise<AudioBuffer | null>>();
  private now: { id: SongId; gain: GainNode; source: AudioBufferSourceNode; began: number } | null = null;
  /** 소리 장치가 바뀌었을 때 이어서 틀 자리(초). */
  private resumeAt = 0;
  private want: SongId | null = null;
  private out: GainNode | null = null;
  private volume = 0.5;
  private quiet = 1;

  constructor(private readonly context: () => AudioContext | null) {}

  setVolume(percent: number): void { this.volume = (percent / 100) ** 1.5; this.level(); }
  /** 일시정지와 컷신에서는 작게 깐다. */
  duck(amount: number): void { if (amount !== this.quiet) { this.quiet = amount; this.level(); } }
  private level(): void {
    const c = this.context();
    if (c && this.out) this.out.gain.setTargetAtTime(this.volume * this.quiet, c.currentTime, 0.15);
  }

  /** 큰 한 방이 묻히지 않게 잠깐 낮췄다가 되돌린다. */
  dip(level: number, seconds: number): void {
    const c = this.context();
    if (!c || !this.out) return;
    const full = this.volume * this.quiet;
    this.out.gain.cancelScheduledValues(c.currentTime);
    this.out.gain.setTargetAtTime(full * level, c.currentTime, 0.02);
    this.out.gain.setTargetAtTime(full, c.currentTime + seconds, 0.35);
  }

  /** 곡을 미리 만들어 둔다. 소리를 켤 수 있기 전에도 된다. */
  prepare(id: SongId): Promise<AudioBuffer | null> {
    let song = this.songs.get(id);
    if (!song) {
      song = renderSong(SONGS[id]).catch(() => null);
      this.songs.set(id, song);
      // 한 곡이 약 8~10MB라 메뉴 곡 둘과 가장 최근 스테이지 곡 하나만 기억한다.
      const old = [...this.songs.keys()].filter((k) => k !== 'title' && k !== 'select' && k !== id);
      for (const k of old) this.songs.delete(k);
    }
    return song;
  }

  /** 브라우저는 처음 누르기 전에는 소리를 막는다. 풀리면 기다리던 곡을 튼다. */
  wake(): void { if (this.want && !this.now) void this.play(this.want); }

  /** 소리 장치가 새로 만들어졌다. 흐르던 곡을 그 자리부터 새 장치로 잇는다. */
  renew(): void {
    const id = this.want;
    if (this.now) this.resumeAt = Math.max(0, this.heard - this.now.began);
    this.now = null;
    this.out = null;
    if (id) void this.play(id);
  }
  /** 옛 장치의 마지막 시각. 닫힌 뒤에는 읽을 수 없어 미리 적어 둔다. */
  private heard = 0;
  /** 화면이 가려질 때 지금 자리를 적어 둔다. */
  mark(): void { this.heard = this.context()?.currentTime ?? 0; }

  async play(id: SongId): Promise<void> {
    if (id !== this.want) this.resumeAt = 0;
    this.want = id;
    if (this.now?.id === id) return;
    this.fade();
    const buffer = await this.prepare(id);
    const c = this.context();
    if (!buffer || !c || this.want !== id || this.now) return;
    if (!this.out) { this.out = c.createGain(); this.out.gain.value = 0; this.out.connect(c.destination); }
    this.level();
    const source = c.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = c.createGain();
    source.connect(gain).connect(this.out);
    const skip = this.resumeAt % buffer.duration;
    this.resumeAt = 0;
    source.start(0, skip);
    this.now = { id, gain, source, began: c.currentTime - skip };
  }

  /** 지금 흐르는 곡. */
  get playing(): SongId | null { return this.now?.id ?? null; }

  stop(): void { this.want = null; this.fade(); }

  private fade(): void {
    const c = this.context();
    if (!this.now || !c) return;
    this.now.gain.gain.setTargetAtTime(0, c.currentTime, 0.25);
    this.now.source.stop(c.currentTime + 1.4);
    this.now = null;
  }
}
