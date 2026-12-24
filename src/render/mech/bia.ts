import type { Builder, Design } from './builder';
import { innerFrame } from './frame';
import { cable, edge, gem, hinge, hull, plate, type Ring, rod, seam } from './kit';

/** 비아: 사막의 사냥꾼. 한쪽 눈 조준경, 등에 접어 멘 키만 한 포, 어깨 위를 떠도는 드론 둘, 모래막이 두건. */

const CHEST: Ring[] = [{ y: -0.02, w: 0.155, d: 0.13, n: 2.4 }, { y: 0.07, w: 0.21, d: 0.18, z: 0.005, n: 2.4 }, { y: 0.15, w: 0.275, d: 0.215, z: 0.01, n: 2.5 }, { y: 0.235, w: 0.29, d: 0.185, n: 2.6 }, { y: 0.3, w: 0.16, d: 0.13, z: -0.015, n: 2.3 }];
const UPPER: Ring[] = [{ y: 0, w: 0.078, d: 0.086, n: 2.4 }, { y: -0.13, w: 0.092, d: 0.1, n: 2.5 }, { y: -0.29, w: 0.07, d: 0.074, n: 2.4 }];
const FOREARM: Ring[] = [{ y: 0.04, w: 0.078, d: 0.088, n: 2.6 }, { y: -0.08, w: 0.118, d: 0.128, n: 2.8 }, { y: -0.22, w: 0.112, d: 0.122, n: 2.8 }, { y: -0.29, w: 0.084, d: 0.092, n: 2.6 }];
const HIP: Ring[] = [{ y: 0.1, w: 0.17, d: 0.14, n: 2.4 }, { y: 0.01, w: 0.22, d: 0.185, n: 2.4 }, { y: -0.08, w: 0.19, d: 0.17, n: 2.4 }];
const THIGH: Ring[] = [{ y: 0.04, w: 0.14, d: 0.165, n: 2.4 }, { y: -0.1, w: 0.155, d: 0.178, n: 2.5 }, { y: -0.4, w: 0.098, d: 0.108, n: 2.4 }];
const SHIN: Ring[] = [{ y: 0.03, w: 0.1, d: 0.115, n: 2.6 }, { y: -0.12, w: 0.128, d: 0.15, z: -0.012, n: 2.7 }, { y: -0.34, w: 0.1, d: 0.115, n: 2.6 }, { y: -0.43, w: 0.118, d: 0.136, n: 2.7 }];
const HOOD: Ring[] = [{ y: -0.06, w: 0.2, d: 0.22, z: -0.03, n: 2.2 }, { y: 0.04, w: 0.19, d: 0.22, z: -0.02, n: 2.2 }, { y: 0.13, w: 0.19, d: 0.23, z: -0.015, n: 2.2 }, { y: 0.21, w: 0.15, d: 0.2, z: -0.03, n: 2.1 }, { y: 0.25, w: 0.008, d: 0.02, z: -0.05, n: 2 }];
const FACE: Ring[] = [{ y: 0.0, w: 0.026, d: 0.022, z: 0.064, n: 2 }, { y: 0.028, w: 0.068, d: 0.07, z: 0.045, n: 2.1 }, { y: 0.075, w: 0.104, d: 0.095, z: 0.035, n: 2.1 }, { y: 0.115, w: 0.114, d: 0.095, z: 0.034, n: 2.1 }];

const tube = (r: number, a: number, z: number, seg = 10) => hull([{ y: a, w: r * 2, d: r * 2, n: 2 }, { y: z, w: r * 2, d: r * 2, n: 2 }], { seg, steps: 1 }).rotateX(Math.PI / 2);

function head(b: Builder): void {
  b.add('head', 'frame', hull([{ y: -0.04, w: 0.06, d: 0.06 }, { y: 0.06, w: 0.102, d: 0.125, z: -0.005 }, { y: 0.16, w: 0.124, d: 0.155, z: -0.01 }, { y: 0.21, w: 0.09, d: 0.11, z: -0.02 }], { seg: 12 }));
  // 두건: 턱 밑에서 정수리까지 감싸고 이마에 차양이 진다
  b.add('head', 'main', plate(HOOD, { edge: [[0, 60, 300], [0.3, 46, 314], [0.6, 40, 320], [0.7, 30, 330]], out: 0.002, thick: 0.013, ridge: 0.004, back: true, nv: 18, nu: 7 }));
  b.add('head', 'main', plate(HOOD, { edge: [[0.56, -8, 8], [0.64, -46, 46], [0.72, -120, 120], [0.98, -180, 180]], out: 0.012, thick: 0.013, ridge: 0.01, nv: 16, nu: 6 }));
  b.both('head*', 'sub', plate(HOOD, { edge: [[0.02, 58, 80], [0.6, 40, 58]], out: 0.014, thick: 0.007, nu: 5, nv: 3 }));
  // 입을 가린 여과 마스크
  b.add('head', 'sub', plate(FACE, { edge: [[0, -90, 90], [0.4, -88, 88], [0.68, -88, 88]], out: 0.004, thick: 0.01, ridge: 0.008, nv: 12, nu: 5 }));
  b.both('head*', 'accent', hinge(0.018, 0.022), [0.03, 0.03, 0.085], [0, -64, 0]);
  b.add('head', 'frame', hull([{ y: 0.06, w: 0.1, d: 0.085, z: 0.034, n: 2 }, { y: 0.15, w: 0.116, d: 0.088, z: 0.034, n: 2 }], { steps: 1, seg: 12 }));
  // 오른쪽은 맨눈, 왼쪽은 앞으로 튀어나온 조준경
  b.add('head', 'glow', edge([[-0.012, 0.002, -0.014, -0.008, 0.012], [-0.042, 0.012, -0.044, -0.007, 0.016], [-0.072, 0.022, -0.072, 0.014, 0.006]]), [0, 0.108, 0.084], [0, -30, 0]);
  b.add('head', 'accent', tube(0.034, 0.02, 0.085), [0.034, 0.112, 0.05], [0, 8, 0]).add('head', 'sub', tube(0.041, 0.075, 0.1), [0.034, 0.112, 0.05], [0, 8, 0]).add('head', 'glow', tube(0.029, 0.09, 0.103), [0.034, 0.112, 0.05], [0, 8, 0]);
  b.add('head', 'accent', tube(0.014, 0.0, 0.09, 8), [0.082, 0.135, 0.03]).add('head', 'glow', tube(0.009, 0.08, 0.094, 8), [0.082, 0.135, 0.03]);
  b.add('head', 'accent', hinge(0.04, 0.03), [0.104, 0.11, 0.0]).add('head', 'sub', rod([0.112, 0.12, -0.02], [0.14, 0.34, -0.08], 0.006, 0.003, 6));
  // 목덜미 천
  b.add('neck', 'main', plate([{ y: 0.07, w: 0.17, d: 0.18, z: -0.01, n: 2.1 }, { y: 0.0, w: 0.23, d: 0.23, z: -0.005, n: 2.1 }, { y: -0.08, w: 0.34, d: 0.28, z: 0.0, n: 2.2 }], { edge: [[0, -180, 180], [0.7, -180, 180], [1, -170, 170]], out: 0, thick: 0.012, back: true, nv: 20, nu: 5 }));
}

function torso(b: Builder): void {
  const waist: Ring[] = [{ y: -0.05, w: 0.152, d: 0.126, n: 2.4 }, { y: 0.03, w: 0.138, d: 0.116, n: 2.4 }, { y: 0.11, w: 0.16, d: 0.134, n: 2.4 }];
  b.add('spine', 'accent', plate(waist, { edge: [[0, -120, 120], [0.42, -124, 124]], out: 0.002, thick: 0.012, nv: 14, nu: 2 })).add('spine', 'accent', plate(waist, { edge: [[0.52, -124, 124], [0.98, -110, 110]], out: 0.002, thick: 0.012, nv: 14, nu: 2 }));
  b.both('chest*', 'main', plate(CHEST, { edge: [[0.2, 6, 60], [0.45, 5, 84], [0.7, 8, 82], [0.86, 24, 66]], out: 0.006, thick: 0.02, bevel: 0.012, nv: 8, nu: 7 }));
  b.both('chest*', 'accent', plate(CHEST, { edge: [[0.02, 4, 80], [0.17, 4, 84]], out: 0.002, thick: 0.014, nu: 2 })).both('chest*', 'accent', plate(CHEST, { edge: [[0.06, 90, 172], [0.86, 98, 170]], out: 0.002, thick: 0.015, nv: 8, nu: 5 }));
  // 어깨에서 허리로 비스듬한 탄띠
  b.add('chest', 'sub', plate(CHEST, { edge: [[0.12, 40, 58], [0.45, 6, 28], [0.72, -26, -6], [0.95, -62, -40]], out: 0.028, thick: 0.01, nu: 8, nv: 3 }));
  for (const [t, x, z] of [[0.1, 0.075, 0.132], [0.14, 0.045, 0.146], [0.18, 0.012, 0.15], [0.215, -0.022, 0.146]] as const) b.add('chest', 'glow', rod([x + 0.012, t + 0.02, z], [x - 0.012, t - 0.012, z + 0.004], 0.009, 0.009, 6));
  b.add('chest', 'glow', gem(0.046, 0.046, 0.024, 6), [-0.045, 0.1, 0.126], [0, -14, 0]);
  // 등의 포 받침과 탄약통
  b.add('chest', 'accent', hull([{ y: 0.03, w: 0.15, d: 0.09, n: 3.4 }, { y: 0.24, w: 0.17, d: 0.1, n: 3.4 }], { seg: 12, steps: 1 }), [0, 0, -0.13]);
  b.add('chest', 'sub', hinge(0.05, 0.12), [-0.07, 0.25, -0.2], [0, 90, 0]);
  b.add('chest', 'main', hull([{ y: -0.06, w: 0.085, d: 0.085, n: 2 }, { y: 0.13, w: 0.085, d: 0.085, n: 2 }], { seg: 12, steps: 1 }), [0.07, 0.05, -0.19]).add('chest', 'glow', hull([{ y: 0.03, w: 0.09, d: 0.09, n: 2 }, { y: 0.045, w: 0.09, d: 0.09, n: 2 }], { seg: 12, steps: 1 }), [0.07, 0.05, -0.19]);
  b.add('chest', 'accent', cable([[0.07, 0.18, -0.19], [0.05, 0.28, -0.23], [-0.03, 0.3, -0.25], [-0.08, 0.26, -0.23]], 0.014));
}

/** 접이식 긴 포. 뼈 원점은 등 받침, +y가 포신 끝. */
function cannon(b: Builder): void {
  const round = (r: number, a: number, z: number, n = 2) => hull([{ y: a, w: r * 2, d: r * 2, n }, { y: z, w: r * 2, d: r * 2, n }], { seg: 12, steps: 1 });
  b.add('cannon', 'accent', hull([{ y: -0.44, w: 0.07, d: 0.1, n: 3.4 }, { y: -0.36, w: 0.115, d: 0.16, n: 3.4 }, { y: 0.1, w: 0.12, d: 0.17, n: 3.4 }, { y: 0.2, w: 0.09, d: 0.11, n: 3 }], { seg: 14 }));
  b.add('cannon', 'main', plate([{ y: -0.34, w: 0.125, d: 0.17, n: 3.4 }, { y: 0.08, w: 0.13, d: 0.18, n: 3.4 }], { edge: [[0.0, 80, 280], [1, 70, 290]], out: 0.004, thick: 0.016, nv: 10, nu: 2 }));
  b.add('cannon', 'sub', round(0.032, 0.16, 1.02)).add('cannon', 'accent', round(0.05, 0.2, 0.44)).add('cannon', 'main', round(0.058, 0.46, 0.5)).add('cannon', 'main', round(0.044, 0.72, 0.78));
  b.add('cannon', 'accent', hull([{ y: 0.98, w: 0.08, d: 0.08, n: 3 }, { y: 1.0, w: 0.1, d: 0.125, n: 3.4 }, { y: 1.14, w: 0.1, d: 0.125, n: 3.4 }, { y: 1.17, w: 0.08, d: 0.1, n: 3 }], { seg: 12, steps: 1 })).add('cannon', 'glow', round(0.022, 1.165, 1.176));
  for (const y of [1.04, 1.1]) b.add('cannon', 'glow', hull([{ y: y - 0.008, w: 0.104, d: 0.06, n: 3 }, { y: y + 0.008, w: 0.104, d: 0.06, n: 3 }], { seg: 8, steps: 1 }));
  for (const y of [-0.24, -0.14, -0.04]) b.add('cannon', 'glow', hull([{ y: y - 0.014, w: 0.146, d: 0.05, n: 3 }, { y: y + 0.014, w: 0.146, d: 0.05, n: 3 }], { seg: 8, steps: 1 }), [0, 0, 0.02]);
  b.add('cannon', 'sub', tube(0.026, 0.0, 0.0, 8)).add('cannon', 'accent', round(0.027, 0.02, 0.28), [0, 0, -0.12]).add('cannon', 'glow', round(0.02, 0.275, 0.286), [0, 0, -0.12]);
}

/** 드론: 외눈 몸체에 날개 넷. */
function drone(b: Builder, bone: string): void {
  b.both(bone, 'main', hull([{ y: -0.05, w: 0.04, d: 0.05, n: 2.4 }, { y: 0, w: 0.13, d: 0.15, n: 2.6 }, { y: 0.045, w: 0.09, d: 0.11, n: 2.4 }, { y: 0.06, w: 0.03, d: 0.04, n: 2 }], { seg: 12 }));
  b.both(bone, 'accent', tube(0.036, 0.04, 0.09), [0, -0.004, 0]).both(bone, 'glow', tube(0.026, 0.08, 0.095), [0, -0.004, 0]);
  for (const s of [1, -1]) {
    b.both(bone, 'accent', edge([[-0.03, 0, 0.03, 0, 0.016], [-0.05, 0.08, 0.02, 0.08, 0.014], [-0.09, 0.17, -0.085, 0.168, 0.003]]), [s * 0.05, 0.01, -0.01], [0, s > 0 ? 0 : 180, -70]);
    b.both(bone, 'main', edge([[-0.02, 0, 0.02, 0, 0.012], [-0.05, 0.1, -0.046, 0.1, 0.003]]), [s * 0.04, -0.02, -0.03], [0, s > 0 ? 0 : 180, -120]);
  }
  b.both(bone, 'glow', gem(0.036, 0.036, 0.014, 5), [0, 0, -0.07], [0, 180, 0]);
}

function arms(b: Builder): void {
  const pad: Ring[] = [{ y: 0.075, w: 0.06, d: 0.09, n: 2.8 }, { y: 0.055, w: 0.15, d: 0.17, x: 0.02, n: 3 }, { y: -0.04, w: 0.17, d: 0.19, x: 0.032, n: 3 }, { y: -0.15, w: 0.14, d: 0.16, x: 0.034, n: 2.8 }];
  b.both('pad', 'main', plate(pad, { edge: [[0, -30, 210], [0.45, -10, 190], [0.7, 10, 170], [0.78, 30, 150]], out: 0.006, thick: 0.017, bevel: 0.01, back: true, nv: 12, nu: 6 }));
  b.both('pad', 'accent', plate(pad, { edge: [[0.5, 4, 176], [0.98, 26, 154]], out: -0.006, thick: 0.014, back: true, nv: 10, nu: 4 }));
  b.both('pad', 'sub', plate(pad, { edge: [[0.42, 54, 126], [0.52, 54, 126]], out: 0.022, thick: 0.007, nu: 2 }));
  b.both('arm', 'accent', plate(UPPER, { edge: [[0.26, 4, 176], [0.94, 16, 164]], out: 0, thick: 0.011, nv: 8, nu: 3 }));
  b.both('fore', 'main', plate(FOREARM, { edge: [[0.08, 40, 140], [0.28, 0, 180], [0.95, 0, 180]], out: 0.002, thick: 0.016, bevel: 0.01, nv: 11, nu: 5 }));
  b.both('fore', 'accent', plate(FOREARM, { edge: [[0.3, 188, 352], [0.95, 190, 350]], out: 0, thick: 0.013, nv: 8, nu: 3 }));
  // 손목 총구
  b.both('fore', 'accent', rod([0.07, -0.05, 0], [0.07, -0.3, 0], 0.024, 0.02, 8)).both('fore', 'glow', rod([0.07, -0.29, 0], [0.07, -0.304, 0], 0.014, 0.014, 8));
  b.hand(1.0, 16, { palm: 'frame', tips: 'sub', slim: 0.86 });
}

function legs(b: Builder): void {
  b.add('hips', 'accent', plate(HIP, { edge: [[0.02, -180, 180], [0.96, -180, 180]], out: 0.002, thick: 0.014, nv: 18, nu: 4 }));
  b.add('hips', 'sub', plate(HIP, { edge: [[0.16, -180, 180], [0.32, -180, 180]], out: 0.018, thick: 0.01, nv: 18, nu: 2 })).add('hips', 'glow', gem(0.036, 0.036, 0.014, 6), [0, 0.055, 0.105]);
  // 허리 주머니와 뒤로 늘어진 천판
  b.both('hips*', 'main', hull([{ y: -0.09, w: 0.07, d: 0.05, n: 3.4 }, { y: 0.0, w: 0.078, d: 0.056, n: 3.4 }, { y: 0.012, w: 0.06, d: 0.045, n: 3 }], { seg: 10, steps: 1 }), [0.085, 0.03, 0.082], [0, 44, 0]);
  const cloth: Ring[] = [{ y: 0.02, w: 0.13, d: 0.13, z: -0.065, n: 2.2 }, { y: -0.2, w: 0.2, d: 0.14, z: -0.05, n: 2.2 }, { y: -0.44, w: 0.22, d: 0.14, z: -0.03, n: 2.2 }];
  for (const [name, cut] of [['clothA', 0.72], ['clothB', 1]] as const) b.both(name, 'main', plate(cloth, { edge: [[0, -50, 50], [cut * 0.6, -60, 60], [cut * 0.9, -54, 30], [cut, -30, -6]], thick: 0.012, ridge: 0.008, back: true, nv: 8, nu: 7 })).both(name, 'sub', plate(cloth, { edge: [[cut * 0.68, -58, 54], [cut * 0.76, -56, 48]], out: 0.013, thick: 0.006, ridge: 0.008, nu: 2, nv: 6 }));
  b.both('leg', 'main', plate(THIGH, { edge: [[0.12, -56, 90], [0.6, -66, 100], [0.95, -50, 80]], out: 0.003, thick: 0.015, bevel: 0.01, nv: 10, nu: 5 })).both('leg', 'accent', plate(THIGH, { edge: [[0.24, 112, 284], [0.92, 108, 286]], out: 0, thick: 0.012, nv: 8, nu: 3 }));
  b.both('leg', 'sub', plate(THIGH, { edge: [[0.34, -180, 180], [0.4, -180, 180]], out: 0.02, thick: 0.008, nv: 16, nu: 2 }));
  b.both('shin', 'accent', hull([{ y: -0.05, w: 0.07, d: 0.04, n: 3 }, { y: 0.02, w: 0.09, d: 0.06, n: 3 }, { y: 0.08, w: 0.06, d: 0.034, n: 3 }], { seg: 10 }), [0, 0, 0.056]);
  b.both('shin', 'main', plate(SHIN, { edge: [[0.2, -84, 100], [0.6, -96, 116], [0.98, -110, 120]], out: 0.003, thick: 0.016, bevel: 0.01, ridge: 0.005, nv: 12, nu: 6 })).both('shin', 'accent', plate(SHIN, { edge: [[0.2, 124, 240], [0.95, 132, 238]], out: 0, thick: 0.013, nv: 7, nu: 3 }));
  b.both('shin', 'sub', plate(SHIN, { edge: [[0.66, -124, 130], [0.74, -124, 130]], out: 0.019, thick: 0.008, nv: 14, nu: 2 })).both('shin', 'glow', seam(SHIN, [[0.34, 60], [0.56, 56]], 0.01, 0.02), undefined, undefined, undefined, true);
  const boot: Ring[] = [{ y: -0.06, w: 0.066, d: 0.08, z: -0.012, n: 3 }, { y: 0.02, w: 0.092, d: 0.1, z: -0.012, n: 3 }, { y: 0.12, w: 0.094, d: 0.06, z: 0.018, n: 3 }, { y: 0.19, w: 0.06, d: 0.034, z: 0.034, n: 2.8 }];
  b.both('foot', 'accent', hull(boot, { seg: 12 }), undefined, [90, 0, 0]).both('foot', 'main', plate(boot, { edge: [[0.5, 110, 250], [0.97, 116, 244]], out: 0.002, thick: 0.01, nv: 8, nu: 4 }), undefined, [90, 0, 0]);
}

export const bia: Design = {
  palette: { main: 0xcfab74, deep: 0x8e7346, sub: 0x7a4b2c, accent: 0x4d5a33, glow: 0xffb52e, frame: 0x1f1d17, scarf: 0xffb52e },
  alt: { main: 0x8d99a3, deep: 0x5b656d, sub: 0xb4483a, accent: 0x2c3440, glow: 0xff6a4a, frame: 0x15181c, scarf: 0xff6a4a },
  scale: 0.98, shoulder: 0.19, hip: 0.096,
  extras: [
    { name: 'cannon', parent: 'chest', at: [-0.09, 0.2, -0.25], rot: [-4, 0, 24], open: { rot: [0, 0, 8], move: [0, 0.05, 0] } },
    ...[1, -1].flatMap((s) => {
      const side = (s > 0 ? 'L' : 'R') as 'L' | 'R';
      return [
        { name: `pad${side}`, parent: 'chest', at: [0.19 * s, 0.265, 0] as const, follow: { bone: `arm${side}` as const, k: 0.46 }, open: { move: [0.02 * s, 0.02, 0] as const, rot: [0, 0, 18 * s] as const } },
        { name: `drone${side}`, parent: 'chest', at: [0.47 * s, s > 0 ? 0.52 : 0.4, 0.02] as const, sway: { lift: 0.035, turn: [6, 8, 7] as const, beat: 2.3, phase: s * 1.3 }, open: { move: [0.08 * s, 0.08, 0] as const } },
        { name: `spin${side}`, parent: `drone${side}`, at: [0, 0, 0] as const, open: { hidden: true } },
        ...([['clothA', 82, [side]], ['clothB', 152, ['L', 'R']]] as const).map(([name, a, legs]) => ({ name: `${name}${side}`, parent: 'hips', at: [Math.sin((a * Math.PI) / 180) * 0.105 * s, 0.03, Math.cos((a * Math.PI) / 180) * 0.09] as const, rot: [-13, a * s, 0] as const, skirt: { angle: a * s, legs, k: 0.84 }, sway: { turn: [2.5, 0, 0] as const, beat: 1.6, phase: a } })),
      ];
    }),
  ],
  build(b) {
    innerFrame(b, { waist: 0.8, chest: 0.72, arm: 0.8, leg: 0.88, neck: 0.8 });
    head(b);
    torso(b);
    cannon(b);
    drone(b, 'drone');
    arms(b);
    legs(b);
    // 각성: 드론 둘레에 호박빛 표적 고리가 돈다
    for (const a of [20, 140, 260]) b.both('spin', 'glow', cable([0, 25, 50, 75].map((d) => [Math.cos(((a + d) * Math.PI) / 180) * 0.2, Math.sin(((a + d) * Math.PI) / 180) * 0.2, 0] as const), 0.009));
    for (const a of [0, 90, 180, 270]) b.both('spin', 'glow', edge([[-0.008, 0.16, 0.008, 0.16, 0.008], [-0.001, 0.25, 0.001, 0.25, 0.002]]), undefined, [0, 0, a]);
  },
};
