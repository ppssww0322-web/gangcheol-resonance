import type { Hit, Move, ProjectileKind } from './types';

const M = 10000;
type HitInput = Partial<Hit> & Pick<Hit, 'from' | 'damage'>;

/** 가벼운 한 대. 적지 않은 값은 이 기본값을 쓴다. */
const light = (h: HitInput): Hit => ({
  to: h.from + 2, reach: 1.9 * M, width: 0.9 * M, height: 1.5 * M,
  react: 'stagger', stun: 24, push: 650, lift: 0, stop: 4, guard: 45, ...h,
});
/** 묵직한 마무리. */
const heavy = (h: HitInput): Hit => ({
  to: h.from + 3, reach: 2.3 * M, width: 1.1 * M, height: 1.9 * M,
  react: 'blow', stun: 50, push: 3600, lift: 1500, stop: 13, guard: 150, ...h,
});

export const MOVES: Readonly<Record<string, Move>> = {
  // ── 강림: 권투. 한 방이 크고 앞으로 밀고 들어간다 ──
  g_l1: { total: 24, cancel: 8, lunge: { from: 1, to: 6, speed: 2900 }, hits: [light({ from: 5, damage: 280 })] },
  g_l2: { total: 25, cancel: 8, lunge: { from: 1, to: 6, speed: 2400 }, hits: [light({ from: 5, damage: 280 })] },
  g_l3: { total: 32, cancel: 14, lunge: { from: 1, to: 11, speed: 2000 }, hits: [light({ from: 6, damage: 180 }), light({ from: 11, damage: 240, stop: 6 })] },
  g_l4: { total: 36, cancel: 14, lunge: { from: 2, to: 10, speed: 2400 }, hits: [light({ from: 9, damage: 450, stun: 32, stop: 8, guard: 80 })] },
  g_neutral: { total: 48, cancel: 20, lunge: { from: 3, to: 12, speed: 2400 }, hits: [heavy({ from: 13, damage: 950, react: 'slam', push: 700, lift: 1900, stop: 15 })] },
  g_push: { total: 46, cancel: 18, lunge: { from: 3, to: 11, speed: 3000 }, hits: [heavy({ from: 12, damage: 890, push: 4300 })] },
  g_pull: { total: 42, cancel: 16, lunge: { from: 3, to: 10, speed: 2000 }, hits: [heavy({ from: 11, damage: 550, react: 'stagger', push: -900, lift: 0, stun: 46, stop: 10, reach: 2.8 * M })] },
  g_launch: { total: 40, cancel: 14, lunge: { from: 2, to: 8, speed: 2400 }, hits: [heavy({ from: 9, damage: 510, react: 'launch', push: 350, lift: 3300, stop: 11 })] },
  g_a1: { total: 26, cancel: 8, lunge: { from: 1, to: 6, speed: 3000 }, hits: [light({ from: 5, damage: 250, lift: 900 })] },
  g_a2: { total: 28, cancel: 12, lunge: { from: 1, to: 9, speed: 2600 }, hits: [light({ from: 5, damage: 170, lift: 900 }), light({ from: 9, damage: 170, lift: 1000 })] },
  g_a3: { total: 40, cancel: 18, lunge: { from: 2, to: 10, speed: 2600 }, hits: [heavy({ from: 10, damage: 760, react: 'slam', push: 1500, lift: -4200, stop: 14 })] },
  g_shot: { total: 22, cancel: 12, hits: [], shots: [{ at: 7, kind: 'g_bolt', spread: 0 }] },
  // 스킬 1: 약한 공격을 버티며 돌진하는 삼연격
  g_skill1: {
    total: 62, cancel: 50, cost: 250, lunge: { from: 9, to: 32, speed: 3700 }, armor: { from: 1, to: 30 },
    hits: [light({ from: 14, to: 20, damage: 320, stun: 30, stop: 6 }), light({ from: 23, to: 26, damage: 320, stun: 30, stop: 6 }), heavy({ from: 33, to: 37, damage: 1150, push: 4600, lift: 1700, stop: 17, guard: 260 })],
  },
  // 스킬 2: 큰 파동탄
  g_skill2: { total: 54, cancel: 44, cost: 250, hits: [], shots: [{ at: 24, kind: 'g_wave', spread: 0 }] },
  g_ult: { total: 78, cancel: 999, cost: 600, lunge: { from: 22, to: 46, speed: 4800 }, hits: [heavy({ from: 24, to: 46, damage: 300, reach: 2.2 * M, react: 'stagger', stop: 18, guard: 350, ult: true })] },

  // ── 유화: 발차기. 한 방은 작지만 빠르고 타수가 많다 ──
  y_l1: { total: 21, cancel: 7, lunge: { from: 1, to: 5, speed: 3300 }, hits: [light({ from: 4, damage: 230, reach: 2.1 * M })] },
  y_l2: { total: 24, cancel: 10, lunge: { from: 1, to: 8, speed: 2600 }, hits: [light({ from: 4, damage: 130, reach: 2.1 * M }), light({ from: 8, damage: 130, reach: 2.1 * M })] },
  y_l3: { total: 28, cancel: 11, lunge: { from: 1, to: 8, speed: 2500 }, hits: [light({ from: 7, damage: 290, reach: 2.2 * M, stop: 5 })] },
  y_l4: { total: 36, cancel: 18, lunge: { from: 1, to: 15, speed: 2000 }, hits: [light({ from: 6, damage: 130 }), light({ from: 10, damage: 130 }), light({ from: 14, damage: 190, stun: 30, stop: 7, guard: 70 })] },
  y_neutral: { total: 44, cancel: 18, lunge: { from: 3, to: 11, speed: 2500 }, hits: [heavy({ from: 12, damage: 870, react: 'slam', push: 700, lift: 1900, stop: 14, reach: 2.4 * M })] },
  y_push: { total: 42, cancel: 16, lunge: { from: 3, to: 10, speed: 3100 }, hits: [heavy({ from: 11, damage: 830, push: 4200, reach: 2.5 * M })] },
  y_pull: { total: 40, cancel: 15, lunge: { from: 3, to: 9, speed: 2000 }, hits: [heavy({ from: 10, damage: 480, react: 'stagger', push: -900, lift: 0, stun: 46, stop: 9, reach: 3 * M })] },
  y_launch: { total: 38, cancel: 13, lunge: { from: 2, to: 7, speed: 2600 }, hits: [heavy({ from: 8, damage: 440, react: 'launch', push: 350, lift: 3350, stop: 10, reach: 2.4 * M })] },
  y_a1: { total: 23, cancel: 7, lunge: { from: 1, to: 5, speed: 3400 }, hits: [light({ from: 4, damage: 200, lift: 900 })] },
  y_a2: { total: 30, cancel: 15, lunge: { from: 1, to: 12, speed: 2700 }, hits: [light({ from: 4, damage: 110, lift: 850 }), light({ from: 8, damage: 110, lift: 850 }), light({ from: 12, damage: 120, lift: 1000 })] },
  y_a3: { total: 38, cancel: 17, lunge: { from: 2, to: 9, speed: 2800 }, hits: [heavy({ from: 9, damage: 710, react: 'slam', push: 1500, lift: -4200, stop: 13 })] },
  y_shot: { total: 21, cancel: 11, hits: [], shots: [{ at: 6, kind: 'y_petal', spread: 0 }] },
  // 스킬 1: 회전하며 파고드는 연속 발차기, 끝에 띄운다
  y_skill1: {
    total: 60, cancel: 42, cost: 250, lunge: { from: 7, to: 38, speed: 3200 },
    hits: [light({ from: 11, to: 15, damage: 190, stun: 26 }), light({ from: 17, to: 20, damage: 190, stun: 26 }), light({ from: 23, to: 26, damage: 190, stun: 26 }), light({ from: 29, to: 32, damage: 190, stun: 26 }), heavy({ from: 37, to: 40, damage: 860, react: 'launch', push: 900, lift: 3300, stop: 14, guard: 200 })],
  },
  // 스킬 2: 부채꼴 불꽃 날 5개
  y_skill2: { total: 48, cancel: 38, cost: 250, hits: [], shots: [-44, -22, 0, 22, 44].map((spread) => ({ at: 19, kind: 'y_blade', spread })) },
  y_ult: { total: 74, cancel: 999, cost: 600, lunge: { from: 20, to: 44, speed: 5000 }, hits: [heavy({ from: 22, to: 44, damage: 300, reach: 2.2 * M, react: 'stagger', stop: 17, guard: 350, ult: true })] },

  // ── 공용 잡기: 붙잡은 뒤 던진다. 가드를 무시하지만 첫 동작이 느리다 ──
  grab: {
    total: 46, cancel: 999, lunge: { from: 3, to: 9, speed: 2000 },
    hits: [light({ from: 10, to: 13, damage: 150, reach: 1.7 * M, stun: 40, push: 0, stop: 8, throw: true }), heavy({ from: 26, to: 28, damage: 1300, reach: 3 * M, push: 3800, lift: 1900, stop: 14, throw: true })],
  },
};

/** 코어 대시가 닿았을 때. 여기서 연타로 바로 이어진다. */
export const DASH_HIT: Hit = light({ from: 0, damage: 180, stun: 30, push: 500, stop: 6, guard: 60 });

export const PROJECTILES: Readonly<Record<string, ProjectileKind>> = {
  g_bolt: { speed: 4300, turn: 3, life: 70, radius: 0.35 * M, small: true, times: 1, every: 1, hit: light({ from: 0, damage: 150, stun: 15, push: 400, stop: 2, guard: 25 }) },
  y_petal: { speed: 4700, turn: 4, life: 66, radius: 0.35 * M, small: true, times: 1, every: 1, hit: light({ from: 0, damage: 130, stun: 14, push: 400, stop: 2, guard: 25 }) },
  g_wave: { speed: 3300, turn: 4, life: 90, radius: 1.1 * M, small: false, times: 4, every: 5, hit: light({ from: 0, damage: 430, stun: 34, push: 1100, stop: 5, guard: 90 }) },
  y_blade: { speed: 3900, turn: 2, life: 60, radius: 0.55 * M, small: false, times: 1, every: 1, hit: light({ from: 0, damage: 420, stun: 34, push: 700, stop: 4, guard: 70 }) },
  ice: { speed: 5200, turn: 3, life: 60, radius: 0.6 * M, small: false, times: 1, every: 1, hit: light({ from: 0, damage: 620, stun: 56, push: 300, stop: 9, guard: 120 }) },
};
