import type { BoneName } from './fighterModel';

/**
 * 자세 모음. 숫자는 각 뼈의 회전(도) [앞뒤, 좌우 비틀기, 옆으로 기울기].
 * 팔다리는 x가 음수면 앞으로 올라가고, 무릎은 x가 양수면 접힌다.
 * y는 골반 높이 이동, spin은 몸 전체를 옆으로 돌리는 각도.
 */
export type Pose = Partial<Record<BoneName, readonly [number, number, number]>> & { y?: number; spin?: number };

const STAND: Pose = { legL: [-22, 0, 7], shinL: [26, 0, 0], footL: [-6, 0, 0], legR: [16, 0, -7], shinR: [22, 0, 0], footR: [-28, 0, 0], y: -0.06 };

export const POSES = {
  idle: { ...STAND, hips: [4, -18, 0], spine: [8, 4, 0], head: [-6, 14, 0], armL: [-48, 0, 16], foreL: [-88, 0, 0], armR: [-22, 0, -20], foreR: [-104, 0, 0] },
  idleDance: { hips: [2, -26, 3], spine: [2, 8, -5], head: [0, 18, 0], armL: [-62, 0, 34], foreL: [-52, 0, 0], armR: [18, 0, -46], foreR: [-48, 0, 0], legL: [-34, 0, 4], shinL: [44, 0, 0], footL: [14, 0, 0], legR: [10, 0, -7], shinR: [8, 0, 0], footR: [-12, 0, 0], y: -0.03 },
  guard: { ...STAND, hips: [10, 0, 0], spine: [16, 0, 0], head: [6, 0, 0], armL: [-88, 0, -14], foreL: [-104, 0, 0], armR: [-88, 0, 14], foreR: [-104, 0, 0], y: -0.12 },
  charge: { hips: [-4, 0, 0], spine: [-12, 0, 0], head: [-14, 0, 0], armL: [-14, 0, 38], foreL: [-86, 0, 0], armR: [-14, 0, -38], foreR: [-86, 0, 0], legL: [-20, 0, 24], shinL: [34, 0, 0], footL: [-12, 0, 0], legR: [-20, 0, -24], shinR: [34, 0, 0], footR: [-12, 0, 0], y: -0.09 },
  roar: { hips: [-6, 0, 0], spine: [-24, 0, 0], head: [-26, 0, 0], armL: [10, 0, 78], foreL: [-50, 0, 0], armR: [10, 0, -78], foreR: [-50, 0, 0], legL: [-14, 0, 22], shinL: [22, 0, 0], legR: [-14, 0, -22], shinR: [22, 0, 0], y: -0.05 },
  dash: { hips: [58, 0, 0], spine: [8, 0, 0], head: [-44, 0, 0], armL: [52, 0, 18], foreL: [-18, 0, 0], armR: [52, 0, -18], foreR: [-18, 0, 0], legL: [-48, 0, 3], shinL: [84, 0, 0], footL: [30, 0, 0], legR: [26, 0, -3], shinR: [16, 0, 0], footR: [40, 0, 0], y: -0.12 },
  crouch: { hips: [26, 0, 0], spine: [20, 0, 0], head: [-20, 0, 0], armL: [24, 0, 20], foreL: [-60, 0, 0], armR: [24, 0, -20], foreR: [-60, 0, 0], legL: [-78, 0, 8], shinL: [96, 0, 0], footL: [-22, 0, 0], legR: [-34, 0, -8], shinR: [86, 0, 0], footR: [-30, 0, 0], y: -0.3 },
  rise: { hips: [6, 0, 0], spine: [4, 0, 0], head: [-10, 0, 0], armL: [-20, 0, 40], foreL: [-50, 0, 0], armR: [-20, 0, -40], foreR: [-50, 0, 0], legL: [-58, 0, 4], shinL: [80, 0, 0], footL: [26, 0, 0], legR: [4, 0, -4], shinR: [28, 0, 0], footR: [34, 0, 0] },
  fall: { hips: [8, 0, 0], spine: [6, 0, 0], head: [6, 0, 0], armL: [-30, 0, 72], foreL: [-30, 0, 0], armR: [-30, 0, -72], foreR: [-30, 0, 0], legL: [-34, 0, 8], shinL: [48, 0, 0], footL: [20, 0, 0], legR: [-8, 0, -8], shinR: [34, 0, 0], footR: [24, 0, 0] },
  stunA: { ...STAND, hips: [-10, 16, 0], spine: [-22, 26, 0], head: [-30, 22, 8], armL: [-10, 0, 40], foreL: [-34, 0, 0], armR: [16, 0, -36], foreR: [-30, 0, 0], y: -0.08 },
  stunB: { ...STAND, hips: [18, -14, 0], spine: [30, -22, 0], head: [24, -18, 0], armL: [-40, 0, 14], foreL: [-46, 0, 0], armR: [-30, 0, -14], foreR: [-50, 0, 0], y: -0.14 },
  dizzy: { ...STAND, hips: [14, 0, 6], spine: [28, 0, 10], head: [30, 0, 14], armL: [-20, 0, 6], foreL: [-12, 0, 0], armR: [-20, 0, -4], foreR: [-12, 0, 0], y: -0.14 },
  flung: { hips: [-62, 0, 0], spine: [-22, 0, 0], head: [-20, 0, 0], armL: [-120, 0, 34], foreL: [-26, 0, 0], armR: [-104, 0, -40], foreR: [-34, 0, 0], legL: [-46, 0, 10], shinL: [40, 0, 0], legR: [-24, 0, -10], shinR: [56, 0, 0] },
  lying: { hips: [-88, 0, 0], spine: [-4, 0, 0], head: [6, 20, 0], armL: [-14, 0, 58], foreL: [-20, 0, 0], armR: [-10, 0, -44], foreR: [-40, 0, 0], legL: [-8, 0, 12], shinL: [18, 0, 0], legR: [-30, 0, -8], shinR: [58, 0, 0], y: -0.82 },
  win: { hips: [0, 0, 0], spine: [-10, -8, 0], head: [-8, 6, 0], armL: [6, 0, 18], foreL: [-30, 0, 0], armR: [-172, 0, -10], foreR: [-8, 0, 0], legL: [-4, 0, 9], shinL: [4, 0, 0], legR: [4, 0, -9], shinR: [4, 0, 0] },
  winDance: { hips: [0, 30, 4], spine: [-6, -12, 6], head: [-4, -20, -6], armL: [-150, 0, 40], foreL: [-34, 0, 0], armR: [26, 0, -58], foreR: [-38, 0, 0], legL: [-74, 0, 6], shinL: [98, 0, 0], footL: [36, 0, 0], legR: [2, 0, -2], shinR: [2, 0, 0], footR: [0, 0, 0] },
  grab: { ...STAND, hips: [18, 0, 0], spine: [14, 0, 0], head: [-14, 0, 0], armL: [-92, 0, 8], foreL: [-12, 0, 0], armR: [-92, 0, -8], foreR: [-12, 0, 0], y: -0.1 },
  toss: { ...STAND, hips: [14, 70, 0], spine: [18, 40, 0], head: [-10, -30, 0], armL: [-70, 0, 30], foreL: [-10, 0, 0], armR: [-110, 0, 10], foreR: [-8, 0, 0], y: -0.14 },
  aim: { ...STAND, hips: [2, 30, 0], spine: [2, 40, 0], head: [-2, -64, 0], armL: [10, 0, 24], foreL: [-90, 0, 0], armR: [-92, 0, -4], foreR: [-4, 0, 0], y: -0.08 },
  aimBack: { ...STAND, hips: [0, -30, 0], spine: [-4, -30, 0], head: [0, 52, 0], armL: [-80, 0, 6], foreL: [-20, 0, 0], armR: [34, 0, -30], foreR: [-120, 0, 0], y: -0.1 },
  push: { ...STAND, hips: [16, 0, 0], spine: [14, 0, 0], head: [-18, 0, 0], armL: [-88, 0, -6], foreL: [-6, 0, 0], armR: [-88, 0, 6], foreR: [-6, 0, 0], legL: [-48, 0, 6], shinL: [50, 0, 0], legR: [34, 0, -6], shinR: [16, 0, 0], y: -0.16 },
  pushBack: { ...STAND, hips: [2, 34, 0], spine: [0, 34, 0], head: [0, -58, 0], armL: [-28, 0, 10], foreL: [-116, 0, 0], armR: [20, 0, -20], foreR: [-124, 0, 0], y: -0.18 },

  // 강림: 주먹
  jabL: { ...STAND, hips: [12, -26, 0], spine: [12, -34, 0], head: [-10, 52, 0], armL: [-94, 0, 4], foreL: [-2, 0, 0], armR: [-24, 0, -16], foreR: [-122, 0, 0], legL: [-44, 0, 6], shinL: [46, 0, 0], legR: [30, 0, -8], shinR: [12, 0, 0], y: -0.13 },
  jabLBack: { ...STAND, hips: [2, 20, 0], spine: [0, 26, 0], head: [0, -36, 0], armL: [22, 0, 20], foreL: [-126, 0, 0], armR: [-50, 0, -10], foreR: [-96, 0, 0], y: -0.08 },
  crossR: { ...STAND, hips: [14, 40, 0], spine: [14, 42, 0], head: [-12, -70, 0], armR: [-94, 0, -4], foreR: [0, 0, 0], armL: [-20, 0, 18], foreL: [-122, 0, 0], legL: [-48, 0, 6], shinL: [52, 0, 0], legR: [36, 0, -8], shinR: [10, 0, 0], y: -0.16 },
  crossRBack: { ...STAND, hips: [0, -36, 0], spine: [-4, -40, 0], head: [2, 66, 0], armR: [36, 0, -26], foreR: [-124, 0, 0], armL: [-62, 0, 12], foreL: [-80, 0, 0], y: -0.1 },
  hookL: { ...STAND, hips: [10, 58, 0], spine: [8, 56, -8], head: [-6, -84, 0], armL: [-60, 0, 84], foreL: [-72, 0, 0], armR: [-20, 0, -18], foreR: [-120, 0, 0], y: -0.14 },
  upperR: { hips: [-6, 34, 0], spine: [-20, 34, 0], head: [-20, -50, 0], armR: [-158, 0, -8], foreR: [-26, 0, 0], armL: [10, 0, 26], foreL: [-90, 0, 0], legL: [-16, 0, 8], shinL: [10, 0, 0], legR: [18, 0, -8], shinR: [6, 0, 0], footR: [24, 0, 0], y: 0.04 },
  upperBack: { ...STAND, hips: [28, -30, 0], spine: [26, -36, 0], head: [-24, 54, 0], armR: [30, 0, -18], foreR: [-70, 0, 0], armL: [-60, 0, 12], foreL: [-90, 0, 0], legL: [-66, 0, 8], shinL: [84, 0, 0], legR: [-14, 0, -8], shinR: [64, 0, 0], y: -0.32 },
  hammer: { ...STAND, hips: [34, 0, 0], spine: [44, 0, 0], head: [-30, 0, 0], armL: [-62, 0, -8], foreL: [-12, 0, 0], armR: [-62, 0, 8], foreR: [-12, 0, 0], legL: [-70, 0, 10], shinL: [62, 0, 0], legR: [10, 0, -10], shinR: [36, 0, 0], y: -0.26 },
  hammerBack: { hips: [-12, 0, 0], spine: [-30, 0, 0], head: [-4, 0, 0], armL: [-196, 0, -8], foreL: [-44, 0, 0], armR: [-196, 0, 8], foreR: [-44, 0, 0], legL: [-30, 0, 8], shinL: [26, 0, 0], legR: [16, 0, -8], shinR: [18, 0, 0], y: 0.02 },
  drag: { ...STAND, hips: [-8, -44, 0], spine: [-14, -40, 0], head: [2, 70, 0], armR: [10, 0, -34], foreR: [-116, 0, 0], armL: [-74, 0, 26], foreL: [-30, 0, 0], y: -0.14 },

  // 유화: 발차기
  frontKick: { hips: [-14, 24, 0], spine: [6, -10, 0], head: [8, -14, 0], armL: [-30, 0, 44], foreL: [-60, 0, 0], armR: [20, 0, -50], foreR: [-50, 0, 0], legR: [-88, 0, 0], shinR: [2, 0, 0], footR: [28, 0, 0], legL: [14, 0, 4], shinL: [10, 0, 0], footL: [-8, 0, 0] },
  kneeUp: { hips: [-4, 10, 0], spine: [8, 0, 0], head: [-2, -8, 0], armL: [-40, 0, 30], foreL: [-80, 0, 0], armR: [-20, 0, -34], foreR: [-80, 0, 0], legR: [-96, 0, 0], shinR: [112, 0, 0], legL: [4, 0, 4], shinL: [12, 0, 0] },
  roundR: { hips: [-6, 72, 18], spine: [6, -30, -10], head: [0, -44, 0], armL: [-10, 0, 70], foreL: [-40, 0, 0], armR: [30, 0, -66], foreR: [-40, 0, 0], legR: [-58, 0, -62], shinR: [4, 0, 0], footR: [30, 0, 0], legL: [6, 0, 10], shinL: [12, 0, 0] },
  roundL: { hips: [-6, -72, -18], spine: [6, 30, 10], head: [0, 44, 0], armR: [-10, 0, -70], foreR: [-40, 0, 0], armL: [30, 0, 66], foreL: [-40, 0, 0], legL: [-58, 0, 62], shinL: [4, 0, 0], footL: [30, 0, 0], legR: [6, 0, -10], shinR: [12, 0, 0] },
  sideKick: { hips: [0, 90, 34], spine: [0, -24, -26], head: [0, -62, 0], armL: [0, 0, 60], foreL: [-60, 0, 0], armR: [0, 0, -40], foreR: [-80, 0, 0], legR: [-4, 0, -112], shinR: [0, 0, 0], legL: [0, 0, -30], shinL: [10, 0, 0], y: -0.04 },
  axe: { hips: [16, 10, 0], spine: [26, 0, 0], head: [-20, 0, 0], armL: [-10, 0, 66], foreL: [-30, 0, 0], armR: [-10, 0, -66], foreR: [-30, 0, 0], legR: [-62, 0, 0], shinR: [0, 0, 0], footR: [-10, 0, 0], legL: [-16, 0, 4], shinL: [40, 0, 0], y: -0.12 },
  axeBack: { hips: [-16, 0, 0], spine: [-4, 0, 0], head: [8, 0, 0], armL: [-20, 0, 60], foreL: [-40, 0, 0], armR: [-20, 0, -60], foreR: [-40, 0, 0], legR: [-168, 0, 0], shinR: [4, 0, 0], footR: [20, 0, 0], legL: [14, 0, 4], shinL: [6, 0, 0], y: 0.03 },
  flipKick: { hips: [-52, 0, 0], spine: [-24, 0, 0], head: [-12, 0, 0], armL: [30, 0, 62], foreL: [-10, 0, 0], armR: [30, 0, -62], foreR: [-10, 0, 0], legR: [-104, 0, 0], shinR: [0, 0, 0], footR: [40, 0, 0], legL: [-20, 0, 4], shinL: [30, 0, 0], y: 0.12 },
  hookBack: { hips: [4, -60, -12], spine: [10, 30, 6], head: [0, 36, 0], armL: [-60, 0, 40], foreL: [-60, 0, 0], armR: [-20, 0, -50], foreR: [-60, 0, 0], legR: [-64, 0, 24], shinR: [52, 0, 0], legL: [-6, 0, 4], shinL: [24, 0, 0], y: -0.05 },
} satisfies Record<string, Pose>;
export type PoseName = keyof typeof POSES;

export interface MoveAnimation {
  /** 예비 동작 → 판정마다의 타격 자세. */
  readonly wind: PoseName;
  readonly hits: readonly PoseName[];
  /** 타격 동안 몸을 돌리는 횟수. */
  readonly spin?: number;
}

export const MOVE_ANIMATIONS: Readonly<Record<string, MoveAnimation>> = {
  g_l1: { wind: 'jabLBack', hits: ['jabL'] },
  g_l2: { wind: 'crossRBack', hits: ['crossR'] },
  g_l3: { wind: 'jabLBack', hits: ['jabL', 'crossR'] },
  g_l4: { wind: 'crossRBack', hits: ['hookL'] },
  g_neutral: { wind: 'hammerBack', hits: ['hammer'] },
  g_push: { wind: 'crossRBack', hits: ['crossR'] },
  g_pull: { wind: 'push', hits: ['drag'] },
  g_launch: { wind: 'upperBack', hits: ['upperR'] },
  g_a1: { wind: 'jabLBack', hits: ['jabL'] },
  g_a2: { wind: 'crossRBack', hits: ['crossR', 'hookL'] },
  g_a3: { wind: 'hammerBack', hits: ['hammer'] },
  g_shot: { wind: 'aimBack', hits: ['aim'] },
  g_skill1: { wind: 'crossRBack', hits: ['crossR', 'jabL', 'crossR'] },
  g_skill2: { wind: 'pushBack', hits: ['push'] },
  g_ult: { wind: 'crossRBack', hits: ['crossR'] },
  y_l1: { wind: 'kneeUp', hits: ['frontKick'] },
  y_l2: { wind: 'hookBack', hits: ['roundR', 'roundL'] },
  y_l3: { wind: 'kneeUp', hits: ['sideKick'] },
  y_l4: { wind: 'hookBack', hits: ['roundR', 'roundL', 'roundR'], spin: 1 },
  y_neutral: { wind: 'axeBack', hits: ['axe'] },
  y_push: { wind: 'kneeUp', hits: ['sideKick'] },
  y_pull: { wind: 'frontKick', hits: ['hookBack'] },
  y_launch: { wind: 'crouch', hits: ['flipKick'] },
  y_a1: { wind: 'kneeUp', hits: ['frontKick'] },
  y_a2: { wind: 'hookBack', hits: ['roundR', 'roundL', 'roundR'], spin: 1 },
  y_a3: { wind: 'axeBack', hits: ['axe'] },
  y_shot: { wind: 'hookBack', hits: ['roundR'] },
  y_skill1: { wind: 'hookBack', hits: ['roundR', 'roundL', 'roundR', 'roundL', 'flipKick'], spin: 3 },
  y_skill2: { wind: 'hookBack', hits: ['roundR'], spin: 1 },
  y_ult: { wind: 'kneeUp', hits: ['sideKick'] },
  grab: { wind: 'pushBack', hits: ['grab', 'toss'] },
  cheolsan: { wind: 'hammerBack', hits: ['hammer'] },
  seolrin: { wind: 'aimBack', hits: ['aim'] },
};

/** 필살기 컷신에서 번갈아 쓰는 타격 자세와 마지막 한 방. */
export const ULT_POSES: Readonly<Record<string, { flurry: readonly PoseName[]; wind: PoseName; last: PoseName }>> = {
  gangrim: { flurry: ['jabL', 'crossR', 'hookL', 'crossR'], wind: 'crossRBack', last: 'crossR' },
  yuhwa: { flurry: ['roundR', 'roundL', 'frontKick', 'sideKick'], wind: 'axeBack', last: 'axe' },
};
