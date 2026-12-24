import type { BoneName } from './fighterModel';

/** 발 놓을 자리: [좌우, 앞뒤, 뒤꿈치 들기] (m). 적으면 무릎과 발목이 알아서 꺾여 발이 바닥에 붙는다. */
export type Foot = readonly [number, number, number?];

/**
 * 자세 모음. 숫자는 각 뼈의 회전(도) [앞뒤, 좌우 비틀기, 옆으로 기울기].
 * 팔다리는 x가 음수면 앞으로 올라가고, 무릎은 x가 양수, 팔꿈치는 x가 음수면 접힌다.
 * y 골반 높이 이동, footL/footR 자리(stepL·stepR)를 적은 다리는 바닥을 딛고, 안 적은 다리는 각도대로 움직인다.
 * tip 때리는 부위(주먹·팔꿈치·무릎·발). 이 부위가 상대 겉면에 닿도록 몸을 앞뒤로 맞춘다.
 */
export type Pose = Partial<Record<BoneName, readonly [number, number, number]>> & {
  y?: number; stepL?: Foot; stepR?: Foot; tip?: BoneName;
};

const STAND = { stepL: [0.2, 0.2], stepR: [-0.21, -0.22, 0.05], y: -0.11 } as const;
/** 앞발을 들어 내딛는 순간 / 내디딘 뒤 뒷발로 미는 순간 / 깊게 내디딤. */
const STEP = { stepL: [0.14, 0.3, 0.1], stepR: [-0.16, -0.18, 0.02], y: -0.1 } as const;
const PLANT = { stepL: [0.17, 0.38], stepR: [-0.2, -0.38, 0.13], y: -0.2 } as const;
const DEEP = { stepL: [0.18, 0.5], stepR: [-0.22, -0.46, 0.17], y: -0.32 } as const;

/** 유화가 발차기할 때 균형을 잡는 팔. */
const ARMS_R = { armL: [-48, 0, 40], foreL: [-92, 0, 0], handL: [-24, 0, 0], armR: [26, 0, -52], foreR: [-58, 0, 0], handR: [24, 0, 0] } as const;
const ARMS_L = { armR: [-48, 0, -40], foreR: [-92, 0, 0], handR: [-24, 0, 0], armL: [26, 0, 52], foreL: [-58, 0, 0], handL: [24, 0, 0] } as const;

export const POSES = {
  // ── 기본 ──
  idle: { ...STAND, hips: [5, -20, 0], spine: [8, 3, 0], chest: [8, 4, 0], neck: [-6, 6, 0], head: [-10, 7, 0], armL: [-54, 0, 14], foreL: [-94, 0, 0], handL: [-10, 0, 0], armR: [-30, 0, -20], foreR: [-116, 0, 0], handR: [-10, 0, 0] },
  idleDance: { stepL: [0.05, 0.26, 0.12], stepR: [-0.1, -0.1], y: -0.06, hips: [2, -30, 5], spine: [2, 8, -8], chest: [-4, 8, -4], neck: [2, 8, 4], head: [-2, 10, 6], armL: [-66, 0, 34], foreL: [-54, 0, 0], handL: [34, 0, 0], armR: [22, 0, -48], foreR: [-56, 0, 0], handR: [38, 0, 0] },
  guard: { ...STAND, y: -0.16, hips: [12, 0, 0], spine: [12, 0, 0], chest: [14, 0, 0], neck: [4, 0, 0], head: [4, 0, 0], armL: [-100, 0, -14], foreL: [-108, 0, 0], armR: [-100, 0, 14], foreR: [-108, 0, 0] },
  charge: { stepL: [0.3, 0.06], stepR: [-0.3, -0.02], y: -0.17, hips: [2, 0, 0], spine: [-8, 0, 0], chest: [-12, 0, 0], neck: [-6, 0, 0], head: [-8, 0, 0], armL: [-14, 0, 40], foreL: [-96, 0, 0], handL: [-20, 0, 0], armR: [-14, 0, -40], foreR: [-96, 0, 0], handR: [-20, 0, 0] },
  roar: { stepL: [0.3, 0.1], stepR: [-0.3, -0.1], y: -0.12, hips: [-4, 0, 0], spine: [-14, 0, 0], chest: [-20, 0, 0], neck: [-12, 0, 0], head: [-18, 0, 0], armL: [14, 0, 76], foreL: [-62, 0, 0], handL: [-30, 0, 0], armR: [14, 0, -76], foreR: [-62, 0, 0], handR: [-30, 0, 0] },
  dash: { hips: [56, 0, 0], spine: [6, 0, 0], chest: [4, 0, 0], neck: [-20, 0, 0], head: [-26, 0, 0], armL: [54, 0, 18], foreL: [-34, 0, 0], armR: [54, 0, -18], foreR: [-34, 0, 0], legL: [-58, 0, 3], shinL: [96, 0, 0], footL: [30, 0, 0], legR: [26, 0, -3], shinR: [24, 0, 0], footR: [40, 0, 0], y: -0.12 },
  // 방향 대시: 낮게 미끄러지듯. 옆으로 갈 때는 몸을 그쪽으로 눕힌다(animator에서 기울인다)
  slip: { hips: [22, 0, 0], spine: [14, 0, 0], chest: [12, 0, 0], neck: [-14, 0, 0], head: [-18, 0, 0], armL: [-34, 0, 36], foreL: [-100, 0, 0], armR: [-20, 0, -40], foreR: [-108, 0, 0], legL: [-78, 0, 12], shinL: [92, 0, 0], footL: [0, 0, 0], legR: [8, 0, -14], shinR: [62, 0, 0], footR: [24, 0, 0], y: -0.22 },
  crouch: { stepL: [0.17, 0.22], stepR: [-0.18, -0.24, 0.12], y: -0.4, hips: [30, 0, 0], spine: [14, 0, 0], chest: [12, 0, 0], neck: [-16, 0, 0], head: [-20, 0, 0], armL: [26, 0, 22], foreL: [-74, 0, 0], armR: [26, 0, -22], foreR: [-74, 0, 0] },
  rise: { hips: [6, 0, 0], spine: [2, 0, 0], chest: [-4, 0, 0], head: [-8, 0, 0], armL: [-20, 0, 40], foreL: [-60, 0, 0], armR: [-20, 0, -40], foreR: [-60, 0, 0], legL: [-66, 0, 4], shinL: [92, 0, 0], footL: [26, 0, 0], legR: [4, 0, -4], shinR: [36, 0, 0], footR: [34, 0, 0] },
  fall: { hips: [8, 0, 0], spine: [6, 0, 0], chest: [4, 0, 0], head: [6, 0, 0], armL: [-30, 0, 72], foreL: [-44, 0, 0], armR: [-30, 0, -72], foreR: [-44, 0, 0], legL: [-40, 0, 8], shinL: [58, 0, 0], footL: [20, 0, 0], legR: [-8, 0, -8], shinR: [42, 0, 0], footR: [24, 0, 0] },
  flung: { hips: [-58, 0, 0], spine: [-14, 0, 0], chest: [-16, 0, 0], neck: [-14, 0, 0], head: [-18, 0, 0], armL: [-112, 0, 40], foreL: [-44, 0, 0], handL: [30, 0, 0], armR: [-96, 0, -46], foreR: [-56, 0, 0], handR: [30, 0, 0], legL: [-56, 0, 12], shinL: [56, 0, 0], legR: [-26, 0, -12], shinR: [74, 0, 0] },
  folded: { hips: [-20, 0, 0], spine: [30, 0, 0], chest: [30, 0, 0], neck: [20, 0, 0], head: [20, 0, 0], armL: [-84, 0, 12], foreL: [-30, 0, 0], armR: [-84, 0, -12], foreR: [-30, 0, 0], legL: [-84, 0, 8], shinL: [40, 0, 0], legR: [-70, 0, -8], shinR: [30, 0, 0] },
  lying: { hips: [-88, 0, 0], spine: [-4, 0, 0], head: [6, 20, 0], armL: [-14, 0, 58], foreL: [-34, 0, 0], armR: [-10, 0, -44], foreR: [-50, 0, 0], legL: [-8, 0, 12], shinL: [18, 0, 0], legR: [-34, 0, -8], shinR: [66, 0, 0], y: -0.82 },
  win: { stepL: [0.16, 0.06], stepR: [-0.16, -0.06], y: -0.05, spine: [-4, -4, 0], chest: [-8, -6, 0], neck: [-4, 4, 0], head: [-6, 6, 0], armL: [6, 0, 20], foreL: [-44, 0, 0], armR: [-166, 0, -14], foreR: [-22, 0, 0], handR: [-10, 0, 0] },
  winDance: { stepR: [-0.03, 0], y: -0.05, hips: [0, 30, 4], spine: [-4, -8, 4], chest: [-4, -6, 6], neck: [-2, -8, -4], head: [-2, -12, -4], armL: [-150, 0, 40], foreL: [-44, 0, 0], handL: [30, 0, 0], armR: [26, 0, -58], foreR: [-48, 0, 0], handR: [36, 0, 0], legL: [-78, 0, 8], shinL: [108, 0, 0], footL: [36, 0, 0] },

  // ── 등장·승리·각성 (기체마다 다르다) ──
  /** 강림: 한쪽 무릎을 꿇고 주먹을 땅에 댄 채 깨어난다 → 두 주먹을 맞부딪친다 → 주먹을 앞으로 겨눈다. */
  kneel: { stepL: [0.2, 0.34], stepR: [-0.16, -0.36, 0.2], y: -0.5, hips: [28, 0, 0], spine: [20, 0, 0], chest: [16, 0, 0], neck: [12, 0, 0], head: [16, 0, 0], armL: [-34, 0, 14], foreL: [-62, 0, 0], armR: [-62, 0, -10], foreR: [-18, 0, 0], handR: [10, 0, 0] },
  fists: { stepL: [0.27, 0.06], stepR: [-0.27, -0.04], y: -0.12, spine: [2, 0, 0], chest: [-6, 0, 0], neck: [4, 0, 0], head: [8, 0, 0], armL: [-48, 0, 46], foreL: [-78, 0, -62], armR: [-48, 0, -46], foreR: [-78, 0, 62] },
  point: { stepL: [0.18, 0.34], stepR: [-0.22, -0.3, 0.06], y: -0.17, hips: [6, 34, 0], spine: [2, 12, 0], chest: [0, 18, 0], neck: [-2, -26, 0], head: [-4, -34, 0], armR: [0, 26, -96], foreR: [-8, 0, 0], armL: [20, 0, 24], foreL: [-118, 0, 0] },
  /** 유화: 두 팔을 감싸 웅크렸다가 → 한 발로 서서 활짝 편다 → 치맛자락을 잡듯 인사한다. */
  bud: { stepL: [0.05, 0.1, 0.08], stepR: [-0.07, -0.12, 0.14], y: -0.3, hips: [16, 0, 0], spine: [20, 0, 0], chest: [20, 0, 0], neck: [14, 0, 0], head: [18, 0, 0], armL: [-66, 0, -26], foreL: [-96, 0, -30], armR: [-66, 0, 26], foreR: [-96, 0, 30] },
  bloom: { stepL: [0.02, 0, 0.12], y: 0.0, hips: [-6, 0, 4], spine: [-10, 0, 0], chest: [-16, 0, 0], neck: [-8, 0, 0], head: [-12, 0, 0], armL: [-20, 0, 132], foreL: [-24, 0, 0], handL: [30, 0, 0], armR: [-20, 0, -132], foreR: [-24, 0, 0], handR: [30, 0, 0], legR: [-64, 0, -34], shinR: [112, 0, 0], footR: [40, 0, 0] },
  curtsy: { stepL: [0.1, 0.16], stepR: [-0.16, -0.26, 0.16], y: -0.26, hips: [14, 14, 0], spine: [12, 4, -4], chest: [10, 6, -4], neck: [8, -8, 6], head: [10, -12, 8], armL: [-14, 0, 62], foreL: [-26, 0, 0], handL: [32, 0, 0], armR: [-60, 0, 10], foreR: [-92, 0, 34], handR: [20, 0, 0] },
  /** 유화의 기력 충전: 가슴 앞에 두 손을 모은다. */
  gather: { stepL: [0.06, 0.08, 0.1], stepR: [-0.08, -0.08, 0.06], y: -0.1, spine: [-4, 0, 0], chest: [-8, 0, 0], neck: [6, 0, 0], head: [10, 0, 0], armL: [-52, 0, 30], foreL: [-104, 0, -48], armR: [-52, 0, -30], foreR: [-104, 0, 48] },

  // ── 맞은 자리마다 다르게 꺾인다 ──
  hurtFace: { ...STAND, stepL: [0.16, 0.14, 0.05], stepR: [-0.18, -0.34], y: -0.14, hips: [-8, 6, 0], spine: [-12, 4, 0], chest: [-18, 8, 0], neck: [-26, 4, 0], head: [-30, 6, 0], armL: [-30, 0, 46], foreL: [-62, 0, 0], handL: [26, 0, 0], armR: [4, 0, -44], foreR: [-58, 0, 0], handR: [26, 0, 0] },
  /** 얼굴이 자기 왼쪽/오른쪽으로 돌아간다. */
  hurtJawL: { ...STAND, stepR: [-0.2, -0.28], y: -0.14, hips: [-2, 16, -4], spine: [-4, 14, -8], chest: [-6, 24, -12], neck: [-4, 28, -14], head: [-8, 34, -18], armL: [10, 0, 44], foreL: [-54, 0, 0], armR: [-52, 0, -30], foreR: [-48, 0, 0], handR: [30, 0, 0] },
  hurtJawR: { ...STAND, stepL: [0.2, 0.06], y: -0.14, hips: [-2, -20, 4], spine: [-4, -14, 8], chest: [-6, -24, 12], neck: [-4, -28, 14], head: [-8, -34, 18], armR: [10, 0, -44], foreR: [-54, 0, 0], armL: [-52, 0, 30], foreL: [-48, 0, 0], handL: [30, 0, 0] },
  hurtGut: { stepL: [0.16, 0.08], stepR: [-0.18, -0.24, 0.08], y: -0.26, hips: [-6, 0, 0], spine: [34, 0, 0], chest: [34, 0, 0], neck: [10, 0, 0], head: [-14, 0, 0], armL: [-58, 0, 10], foreL: [-84, 0, 0], armR: [-58, 0, -10], foreR: [-84, 0, 0] },
  hurtLeg: { stepL: [0.2, 0.0, 0.14], stepR: [-0.18, -0.26], y: -0.36, hips: [10, 10, 12], spine: [10, 0, -8], chest: [8, 0, -10], neck: [6, 0, 0], head: [10, 0, 6], armL: [-20, 0, 50], foreL: [-50, 0, 0], armR: [-44, 0, -56], foreR: [-40, 0, 0] },
  hurtFlankL: { ...STAND, y: -0.2, hips: [4, -10, -10], spine: [12, -8, 26], chest: [10, -10, 24], neck: [4, 6, -8], head: [-4, 8, -10], armL: [-14, 0, 6], foreL: [-104, 0, 0], armR: [-34, 0, -70], foreR: [-46, 0, 0] },
  hurtFlankR: { ...STAND, y: -0.2, hips: [4, 10, 10], spine: [12, 8, -26], chest: [10, 10, -24], neck: [4, -6, 8], head: [-4, -8, 10], armR: [-14, 0, -6], foreR: [-104, 0, 0], armL: [-34, 0, 70], foreL: [-46, 0, 0] },
  hurtCrown: { stepL: [0.2, 0.18], stepR: [-0.2, -0.16, 0.08], y: -0.42, hips: [28, 0, 0], spine: [24, 0, 0], chest: [24, 0, 0], neck: [24, 0, 0], head: [22, 0, 0], armL: [-20, 0, 34], foreL: [-24, 0, 0], armR: [-10, 0, -38], foreR: [-24, 0, 0] },
  dizzy: { ...STAND, y: -0.18, hips: [10, 0, 6], spine: [18, 0, 8], chest: [18, 0, 6], neck: [16, 0, 8], head: [18, 0, 10], armL: [-34, 0, 8], foreL: [-20, 0, 0], armR: [-34, 0, -6], foreR: [-20, 0, 0] },

  // ── 잡기와 원거리 ──
  grab: { ...PLANT, tip: 'handR', hips: [14, 0, 0], spine: [10, 0, 0], chest: [8, 0, 0], neck: [-10, 0, 0], head: [-12, 0, 0], armL: [-108, 0, 10], foreL: [-34, 0, 0], handL: [-30, 0, 0], armR: [-108, 0, -10], foreR: [-34, 0, 0], handR: [-30, 0, 0] },
  toss: { ...DEEP, hips: [20, 50, 0], spine: [12, 24, 0], chest: [14, 34, 0], neck: [-8, -22, 0], head: [-10, -26, 0], armL: [-60, 0, 34], foreL: [-40, 0, 0], armR: [0, -10, -96], foreR: [-28, 0, 0], handR: [24, 0, 0] },
  aim: { ...PLANT, hips: [4, 26, 0], spine: [2, 16, 0], chest: [2, 28, 0], neck: [-2, -30, 0], head: [-4, -38, 0], armL: [14, 0, 26], foreL: [-112, 0, 0], armR: [0, 20, -96], foreR: [-14, 0, 0], handR: [-24, 0, 0] },
  aimBack: { ...STEP, hips: [0, -26, 0], spine: [-4, -12, 0], chest: [-6, -20, 0], neck: [0, 24, 0], head: [0, 30, 0], armL: [-82, 0, 8], foreL: [-36, 0, 0], armR: [38, 0, -32], foreR: [-130, 0, 0], handR: [-20, 0, 0] },
  push: { ...DEEP, hips: [18, 0, 0], spine: [12, 0, 0], chest: [6, 0, 0], neck: [-14, 0, 0], head: [-16, 0, 0], armL: [-112, 0, -4], foreL: [-18, 0, 0], handL: [-52, 0, 0], armR: [-112, 0, 4], foreR: [-18, 0, 0], handR: [-52, 0, 0] },
  pushBack: { stepL: [0.2, 0.2], stepR: [-0.2, -0.3], y: -0.3, hips: [8, 34, 0], spine: [2, 16, 0], chest: [2, 28, 0], neck: [0, -30, 0], head: [-2, -38, 0], armL: [-34, 0, 10], foreL: [-118, 0, 0], handL: [-40, 0, 0], armR: [22, 0, -22], foreR: [-126, 0, 0], handR: [-40, 0, 0] },

  // ── 강림: 권투. 접었다가 허리와 가슴이 먼저 돌고 주먹이 따라 나온다 ──
  jabLBack: { ...STEP, hips: [2, 18, 0], spine: [2, 12, 0], chest: [0, 20, 0], neck: [0, -20, 0], head: [-2, -26, 0], armL: [34, 0, 28], foreL: [-136, 0, 0], handL: [-20, 0, 0], armR: [-70, 0, -10], foreR: [-116, 0, 0] },
  jabL: { ...PLANT, tip: 'handL', hips: [12, -18, 0], spine: [8, -10, 0], chest: [4, -16, 0], neck: [-10, 18, 0], head: [-10, 24, 0], armL: [0, -46, 118], foreL: [-22, 0, 0], handL: [10, 0, 0], armR: [-44, 0, -16], foreR: [-136, 0, 0] },
  crossRBack: { ...STEP, hips: [4, -34, 0], spine: [0, -14, 0], chest: [-2, -26, 0], neck: [0, 30, 0], head: [-2, 38, 0], armR: [40, 0, -34], foreR: [-138, 0, 0], handR: [-24, 0, 0], armL: [-86, 0, 12], foreL: [-82, 0, 0] },
  crossR: { ...PLANT, tip: 'handR', hips: [14, 32, 0], spine: [8, 14, 0], chest: [4, 24, 0], neck: [-10, -28, 0], head: [-10, -38, 0], armR: [0, 20, -120], foreR: [-20, 0, 0], handR: [10, 0, 0], armL: [-40, 0, 20], foreL: [-138, 0, 0] },
  hookLBack: { ...STEP, hips: [10, 34, 0], spine: [6, 18, -6], chest: [4, 28, -8], neck: [-4, -32, 4], head: [-6, -42, 6], armL: [16, 0, 58], foreL: [-104, 0, 0], armR: [-66, 0, -10], foreR: [-126, 0, 0] },
  hookL: { ...PLANT, tip: 'handL', hips: [8, -26, 0], spine: [6, -14, 8], chest: [2, -20, 10], neck: [-6, 24, -6], head: [-8, 30, -6], armL: [0, -34, 98], foreL: [-72, 0, 0], handL: [14, 0, 0], armR: [-46, 0, -16], foreR: [-134, 0, 0] },
  overR: { ...DEEP, tip: 'handR', hips: [24, 34, 0], spine: [14, 14, 0], chest: [12, 24, 0], neck: [-16, -28, 0], head: [-18, -38, 0], armR: [0, 22, -138], foreR: [-48, 0, 0], handR: [20, 0, 0], armL: [-10, 0, 30], foreL: [-128, 0, 0] },
  smashBack: { stepL: [0.16, 0.34, 0.1], stepR: [-0.2, -0.3], y: -0.38, hips: [16, -48, 0], spine: [8, -22, 0], chest: [6, -34, 0], neck: [-8, 40, 0], head: [-12, 52, 0], armR: [52, 0, -40], foreR: [-142, 0, 0], handR: [-30, 0, 0], armL: [-92, 0, 10], foreL: [-54, 0, 0], handL: [-20, 0, 0] },
  smash: { ...DEEP, tip: 'handR', hips: [22, 38, 0], spine: [10, 18, 0], chest: [6, 28, 0], neck: [-14, -34, 0], head: [-14, -44, 0], armR: [0, 8, -116], foreR: [-14, 0, 0], handR: [14, 0, 0], armL: [30, 0, 34], foreL: [-120, 0, 0] },
  elbowR: { ...DEEP, tip: 'foreR', hips: [18, 38, 0], spine: [10, 18, 0], chest: [6, 28, 0], neck: [-14, -34, 0], head: [-12, -44, 0], armR: [0, 10, -112], foreR: [-142, 0, 0], handR: [-20, 0, 0], armL: [-60, 0, 10], foreL: [-128, 0, 0] },
  bodyL: { ...PLANT, y: -0.3, tip: 'handL', hips: [18, -20, 0], spine: [14, -12, 8], chest: [10, -18, 8], neck: [-16, 24, -4], head: [-20, 30, -4], armL: [0, -36, 82], foreL: [-52, 0, 0], armR: [-56, 0, -14], foreR: [-134, 0, 0] },
  bodyR: { ...PLANT, y: -0.3, tip: 'handR', hips: [18, 28, 0], spine: [14, 14, -8], chest: [10, 20, -8], neck: [-16, -30, 4], head: [-20, -38, 4], armR: [0, 28, -82], foreR: [-52, 0, 0], armL: [-56, 0, 14], foreL: [-134, 0, 0] },
  backfistWind: { ...STEP, y: -0.2, hips: [8, 30, 0], spine: [8, 16, 0], chest: [8, 26, 0], neck: [-4, -20, 0], head: [-6, -30, 0], armL: [-70, 40, 20], foreL: [-128, 0, 0], armR: [-40, 0, -20], foreR: [-120, 0, 0] },
  backfist: { ...PLANT, tip: 'handL', hips: [4, -34, 0], spine: [0, -16, 6], chest: [-4, -26, 6], neck: [-2, 30, -4], head: [-4, 40, -4], armL: [0, 0, 88], foreL: [-22, 0, 0], handL: [-16, 0, 0], armR: [20, 0, -40], foreR: [-112, 0, 0] },
  sweepWind: { stepL: [0.16, 0.14], stepR: [-0.2, -0.24], y: -0.44, hips: [26, -40, 0], spine: [16, -14, 0], chest: [14, -20, 0], neck: [-14, 30, 0], head: [-18, 38, 0], armL: [-50, 0, 40], foreL: [-60, 0, 0], armR: [20, 0, -40], foreR: [-70, 0, 0] },
  sweepR: { stepL: [0.06, 0.02, 0.1], y: -0.5, tip: 'footR', hips: [12, 56, -10], spine: [16, -8, -6], chest: [14, -14, -6], neck: [-14, -14, 0], head: [-18, -20, 0], legR: [-50, 0, -50], shinR: [16, 0, 0], footR: [10, 0, 0], armL: [-20, 0, 66], foreL: [-50, 0, 0], armR: [34, 0, -50], foreR: [-46, 0, 0], handR: [40, 0, 0] },
  upperBack: { stepL: [0.17, 0.3], stepR: [-0.18, -0.2, 0.06], y: -0.42, hips: [30, -28, 0], spine: [14, -14, -6], chest: [12, -24, -8], neck: [-14, 26, 0], head: [-18, 36, 0], armR: [22, 0, -22], foreR: [-84, 0, 0], handR: [-20, 0, 0], armL: [-76, 0, 12], foreL: [-108, 0, 0] },
  upperR: { stepL: [0.15, 0.26], stepR: [-0.12, -0.12, 0.2], y: -0.02, tip: 'handR', hips: [-6, 26, 0], spine: [-10, 12, 0], chest: [-14, 18, 0], neck: [-8, -22, 0], head: [-14, -30, 0], armR: [-112, 0, -46], foreR: [-66, 0, 0], handR: [-16, 0, 0], armL: [16, 0, 28], foreL: [-118, 0, 0] },
  hammerBack: { stepL: [0.16, 0.24, 0.1], stepR: [-0.17, -0.2], y: -0.04, hips: [-10, 0, 0], spine: [-14, 0, 0], chest: [-22, 0, 0], neck: [2, 0, 0], head: [4, 0, 0], armL: [-176, 0, -10], foreL: [-86, 0, 0], handL: [-20, 0, 0], armR: [-176, 0, 10], foreR: [-86, 0, 0], handR: [-20, 0, 0] },
  hammer: { ...DEEP, tip: 'handR', hips: [28, 0, 0], spine: [22, 0, 0], chest: [22, 0, 0], neck: [-18, 0, 0], head: [-22, 0, 0], armL: [-116, 0, -8], foreL: [-26, 0, 0], handL: [24, 0, 0], armR: [-116, 0, 8], foreR: [-26, 0, 0], handR: [24, 0, 0] },
  groundPunch: { stepL: [0.24, 0.44], stepR: [-0.24, -0.3, 0.2], y: -0.56, tip: 'handR', hips: [34, 22, 0], spine: [18, 8, 0], chest: [16, 12, 0], neck: [-24, -18, 0], head: [-30, -20, 0], armR: [-92, 0, -14], foreR: [-16, 0, 0], handR: [10, 0, 0], armL: [56, 0, 52], foreL: [-46, 0, 0], handL: [-20, 0, 0] },
  drag: { stepL: [0.17, 0.26], stepR: [-0.2, -0.34], y: -0.24, hips: [-6, -40, 0], spine: [-6, -18, 0], chest: [-8, -28, 0], neck: [2, 34, 0], head: [2, 44, 0], armR: [22, 0, -36], foreR: [-124, 0, 0], handR: [-40, 0, 0], armL: [-86, 0, 24], foreL: [-52, 0, 0] },

  // ── 유화: 발차기. 무릎을 먼저 접어 올린 뒤 펴고, 딛는 다리와 허리가 함께 돈다 ──
  kneeUp: { ...ARMS_R, stepL: [0.03, 0.06, 0.03], y: -0.08, hips: [-4, 14, -4], spine: [6, -4, 0], chest: [10, -8, 2], neck: [-2, -4, 0], head: [-6, -6, 0], legR: [-112, 0, -4], shinR: [132, 0, 0], footR: [18, 0, 0] },
  frontKick: { ...ARMS_R, tip: 'footR', stepL: [0.03, 0.1, 0.06], y: -0.05, hips: [-14, 26, -4], spine: [8, -8, 0], chest: [12, -14, 2], neck: [-2, -8, 0], head: [-6, -8, 0], legR: [-98, 0, -6], shinR: [16, 0, 0], footR: [4, 0, 0] },
  roundChR: { ...ARMS_L, stepL: [0.04, 0.05], y: -0.12, hips: [0, 14, -14], spine: [6, 6, 4], chest: [4, 10, 6], neck: [-2, -14, 2], head: [-4, -18, 2], legR: [-46, 0, -62], shinR: [124, 0, 0], footR: [34, 0, 0] },
  roundR: { ...ARMS_R, tip: 'footR', stepL: [0.04, 0.05, 0.05], y: -0.05, hips: [0, 66, -34], spine: [8, -14, -4], chest: [8, -20, 4], neck: [-2, -14, 10], head: [-4, -20, 12], legR: [-14, 0, -92], shinR: [24, 0, 0], footR: [36, 0, 0] },
  roundChL: { ...ARMS_R, stepR: [-0.04, 0.05], y: -0.12, hips: [0, -14, 14], spine: [6, -6, -4], chest: [4, -10, -6], neck: [-2, 14, -2], head: [-4, 18, -2], legL: [-46, 0, 62], shinL: [124, 0, 0], footL: [34, 0, 0] },
  roundL: { ...ARMS_L, tip: 'footL', stepR: [-0.04, 0.05, 0.05], y: -0.05, hips: [0, -66, 34], spine: [8, 14, 4], chest: [8, 20, -4], neck: [-2, 14, -10], head: [-4, 20, -12], legL: [-14, 0, 92], shinL: [24, 0, 0], footL: [36, 0, 0] },
  lowR: { ...ARMS_R, tip: 'footR', stepL: [0.05, 0.06], y: -0.16, hips: [6, 56, -8], spine: [12, -12, -6], chest: [10, -18, -2], neck: [-6, -14, 4], head: [-8, -18, 4], legR: [-26, 0, -34], shinR: [22, 0, 0], footR: [30, 0, 0] },
  lowL: { ...ARMS_L, tip: 'footL', stepR: [-0.05, 0.06], y: -0.16, hips: [6, -56, 8], spine: [12, 12, 6], chest: [10, 18, 2], neck: [-6, 14, -4], head: [-8, 18, -4], legL: [-26, 0, 34], shinL: [22, 0, 0], footL: [30, 0, 0] },
  sideCh: { ...ARMS_R, stepL: [0.02, 0.04], y: -0.14, hips: [6, 52, -10], spine: [10, -12, 0], chest: [8, -18, 4], neck: [-4, -10, 4], head: [-6, -14, 4], legR: [-104, 0, -22], shinR: [134, 0, 0], footR: [-10, 0, 0] },
  sideKick: { ...ARMS_R, tip: 'footR', stepL: [0.02, 0.08, 0.05], y: -0.08, hips: [0, 82, -34], spine: [4, -14, 4], chest: [4, -20, 12], neck: [0, -18, 14], head: [-2, -24, 16], legR: [-8, 0, -66], shinR: [12, 0, 0], footR: [-14, 0, 0] },
  knee: { tip: 'shinR', stepL: [0.03, 0.12, 0.14], y: -0.02, hips: [-16, 20, 0], spine: [6, -6, 0], chest: [16, -10, 0], neck: [-2, -4, 0], head: [-6, -4, 0], legR: [-104, 0, -2], shinR: [130, 0, 0], footR: [40, 0, 0], armL: [-46, 0, 24], foreL: [-86, 0, 0], armR: [-40, 0, -24], foreR: [-90, 0, 0], handL: [20, 0, 0], handR: [20, 0, 0] },
  heelWind: { ...ARMS_L, stepR: [-0.04, 0.02], stepL: [0.1, -0.1, 0.12], y: -0.2, hips: [8, 34, 0], spine: [10, 14, 0], chest: [8, 22, 0], neck: [-4, -24, 0], head: [-6, -32, 0] },
  heelL: { ...ARMS_L, tip: 'footL', stepR: [-0.04, 0.04, 0.05], y: -0.05, hips: [4, -64, 34], spine: [6, 16, 4], chest: [6, 22, -6], neck: [0, 16, -10], head: [-2, 22, -12], legL: [12, 0, 88], shinL: [20, 0, 0], footL: [-6, 0, 0] },
  coil: { stepL: [0.12, 0.2], stepR: [-0.14, -0.14, 0.08], y: -0.46, hips: [30, -42, 0], spine: [14, -18, 0], chest: [12, -26, 0], neck: [-16, 34, 0], head: [-18, 44, 0], armL: [-60, 0, 26], foreL: [-104, 0, 0], armR: [44, 0, -30], foreR: [-70, 0, 0], handR: [30, 0, 0] },
  axeBack: { ...ARMS_R, stepL: [0.03, 0.02, 0.05], y: -0.05, hips: [-14, 6, 0], spine: [6, 0, 0], chest: [10, 0, 0], neck: [-2, 0, 0], head: [-4, 0, 0], legR: [-138, 0, -4], shinR: [34, 0, 0], footR: [0, 0, 0] },
  axe: { ...ARMS_L, tip: 'footR', stepL: [0.05, -0.02, 0.06], y: -0.2, hips: [8, 14, -4], spine: [18, 0, 0], chest: [18, 0, 0], neck: [-12, 0, 0], head: [-16, 0, 0], legR: [-88, 0, -4], shinR: [14, 0, 0], footR: [-8, 0, 0] },
  heelDrop: { ...ARMS_L, tip: 'footR', stepL: [0.08, -0.12, 0.14], y: -0.46, hips: [12, 14, -4], spine: [20, 0, 0], chest: [18, 0, 0], neck: [-18, 0, 0], head: [-20, 0, 0], legR: [-80, 0, -4], shinR: [12, 0, 0], footR: [-14, 0, 0] },
  /** 공중제비 때 몸을 만 자세 / 옆으로 재주넘을 때 팔다리를 편 자세. */
  tuck: { hips: [10, 0, 0], spine: [26, 0, 0], chest: [26, 0, 0], neck: [18, 0, 0], head: [16, 0, 0], armL: [-76, 0, 8], foreL: [-96, 0, 0], armR: [-76, 0, -8], foreR: [-96, 0, 0], legL: [-104, 0, 6], shinL: [122, 0, 0], footL: [30, 0, 0], legR: [-96, 0, -6], shinR: [116, 0, 0], footR: [30, 0, 0] },
  arch: { hips: [-6, 0, 0], spine: [-24, 0, 0], chest: [-26, 0, 0], neck: [-18, 0, 0], head: [-20, 0, 0], armL: [-172, 0, 12], foreL: [-14, 0, 0], armR: [-172, 0, -12], foreR: [-14, 0, 0], legL: [6, 0, 6], shinL: [46, 0, 0], footL: [36, 0, 0], legR: [-44, 0, -6], shinR: [30, 0, 0], footR: [36, 0, 0] },
  wheel: { chest: [-6, 0, 0], armL: [0, 0, 158], foreL: [-10, 0, 0], armR: [0, 0, -158], foreR: [-10, 0, 0], legL: [0, 0, 52], shinL: [14, 0, 0], footL: [36, 0, 0], legR: [0, 0, -52], shinR: [14, 0, 0], footR: [36, 0, 0] },
  flipKick: { tip: 'footR', y: 0.16, hips: [-46, 8, 0], spine: [-10, 0, 0], chest: [-12, 0, 0], neck: [4, 0, 0], head: [10, 0, 0], armL: [36, 0, 60], foreL: [-40, 0, 0], armR: [36, 0, -60], foreR: [-40, 0, 0], legR: [-84, 0, 0], shinR: [14, 0, 0], footR: [36, 0, 0], legL: [-22, 0, 4], shinL: [64, 0, 0], footL: [30, 0, 0] },
  hookBack: { ...ARMS_L, stepL: [0.05, 0.02], y: -0.16, hips: [10, -44, -8], spine: [12, 14, 4], chest: [10, 18, 4], neck: [-4, 8, 0], head: [-6, 12, 0], legR: [-70, 0, 10], shinR: [98, 0, 0], footR: [-16, 0, 0] },
} satisfies Record<string, Pose>;
export type PoseName = keyof typeof POSES;

export interface MoveAnimation {
  /** 예비 동작 → 판정마다의 타격 자세. */
  readonly wind: PoseName;
  readonly hits: readonly PoseName[];
  /** 두 번째 타격부터의 예비 동작. */
  readonly between?: readonly PoseName[];
  /** 타격까지 몸을 돌리는 횟수. */
  readonly spin?: number;
  /** 공중제비: 앞(+)·뒤(-)로 도는 바퀴 수와 뛰는 높이(m). after면 때린 뒤에 돈다. */
  readonly flip?: { readonly turns: number; readonly hop: number; readonly after?: number };
}

export const MOVE_ANIMATIONS: Readonly<Record<string, MoveAnimation>> = {
  g_l1: { wind: 'jabLBack', hits: ['jabL'] },
  g_l2: { wind: 'crossRBack', hits: ['crossR'] },
  g_l3: { wind: 'jabLBack', hits: ['jabL', 'crossR'], between: ['crossRBack'] },
  g_l4: { wind: 'hookLBack', hits: ['hookL'] },
  g_elbow: { wind: 'crossRBack', hits: ['elbowR'] },
  g_body: { wind: 'hookLBack', hits: ['bodyL', 'bodyR', 'bodyL'], between: ['crossRBack', 'hookLBack'] },
  g_spin: { wind: 'backfistWind', hits: ['backfist'], spin: 1 },
  g_sweep: { wind: 'sweepWind', hits: ['sweepR'], spin: 1 },
  g_charged: { wind: 'smashBack', hits: ['smash'] },
  g_dash: { wind: 'smashBack', hits: ['overR'] },
  g_step: { wind: 'hookLBack', hits: ['hookL'] },
  g_neutral: { wind: 'hammerBack', hits: ['hammer'], flip: { turns: 1, hop: 0.75 } },
  g_quake: { wind: 'smashBack', hits: ['groundPunch'], flip: { turns: 1, hop: 1.5 } },
  g_push: { wind: 'crossRBack', hits: ['smash'] },
  g_pull: { wind: 'push', hits: ['drag'] },
  g_launch: { wind: 'upperBack', hits: ['upperR'] },
  g_a1: { wind: 'jabLBack', hits: ['jabL'] },
  g_a2: { wind: 'crossRBack', hits: ['crossR', 'hookL'], between: ['hookLBack'] },
  g_a3: { wind: 'hammerBack', hits: ['hammer'], flip: { turns: 1, hop: 0 } },
  g_shot: { wind: 'aimBack', hits: ['aim'] },
  g_skill1: { wind: 'smashBack', hits: ['crossR', 'hookL', 'smash'], between: ['hookLBack', 'smashBack'] },
  g_skill2: { wind: 'smashBack', hits: ['groundPunch'], flip: { turns: 0, hop: 0.7 } },
  g_ult: { wind: 'smashBack', hits: ['smash'] },
  y_l1: { wind: 'kneeUp', hits: ['frontKick'] },
  y_l2: { wind: 'roundChR', hits: ['roundR', 'roundL'], between: ['roundChL'] },
  y_l3: { wind: 'sideCh', hits: ['sideKick'] },
  y_l4: { wind: 'roundChL', hits: ['roundL', 'roundR', 'heelL'], between: ['roundChR', 'heelWind'] },
  y_knee: { wind: 'crouch', hits: ['knee'] },
  y_low: { wind: 'roundChR', hits: ['lowR', 'lowL', 'roundR'], between: ['roundChL', 'roundChR'] },
  y_heel: { wind: 'heelWind', hits: ['heelL'], spin: 1 },
  y_sweep: { wind: 'sweepWind', hits: ['sweepR'], spin: 1 },
  y_charged: { wind: 'coil', hits: ['sideKick'] },
  y_dash: { wind: 'kneeUp', hits: ['knee'] },
  y_step: { wind: 'roundChL', hits: ['roundL'] },
  y_neutral: { wind: 'axeBack', hits: ['axe'], flip: { turns: 1, hop: 0.7 } },
  y_quake: { wind: 'axeBack', hits: ['heelDrop'], flip: { turns: 2, hop: 1.6 } },
  y_push: { wind: 'sideCh', hits: ['sideKick'] },
  y_pull: { wind: 'frontKick', hits: ['hookBack'] },
  y_launch: { wind: 'crouch', hits: ['flipKick'], flip: { turns: -1, hop: 0.9, after: 20 } },
  y_a1: { wind: 'kneeUp', hits: ['frontKick'] },
  y_a2: { wind: 'roundChR', hits: ['roundR', 'roundL', 'sideKick'], between: ['roundChL', 'sideCh'] },
  y_a3: { wind: 'axeBack', hits: ['axe'], flip: { turns: 1, hop: 0 } },
  y_shot: { wind: 'roundChR', hits: ['roundR'] },
  y_skill1: { wind: 'coil', hits: ['roundR', 'roundL', 'roundR', 'heelL', 'flipKick'], between: ['roundChL', 'roundChR', 'heelWind', 'crouch'], flip: { turns: -1, hop: 0.9, after: 18 } },
  y_skill2: { wind: 'heelWind', hits: ['roundR'], spin: 1 },
  y_ult: { wind: 'coil', hits: ['sideKick'] },
  grab: { wind: 'pushBack', hits: ['grab', 'toss'] },
  cheolsan: { wind: 'hammerBack', hits: ['hammer'] },
  seolrin: { wind: 'aimBack', hits: ['aim'] },
};

/** [이 프레임부터, 자세, 따라가는 빠르기, 도는 바퀴 수] 를 차례로 잇는다. */
export type Scene = readonly (readonly [from: number, pose: PoseName, k: number, turns?: number])[];
/** 걸음새. 숫자는 도(각도)이며, 값을 바꾸면 달리는 모습만 달라지고 실제 속도는 characters.ts의 runSpeed가 정한다. */
export interface Gait {
  /** 팔을 몸에서 벌리는 정도 / 팔의 기본 앞뒤 위치(양수는 뒤) / 팔꿈치 접힘 / 팔을 흔드는 폭. */
  readonly open: number; readonly arm: number; readonly elbow: number; readonly swing: number;
  /** 달릴 때 팔을 뒤로 흘리는 정도(0~1). */
  readonly flow: number;
  /** 상체를 숙이는 정도 / 보폭 / 위아래로 들썩이는 높이(m) / 발놀림 빠르기. 1이 보통. */
  readonly lean: number; readonly stride: number; readonly bounce: number; readonly pace: number;
}
export interface Style {
  readonly idle: PoseName; readonly charge: PoseName;
  readonly gait: Gait;
  /** 옆 대시: spin 돌며 비켜서기, wheel 옆 재주넘기, slide 낮게 미끄러지기. */
  readonly side: 'spin' | 'wheel' | 'slide';
  readonly intro: Scene; readonly win: Scene; readonly awaken: Scene;
}
/** 기체의 성격이 드러나는 동작. */
export const STYLES: Readonly<Record<string, Style>> = {
  gangrim: {
    idle: 'idle', charge: 'charge', side: 'spin',
    gait: { open: 14, arm: -4, elbow: -58, swing: 50, flow: 0, lean: 1, stride: 1, bounce: 0.06, pace: 1 },
    intro: [[0, 'kneel', 1], [34, 'charge', 0.12], [58, 'fists', 0.42], [80, 'idle', 0.18]],
    win: [[0, 'charge', 0.12], [22, 'fists', 0.45], [52, 'crouch', 0.16], [66, 'win', 0.34]],
    awaken: [[0, 'crouch', 0.2], [16, 'roar', 0.5]],
  },
  yuhwa: {
    idle: 'idleDance', charge: 'gather', side: 'wheel',
    gait: { open: 26, arm: 20, elbow: -58, swing: 50, flow: 1, lean: 1, stride: 1, bounce: 0.06, pace: 1 },
    intro: [[0, 'bud', 1], [26, 'bloom', 0.22, 2], [66, 'curtsy', 0.16], [92, 'idleDance', 0.16]],
    win: [[0, 'bud', 0.14], [22, 'bloom', 0.26, 2], [70, 'winDance', 0.12], [128, 'curtsy', 0.08]],
    awaken: [[0, 'bud', 0.24], [16, 'bloom', 0.4, 1]],
  },
};

/** 필살기 컷신에서 번갈아 쓰는 [예비, 타격] 자세와 마지막 한 방. */
export const ULT_POSES: Readonly<Record<string, { flurry: readonly (readonly [PoseName, PoseName])[]; wind: PoseName; last: PoseName }>> = {
  gangrim: { flurry: [['jabLBack', 'jabL'], ['crossRBack', 'crossR'], ['hookLBack', 'hookL'], ['smashBack', 'elbowR']], wind: 'smashBack', last: 'smash' },
  yuhwa: { flurry: [['roundChR', 'roundR'], ['roundChL', 'roundL'], ['kneeUp', 'frontKick'], ['sideCh', 'sideKick']], wind: 'axeBack', last: 'axe' },
};
