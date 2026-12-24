import type { Builder } from './builder';
import { hinge, hull } from './kit';

/** 겉 장갑 안에 들어가는 공용 골격의 굵기. 1이 강림쯤이다. 틈 사이로 보이고, 겉모양은 기체마다 따로 만든다. */
export interface Girth { readonly waist: number; readonly chest: number; readonly arm: number; readonly leg: number; readonly neck?: number }

export function innerFrame(b: Builder, g: Girth): void {
  const { waist: w, chest: c, arm: a, leg: l, neck: n = 1 } = g;
  b.add('spine', 'frame', hull([{ y: -0.08, w: 0.16 * w, d: 0.125 * w }, { y: 0.02, w: 0.145 * w, d: 0.115 * w }, { y: 0.15, w: 0.18 * w, d: 0.14 * w }]));
  b.add('chest', 'frame', hull([{ y: -0.02, w: 0.17 * c, d: 0.13 * c }, { y: 0.1, w: 0.29 * c, d: 0.2 * c }, { y: 0.2, w: 0.39 * c, d: 0.22 * c }, { y: 0.28, w: 0.33 * c, d: 0.18 * c, z: -0.01 }, { y: 0.31, w: 0.16 * c, d: 0.13 * c, z: -0.02 }], { seg: 16 }));
  b.add('neck', 'frame', hull([{ y: -0.03, w: 0.09 * n, d: 0.09 * n, n: 2 }, { y: 0.1, w: 0.076 * n, d: 0.08 * n, n: 2 }], { seg: 10 }));
  b.add('hips', 'frame', hull([{ y: 0.1, w: 0.17 * w, d: 0.13 * w }, { y: 0.01, w: 0.24 * w, d: 0.18 * w }, { y: -0.1, w: 0.17 * w, d: 0.15 * w }]));
  b.both('arm', 'frame', hull([{ y: 0.055, w: 0.05 * a, d: 0.05 * a, n: 2 }, { y: 0.02, w: 0.11 * a, d: 0.11 * a, n: 2 }, { y: -0.05, w: 0.1 * a, d: 0.1 * a, n: 2 }, { y: -0.14, w: 0.068 * a, d: 0.072 * a, n: 2.2 }, { y: -0.31, w: 0.06 * a, d: 0.064 * a, n: 2.2 }], { seg: 12 }));
  b.both('fore', 'frame', hinge(0.042 * a, 0.1 * a)).both('fore', 'sub', hinge(0.026 * a, 0.114 * a));
  b.both('fore', 'frame', hull([{ y: 0, w: 0.064 * a, d: 0.07 * a, n: 2.2 }, { y: -0.14, w: 0.086 * a, d: 0.094 * a, n: 2.2 }, { y: -0.29, w: 0.06 * a, d: 0.064 * a, n: 2.2 }], { seg: 12 }));
  b.both('leg', 'frame', hinge(0.066 * l, 0.13 * l));
  b.both('leg', 'frame', hull([{ y: 0.02, w: 0.12 * l, d: 0.14 * l, n: 2.3 }, { y: -0.13, w: 0.13 * l, d: 0.15 * l, n: 2.3 }, { y: -0.32, w: 0.088 * l, d: 0.1 * l, n: 2.3 }, { y: -0.45, w: 0.074 * l, d: 0.08 * l, n: 2.3 }], { seg: 12 }));
  b.both('shin', 'frame', hinge(0.052 * l, 0.115 * l)).both('shin', 'sub', hinge(0.032 * l, 0.13 * l));
  b.both('shin', 'frame', hull([{ y: 0, w: 0.074 * l, d: 0.084 * l, n: 2.3 }, { y: -0.13, w: 0.098 * l, d: 0.12 * l, z: -0.014, n: 2.3 }, { y: -0.43, w: 0.058 * l, d: 0.064 * l, n: 2.3 }], { seg: 12 }));
  b.both('foot', 'frame', hinge(0.036 * l, 0.085 * l), [0, 0.012, 0]);
}
