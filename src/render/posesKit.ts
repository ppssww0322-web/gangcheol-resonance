import { ARMS_L, ARMS_R, BASE_POSES as P, DEEP, PLANT, type Pose, STAND, STEP } from './posesBase';

/**
 * 3단계 10기의 전용 자세. 숫자 읽는 법은 posesBase.ts와 같다.
 * 손목 x를 90에 가깝게 하면 쥔 무기가 팔과 한 줄로 뻗고(찌르기), 0에 가까우면 팔과 직각이 된다.
 */

/** 설린: 창끝이 앞을 향하게 쥔 손목. */
const LANCE = { blade: 1.36, tip: 'handR' } as const;
const SWORD_R = { blade: 0.78, tip: 'handR' } as const;
const SWORD_L = { blade: 0.78, tip: 'handL' } as const;
/** 비아: 등의 포를 어깨 위로 내려 앞을 겨눈다. */
const CANNON = { cannon: [92, 0, 0, -0.1, 0.22, 0.12] } as const;
const wings = (x: number, open: number, tip: number) => ({ wingL: [x, 0, -open], wingR: [x, 0, open], tipL: [0, 0, tip], tipR: [0, 0, -tip] });
/** 미르: 꼬리를 한쪽으로 휘감는다(도/마디). */
const tail = (yaw: number, lift = 0) => Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`tail${i}`, [i === 0 ? lift : 0, yaw, 0]]));

export const KIT_POSES = {
  // ── 철산: 무게를 싣는 큰 휘두르기 ──
  idleHeavy: { stepL: [0.32, 0.14], stepR: [-0.33, -0.16], y: -0.22, hips: [16, -8, 0], spine: [12, 0, 0], chest: [12, 4, 0], neck: [-14, 2, 0], head: [-14, 2, 0], armL: [-22, 0, 24], foreL: [-46, 0, 0], armR: [-12, 0, -24], foreR: [-52, 0, 0] },
  stoke: { stepL: [0.34, 0.08], stepR: [-0.34, -0.04], y: -0.3, hips: [18, 0, 0], spine: [16, 0, 0], chest: [10, 0, 0], neck: [-12, 0, 0], head: [-16, 0, 0], armL: [-40, 0, 38], foreL: [-84, 0, -50], armR: [-40, 0, -38], foreR: [-84, 0, 50] },
  clubWindR: { stepL: [0.24, 0.3], stepR: [-0.26, -0.26], y: -0.26, hips: [8, -46, 0], spine: [4, -20, 0], chest: [4, -30, -6], neck: [-6, 36, 0], head: [-8, 46, 0], armR: [20, 0, -84], foreR: [-46, 0, 0], armL: [-60, 0, 20], foreL: [-60, 0, 0] },
  clubR: { stepL: [0.24, 0.42], stepR: [-0.26, -0.34, 0.1], y: -0.3, tip: 'handR', hips: [16, 44, 0], spine: [8, 18, 0], chest: [6, 26, 6], neck: [-10, -30, 0], head: [-12, -40, 0], armR: [0, 14, -94], foreR: [-22, 0, 0], armL: [34, 0, 40], foreL: [-60, 0, 0] },
  clubWindL: { stepL: [0.26, 0.12], stepR: [-0.24, -0.2, 0.06], y: -0.26, hips: [8, 46, 0], spine: [4, 20, 0], chest: [4, 30, 6], neck: [-6, -36, 0], head: [-8, -46, 0], armL: [20, 0, 84], foreL: [-46, 0, 0], armR: [-60, 0, -20], foreR: [-60, 0, 0] },
  clubL: { stepL: [0.22, 0.42], stepR: [-0.28, -0.34, 0.1], y: -0.3, tip: 'handL', hips: [16, -44, 0], spine: [8, -18, 0], chest: [6, -26, -6], neck: [-10, 30, 0], head: [-12, 40, 0], armL: [0, -14, 94], foreL: [-22, 0, 0], armR: [34, 0, -40], foreR: [-60, 0, 0] },
  headWind: { stepL: [0.26, 0.24], stepR: [-0.28, -0.26], y: -0.18, hips: [-10, 0, 0], spine: [-20, 0, 0], chest: [-24, 0, 0], neck: [-18, 0, 0], head: [-20, 0, 0], armL: [16, 0, 50], foreL: [-80, 0, 0], armR: [16, 0, -50], foreR: [-80, 0, 0] },
  headbutt: { stepL: [0.24, 0.44], stepR: [-0.26, -0.4, 0.14], y: -0.34, tip: 'head', hips: [30, 0, 0], spine: [24, 0, 0], chest: [22, 0, 0], neck: [10, 0, 0], head: [10, 0, 0], armL: [50, 0, 40], foreL: [-60, 0, 0], armR: [50, 0, -40], foreR: [-60, 0, 0] },
  tackle: { stepL: [0.2, 0.5], stepR: [-0.24, -0.46, 0.16], y: -0.36, tip: 'armR', hips: [24, 52, 0], spine: [12, 20, 0], chest: [8, 22, 0], neck: [-12, -40, 0], head: [-14, -46, 0], armR: [-20, 0, -24], foreR: [-120, 0, 0], armL: [30, 0, 44], foreL: [-80, 0, 0] },
  stompWind: { stepL: [0.12, -0.02], y: -0.1, hips: [-10, 8, 6], spine: [-6, 0, 0], chest: [-8, 0, 0], neck: [8, 0, 0], head: [10, 0, 0], legR: [-108, 0, -10], shinR: [104, 0, 0], footR: [-6, 0, 0], armL: [-30, 0, 70], foreL: [-60, 0, 0], armR: [-30, 0, -70], foreR: [-60, 0, 0] },
  stomp: { stepL: [0.22, -0.18, 0.1], stepR: [-0.12, 0.6], y: -0.4, tip: 'footR', hips: [20, 16, 0], spine: [18, 0, 0], chest: [16, 0, 0], neck: [-16, 0, 0], head: [-20, 0, 0], armL: [30, 0, 60], foreL: [-60, 0, 0], armR: [30, 0, -60], foreR: [-60, 0, 0] },
  slamDown: { stepL: [0.32, 0.3], stepR: [-0.32, 0.02, 0.1], y: -0.52, tip: 'handR', hips: [38, 0, 0], spine: [24, 0, 0], chest: [20, 0, 0], neck: [-30, 0, 0], head: [-32, 0, 0], armL: [-88, 0, 10], foreL: [-20, 0, 0], armR: [-88, 0, -10], foreR: [-20, 0, 0] },
  erupt: { stepL: [0.34, 0.12], stepR: [-0.34, -0.1], y: -0.26, hips: [26, 0, 0], spine: [20, 0, 0], chest: [18, 0, 0], neck: [-20, 0, 0], head: [-22, 0, 0], armL: [40, 0, 50], foreL: [-90, 0, 0], armR: [40, 0, -50], foreR: [-90, 0, 0] },
  hug: { stepL: [0.32, 0.08], stepR: [-0.32, -0.04], y: -0.14, spine: [-6, 0, 0], chest: [-10, 0, 0], neck: [-10, 0, 0], head: [-14, 0, 0], armL: [-150, 0, 30], foreL: [-50, 0, 0], armR: [-150, 0, -30], foreR: [-50, 0, 0] },
  sleep: { stepL: [0.3, 0.12], stepR: [-0.3, -0.08], y: -0.46, hips: [34, 0, 0], spine: [26, 0, 0], chest: [22, 0, 0], neck: [20, 0, 0], head: [24, 0, 0], armL: [-60, 0, 10], foreL: [-20, 0, 0], armR: [-60, 0, -10], foreR: [-20, 0, 0] },

  // ── 설린: 창. 팔을 접어 당겼다가 한 줄로 찌른다 ──
  idleSpear: { stepL: [0.12, 0.26], stepR: [-0.16, -0.24, 0.04], y: -0.1, hips: [2, -34, 0], spine: [2, 4, 0], chest: [0, 6, 0], neck: [0, 10, 0], head: [-2, 12, 0], armR: [28, 0, -26], foreR: [-82, 0, 0], handR: [44, 20, 0], armL: [-52, 0, 6], foreL: [-46, 0, 0], handL: [-10, 0, 0] },
  spearBack: { ...STEP, hips: [2, -48, 0], spine: [0, -16, 0], chest: [-2, -26, 0], neck: [0, 38, 0], head: [-2, 46, 0], armR: [50, 0, -30], foreR: [-104, 0, 0], handR: [54, 64, 0], armL: [-84, 0, 6], foreL: [-20, 0, 0] },
  thrust: { ...PLANT, ...LANCE, hips: [10, 34, 0], spine: [6, 14, 0], chest: [4, 24, 0], neck: [-8, -30, 0], head: [-8, -38, 0], armR: [0, 14, -114], foreR: [-12, 0, 0], handR: [78, 0, 0], armL: [30, 0, 50], foreL: [-40, 0, 0], handL: [30, 0, 0] },
  thrustLow: { ...DEEP, ...LANCE, hips: [20, 34, 0], spine: [12, 14, 0], chest: [8, 24, 0], neck: [-14, -30, 0], head: [-16, -38, 0], armR: [0, 20, -108], foreR: [-12, 0, 0], handR: [80, 0, 0], armL: [34, 0, 64], foreL: [-30, 0, 0], handL: [30, 0, 0] },
  thrustHigh: { ...PLANT, ...LANCE, hips: [4, 34, 0], spine: [0, 14, 0], chest: [-4, 24, 0], neck: [-4, -30, 0], head: [-6, -38, 0], armR: [0, 14, -112], foreR: [-10, 0, 0], handR: [80, 0, 0], armL: [30, 0, 40], foreL: [-60, 0, 0] },
  thrustDeep: { stepL: [0.14, 0.62], stepR: [-0.2, -0.54, 0.2], y: -0.42, ...LANCE, hips: [22, 40, 0], spine: [10, 18, 0], chest: [6, 26, 0], neck: [-14, -36, 0], head: [-14, -44, 0], armR: [0, 12, -128], foreR: [-6, 0, 0], handR: [82, 0, 0], armL: [44, 0, 84], foreL: [-14, 0, 0], handL: [30, 0, 0] },
  spearWindR: { ...STEP, hips: [4, -40, 0], spine: [2, -18, 0], chest: [0, -28, -8], neck: [-2, 34, 0], head: [-4, 44, 0], armR: [10, 0, -112], foreR: [-50, 0, 0], handR: [44, 0, 0], armL: [-70, 0, 20], foreL: [-50, 0, 0] },
  spearR: { ...PLANT, ...LANCE, hips: [8, 44, 0], spine: [6, 18, 4], chest: [4, 28, 6], neck: [-6, -34, 0], head: [-8, -44, 0], armR: [0, 10, -116], foreR: [-26, 0, 0], handR: [66, 0, 0], armL: [30, 0, 56], foreL: [-50, 0, 0] },
  spearWindL: { ...STEP, hips: [4, 40, 0], spine: [2, 20, 0], chest: [0, 32, 6], neck: [-2, -36, 0], head: [-4, -46, 0], armR: [-84, 40, 20], foreR: [-84, 0, 0], handR: [30, 0, 0], armL: [20, 0, 40], foreL: [-70, 0, 0] },
  spearL: { ...PLANT, ...LANCE, hips: [6, -10, 0], spine: [4, -6, -4], chest: [2, -10, -4], neck: [-4, 10, 0], head: [-6, 14, 0], armR: [-84, 0, -20], foreR: [-14, 0, 0], handR: [80, 0, 0], armL: [30, 0, 60], foreL: [-40, 0, 0] },
  spearLow: { stepL: [0.16, 0.28], stepR: [-0.18, -0.24, 0.08], y: -0.4, hips: [28, -36, 0], spine: [12, -14, 0], chest: [10, -22, 0], neck: [-14, 30, 0], head: [-18, 40, 0], armR: [40, 0, -30], foreR: [-40, 0, 0], handR: [40, 40, 0], armL: [-70, 0, 10], foreL: [-60, 0, 0] },
  spearUp: { stepL: [0.14, 0.3], stepR: [-0.14, -0.16, 0.18], y: -0.03, ...LANCE, hips: [-6, 20, 0], spine: [-10, 10, 0], chest: [-14, 14, 0], neck: [-6, -18, 0], head: [-12, -24, 0], armR: [-134, 0, -20], foreR: [-14, 0, 0], handR: [66, 0, 0], armL: [24, 0, 50], foreL: [-60, 0, 0] },
  spearHigh: { ...STEP, y: -0.03, hips: [-10, -10, 0], spine: [-12, 0, 0], chest: [-18, 0, 0], neck: [4, 6, 0], head: [6, 8, 0], armR: [-160, 0, -24], foreR: [-70, 0, 0], handR: [10, 0, 0], armL: [-150, 0, 10], foreL: [-60, 0, 0] },
  spearDrop: { ...DEEP, ...LANCE, hips: [24, 10, 0], spine: [18, 4, 0], chest: [18, 6, 0], neck: [-16, -8, 0], head: [-20, -10, 0], armR: [-122, 0, -6], foreR: [-10, 0, 0], handR: [74, 0, 0], armL: [30, 0, 60], foreL: [-40, 0, 0] },
  spearPlant: { stepL: [0.22, 0.42], stepR: [-0.2, -0.3, 0.2], y: -0.52, tip: 'handR', hips: [26, 10, 0], spine: [16, 0, 0], chest: [14, 0, 0], neck: [-22, -4, 0], head: [-28, -6, 0], armR: [-92, 0, -10], foreR: [-40, 0, 0], handR: [146, 0, 0], armL: [30, 0, 80], foreL: [-30, 0, 0], handL: [30, 0, 0] },
  spearSweep: { stepL: [0.1, 0.3], stepR: [-0.24, -0.3, 0.14], y: -0.5, ...LANCE, hips: [26, 40, 0], spine: [18, 14, 0], chest: [14, 22, 0], neck: [-20, -28, 0], head: [-24, -36, 0], armR: [0, 14, -108], foreR: [-12, 0, 0], handR: [80, 0, 0], armL: [34, 0, 70], foreL: [-30, 0, 0] },
  spearRest: { stepL: [0.08, 0.04], stepR: [-0.1, -0.04], y: -0.03, hips: [0, 8, 0], spine: [-2, 0, 0], chest: [-6, 0, 0], neck: [4, 4, 0], head: [6, 8, 0], armR: [-26, 0, -34], foreR: [-62, 0, 0], handR: [-2, 0, 0], armL: [16, 0, 16], foreL: [-60, 0, -30] },
  frost: { stepL: [0.05, 0.1, 0.06], stepR: [-0.08, -0.1, 0.04], y: -0.08, spine: [-2, 0, 0], chest: [-6, 0, 0], neck: [10, 0, 0], head: [16, 0, 0], armR: [-26, 0, -34], foreR: [-62, 0, 0], handR: [-2, 0, 0], armL: [-60, 0, 20], foreL: [-90, 0, -40], handL: [-30, 0, 0] },

  // ── 흑조: 쌍검. 낮게 깔고 엇갈려 벤다 ──
  idleShade: { stepL: [0.16, 0.34], stepR: [-0.2, -0.32, 0.12], y: -0.26, hips: [22, -30, 0], spine: [10, 6, 0], chest: [8, 8, 0], neck: [-16, 8, 0], head: [-18, 10, 0], armL: [-46, 0, 20], foreL: [-88, 0, 0], handL: [70, -20, 0], armR: [44, 0, -30], foreR: [-40, 0, 0], handR: [60, 0, 0] },
  veil: { stepL: [0.1, 0.12], stepR: [-0.12, -0.1], y: -0.12, hips: [4, 0, 0], spine: [8, 0, 0], chest: [8, 0, 0], neck: [10, 0, 0], head: [14, 0, 0], armL: [-46, 0, -10], foreL: [-104, 0, -34], handL: [-10, 0, 0], armR: [-46, 0, 10], foreR: [-104, 0, 34], handR: [-10, 0, 0] },
  cutWindR: { ...STEP, y: -0.22, hips: [8, -42, 0], spine: [4, -18, 0], chest: [2, -30, 0], neck: [-6, 36, 0], head: [-8, 46, 0], armR: [16, 0, -118], foreR: [-84, 0, 0], handR: [20, 0, 0], armL: [-60, 0, 10], foreL: [-90, 0, 0], handL: [50, 0, 0] },
  cutR: { ...DEEP, ...SWORD_R, hips: [16, 42, 0], spine: [8, 16, 0], chest: [6, 26, 4], neck: [-10, -32, 0], head: [-12, -42, 0], armR: [0, 12, -114], foreR: [-20, 0, 0], handR: [62, 0, 0], armL: [44, 0, 44], foreL: [-60, 0, 0], handL: [60, 0, 0] },
  cutWindL: { ...STEP, y: -0.22, hips: [8, 42, 0], spine: [4, 18, 0], chest: [2, 30, 0], neck: [-6, -36, 0], head: [-8, -46, 0], armL: [16, 0, 118], foreL: [-84, 0, 0], handL: [20, 0, 0], armR: [-60, 0, -10], foreR: [-90, 0, 0], handR: [50, 0, 0] },
  cutL: { ...DEEP, ...SWORD_L, hips: [16, -36, 0], spine: [8, -14, 0], chest: [6, -22, -4], neck: [-10, 28, 0], head: [-12, 36, 0], armL: [0, -14, 104], foreL: [-20, 0, 0], handL: [62, 0, 0], armR: [44, 0, -44], foreR: [-60, 0, 0], handR: [60, 0, 0] },
  crossWind: { ...STEP, y: -0.3, hips: [16, 0, 0], spine: [16, 0, 0], chest: [14, 0, 0], neck: [-14, 0, 0], head: [-16, 0, 0], armL: [-64, 0, -34], foreL: [-104, 0, -20], handL: [30, 0, 0], armR: [-64, 0, 34], foreR: [-104, 0, 20], handR: [30, 0, 0] },
  crossCut: { ...DEEP, ...SWORD_R, hips: [18, 0, 0], spine: [2, 0, 0], chest: [-8, 0, 0], neck: [-8, 0, 0], head: [-12, 0, 0], armL: [-62, 0, 52], foreL: [-14, 0, 0], handL: [70, 0, 0], armR: [-62, 0, -52], foreR: [-14, 0, 0], handR: [70, 0, 0] },
  riseCut: { stepL: [0.14, 0.3], stepR: [-0.12, -0.14, 0.2], y: -0.02, ...SWORD_R, hips: [-8, 20, 0], spine: [-12, 10, 0], chest: [-16, 16, 0], neck: [-6, -20, 0], head: [-14, -26, 0], armR: [-128, 0, -30], foreR: [-20, 0, 0], handR: [54, 0, 0], armL: [44, 0, 40], foreL: [-40, 0, 0], handL: [70, 0, 0] },
  bladesUp: { ...STEP, y: -0.06, hips: [-8, 0, 0], spine: [-14, 0, 0], chest: [-20, 0, 0], neck: [2, 0, 0], head: [4, 0, 0], armL: [-160, 0, 20], foreL: [-80, 0, 0], handL: [10, 0, 0], armR: [-160, 0, -20], foreR: [-80, 0, 0], handR: [10, 0, 0] },
  bladesDown: { ...DEEP, ...SWORD_R, hips: [28, 0, 0], spine: [20, 0, 0], chest: [18, 0, 0], neck: [-20, 0, 0], head: [-24, 0, 0], armL: [-88, 0, 6], foreL: [-16, 0, 0], handL: [64, 0, 0], armR: [-88, 0, -6], foreR: [-16, 0, 0], handR: [64, 0, 0] },
  bladesGround: { stepL: [0.24, 0.4], stepR: [-0.22, -0.3, 0.2], y: -0.56, tip: 'handR', hips: [34, 0, 0], spine: [18, 0, 0], chest: [14, 0, 0], neck: [-26, 0, 0], head: [-30, 0, 0], armL: [-84, 0, 16], foreL: [-30, 0, 0], handL: [130, 0, 0], armR: [-84, 0, -16], foreR: [-30, 0, 0], handR: [130, 0, 0] },
  featherThrow: { ...PLANT, hips: [6, 20, 0], spine: [-4, 8, 0], chest: [-12, 10, 0], neck: [-4, -14, 0], head: [-6, -18, 0], armL: [-40, 0, 96], foreL: [-16, 0, 0], handL: [40, 0, 0], armR: [-40, 0, -96], foreR: [-16, 0, 0], handR: [40, 0, 0] },
  sheath: { stepL: [0.1, 0.12], stepR: [-0.14, -0.16], y: -0.07, hips: [0, 40, 0], spine: [0, 8, 0], chest: [-4, 10, 0], neck: [2, -30, 0], head: [4, -44, 0], armL: [14, 0, 24], foreL: [-16, 0, 0], handL: [40, 0, 0], armR: [14, 0, -24], foreR: [-16, 0, 0], handR: [40, 0, 0] },

  // ── 비아: 포수. 가까우면 팔꿈치와 군화, 마무리는 포 ──
  idleScout: { stepL: [0.12, 0.24], stepR: [-0.16, -0.22, 0.04], y: -0.12, hips: [6, -26, 0], spine: [4, 6, 0], chest: [4, 8, 0], neck: [-4, 6, 0], head: [-6, 8, 0], armL: [-44, 0, 12], foreL: [-82, 0, 0], handL: [-14, 0, 0], armR: [16, 0, -30], foreR: [-96, 0, 0], handR: [-10, 0, 0] },
  shoulderGun: { stepL: [0.16, 0.34], stepR: [-0.2, -0.32], y: -0.26, gear: CANNON, hips: [4, -16, 0], spine: [2, 6, 0], chest: [0, 10, 0], neck: [2, 0, 6], head: [4, 0, 6], armR: [-70, 0, -40], foreR: [-96, 0, 0], handR: [-20, 0, 0], armL: [-96, 0, -4], foreL: [-40, 0, 0], handL: [-30, 0, 0] },
  gunKick: { stepL: [0.16, 0.24], stepR: [-0.22, -0.42], y: -0.3, gear: { cannon: [84, 0, 0, -0.1, 0.24, 0] }, hips: [-12, -16, 0], spine: [-6, 6, 0], chest: [-10, 10, 0], neck: [6, 0, 6], head: [8, 0, 6], armR: [-64, 0, -44], foreR: [-100, 0, 0], handR: [-20, 0, 0], armL: [-90, 0, -4], foreL: [-54, 0, 0], handL: [-30, 0, 0] },
  gunSwingWind: { ...STEP, gear: { cannon: [40, 0, -30, 0, 0.1, 0] }, hips: [8, 40, 0], spine: [4, 16, 0], chest: [4, 26, 0], neck: [-6, -30, 0], head: [-6, -40, 0], armR: [-150, 0, -20], foreR: [-70, 0, 0], armL: [-60, 0, 40], foreL: [-80, 0, 0] },
  order: { stepL: [0.1, 0.16], stepR: [-0.14, -0.16], y: -0.08, hips: [2, 10, 0], spine: [-2, 6, 0], chest: [-6, 10, 0], neck: [0, -12, 0], head: [-2, -14, 0], armR: [-96, 0, -14], foreR: [-8, 0, 0], handR: [-10, 0, 0], armL: [-58, 0, 30], foreL: [-124, 0, -20], handL: [-10, 0, 0] },
  lookout: { stepL: [0.14, 0.3], stepR: [-0.16, -0.3, 0.2], y: -0.5, hips: [16, -10, 0], spine: [8, 0, 0], chest: [4, 4, 0], neck: [-10, 4, 0], head: [-12, 4, 0], armL: [-96, 0, 40], foreL: [-128, 0, -34], handL: [-10, 0, 0], armR: [-34, 0, -14], foreR: [-50, 0, 0] },

  // ── 뇌진: 북을 두드리듯 두 팔을 번갈아 내리친다 ──
  idleBolt: { stepL: [0.16, 0.22, 0.06], stepR: [-0.18, -0.22, 0.09], y: -0.14, hips: [10, -30, 0], spine: [8, 4, 0], chest: [6, 8, 0], neck: [-8, 8, 0], head: [-10, 10, 0], armL: [-84, 0, 20], foreL: [-72, 0, 0], handL: [-10, 0, 0], armR: [-20, 0, -44], foreR: [-124, 0, 0] },
  drumUp: { stepL: [0.26, 0.1], stepR: [-0.26, -0.08], y: -0.12, hips: [-4, 0, 0], spine: [-8, 0, 0], chest: [-12, 0, 0], neck: [2, 0, 0], head: [4, 0, 0], armL: [-150, 0, 34], foreL: [-84, 0, 0], armR: [-150, 0, -34], foreR: [-84, 0, 0] },
  drumL: { ...PLANT, tip: 'handL', hips: [14, -26, 0], spine: [10, -12, 0], chest: [12, -18, 6], neck: [-12, 24, 0], head: [-14, 30, 0], armL: [-78, 0, 24], foreL: [-24, 0, 0], armR: [-156, 0, -30], foreR: [-80, 0, 0] },
  drumR: { ...PLANT, tip: 'handR', hips: [14, 26, 0], spine: [10, 12, 0], chest: [12, 18, -6], neck: [-12, -24, 0], head: [-14, -30, 0], armR: [-78, 0, -24], foreR: [-24, 0, 0], armL: [-156, 0, 30], foreL: [-80, 0, 0] },
  palmR: { stepL: [0.18, 0.5], stepR: [-0.22, -0.46, 0.17], y: -0.34, tip: 'handR', hips: [16, 44, 0], spine: [8, 18, 0], chest: [4, 26, 0], neck: [-10, -34, 0], head: [-12, -44, 0], armR: [0, 10, -96], foreR: [-8, 0, 0], handR: [-62, 0, 0], armL: [20, 0, 40], foreL: [-128, 0, 0] },
  thunderCall: { stepL: [0.24, 0.12], stepR: [-0.24, -0.1], y: -0.12, hips: [-4, 0, 0], spine: [-10, -6, 0], chest: [-14, -8, 0], neck: [-10, 4, 0], head: [-14, 6, 0], armR: [-172, 0, -8], foreR: [-6, 0, 0], armL: [-20, 0, 50], foreL: [-90, 0, 0] },
  thunderDrop: { ...DEEP, hips: [20, 20, 0], spine: [14, 8, 0], chest: [12, 12, 0], neck: [-16, -16, 0], head: [-18, -20, 0], armR: [-70, 0, -14], foreR: [-10, 0, 0], armL: [30, 0, 60], foreL: [-70, 0, 0] },

  // ── 미르: 용의 발톱과 꼬리 ──
  idleDragon: { stepL: [0.26, 0.24], stepR: [-0.28, -0.24], y: -0.28, gear: tail(-4), hips: [18, -26, 0], spine: [12, 6, 0], chest: [10, 8, 0], neck: [-18, 6, 0], head: [-18, 8, 0], armL: [-78, 0, 26], foreL: [-62, 0, 0], handL: [-40, 0, 0], armR: [-24, 0, -54], foreR: [-104, 0, 0], handR: [-40, 0, 0] },
  clawWindR: { ...STEP, y: -0.28, gear: tail(-10), hips: [10, -40, 0], spine: [6, -16, 0], chest: [4, -28, -6], neck: [-8, 34, 0], head: [-10, 44, 0], armR: [-10, 0, -112], foreR: [-96, 0, 0], handR: [-50, 0, 0], armL: [-74, 0, 14], foreL: [-60, 0, 0], handL: [-30, 0, 0] },
  clawR: { ...DEEP, tip: 'handR', gear: tail(12), hips: [20, 40, 0], spine: [12, 16, 0], chest: [8, 26, 6], neck: [-14, -32, 0], head: [-18, -42, 0], armR: [0, 26, -88], foreR: [-34, 0, 0], handR: [36, 0, 0], armL: [20, 0, 54], foreL: [-96, 0, 0], handL: [-40, 0, 0] },
  clawWindL: { ...STEP, y: -0.28, gear: tail(10), hips: [10, 40, 0], spine: [6, 16, 0], chest: [4, 28, 6], neck: [-8, -34, 0], head: [-10, -44, 0], armL: [-10, 0, 112], foreL: [-96, 0, 0], handL: [-50, 0, 0], armR: [-74, 0, -14], foreR: [-60, 0, 0], handR: [-30, 0, 0] },
  clawL: { ...DEEP, tip: 'handL', gear: tail(-12), hips: [20, -36, 0], spine: [12, -14, 0], chest: [8, -22, -6], neck: [-14, 28, 0], head: [-18, 38, 0], armL: [0, -26, 88], foreL: [-34, 0, 0], handL: [36, 0, 0], armR: [20, 0, -54], foreR: [-96, 0, 0], handR: [-40, 0, 0] },
  jawWind: { ...STEP, y: -0.36, gear: tail(0, 20), hips: [16, 0, 0], spine: [8, 0, 0], chest: [0, 0, 0], neck: [-12, 0, 0], head: [-14, 0, 0], armL: [-120, 0, 60], foreL: [-70, 0, 0], handL: [-40, 0, 0], armR: [-20, 0, -40], foreR: [-90, 0, 0], handR: [-60, 0, 0] },
  jaw: { ...DEEP, tip: 'handR', gear: tail(0, 26), hips: [22, 0, 0], spine: [12, 0, 0], chest: [8, 0, 0], neck: [-16, 0, 0], head: [-20, 0, 0], armL: [-104, 0, 2], foreL: [-28, 0, 0], handL: [24, 0, 0], armR: [-66, 0, -2], foreR: [-28, 0, 0], handR: [-40, 0, 0] },
  tailWind: { stepL: [0.2, 0.2], stepR: [-0.22, -0.2], y: -0.4, gear: tail(-16), hips: [24, 50, 0], spine: [14, 14, 0], chest: [10, 20, 0], neck: [-14, -30, 0], head: [-16, -36, 0], armL: [-50, 0, 50], foreL: [-70, 0, 0], armR: [-30, 0, -50], foreR: [-70, 0, 0] },
  tailLash: { stepL: [0.26, 0.2], stepR: [-0.26, -0.24], y: -0.46, gear: tail(17, 26), hips: [28, 130, 0], spine: [16, -20, 0], chest: [12, -30, 0], neck: [-14, -34, 0], head: [-14, -40, 0], armL: [-60, 0, 60], foreL: [-40, 0, 0], armR: [-60, 0, -60], foreR: [-40, 0, 0] },
  drill: { stepL: [0.3, 0.16], stepR: [-0.3, -0.12], y: -0.34, gear: tail(6, 10), hips: [16, 0, 0], spine: [6, 0, 0], chest: [-4, 0, 0], neck: [-16, 0, 0], head: [-20, 0, 0], armL: [-60, 0, 70], foreL: [-110, 0, 0], handL: [-40, 0, 0], armR: [-60, 0, -70], foreR: [-110, 0, 0], handR: [-40, 0, 0] },
  beard: { stepL: [0.18, 0.1], stepR: [-0.18, -0.1], y: -0.1, gear: tail(8), hips: [6, 10, 0], spine: [8, 0, 0], chest: [6, 0, 0], neck: [-4, -6, 0], head: [-6, -8, 0], armR: [-52, 0, 8], foreR: [-126, 0, 30], handR: [10, 0, 0], armL: [30, 0, 20], foreL: [-60, 0, -40] },

  // ── 나래: 날개를 펴고 접으며 찬다 ──
  idleWing: { stepL: [0.05, 0.16, 0.12], stepR: [-0.09, -0.14, 0.12], y: -0.02, gear: wings(0, 0, 0), hips: [4, -24, 0], spine: [2, 6, 0], chest: [-6, 8, 0], neck: [-2, 6, 0], head: [-4, 8, 0], armL: [-20, 0, 38], foreL: [-52, 0, 0], handL: [24, 0, 0], armR: [16, 0, -42], foreR: [-46, 0, 0], handR: [24, 0, 0] },
  spread: { stepL: [0.03, 0.03, 0.14], y: 0.03, gear: wings(0, 34, 72), hips: [-4, 0, 0], spine: [-8, 0, 0], chest: [-14, 0, 0], neck: [-8, 0, 0], head: [-12, 0, 0], armL: [10, 0, 104], foreL: [-16, 0, 0], handL: [30, 0, 0], armR: [10, 0, -104], foreR: [-16, 0, 0], handR: [30, 0, 0], legR: [-34, 0, -4], shinR: [78, 0, 0], footR: [44, 0, 0] },
  nest: { stepL: [0.06, 0.08, 0.14], stepR: [-0.08, -0.12, 0.18], y: -0.42, gear: wings(24, -34, -20), hips: [24, 0, 0], spine: [24, 0, 0], chest: [20, 0, 0], neck: [16, 0, 0], head: [20, 0, 0], armL: [-60, 0, -10], foreL: [-90, 0, -24], armR: [-60, 0, 10], foreR: [-90, 0, 24] },
  wingWind: { ...STEP, gear: wings(-20, 26, 40), hips: [6, -40, 0], spine: [4, -16, 0], chest: [2, -24, 0], neck: [-4, 30, 0], head: [-6, 40, 0], armL: [-40, 0, 40], foreL: [-60, 0, 0], armR: [40, 0, -60], foreR: [-40, 0, 0] },
  wingCut: { ...PLANT, tip: 'handR', gear: { wingL: [20, 0, 10], tipL: [0, 0, 20], wingR: [70, 30, 50], tipR: [0, 0, -88] }, hips: [16, 60, 0], spine: [10, 18, 0], chest: [8, 24, 0], neck: [-12, -40, 0], head: [-14, -50, 0], armR: [0, 14, -90], foreR: [-10, 0, 0], handR: [40, 0, 0], armL: [40, 0, 40], foreL: [-50, 0, 0] },
  talonUp: { gear: wings(-10, 40, 80), hips: [-10, 0, 0], spine: [6, 0, 0], chest: [6, 0, 0], neck: [6, 0, 0], head: [10, 0, 0], armL: [-20, 0, 120], foreL: [-20, 0, 0], armR: [-20, 0, -120], foreR: [-20, 0, 0], legL: [-96, 0, 6], shinL: [120, 0, 0], footL: [20, 0, 0], legR: [-96, 0, -6], shinR: [120, 0, 0], footR: [20, 0, 0] },
  talon: { tip: 'footR', y: 0.1, gear: wings(26, -10, 60), hips: [-34, 0, 0], spine: [14, 0, 0], chest: [14, 0, 0], neck: [6, 0, 0], head: [8, 0, 0], armL: [50, 0, 60], foreL: [-20, 0, 0], armR: [50, 0, -60], foreR: [-20, 0, 0], legL: [-52, 0, 6], shinL: [20, 0, 0], footL: [10, 0, 0], legR: [-60, 0, -6], shinR: [12, 0, 0], footR: [0, 0, 0] },
  hover: { gear: wings(6, 34, 76), y: 0.05, hips: [10, 0, 0], spine: [4, 0, 0], chest: [-6, 0, 0], neck: [-6, 0, 0], head: [-8, 0, 0], armL: [-30, 0, 96], foreL: [-10, 0, 0], handL: [30, 0, 0], armR: [-30, 0, -96], foreR: [-10, 0, 0], handR: [30, 0, 0], legL: [-30, 0, 4], shinL: [52, 0, 0], footL: [40, 0, 0], legR: [6, 0, -4], shinR: [30, 0, 0], footR: [44, 0, 0] },

  // ── 은월: 소매 속 발톱, 여우걸음 ──
  idleFox: { stepL: [0.03, 0.2, 0.08], stepR: [-0.12, -0.12], y: -0.07, hips: [0, -36, 6], spine: [2, 8, -8], chest: [-2, 10, -4], neck: [2, 10, 6], head: [4, 10, 10], armL: [-46, 0, 8], foreL: [-112, 0, -30], handL: [20, 0, 0], armR: [20, 0, -26], foreR: [-66, 0, 0], handR: [20, 0, 0] },
  rakeWindR: { ...STEP, hips: [4, -40, 0], spine: [2, -16, 0], chest: [0, -26, -6], neck: [-2, 34, 0], head: [-4, 44, 0], armR: [-20, 0, -124], foreR: [-110, 0, 0], handR: [-40, 0, 0], armL: [-60, 0, 10], foreL: [-80, 0, 0] },
  rakeR: { ...PLANT, tip: 'handR', hips: [12, 44, 0], spine: [8, 18, 0], chest: [6, 26, 6], neck: [-8, -34, 0], head: [-10, -44, 0], armR: [0, 26, -84], foreR: [-14, 0, 0], handR: [40, 0, 0], armL: [40, 0, 30], foreL: [-70, 0, 0], handL: [30, 0, 0] },
  rakeWindL: { ...STEP, hips: [4, 40, 0], spine: [2, 16, 0], chest: [0, 26, 6], neck: [-2, -34, 0], head: [-4, -44, 0], armL: [-20, 0, 124], foreL: [-110, 0, 0], handL: [-40, 0, 0], armR: [-60, 0, -10], foreR: [-80, 0, 0] },
  rakeL: { ...PLANT, tip: 'handL', hips: [12, -36, 0], spine: [8, -14, 0], chest: [6, -22, -6], neck: [-8, 28, 0], head: [-10, 38, 0], armL: [0, -26, 84], foreL: [-14, 0, 0], handL: [40, 0, 0], armR: [40, 0, -30], foreR: [-70, 0, 0], handR: [30, 0, 0] },
  pounceWind: { stepL: [0.14, 0.24], stepR: [-0.16, -0.24, 0.14], y: -0.5, hips: [38, 0, 0], spine: [16, 0, 0], chest: [10, 0, 0], neck: [-24, 0, 0], head: [-28, 0, 0], armL: [-60, 0, 30], foreL: [-60, 0, 0], handL: [-40, 0, 0], armR: [-60, 0, -30], foreR: [-60, 0, 0], handR: [-40, 0, 0] },
  pounce: { ...DEEP, tip: 'handR', hips: [28, 0, 0], spine: [14, 0, 0], chest: [6, 0, 0], neck: [-20, 0, 0], head: [-24, 0, 0], armL: [-108, 0, 12], foreL: [-12, 0, 0], handL: [30, 0, 0], armR: [-108, 0, -12], foreR: [-12, 0, 0], handR: [30, 0, 0] },
  pounceLow: { stepL: [0.24, 0.4], stepR: [-0.22, -0.3, 0.2], y: -0.56, tip: 'handR', hips: [36, 0, 0], spine: [18, 0, 0], chest: [12, 0, 0], neck: [-26, 0, 0], head: [-32, 0, 0], armL: [-90, 0, 14], foreL: [-14, 0, 0], handL: [-20, 0, 0], armR: [-90, 0, -14], foreR: [-14, 0, 0], handR: [-20, 0, 0] },
  mask: { stepL: [0.04, 0.12, 0.06], stepR: [-0.1, -0.08], y: -0.05, hips: [0, -24, 4], spine: [0, 6, -6], chest: [-4, 8, -4], neck: [6, 8, 6], head: [10, 8, 12], armL: [-88, 0, 26], foreL: [-128, 0, -44], handL: [-10, 0, 0], armR: [10, 0, -20], foreR: [-70, 0, 40] },
  bow: { stepL: [0.08, 0.14], stepR: [-0.12, -0.2, 0.12], y: -0.2, hips: [22, 0, 0], spine: [18, 0, 0], chest: [14, 0, 0], neck: [10, 0, 0], head: [6, 0, 0], armL: [30, 0, 80], foreL: [-20, 0, 0], handL: [20, 0, 0], armR: [-50, 0, 10], foreR: [-110, 0, 40] },

  // ── 여울: 팔뚝의 방패로 밀고 돌려 친다 ──
  idleTide: { stepL: [0.16, 0.24], stepR: [-0.2, -0.22], y: -0.14, hips: [6, -22, 0], spine: [4, 6, 0], chest: [4, 8, 0], neck: [-4, 4, 0], head: [-6, 6, 0], armL: [-62, 46, 6], foreL: [-74, 0, 0], armR: [-6, 0, -30], foreR: [-84, 0, 0] },
  bashWindL: { ...STEP, hips: [6, 30, 0], spine: [4, 14, 0], chest: [4, 22, 0], neck: [-4, -26, 0], head: [-6, -34, 0], armL: [-30, 50, 0], foreL: [-110, 0, 0], armR: [-50, 0, -24], foreR: [-100, 0, 0] },
  bashL: { ...DEEP, tip: 'foreL', hips: [16, -40, 0], spine: [8, -14, 0], chest: [4, -20, 0], neck: [-10, 30, 0], head: [-12, 38, 0], armL: [0, -10, 88], foreL: [-86, 0, 0], armR: [30, 0, -36], foreR: [-90, 0, 0] },
  bashWindR: { ...STEP, hips: [6, -36, 0], spine: [4, -14, 0], chest: [4, -22, 0], neck: [-4, 30, 0], head: [-6, 38, 0], armR: [-30, -50, 0], foreR: [-110, 0, 0], armL: [-50, 0, 24], foreL: [-100, 0, 0] },
  bashR: { ...DEEP, tip: 'foreR', hips: [16, 46, 0], spine: [8, 16, 0], chest: [4, 24, 0], neck: [-10, -34, 0], head: [-12, -44, 0], armR: [0, 10, -88], foreR: [-86, 0, 0], armL: [30, 0, 36], foreL: [-90, 0, 0] },
  gate: { stepL: [0.2, 0.26], stepR: [-0.22, -0.22], y: -0.26, tip: 'foreL', hips: [10, 0, 0], spine: [8, 0, 0], chest: [6, 0, 0], neck: [-8, 0, 0], head: [-8, 0, 0], armL: [-34, -76, 14], foreL: [-112, 0, 0], armR: [-20, 76, -14], foreR: [-112, 0, 0] },
  gatePush: { stepL: [0.18, 0.54], stepR: [-0.22, -0.48, 0.18], y: -0.36, tip: 'foreL', hips: [22, 0, 0], spine: [10, 0, 0], chest: [4, 0, 0], neck: [-14, 0, 0], head: [-16, 0, 0], armL: [-72, -76, 14], foreL: [-100, 0, 0], armR: [-58, 76, -14], foreR: [-100, 0, 0] },
  gateHigh: { ...STEP, y: -0.05, hips: [-8, 0, 0], spine: [-10, 0, 0], chest: [-16, 0, 0], neck: [2, 0, 0], head: [4, 0, 0], armL: [-156, 30, 20], foreL: [-70, 0, 0], armR: [-156, -30, -20], foreR: [-70, 0, 0] },
  gateDrop: { ...DEEP, tip: 'foreR', hips: [28, 0, 0], spine: [18, 0, 0], chest: [16, 0, 0], neck: [-18, 0, 0], head: [-22, 0, 0], armL: [-84, 20, 4], foreL: [-34, 0, 0], armR: [-84, -20, -4], foreR: [-34, 0, 0] },
  tideUp: { stepL: [0.15, 0.3], stepR: [-0.14, -0.14, 0.2], y: -0.03, tip: 'foreR', hips: [-6, 28, 0], spine: [-10, 12, 0], chest: [-14, 18, 0], neck: [-6, -24, 0], head: [-12, -32, 0], armR: [-128, 0, -30], foreR: [-50, 0, 0], armL: [30, 0, 40], foreL: [-70, 0, 0] },
  prayer: { stepL: [0.1, 0.06], stepR: [-0.1, -0.06], y: -0.05, spine: [0, 0, 0], chest: [-4, 0, 0], neck: [10, 0, 0], head: [14, 0, 0], armL: [-40, 0, 16], foreL: [-104, 0, -34], armR: [-40, 0, -16], foreR: [-104, 0, 34] },

  // ── 태황: 손짓만으로 중력을 부린다 ──
  idleThrone: { stepL: [0.16, 0.1], stepR: [-0.17, -0.12], y: -0.05, hips: [0, -14, 0], spine: [-2, 4, 0], chest: [-6, 6, 0], neck: [4, 2, 0], head: [8, 4, 0], armL: [26, 0, 26], foreL: [-52, 0, -30], armR: [-30, 0, -30], foreR: [-72, 0, 0], handR: [-24, 0, 0] },
  scornWind: { ...STEP, y: -0.1, hips: [2, 34, 0], spine: [0, 14, 0], chest: [-2, 24, 0], neck: [2, -28, 0], head: [4, -38, 0], armR: [-80, 60, 40], foreR: [-100, 0, 0], armL: [24, 0, 26], foreL: [-52, 0, 0] },
  scorn: { ...PLANT, y: -0.14, tip: 'handR', hips: [6, 28, 0], spine: [2, 10, 0], chest: [-2, 16, -4], neck: [0, -20, 0], head: [2, -28, 0], armR: [0, 0, -92], foreR: [-10, 0, 0], handR: [-30, 0, 0], armL: [24, 0, 26], foreL: [-52, 0, 0] },
  pressWind: { ...STEP, y: -0.06, hips: [-4, -20, 0], spine: [-4, -8, 0], chest: [-8, -14, 0], neck: [6, 16, 0], head: [8, 22, 0], armR: [-140, 0, -40], foreR: [-80, 0, 0], handR: [-40, 0, 0], armL: [24, 0, 26], foreL: [-52, 0, 0] },
  press: { ...PLANT, tip: 'handR', hips: [14, 24, 0], spine: [8, 10, 0], chest: [6, 14, 0], neck: [-8, -18, 0], head: [-8, -24, 0], armR: [-78, 0, -16], foreR: [-14, 0, 0], handR: [-60, 0, 0], armL: [30, 0, 30], foreL: [-50, 0, 0] },
  summon: { stepL: [0.2, 0.1], stepR: [-0.2, -0.1], y: -0.06, hips: [-4, 0, 0], spine: [-6, 0, 0], chest: [-12, 0, 0], neck: [2, 0, 0], head: [6, 0, 0], armL: [-60, 0, 76], foreL: [-40, 0, 0], handL: [-50, 0, 0], armR: [-60, 0, -76], foreR: [-40, 0, 0], handR: [-50, 0, 0] },
  collapse: { ...PLANT, hips: [12, 0, 0], spine: [8, 0, 0], chest: [4, 0, 0], neck: [-6, 0, 0], head: [-6, 0, 0], armL: [-96, 0, 10], foreL: [-26, 0, 0], handL: [40, 0, 0], armR: [-96, 0, -10], foreR: [-26, 0, 0], handR: [40, 0, 0] },
  lift: { stepL: [0.18, 0.24], stepR: [-0.18, -0.2, 0.06], y: -0.04, tip: 'handR', hips: [-4, 20, 0], spine: [-6, 8, 0], chest: [-10, 14, 0], neck: [-2, -18, 0], head: [-4, -24, 0], armR: [-120, 0, -20], foreR: [-28, 0, 0], handR: [-70, 0, 0], armL: [26, 0, 26], foreL: [-52, 0, 0] },
  crown: { stepL: [0.12, 0.06], stepR: [-0.13, -0.08], y: -0.02, hips: [0, 0, 0], spine: [-4, 0, 0], chest: [-10, 0, 0], neck: [8, 0, 0], head: [12, 0, 0], armL: [30, 0, 22], foreL: [-60, 0, -50], armR: [30, 0, -22], foreR: [-60, 0, 50] },

  // ── 앞 발차기의 왼발 판(여러 기체가 함께 쓴다) ──
  kneeUpL: { ...ARMS_L, stepR: [-0.03, 0.06, 0.03], y: -0.08, hips: [-4, -14, 4], spine: [6, 4, 0], chest: [10, 8, -2], neck: [-2, 4, 0], head: [-6, 6, 0], legL: [-112, 0, 4], shinL: [132, 0, 0], footL: [18, 0, 0] },
  frontKickL: { ...ARMS_L, tip: 'footL', stepR: [-0.03, 0.1, 0.06], y: -0.05, hips: [-14, -26, 4], spine: [8, 8, 0], chest: [12, 14, -2], neck: [-2, 8, 0], head: [-6, 8, 0], legL: [-98, 0, 6], shinL: [16, 0, 0], footL: [4, 0, 0] },
  bootStomp: { ...P.frontKick, ...ARMS_R, stepL: [0.03, 0.0, 0.0], hips: [-22, 20, -4], footR: [-16, 0, 0] },
  wideGuard: { ...STAND, hips: [8, -10, 0], spine: [6, 0, 0], chest: [4, 0, 0], neck: [-6, 0, 0], head: [-8, 0, 0], armL: [-60, 0, 50], foreL: [-60, 0, 0], armR: [-60, 0, -50], foreR: [-60, 0, 0] },
} satisfies Record<string, Pose>;
