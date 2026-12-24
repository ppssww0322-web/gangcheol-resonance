import type { Builder, Design } from './builder';
import { innerFrame } from './frame';
import { edge, gem, hull, plate, type Ring, rod, seam } from './kit';

/** 흑조: 소리 없는 쌍검. 어깨에서 발목까지 덮는 깃날 망토, 일자로 찢어진 외줄 눈, 부리처럼 뾰족한 투구. */

const CHEST: Ring[] = [{ y: 0.0, w: 0.2, d: 0.16, n: 2.3 }, { y: 0.09, w: 0.28, d: 0.21, z: 0.006, n: 2.3 }, { y: 0.19, w: 0.37, d: 0.23, z: 0.008, n: 2.4 }, { y: 0.27, w: 0.34, d: 0.19, z: -0.005, n: 2.4 }, { y: 0.32, w: 0.18, d: 0.14, z: -0.02, n: 2.3 }];
const UPPER: Ring[] = [{ y: -0.02, w: 0.08, d: 0.09 }, { y: -0.14, w: 0.096, d: 0.106 }, { y: -0.28, w: 0.072, d: 0.078 }];
const FOREARM: Ring[] = [{ y: 0.05, w: 0.08, d: 0.09 }, { y: -0.08, w: 0.112, d: 0.124 }, { y: -0.28, w: 0.082, d: 0.09 }];
const HIP: Ring[] = [{ y: 0.09, w: 0.19, d: 0.15 }, { y: 0.01, w: 0.23, d: 0.18 }, { y: -0.09, w: 0.17, d: 0.15 }];
const THIGH: Ring[] = [{ y: 0.04, w: 0.13, d: 0.155, x: 0.006 }, { y: -0.1, w: 0.148, d: 0.175, x: 0.008, z: 0.008 }, { y: -0.4, w: 0.092, d: 0.104, z: 0.006 }];
const SHIN: Ring[] = [{ y: 0.02, w: 0.092, d: 0.11 }, { y: -0.12, w: 0.12, d: 0.145, z: -0.016 }, { y: -0.43, w: 0.076, d: 0.09 }];
const HELM: Ring[] = [{ y: 0.0, w: 0.09, d: 0.11, z: -0.01, n: 2.2 }, { y: 0.07, w: 0.142, d: 0.18, z: -0.006, n: 2.2 }, { y: 0.15, w: 0.156, d: 0.2, z: -0.012, n: 2.2 }, { y: 0.215, w: 0.116, d: 0.16, z: -0.03, n: 2.2 }, { y: 0.24, w: 0.03, d: 0.05, z: -0.05, n: 2 }];

/** 깃날 한 장: 뿌리에서 넓어졌다가 끝이 비스듬히 잘린 칼날. -y로 뻗는다. */
const feather = (l: number, w: number, t = 0.016) => edge([[-w * 0.22, 0, w * 0.22, 0, t], [-w * 0.46, -l * 0.3, w * 0.4, -l * 0.26, t * 1.1], [-w * 0.52, -l * 0.7, w * 0.46, -l * 0.62, t * 0.8], [-w * 0.3, -l * 0.94, w * 0.34, -l * 0.8, t * 0.5], [-w * 0.02, -l, w * 0.0, -l * 0.995, 0.002]], 0.4);

function head(b: Builder): void {
  b.add('head', 'frame', hull([{ y: -0.04, w: 0.07, d: 0.07 }, { y: 0.05, w: 0.115, d: 0.14 }, { y: 0.15, w: 0.13, d: 0.165 }, { y: 0.2, w: 0.09, d: 0.12, z: -0.02 }]));
  // 투구는 위아래 두 쪽, 그 사이 틈이 곧 눈이다
  b.add('head', 'main', plate(HELM, { edge: [[0.5, -128, 128], [0.72, -180, 180], [0.98, -180, 180]], out: 0.005, thick: 0.012, ridge: 0.014, nv: 16, nu: 6 }));
  b.add('head', 'main', plate(HELM, { edge: [[0.02, -30, 30], [0.2, -84, 84], [0.4, -128, 128]], out: 0.004, thick: 0.012, ridge: 0.024, nv: 14, nu: 5 }));
  b.add('head', 'deep', plate(HELM, { edge: [[0, 132, 228], [0.72, 130, 230]], out: 0.002, thick: 0.012, nv: 8, nu: 4 }));
  b.add('head', 'glow', plate(HELM, { edge: [[0.425, -74, 74], [0.475, -80, 80]], out: 0.0, thick: 0.007, nv: 14, nu: 2 }));
  // 아래로 굽은 부리와 뒤로 눕힌 볏깃
  b.add('head', 'sub', edge([[-0.03, 0.05, 0.034, 0.052, 0.036], [-0.02, 0.02, 0.066, 0.014, 0.03], [0.02, -0.02, 0.078, -0.036, 0.016], [0.064, -0.074, 0.07, -0.078, 0.002]]), [0, 0.066, 0.07], [0, -90, 0]);
  for (const [i, l] of [0.3, 0.25, 0.2].entries()) b.both('head*', i ? 'main' : 'sub', feather(l, 0.06), [0.03 + i * 0.022, 0.2 - i * 0.04, -0.05], [112 - i * 16, 0, 14 + i * 15]);
}

function torso(b: Builder): void {
  const waist: Ring[] = [{ y: -0.05, w: 0.17, d: 0.135 }, { y: 0.03, w: 0.155, d: 0.125 }, { y: 0.12, w: 0.185, d: 0.145 }];
  for (let i = 0; i < 4; i++) b.both('spine*', i % 2 ? 'main' : 'deep', plate(waist, { edge: [[i * 0.25, 2, 60 + i * 5], [i * 0.25 + 0.24, 8, 82 + i * 5]], out: 0.002, thick: 0.012, nv: 6, nu: 2 }));
  // 날개깃이 겹친 듯 비스듬한 가슴판
  for (const [i, t] of [0.14, 0.36, 0.58].entries()) b.both('chest*', i === 1 ? 'deep' : 'main', plate(CHEST, { edge: [[t, 5, 22], [t + 0.12, 5, 64], [t + 0.24, 12, 88], [t + 0.33, 44, 84]], out: 0.005 + i * 0.005, thick: 0.018, bevel: 0.01, nv: 8, nu: 5 }));
  b.both('chest*', 'deep', plate(CHEST, { edge: [[0.05, 90, 172], [0.5, 96, 174], [0.88, 100, 172]], out: 0.003, thick: 0.016, nv: 8, nu: 5 }));
  b.add('chest', 'glow', edge([[-0.001, 0.09, 0.001, 0.09, 0.004], [-0.022, 0.02, 0.022, 0.02, 0.03], [-0.001, -0.07, 0.001, -0.07, 0.004]]), [0, 0.13, 0.126]);
  b.both('chest*', 'glow', seam(CHEST, [[0.34, 26], [0.5, 66]], 0.007, 0.03), undefined, undefined, undefined, true);
  // 목을 감싼 세운 깃
  for (const [a, h] of [[60, 0.11], [100, 0.14], [142, 0.15]] as const) b.both('chest*', a === 100 ? 'sub' : 'main', edge([[-0.05, 0, 0.05, 0, 0.014], [-0.056, h * 0.5, 0.05, h * 0.5, 0.014], [0.0, h, 0.004, h, 0.003]]), [Math.sin((a * Math.PI) / 180) * 0.11, 0.28, Math.cos((a * Math.PI) / 180) * 0.1 - 0.02], [14, a, 0]);
}

function arms(b: Builder): void {
  // 어깨: 겹친 깃 세 장
  for (const [i, l] of [0.3, 0.25, 0.19].entries()) b.both('pad', i === 1 ? 'sub' : 'main', feather(l, 0.17 - i * 0.02, 0.03), [0.015 + i * 0.014, 0.085 + i * 0.012, 0], [0, 90, 30 + i * 17]);
  b.both('pad', 'deep', hull([{ y: 0.09, w: 0.07, d: 0.12, x: 0.02 }, { y: 0.05, w: 0.14, d: 0.17, x: 0.025 }, { y: -0.03, w: 0.13, d: 0.16, x: 0.025 }], { seg: 12 }));
  b.both('arm', 'main', plate(UPPER, { edge: [[0.3, 0, 180], [0.95, 14, 166]], out: 0, thick: 0.012, nv: 9, nu: 4 }));
  b.both('fore', 'main', plate(FOREARM, { edge: [[0.05, 60, 120], [0.3, 6, 174], [0.96, 4, 176]], out: 0.004, thick: 0.015, ridge: 0.012, nv: 11, nu: 5 }));
  b.both('fore', 'deep', plate(FOREARM, { edge: [[0.34, 188, 352], [0.95, 190, 350]], out: 0, thick: 0.012, nv: 8, nu: 3 }));
  for (const [i, l] of [0.2, 0.16, 0.12].entries()) b.both('fore', i % 2 ? 'main' : 'sub', feather(l, 0.05), [0.045, -0.05 - i * 0.07, -0.03], [138, 0, -18]);
  b.hand(1.02, 56, { palm: 'frame', tips: 'deep', slim: 0.92 });
  // 쌍검: 좁고 살짝 휜 외날
  const [x, y] = [0.006, -0.086];
  b.both('hand', 'sub', rod([x, y, -0.13], [x, y, 0.07], 0.013, 0.013, 8)).both('hand', 'glow', gem(0.024, 0.024, 0.02, 4), [x, y, -0.13], [0, 180, 0]);
  b.both('hand', 'deep', edge([[-0.05, 0, 0.03, 0, 0.02], [-0.034, 0.02, 0.026, 0.02, 0.02]]), [x, y, 0.06], [90, -90, 0]);
  const blade = [[-0.02, 0.0, 0.018, 0.0, 0.014], [-0.022, 0.2, 0.018, 0.2, 0.013], [-0.034, 0.46, 0.004, 0.45, 0.011], [-0.062, 0.68, -0.034, 0.62, 0.008], [-0.092, 0.8, -0.09, 0.797, 0.001]] as const;
  b.both('hand', 'deep', edge(blade, 0.75), [x, y, 0.075], [90, -90, 0]);
  b.both('hand', 'glow', edge([[-0.027, 0.02, -0.02, 0.02, 0.006], [-0.029, 0.2, -0.021, 0.2, 0.006], [-0.041, 0.46, -0.033, 0.455, 0.005], [-0.069, 0.68, -0.06, 0.67, 0.004], [-0.095, 0.808, -0.093, 0.804, 0.001]]), [x, y, 0.075], [90, -90, 0]);
}

function legs(b: Builder): void {
  b.add('hips', 'deep', plate(HIP, { edge: [[0.02, -180, 180], [0.4, -180, 180]], out: 0.003, thick: 0.014, nv: 18, nu: 2 }));
  b.add('hips', 'main', edge([[-0.05, 0.04, 0.05, 0.04, 0.02], [-0.056, -0.05, 0.056, -0.05, 0.028], [-0.001, -0.2, 0.001, -0.2, 0.004]]), [0, 0.02, 0.1], [-6, 0, 0]);
  b.add('hips', 'glow', gem(0.026, 0.05, 0.016, 4), [0, 0.05, 0.1]);
  b.both('leg', 'main', plate(THIGH, { edge: [[0.14, -30, 60], [0.5, -56, 120], [0.95, -34, 100]], out: 0.003, thick: 0.015, ridge: 0.01, nv: 10, nu: 6 }));
  b.both('leg', 'deep', plate(THIGH, { edge: [[0.3, 140, 290], [0.9, 130, 292]], out: 0, thick: 0.012, nv: 8, nu: 3 }));
  b.both('shin', 'main', edge([[-0.002, 0.15, 0.002, 0.15, 0.004], [-0.036, 0.04, 0.036, 0.04, 0.034], [-0.03, -0.03, 0.03, -0.03, 0.03], [-0.002, -0.09, 0.002, -0.09, 0.006]]), [0, 0, 0.062]);
  b.both('shin', 'main', plate(SHIN, { edge: [[0.18, -10, 14], [0.4, -60, 110], [0.98, -56, 100]], out: 0.004, thick: 0.015, ridge: 0.014, nv: 11, nu: 6 }));
  b.both('shin', 'deep', plate(SHIN, { edge: [[0.2, 116, 250], [0.95, 120, 246]], out: 0, thick: 0.012, nv: 7, nu: 3 }));
  b.both('shin', 'glow', seam(SHIN, [[0.36, 36], [0.86, 22]], 0.006, 0.0275), undefined, undefined, undefined, true);
  for (const [i, l] of [0.22, 0.16].entries()) b.both('shin', i ? 'main' : 'sub', feather(l, 0.05), [0.03, -0.12 - i * 0.12, -0.07], [148, 0, -12]);
  // 발톱 발
  b.both('foot', 'deep', hull([{ y: -0.05, w: 0.06, d: 0.07, z: -0.01, n: 2.4 }, { y: 0.04, w: 0.08, d: 0.075, z: -0.004, n: 2.4 }, { y: 0.11, w: 0.074, d: 0.045, z: 0.024, n: 2.6 }], { seg: 12 }), undefined, [90, 0, 0]);
  for (const x of [-0.026, 0, 0.026]) b.both('foot', 'main', edge([[-0.02, 0.0, 0.016, 0.0, 0.024], [-0.012, 0.07, 0.016, 0.06, 0.018], [-0.018, 0.13, -0.014, 0.128, 0.002]]), [x, -0.022, 0.085], [90, 90, x * 500]);
  b.both('foot', 'main', edge([[-0.014, 0.0, 0.014, 0.0, 0.02], [-0.018, 0.09, -0.014, 0.088, 0.002]]), [0, -0.02, -0.04], [-90, 90, 0]);
}

/** 망토 깃: [이름, 길이, 너비, 벌어진 각도, 앞뒤 자리]. */
const CLOAK = [['wingA', 0.92, 0.13, 8], ['wingB', 1.02, 0.14, 17], ['wingC', 0.96, 0.13, 28], ['wingD', 0.82, 0.12, 41], ['wingE', 0.62, 0.11, 56]] as const;

export const heukjo: Design = {
  palette: { main: 0x24232b, deep: 0x17161c, sub: 0x5a3f86, glow: 0xff3f8e, frame: 0x0d0c11, scarf: 0xff3f8e },
  alt: { main: 0xb9bcc4, deep: 0x6f737d, sub: 0x7c1f2c, glow: 0xff4a3a, frame: 0x17171b, scarf: 0xff4a3a },
  scale: 1.01, shoulder: 0.225, hip: 0.105,
  extras: [1, -1].flatMap((s) => {
    const side = s > 0 ? 'L' : 'R';
    return [
      { name: `pad${side}`, parent: 'chest', at: [0.225 * s, 0.265, 0] as const, follow: { bone: `arm${side}` as const, k: 0.42 }, open: { rot: [0, 0, 24 * s] as const, move: [0.02 * s, 0.02, 0] as const } },
      ...CLOAK.map(([name, , , a], i) => ({
        name: `${name}${side}`, parent: 'chest', at: [(0.045 + i * 0.036) * s, 0.27 - i * 0.006, -0.135 + i * 0.012] as const, rot: [14 - i * 1.5, 0, a * 0.62 * s] as const,
        sway: { turn: [2.4, 0, 1.6 * s] as const, beat: 1.7, phase: i * 0.7 }, open: { rot: [10, 0, a * 1.15 * s] as const },
      })),
      { name: `flare${side}`, parent: 'chest', at: [0.05 * s, 0.24, -0.15] as const, open: { hidden: true } },
    ];
  }),
  build(b) {
    innerFrame(b, { waist: 0.86, chest: 0.86, arm: 0.85, leg: 0.88 });
    head(b);
    torso(b);
    arms(b);
    legs(b);
    for (const [i, [name, l, w]] of CLOAK.entries()) {
      b.both(name, i % 2 ? 'deep' : 'main', feather(l, w, 0.018)).both(name, 'sub', feather(l * 0.52, w * 0.62, 0.03), [0, 0.01, -0.004]);
      b.both(name, 'glow', edge([[w * 0.36, -l * 0.42, w * 0.47, -l * 0.42, 0.012], [w * 0.4, -l * 0.62, w * 0.51, -l * 0.62, 0.012], [w * 0.24, -l * 0.84, w * 0.35, -l * 0.8, 0.008], [w * 0.0, -l * 1.008, w * 0.012, -l, 0.002]]));
    }
    // 각성: 망토가 날개로 벌어지고 사이사이 빛깃이 돋는다
    for (const [i, a] of [62, 84, 106].entries()) b.both('flare', 'glow', feather(0.62 - i * 0.1, 0.07, 0.01), undefined, [10, 0, a]);
  },
};
