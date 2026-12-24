import type { Builder, Design } from './builder';
import { innerFrame } from './frame';
import { edge, gem, hinge, hull, plate, type Ring, rod, seam } from './kit';

/** 설린: 얼음 연구소의 창잡이. 키보다 긴 창, 종처럼 퍼진 긴 장갑 치마, 솟은 결정 왕관. */

const CHEST: Ring[] = [{ y: -0.02, w: 0.15, d: 0.125, n: 2.3 }, { y: 0.07, w: 0.205, d: 0.17, z: 0.004, n: 2.3 }, { y: 0.15, w: 0.27, d: 0.205, z: 0.01, n: 2.3 }, { y: 0.235, w: 0.29, d: 0.18, n: 2.5 }, { y: 0.3, w: 0.15, d: 0.12, z: -0.015, n: 2.2 }];
const UPPER: Ring[] = [{ y: 0, w: 0.075, d: 0.085, n: 2.2 }, { y: -0.13, w: 0.088, d: 0.096, n: 2.3 }, { y: -0.29, w: 0.066, d: 0.07, n: 2.2 }];
const VAMBRACE: Ring[] = [{ y: 0.05, w: 0.07, d: 0.08, n: 2.4 }, { y: -0.06, w: 0.1, d: 0.112, n: 2.6 }, { y: -0.2, w: 0.092, d: 0.104, n: 2.6 }, { y: -0.285, w: 0.076, d: 0.084, n: 2.4 }];
const THIGH: Ring[] = [{ y: 0.04, w: 0.135, d: 0.155, n: 2.3 }, { y: -0.1, w: 0.145, d: 0.165, n: 2.3 }, { y: -0.4, w: 0.092, d: 0.1, n: 2.3 }];
const SHIN: Ring[] = [{ y: 0.02, w: 0.09, d: 0.105, n: 2.4 }, { y: -0.12, w: 0.115, d: 0.135, z: -0.012, n: 2.5 }, { y: -0.42, w: 0.075, d: 0.085, n: 2.4 }];
const HELM: Ring[] = [{ y: 0.02, w: 0.1, d: 0.12, z: -0.024, n: 2.2 }, { y: 0.1, w: 0.146, d: 0.18, z: -0.016, n: 2.2 }, { y: 0.17, w: 0.152, d: 0.188, z: -0.018, n: 2.2 }, { y: 0.225, w: 0.11, d: 0.14, z: -0.024, n: 2.2 }, { y: 0.245, w: 0.04, d: 0.05, z: -0.03, n: 2 }];
const FACE: Ring[] = [{ y: 0.0, w: 0.024, d: 0.02, z: 0.064, n: 2 }, { y: 0.03, w: 0.066, d: 0.07, z: 0.045, n: 2 }, { y: 0.075, w: 0.104, d: 0.095, z: 0.035, n: 2.1 }, { y: 0.115, w: 0.114, d: 0.095, z: 0.034, n: 2.1 }];

/** 얼음 결정 한 개: 여섯 모로 깎인 뾰족한 기둥. */
const crystal = (h: number, r: number) => hull([{ y: 0, w: r * 1.5, d: r * 1.5, n: 1.6 }, { y: h * 0.62, w: r * 2, d: r * 2, n: 1.6 }, { y: h, w: 0.003, d: 0.003, n: 2 }], { seg: 6, steps: 1 });

function head(b: Builder): void {
  b.add('head', 'frame', hull([{ y: -0.04, w: 0.06, d: 0.06 }, { y: 0.06, w: 0.1, d: 0.12, z: -0.005 }, { y: 0.16, w: 0.12, d: 0.15, z: -0.01 }, { y: 0.21, w: 0.09, d: 0.11, z: -0.02 }], { seg: 12 }));
  b.add('head', 'main', plate(HELM, { edge: [[0, 112, 248], [0.35, 74, 286], [0.72, 58, 302]], out: 0.002, thick: 0.01, nv: 14 }));
  b.add('head', 'main', plate(HELM, { edge: [[0.33, -4, 4], [0.42, -46, 46], [0.52, -84, 84], [0.72, -136, 136], [0.98, -180, 180]], out: 0.005, thick: 0.009, nv: 16, nu: 7, ridge: 0.003 }));
  b.add('head', 'sub', plate(FACE, { edge: [[0, -90, 90], [0.42, -88, 88], [0.8, -86, 86], [0.92, -12, 12]], out: 0.002, thick: 0.007, ridge: 0.004, nv: 12, nu: 6 }));
  b.add('head', 'frame', hull([{ y: 0.078, w: 0.1, d: 0.082, z: 0.034, n: 2 }, { y: 0.142, w: 0.114, d: 0.085, z: 0.034, n: 2 }], { steps: 1, seg: 12 }));
  // 눈: 가늘고 고요한 일자 눈매
  b.both('head*', 'glow', edge([[0.012, 0.0, 0.014, -0.006, 0.012], [0.04, 0.008, 0.042, -0.005, 0.016], [0.07, 0.014, 0.07, 0.004, 0.008]]), [0, 0.112, 0.0835], [0, 32, 0]);
  // 턱선을 따라 내려오는 긴 옆가리개
  b.both('head*', 'main', edge([[-0.03, 0.1, 0.03, 0.1, 0.012], [-0.028, 0.02, 0.034, 0.02, 0.018], [-0.02, -0.12, 0.026, -0.1, 0.014], [0.0, -0.2, 0.004, -0.19, 0.003]]), [0.077, 0.06, 0.008], [0, -84, 6]);
  b.both('head*', 'accent', edge([[-0.006, 0.04, 0.006, 0.04, 0.02], [-0.008, -0.06, 0.008, -0.06, 0.02], [0, -0.12, 0.002, -0.12, 0.006]]), [0.082, 0.05, 0.01], [0, -84, 6]);
  // 결정 왕관: 가운데가 가장 높고 뒤로 부채처럼 선다
  b.add('head', 'accent', plate(HELM, { edge: [[0.66, -112, 112], [0.76, -118, 118]], out: 0.016, thick: 0.01, nv: 14, nu: 2 }));
  b.add('head', 'glow', crystal(0.3, 0.02), [0, 0.19, 0.05], [-14, 0, 0]);
  for (const [a, h, r] of [[26, 0.22, 0.017], [52, 0.26, 0.018], [82, 0.17, 0.015], [112, 0.21, 0.016]] as const) {
    const t = (a * Math.PI) / 180;
    b.both('head*', a === 26 || a === 82 ? 'sub' : 'glow', crystal(h, r), [Math.sin(t) * 0.07, 0.185, Math.cos(t) * 0.085 - 0.02], [-10 * Math.cos(t), 0, -16 * Math.sin(t)]);
  }
  // 목덜미를 덮는 긴 뒤판
  b.add('head', 'main', plate([{ y: 0.12, w: 0.15, d: 0.18, z: -0.02 }, { y: 0.0, w: 0.16, d: 0.21, z: -0.02 }, { y: -0.16, w: 0.2, d: 0.25, z: -0.02 }], { edge: [[0, 128, 232], [0.6, 134, 226], [1, 172, 188]], out: 0.006, thick: 0.01, ridge: 0.008, back: true, nv: 8, nu: 5 }));
}

function torso(b: Builder): void {
  const waist: Ring[] = [{ y: -0.04, w: 0.145, d: 0.12, n: 2.3 }, { y: 0.03, w: 0.128, d: 0.108, n: 2.3 }, { y: 0.11, w: 0.15, d: 0.125, n: 2.3 }];
  b.add('spine', 'accent', plate(waist, { edge: [[0, -8, 8], [0.4, -120, 120], [0.8, -124, 124], [1, -30, 30]], out: 0.002, thick: 0.011, ridge: 0.006, nv: 14, nu: 5 }));
  b.add('spine', 'main', plate(waist, { edge: [[0.02, 130, 230], [0.96, 126, 234]], out: 0.002, thick: 0.011, nv: 8, nu: 3 }));
  // 가슴: 눈 결정처럼 여러 면으로 깎은 흉갑
  b.both('chest*', 'main', plate(CHEST, { edge: [[0.16, 4, 60], [0.42, 6, 82], [0.62, 12, 84], [0.8, 20, 74], [0.94, 38, 58]], out: 0.006, thick: 0.018, bevel: 0.011, nv: 8, nu: 8 }));
  b.add('chest', 'accent', plate(CHEST, { edge: [[0.02, -3, 3], [0.3, -14, 14], [0.62, -20, 20], [0.9, -40, 40]], out: 0.001, thick: 0.012, ridge: 0.004, nv: 8, nu: 6 }));
  b.both('chest*', 'accent', plate(CHEST, { edge: [[0.04, 70, 150], [0.4, 92, 162], [0.84, 104, 164]], out: 0.002, thick: 0.014, nv: 7, nu: 5 }));
  b.add('chest', 'glow', gem(0.042, 0.07, 0.024, 6), [0, 0.125, 0.12], [4, 0, 0]);
  for (const s of [1, -1]) b.add('chest', 'sub', edge([[-0.004, 0.0, 0.004, 0.0, 0.01], [-0.012, 0.04, 0.012, 0.04, 0.014], [-0.001, 0.1, 0.001, 0.1, 0.003]]), [0, 0.125, 0.122], [4, 0, s * 62]);
  b.add('chest', 'main', plate(CHEST, { edge: [[0.12, 172, 188], [0.5, 168, 192], [0.92, 172, 188]], out: 0.008, thick: 0.018, ridge: 0.012, nu: 6 }));
  b.both('chest*', 'glow', gem(0.03, 0.08, 0.01, 4), [0.052, 0.17, -0.105], [0, 164, 0]);
  b.add('neck', 'accent', plate([{ y: -0.02, w: 0.13, d: 0.13, z: -0.004, n: 2 }, { y: 0.07, w: 0.1, d: 0.105, z: -0.004, n: 2 }], { edge: [[0, 26, 334], [1, 44, 316]], out: 0, thick: 0.009, nv: 14, nu: 2, back: true }));
}

function arms(b: Builder): void {
  // 어깨: 위로 치켜 올라간 얼음 조각 두 장
  const pad: Ring[] = [{ y: 0.075, w: 0.06, d: 0.09, x: 0.0, n: 2.4 }, { y: 0.05, w: 0.15, d: 0.18, x: 0.025, n: 2.4 }, { y: -0.05, w: 0.18, d: 0.2, x: 0.045, n: 2.4 }, { y: -0.16, w: 0.14, d: 0.16, x: 0.05, n: 2.4 }];
  b.both('pad', 'main', plate(pad, { edge: [[0, -10, 190], [0.4, 0, 180], [0.68, 34, 146], [0.86, 84, 96]], out: 0.01, thick: 0.015, ridge: 0.012, back: true, nv: 10, nu: 7 }));
  b.both('pad', 'accent', plate(pad, { edge: [[0.42, 6, 174], [0.8, 40, 140], [1, 86, 94]], out: -0.004, thick: 0.013, ridge: 0.01, back: true, nv: 9, nu: 5 }));
  b.both('pad', 'sub', crystal(0.17, 0.018), [0.075, 0.05, 0.02], [0, 0, -38]).both('pad', 'glow', crystal(0.22, 0.02), [0.055, 0.06, -0.03], [-14, 0, -28]);
  b.both('arm', 'main', plate(UPPER, { edge: [[0.3, 10, 170], [0.92, 26, 154]], out: 0, thick: 0.01, nv: 8, nu: 4 }));
  b.both('fore', 'main', plate(VAMBRACE, { edge: [[0.08, 70, 110], [0.3, 20, 160], [0.96, 14, 166]], out: 0.003, thick: 0.013, ridge: 0.008, nv: 10, nu: 6 }));
  b.both('fore', 'accent', plate(VAMBRACE, { edge: [[0.36, 184, 356], [0.96, 186, 354]], out: 0, thick: 0.011, nv: 9, nu: 3 }));
  b.both('fore', 'sub', edge([[0.0, 0.1, 0.02, 0.09, 0.004], [-0.004, 0.03, 0.03, 0.02, 0.018], [0.0, -0.12, 0.022, -0.12, 0.014], [0.0, -0.2, 0.006, -0.2, 0.003]]), [0.05, 0.0, 0]);
  b.hand(0.95, 58, { palm: 'frame', tips: 'accent', slim: 0.84 });
  // 창: 오른손에 쥔다. 자루는 앞(+z)을 향한다
  const [x, y] = [0.006, -0.085];
  b.add('handR', 'accent', rod([x, y, -0.92], [x, y, 0.86], 0.0125, 0.0125, 8));
  for (const z of [-0.5, -0.24, 0.26, 0.56]) b.add('handR', 'sub', rod([x, y, z - 0.02], [x, y, z + 0.02], 0.019, 0.019, 8));
  const tip = [x, y, 0.84] as const;
  b.add('handR', 'sub', edge([[-0.018, 0, 0.018, 0, 0.03], [-0.03, 0.06, 0.03, 0.06, 0.036], [-0.052, 0.13, 0.052, 0.13, 0.03], [-0.032, 0.32, 0.032, 0.32, 0.022], [-0.001, 0.52, 0.001, 0.52, 0.002]]), tip, [90, 0, 0]);
  b.add('handR', 'glow', edge([[-0.007, 0.05, 0.007, 0.05, 0.042], [-0.016, 0.14, 0.016, 0.14, 0.037], [-0.001, 0.38, 0.001, 0.38, 0.021]]), tip, [90, 0, 0]);
  for (const s of [1, -1]) b.add('handR', 'glow', edge([[-0.012, 0, 0.012, 0, 0.014], [-0.016, 0.07, 0.014, 0.07, 0.014], [0.02 * s, 0.19, 0.022 * s, 0.19, 0.002]]), [x, y, 0.88], [90, 0, s * 40]);
  b.add('handR', 'glow', crystal(0.13, 0.018), [x, y, -0.9], [-90, 0, 0]);
}

function legs(b: Builder): void {
  const hip: Ring[] = [{ y: 0.1, w: 0.165, d: 0.135, n: 2.3 }, { y: 0.02, w: 0.215, d: 0.18, n: 2.3 }, { y: -0.06, w: 0.21, d: 0.18, n: 2.3 }];
  b.add('hips', 'accent', plate(hip, { edge: [[0, -180, 180], [0.5, -180, 180]], out: 0.003, thick: 0.013, nv: 18, nu: 2 }));
  b.add('hips', 'glow', gem(0.036, 0.05, 0.016, 6), [0, 0.05, 0.095]);
  // 긴 치마판 여덟 장: 걸을 때마다 다리에 밀려 갈라진다
  const panel = (l: number): Ring[] => [{ y: 0, w: 0.12, d: 0.12, z: -0.06, n: 2.2 }, { y: -l * 0.4, w: 0.18, d: 0.13, z: -0.046, n: 2.2 }, { y: -l, w: 0.25, d: 0.15, z: -0.02, n: 2.2 }];
  for (const [name, l] of [['skirtA', 0.44], ['skirtB', 0.52], ['skirtC', 0.58], ['skirtD', 0.62]] as const) {
    b.both(name, 'main', plate(panel(l), { edge: [[0, -44, 44], [0.4, -56, 56], [0.86, -60, 60], [1, -4, 4]], thick: 0.013, ridge: 0.012, back: true, nv: 8, nu: 7 }));
    b.both(name, 'accent', plate(panel(l), { edge: [[0.5, -3, 3], [0.8, -34, 34], [0.9, -30, 30], [0.97, -3, 3]], out: 0.013, thick: 0.007, ridge: 0.012, nu: 5 }));
    b.both(name, 'glow', seam(panel(l), [[0.08, 0], [0.48, 0]], 0.008, 0.0275), undefined, undefined, undefined, true);
  }
  b.both('leg', 'accent', plate(THIGH, { edge: [[0.1, -80, 120], [0.96, -70, 110]], out: 0.002, thick: 0.012, nv: 10, nu: 5 }));
  b.both('shin', 'sub', edge([[-0.003, 0.12, 0.003, 0.12, 0.004], [-0.03, 0.05, 0.03, 0.05, 0.034], [-0.034, -0.01, 0.034, -0.01, 0.04], [-0.002, -0.1, 0.002, -0.1, 0.006]]), [0, 0, 0.06]);
  b.both('shin', 'main', plate(SHIN, { edge: [[0.18, -40, 150], [0.5, -50, 160], [0.98, -46, 130]], out: 0.003, thick: 0.013, ridge: 0.006, nv: 10, nu: 6 }));
  b.both('shin', 'accent', plate(SHIN, { edge: [[0.2, 170, 300], [0.96, 170, 296]], out: 0.0, thick: 0.011, nv: 7, nu: 4 }));
  b.both('shin', 'glow', seam(SHIN, [[0.3, 60], [0.86, 48]], 0.007, 0.017), undefined, undefined, undefined, true);
  const shoe: Ring[] = [{ y: -0.05, w: 0.052, d: 0.075, z: -0.018, n: 2.4 }, { y: 0.03, w: 0.074, d: 0.085, z: -0.01, n: 2.4 }, { y: 0.12, w: 0.072, d: 0.046, z: 0.026, n: 2.4 }, { y: 0.21, w: 0.012, d: 0.014, z: 0.046, n: 2 }];
  b.both('foot', 'main', hull(shoe, { seg: 12 }), undefined, [90, 0, 0]).both('foot', 'sub', edge([[0.018, 0.05, -0.02, 0.05, 0.014], [-0.01, -0.058, -0.026, -0.058, 0.01]]), [0, 0, -0.038], [0, -90, 0]);
  b.both('foot', 'accent', hinge(0.024, 0.09), [0, 0.015, 0]);
}

const rad = (d: number) => (d * Math.PI) / 180;

export const seolrin: Design = {
  palette: { main: 0xdfe6ea, deep: 0x8fa2b0, sub: 0xb4d3df, accent: 0x223a66, glow: 0x7fe3ff, frame: 0x151d2b, scarf: 0x7fe3ff },
  alt: { main: 0x343b52, deep: 0x20263a, sub: 0xc7bfe6, accent: 0x6d74a8, glow: 0xc79bff, frame: 0x12131d, scarf: 0xc79bff },
  scale: 1.02, shoulder: 0.19, hip: 0.094,
  extras: [1, -1].flatMap((s) => {
    const side = (s > 0 ? 'L' : 'R') as 'L' | 'R';
    return [
      { name: `pad${side}`, parent: 'chest', at: [0.19 * s, 0.265, 0] as const, follow: { bone: `arm${side}` as const, k: 0.48 }, open: { move: [0.02 * s, 0.03, 0] as const, rot: [0, 0, 24 * s] as const } },
      ...([['skirtA', 24], ['skirtB', 68], ['skirtC', 112], ['skirtD', 157]] as const).map(([name, a]) => ({
        name: `${name}${side}`, parent: 'hips', at: [Math.sin(rad(a)) * 0.112 * s, 0.03, Math.cos(rad(a)) * 0.094] as const, rot: [-17, a * s, 0] as const,
        skirt: { angle: a * s, legs: (a > 100 ? ['L', 'R'] : [side]) as ('L' | 'R')[], k: 0.86 }, open: { rot: [-20, 0, 0] as const },
      })),
      ...[0, 1, 2].map((i) => ({ name: `ice${i}${side}`, parent: 'chest', at: [0.06 * s, 0.2 - i * 0.045, -0.13] as const, rot: [-34, 0, -(24 + i * 32) * s] as const, open: { hidden: true } })),
    ];
  }),
  build(b) {
    innerFrame(b, { waist: 0.74, chest: 0.68, arm: 0.76, leg: 0.84, neck: 0.76 });
    head(b);
    torso(b);
    arms(b);
    legs(b);
    // 각성: 등에서 얼음 기둥이 날개처럼 돋는다
    for (const [i, h] of [0.62, 0.5, 0.36].entries()) b.both(`ice${i}`, i === 1 ? 'sub' : 'glow', crystal(h, 0.034 - i * 0.004));
  },
};
