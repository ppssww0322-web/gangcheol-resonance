import type { Builder, Design } from './builder';
import { innerFrame } from './frame';
import { cable, edge, gem, hull, plate, type Ring, rod, seam } from './kit';

/** 태황: 제전의 주최자. 누구보다 큰 키, 등 뒤에 조각나 떠 있는 황금 고리, 가시 왕관, 바닥까지 끌리는 갑옷 자락. */

const CHEST: Ring[] = [{ y: 0.0, w: 0.26, d: 0.2 }, { y: 0.09, w: 0.37, d: 0.265, z: 0.008 }, { y: 0.19, w: 0.5, d: 0.3, z: 0.01, n: 2.8 }, { y: 0.275, w: 0.5, d: 0.25, z: -0.006, n: 2.8 }, { y: 0.34, w: 0.26, d: 0.18, z: -0.025 }];
const PAD: Ring[] = [{ y: 0.16, w: 0.04, d: 0.08, x: 0.09, n: 2.4 }, { y: 0.13, w: 0.2, d: 0.22, x: 0.08, n: 2.6 }, { y: 0.03, w: 0.3, d: 0.3, x: 0.08, n: 2.6 }, { y: -0.1, w: 0.28, d: 0.28, x: 0.085, n: 2.6 }, { y: -0.26, w: 0.2, d: 0.21, x: 0.09, n: 2.4 }];
const UPPER: Ring[] = [{ y: -0.02, w: 0.1, d: 0.11 }, { y: -0.14, w: 0.125, d: 0.135 }, { y: -0.28, w: 0.094, d: 0.1 }];
const FOREARM: Ring[] = [{ y: 0.06, w: 0.11, d: 0.12 }, { y: -0.08, w: 0.158, d: 0.17 }, { y: -0.23, w: 0.145, d: 0.156 }, { y: -0.3, w: 0.17, d: 0.184 }];
const HIP: Ring[] = [{ y: 0.1, w: 0.23, d: 0.18 }, { y: 0.01, w: 0.28, d: 0.22 }, { y: -0.09, w: 0.21, d: 0.18 }];
const THIGH: Ring[] = [{ y: 0.04, w: 0.155, d: 0.18, x: 0.01 }, { y: -0.1, w: 0.178, d: 0.205, x: 0.012, z: 0.008 }, { y: -0.4, w: 0.112, d: 0.126, z: 0.006 }];
const SHIN: Ring[] = [{ y: 0.03, w: 0.112, d: 0.13 }, { y: -0.12, w: 0.15, d: 0.176, z: -0.016 }, { y: -0.33, w: 0.11, d: 0.124 }, { y: -0.43, w: 0.146, d: 0.168, z: 0.004 }];
const HELM: Ring[] = [{ y: 0.0, w: 0.11, d: 0.13, z: -0.016 }, { y: 0.09, w: 0.16, d: 0.196, z: -0.01 }, { y: 0.17, w: 0.17, d: 0.212, z: -0.014 }, { y: 0.225, w: 0.13, d: 0.17, z: -0.024 }, { y: 0.25, w: 0.04, d: 0.06, z: -0.034 }];
const FACE: Ring[] = [{ y: -0.02, w: 0.04, d: 0.03, z: 0.078, n: 2.3 }, { y: 0.03, w: 0.092, d: 0.082, z: 0.05, n: 2.2 }, { y: 0.08, w: 0.124, d: 0.094, z: 0.042, n: 2.2 }, { y: 0.12, w: 0.132, d: 0.088, z: 0.042, n: 2.2 }];
const spike = (l: number, w: number, t = 0.022) => edge([[-w * 0.4, 0, w * 0.4, 0, t], [-w * 0.5, l * 0.28, w * 0.5, l * 0.28, t], [-w * 0.18, l * 0.62, w * 0.18, l * 0.62, t * 0.7], [-0.001, l, 0.001, l, 0.002]]);

function head(b: Builder): void {
  b.add('head', 'frame', hull([{ y: -0.03, w: 0.08, d: 0.08, z: -0.01 }, { y: 0.06, w: 0.12, d: 0.14 }, { y: 0.16, w: 0.14, d: 0.175 }, { y: 0.22, w: 0.1, d: 0.13, z: -0.02 }]));
  b.add('head', 'main', plate(HELM, { edge: [[0, 100, 260], [0.35, 68, 292], [0.6, 54, 306]], out: 0.002, thick: 0.013, nv: 14 }));
  b.add('head', 'main', plate(HELM, { edge: [[0.44, -4, 4], [0.52, -40, 40], [0.6, -96, 96], [0.98, -180, 180]], out: 0.006, thick: 0.012, ridge: 0.012, nv: 16, nu: 6 }));
  // 금빛 데스마스크: 입이 없는 긴 얼굴
  b.add('head', 'sub', plate(FACE, { edge: [[0, -80, 80], [0.34, -86, 86], [0.74, -86, 86], [0.98, -12, 12]], out: 0.002, thick: 0.01, ridge: 0.01, nv: 12, nu: 7 }));
  b.line('head*', seam(FACE, [[0.72, 34], [0.4, 30], [0.08, 34]], 0.005, 0.017), 'accent');
  b.both('head*', 'glow', edge([[0.01, -0.002, 0.012, -0.01, 0.014], [0.044, 0.01, 0.046, -0.006, 0.019], [0.08, 0.024, 0.08, 0.014, 0.006]]), [0, 0.112, 0.09], [0, 27, 0]);
  // 가시 왕관: 가운데 세 갈래가 높고 옆으로 낮아진다
  b.add('head', 'sub', plate(HELM, { edge: [[0.6, -180, 180], [0.72, -180, 180]], out: 0.02, thick: 0.014, nv: 18, nu: 2 }));
  b.add('head', 'sub', spike(0.34, 0.06), [0, 0.175, 0.1], [-6, 0, 0]);
  for (const [a, l] of [[30, 0.22], [58, 0.29], [90, 0.19], [124, 0.24], [158, 0.17]] as const) {
    const t = (a * Math.PI) / 180;
    b.both('head*', 'sub', spike(l, 0.05), [Math.sin(t) * 0.098, 0.175, Math.cos(t) * 0.118 - 0.016], [-14 * Math.cos(t), a * 0.8, -17 * Math.sin(t)]);
  }
  b.add('head', 'glow', gem(0.036, 0.056, 0.02, 4), [0, 0.2, 0.118], [-6, 0, 0]);
}

function torso(b: Builder): void {
  const waist: Ring[] = [{ y: -0.06, w: 0.21, d: 0.165 }, { y: 0.03, w: 0.19, d: 0.155 }, { y: 0.13, w: 0.23, d: 0.18 }];
  for (let i = 0; i < 3; i++) b.add('spine', i % 2 ? 'sub' : 'main', plate(waist, { edge: [[i * 0.33, -5, 5], [i * 0.33 + 0.1, -110, 110], [i * 0.33 + 0.3, -120, 120]], out: 0.002, thick: 0.015, ridge: 0.008, nv: 14, nu: 3 }));
  b.both('chest*', 'main', plate(CHEST, { edge: [[0.1, 16, 50], [0.4, 15, 84], [0.66, 14, 86], [0.84, 10, 74], [0.94, 26, 60]], out: 0.01, thick: 0.028, bevel: 0.015, nv: 9, nu: 8 }));
  b.both('chest*', 'accent', plate(CHEST, { edge: [[0.04, 90, 172], [0.88, 98, 172]], out: 0.004, thick: 0.02, nv: 8, nu: 5 }));
  // 금테: 가슴판을 따라 깃처럼 갈라진다
  for (const [t, a, c] of [[0.36, 16, 84], [0.6, 15, 88], [0.82, 12, 78]] as const) b.both('chest*', 'sub', plate(CHEST, { edge: [[t, a, a + 6], [t + 0.03, a, c], [t + 0.06, a + 20, c]], out: 0.04, thick: 0.009, nu: 3, nv: 8 }));
  // 조각난 구슬 코어
  b.add('chest', 'accent', gem(0.15, 0.19, 0.02, 8), [0, 0.165, 0.142]).add('chest', 'glow', gem(0.09, 0.12, 0.05, 6), [0, 0.165, 0.15]);
  for (const a of [0, 60, 120, 180, 240, 300]) b.add('chest', 'sub', spike(0.055, 0.03, 0.014), [Math.sin((a * Math.PI) / 180) * 0.062, 0.165 + Math.cos((a * Math.PI) / 180) * 0.076, 0.158], [0, 0, -a]);
  // 높이 세운 깃
  for (const [a, h] of [[70, 0.18], [108, 0.24], [146, 0.26]] as const) b.both('chest*', a === 108 ? 'accent' : 'main', edge([[-0.07, 0, 0.07, 0, 0.02], [-0.076, h * 0.5, 0.066, h * 0.5, 0.018], [-0.012, h, -0.006, h, 0.003]]), [Math.sin((a * Math.PI) / 180) * 0.15, 0.29, Math.cos((a * Math.PI) / 180) * 0.11 - 0.03], [16, a, 0]);
}

function arms(b: Builder): void {
  // 층층이 치켜 올라간 궁궐 처마 어깨
  b.both('pad', 'main', plate(PAD, { edge: [[0, -10, 190], [0.36, -30, 210], [0.56, -10, 190], [0.66, 60, 120]], out: 0.012, thick: 0.026, bevel: 0.014, ridge: 0.012, back: true, nv: 13, nu: 7 }));
  b.both('pad', 'accent', plate(PAD, { edge: [[0.46, -10, 190], [0.8, 10, 170], [0.9, 70, 110]], out: 0.002, thick: 0.022, ridge: 0.01, back: true, nv: 11, nu: 5 })).both('pad', 'main', plate(PAD, { edge: [[0.7, 14, 166], [0.96, 40, 140], [1, 84, 96]], out: -0.004, thick: 0.018, ridge: 0.008, back: true, nv: 9, nu: 4 }));
  b.both('pad', 'sub', plate(PAD, { edge: [[0.38, -28, 208], [0.45, -24, 204]], out: 0.036, thick: 0.01, ridge: 0.012, nv: 12, nu: 2 }));
  for (const [z, l] of [[0.08, 0.2], [0, 0.29], [-0.09, 0.22]] as const) b.both('pad', 'sub', spike(l, 0.056, 0.03), [0.16, 0.07, z], [z * -160, 0, -52]);
  b.both('arm', 'accent', plate(UPPER, { edge: [[0.3, 0, 180], [0.95, 10, 170]], out: 0, thick: 0.015, nv: 9, nu: 4 }));
  b.both('fore', 'main', plate(FOREARM, { edge: [[0.05, 50, 130], [0.24, 0, 180], [0.96, 0, 180]], out: 0.004, thick: 0.02, bevel: 0.012, ridge: 0.01, nv: 12, nu: 6 })).both('fore', 'accent', plate(FOREARM, { edge: [[0.3, 188, 352], [0.95, 190, 350]], out: 0, thick: 0.017, nv: 9, nu: 4 }));
  b.both('fore', 'sub', plate(FOREARM, { edge: [[0.86, -180, 180], [0.97, -180, 180]], out: 0.022, thick: 0.012, nv: 16, nu: 2 })).both('fore', 'sub', spike(0.24, 0.05, 0.026), [0.06, 0.0, -0.02], [-22, 0, -10]);
  b.both('fore', 'glow', seam(FOREARM, [[0.32, 90], [0.8, 90]], 0.014, 0.0345), undefined, undefined, undefined, true);
  b.hand(1.28, 14, { palm: 'frame', tips: 'sub', slim: 0.95 });
}

function legs(b: Builder): void {
  b.add('hips', 'main', plate(HIP, { edge: [[0.02, -180, 180], [0.96, -180, 180]], out: 0.002, thick: 0.017, nv: 18, nu: 4 })).add('hips', 'sub', plate(HIP, { edge: [[0.08, -180, 180], [0.26, -180, 180]], out: 0.02, thick: 0.012, nv: 18, nu: 2 })).add('hips', 'glow', gem(0.05, 0.05, 0.02, 4), [0, 0.07, 0.122]);
  // 앞자락 하나와 끌리는 뒷자락
  const front: Ring[] = [{ y: 0.04, w: 0.13, d: 0.12, z: -0.06, n: 2.2 }, { y: -0.25, w: 0.17, d: 0.12, z: -0.045, n: 2.2 }, { y: -0.56, w: 0.15, d: 0.12, z: -0.04, n: 2.2 }];
  b.add('tabard', 'accent', plate(front, { edge: [[0, -50, 50], [0.82, -56, 56], [1, -4, 4]], thick: 0.016, ridge: 0.008, back: true, nv: 8, nu: 7 })).add('tabard', 'sub', plate(front, { edge: [[0.06, -8, 8], [0.74, -9, 9], [0.88, -2, 2]], out: 0.015, thick: 0.008, ridge: 0.008, nu: 5 }));
  const robe = (l: number): Ring[] => [{ y: 0.03, w: 0.17, d: 0.16, z: -0.08, n: 2.2 }, { y: -l * 0.4, w: 0.23, d: 0.17, z: -0.062, n: 2.2 }, { y: -l, w: 0.31, d: 0.19, z: -0.03, n: 2.2 }];
  for (const [name, l] of [['robeA', 0.56], ['robeB', 0.74], ['robeC', 0.86]] as const) {
    b.both(name, 'main', plate(robe(l), { edge: [[0, -48, 48], [0.4, -58, 58], [0.9, -60, 60], [1, -6, 6]], thick: 0.018, ridge: 0.012, back: true, nv: 8, nu: 7 }));
    b.both(name, 'sub', plate(robe(l), { edge: [[0.83, -58, 58], [0.88, -58, 58], [0.94, -30, 30]], out: 0.018, thick: 0.008, ridge: 0.012, nu: 3 })).both(name, 'accent', plate(robe(l), { edge: [[0.1, -12, 12], [0.6, -22, 22], [0.76, -3, 3]], out: 0.018, thick: 0.008, ridge: 0.012, nu: 5 }));
  }
  b.both('leg', 'main', plate(THIGH, { edge: [[0.1, -60, 130], [0.96, -56, 120]], out: 0.003, thick: 0.018, bevel: 0.011, nv: 12, nu: 5 })).both('leg', 'accent', plate(THIGH, { edge: [[0.24, 146, 292], [0.92, 140, 294]], out: 0, thick: 0.014, nv: 7, nu: 3 }));
  b.both('shin', 'sub', edge([[-0.002, 0.19, 0.002, 0.19, 0.004], [-0.042, 0.05, 0.042, 0.05, 0.046], [-0.036, -0.03, 0.036, -0.03, 0.044], [-0.002, -0.14, 0.002, -0.14, 0.006]]), [0, 0, 0.074]);
  b.both('shin', 'main', plate(SHIN, { edge: [[0.18, -76, 110], [0.98, -100, 130]], out: 0.004, thick: 0.019, bevel: 0.012, ridge: 0.012, nv: 12, nu: 6 })).both('shin', 'accent', plate(SHIN, { edge: [[0.2, 132, 260], [0.95, 146, 246]], out: 0, thick: 0.015, nv: 7, nu: 4 })).both('shin', 'sub', plate(SHIN, { edge: [[0.8, -120, 140], [0.88, -120, 140]], out: 0.022, thick: 0.01, ridge: 0.012, nv: 14, nu: 2 }));
  const boot: Ring[] = [{ y: -0.08, w: 0.08, d: 0.08, z: -0.004, n: 2.8 }, { y: 0.0, w: 0.12, d: 0.11, z: -0.01, n: 2.8 }, { y: 0.12, w: 0.12, d: 0.066, z: 0.018, n: 2.8 }, { y: 0.24, w: 0.03, d: 0.024, z: 0.032, n: 2.4 }];
  b.both('foot', 'main', hull(boot, { seg: 14 }), undefined, [90, 0, 0]).both('foot', 'sub', plate(boot, { edge: [[0.5, 126, 234], [0.98, 100, 260]], out: 0.002, thick: 0.012, ridge: 0.008, nv: 8, nu: 4 }), undefined, [90, 0, 0]);
}

/** 부서진 고리 조각: [시작 각도, 길이(도), 반지름, 바깥으로 어긋난 정도]. 0도가 위. */
const RING = [[-26, 52, 0.62, 0.0], [36, 40, 0.64, 0.035], [84, 34, 0.6, 0.06], [126, 26, 0.66, 0.02], [162, 30, 0.6, 0.05], [202, 24, 0.65, 0.09], [234, 42, 0.62, 0.02], [284, 38, 0.63, 0.05]] as const;

export const taehwang: Design = {
  palette: { main: 0x2a2622, deep: 0x1a1715, sub: 0xb98a34, accent: 0x8e1722, glow: 0xffd45c, frame: 0x110f0d, scarf: 0xffd45c },
  alt: { main: 0xd8d2c4, deep: 0x9a9486, sub: 0x8b6cc4, accent: 0x33285a, glow: 0xb98cff, frame: 0x17141f, scarf: 0xb98cff },
  scale: 1.22, shoulder: 0.275, hip: 0.118,
  extras: [
    { name: 'tabard', parent: 'hips', at: [0, 0.03, 0.125], rot: [-5, 0, 0], skirt: { angle: 0, legs: ['L', 'R'], k: 0.92 }, sway: { turn: [1.5, 0, 0], beat: 1.2, phase: 0 } },
    { name: 'halo', parent: 'chest', at: [0, 0.3, -0.34], sway: { lift: 0.02, turn: [0, 0, 9], beat: 0.7, phase: 0 }, open: { move: [0, 0.06, -0.04] } },
    ...RING.map(([a, l], i) => {
      const t = ((a + l / 2) * Math.PI) / 180;
      return { name: `shard${i}`, parent: 'halo', at: [0, 0, 0] as const, sway: { lift: 0.012, turn: [2, 2, 0] as const, beat: 1.1, phase: i * 1.7 }, open: { move: [Math.sin(t) * 0.12, Math.cos(t) * 0.12, 0] as const } };
    }),
    { name: 'corona', parent: 'halo', at: [0, 0, 0], open: { hidden: true } },
    ...[1, -1].flatMap((s) => {
      const side = (s > 0 ? 'L' : 'R') as 'L' | 'R';
      const robe = (name: string, a: number, legs: ('L' | 'R')[]) => ({ name: `${name}${side}`, parent: 'hips', at: [Math.sin((a * Math.PI) / 180) * 0.14 * s, 0.03, Math.cos((a * Math.PI) / 180) * 0.115] as const, rot: [-15, a * s, 0] as const, skirt: { angle: a * s, legs, k: 0.86 }, open: { rot: [-14, 0, 0] as const } });
      return [
        { name: `pad${side}`, parent: 'chest', at: [0.275 * s, 0.28, 0] as const, follow: { bone: `arm${side}` as const, k: 0.4 }, open: { move: [0.04 * s, 0.04, 0] as const, rot: [0, 0, 14 * s] as const } },
        robe('robeA', 74, [side]), robe('robeB', 116, ['L', 'R']), robe('robeC', 158, ['L', 'R']),
      ];
    }),
  ],
  build(b) {
    innerFrame(b, { waist: 1.0, chest: 1.08, arm: 1.05, leg: 1.04, neck: 1.05 });
    head(b);
    torso(b);
    arms(b);
    legs(b);
    // 고리 조각마다 안쪽은 빛나고 바깥은 톱니가 섰다. 끊긴 끝은 비스듬하다
    for (const [i, [a, l, r, off]] of RING.entries()) {
      const at = (d: number, k: number): readonly [number, number] => [Math.sin((d * Math.PI) / 180) * (r + off + k), Math.cos((d * Math.PI) / 180) * (r + off + k)];
      const n = Math.max(3, Math.round(l / 8));
      const arc = (inner: number, outer: number, t: number, trim: number) => edge(Array.from({ length: n + 1 }, (_, k) => {
        const f = k / n;
        const skew = (f - 0.5) * 5;
        return [...at(a + trim + (l - trim * 2) * f - skew, inner), ...at(a + trim + (l - trim * 2) * f + skew, outer), t] as const;
      }));
      b.add(`shard${i}`, i % 3 === 1 ? 'main' : 'sub', arc(-0.05, 0.05, 0.05, 0)).add(`shard${i}`, 'glow', arc(-0.066, -0.044, 0.026, 3));
      for (let k = 1; k < n; k += 2) {
        const d = a + (l * k) / n;
        const [x, y] = at(d, 0.03);
        b.add(`shard${i}`, 'sub', spike(0.13, 0.05, 0.026), [x, y, 0], [0, 0, -d]);
      }
    }
    b.both('chest*', 'accent', cable([[0.05, 0.2, -0.13], [0.12, 0.25, -0.24], [0.1, 0.3, -0.31]], 0.02)).add('chest', 'sub', rod([0, 0.3, -0.1], [0, 0.3, -0.3], 0.03, 0.05, 8)).add('chest', 'glow', gem(0.12, 0.12, 0.04, 8), [0, 0.3, -0.33], [0, 180, 0]);
    // 각성: 고리 사이에서 금빛 햇살이 뻗는다
    for (let k = 0; k < 12; k++) b.add('corona', 'glow', spike(k % 2 ? 0.34 : 0.5, 0.05, 0.012), [Math.sin((k * Math.PI) / 6) * 0.36, Math.cos((k * Math.PI) / 6) * 0.36, -0.03], [0, 0, -k * 30]);
  },
};
