import type { Builder, Design } from './builder';
import { innerFrame } from './frame';
import { cable, edge, gem, hinge, hull, plate, type Ring, rod, seam } from './kit';

/** 뇌진: 번개를 두드리는 싸움꾼. 등에 진 북 고리, 톱니처럼 꺾인 어깨 번개, 곤두선 머리깃. */

const CHEST: Ring[] = [{ y: 0.0, w: 0.21, d: 0.17 }, { y: 0.09, w: 0.3, d: 0.22, z: 0.006 }, { y: 0.19, w: 0.4, d: 0.24, z: 0.008, n: 2.8 }, { y: 0.27, w: 0.37, d: 0.2, z: -0.005 }, { y: 0.32, w: 0.2, d: 0.15, z: -0.02 }];
const UPPER: Ring[] = [{ y: -0.02, w: 0.085, d: 0.095 }, { y: -0.14, w: 0.105, d: 0.115 }, { y: -0.28, w: 0.078, d: 0.084 }];
const FOREARM: Ring[] = [{ y: 0.05, w: 0.095, d: 0.105, n: 2.8 }, { y: -0.08, w: 0.14, d: 0.15, n: 3 }, { y: -0.22, w: 0.13, d: 0.14, n: 3 }, { y: -0.29, w: 0.1, d: 0.108, n: 2.8 }];
const HIP: Ring[] = [{ y: 0.09, w: 0.2, d: 0.16 }, { y: 0.01, w: 0.24, d: 0.19 }, { y: -0.09, w: 0.18, d: 0.16 }];
const THIGH: Ring[] = [{ y: 0.04, w: 0.14, d: 0.165, x: 0.008 }, { y: -0.1, w: 0.162, d: 0.19, x: 0.01, z: 0.008 }, { y: -0.38, w: 0.1, d: 0.115, z: 0.008 }];
const SHIN: Ring[] = [{ y: 0.02, w: 0.1, d: 0.12 }, { y: -0.11, w: 0.14, d: 0.165, z: -0.018 }, { y: -0.3, w: 0.1, d: 0.115, z: -0.004 }, { y: -0.43, w: 0.1, d: 0.12, z: 0.004 }];
const HELM: Ring[] = [{ y: 0.03, w: 0.11, d: 0.13, z: -0.02 }, { y: 0.1, w: 0.155, d: 0.19, z: -0.014 }, { y: 0.17, w: 0.162, d: 0.2, z: -0.016 }, { y: 0.225, w: 0.12, d: 0.155, z: -0.026 }, { y: 0.245, w: 0.05, d: 0.07, z: -0.035 }];
const FACE: Ring[] = [{ y: -0.006, w: 0.06, d: 0.035, z: 0.07, n: 2.6 }, { y: 0.03, w: 0.094, d: 0.08, z: 0.05, n: 2.4 }, { y: 0.075, w: 0.12, d: 0.09, z: 0.042, n: 2.3 }, { y: 0.115, w: 0.126, d: 0.08, z: 0.042, n: 2.3 }];

/** 번개꼴 날: 두 번 꺾이며 뻗는다. */
const bolt = (l: number, w: number, t: number) => edge([
  [-w * 0.5, 0, w * 0.5, 0, t], [-w * 0.62, l * 0.3, w * 0.42, l * 0.27, t], [-w * 0.05, l * 0.32, w * 0.95, l * 0.26, t * 0.96],
  [-w * 0.42, l * 0.62, w * 0.5, l * 0.6, t * 0.8], [w * 0.05, l * 0.65, w * 0.86, l * 0.58, t * 0.7], [w * 0.1, l, w * 0.13, l, 0.002],
]);

/** 북: 가죽 대신 빛나는 판, 둘레에 못이 박혀 있다. 앞뒤(z)를 본다. */
function drum(b: Builder, bone: string, r: number, at: readonly [number, number, number], rot: readonly [number, number, number], pair = true): void {
  const put = (tone: 'main' | 'deep' | 'sub' | 'glow' | 'frame', g: ReturnType<typeof hull>) => { if (pair) b.both(bone, tone, g, at, rot); else b.add(bone, tone, g, at, rot); };
  const lie = (rings: readonly Ring[], seg = 14) => hull(rings, { seg, steps: 1 }).rotateX(Math.PI / 2);
  put('main', lie([{ y: -r * 0.42, w: r * 1.7, d: r * 1.7, n: 2 }, { y: 0, w: r * 2.1, d: r * 2.1, n: 2 }, { y: r * 0.42, w: r * 1.7, d: r * 1.7, n: 2 }]));
  for (const s of [1, -1]) {
    put('deep', lie([{ y: s * r * 0.42 - r * 0.08, w: r * 1.86, d: r * 1.86, n: 2 }, { y: s * r * 0.42 + r * 0.08, w: r * 1.86, d: r * 1.86, n: 2 }]));
    put('glow', lie([{ y: s * r * 0.5 - 0.003, w: r * 1.25, d: r * 1.25, n: 2 }, { y: s * r * 0.5 + 0.003, w: r * 1.25, d: r * 1.25, n: 2 }]));
  }
}

function head(b: Builder): void {
  b.add('head', 'frame', hull([{ y: -0.03, w: 0.075, d: 0.075, z: -0.01 }, { y: 0.06, w: 0.11, d: 0.13 }, { y: 0.16, w: 0.13, d: 0.16 }, { y: 0.21, w: 0.09, d: 0.12, z: -0.02 }]));
  b.add('head', 'deep', plate(HELM, { edge: [[0, 108, 252], [0.4, 66, 294], [0.7, 52, 308]], out: 0.002, thick: 0.012, nv: 14 }));
  b.add('head', 'main', plate(HELM, { edge: [[0.48, -4, 4], [0.6, -40, 40], [0.66, -92, 92], [0.74, -130, 130], [0.98, -180, 180]], out: 0.006, thick: 0.011, nv: 16, nu: 7, ridge: 0.008 }));
  // 이를 드러낸 듯한 짧은 턱 가면
  b.add('head', 'sub', plate(FACE, { edge: [[0, -70, 70], [0.3, -84, 84], [0.62, -88, 88], [0.78, -16, 16]], out: 0.002, thick: 0.01, ridge: 0.004, nv: 10, nu: 6 }));
  for (const x of [0.0, 0.017, 0.033]) b.both('head*', 'frame', rod([x, 0.018, 0.098 - x * 0.42], [x, 0.044, 0.103 - x * 0.42], 0.0032, 0.0032, 5));
  b.add('head', 'frame', hull([{ y: 0.074, w: 0.108, d: 0.066, z: 0.044 }, { y: 0.148, w: 0.124, d: 0.066, z: 0.044 }], { steps: 1, seg: 12 }));
  // 눈: 크게 치뜬 세모눈
  b.both('head*', 'glow', edge([[0.01, -0.004, 0.012, -0.008, 0.012], [0.034, 0.018, 0.036, -0.008, 0.02], [0.064, 0.032, 0.062, 0.002, 0.016], [0.076, 0.036, 0.075, 0.03, 0.004]]), [0, 0.106, 0.086], [0, 26, 0]);
  // 곤두선 머리깃: 번개 다섯 갈래
  b.add('head', 'main', bolt(0.32, 0.05, 0.034), [0, 0.19, 0.0], [0, 90, 0]).add('head', 'sub', bolt(0.24, 0.036, 0.026), [0, 0.185, 0.062], [4, 90, 0]);
  b.both('head*', 'main', bolt(0.27, 0.045, 0.026), [0.045, 0.19, -0.03], [-18, 90, -24]).both('head*', 'sub', bolt(0.2, 0.036, 0.02), [0.074, 0.15, -0.02], [-26, 90, -46]);
  b.both('head*', 'deep', hinge(0.032, 0.03), [0.084, 0.11, 0.0]).both('head*', 'glow', hinge(0.015, 0.036), [0.084, 0.11, 0.0]);
}

function torso(b: Builder): void {
  for (let i = 0; i < 3; i++) {
    const y = -0.05 + i * 0.055;
    const belly: Ring[] = [{ y, w: 0.155 + i * 0.012, d: 0.13 }, { y: y + 0.048, w: 0.165 + i * 0.014, d: 0.135 }];
    b.both('spine*', i % 2 ? 'main' : 'deep', plate(belly, { edge: [[0, 4, 46], [0.6, 4, 60], [1, 10, 58]], out: 0.004, thick: 0.013, nv: 5, nu: 3 }));
    b.both('spine*', 'deep', plate(belly, { edge: [[0, 74, 170], [1, 76, 170]], out: 0.002, thick: 0.01, nv: 6, nu: 2 }));
  }
  // 번개 모양으로 어긋나게 물린 가슴판
  b.add('chest', 'main', plate(CHEST, { edge: [[0.28, 8, 74], [0.5, -6, 82], [0.56, 12, 80], [0.86, 2, 64]], out: 0.012, thick: 0.026, bevel: 0.014, nv: 8, nu: 7 }));
  b.add('chest', 'main', plate(CHEST, { edge: [[0.28, -74, -10], [0.46, -82, -18], [0.52, -80, -2], [0.86, -64, -10]], out: 0.012, thick: 0.026, bevel: 0.014, nv: 8, nu: 7 }));
  b.both('chest*', 'deep', plate(CHEST, { edge: [[0.04, 8, 70], [0.24, 8, 84]], out: 0.004, thick: 0.018 }));
  b.both('chest*', 'deep', plate(CHEST, { edge: [[0.08, 88, 170], [0.5, 96, 172], [0.88, 100, 170]], out: 0.004, thick: 0.016, nv: 8, nu: 5 }));
  b.add('chest', 'glow', seam(CHEST, [[0.24, -2], [0.5, -13], [0.51, 5], [0.88, -5]], 0.017, 0.02));
  b.add('chest', 'glow', gem(0.052, 0.052, 0.03, 4), [0, 0.09, 0.128]);
  b.both('chest*', 'sub', plate(CHEST, { edge: [[0.84, 14, 78], [0.94, 26, 66]], out: 0.02, thick: 0.016, nu: 2 }));
  b.add('neck', 'deep', plate([{ y: -0.03, w: 0.17, d: 0.16, z: -0.01, n: 2.2 }, { y: 0.05, w: 0.12, d: 0.12, z: -0.004, n: 2.2 }], { edge: [[0, 30, 330], [1, 52, 308]], out: 0, thick: 0.013, nv: 12, nu: 2, back: true }));
  // 등에 진 북 고리: 다섯 개의 북을 굵은 활대가 잇는다
  const R = 0.46;
  const at = (a: number, r = R): readonly [number, number, number] => [Math.sin((a * Math.PI) / 180) * r, 0.3 + Math.cos((a * Math.PI) / 180) * r, -0.3];
  b.both('ring', 'sub', cable([at(0), at(26), at(52), at(80), at(104), at(120)], 0.016));
  drum(b, 'chest', 0.105, at(0), [0, 0, 0], false);
  for (const a of [44, 86]) drum(b, 'ring', a === 44 ? 0.095 : 0.085, at(a), [0, 0, 0]);
  b.both('ring', 'main', bolt(0.2, 0.05, 0.02), at(22, R + 0.01), [0, 0, -22]).both('ring', 'main', bolt(0.18, 0.045, 0.02), at(65, R + 0.01), [0, 0, -65]).both('ring', 'glow', bolt(0.17, 0.036, 0.018), at(120, R - 0.02), [0, 0, -128]);
  b.both('chest*', 'deep', rod([0.06, 0.2, -0.1], [0.13, 0.34, -0.29], 0.024, 0.018)).both('chest*', 'deep', rod([0.05, 0.08, -0.1], [0.1, 0.04, -0.27], 0.02, 0.014));
  b.both('ring', 'sub', rod([0.09, 0.02, -0.29], [0.41, 0.24, -0.3], 0.014)).both('ring', 'sub', rod([0.12, 0.34, -0.29], [0.33, 0.63, -0.3], 0.013));
}

function arms(b: Builder): void {
  const pad: Ring[] = [{ y: 0.09, w: 0.05, d: 0.08, x: 0.01 }, { y: 0.07, w: 0.17, d: 0.19, x: 0.03 }, { y: -0.03, w: 0.2, d: 0.22, x: 0.045 }, { y: -0.13, w: 0.16, d: 0.18, x: 0.045 }];
  b.both('pad', 'main', plate(pad, { edge: [[0, -30, 210], [0.4, -20, 200], [0.7, 20, 160], [0.94, 84, 96]], out: 0.01, thick: 0.02, bevel: 0.012, ridge: 0.008, back: true, nv: 12, nu: 7 }));
  b.both('pad', 'sub', plate(pad, { edge: [[0.5, 0, 180], [0.9, 30, 150]], out: -0.004, thick: 0.016, back: true, nv: 10, nu: 4 }));
  // 톱니처럼 꺾여 솟는 번개 세 갈래
  b.both('pad', 'main', bolt(0.34, 0.075, 0.034), [0.075, 0.05, 0.0], [0, 0, -50]).both('pad', 'sub', bolt(0.24, 0.055, 0.026), [0.08, 0.0, 0.05], [0, 26, -74]).both('pad', 'sub', bolt(0.24, 0.055, 0.026), [0.07, 0.03, -0.06], [0, -26, -62]);
  b.both('pad', 'glow', seam(pad, [[0.34, 58], [0.5, 76], [0.42, 92], [0.6, 116]], 0.012, 0.0385), undefined, undefined, undefined, true);
  b.both('arm', 'deep', plate(UPPER, { edge: [[0.3, 6, 174], [0.94, 20, 160]], out: 0, thick: 0.013, nv: 9, nu: 4 }));
  b.both('arm', 'deep', plate(UPPER, { edge: [[0.4, 194, 346], [0.9, 202, 338]], out: 0, thick: 0.01, nv: 7, nu: 3 }));
  // 아래팔: 코일을 감은 권갑과 팔꿈치 번개
  b.both('fore', 'main', plate(FOREARM, { edge: [[0.06, 60, 120], [0.26, 16, 164], [0.96, 12, 168]], out: 0.006, thick: 0.02, bevel: 0.012, ridge: 0.008, nv: 11, nu: 6 }));
  b.both('fore', 'deep', plate(FOREARM, { edge: [[0.34, 186, 354], [0.95, 188, 352]], out: 0.0, thick: 0.015, nv: 9, nu: 4 }));
  for (const t of [0.4, 0.58, 0.76]) b.both('fore', 'glow', seam(FOREARM, [[t, 196], [t, 270], [t, 344]], 0.012, 0.016), undefined, undefined, undefined, true);
  b.both('fore', 'sub', bolt(0.2, 0.045, 0.02), [0.052, 0.0, -0.02], [18, -90, 0]);
  b.both('hand', 'glow', edge([[0.0, 0, 0.012, 0, 0.05], [0.0, 0.03, 0.016, 0.03, 0.03], [0.004, 0.06, 0.006, 0.06, 0.004]]), [0.028, -0.05, 0], [0, 0, 180]);
  b.hand(1.18, 24, { palm: 'frame', tips: 'sub', slim: 0.98 });
}

function legs(b: Builder): void {
  b.add('hips', 'deep', plate(HIP, { edge: [[0.02, -180, 180], [0.34, -180, 180]], out: 0.003, thick: 0.016, nv: 18, nu: 2 }));
  b.add('hips', 'main', bolt(0.25, 0.1, 0.03), [-0.012, 0.06, 0.105], [172, 0, 0]);
  const flap: Ring[] = [{ y: 0.02, w: 0.14, d: 0.13, z: -0.06 }, { y: -0.12, w: 0.18, d: 0.14, z: -0.045 }, { y: -0.27, w: 0.14, d: 0.13, z: -0.03 }];
  b.both('flap', 'main', plate(flap, { edge: [[0, -54, 54], [0.42, -62, 60], [0.5, -40, 64], [1, 20, 30]], thick: 0.018, bevel: 0.01, ridge: 0.008, back: true, nv: 8, nu: 7 }));
  b.both('tail', 'deep', plate(flap, { edge: [[0, -50, 50], [0.42, -50, 58], [0.5, -58, 36], [1, -24, -14]], thick: 0.016, bevel: 0.01, ridge: 0.008, back: true, nv: 8, nu: 7 }));
  b.both('leg', 'main', plate(THIGH, { edge: [[0.14, -40, 70], [0.5, -56, 76], [0.94, -34, 44]], out: 0.003, thick: 0.018, bevel: 0.011, ridge: 0.006, nv: 9, nu: 6 }));
  b.both('leg', 'deep', plate(THIGH, { edge: [[0.16, 88, 180], [0.9, 92, 176]], out: 0.002, thick: 0.015, nv: 6, nu: 4 })).both('leg', 'deep', plate(THIGH, { edge: [[0.24, 196, 292], [0.86, 200, 290]], out: 0, thick: 0.012, nv: 6, nu: 3 }));
  b.both('shin', 'sub', bolt(0.24, 0.07, 0.04), [-0.01, -0.07, 0.07], [6, 0, 0]);
  b.both('shin', 'main', plate(SHIN, { edge: [[0.2, -56, 100], [0.5, -70, 112], [0.98, -76, 96]], out: 0.004, thick: 0.018, bevel: 0.011, ridge: 0.008, nv: 11, nu: 6 }));
  b.both('shin', 'deep', plate(SHIN, { edge: [[0.18, 122, 250], [0.95, 126, 242]], out: 0.0, thick: 0.015, nv: 7, nu: 4 }));
  b.both('shin', 'glow', seam(SHIN, [[0.3, 62], [0.5, 40], [0.52, 62], [0.76, 44]], 0.011, 0.0225), undefined, undefined, undefined, true);
  b.both('shin', 'sub', bolt(0.17, 0.04, 0.018), [0.05, -0.3, -0.05], [-24, 60, 180]);
  const boot: Ring[] = [{ y: -0.075, w: 0.07, d: 0.07, z: -0.002, n: 2.8 }, { y: 0.0, w: 0.105, d: 0.1, z: -0.012, n: 2.8 }, { y: 0.1, w: 0.108, d: 0.068, z: 0.014, n: 3 }, { y: 0.19, w: 0.07, d: 0.035, z: 0.036, n: 2.8 }];
  b.both('foot', 'deep', hull(boot, { seg: 12 }), undefined, [90, 0, 0]);
  b.both('foot', 'main', plate(boot, { edge: [[0.3, 118, 242], [0.66, 104, 256], [0.98, 116, 244]], out: 0.002, thick: 0.013, ridge: 0.006, nv: 8, nu: 4 }), undefined, [90, 0, 0]);
}

export const noejin: Design = {
  palette: { main: 0xe2a916, deep: 0x3a3e45, sub: 0x6f757c, glow: 0xf3fbff, frame: 0x15171b, scarf: 0xf3fbff },
  alt: { main: 0x6b3fa0, deep: 0x2b2835, sub: 0x9a94a8, glow: 0xffe14d, frame: 0x131118, scarf: 0xffe14d },
  scale: 1.0, shoulder: 0.245, hip: 0.112,
  extras: [1, -1].flatMap((s) => {
    const side = (s > 0 ? 'L' : 'R') as 'L' | 'R';
    return [
      { name: `pad${side}`, parent: 'chest', at: [0.245 * s, 0.27, 0] as const, follow: { bone: `arm${side}` as const, k: 0.45 }, open: { move: [0.03 * s, 0.03, 0] as const, rot: [0, 0, 20 * s] as const } },
      { name: `ring${side}`, parent: 'chest', at: [0, 0, 0] as const, open: { move: [0.05 * s, 0.05, -0.02] as const } },
      { name: `flap${side}`, parent: 'hips', at: [0.115 * s, 0.03, 0.02] as const, rot: [-14, 82 * s, 0] as const, skirt: { angle: 82 * s, legs: [side], k: 0.85 }, open: { rot: [-16, 0, 0] as const } },
      { name: `tail${side}`, parent: 'hips', at: [0.05 * s, 0.03, -0.09] as const, rot: [-14, 158 * s, 0] as const, skirt: { angle: 158 * s, legs: ['L', 'R'] as ('L' | 'R')[], k: 0.8 }, open: { rot: [-16, 0, 0] as const } },
      { name: `arc${side}`, parent: 'chest', at: [0, 0.3, -0.3] as const, open: { hidden: true } },
    ];
  }),
  build(b) {
    innerFrame(b, { waist: 0.9, chest: 0.92, arm: 0.92, leg: 0.95 });
    head(b);
    torso(b);
    arms(b);
    legs(b);
    // 각성: 북마다 번개 줄기가 터져 나온다
    for (const [a, l] of [[12, 0.42], [44, 0.36], [86, 0.32]] as const) {
      const t = (a * Math.PI) / 180;
      b.both('arc', 'glow', bolt(l, 0.06, 0.016), [Math.sin(t) * 0.56, Math.cos(t) * 0.56, 0], [0, 0, -a]);
    }
  },
};
