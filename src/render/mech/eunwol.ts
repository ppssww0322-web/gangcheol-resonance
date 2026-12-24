import type { Builder, Design } from './builder';
import { innerFrame } from './frame';
import { edge, gem, hinge, hull, plate, type Ring, rod, seam } from './kit';

/** 은월: 아홉 꼬리의 정보상. 쫑긋한 여우 귀 안테나, 얼굴 반쪽만 가린 가면, 부채처럼 펴지는 케이블 꼬리. */

const CHEST: Ring[] = [{ y: -0.02, w: 0.14, d: 0.12, n: 2.1 }, { y: 0.06, w: 0.19, d: 0.165, z: 0.004, n: 2.1 }, { y: 0.145, w: 0.252, d: 0.205, z: 0.01, n: 2.1 }, { y: 0.225, w: 0.27, d: 0.175, n: 2.2 }, { y: 0.29, w: 0.15, d: 0.12, z: -0.015, n: 2.1 }];
const UPPER: Ring[] = [{ y: 0, w: 0.066, d: 0.076, n: 2.1 }, { y: -0.13, w: 0.08, d: 0.088, n: 2.1 }, { y: -0.29, w: 0.06, d: 0.064, n: 2.1 }];
const SLEEVE: Ring[] = [{ y: 0.03, w: 0.066, d: 0.074, n: 2.1 }, { y: -0.1, w: 0.1, d: 0.12, z: -0.01, n: 2.1 }, { y: -0.22, w: 0.13, d: 0.2, z: -0.045, n: 2.1 }, { y: -0.31, w: 0.14, d: 0.27, z: -0.085, n: 2 }];
const THIGH: Ring[] = [{ y: 0.04, w: 0.128, d: 0.15, n: 2.1 }, { y: -0.1, w: 0.14, d: 0.165, z: 0.004, n: 2.1 }, { y: -0.4, w: 0.084, d: 0.094, n: 2.1 }];
const SHIN: Ring[] = [{ y: 0.02, w: 0.08, d: 0.095, n: 2.1 }, { y: -0.12, w: 0.1, d: 0.122, z: -0.01, n: 2.1 }, { y: -0.43, w: 0.062, d: 0.072, n: 2.1 }];
const HELM: Ring[] = [{ y: 0.0, w: 0.09, d: 0.11, z: -0.024, n: 2 }, { y: 0.09, w: 0.148, d: 0.184, z: -0.016, n: 2 }, { y: 0.16, w: 0.156, d: 0.196, z: -0.018, n: 2 }, { y: 0.22, w: 0.116, d: 0.15, z: -0.024, n: 2 }, { y: 0.245, w: 0.03, d: 0.04, z: -0.03, n: 2 }];
const FACE: Ring[] = [{ y: 0.0, w: 0.022, d: 0.02, z: 0.066, n: 2 }, { y: 0.03, w: 0.064, d: 0.07, z: 0.045, n: 2 }, { y: 0.075, w: 0.104, d: 0.097, z: 0.035, n: 2 }, { y: 0.12, w: 0.118, d: 0.097, z: 0.034, n: 2 }, { y: 0.16, w: 0.12, d: 0.09, z: 0.032, n: 2 }];

function head(b: Builder): void {
  b.add('head', 'frame', hull([{ y: -0.04, w: 0.056, d: 0.056 }, { y: 0.06, w: 0.1, d: 0.12, z: -0.005 }, { y: 0.16, w: 0.124, d: 0.155, z: -0.01 }, { y: 0.21, w: 0.09, d: 0.11, z: -0.02 }], { seg: 12 }));
  b.add('head', 'main', plate(HELM, { edge: [[0, 104, 256], [0.4, 74, 286], [0.6, 60, 300]], out: 0.002, thick: 0.01, nv: 14 }));
  b.add('head', 'main', plate(HELM, { edge: [[0.44, -4, 4], [0.52, -44, 44], [0.6, -96, 96], [0.72, -140, 140], [0.98, -180, 180]], out: 0.005, thick: 0.01, ridge: 0.004, nv: 16, nu: 7 }));
  // 옆머리: 뺨을 따라 뾰족하게 내려온다
  b.both('head*', 'main', edge([[-0.03, 0.12, 0.034, 0.12, 0.014], [-0.03, 0.02, 0.036, 0.03, 0.018], [-0.006, -0.08, 0.03, -0.06, 0.012], [0.022, -0.15, 0.025, -0.148, 0.002]]), [0.078, 0.05, 0.02], [0, -76, 4]);
  // 맨얼굴은 어두운 금속, 왼쪽 반만 흰 여우 가면
  b.add('head', 'accent', plate(FACE, { edge: [[0, -90, 90], [0.4, -88, 88], [0.96, -88, 88]], out: 0.0, thick: 0.006, ridge: 0.004, nv: 12, nu: 5 }));
  b.add('head', 'sub', plate(FACE, { edge: [[0.12, 2, 10], [0.3, -4, 74], [0.62, 0, 94], [0.86, -6, 92], [1, 10, 80]], out: 0.007, thick: 0.01, ridge: 0.004, nv: 8, nu: 8 }));
  b.add('head', 'sub', edge([[-0.03, 0.0, 0.03, 0.0, 0.03], [-0.014, 0.028, 0.02, 0.02, 0.02], [0.006, 0.05, 0.009, 0.049, 0.003]]), [0.012, 0.05, 0.094], [74, 0, 0]);
  b.add('head', 'glow', edge([[0.012, -0.004, 0.014, -0.01, 0.01], [0.042, 0.012, 0.046, -0.004, 0.015], [0.084, 0.04, 0.084, 0.034, 0.004]]), [0, 0.112, 0.112], [0, 30, 0]);
  b.add('head', 'glow', edge([[-0.014, 0.0, -0.014, -0.008, 0.01], [-0.044, 0.014, -0.046, 0.0, 0.014], [-0.076, 0.032, -0.076, 0.026, 0.004]]), [0, 0.11, 0.1], [0, -30, 0]);
  for (const y of [0.05, 0.066]) b.add('head', 'glow', edge([[0, 0.002, 0, -0.002, 0.004], [0.036, 0.008, 0.036, 0.004, 0.004]]), [0.034, y, 0.096], [0, 48, 0]);
  // 여우 귀 안테나: 바깥은 은빛, 안은 자줏빛
  b.both('ear', 'main', edge([[-0.055, 0, 0.05, 0, 0.05], [-0.062, 0.08, 0.044, 0.08, 0.046], [-0.024, 0.2, 0.03, 0.2, 0.026], [0.012, 0.31, 0.015, 0.31, 0.002]]));
  b.both('ear', 'accent', edge([[-0.03, 0.02, 0.026, 0.02, 0.055], [-0.034, 0.08, 0.024, 0.08, 0.052], [0.002, 0.21, 0.01, 0.21, 0.024]]), [0, 0, 0.006]).both('ear', 'glow', edge([[-0.006, 0.04, 0.004, 0.04, 0.066], [-0.005, 0.1, 0.005, 0.1, 0.06], [0.006, 0.2, 0.008, 0.2, 0.03]]), [0, 0, 0.006]);
  b.both('head*', 'accent', hinge(0.026, 0.03), [0.082, 0.1, -0.02]);
}

function torso(b: Builder): void {
  const waist: Ring[] = [{ y: -0.05, w: 0.138, d: 0.116, n: 2.1 }, { y: 0.03, w: 0.12, d: 0.104, n: 2.1 }, { y: 0.11, w: 0.144, d: 0.12, n: 2.1 }];
  b.add('spine', 'accent', plate(waist, { edge: [[0, -126, 126], [0.98, -124, 124]], out: 0.002, thick: 0.01, nv: 14, nu: 4 }));
  b.add('spine', 'sub', plate(waist, { edge: [[0.3, -130, 130], [0.58, -130, 130]], out: 0.012, thick: 0.009, nv: 14, nu: 2 })).add('spine', 'glow', gem(0.026, 0.026, 0.012, 6), [0, 0.022, 0.08]);
  // 겉옷처럼 여민 가슴판
  b.add('chest', 'main', plate(CHEST, { edge: [[0.06, -30, 80], [0.36, -20, 86], [0.6, 2, 84], [0.8, 24, 76], [0.95, 42, 62]], out: 0.012, thick: 0.016, bevel: 0.01, nv: 10, nu: 8 }));
  b.add('chest', 'main', plate(CHEST, { edge: [[0.06, -80, 6], [0.36, -86, 2], [0.6, -84, -8], [0.8, -76, -26], [0.95, -62, -42]], out: 0.003, thick: 0.015, bevel: 0.01, nv: 10, nu: 8 }));
  b.add('chest', 'accent', plate(CHEST, { edge: [[0.02, -46, -30], [0.36, -20, -6], [0.6, 2, 16], [0.8, 24, 40], [0.96, 42, 58]], out: 0.027, thick: 0.008, nu: 7, nv: 3 }));
  b.both('chest*', 'accent', plate(CHEST, { edge: [[0.06, 90, 170], [0.86, 100, 168]], out: 0.002, thick: 0.013, nv: 8, nu: 5 }));
  // 초승달 코어
  b.add('chest', 'glow', gem(0.044, 0.044, 0.022, 8), [-0.034, 0.155, 0.118], [0, -16, 0]);
  b.add('chest', 'sub', edge([[-0.004, 0.0, 0.002, 0.002, 0.004], [-0.03, 0.026, -0.012, 0.03, 0.012], [-0.034, 0.06, -0.016, 0.06, 0.013], [-0.022, 0.094, -0.01, 0.086, 0.01], [0.012, 0.11, 0.013, 0.109, 0.002]]), [-0.018, 0.1, 0.13], [0, -16, 0]);
  b.add('neck', 'accent', plate([{ y: -0.02, w: 0.13, d: 0.13, n: 2 }, { y: 0.07, w: 0.1, d: 0.108, n: 2 }], { edge: [[0, 24, 336], [1, 50, 310]], out: 0, thick: 0.009, nv: 14, nu: 2, back: true }));
}

function arms(b: Builder): void {
  const pad: Ring[] = [{ y: 0.065, w: 0.05, d: 0.08, n: 2 }, { y: 0.045, w: 0.13, d: 0.15, x: 0.018, n: 2 }, { y: -0.04, w: 0.155, d: 0.17, x: 0.03, n: 2 }, { y: -0.15, w: 0.14, d: 0.15, x: 0.036, n: 2 }];
  b.both('pad', 'main', plate(pad, { edge: [[0, -10, 190], [0.4, 0, 180], [0.75, 30, 150], [1, 84, 96]], out: 0.008, thick: 0.014, ridge: 0.01, back: true, nv: 10, nu: 7 }));
  b.both('pad', 'accent', plate(pad, { edge: [[0.16, 50, 130], [0.46, 62, 118], [0.7, 86, 94]], out: 0.021, thick: 0.007, ridge: 0.01, nu: 5 })).both('pad', 'glow', hinge(0.018, 0.012), [0.112, -0.018, 0]);
  b.both('arm', 'accent', plate(UPPER, { edge: [[0.26, 4, 176], [0.94, 16, 164]], out: 0, thick: 0.01, nv: 8, nu: 3 }));
  // 넓은 소매꼴 아래팔
  b.both('fore', 'main', plate(SLEEVE, { edge: [[0.06, 40, 140], [0.24, 0, 190], [0.7, -6, 196], [1, 20, 200]], out: 0.002, thick: 0.012, back: true, nv: 12, nu: 7 }));
  b.both('fore', 'main', plate(SLEEVE, { edge: [[0.3, 200, 350], [0.7, 206, 344], [0.96, 214, 300]], out: 0, thick: 0.011, back: true, nv: 10, nu: 5 }));
  b.both('fore', 'accent', plate(SLEEVE, { edge: [[0.86, 0, 200], [0.96, 14, 202]], out: 0.015, thick: 0.006, nv: 12, nu: 2 })).both('fore', 'glow', seam(SLEEVE, [[0.3, 90], [0.8, 100]], 0.008, 0.0145), undefined, undefined, undefined, true);
  b.hand(0.92, 12, { palm: 'frame', tips: 'sub', slim: 0.8 });
  for (let k = 0; k < 4; k++) b.both('hand', 'glow', edge([[-0.006, 0, 0.006, 0, 0.01], [-0.02, -0.06, -0.018, -0.061, 0.002]]), [-0.03, -0.118, (1.5 - k) * 0.0165], [0, 0, -34]);
}

function legs(b: Builder): void {
  const hip: Ring[] = [{ y: 0.09, w: 0.155, d: 0.13, n: 2.1 }, { y: 0.01, w: 0.205, d: 0.175, n: 2.1 }, { y: -0.08, w: 0.18, d: 0.16, n: 2.1 }];
  b.add('hips', 'accent', plate(hip, { edge: [[0.02, -180, 180], [0.96, -180, 180]], out: 0.002, thick: 0.012, nv: 18, nu: 4 }));
  // 비대칭 자락: 앞은 긴 띠 하나, 옆은 짧은 판
  const fall: Ring[] = [{ y: 0.03, w: 0.11, d: 0.11, z: -0.055, n: 2 }, { y: -0.2, w: 0.13, d: 0.11, z: -0.045, n: 2 }, { y: -0.42, w: 0.12, d: 0.11, z: -0.04, n: 2 }];
  b.add('sash', 'main', plate(fall, { edge: [[0, -44, 44], [0.8, -50, 50], [1, -4, 4]], thick: 0.012, ridge: 0.008, back: true, nv: 7, nu: 6 })).add('sash', 'accent', plate(fall, { edge: [[0.1, -16, 16], [0.7, -20, 20], [0.86, -3, 3]], out: 0.012, thick: 0.006, ridge: 0.008, nu: 5 }));
  b.both('side', 'main', plate([{ y: 0.02, w: 0.14, d: 0.14, z: -0.07, n: 2 }, { y: -0.12, w: 0.18, d: 0.15, z: -0.055, n: 2 }, { y: -0.27, w: 0.16, d: 0.15, z: -0.045, n: 2 }], { edge: [[0, -50, 50], [0.6, -60, 60], [1, 10, 24]], thick: 0.013, ridge: 0.01, back: true, nv: 8, nu: 6 }));
  b.both('leg', 'accent', plate(THIGH, { edge: [[0.1, -80, 130], [0.96, -70, 120]], out: 0.002, thick: 0.012, nv: 11, nu: 5 })).both('leg', 'main', plate(THIGH, { edge: [[0.44, 10, 120], [0.7, 0, 130], [0.96, 20, 90]], out: 0.015, thick: 0.01, nv: 8, nu: 5 }));
  b.both('shin', 'sub', edge([[-0.002, 0.11, 0.002, 0.11, 0.004], [-0.026, 0.03, 0.026, 0.03, 0.03], [-0.002, -0.08, 0.002, -0.08, 0.005]]), [0, 0, 0.056]);
  b.both('shin', 'main', plate(SHIN, { edge: [[0.18, -40, 130], [0.6, -54, 146], [0.98, -50, 120]], out: 0.003, thick: 0.013, ridge: 0.008, nv: 11, nu: 6 })).both('shin', 'accent', plate(SHIN, { edge: [[0.2, 158, 300], [0.96, 154, 298]], out: 0, thick: 0.011, nv: 7, nu: 3 }));
  b.both('shin', 'glow', seam(SHIN, [[0.3, 50], [0.6, 62], [0.9, 40]], 0.007, 0.018), undefined, undefined, undefined, true);
  // 여우 발: 뒤꿈치를 든 발끝
  b.both('foot', 'main', hull([{ y: -0.045, w: 0.048, d: 0.07, z: -0.02, n: 2.2 }, { y: 0.03, w: 0.07, d: 0.08, z: -0.01, n: 2.2 }, { y: 0.12, w: 0.08, d: 0.05, z: 0.022, n: 2.4 }, { y: 0.17, w: 0.056, d: 0.032, z: 0.034, n: 2.4 }], { seg: 12 }), undefined, [90, 0, 0]);
  for (const x of [-0.022, 0, 0.022]) b.both('foot', 'accent', edge([[-0.01, 0, 0.01, 0, 0.018], [-0.012, 0.045, -0.009, 0.044, 0.002]]), [x, -0.034, 0.158], [90, 90, 0]);
  b.both('foot', 'accent', edge([[0.016, 0.05, -0.02, 0.05, 0.014], [-0.01, -0.058, -0.026, -0.058, 0.01]]), [0, 0, -0.034], [0, -90, 0]);
}

/** 꼬리 아홉: 부채꼴로 벌어진 각도(도). 가운데 하나와 좌우 네 쌍. */
const TAILS = [0, 21, -21, 42, -42, 64, -64, 87, -87] as const;

export const eunwol: Design = {
  palette: { main: 0xb9c0ca, deep: 0x7e8694, sub: 0xf0eee9, accent: 0x7a2358, glow: 0xff4a55, frame: 0x1c141c, scarf: 0xff4a55 },
  alt: { main: 0xd9a441, deep: 0x94692a, sub: 0xf5ecd8, accent: 0x27324f, glow: 0x5fe0ff, frame: 0x14171f, scarf: 0x5fe0ff },
  scale: 0.97, shoulder: 0.18, hip: 0.09,
  extras: [
    { name: 'sash', parent: 'hips', at: [0.02, 0.03, 0.115], rot: [-6, 0, 0], skirt: { angle: 0, legs: ['L', 'R'], k: 0.9 }, sway: { turn: [2, 0, 1], beat: 1.7, phase: 1 } },
    ...[1, -1].flatMap((s) => {
      const side = (s > 0 ? 'L' : 'R') as 'L' | 'R';
      return [
        { name: `ear${side}`, parent: 'head', at: [0.056 * s, 0.195, -0.025] as const, rot: [-8, 10 * s, -20 * s] as const, sway: { turn: [3, 0, 4 * s] as const, beat: 1.3, phase: s } },
        { name: `pad${side}`, parent: 'chest', at: [0.18 * s, 0.25, 0] as const, follow: { bone: `arm${side}` as const, k: 0.48 }, open: { rot: [0, 0, 20 * s] as const } },
        { name: `side${side}`, parent: 'hips', at: [0.1 * s, 0.03, -0.01] as const, rot: [-18, 94 * s, 0] as const, skirt: { angle: 94 * s, legs: [side], k: 0.84 }, open: { rot: [-16, 0, 0] as const } },
      ];
    }),
    // 꼬리마다 세 마디: 뿌리는 위로 솟고, 가운데서 휘고, 끝은 다시 말린다
    ...TAILS.flatMap((a, i) => [
      { name: `tail${i}a`, parent: 'hips', at: [Math.sin((a * Math.PI) / 180) * 0.05, 0.03, -0.1] as const, rot: [-52 + Math.abs(a) * 0.1, 0, -a] as const, sway: { turn: [3, 0, 3] as const, beat: 1.5, phase: i * 0.8 }, open: { rot: [14, 0, 0] as const } },
      { name: `tail${i}b`, parent: `tail${i}a`, at: [0, 0.32, 0] as const, rot: [30, 0, 0] as const, sway: { turn: [6, 0, 5] as const, beat: 1.5, phase: i * 0.8 - 0.9 } },
      { name: `tail${i}c`, parent: `tail${i}b`, at: [0, 0.3, 0] as const, rot: [-34, 0, 0] as const, sway: { turn: [9, 0, 7] as const, beat: 1.5, phase: i * 0.8 - 1.8 } },
      { name: `fire${i}`, parent: `tail${i}c`, at: [0, 0.22, 0] as const, open: { hidden: true } },
    ]),
  ],
  build(b) {
    innerFrame(b, { waist: 0.7, chest: 0.64, arm: 0.7, leg: 0.78, neck: 0.72 });
    head(b);
    torso(b);
    arms(b);
    legs(b);
    b.add('hips', 'accent', hull([{ y: 0, w: 0.15, d: 0.1, n: 2.2 }, { y: 0.05, w: 0.1, d: 0.07, n: 2.2 }], { seg: 10, steps: 1 }), [0, 0.03, -0.075], [-90, 0, 0]);
    for (let i = 0; i < TAILS.length; i++) {
      b.add(`tail${i}a`, 'accent', rod([0, 0, 0], [0, 0.32, 0], 0.017, 0.02, 6)).add(`tail${i}a`, 'main', hull([{ y: 0.2, w: 0.05, d: 0.05, n: 2 }, { y: 0.32, w: 0.072, d: 0.072, n: 2 }], { seg: 7, steps: 1 }));
      b.add(`tail${i}b`, 'main', hull([{ y: -0.01, w: 0.066, d: 0.066, n: 2 }, { y: 0.15, w: 0.1, d: 0.1, n: 2 }, { y: 0.29, w: 0.092, d: 0.092, n: 2 }], { seg: 7, steps: 1 })).add(`tail${i}b`, 'accent', hull([{ y: 0.05, w: 0.092, d: 0.092, n: 2 }, { y: 0.075, w: 0.098, d: 0.098, n: 2 }], { seg: 7, steps: 1 }));
      b.add(`tail${i}c`, i % 2 ? 'accent' : 'sub', hull([{ y: -0.01, w: 0.084, d: 0.084, n: 2 }, { y: 0.09, w: 0.096, d: 0.096, n: 2 }, { y: 0.28, w: 0.004, d: 0.004, n: 2 }], { seg: 7, steps: 1 })).add(`tail${i}c`, 'glow', hull([{ y: -0.018, w: 0.092, d: 0.092, n: 2 }, { y: -0.004, w: 0.092, d: 0.092, n: 2 }], { seg: 7, steps: 1 }));
      // 각성: 꼬리 끝마다 여우불
      b.add(`fire${i}`, 'glow', edge([[-0.002, -0.05, 0.002, -0.05, 0.006], [-0.05, 0.05, 0.05, 0.04, 0.06], [-0.012, 0.15, 0.036, 0.13, 0.03], [0.0, 0.26, 0.003, 0.26, 0.002]]));
    }
  },
};
