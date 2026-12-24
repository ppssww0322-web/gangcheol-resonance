import type { Builder, Design } from './builder';
import { innerFrame } from './frame';
import { edge, gem, hinge, hull, plate, type Ring, rod, seam } from './kit';

/** 나래: 하늘 정원에서 쫓겨난 새. 키보다 큰 접이식 날개, 학처럼 가늘고 긴 다리, 부리 투구. */

const CHEST: Ring[] = [{ y: -0.02, w: 0.14, d: 0.12, n: 2.1 }, { y: 0.06, w: 0.185, d: 0.17, z: 0.008, n: 2.1 }, { y: 0.15, w: 0.235, d: 0.225, z: 0.02, n: 2 }, { y: 0.23, w: 0.25, d: 0.19, z: 0.004, n: 2.2 }, { y: 0.29, w: 0.14, d: 0.12, z: -0.012, n: 2.1 }];
const UPPER: Ring[] = [{ y: 0, w: 0.064, d: 0.072, n: 2.1 }, { y: -0.13, w: 0.076, d: 0.084, n: 2.1 }, { y: -0.29, w: 0.056, d: 0.06, n: 2.1 }];
const FOREARM: Ring[] = [{ y: 0.03, w: 0.062, d: 0.07, n: 2.1 }, { y: -0.1, w: 0.084, d: 0.095, n: 2.1 }, { y: -0.28, w: 0.062, d: 0.068, n: 2.1 }];
const THIGH: Ring[] = [{ y: 0.05, w: 0.13, d: 0.16, n: 2.1 }, { y: -0.08, w: 0.135, d: 0.165, z: 0.004, n: 2.1 }, { y: -0.24, w: 0.09, d: 0.105, z: 0.006, n: 2.1 }, { y: -0.41, w: 0.062, d: 0.07, n: 2.1 }];
const SHIN: Ring[] = [{ y: 0.02, w: 0.062, d: 0.074, n: 2.1 }, { y: -0.1, w: 0.076, d: 0.09, z: -0.008, n: 2.1 }, { y: -0.42, w: 0.044, d: 0.05, n: 2.1 }];
const HELM: Ring[] = [{ y: 0.02, w: 0.09, d: 0.11, z: -0.02, n: 2 }, { y: 0.09, w: 0.14, d: 0.18, z: -0.012, n: 2 }, { y: 0.16, w: 0.148, d: 0.192, z: -0.014, n: 2 }, { y: 0.215, w: 0.108, d: 0.15, z: -0.024, n: 2 }, { y: 0.238, w: 0.03, d: 0.05, z: -0.034, n: 2 }];
const FACE: Ring[] = [{ y: 0.0, w: 0.024, d: 0.02, z: 0.062, n: 2 }, { y: 0.028, w: 0.062, d: 0.068, z: 0.044, n: 2 }, { y: 0.07, w: 0.1, d: 0.095, z: 0.034, n: 2 }, { y: 0.112, w: 0.112, d: 0.095, z: 0.034, n: 2 }];

/** 깃 한 장. +y로 뻗고 끝이 둥글게 좁아진다. */
const quill = (l: number, w: number, t = 0.013) => edge([[-w * 0.2, 0, w * 0.2, 0, t], [-w * 0.42, l * 0.25, w * 0.42, l * 0.25, t], [-w * 0.5, l * 0.68, w * 0.4, l * 0.7, t * 0.8], [-w * 0.3, l * 0.9, w * 0.12, l * 0.93, t * 0.5], [-w * 0.12, l, -w * 0.08, l, 0.002]], 0.55);

function head(b: Builder): void {
  b.add('head', 'frame', hull([{ y: -0.04, w: 0.056, d: 0.056 }, { y: 0.06, w: 0.096, d: 0.115, z: -0.005 }, { y: 0.16, w: 0.118, d: 0.148, z: -0.01 }, { y: 0.205, w: 0.08, d: 0.11, z: -0.02 }], { seg: 12 }));
  b.add('head', 'main', plate(HELM, { edge: [[0, 112, 248], [0.35, 72, 288], [0.6, 60, 300]], out: 0.002, thick: 0.01, nv: 14 }));
  b.add('head', 'main', plate(HELM, { edge: [[0.42, -30, 30], [0.5, -66, 66], [0.6, -120, 120], [0.98, -180, 180]], out: 0.005, thick: 0.01, nv: 16, nu: 6 }));
  b.add('head', 'sub', plate(FACE, { edge: [[0, -90, 90], [0.4, -88, 88], [0.76, -88, 88]], out: 0.002, thick: 0.007, ridge: 0.004, nv: 12, nu: 5 }));
  b.add('head', 'frame', hull([{ y: 0.07, w: 0.098, d: 0.082, z: 0.034, n: 2 }, { y: 0.145, w: 0.114, d: 0.085, z: 0.034, n: 2 }], { steps: 1, seg: 12 }));
  // 이마 위로 뻗어 나온 부리 투구
  b.add('head', 'sub', edge([[-0.02, 0.05, 0.07, 0.03, 0.1], [0.02, 0.075, 0.074, 0.01, 0.086], [0.1, 0.055, 0.1, 0.0, 0.046], [0.19, 0.004, 0.186, -0.018, 0.016], [0.232, -0.046, 0.23, -0.049, 0.002]]), [0, 0.142, 0.03], [0, -90, 0]);
  b.both('head*', 'glow', edge([[0.0, 0.0, 0.0, -0.012, 0.012], [0.034, 0.012, 0.036, -0.01, 0.017], [0.07, 0.03, 0.07, 0.022, 0.006]]), [0.004, 0.102, 0.084], [0, 32, 0]);
  // 뒤로 흐르는 볏 세 가닥과 귀깃
  for (const [i, l] of [0.36, 0.3, 0.23].entries()) b.add('head', i % 2 ? 'accent' : 'main', quill(l, 0.055 - i * 0.006, 0.02), [0, 0.215 - i * 0.045, -0.06 - i * 0.022], [-74 - i * 17, 0, 0]);
  b.both('head*', 'main', quill(0.23, 0.05), [0.074, 0.11, -0.01], [-72, 0, -26]).both('head*', 'accent', quill(0.17, 0.04), [0.076, 0.08, -0.01], [-94, 0, -30]);
  b.both('head*', 'sub', hinge(0.022, 0.024), [0.074, 0.1, 0.0]);
}

function torso(b: Builder): void {
  const waist: Ring[] = [{ y: -0.05, w: 0.13, d: 0.11, n: 2.1 }, { y: 0.03, w: 0.112, d: 0.098, n: 2.1 }, { y: 0.11, w: 0.138, d: 0.118, n: 2.1 }];
  b.add('spine', 'sub', plate(waist, { edge: [[0, -110, 110], [0.98, -120, 120]], out: 0.002, thick: 0.01, ridge: 0.004, nv: 14, nu: 4 }));
  b.both('spine*', 'accent', seam(waist, [[0.1, 30], [0.9, 48]], 0.009, 0.0135), undefined, undefined, undefined, true);
  // 새가슴처럼 앞으로 솟은 흉갑
  b.add('chest', 'main', plate(CHEST, { edge: [[0.1, -6, 6], [0.3, -58, 58], [0.55, -84, 84], [0.76, -80, 80], [0.94, -50, 50]], out: 0.005, thick: 0.017, ridge: 0.016, bevel: 0.01, nv: 14, nu: 9 }));
  b.both('chest*', 'sub', plate(CHEST, { edge: [[0.04, 20, 84], [0.24, 62, 120], [0.5, 92, 150], [0.86, 100, 160]], out: 0.002, thick: 0.014, nv: 7, nu: 5 }));
  b.both('chest*', 'accent', plate(CHEST, { edge: [[0.68, 18, 72], [0.78, 20, 68]], out: 0.023, thick: 0.006, nu: 2 }));
  b.add('chest', 'glow', gem(0.04, 0.054, 0.024, 5), [0, 0.135, 0.147]);
  b.add('neck', 'sub', plate([{ y: -0.02, w: 0.12, d: 0.12, n: 2 }, { y: 0.05, w: 0.082, d: 0.088, n: 2 }], { edge: [[0, 20, 340], [1, 40, 320]], out: 0, thick: 0.008, nv: 14, nu: 2, back: true }));
  // 날개 뿌리의 추진기
  b.add('chest', 'accent', hull([{ y: 0.06, w: 0.07, d: 0.06 }, { y: 0.16, w: 0.15, d: 0.09 }, { y: 0.25, w: 0.1, d: 0.06 }], { seg: 12 }), [0, 0, -0.115]);
  b.both('chest*', 'glow', gem(0.04, 0.06, 0.014, 4), [0.038, 0.1, -0.152], [14, 180, 0]);
}

function arms(b: Builder): void {
  const pad: Ring[] = [{ y: 0.065, w: 0.04, d: 0.07, n: 2 }, { y: 0.045, w: 0.12, d: 0.14, x: 0.015, n: 2 }, { y: -0.03, w: 0.14, d: 0.155, x: 0.026, n: 2 }, { y: -0.12, w: 0.11, d: 0.12, x: 0.032, n: 2 }];
  b.both('pad', 'main', plate(pad, { edge: [[0, -20, 200], [0.45, 4, 176], [0.8, 50, 130], [1, 86, 94]], out: 0.008, thick: 0.013, ridge: 0.008, back: true, nv: 10, nu: 7 }));
  b.both('pad', 'accent', quill(0.2, 0.06), [0.05, 0.03, -0.03], [-40, 0, -64]);
  b.both('arm', 'sub', plate(UPPER, { edge: [[0.24, 4, 176], [0.94, 16, 164]], out: 0, thick: 0.009, nv: 8, nu: 3 }));
  b.both('fore', 'main', plate(FOREARM, { edge: [[0.1, 50, 130], [0.3, 8, 172], [0.97, 6, 174]], out: 0.002, thick: 0.011, ridge: 0.006, nv: 10, nu: 5 }));
  b.both('fore', 'sub', plate(FOREARM, { edge: [[0.34, 190, 350], [0.96, 190, 350]], out: 0, thick: 0.009, nv: 8, nu: 3 }));
  for (const [i, l] of [0.2, 0.16].entries()) b.both('fore', i ? 'accent' : 'main', quill(l, 0.045), [0.036, -0.09 - i * 0.07, -0.03], [-28, 0, -18]);
  b.hand(0.88, 12, { palm: 'frame', tips: 'sub', slim: 0.8 });
}

function legs(b: Builder): void {
  const hip: Ring[] = [{ y: 0.09, w: 0.145, d: 0.12, n: 2.1 }, { y: 0.01, w: 0.19, d: 0.165, n: 2.1 }, { y: -0.08, w: 0.165, d: 0.15, n: 2.1 }];
  b.add('hips', 'sub', plate(hip, { edge: [[0.02, -180, 180], [0.96, -180, 180]], out: 0.002, thick: 0.012, nv: 18, nu: 4 }));
  b.add('hips', 'accent', edge([[-0.03, 0.05, 0.03, 0.05, 0.014], [-0.036, 0.0, 0.036, 0.0, 0.02], [-0.001, -0.1, 0.001, -0.1, 0.003]]), [0, 0.02, 0.092]);
  // 꽁지깃 치마: 옆은 짧고 뒤는 길다
  for (const [name, l, n] of [['tailA', 0.24, 2], ['tailB', 0.4, 3], ['tailC', 0.54, 3]] as const) for (let i = 0; i < n; i++) b.both(name, i % 2 ? 'accent' : 'main', quill(l * (1 - i * 0.12), 0.1 - i * 0.012, 0.016), [(i - (n - 1) / 2) * 0.04, 0, -i * 0.012], [180, 0, (i - (n - 1) / 2) * 13]);
  b.both('leg', 'main', plate(THIGH, { edge: [[0.05, -60, 150], [0.42, -50, 140], [0.7, 0, 80], [0.8, 36, 44]], out: 0.002, thick: 0.013, ridge: 0.006, nv: 12, nu: 7 }));
  b.both('leg', 'sub', plate(THIGH, { edge: [[0.5, -150, -60], [0.96, -170, 176]], out: 0, thick: 0.01, nv: 12, nu: 4 }));
  b.both('leg', 'accent', seam(THIGH, [[0.12, 30], [0.44, 40], [0.68, 42]], 0.012, 0.0195), undefined, undefined, undefined, true);
  b.both('shin', 'accent', edge([[-0.002, 0.08, 0.002, 0.08, 0.004], [-0.022, 0.02, 0.022, 0.02, 0.026], [-0.002, -0.07, 0.002, -0.07, 0.005]]), [0, 0, 0.05]);
  b.both('shin', 'sub', plate(SHIN, { edge: [[0.1, -120, 120], [0.98, -130, 130]], out: 0.002, thick: 0.01, ridge: 0.005, nv: 12, nu: 5 }));
  b.both('shin', 'main', plate(SHIN, { edge: [[0.62, -140, 140], [0.72, -160, 160], [0.99, -160, 160]], out: 0.013, thick: 0.01, ridge: 0.005, nv: 12, nu: 3 }));
  b.both('shin', 'main', quill(0.22, 0.045), [0.012, -0.32, -0.035], [-26, 0, -10]).both('shin', 'accent', quill(0.16, 0.036), [-0.004, -0.33, -0.035], [-40, 0, 4]);
  // 세 갈래로 벌어지는 새 발
  b.both('foot', 'sub', hull([{ y: -0.03, w: 0.044, d: 0.05, z: -0.006, n: 2 }, { y: 0.05, w: 0.052, d: 0.048, z: 0.012, n: 2 }, { y: 0.09, w: 0.044, d: 0.034, z: 0.026, n: 2 }], { seg: 10 }), undefined, [90, 0, 0]);
  for (const a of [-20, 0, 20]) b.both('foot', a ? 'main' : 'accent', edge([[-0.018, 0.0, 0.014, 0.0, 0.022], [-0.018, 0.07, 0.006, 0.066, 0.015], [-0.022, 0.13, -0.019, 0.128, 0.002]]), [Math.sin((a * Math.PI) / 180) * 0.04, -0.018, 0.055], [90, 90, a]);
  b.both('foot', 'main', edge([[-0.012, 0.0, 0.012, 0.0, 0.016], [-0.02, 0.09, -0.017, 0.088, 0.002]]), [0, -0.016, -0.02], [-90, 90, 0]);
}

export const narae: Design = {
  palette: { main: 0x5fb1df, deep: 0x3b7fb0, sub: 0xeef2f3, accent: 0xe88fb4, glow: 0xff8fd0, frame: 0x1b2836, scarf: 0xff8fd0 },
  alt: { main: 0x3f9a6a, deep: 0x276546, sub: 0xf0ead6, accent: 0xe6b23c, glow: 0xffd86a, frame: 0x17241d, scarf: 0xffd86a },
  scale: 0.96, shoulder: 0.17, hip: 0.086,
  extras: [1, -1].flatMap((s) => {
    const side = (s > 0 ? 'L' : 'R') as 'L' | 'R';
    const tail = (name: string, a: number, legs: ('L' | 'R')[]) => ({ name: `${name}${side}`, parent: 'hips', at: [Math.sin((a * Math.PI) / 180) * 0.09 * s, 0.03, Math.cos((a * Math.PI) / 180) * 0.08] as const, rot: [name === 'tailC' ? -30 : -22, a * s, 0] as const, skirt: { angle: a * s, legs, k: 0.8 }, sway: { turn: [3, 0, 0] as const, beat: 2, phase: a / 40 }, open: { rot: [-18, 0, 0] as const } });
    return [
      { name: `pad${side}`, parent: 'chest', at: [0.17 * s, 0.25, 0] as const, follow: { bone: `arm${side}` as const, k: 0.48 }, open: { rot: [0, 0, 20 * s] as const } },
      // 날개는 두 마디. 평소에는 어깨 위로 솟아 접혀 있고, 각성하면 활짝 펼친다
      { name: `wing${side}`, parent: 'chest', at: [0.07 * s, 0.19, -0.14] as const, rot: [-12, 16 * s, -34 * s] as const, sway: { turn: [2, 0, 3 * s] as const, beat: 1.8, phase: 0 }, open: { rot: [0, 0, -22 * s] as const } },
      { name: `tip${side}`, parent: `wing${side}`, at: [0, 0.5, 0] as const, rot: [0, 0, -92 * s] as const, sway: { turn: [0, 0, 4 * s] as const, beat: 1.8, phase: -0.7 }, open: { rot: [0, 0, 58 * s] as const } },
      { name: `glide${side}`, parent: `tip${side}`, at: [0, 0, 0.012] as const, open: { hidden: true } },
      tail('tailA', 88, [side]), tail('tailB', 130, ['L', 'R']), tail('tailC', 168, ['L', 'R']),
    ];
  }),
  build(b) {
    innerFrame(b, { waist: 0.68, chest: 0.6, arm: 0.66, leg: 0.64, neck: 0.7 });
    head(b);
    torso(b);
    arms(b);
    legs(b);
    // 안쪽 마디: 뼈대 막대와 안깃 / 바깥 마디: 길게 뻗는 칼깃
    b.both('wing', 'sub', rod([0, -0.02, 0], [0, 0.5, 0], 0.03, 0.022, 8)).both('wing', 'accent', hinge(0.05, 0.05), undefined, [0, 90, 0]).both('wing', 'main', edge([[-0.03, 0, 0.03, 0.0, 0.05], [-0.045, 0.24, 0.03, 0.24, 0.044], [-0.02, 0.52, 0.02, 0.52, 0.03]]));
    for (let i = 0; i < 5; i++) b.both('wing', i % 2 ? 'sub' : 'main', quill(0.4 + i * 0.05, 0.11), [0.008, 0.06 + i * 0.1, -0.02 - i * 0.002], [0, 0, -132 + i * 3]);
    b.both('tip', 'accent', hinge(0.036, 0.046), undefined, [0, 90, 0]).both('tip', 'sub', rod([0, 0, 0], [0, 0.4, 0], 0.02, 0.01, 8)).both('tip', 'main', edge([[-0.022, 0, 0.022, 0, 0.034], [-0.034, 0.2, 0.018, 0.2, 0.03], [-0.004, 0.46, 0.004, 0.46, 0.006]]));
    for (let i = 0; i < 6; i++) b.both('tip', ['sub', 'main', 'accent'][i % 3] as 'sub', quill(0.52 + i * 0.075, 0.1), [0.006, 0.03 + i * 0.07, -0.014 - i * 0.002], [0, 0, -112 + i * 20]);
    // 각성: 깃 사이로 분홍 빛깃이 뻗는다
    for (let i = 0; i < 4; i++) b.both('glide', 'glow', quill(0.86 + i * 0.09, 0.05, 0.008), [0.006, 0.07 + i * 0.09, 0], [0, 0, -98 + i * 25]);
  },
};
