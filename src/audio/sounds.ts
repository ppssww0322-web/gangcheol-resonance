/**
 * 타격음의 재료. Kenney의 무료 녹음(CC0, 상업적 이용 가능)을 두세 겹 겹치고, 새 후보(5번)는 그 밑에 합성한 저음 몸통을 깐다.
 * 계열마다 후보(picks) 5개가 있고, 후보마다 서로 다른 녹음 5벌을 번갈아 낸다.
 * 파일은 public/sounds/에 있고, 이름 뒤 숫자(0~4)가 몇 번째 녹음인지다.
 */
export type Family = 'punch' | 'kick' | 'blast' | 'smash' | 'thud';

export interface Clip {
  readonly file: string;
  readonly gain: number;
  /** 빠르기. 1보다 크면 높고 짧게, 작으면 낮고 길게 들린다. */
  readonly rate?: number;
  /** 늦게 시작(초). */
  readonly at?: number;
  /** 이 길이(초)에서 자른다. */
  readonly time?: number;
  /** 이 높이(Hz) 아래를 깎는다. 겹쳤을 때 저음이 뭉치지 않게 한다. */
  readonly high?: number;
  /** 거칠기. 올리면 저음 위주의 녹음도 폰 스피커에서 들린다. */
  readonly drive?: number;
  /** 경기장 울림. */
  readonly wet?: number;
}
/** 기운·충전·버튼처럼 녹음이 없는 소리를 합성하는 재료 한 겹. */
export interface Layer {
  readonly kind: 'noise' | OscillatorType;
  /** 시작 높이 → 끝 높이(Hz), 길이(초), 크기. */
  readonly from: number;
  readonly to: number;
  readonly time: number;
  readonly gain: number;
  /** 늦게 시작 / 커지는 시간(초). */
  readonly at?: number;
  readonly attack?: number;
  readonly filter?: BiquadFilterType;
  readonly q?: number;
  readonly drive?: number;
  readonly wet?: number;
}

/** level은 계열 전체 크기. 다섯 계열이 비슷한 크기로 들리게 맞춘 값이다. */
export interface SoundPick { readonly name: string; readonly level: number; readonly variants: readonly (readonly Clip[])[]; /** 녹음 밑에 까는 합성 몸통(낮은 울림과 첫머리). */ readonly body?: readonly Layer[] }

const c = (file: string, gain: number, more: Partial<Clip> = {}): Clip => ({ file, gain, ...more });
/** 녹음 5벌로 변형 5개를 만든다. i는 몇 번째 녹음, j는 i와 엇갈리게 고른 번호. */
const five = (make: (i: number, j: number) => Clip[]) => [0, 1, 2, 3, 4].map((i) => make(i, (i * 2 + 1) % 5));

/** 닿는 순간의 날카로운 첫머리. 이것이 있어야 폰의 작은 스피커에서도 찰지게 들린다. */
const snap = (i: number, gain: number, rate = 1.3): Clip[] => [c('chop0', gain, { rate: rate * (0.9 + i * 0.05) }), c('latch0', gain * 0.35, { rate: 0.8 + ((i * 3) % 5) * 0.08, time: 0.06 })];

/** 흩어져 떨어지는 파편: 녹음 여러 개를 점점 벌어지는 간격으로 이어 낸다. */
export const scatter = (name: string, count: number, spread: number, gain: number, seed: number, more: Partial<Clip> = {}): Clip[] =>
  Array.from({ length: count }, (_, k) => c(`${name}${(k + seed) % 5}`, gain * (1 - (k / count) * 0.65), { rate: 0.85 + ((k * 7 + seed * 3) % 10) * 0.05, at: 0.03 + ((k + 0.4) / count) ** 1.4 * spread, wet: 0.3, ...more }));

export const SOUNDS: Readonly<Record<Family, { label: string; when: string; picks: readonly SoundPick[] }>> = {
  punch: {
    label: '퍽 · 주먹', when: '강림의 주먹, 잡기',
    picks: [
      { name: '격투 게임 주먹', level: 1.35, variants: five((i, j) => [c(`punch-mid${i}`, 1.3, { high: 110, drive: 2 }), c(`wood-light${j}`, 0.5, { rate: 1.15 }), c(`generic${i}`, 0.45, { rate: 1.3, high: 500 }), ...snap(i, 1.08)]) },
      { name: '묵직한 주먹', level: 1.05, variants: five((i, j) => [c(`punch-heavy${i}`, 1.5, { high: 110, drive: 2.5 }), c(`wood-mid${j}`, 0.5), c(`plate-light${i}`, 0.22, { high: 900 }), ...snap(j, 0.96, 1)]) },
      { name: '무쇠 주먹', level: 1.45, variants: five((i, j) => [c(`punch-mid${i}`, 1.2, { high: 110, drive: 2 }), c(`metal-mid${j}`, 0.5, { rate: 0.85 }), c(`plate-light${j}`, 0.4), ...snap(i, 0.72, 1.5)]) },
      { name: '맨몸 그대로', level: 0.95, variants: five((i) => [c(`punch-mid${i}`, 1.9, { high: 110, rate: 1.2, drive: 3 }), c('leather0', 1, { rate: 1.3 + i * 0.05, time: 0.1 }), ...snap(i, 0.6, 1.1)]) },
      { name: '새 주먹 · 묵직', level: 1, variants: five((i, j) => [c(`punch-heavy${i}`, 1.5, { rate: 0.92, drive: 2.2 }), c(`punch-mid${j}`, 1, { at: 0.004, rate: 0.95, drive: 1.6 }), c(`metal-mid${i}`, 0.22, { rate: 0.7, at: 0.006 }), c('leather0', 0.5, { rate: 1.1 + i * 0.06, time: 0.09 })]),
        body: [{ kind: 'sine', from: 185, to: 46, time: 0.17, gain: 0.85, drive: 2 }, { kind: 'noise', filter: 'lowpass', from: 3800, to: 320, time: 0.075, gain: 0.5 }, { kind: 'noise', from: 3400, to: 1700, time: 0.045, gain: 1.1, q: 0.5 }] },
    ],
  },
  kick: {
    label: '쫙 · 발차기', when: '유화의 발차기, 쓸기',
    picks: [
      { name: '찰진 발차기', level: 1.4, variants: five((i, j) => [c('chop0', 0.7, { rate: 0.92 + i * 0.05 }), c(`punch-mid${j}`, 1.1, { high: 110, rate: 1.15, drive: 2 }), c(`book${i % 3}`, 0.5, { rate: 1.2 }), ...snap(j, 0.84, 1.7)]) },
      { name: '빠른 정강이', level: 1.5, variants: five((i, j) => [c(`step${i}`, 0.9, { rate: 1.25 }), c(`punch-mid${j}`, 1, { high: 110, rate: 1.3, drive: 2 }), c(`generic${j}`, 0.4, { rate: 1.5, high: 700 }), ...snap(i, 1.32, 1.6)]) },
      { name: '무거운 돌려차기', level: 1.05, variants: five((i, j) => [c(`book${i % 3}`, 0.8, { rate: 0.95 }), c(`punch-heavy${i}`, 1.4, { high: 110, drive: 2.5 }), c(`wood-light${j}`, 0.4), ...snap(j, 1.20, 1.05)]) },
      { name: '칼날 다리', level: 1.45, variants: five((i, j) => [c(`slice${i % 2}`, 0.55, { rate: 1.3, time: 0.16 }), c('chop0', 0.5, { rate: 1.05 + i * 0.04 }), c(`punch-mid${j}`, 1.1, { high: 110, rate: 1.1, drive: 2 }), c(`metal-light${i}`, 0.12), ...snap(j, 0.72, 1.6)]) },
      { name: '새 발차기 · 찰짐', level: 1, variants: five((i, j) => [c(`punch-heavy${j}`, 1.2, { rate: 1.12, drive: 2.2 }), c(`book${i % 3}`, 0.9, { rate: 1.05 }), c(`punch-mid${i}`, 0.9, { at: 0.003, rate: 1.15, drive: 1.8 }), c(`slice${i % 2}`, 0.22, { rate: 1.5, time: 0.12 })]),
        body: [{ kind: 'sine', from: 230, to: 58, time: 0.14, gain: 0.75, drive: 2 }, { kind: 'noise', from: 4200, to: 900, time: 0.085, gain: 1, q: 0.6 }] },
    ],
  },
  blast: {
    label: '쾅 · 폭발', when: '땅 가르기, 띄우기, 각성, 필살기 마무리',
    picks: [
      { name: '크게 터지는 폭발', level: 0.85, variants: five((i) => [c(`explode${i % 4}`, 1.3, { drive: 1.5, time: 1 }), c(`metal-heavy${i}`, 0.5), ...snap(i, 0.4, 0.7)]) },
      { name: '짧고 단단한 폭발', level: 0.85, variants: five((i, j) => [c(`explode${(i + 1) % 4}`, 1.3, { rate: 1.5, time: 0.4, drive: 2 }), c(`plate-heavy${j}`, 0.7), c(`punch-heavy${i}`, 0.8, { drive: 2 }), ...snap(i, 0.5, 0.8)]) },
      { name: '멀리 울리는 폭발', level: 0.6, variants: five((i) => [c(`explode${(i + 3) % 5}`, 1.2, { rate: 0.8, drive: 1.5, wet: 0.7 }), c(`rumble${i % 2}`, 1, { drive: 2 }), c('explode2', 0.5, { high: 700, time: 0.6 })]) },
      { name: '쇳덩이 폭발', level: 1.5, variants: five((i, j) => [c('explode2', 1, { rate: 0.95 + i * 0.05, time: 0.7 }), c(`plate-heavy${i}`, 0.9, { rate: 0.8, wet: 0.4 }), c(`metal-heavy${j}`, 0.6)]) },
      { name: '새 폭발 · 배를 울림', level: 0.8, variants: five((i, j) => [c(`explode${i % 4}`, 1.3, { rate: 0.78, drive: 2, time: 1.1, wet: 0.35 }), c(`punch-heavy${j}`, 1, { rate: 0.8, drive: 2.5 }), c(`rumble${i % 2}`, 0.6, { rate: 0.8, drive: 2, at: 0.05 })]),
        body: [{ kind: 'sine', from: 135, to: 30, time: 0.5, gain: 1, drive: 2.6 }, { kind: 'noise', filter: 'lowpass', from: 2600, to: 130, time: 0.42, gain: 0.7, wet: 0.3 }] },
    ],
  },
  smash: {
    label: '와장창 · 깨짐', when: '가드 깨짐, 멀리 날리는 강타, 얼음 창',
    picks: [
      { name: '유리 보호막', level: 2.3, variants: five((i, j) => [c(`glass-heavy${i}`, 0.9), c(`glass-mid${j}`, 0.7, { at: 0.015 }), ...scatter('glass-light', 8, 0.34, 0.5, i)]) },
      { name: '찌그러지는 철판', level: 2.3, variants: five((i, j) => [c(`plate-mid${i}`, 1), c(`metal-heavy${j}`, 0.7), c(`tin${i}`, 0.6, { at: 0.03 }), c(`pot${i % 3}`, 0.35, { at: 0.02, time: 0.45 }), ...snap(i, 0.4, 0.8)]) },
      { name: '부품이 쏟아짐', level: 2.3, variants: five((i, j) => [c(`plate-light${i}`, 0.9), c(`metal-heavy${j}`, 0.7), ...scatter('metal-light', 5, 0.4, 0.35, i), ...scatter('tin', 5, 0.5, 0.45, j)]) },
      { name: '유리와 쇠', level: 2.5, variants: five((i, j) => [c(`glass-mid${i}`, 0.9), c(`plate-mid${j}`, 0.6), ...scatter('glass-light', 5, 0.3, 0.4, i), ...scatter('metal-light', 3, 0.4, 0.25, j)]) },
      { name: '새 깨짐 · 장갑 박살', level: 1.1, variants: five((i, j) => [c(`plate-heavy${i}`, 1.3, { rate: 0.82, drive: 1.8, wet: 0.25 }), c(`metal-heavy${j}`, 0.9, { rate: 0.75, drive: 1.6 }), c(`glass-heavy${i}`, 0.8, { rate: 0.72, at: 0.012 }), ...scatter('metal-light', 5, 0.55, 0.3, i, { rate: 0.6 + i * 0.05 }), ...scatter('glass-light', 6, 0.7, 0.3, j, { rate: 0.7 + j * 0.06 }), ...scatter('tin', 4, 0.8, 0.22, i + j, { rate: 0.65 + j * 0.05 })]),
        body: [{ kind: 'sine', from: 160, to: 44, time: 0.2, gain: 0.7, drive: 2.2 }, { kind: 'noise', from: 5200, to: 1500, time: 0.22, gain: 0.6, q: 0.5, wet: 0.3 }] },
    ],
  },
  thud: {
    label: '쿵 · 바닥과 벽', when: '땅 부수기, 바닥에 꽂힘, 벽 충돌',
    picks: [
      { name: '땅이 울림', level: 1.3, variants: five((i, j) => [c(`mining${i}`, 1.3, { drive: 2.5 }), c(`plank${j}`, 0.7), c(`generic${i}`, 0.5), ...snap(i, 0.60, 0.6)]) },
      { name: '돌이 갈라짐', level: 1.3, variants: five((i, j) => [c(`mining${i}`, 1, { rate: 1.2, drive: 3 }), c(`plank${j}`, 0.8, { rate: 0.9 }), ...scatter('plank', 4, 0.22, 0.5, i, { rate: 1.4 }), ...scatter('generic', 5, 0.3, 0.5, j), ...snap(j, 0.70, 0.65)]) },
      { name: '철문', level: 1.6, variants: five((i, j) => [c(`plate-heavy${i}`, 1.2, { drive: 1.5, wet: 0.4 }), c(`mining${j}`, 0.7, { drive: 2 }), c(`metal-heavy${i}`, 0.5), c(`metal-mid${j}`, 0.35, { rate: 0.7 })]) },
      { name: '통나무 쿵', level: 1.8, variants: five((i, j) => [c(`wood-heavy${i}`, 1.2, { rate: 0.8, drive: 2 }), c(`mining${j}`, 0.7, { drive: 2 }), c(`plank${i}`, 0.5), ...snap(i, 0.60, 0.6)]) },
      { name: '새 바닥 · 깊은 쿵', level: 1, variants: five((i, j) => [c(`mining${i}`, 1.2, { rate: 0.85, drive: 2.6 }), c(`wood-heavy${j}`, 0.9, { rate: 0.7, drive: 2 }), ...scatter('generic', 5, 0.4, 0.4, i, { rate: 0.8 }), ...scatter('plank', 3, 0.35, 0.3, j)]),
        body: [{ kind: 'sine', from: 125, to: 34, time: 0.32, gain: 1, drive: 2.4 }, { kind: 'noise', filter: 'lowpass', from: 1300, to: 120, time: 0.2, gain: 0.7 }] },
    ],
  },
};
/** 필살기 소리의 기체별 색깔. beat는 중간 타격마다, last는 마지막 한 방에 얹는다. */
export const ULT_COLORS: Readonly<Record<string, { family: Family; beat: readonly Layer[]; last: readonly Layer[] }>> = {
  // 종처럼 울리는 주먹
  gangrim: { family: 'punch', beat: [{ kind: 'triangle', from: 98, to: 92, time: 0.3, gain: 0.3, wet: 0.5 }], last: [{ kind: 'triangle', from: 131, to: 127, time: 2.4, gain: 0.45, wet: 0.8 }, { kind: 'sine', from: 361, to: 356, time: 1.6, gain: 0.16, wet: 0.8 }] },
  // 불길이 확 번진다
  yuhwa: { family: 'kick', beat: [{ kind: 'noise', from: 500, to: 2600, time: 0.2, gain: 0.45, attack: 0.03, q: 0.8 }], last: [{ kind: 'noise', from: 300, to: 3400, time: 1.1, gain: 0.7, attack: 0.18, q: 0.7, wet: 0.5 }] },
  // 용광로 문이 내려앉는다
  cheolsan: { family: 'thud', beat: [{ kind: 'square', from: 74, to: 61, time: 0.35, gain: 0.3, drive: 3 }, { kind: 'triangle', from: 311, to: 300, time: 0.3, gain: 0.2, wet: 0.5 }], last: [{ kind: 'square', from: 62, to: 37, time: 1.3, gain: 0.35, drive: 3 }, { kind: 'triangle', from: 208, to: 200, time: 1.5, gain: 0.3, wet: 0.7 }] },
  // 얼음이 쩍 갈라진다
  seolrin: { family: 'smash', beat: [{ kind: 'triangle', from: 2100, to: 1300, time: 0.12, gain: 0.2, wet: 0.7 }], last: [{ kind: 'triangle', from: 3100, to: 700, time: 0.5, gain: 0.28, wet: 0.9 }, { kind: 'noise', filter: 'highpass', from: 6000, to: 3000, time: 0.7, gain: 0.3, wet: 0.6 }] },
  // 칼날이 공기를 가른다
  heukjo: { family: 'kick', beat: [{ kind: 'noise', from: 7000, to: 1800, time: 0.13, gain: 0.7, q: 1.6 }], last: [{ kind: 'noise', from: 9000, to: 900, time: 0.5, gain: 0.8, q: 1.8, wet: 0.5 }, { kind: 'sawtooth', from: 1500, to: 180, time: 0.3, gain: 0.14, wet: 0.5 }] },
  // 포성
  bia: { family: 'blast', beat: [{ kind: 'noise', filter: 'lowpass', from: 5200, to: 260, time: 0.16, gain: 0.8, drive: 2 }], last: [{ kind: 'noise', filter: 'lowpass', from: 7000, to: 90, time: 1.2, gain: 1, drive: 2.5, wet: 0.7 }] },
  // 전기가 튀고 천둥이 친다
  noejin: { family: 'punch', beat: [{ kind: 'sawtooth', from: 1900, to: 90, time: 0.1, gain: 0.35, drive: 4 }], last: [{ kind: 'sawtooth', from: 2600, to: 40, time: 0.35, gain: 0.4, drive: 4 }, { kind: 'noise', filter: 'lowpass', from: 1500, to: 70, time: 2, gain: 0.9, at: 0.2, attack: 0.08, wet: 0.7 }] },
  // 용이 으르렁거린다
  mir: { family: 'punch', beat: [{ kind: 'sawtooth', from: 88, to: 52, time: 0.3, gain: 0.35, drive: 4 }], last: [{ kind: 'sawtooth', from: 120, to: 38, time: 1.7, gain: 0.42, attack: 0.08, drive: 4, wet: 0.5 }] },
  // 돌풍
  narae: { family: 'kick', beat: [{ kind: 'noise', from: 1100, to: 4200, time: 0.18, gain: 0.55, attack: 0.05, q: 1.4 }], last: [{ kind: 'noise', from: 5200, to: 380, time: 1.4, gain: 0.7, q: 1.3, wet: 0.6 }] },
  // 도깨비불이 깜박인다
  eunwol: { family: 'kick', beat: [{ kind: 'triangle', from: 620, to: 1500, time: 0.12, gain: 0.25, wet: 0.7 }], last: [{ kind: 'triangle', from: 1700, to: 210, time: 0.9, gain: 0.3, wet: 0.9 }, { kind: 'sine', from: 214, to: 203, time: 1.6, gain: 0.25, wet: 0.8 }] },
  // 물기둥이 덮친다
  yeoul: { family: 'thud', beat: [{ kind: 'noise', filter: 'lowpass', from: 900, to: 2600, time: 0.24, gain: 0.55, attack: 0.05 }], last: [{ kind: 'noise', filter: 'lowpass', from: 3600, to: 200, time: 2, gain: 0.85, attack: 0.05, wet: 0.7 }] },
  // 세상이 꺼지고 별이 터진다
  taehwang: { family: 'blast', beat: [{ kind: 'sine', from: 66, to: 33, time: 0.4, gain: 0.7, drive: 3 }], last: [{ kind: 'sine', from: 72, to: 24, time: 2.4, gain: 0.8, drive: 3 }, { kind: 'triangle', from: 98, to: 97, time: 2.6, gain: 0.35, wet: 0.9 }] },
};
export const FAMILIES = Object.keys(SOUNDS) as Family[];

/** 타격 계열 말고 다른 곳(막기, 휘두르기, 대시, 착지)에서 쓰는 녹음. */
const EXTRA = ['explode4', 'rumble0', 'cloth0', 'cloth1', 'cloth2', 'cloth3', 'slice0', 'slice1', ...[0, 1, 2, 3, 4].flatMap((i) => [`step${i}`, `generic${i}`, `plate-light${i}`, `metal-mid${i}`, `mining${i}`, `plank${i}`])];
export const SOUND_FILES = [...new Set([...EXTRA, ...FAMILIES.flatMap((f) => SOUNDS[f].picks.flatMap((p) => p.variants.flat().map((x) => x.file)))])];
