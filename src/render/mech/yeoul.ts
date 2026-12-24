import type { Builder, Design } from './builder';
import { innerFrame } from './frame';
import { cable, edge, gem, hinge, hull, plate, type Ring, seam } from './kit';

/** 여울: 마더 코어의 수호기. 두 팔의 물결 방패, 허리까지 흐르는 냉각관 머리, 물살처럼 겹친 장갑. */

const CHEST: Ring[] = [{ y: -0.02, w: 0.16, d: 0.135, n: 2.2 }, { y: 0.07, w: 0.22, d: 0.185, z: 0.004, n: 2.2 }, { y: 0.155, w: 0.295, d: 0.23, z: 0.01, n: 2.2 }, { y: 0.24, w: 0.315, d: 0.195, n: 2.3 }, { y: 0.305, w: 0.17, d: 0.13, z: -0.015, n: 2.2 }];
const UPPER: Ring[] = [{ y: 0, w: 0.082, d: 0.09, n: 2.2 }, { y: -0.13, w: 0.096, d: 0.104, n: 2.2 }, { y: -0.29, w: 0.072, d: 0.076, n: 2.2 }];
const FOREARM: Ring[] = [{ y: 0.04, w: 0.08, d: 0.09, n: 2.3 }, { y: -0.09, w: 0.112, d: 0.122, n: 2.4 }, { y: -0.28, w: 0.086, d: 0.094, n: 2.3 }];
const HIP: Ring[] = [{ y: 0.1, w: 0.18, d: 0.15, n: 2.2 }, { y: 0.01, w: 0.24, d: 0.2, n: 2.2 }, { y: -0.08, w: 0.205, d: 0.18, n: 2.2 }];
const THIGH: Ring[] = [{ y: 0.04, w: 0.148, d: 0.172, n: 2.2 }, { y: -0.1, w: 0.164, d: 0.188, n: 2.2 }, { y: -0.4, w: 0.104, d: 0.114, n: 2.2 }];
const SHIN: Ring[] = [{ y: 0.02, w: 0.1, d: 0.116, n: 2.2 }, { y: -0.12, w: 0.13, d: 0.152, z: -0.012, n: 2.2 }, { y: -0.36, w: 0.092, d: 0.104, n: 2.2 }, { y: -0.44, w: 0.13, d: 0.15, n: 2.2 }];
const HELM: Ring[] = [{ y: 0.0, w: 0.1, d: 0.12, z: -0.02, n: 2.1 }, { y: 0.09, w: 0.15, d: 0.186, z: -0.014, n: 2.1 }, { y: 0.16, w: 0.158, d: 0.198, z: -0.016, n: 2.1 }, { y: 0.222, w: 0.118, d: 0.155, z: -0.024, n: 2.1 }, { y: 0.246, w: 0.008, d: 0.012, z: -0.03, n: 2 }];
const FACE: Ring[] = [{ y: 0.0, w: 0.026, d: 0.022, z: 0.065, n: 2 }, { y: 0.03, w: 0.07, d: 0.072, z: 0.045, n: 2 }, { y: 0.076, w: 0.106, d: 0.096, z: 0.035, n: 2 }, { y: 0.118, w: 0.118, d: 0.096, z: 0.034, n: 2 }];

function head(b: Builder): void {
  b.add('head', 'frame', hull([{ y: -0.04, w: 0.06, d: 0.06 }, { y: 0.06, w: 0.104, d: 0.125, z: -0.005 }, { y: 0.16, w: 0.126, d: 0.158, z: -0.01 }, { y: 0.21, w: 0.09, d: 0.11, z: -0.02 }], { seg: 12 }));
  b.add('head', 'main', plate(HELM, { edge: [[0, 100, 260], [0.4, 72, 288], [0.6, 58, 302]], out: 0.002, thick: 0.01, nv: 14 }));
  b.add('head', 'main', plate(HELM, { edge: [[0.42, -4, 4], [0.5, -40, 40], [0.58, -92, 92], [0.7, -138, 138], [0.98, -180, 180]], out: 0.005, thick: 0.011, ridge: 0.005, nv: 16, nu: 7 }));
  b.add('head', 'sub', plate(FACE, { edge: [[0, -90, 90], [0.42, -88, 88], [0.76, -88, 88], [0.9, -14, 14]], out: 0.002, thick: 0.007, ridge: 0.004, nv: 12, nu: 6 }));
  b.add('head', 'frame', hull([{ y: 0.076, w: 0.102, d: 0.084, z: 0.034, n: 2 }, { y: 0.146, w: 0.118, d: 0.088, z: 0.034, n: 2 }], { steps: 1, seg: 12 }));
  // 눈: 눈꼬리가 내려간 차분한 눈
  b.both('head*', 'glow', edge([[0.012, 0.006, 0.013, -0.006, 0.012], [0.042, 0.01, 0.043, -0.007, 0.017], [0.076, 0.002, 0.076, -0.006, 0.008]]), [0, 0.11, 0.085], [0, 32, 0]);
  // 이마의 물결 관
  b.add('head', 'sub', edge([[-0.02, 0, 0.02, 0, 0.018], [-0.03, 0.04, 0.03, 0.04, 0.022], [-0.012, 0.09, 0.012, 0.09, 0.014], [-0.001, 0.14, 0.001, 0.14, 0.002]]), [0, 0.165, 0.09], [-20, 0, 0]).add('head', 'glow', gem(0.026, 0.044, 0.014, 6), [0, 0.2, 0.094], [-20, 0, 0]);
  b.both('head*', 'sub', edge([[-0.024, -0.02, 0.02, 0.0, 0.014], [-0.03, 0.05, 0.012, 0.05, 0.016], [-0.066, 0.12, -0.03, 0.13, 0.012], [-0.14, 0.16, -0.138, 0.164, 0.002]]), [0.076, 0.14, 0.02], [0, -84, 0]);
  b.both('head*', 'sub', hinge(0.034, 0.03), [0.08, 0.09, -0.01]).both('head*', 'glow', hinge(0.016, 0.036), [0.08, 0.09, -0.01]);
}

/** 냉각관 머리 한 다발: 마디진 관이 물줄기처럼 갈라져 흐른다. */
function tress(b: Builder, bone: string, l: number, w: number): void {
  for (const [i, x] of [-1, 0, 1].entries()) {
    const k = l * (1 - Math.abs(x) * 0.12);
    b.both(bone, i === 1 ? 'main' : 'deep', cable([[x * w * 0.3, 0, 0], [x * w * 0.62, -k * 0.3, -0.03], [x * w * 0.5, -k * 0.62, -0.005], [x * w * 0.72, -k, -0.035]], 0.021 - Math.abs(x) * 0.003));
    b.both(bone, 'glow', gem(0.024, 0.024, 0.03, 5), [x * w * 0.72, -k, -0.035], [90, 0, 0]);
  }
  for (const t of [0.08, 0.52]) b.both(bone, 'sub', hull([{ y: -0.018, w: w * 1.55, d: 0.062, n: 2.6 }, { y: 0.018, w: w * 1.55, d: 0.062, n: 2.6 }], { seg: 10, steps: 1 }), [0, -l * t, t < 0.3 ? -0.01 : -0.014]);
}

function torso(b: Builder): void {
  const waist: Ring[] = [{ y: -0.05, w: 0.156, d: 0.13, n: 2.2 }, { y: 0.03, w: 0.142, d: 0.12, n: 2.2 }, { y: 0.115, w: 0.168, d: 0.14, n: 2.2 }];
  for (let i = 0; i < 3; i++) b.add('spine', i % 2 ? 'main' : 'sub', plate(waist, { edge: [[i * 0.33, -4, 4], [i * 0.33 + 0.1, -110, 110], [i * 0.33 + 0.3, -118, 118]], out: 0.002, thick: 0.011, ridge: 0.004, nv: 14, nu: 3 }));
  // 물결이 세 번 겹친 흉갑
  for (const [i, t] of [0.12, 0.34, 0.56].entries()) b.both('chest*', i % 2 ? 'sub' : 'main', plate(CHEST, { edge: [[t, 3, 34], [t + 0.05, 2, 66], [t + 0.2, 4, 88 - i * 2], [t + 0.34, 16 + i * 6, 72 - i * 2]], out: 0.004 + i * 0.006, thick: 0.017, bevel: 0.01, nv: 9, nu: 6 }));
  b.both('chest*', 'main', plate(CHEST, { edge: [[0.05, 92, 174], [0.86, 98, 172]], out: 0.002, thick: 0.015, nv: 8, nu: 5 }));
  b.add('chest', 'glow', gem(0.056, 0.056, 0.03, 10), [0, 0.15, 0.142]);
  b.both('chest*', 'sub', cable([[0, 0.104, 0.146], [0.034, 0.114, 0.144], [0.048, 0.15, 0.142], [0.034, 0.186, 0.138], [0.012, 0.2, 0.136]], 0.008));
  b.add('neck', 'sub', plate([{ y: -0.03, w: 0.15, d: 0.15, n: 2 }, { y: 0.06, w: 0.102, d: 0.108, n: 2 }], { edge: [[0, 22, 338], [1, 44, 316]], out: 0, thick: 0.01, nv: 14, nu: 2, back: true }));
}

/** 물결 방패: 바깥(+x)을 보고 아래로 길게 뻗는 눈물꼴 판. */
function shield(b: Builder): void {
  const face: Ring[] = [{ y: 0.26, w: 0.05, d: 0.06, x: -0.02, n: 2 }, { y: 0.2, w: 0.12, d: 0.26, n: 2 }, { y: 0.02, w: 0.18, d: 0.42, x: -0.01, n: 2 }, { y: -0.2, w: 0.17, d: 0.38, x: -0.01, n: 2 }, { y: -0.46, w: 0.09, d: 0.17, x: 0.01, n: 2 }, { y: -0.6, w: 0.02, d: 0.02, x: 0.03, n: 2 }];
  b.both('shield', 'main', plate(face, { edge: [[0.02, 40, 140], [0.3, 14, 166], [0.6, 12, 168], [0.98, 40, 140]], out: 0.0, thick: 0.024, bevel: 0.014, ridge: 0.012, back: true, nv: 14, nu: 14 }));
  // 물마루 세 줄이 비스듬히 흐른다
  for (const [i, t] of [0.2, 0.42, 0.62].entries()) b.both('shield', 'sub', plate(face, { edge: [[t, 22, 40], [t + 0.05, 24, 100], [t + 0.12, 60, 156], [t + 0.2, 128, 160]], out: 0.024 + (i % 2) * 0.002, thick: 0.013, ridge: 0.01, nv: 10, nu: 6 }));
  b.both('shield', 'glow', gem(0.07, 0.11, 0.024, 8), [0.105, 0.0, 0], [0, 90, 0]);
  b.both('shield', 'glow', seam(face, [[0.08, 90], [0.32, 90]], 0.012, 0.038), undefined, undefined, undefined, true).both('shield', 'glow', seam(face, [[0.68, 90], [0.94, 90]], 0.012, 0.038), undefined, undefined, undefined, true);
  b.both('shield', 'deep', hinge(0.06, 0.08), [0.0, -0.02, 0]);
}

function arms(b: Builder): void {
  const pad: Ring[] = [{ y: 0.08, w: 0.06, d: 0.09, n: 2.2 }, { y: 0.06, w: 0.16, d: 0.18, x: 0.02, n: 2.2 }, { y: -0.04, w: 0.19, d: 0.2, x: 0.034, n: 2.2 }, { y: -0.14, w: 0.17, d: 0.18, x: 0.04, n: 2.2 }];
  b.both('pad', 'main', plate(pad, { edge: [[0, -30, 210], [0.4, -20, 200], [0.6, 20, 160], [0.72, 80, 100]], out: 0.012, thick: 0.016, ridge: 0.008, back: true, nv: 12, nu: 6 }));
  b.both('pad', 'sub', plate(pad, { edge: [[0.4, -14, 194], [0.7, 0, 180], [0.96, 60, 120]], out: 0.0, thick: 0.014, back: true, nv: 12, nu: 5 }));
  b.both('arm', 'main', plate(UPPER, { edge: [[0.26, 0, 180], [0.94, 12, 168]], out: 0, thick: 0.012, nv: 9, nu: 3 }));
  b.both('fore', 'sub', plate(FOREARM, { edge: [[0.08, 40, 140], [0.3, 0, 180], [0.96, 0, 180]], out: 0.002, thick: 0.014, nv: 10, nu: 4 })).both('fore', 'main', plate(FOREARM, { edge: [[0.3, 188, 352], [0.95, 190, 350]], out: 0, thick: 0.013, nv: 8, nu: 3 }));
  b.hand(1.0, 22, { palm: 'frame', tips: 'sub', slim: 0.86 });
  shield(b);
}

function legs(b: Builder): void {
  b.add('hips', 'main', plate(HIP, { edge: [[0.02, -180, 180], [0.96, -180, 180]], out: 0.002, thick: 0.014, nv: 18, nu: 4 })).add('hips', 'sub', plate(HIP, { edge: [[0.06, -180, 180], [0.26, -180, 180]], out: 0.016, thick: 0.01, nv: 18, nu: 2 })).add('hips', 'glow', gem(0.036, 0.036, 0.016, 8), [0, 0.07, 0.105]);
  const wave = (l: number): Ring[] => [{ y: 0.02, w: 0.15, d: 0.15, z: -0.075, n: 2.1 }, { y: -l * 0.45, w: 0.2, d: 0.16, z: -0.06, n: 2.1 }, { y: -l, w: 0.24, d: 0.17, z: -0.03, n: 2.1 }];
  for (const [name, l] of [['waveA', 0.26], ['waveB', 0.38], ['waveC', 0.46]] as const) {
    b.both(name, 'main', plate(wave(l), { edge: [[0, -50, 50], [0.5, -60, 60], [0.84, -58, 50], [1, -40, -10]], thick: 0.014, ridge: 0.01, back: true, nv: 8, nu: 7 }));
    b.both(name, 'sub', plate(wave(l), { edge: [[0.52, -56, -20], [0.62, -58, 30], [0.76, -56, 52], [0.86, 0, 50]], out: 0.014, thick: 0.007, ridge: 0.01, nu: 5 }));
  }
  b.both('leg', 'sub', plate(THIGH, { edge: [[0.1, -60, 120], [0.96, -56, 110]], out: 0.002, thick: 0.014, nv: 10, nu: 5 })).both('leg', 'main', plate(THIGH, { edge: [[0.2, 132, 290], [0.94, 126, 292]], out: 0, thick: 0.013, nv: 8, nu: 3 }));
  b.both('shin', 'sub', edge([[-0.012, 0.11, 0.012, 0.11, 0.008], [-0.036, 0.04, 0.036, 0.04, 0.036], [-0.03, -0.03, 0.03, -0.03, 0.034], [-0.002, -0.09, 0.002, -0.09, 0.006]]), [0, 0, 0.066]);
  b.both('shin', 'main', plate(SHIN, { edge: [[0.18, -80, 110], [0.55, -90, 124], [0.66, -40, 90], [0.7, 20, 40]], out: 0.012, thick: 0.014, ridge: 0.006, nv: 11, nu: 6 })).both('shin', 'sub', plate(SHIN, { edge: [[0.5, -130, 130], [0.98, -140, 140]], out: 0.0, thick: 0.013, ridge: 0.004, nv: 14, nu: 5 })).both('shin', 'main', plate(SHIN, { edge: [[0.2, 132, 260], [0.95, 140, 226]], out: 0, thick: 0.013, nv: 7, nu: 4 }));
  b.both('shin', 'glow', seam(SHIN, [[0.3, 46], [0.6, 40]], 0.009, 0.0275), undefined, undefined, undefined, true);
  const boot: Ring[] = [{ y: -0.055, w: 0.062, d: 0.08, z: -0.016, n: 2.4 }, { y: 0.02, w: 0.088, d: 0.095, z: -0.01, n: 2.4 }, { y: 0.12, w: 0.09, d: 0.055, z: 0.022, n: 2.5 }, { y: 0.195, w: 0.03, d: 0.02, z: 0.042, n: 2.2 }];
  b.both('foot', 'main', hull(boot, { seg: 12 }), undefined, [90, 0, 0]).both('foot', 'sub', plate(boot, { edge: [[0.42, 120, 240], [0.96, 112, 248]], out: 0.001, thick: 0.01, nv: 8, nu: 4 }), undefined, [90, 0, 0]);
}

export const yeoul: Design = {
  palette: { main: 0x0f5a66, deep: 0x0a3d48, sub: 0xe6e0dc, glow: 0x6df2ea, frame: 0x0d1f26, scarf: 0x6df2ea },
  alt: { main: 0x9a4a63, deep: 0x662c42, sub: 0xf1e3d6, glow: 0xffc27a, frame: 0x23141b, scarf: 0xffc27a },
  scale: 1.03, shoulder: 0.205, hip: 0.1,
  extras: [1, -1].flatMap((s) => {
    const side = (s > 0 ? 'L' : 'R') as 'L' | 'R';
    const skirt = (name: string, a: number, legs: ('L' | 'R')[]) => ({ name: `${name}${side}`, parent: 'hips', at: [Math.sin((a * Math.PI) / 180) * 0.115 * s, 0.03, Math.cos((a * Math.PI) / 180) * 0.1] as const, rot: [-17, a * s, 0] as const, skirt: { angle: a * s, legs, k: 0.84 }, open: { rot: [-18, 0, 0] as const } });
    return [
      { name: `pad${side}`, parent: 'chest', at: [0.205 * s, 0.27, 0] as const, follow: { bone: `arm${side}` as const, k: 0.46 }, open: { rot: [0, 0, 18 * s] as const, move: [0.02 * s, 0.02, 0] as const } },
      { name: `shield${side}`, parent: `fore${side}`, at: [0.085 * s, -0.12, 0] as const, open: { move: [0.05 * s, 0, 0] as const } },
      { name: `tide${side}`, parent: `shield${side}`, at: [0, 0, 0] as const, open: { hidden: true } },
      { name: `tress${side}`, parent: 'head', at: [0.04 * s, 0.17, -0.095] as const, rot: [16, 0, 8 * s] as const, sway: { turn: [3, 0, 3 * s] as const, beat: 1.4, phase: s * 0.6 }, open: { rot: [30, 0, 14 * s] as const } },
      { name: `lock${side}`, parent: 'head', at: [0.088 * s, 0.08, -0.03] as const, rot: [6, 60 * s, 5 * s] as const, sway: { turn: [3, 0, 3 * s] as const, beat: 1.6, phase: s + 2 } },
      skirt('waveA', 32, [side]), skirt('waveB', 92, [side]), skirt('waveC', 152, ['L', 'R']),
    ];
  }),
  build(b) {
    innerFrame(b, { waist: 0.82, chest: 0.76, arm: 0.84, leg: 0.92, neck: 0.8 });
    head(b);
    torso(b);
    arms(b);
    legs(b);
    tress(b, 'tress', 0.86, 0.062);
    tress(b, 'lock', 0.44, 0.036);
    // 각성: 방패 가장자리로 물빛 날이 번진다
    for (const [a, l] of [[28, 0.34], [62, 0.3], [118, 0.3], [152, 0.38]] as const) b.both('tide', 'glow', edge([[-0.05, 0.08, 0.05, 0.08, 0.012], [-0.05, l * 0.6, 0.02, l * 0.62, 0.012], [-0.07, l, -0.067, l, 0.002]]), [0.03, -0.06, 0], [90 - a, 90, 0]);
  },
};
