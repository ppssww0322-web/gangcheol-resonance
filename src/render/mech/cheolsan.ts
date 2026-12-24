import type { Builder, Design } from './builder';
import { innerFrame } from './frame';
import { cable, edge, gem, hinge, hull, plate, type Ring, rod, seam } from './kit';

/** 철산: 걸어 다니는 용광로. 어깨 사이에 파묻힌 머리, 등에서 솟은 굴뚝, 도가니만 한 주먹. */

const CHEST: Ring[] = [{ y: -0.05, w: 0.4, d: 0.36, z: 0.03, n: 2.8 }, { y: 0.06, w: 0.56, d: 0.46, z: 0.035, n: 2.8 }, { y: 0.18, w: 0.68, d: 0.46, z: 0.015, n: 3 }, { y: 0.29, w: 0.66, d: 0.38, z: -0.02, n: 3 }, { y: 0.37, w: 0.4, d: 0.26, z: -0.06, n: 2.8 }];
const PAD: Ring[] = [{ y: 0.21, w: 0.08, d: 0.1, x: 0.05, n: 2.6 }, { y: 0.185, w: 0.27, d: 0.3, x: 0.07, n: 2.8 }, { y: 0.09, w: 0.41, d: 0.44, x: 0.09, n: 3 }, { y: -0.05, w: 0.43, d: 0.46, x: 0.1, n: 3 }, { y: -0.19, w: 0.34, d: 0.38, x: 0.09, n: 2.8 }];
const UPPER: Ring[] = [{ y: -0.08, w: 0.17, d: 0.19 }, { y: -0.2, w: 0.2, d: 0.21 }, { y: -0.3, w: 0.16, d: 0.17 }];
const POT: Ring[] = [{ y: 0.06, w: 0.19, d: 0.2, n: 2.6 }, { y: -0.05, w: 0.28, d: 0.3, n: 2.8 }, { y: -0.14, w: 0.34, d: 0.36, n: 3 }, { y: -0.23, w: 0.34, d: 0.36, n: 3.2 }, { y: -0.27, w: 0.25, d: 0.27, n: 3.2 }];
const HIP: Ring[] = [{ y: 0.1, w: 0.34, d: 0.28 }, { y: 0.01, w: 0.42, d: 0.33 }, { y: -0.1, w: 0.32, d: 0.27 }];
const THIGH: Ring[] = [{ y: 0.04, w: 0.21, d: 0.24, x: 0.02, n: 2.8 }, { y: -0.12, w: 0.25, d: 0.27, x: 0.02, n: 3 }, { y: -0.34, w: 0.19, d: 0.21, n: 2.8 }];
const SHIN: Ring[] = [{ y: 0.05, w: 0.19, d: 0.2, n: 2.8 }, { y: -0.08, w: 0.25, d: 0.27, z: -0.01, n: 3 }, { y: -0.25, w: 0.25, d: 0.27, z: -0.01, n: 3.2 }, { y: -0.41, w: 0.31, d: 0.34, z: 0.01, n: 3.4 }];
const BUCKET: Ring[] = [{ y: 0.0, w: 0.13, d: 0.12, z: 0.03, n: 3 }, { y: 0.07, w: 0.17, d: 0.18, z: 0.012, n: 3 }, { y: 0.14, w: 0.165, d: 0.185, z: 0.002, n: 2.8 }, { y: 0.19, w: 0.09, d: 0.1, z: -0.01, n: 2.4 }];

const rivets = (b: Builder, bone: string, spots: readonly (readonly [number, number, number])[], r = 0.014) => { for (const at of spots) b.both(bone, 'sub', hull([{ y: -0.01, w: r * 2, d: r * 2, n: 2 }, { y: 0.008, w: r * 1.3, d: r * 1.3, n: 2 }], { seg: 6, steps: 1 }), at); };

function head(b: Builder): void {
  // 목이 거의 없고 앞으로 내민 용접 가면. 가로로 길게 트인 눈구멍에서 쇳물빛이 샌다
  const at = [0, -0.08, 0.1] as const;
  b.add('head', 'frame', hull([{ y: -0.06, w: 0.12, d: 0.12, z: -0.02 }, { y: 0.08, w: 0.14, d: 0.15 }, { y: 0.16, w: 0.12, d: 0.13 }]), at);
  b.add('head', 'main', plate(BUCKET, { edge: [[0.58, -70, 70], [0.72, -180, 180], [0.98, -180, 180]], out: 0.004, thick: 0.016, nv: 16, ridge: 0.004 }), at);
  b.add('head', 'deep', hull([{ y: 0.165, w: 0.12, d: 0.13, n: 2.4 }, { y: 0.205, w: 0.07, d: 0.09, n: 2.4 }], { seg: 12, steps: 1 }), at);
  b.add('head', 'main', plate(BUCKET, { edge: [[0.1, 70, 290], [0.62, 82, 278]], out: 0.002, thick: 0.014, nv: 12 }), at);
  b.add('head', 'sub', plate(BUCKET, { edge: [[-0.0, -58, 58], [0.2, -74, 74], [0.38, -80, 80]], out: 0.008, thick: 0.016, ridge: 0.01, nv: 12 }), at);
  b.both('head*', 'glow', edge([[0.0, 0.004, 0.0, -0.014, 0.012], [0.04, 0.008, 0.04, -0.012, 0.014], [0.078, 0.02, 0.076, 0.004, 0.006]]), [0, 0.0, 0.187], [0, 30, 0]);
  // 입가의 통풍구
  for (const x of [0.016, 0.04]) b.both('head*', 'frame', rod([x, -0.062, 0.194], [x * 1.25, -0.03, 0.196], 0.006, 0.006, 6));
  b.both('head*', 'sub', hinge(0.034, 0.03), [0.092, 0.0, 0.105]);
}

function torso(b: Builder): void {
  // 배에 품은 용광로: 쇠창살 너머로 쇳물이 보인다
  const belly: Ring[] = [{ y: -0.09, w: 0.3, d: 0.27, z: 0.01 }, { y: 0.03, w: 0.36, d: 0.33, z: 0.03 }, { y: 0.13, w: 0.36, d: 0.32, z: 0.03 }];
  for (let i = 0; i < 3; i++) b.add('spine', i % 2 ? 'main' : 'deep', plate(belly, { edge: [[i * 0.33 + 0.02, -128, 128], [i * 0.33 + 0.3, -132, 132]], out: 0.002, thick: 0.02, nv: 16, nu: 2 }));
  b.both('spine*', 'sub', hull([{ y: -0.08, w: 0.07, d: 0.07 }, { y: 0.14, w: 0.09, d: 0.08 }], { seg: 8 }), [0.09, 0, -0.13]);
  b.add('chest', 'glow', gem(0.27, 0.15, 0.03, 8), [0, 0.095, 0.248], [-4, 0, 0]);
  b.add('chest', 'sub', plate(CHEST, { edge: [[0.14, -34, 34], [0.2, -36, 36]], out: 0.012, thick: 0.03, nu: 2 }));
  b.add('chest', 'sub', plate(CHEST, { edge: [[0.52, -36, 36], [0.6, -34, 34]], out: 0.016, thick: 0.034, nu: 2 }));
  for (const x of [-0.11, -0.055, 0, 0.055, 0.11]) b.add('chest', 'sub', rod([x, 0.02, 0.27 - Math.abs(x) * 0.25], [x, 0.17, 0.268 - Math.abs(x) * 0.25], 0.012, 0.012, 6));
  // 무쇠 가슴판과 어깨 멍에
  b.both('chest*', 'main', plate(CHEST, { edge: [[0.12, 40, 84], [0.4, 37, 92], [0.62, 32, 92]], out: 0.01, thick: 0.034, bevel: 0.018, nv: 7 }));
  b.both('chest*', 'main', plate(CHEST, { edge: [[0.64, 4, 88], [0.8, 14, 86], [0.93, 36, 70]], out: 0.016, thick: 0.034, bevel: 0.018, nv: 8 }));
  b.both('chest*', 'deep', plate(CHEST, { edge: [[0.1, 98, 176], [0.5, 100, 177], [0.86, 104, 176]], out: 0.006, thick: 0.026, nv: 8, nu: 5 }));
  b.line('chest*', seam(CHEST, [[0.2, 62], [0.56, 58]], 0.007, 0.0455));
  rivets(b, 'chest*', [[0.22, 0.245, 0.19], [0.12, 0.255, 0.235], [0.29, 0.21, 0.12]]);
  // 굴뚝 세 쌍: 바깥으로 벌어지며 솟는다
  for (const [x, h, r, lean] of [[0.1, 0.46, 0.055, 8], [0.21, 0.56, 0.066, 17], [0.31, 0.36, 0.048, 27]] as const) {
    const at = [x, 0.24, -0.2] as const;
    const rot = [-16, 0, -lean] as const;
    b.both('chest*', 'deep', hull([{ y: 0, w: r * 2.3, d: r * 2.3, n: 2 }, { y: 0.06, w: r * 1.9, d: r * 1.9, n: 2 }, { y: h * 0.7, w: r * 1.6, d: r * 1.6, n: 2 }], { seg: 10, steps: 1 }), at, rot);
    b.both('chest*', 'main', hull([{ y: h * 0.62, w: r * 1.95, d: r * 1.95, n: 2 }, { y: h * 0.7, w: r * 2.1, d: r * 2.1, n: 2 }, { y: h * 0.92, w: r * 2.2, d: r * 2.2, n: 2 }, { y: h, w: r * 2.6, d: r * 2.6, n: 2 }], { seg: 12, steps: 1 }), at, rot);
    b.both('chest*', 'glow', hull([{ y: h, w: r * 1.9, d: r * 1.9, n: 2 }, { y: h + 0.004, w: r * 1.7, d: r * 1.7, n: 2 }], { seg: 10, steps: 1 }), at, rot);
    b.both('chest*', 'sub', hull([{ y: h * 0.4, w: r * 2, d: r * 2, n: 2 }, { y: h * 0.46, w: r * 2, d: r * 2, n: 2 }], { seg: 10, steps: 1 }), at, rot);
  }
  b.both('chest*', 'sub', cable([[0.16, 0.05, -0.2], [0.3, -0.02, -0.18], [0.27, -0.1, -0.05], [0.18, -0.12, 0.02]], 0.02));
}

function arms(b: Builder): void {
  // 종을 엎은 듯한 어깨: 두 겹 무쇠에 쇳물이 새는 틈
  b.both('pad', 'main', plate(PAD, { edge: [[0, -180, 180], [0.34, -180, 180], [0.5, -20, 200], [0.6, 10, 170]], out: 0.012, thick: 0.034, bevel: 0.018, back: true, nv: 18, nu: 8 }));
  b.both('pad', 'deep', plate(PAD, { edge: [[0.42, -30, 210], [0.72, -20, 200], [0.98, 12, 168]], out: -0.004, thick: 0.03, bevel: 0.016, back: true, nv: 14, nu: 5 }));
  b.both('pad', 'glow', seam(PAD, [[0.56, -22], [0.66, 10], [0.68, 90], [0.66, 170], [0.56, 202]], 0.018, 0.03), undefined, undefined, undefined, true);
  b.both('pad', 'sub', hull([{ y: 0, w: 0.17, d: 0.17, n: 2 }, { y: 0.035, w: 0.14, d: 0.14, n: 2 }, { y: 0.05, w: 0.07, d: 0.07, n: 2 }], { seg: 12, steps: 1 }), [0.29, 0.05, 0], [0, 0, -80]);
  rivets(b, 'pad', [[0.1, 0.205, 0.1], [0.2, 0.16, 0.14], [0.1, 0.205, -0.1], [0.2, 0.16, -0.14]], 0.017);
  b.both('arm', 'deep', plate(UPPER, { edge: [[0.1, 0, 180], [0.9, 10, 170]], out: 0.002, thick: 0.02, nv: 10, nu: 3 }));
  b.piston('arm', [-0.02, -0.06, 0.1], [0.0, -0.3, 0.1], 0.024).piston('arm', [-0.02, -0.06, -0.1], [0.0, -0.3, -0.1], 0.024);
  // 도가니 아래팔: 쇠테 두 줄을 두른 통
  b.both('fore', 'main', plate(POT, { edge: [[0.04, 20, 160], [0.2, -70, 250], [0.52, -80, 260]], out: 0.004, thick: 0.03, bevel: 0.014, nv: 16, nu: 5 }));
  b.both('fore', 'deep', plate(POT, { edge: [[0.6, -80, 260], [0.84, -80, 260]], out: 0.0, thick: 0.028, bevel: 0.012, nv: 16, nu: 3 }));
  b.both('fore', 'sub', plate(POT, { edge: [[0.88, -180, 180], [0.99, -180, 180]], out: 0.004, thick: 0.03, nv: 18, nu: 2 }));
  b.both('fore', 'sub', plate(POT, { edge: [[0.5, -86, 266], [0.58, -86, 266]], out: 0.016, thick: 0.022, nv: 18, nu: 2 }));
  for (const a of [30, 90, 150]) b.both('fore', 'glow', seam(POT, [[0.63, a], [0.82, a]], 0.026, 0.031), undefined, undefined, undefined, true);
  b.both('fore', 'sub', rod([0.12, 0.02, -0.07], [0.19, -0.12, -0.1], 0.03, 0.036, 10));
  b.hand(2.25, 24, { palm: 'frame', tips: 'sub', slim: 1.05 });
}

function legs(b: Builder): void {
  b.add('hips', 'deep', plate(HIP, { edge: [[0.02, -180, 180], [0.3, -180, 180]], out: 0.004, thick: 0.026, nv: 18, nu: 2 }));
  b.add('hips', 'main', plate(HIP, { edge: [[0.2, -26, 26], [0.6, -32, 32], [1, -12, 12]], out: 0.03, thick: 0.03, ridge: 0.014, nv: 8, nu: 5 }));
  b.add('hips', 'glow', gem(0.08, 0.05, 0.02, 6), [0, 0.045, 0.195]);
  const flap: Ring[] = [{ y: 0.02, w: 0.2, d: 0.16, z: -0.07 }, { y: -0.12, w: 0.25, d: 0.17, z: -0.05 }, { y: -0.25, w: 0.22, d: 0.17, z: -0.04 }];
  b.both('flap', 'main', plate(flap, { edge: [[0, -56, 56], [0.7, -62, 62], [1, -40, 40]], thick: 0.026, bevel: 0.014, back: true, nv: 8, nu: 5 }));
  b.both('leg', 'main', plate(THIGH, { edge: [[0.1, -60, 130], [0.5, -70, 140], [0.95, -54, 120]], out: 0.004, thick: 0.026, bevel: 0.014, nv: 12, nu: 5 }));
  b.both('leg', 'deep', plate(THIGH, { edge: [[0.25, 160, 270], [0.9, 160, 268]], out: 0.0, thick: 0.02, nv: 7, nu: 3 }));
  // 기둥 같은 정강이와 넓은 발
  b.both('shin', 'sub', plate([{ y: 0.13, w: 0.17, d: 0.15, z: 0.02 }, { y: 0.04, w: 0.23, d: 0.23, z: 0.01 }, { y: -0.06, w: 0.21, d: 0.22, z: 0.01 }], { edge: [[0, -40, 40], [0.5, -70, 70], [1, -36, 36]], out: 0.012, thick: 0.028, ridge: 0.012, nv: 10, nu: 5 }));
  b.both('shin', 'main', plate(SHIN, { edge: [[0.3, -100, 100], [0.7, -120, 120], [0.98, -130, 130]], out: 0.006, thick: 0.03, bevel: 0.016, nv: 16, nu: 6 }));
  b.both('shin', 'deep', plate(SHIN, { edge: [[0.2, 122, 238], [0.94, 136, 224]], out: 0.0, thick: 0.024, nv: 8, nu: 4 }));
  b.both('shin', 'glow', seam(SHIN, [[0.42, 40], [0.62, 40]], 0.02, 0.038), undefined, undefined, undefined, true).both('shin', 'glow', seam(SHIN, [[0.42, -40], [0.62, -40]], 0.02, 0.038), undefined, undefined, undefined, true);
  b.both('shin', 'sub', plate(SHIN, { edge: [[0.84, -134, 134], [0.92, -134, 134]], out: 0.018, thick: 0.02, nv: 16, nu: 2 }));
  b.piston('shin', [0.0, 0.0, -0.13], [0.0, -0.36, -0.15], 0.026);
  const boot: Ring[] = [{ y: -0.14, w: 0.16, d: 0.09, z: 0.012, n: 3.4 }, { y: -0.05, w: 0.25, d: 0.13, z: -0.002, n: 3.4 }, { y: 0.1, w: 0.27, d: 0.12, z: 0.003, n: 3.6 }, { y: 0.22, w: 0.23, d: 0.07, z: 0.026, n: 3.4 }];
  b.both('foot', 'deep', hull(boot, { seg: 16 }), [0, 0, 0], [90, 0, 0]);
  for (const x of [-0.07, 0, 0.07]) b.both('foot', 'sub', hull([{ y: 0.1, w: 0.066, d: 0.075, z: 0.014, n: 3.4 }, { y: 0.2, w: 0.068, d: 0.07, z: 0.02, n: 3.4 }, { y: 0.255, w: 0.05, d: 0.04, z: 0.036, n: 3 }], { seg: 8, steps: 1 }), [x, 0, 0], [90, 0, 0]);
}

export const cheolsan: Design = {
  palette: { main: 0xa84f24, deep: 0x40302a, sub: 0x34302e, glow: 0xffa02a, frame: 0x191615, scarf: 0xffa02a },
  alt: { main: 0x55707c, deep: 0x2c3c45, sub: 0x2a2b2d, glow: 0xff5f3a, frame: 0x14171a, scarf: 0xff5f3a },
  scale: 1.13, shoulder: 0.37, hip: 0.155,
  extras: [1, -1].flatMap((s) => {
    const side = s > 0 ? 'L' : 'R';
    return [
      { name: `pad${side}`, parent: 'chest', at: [0.37 * s, 0.27, 0] as const, follow: { bone: `arm${side}` as const, k: 0.42 }, open: { move: [0.05 * s, 0.05, 0] as const, rot: [0, 0, 16 * s] as const } },
      { name: `flap${side}`, parent: 'hips', at: [0.2 * s, 0.02, 0] as const, rot: [-12, 90 * s, 0] as const, skirt: { angle: 90 * s, legs: [side as 'L' | 'R'], k: 0.8 }, open: { rot: [-18, 0, 0] as const } },
      { name: `vent${side}`, parent: 'chest', at: [0.13 * s, 0.24, -0.24] as const, open: { hidden: true } },
    ];
  }),
  build(b) {
    innerFrame(b, { waist: 1.75, chest: 1.5, arm: 1.55, leg: 1.5, neck: 1.5 });
    head(b);
    torso(b);
    arms(b);
    legs(b);
    // 각성: 굴뚝마다 쇳물 불길이 치솟는다
    for (const [x, h, a] of [[0.0, 0.5, 6], [0.13, 0.62, 17]] as const) b.both('vent', 'glow', edge([[-0.02, 0.42, 0.02, 0.42, 0.03], [-0.06, 0.42 + h * 0.3, 0.05, 0.42 + h * 0.25, 0.05], [-0.03, 0.42 + h * 0.65, 0.05, 0.42 + h * 0.6, 0.03], [0.0, 0.42 + h, 0.003, 0.42 + h, 0.003]]), [x, 0, 0], [-16, 0, -a]);
  },
};
