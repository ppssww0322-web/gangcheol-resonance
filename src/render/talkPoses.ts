import type { Gesture } from '../data/story';
import type { Pose } from './posesBase';

/**
 * 대화할 때의 몸짓. 싸움 자세 위에 덮어쓴다. 팔은 여기 적힌 각도로 바꾸고, 가슴·목·머리는 더한다.
 * STANCES는 기체마다 다른 서 있는 버릇, GESTURE_POSES는 대사에 적은 몸짓이다.
 */
const DOWN = { armL: [-6, 0, 15], foreL: [-26, 0, 0], handL: [-6, 0, 0], armR: [-2, 0, -15], foreR: [-24, 0, 0], handR: [-6, 0, 0] } as const;

export const STANCES: Readonly<Record<string, Pose>> = {
  gangrim: { ...DOWN, chest: [-4, 0, 0] },
  yuhwa: { armL: [-34, 0, 22], foreL: [-104, 0, -34], handL: [20, 0, 0], armR: [8, 0, -34], foreR: [-34, 0, 0], handR: [30, 0, 0], chest: [-4, 0, 0] },
  cheolsan: { armL: [18, 0, 50], foreL: [-86, 0, -30], armR: [18, 0, -50], foreR: [-86, 0, 30], chest: [-6, 0, 0] },
  seolrin: { armL: [-2, 0, 11], foreL: [-12, 0, 0], handL: [0, 0, 0], chest: [-8, 0, 0], neck: [-3, 0, 0] },
  heukjo: { armL: [6, 0, 20], foreL: [-18, 0, 0], armR: [10, 0, -20], foreR: [-14, 0, 0], neck: [6, 0, 0], head: [6, 0, 0] },
  bia: { armL: [-30, 0, 10], foreL: [-84, 0, -30], armR: [0, 0, -18], foreR: [-34, 0, 0] },
  noejin: { armL: [10, 0, 46], foreL: [-96, 0, -34], armR: [-20, 0, -44], foreR: [-104, 0, 0], chest: [-12, 0, 0] },
  mir: { armL: [34, 0, 18], foreL: [-58, 0, -28], armR: [34, 0, -18], foreR: [-58, 0, 28], chest: [6, 0, 0], neck: [6, 0, 0] },
  narae: { armL: [14, 0, 46], foreL: [-92, 0, -34], armR: [0, 0, -18], foreR: [-20, 0, 0], handR: [18, 0, 0], chest: [-6, 0, 0], head: [-5, 0, 0] },
  eunwol: { armL: [-52, 0, 10], foreL: [-122, 0, -20], handL: [-14, 0, 0], armR: [-24, 0, -8], foreR: [-82, 0, 48], head: [0, 0, 5] },
  yeoul: { armL: [-26, 0, 16], foreL: [-66, 0, -26], armR: [-26, 0, -16], foreR: [-66, 0, 26] },
  taehwang: { armL: [-10, 0, 30], foreL: [-46, 0, 0], handL: [24, 0, 0], armR: [2, 0, -26], foreR: [-20, 0, 0], chest: [-10, 0, 0], neck: [-3, 0, 0] },
};

export const GESTURE_POSES: Readonly<Record<Exclude<Gesture, '등장' | '승리'>, Pose>> = {
  주먹: { armL: [-54, 0, 18], foreL: [-116, 0, -8], handL: [-6, 0, 0], chest: [6, -10, 0], neck: [0, 6, 0], head: [2, 4, 0] },
  가리킴: { armL: [-80, 0, 6], foreL: [-10, 0, 0], handL: [0, 0, 0], chest: [5, -22, 0], neck: [0, 12, 0], head: [2, 10, 0] },
  펼침: { armL: [-34, 0, 44], foreL: [-54, 0, 10], handL: [34, 0, 0], armR: [-30, 0, -42], foreR: [-54, 0, -10], handR: [34, 0, 0], chest: [-6, 0, 0], head: [-3, 0, 0] },
  고개: { chest: [3, 0, 0] },
  팔짱: { armL: [-42, 0, 6], foreL: [-98, 0, -62], armR: [-36, 0, -6], foreR: [-92, 0, 62], chest: [-4, 0, 0], head: [-4, 0, 0] },
  숙임: { ...DOWN, spine: [6, 0, 0], chest: [10, 0, 0], neck: [12, 0, 0], head: [18, 0, 0] },
  외면: { ...DOWN, chest: [0, 8, 0], neck: [2, 16, 0], head: [5, 26, 0] },
  갸웃: { chest: [2, 0, 3], neck: [2, 0, 8], head: [2, 0, 15] },
};
/** 오른손에 든 것이 커서 오른팔은 그대로 두는 기체. */
export const RIGHT_BUSY: ReadonlySet<string> = new Set(['seolrin']);
