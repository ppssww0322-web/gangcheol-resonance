import { heavy, light, M } from './kit';
import { KIT_MOVES, KIT_PROJECTILES } from './kits';
import type { Hit, Move, ProjectileKind } from './types';

const CORE: Readonly<Record<string, Move>> = {
  // ── 강림: 권투. 한 방이 크고 앞으로 밀고 들어간다 ──
  g_l1: { total: 24, cancel: 8, lunge: { from: 1, to: 6, speed: 2900 }, hits: [light({ area: 'face', from: 5, damage: 290 })] },
  g_l2: { total: 25, cancel: 8, lunge: { from: 1, to: 6, speed: 2400 }, hits: [light({ area: 'jawL', from: 5, damage: 290 })] },
  g_l3: { total: 32, cancel: 14, lunge: { from: 1, to: 11, speed: 2000 }, hits: [light({ area: 'face', from: 6, damage: 190 }), light({ area: 'jawL', from: 11, damage: 250, stop: 6, stun: 42 })] },
  g_l4: { total: 36, cancel: 14, lunge: { from: 2, to: 10, speed: 2400 }, hits: [light({ area: 'jawR', from: 9, damage: 460, stun: 44, stop: 8, guard: 80 })] },
  g_neutral: { total: 54, cancel: 24, lunge: { from: 3, to: 16, speed: 2400 }, quake: { at: 17, size: 12, ahead: 1.1 * M }, hits: [heavy({ area: 'crown', from: 17, damage: 980, react: 'slam', push: 700, lift: 1900, stop: 15 })] },
  g_push: { total: 46, cancel: 18, lunge: { from: 3, to: 11, speed: 3000 }, hits: [heavy({ area: 'face', from: 12, damage: 920, push: 4300 })] },
  g_pull: { total: 42, cancel: 16, lunge: { from: 3, to: 10, speed: 2000 }, hits: [heavy({ area: 'gut', from: 11, damage: 570, react: 'stagger', push: -900, lift: 0, stun: 46, stop: 10, reach: 2.8 * M })] },
  g_launch: { total: 40, cancel: 14, lunge: { from: 2, to: 8, speed: 2400 }, hits: [heavy({ area: 'chin', from: 9, damage: 530, react: 'launch', push: 350, lift: 3300, stop: 11 })] },
  // 갈래 동작: 앞 팔꿈치 / 뒤 몸통 연타 / 옆 회전 등주먹 → 쓸기 / 한 박자 쉬고 모아치기
  g_elbow: { total: 32, cancel: 12, lunge: { from: 1, to: 8, speed: 3300 }, hits: [light({ area: 'gut', from: 8, damage: 470, stun: 34, stop: 8, guard: 90 })] },
  g_body: { total: 38, cancel: 20, lunge: { from: 1, to: 17, speed: 1800 }, hits: [light({ area: 'flankL', from: 6, damage: 180 }), light({ area: 'flankR', from: 11, damage: 180 }), light({ area: 'flankL', from: 17, damage: 270, stun: 36, stop: 7, guard: 70 })] },
  g_spin: { total: 36, cancel: 15, lunge: { from: 2, to: 10, speed: 2500 }, hits: [light({ area: 'jawL', from: 11, damage: 450, stun: 36, stop: 8, width: 1.6 * M, guard: 80 })] },
  g_sweep: { total: 46, cancel: 20, lunge: { from: 3, to: 11, speed: 2400 }, hits: [heavy({ area: 'leg', feel: 'foot', from: 12, damage: 870, react: 'slam', push: 1300, lift: 1500, stop: 13, width: 1.8 * M })] },
  g_charged: { total: 54, cancel: 24, lunge: { from: 8, to: 17, speed: 3800 }, armor: { from: 3, to: 16 }, hits: [heavy({ area: 'gut', from: 17, damage: 1290, push: 5200, lift: 1300, stop: 18, guard: 320 })] },
  g_dash: { total: 32, cancel: 12, lunge: { from: 1, to: 7, speed: 3000 }, hits: [light({ area: 'jawL', from: 7, damage: 390, stun: 34, stop: 8, guard: 70 })] },
  g_step: { total: 30, cancel: 11, lunge: { from: 1, to: 7, speed: 4200 }, hits: [light({ area: 'jawR', from: 7, damage: 350, stun: 34, stop: 6, width: 1.3 * M })] },
  // 땅 부수기: 공중제비를 돌아 주먹을 바닥에 꽂는다. 주변이 함께 깨져 옆에 있어도 맞는다
  g_quake: { total: 66, cancel: 38, lunge: { from: 6, to: 25, speed: 2200 }, armor: { from: 8, to: 25 }, quake: { at: 26, size: 24, ahead: 0.9 * M }, hits: [heavy({ area: 'gut', from: 26, to: 29, damage: 1440, react: 'launch', push: 500, lift: 3500, stop: 18, reach: 2.7 * M, width: 2.2 * M, height: 1.3 * M, guard: 340 })] },
  g_a1: { total: 26, cancel: 8, lunge: { from: 1, to: 6, speed: 3000 }, hits: [light({ area: 'face', from: 5, damage: 260, lift: 900 })] },
  g_a2: { total: 28, cancel: 12, lunge: { from: 1, to: 9, speed: 2600 }, hits: [light({ area: 'jawL', from: 5, damage: 180, lift: 900 }), light({ area: 'jawR', from: 9, damage: 180, lift: 1000 })] },
  g_a3: { total: 43, cancel: 18, lunge: { from: 2, to: 13, speed: 2600 }, hits: [heavy({ area: 'crown', from: 13, damage: 780, react: 'slam', push: 1500, lift: -4200, stop: 14 })] },
  g_shot: { total: 22, cancel: 12, hits: [], shots: [{ at: 7, kind: 'g_bolt', spread: 0 }] },
  // 스킬 1: 약한 공격을 버티며 돌진하는 삼연격
  g_skill1: {
    total: 62, cancel: 50, cost: 250, lunge: { from: 9, to: 32, speed: 3700 }, armor: { from: 1, to: 30 },
    hits: [light({ area: 'jawL', from: 14, to: 20, damage: 330, stun: 30, stop: 6 }), light({ area: 'jawR', from: 23, to: 26, damage: 330, stun: 30, stop: 6 }), heavy({ area: 'face', from: 33, to: 37, damage: 1180, push: 4600, lift: 1700, stop: 17, guard: 260 })],
  },
  // 스킬 2: 땅을 내리쳐 앞으로 갈라지며 뻗는 바위 줄기. 뛰면 피할 수 있다
  g_skill2: { total: 60, cancel: 46, cost: 250, hits: [], quake: { at: 22, size: 16, ahead: 0.9 * M }, shots: [{ at: 22, kind: 'g_rift', spread: 0 }] },
  g_ult: { total: 78, cancel: 999, cost: 1000, lunge: { from: 22, to: 46, speed: 4800 }, hits: [heavy({ area: 'gut', from: 24, to: 46, damage: 310, reach: 2.2 * M, react: 'stagger', stop: 18, guard: 350, ult: true })] },

  // ── 유화: 발차기. 한 방은 작지만 빠르고 타수가 많다 ──
  y_l1: { total: 21, cancel: 7, lunge: { from: 1, to: 5, speed: 3300 }, hits: [light({ area: 'gut', feel: 'foot', from: 4, damage: 260, reach: 2.1 * M })] },
  y_l2: { total: 24, cancel: 10, lunge: { from: 1, to: 8, speed: 2600 }, hits: [light({ area: 'jawL', feel: 'foot', from: 4, damage: 150, reach: 2.1 * M }), light({ area: 'jawR', feel: 'foot', from: 8, damage: 150, reach: 2.1 * M })] },
  y_l3: { total: 28, cancel: 11, lunge: { from: 1, to: 8, speed: 2500 }, hits: [light({ area: 'gut', feel: 'foot', from: 7, damage: 330, reach: 2.2 * M, stop: 5, stun: 40 })] },
  y_l4: { total: 36, cancel: 18, lunge: { from: 1, to: 15, speed: 2000 }, hits: [light({ area: 'jawR', feel: 'foot', from: 6, damage: 150 }), light({ area: 'jawL', feel: 'foot', from: 10, damage: 150 }), light({ area: 'jawL', feel: 'foot', from: 14, damage: 210, stun: 42, stop: 7, guard: 70 })] },
  y_neutral: { total: 50, cancel: 22, lunge: { from: 3, to: 15, speed: 2500 }, quake: { at: 16, size: 10, ahead: 1.1 * M }, hits: [heavy({ area: 'crown', feel: 'foot', from: 16, damage: 980, react: 'slam', push: 700, lift: 1900, stop: 14, reach: 2.4 * M })] },
  y_push: { total: 42, cancel: 16, lunge: { from: 3, to: 10, speed: 3100 }, hits: [heavy({ area: 'gut', feel: 'foot', from: 11, damage: 940, push: 4200, reach: 2.5 * M })] },
  y_pull: { total: 40, cancel: 15, lunge: { from: 3, to: 9, speed: 2000 }, hits: [heavy({ area: 'leg', feel: 'foot', from: 10, damage: 540, react: 'stagger', push: -900, lift: 0, stun: 46, stop: 9, reach: 3 * M })] },
  y_launch: { total: 38, cancel: 13, lunge: { from: 2, to: 7, speed: 2600 }, hits: [heavy({ area: 'chin', feel: 'foot', from: 8, damage: 500, react: 'launch', push: 350, lift: 3350, stop: 10, reach: 2.4 * M })] },
  // 갈래 동작: 앞 무릎 / 뒤 아랫발 연타 / 옆 뒤돌려차기 → 쓸기 / 한 박자 쉬고 모아차기
  y_knee: { total: 30, cancel: 11, lunge: { from: 1, to: 7, speed: 3600 }, hits: [light({ area: 'gut', feel: 'foot', from: 7, damage: 450, stun: 34, stop: 7, guard: 80 })] },
  y_low: { total: 36, cancel: 18, lunge: { from: 1, to: 15, speed: 1900 }, hits: [light({ area: 'leg', feel: 'foot', from: 5, damage: 160, reach: 2.1 * M }), light({ area: 'leg', feel: 'foot', from: 10, damage: 160, reach: 2.1 * M }), light({ area: 'flankR', feel: 'foot', from: 15, damage: 270, reach: 2.2 * M, stun: 36, stop: 6, guard: 60 })] },
  y_heel: { total: 35, cancel: 14, lunge: { from: 2, to: 9, speed: 2700 }, hits: [light({ area: 'jawL', feel: 'foot', from: 10, damage: 440, stun: 36, stop: 7, reach: 2.3 * M, width: 1.7 * M, guard: 70 })] },
  y_sweep: { total: 43, cancel: 18, lunge: { from: 3, to: 10, speed: 2500 }, hits: [heavy({ area: 'leg', feel: 'foot', from: 11, damage: 860, react: 'slam', push: 1300, lift: 1500, stop: 12, reach: 2.4 * M, width: 1.9 * M })] },
  y_charged: { total: 50, cancel: 22, lunge: { from: 7, to: 15, speed: 4100 }, armor: { from: 3, to: 14 }, hits: [heavy({ area: 'gut', feel: 'foot', from: 15, damage: 1270, push: 5200, lift: 1300, stop: 17, reach: 2.5 * M, guard: 300 })] },
  y_dash: { total: 30, cancel: 11, lunge: { from: 1, to: 6, speed: 3400 }, hits: [light({ area: 'face', feel: 'foot', from: 6, damage: 370, stun: 34, stop: 7, guard: 60 })] },
  y_step: { total: 28, cancel: 10, lunge: { from: 1, to: 6, speed: 4500 }, hits: [light({ area: 'jawR', feel: 'foot', from: 6, damage: 340, reach: 2.2 * M, stun: 34, stop: 5, width: 1.4 * M })] },
  // 땅 부수기: 두 바퀴 돌아 뒤꿈치로 바닥을 내려찍는다
  y_quake: { total: 62, cancel: 36, lunge: { from: 5, to: 23, speed: 2500 }, armor: { from: 8, to: 23 }, quake: { at: 24, size: 21, ahead: 1.1 * M }, hits: [heavy({ area: 'crown', feel: 'foot', from: 24, to: 27, damage: 1420, react: 'launch', push: 500, lift: 3500, stop: 17, reach: 2.8 * M, width: 2 * M, height: 1.3 * M, guard: 320 })] },
  y_a1: { total: 23, cancel: 7, lunge: { from: 1, to: 5, speed: 3400 }, hits: [light({ area: 'gut', feel: 'foot', from: 4, damage: 230, lift: 900 })] },
  y_a2: { total: 30, cancel: 15, lunge: { from: 1, to: 12, speed: 2700 }, hits: [light({ area: 'jawL', feel: 'foot', from: 4, damage: 120, lift: 850 }), light({ area: 'jawR', feel: 'foot', from: 8, damage: 120, lift: 850 }), light({ area: 'gut', feel: 'foot', from: 12, damage: 140, lift: 1000 })] },
  y_a3: { total: 41, cancel: 17, lunge: { from: 2, to: 12, speed: 2800 }, hits: [heavy({ area: 'crown', feel: 'foot', from: 12, damage: 800, react: 'slam', push: 1500, lift: -4200, stop: 13 })] },
  y_shot: { total: 21, cancel: 11, hits: [], shots: [{ at: 6, kind: 'y_petal', spread: 0 }] },
  // 스킬 1: 회전하며 파고드는 연속 발차기, 끝에 띄운다
  y_skill1: {
    total: 60, cancel: 42, cost: 250, lunge: { from: 7, to: 38, speed: 3200 },
    hits: [light({ area: 'jawL', feel: 'foot', from: 11, to: 15, damage: 210, stun: 26 }), light({ area: 'jawR', feel: 'foot', from: 17, to: 20, damage: 210, stun: 26 }), light({ area: 'jawL', feel: 'foot', from: 23, to: 26, damage: 210, stun: 26 }), light({ area: 'jawL', feel: 'foot', from: 29, to: 32, damage: 210, stun: 26 }), heavy({ area: 'chin', feel: 'foot', from: 37, to: 40, damage: 970, react: 'launch', push: 900, lift: 3300, stop: 14, guard: 200 })],
  },
  // 스킬 2: 불꽃 고리를 차 보낸다. 끝까지 갔다가 되돌아오며 등 뒤에서 또 친다
  y_skill2: { total: 48, cancel: 38, cost: 250, hits: [], shots: [{ at: 17, kind: 'y_hoop', spread: 0 }] },
  y_ult: { total: 74, cancel: 999, cost: 1000, lunge: { from: 20, to: 44, speed: 5000 }, hits: [heavy({ area: 'gut', feel: 'foot', from: 22, to: 44, damage: 340, reach: 2.2 * M, react: 'stagger', stop: 17, guard: 350, ult: true })] },

  // ── 공용 잡기: 붙잡은 뒤 던진다. 가드를 무시하지만 첫 동작이 느리다 ──
  grab: {
    total: 46, cancel: 999, lunge: { from: 3, to: 9, speed: 2000 },
    hits: [light({ area: 'face', from: 10, to: 13, damage: 150, reach: 1.7 * M, stun: 40, push: 0, stop: 8, throw: true }), heavy({ area: 'face', from: 26, to: 28, damage: 1300, reach: 3 * M, push: 3800, lift: 1900, stop: 14, throw: true })],
  },
};

/** 지원 기체가 쓰는 스킬 1. 본체가 쓸 때보다 약하고 늦게 나온다. */
const HELP_POWER = 55;
const HELP_DELAY = 10;
function helper(m: Move): Move {
  const late = <T extends { readonly from: number; readonly to: number }>(r: T): T => ({ ...r, from: r.from + HELP_DELAY, to: r.to + HELP_DELAY });
  return {
    total: m.total + HELP_DELAY + 6, cancel: 0,
    hits: m.hits.map((h) => ({ ...late(h), damage: Math.round((h.damage * HELP_POWER) / 1000) * 10, push: h.react === 'blow' ? 2400 : h.push })),
    ...(m.lunge ? { lunge: late(m.lunge) } : {}), ...(m.gap ? { gap: m.gap } : {}),
    ...(m.quake ? { quake: { ...m.quake, at: m.quake.at + HELP_DELAY } } : {}),
    ...(m.shots ? { shots: m.shots.map((x) => ({ ...x, at: x.at + HELP_DELAY, kind: `help_${x.kind}` })) } : {}),
  };
}
const ALL: Readonly<Record<string, Move>> = { ...CORE, ...KIT_MOVES };
export const MOVES: Readonly<Record<string, Move>> = { ...ALL, ...Object.fromEntries(Object.entries(ALL).filter(([id]) => id.endsWith('_skill1')).map(([id, m]) => [`help_${id}`, helper(m)])) };

/** 코어 대시가 닿았을 때. 여기서 연타로 바로 이어진다. */
export const DASH_HIT: Hit = light({ from: 0, damage: 180, stun: 30, push: 500, stop: 6, guard: 60 });

const CORE_PROJECTILES: Readonly<Record<string, ProjectileKind>> = {
  g_bolt: { speed: 4300, turn: 3, life: 70, radius: 0.35 * M, small: true, look: 'fist', times: 1, every: 1, hit: light({ feel: 'blast', from: 0, damage: 150, stun: 15, push: 400, stop: 2, guard: 25 }) },
  y_petal: { speed: 4700, turn: 4, life: 66, radius: 0.35 * M, small: true, look: 'petal', times: 1, every: 1, hit: light({ feel: 'blast', from: 0, damage: 150, stun: 14, push: 400, stop: 2, guard: 25 }) },
  g_rift: { speed: 3700, turn: 3, life: 52, radius: 0.9 * M, small: false, ground: true, times: 1, every: 1, hit: heavy({ area: 'gut', feel: 'blast', from: 0, damage: 1600, react: 'launch', push: 900, lift: 3300, stop: 13, guard: 280 }) },
  y_hoop: { speed: 4300, turn: 2, life: 110, back: 24, radius: 0.85 * M, small: false, look: 'hoop', times: 2, every: 7, hit: light({ feel: 'blast', from: 0, damage: 470, stun: 40, push: 300, stop: 5, guard: 70 }) },
};
const KINDS: Readonly<Record<string, ProjectileKind>> = { ...CORE_PROJECTILES, ...KIT_PROJECTILES };
export const PROJECTILES: Readonly<Record<string, ProjectileKind>> = { ...KINDS, ...Object.fromEntries(Object.entries(KINDS).map(([id, k]) => [`help_${id}`, { ...k, hit: { ...k.hit, damage: Math.round((k.hit.damage * HELP_POWER) / 1000) * 10 } }])) };
