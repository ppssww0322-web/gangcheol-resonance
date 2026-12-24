/**
 * 타격음의 재료. 소리 하나는 여러 겹(Layer)을 겹쳐 만든다.
 * 계열마다 후보(picks) 3개가 있고, 후보마다 변형(variants) 4개를 번갈아 낸다.
 * 첫머리의 짧은 잡음 = "찰진 느낌", 떨어지는 낮은 음 = "묵직함", 긴 잡음 꼬리 = "폭발·파편".
 */
export type Family = 'punch' | 'kick' | 'blast' | 'smash' | 'thud';

export interface Layer {
  readonly kind: 'noise' | OscillatorType;
  /** 시작 높이 → 끝 높이(Hz). 클수록 날카롭다. */
  readonly from: number;
  readonly to: number;
  /** 길이(초)와 크기. */
  readonly time: number;
  readonly gain: number;
  /** 늦게 시작 / 커지는 시간 / 최대 크기로 버티는 시간 / 음이 떨어지는 시간(초). */
  readonly at?: number;
  readonly attack?: number;
  readonly hold?: number;
  readonly drop?: number;
  readonly filter?: BiquadFilterType;
  readonly q?: number;
  /** 거칠기. 올리면 폰 스피커에서 더 잘 들린다. */
  readonly drive?: number;
  /** 경기장 울림. */
  readonly wet?: number;
}
/** level은 계열 전체 크기. 다섯 계열이 비슷한 크기로 들리게 맞춘 값이다. */
export interface SoundPick { readonly name: string; readonly variants: readonly (readonly Layer[])[] }

const n = (from: number, to: number, time: number, gain: number, more: Partial<Layer> = {}): Layer => ({ kind: 'noise', from, to, time, gain, ...more });
const o = (from: number, to: number, time: number, gain: number, more: Partial<Layer> = {}): Layer => ({ kind: 'sine', from, to, time, gain, ...more });

/** 네 가지 변형. 높낮이(p)와 밝기(b)를 바꿔 같은 소리가 이어지지 않게 한다. */
const four = (make: (p: number, b: number) => Layer[]) => [make(1, 1), make(0.88, 1.18), make(1.12, 0.86), make(0.95, 1.36)];

/** 깨지는 파편: 서로 다른 높이의 짧은 울림이 흩어져 떨어진다. */
const shards = (count: number, base: number, spread: number, gain: number, seed: number): Layer[] =>
  Array.from({ length: count }, (_, i) => {
    const r = Math.abs(Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453) % 1;
    const q = Math.abs(Math.sin((i + 1) * 39.425 + seed * 11.135) * 24634.6345) % 1;
    const f = base * (1 + r * 2.6);
    return { kind: r > 0.5 ? 'triangle' : 'sine', from: f, to: f * 0.97, time: 0.05 + q * 0.12, gain: gain * (0.4 + q * 0.6), at: 0.012 + (i / count) ** 1.5 * spread, wet: 0.35 } as Layer;
  });

export const SOUNDS: Readonly<Record<Family, { label: string; when: string; level: number; picks: readonly SoundPick[] }>> = {
  punch: {
    label: '퍽 · 주먹', when: '강림의 주먹, 잡기', level: 1.6,
    picks: [
      { name: '묵직한 살집', variants: four((p, b) => [
        n(2600 * b, 900, 0.028, 2.6, { q: 0.6 }), n(1100 * p, 320, 0.085, 2.4, { q: 0.9, drive: 2 }), o(230 * p, 62, 0.13, 0.68, { drop: 0.05, drive: 3 }), n(420, 180, 0.12, 1.3, { filter: 'lowpass' })]) },
      { name: '빠르고 마른 소리', variants: four((p, b) => [
        n(4200 * b, 1800, 0.018, 3, { q: 0.7 }), n(1700 * p, 700, 0.05, 2.6, { q: 1.1, drive: 2 }), o(310 * p, 95, 0.07, 0.56, { drop: 0.03, drive: 4 })]) },
      { name: '무쇠 주먹', variants: four((p, b) => [
        n(3000 * b, 1000, 0.025, 2.4, { q: 0.6 }), n(900 * p, 260, 0.1, 2.2, { q: 0.8, drive: 2 }), o(200 * p, 54, 0.15, 0.68, { drop: 0.05, drive: 3 }),
        { kind: 'triangle', from: 540 * p, to: 520 * p, time: 0.12, gain: 0.3, wet: 0.3 }, { kind: 'triangle', from: 1270 * p, to: 1240 * p, time: 0.08, gain: 0.18 }]) },
    ],
  },
  kick: {
    label: '쫙 · 발차기', when: '유화의 발차기, 쓸기', level: 1.45,
    picks: [
      { name: '찰싹 감기는 소리', variants: four((p, b) => [
        n(3800 * b, 2200, 0.012, 3.2, { q: 0.5 }), n(3000 * b, 1300, 0.06, 2.6, { q: 0.7, at: 0.007 }), n(1500 * p, 600, 0.09, 1.7, { q: 1 }), o(260 * p, 80, 0.1, 0.50, { drop: 0.04, drive: 3 })]) },
      { name: '채찍', variants: four((p, b) => [
        n(1400, 5200 * b, 0.035, 0.9, { attack: 0.03, q: 1.3 }), n(5600 * b, 2600, 0.03, 2, { q: 0.6, at: 0.03 }), n(2200 * p, 900, 0.07, 2, { q: 0.9, at: 0.032 }), o(280 * p, 90, 0.08, 0.43, { drop: 0.03, drive: 3, at: 0.03 })]) },
      { name: '두꺼운 정강이', variants: four((p, b) => [
        n(2900 * b, 1200, 0.03, 2.8, { q: 0.6 }), n(1300 * p, 420, 0.1, 2.4, { q: 0.8, drive: 2 }), o(190 * p, 58, 0.15, 0.68, { drop: 0.06, drive: 3 }), n(3600 * b, 2000, 0.05, 1.2, { at: 0.02 })]) },
    ],
  },
  blast: {
    label: '쾅 · 폭발', when: '땅 가르기, 띄우기, 각성, 필살기 마무리', level: 0.5,
    picks: [
      { name: '크게 터지는 폭발', variants: four((p, b) => [
        n(5000 * b, 1500, 0.03, 2.2, { filter: 'highpass' }), n(3600 * b, 180, 0.55, 2.4, { filter: 'lowpass', q: 0.4, drive: 2.5, hold: 0.05, wet: 0.5 }), o(150 * p, 36, 0.45, 1.3, { drop: 0.16, drive: 4 }), n(1300 * p, 300, 0.3, 1.2, { at: 0.05, wet: 0.5 })]) },
      { name: '짧고 단단한 폭발', variants: four((p, b) => [
        n(6000 * b, 2500, 0.02, 2.6, { filter: 'highpass' }), n(2600 * b, 300, 0.26, 2.8, { filter: 'lowpass', q: 0.6, drive: 3.5, hold: 0.03, wet: 0.25 }), o(190 * p, 48, 0.24, 1.3, { drop: 0.08, drive: 5 })]) },
      { name: '멀리 울리는 폭발', variants: four((p, b) => [
        n(4200 * b, 900, 0.05, 1.8, { filter: 'highpass' }), n(2400 * b, 120, 0.95, 2.2, { filter: 'lowpass', q: 0.3, drive: 2, hold: 0.08, wet: 0.9 }), o(120 * p, 30, 0.7, 1.3, { drop: 0.25, drive: 4 }), n(900 * p, 200, 0.6, 1.1, { at: 0.12, wet: 0.8 }), n(1800, 500, 0.12, 0.9, { at: 0.17 }), n(1500, 400, 0.1, 0.7, { at: 0.27 })]) },
    ],
  },
  smash: {
    label: '와장창 · 깨짐', when: '가드 깨짐, 멀리 날리는 강타, 얼음 창', level: 1.1,
    picks: [
      { name: '유리 보호막', variants: [1, 2, 3, 4].map((k) => [
        n(6500, 3800, 0.05, 2.4, { filter: 'highpass' }), n(4800, 2600, 0.24, 1, { q: 0.7, at: 0.01, wet: 0.3 }), ...shards(12, 1900, 0.32, 0.34, k), n(1400, 500, 0.07, 1.6)]) },
      { name: '찌그러지는 철판', variants: [1, 2, 3, 4].map((k) => [
        n(3200, 900, 0.09, 2.6, { drive: 3 }), n(2100, 700, 0.28, 1.4, { q: 2.2, at: 0.02, drive: 2, wet: 0.3 }), ...shards(8, 620, 0.22, 0.42, k + 4), o(170, 60, 0.16, 0.9, { drop: 0.06, drive: 3 })]) },
      { name: '부품이 쏟아짐', variants: [1, 2, 3, 4].map((k) => [
        n(4200, 1500, 0.05, 2.6), n(1500, 500, 0.12, 1.6, { drive: 2 }), ...shards(16, 1150, 0.55, 0.3, k + 8), n(3600, 3000, 0.4, 0.5, { at: 0.06, wet: 0.4 })]) },
    ],
  },
  thud: {
    label: '쿵 · 바닥과 벽', when: '바닥에 꽂힘, 벽 충돌, 착지', level: 0.95,
    picks: [
      { name: '무거운 쿵', variants: four((p, b) => [
        n(1700 * b, 420, 0.07, 4, { q: 0.6, drive: 2 }), o(135 * p, 38, 0.32, 1.4, { drop: 0.1, drive: 5 }), n(1000 * p, 260, 0.24, 2.6, { q: 0.5, wet: 0.4 })]) },
      { name: '돌이 갈라짐', variants: four((p, b) => [
        n(2400 * b, 700, 0.07, 3.8, { drive: 2 }), o(150 * p, 44, 0.24, 1.2, { drop: 0.08, drive: 5 }), n(1900 * b, 500, 0.07, 3, { at: 0.05 }), n(1600 * b, 600, 0.06, 2.4, { at: 0.11 }), n(1100, 300, 0.2, 0.9, { at: 0.04, wet: 0.4 })]) },
      { name: '철문', variants: four((p, b) => [
        n(1800 * b, 500, 0.07, 3.8, { drive: 2 }), o(125 * p, 40, 0.3, 1.2, { drop: 0.1, drive: 5 }), { kind: 'triangle', from: 212 * p, to: 208 * p, time: 0.45, gain: 0.4, wet: 0.6 }, { kind: 'triangle', from: 487 * p, to: 480 * p, time: 0.3, gain: 0.26, wet: 0.6 }]) },
    ],
  },
};
export const FAMILIES = Object.keys(SOUNDS) as Family[];
