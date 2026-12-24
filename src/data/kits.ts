import { heavy, light, M, makeMoves } from './kit';
import type { Hit, Move, ProjectileKind } from './types';

/** 3단계에서 더한 10기의 기술. 강림(g)과 유화(y)는 moves.ts에 있다. */

/** 필살기 첫 타. 닿으면 컷신으로 넘어간다. */
const ult = (o: Partial<Hit> & { speed?: number; at?: number; gap?: number }): Move => {
  const { speed = 4900, at = 23, gap, ...hit } = o;
  return { total: at + 53, cancel: 999, cost: 600, lunge: { from: at - 2, to: at + 22, speed }, ...(gap ? { gap } : {}), hits: [heavy({ area: 'gut', from: at, to: at + 22, damage: 320, reach: 2.2 * M, react: 'stagger', stop: 18, guard: 350, ult: true, ...hit })] };
};
const shot = (kind: string, at: number, total: number, spreads: readonly number[] = [0]): Move => ({ total, cancel: at + 5, hits: [], shots: spreads.map((spread) => ({ at, kind, spread })) });

const CHEOLSAN = makeMoves({ key: 'c', tempo: 122, power: 128, reach: 0.35 * M, gap: 1.45 * M, drive: 88, feel: 'fist', tough: true, count: { body: 2 } }, {
  // 스킬 1: 뛰어올라 두 주먹으로 내리찍는다. 둘레가 함께 깨져 옆에 있어도 뜬다
  skill1: {
    total: 74, cancel: 52, cost: 250, gap: 1.4 * M, armor: { from: 1, to: 32 }, lunge: { from: 8, to: 30, speed: 3900 }, quake: { at: 33, size: 28, ahead: 1.2 * M },
    hits: [heavy({ area: 'crown', from: 33, to: 37, damage: 1950, react: 'launch', push: 700, lift: 3300, stop: 19, reach: 3 * M, width: 2.6 * M, height: 1.4 * M, guard: 420 })],
  },
  // 스킬 2: 굴뚝의 쇳물을 쏘아 올려 앞쪽 바닥 세 곳을 차례로 터뜨린다
  skill2: { total: 70, cancel: 58, cost: 250, hits: [], shots: [0, 1, 2].map((i) => ({ at: 18 + i * 7, kind: 'c_lava', spread: 0, ahead: (2.6 + i * 2.8) * M })) },
  shot: shot('c_slag', 12, 32),
  ult: ult({ speed: 4300, at: 27, reach: 2.6 * M, gap: 1.45 * M }),
});

const SEOLRIN = makeMoves({ key: 's', tempo: 104, power: 94, reach: 1.35 * M, gap: 2.35 * M, drive: 96, feel: 'ice', feels: { front: 'foot', a1: 'foot' }, count: { l3: 2, body: 3 } }, {
  // 스킬 1: 창끝이 여럿으로 보이는 연속 찌르기
  skill1: {
    total: 66, cancel: 52, cost: 250, gap: 2.35 * M, lunge: { from: 8, to: 40, speed: 2900 },
    hits: [...[13, 18, 23, 28, 33].map((from, i) => light({ area: i % 2 ? 'flankL' : 'gut', feel: 'ice', from, damage: 190, stun: 28, reach: 3.5 * M, stop: 3 })), heavy({ area: 'gut', feel: 'ice', from: 42, damage: 960, reach: 3.8 * M, push: 4700, stop: 16, guard: 240 })],
  },
  // 스킬 2: 상대 발밑에서 얼음 기둥이 솟는다. 바닥 표시를 보고 비키면 피할 수 있다
  skill2: { total: 52, cancel: 40, cost: 250, hits: [], shots: [{ at: 16, kind: 's_pillar', spread: 0, foe: true }] },
  shot: shot('s_shard', 8, 24, [-8, 8]),
  ult: ult({ feel: 'ice', reach: 3.3 * M, gap: 2.3 * M }),
});

const HEUKJO = makeMoves({ key: 'h', tempo: 88, power: 86, reach: 0.65 * M, gap: 1.7 * M, drive: 112, feel: 'blade', feels: { front: 'foot' }, count: { l2: 2, l4: 2, body: 3, spin: 2, a2: 2 } }, {
  // 스킬 1: 사라졌다가 상대 뒤에서 나타나 엇갈려 벤다
  skill1: {
    total: 58, cancel: 44, cost: 250, gap: 1.6 * M, warp: { at: 14, behind: 1.7 * M }, lunge: { from: 16, to: 34, speed: 2600 },
    hits: [light({ area: 'flankL', feel: 'blade', from: 22, to: 25, damage: 420, reach: 2.6 * M, stun: 32, stop: 7 }), heavy({ area: 'jawR', feel: 'blade', from: 34, to: 37, damage: 1190, reach: 2.8 * M, push: 3900, stop: 17, guard: 240 })],
  },
  // 스킬 2: 망토 깃을 두 겹의 부채꼴로 뿌린다
  skill2: { total: 50, cancel: 40, cost: 250, hits: [], shots: [...[-36, -12, 12, 36].map((spread) => ({ at: 14, kind: 'h_feather', spread })), ...[-24, 0, 24].map((spread) => ({ at: 24, kind: 'h_feather', spread }))] },
  shot: shot('h_dart', 6, 20),
  ult: ult({ feel: 'blade', speed: 5400, at: 20, reach: 2.6 * M, gap: 1.6 * M }),
});

const BIA = makeMoves({ key: 'b', tempo: 96, power: 100, reach: 0.15 * M, drive: 106, feel: 'foot', feels: { l1: 'fist', l2: 'fist', neutral: 'fist', charged: 'blast', push: 'blast', a3: 'blast' }, count: { l3: 2, body: 2 } }, {
  // 스킬 1: 등의 긴 포를 내려 한 발. 곧고 빠르며 세 번 꿰뚫는다
  skill1: { total: 70, cancel: 58, cost: 250, hits: [], shots: [{ at: 26, kind: 'b_shell', spread: 0, ahead: 1.6 * M }] },
  // 스킬 2: 드론이 추적탄 여섯 발을 나눠 쏜다
  skill2: { total: 46, cancel: 34, cost: 250, hits: [], shots: [60, -60, 40, -40, 20, -20].map((spread, i) => ({ at: 12 + i * 4, kind: 'b_drone', spread })) },
  shot: { total: 26, cancel: 16, hits: [], shots: [{ at: 6, kind: 'b_round', spread: 0 }, { at: 11, kind: 'b_round', spread: 0 }] },
  ult: ult({ feel: 'blast', speed: 4700 }),
});

const NOEJIN = makeMoves({ key: 'n', tempo: 78, power: 85, drive: 118, feel: 'fist', feels: { spin: 'foot', sweep: 'foot' }, count: { l2: 2, l3: 3, l4: 3, body: 4, a2: 3, dash: 2, step: 2 } }, {
  // 스킬 1: 북을 두드리듯 쉬지 않는 난타
  skill1: {
    total: 68, cancel: 56, cost: 250, lunge: { from: 6, to: 46, speed: 3300 },
    hits: [...[9, 13, 17, 21, 25, 29, 33, 37].map((from, i) => light({ area: (['jawL', 'jawR', 'gut', 'flankR'] as const)[i % 4]!, from, damage: 130, stun: 24, stop: 2, push: 420 })), heavy({ area: 'chin', feel: 'blast', from: 47, damage: 900, react: 'launch', push: 900, lift: 3200, stop: 16, guard: 200 })],
  },
  // 스킬 2: 상대가 선 자리에 벼락이 세 번 따라 떨어진다
  skill2: { total: 54, cancel: 44, cost: 250, hits: [], shots: [0, 1, 2].map((i) => ({ at: 12 + i * 13, kind: 'n_thunder', spread: 0, foe: true })) },
  shot: shot('n_spark', 5, 17),
  ult: ult({ speed: 5600, at: 18 }),
});

const MIR = makeMoves({ key: 'm', tempo: 108, power: 102, reach: 0.15 * M, gap: 1.35 * M, feel: 'fist', feels: { spin: 'foot', sweep: 'foot', pull: 'foot' }, count: { l3: 2, body: 3 }, tough: true }, {
  // 스킬 1: 멀리서 낚아채 땅에 메친다. 가드를 무시하지만 뛰면 피한다
  skill1: {
    total: 74, cancel: 60, cost: 250, armor: { from: 6, to: 20 }, lunge: { from: 10, to: 22, speed: 4300 }, quake: { at: 45, size: 17, ahead: 1.1 * M },
    hits: [light({ area: 'face', from: 21, to: 26, damage: 260, reach: 2.6 * M, height: 1.1 * M, stun: 44, push: 0, stop: 10, throw: true }), heavy({ area: 'crown', from: 45, to: 47, damage: 1690, reach: 3 * M, react: 'slam', push: 900, lift: 2300, stop: 18, throw: true })],
  },
  // 스킬 2: 꼬리로 둘레를 두 바퀴 쓸어 낸다. 등 뒤만 아니면 어디든 닿는다
  skill2: {
    total: 60, cancel: 46, cost: 250, armor: { from: 1, to: 24 }, lunge: { from: 8, to: 28, speed: 2400 },
    hits: [light({ area: 'leg', feel: 'foot', from: 16, to: 19, damage: 480, reach: 3.2 * M, width: 2.8 * M, stun: 34, stop: 8, push: -500 }), heavy({ area: 'leg', feel: 'foot', from: 30, to: 33, damage: 1010, reach: 3.4 * M, width: 3 * M, react: 'launch', push: 1200, lift: 2900, stop: 15, guard: 220 })],
  },
  // 전용 잡기: 공용보다 멀리, 더 아프게
  grab: {
    total: 48, cancel: 999, lunge: { from: 3, to: 10, speed: 2900 },
    hits: [light({ area: 'face', from: 9, to: 13, damage: 200, reach: 2.2 * M, stun: 42, push: 0, stop: 8, throw: true }), heavy({ area: 'crown', from: 28, to: 30, damage: 1650, reach: 3 * M, react: 'slam', push: 1300, lift: 2500, stop: 16, throw: true })],
  },
  shot: shot('m_flame', 9, 26),
  ult: ult({ speed: 4600, at: 25 }),
});

const NARAE = makeMoves({ key: 'r', tempo: 90, power: 88, reach: 0.15 * M, drive: 112, feel: 'foot', feels: { spin: 'blade', sweep: 'blade' }, count: { l2: 2, body: 2, a1: 2, a2: 3, spin: 2 } }, {
  // 스킬 1: 솟구쳤다가 발톱으로 내리꽂는다. 공중에서도 쓸 수 있다
  skill1: {
    total: 60, cancel: 42, cost: 250, rise: { from: 4, to: 14, speed: 2700 }, lunge: { from: 20, to: 36, speed: 5200 },
    hits: [heavy({ area: 'crown', feel: 'foot', from: 27, to: 38, damage: 1640, react: 'slam', push: 1500, lift: 2600, stop: 17, reach: 2.2 * M, width: 1.4 * M, height: 2.2 * M, guard: 260 })],
  },
  // 스킬 2: 날아오르며 깃을 비처럼 쏟는다
  skill2: { total: 58, cancel: 48, cost: 250, hits: [], rise: { from: 3, to: 12, speed: 2300 }, shots: [-30, 30, -15, 15, 0, -24, 24, 0].map((spread, i) => ({ at: 15 + i * 3, kind: 'r_quill', spread })) },
  shot: shot('r_plume', 6, 20),
  ult: ult({ feel: 'foot', speed: 5300, at: 20 }),
});

const EUNWOL = makeMoves({ key: 'e', tempo: 92, power: 86, reach: 0.1 * M, drive: 108, feel: 'blade', feels: { l3: 'foot', front: 'foot', sweep: 'foot', launch: 'foot' }, count: { l2: 2, l4: 2, body: 3, a2: 2 } }, {
  // 스킬 1: 분신 둘이 양옆에서 할퀴는 사이 본체가 뒤로 돌아가 친다
  skill1: {
    total: 62, cancel: 48, cost: 250, clones: [{ at: 8, angle: 230, move: 'e_clone' }, { at: 14, angle: -230, move: 'e_clone' }], warp: { at: 26, behind: 1.6 * M }, lunge: { from: 28, to: 40, speed: 2600 },
    hits: [heavy({ area: 'chin', feel: 'blade', from: 39, to: 43, damage: 890, react: 'launch', push: 600, lift: 3200, stop: 15, guard: 190 })],
  },
  clone: { total: 42, cancel: 0, lunge: { from: 4, to: 16, speed: 2600 }, hits: [light({ area: 'flankL', feel: 'blade', from: 14, to: 18, damage: 370, stun: 44, stop: 5 })] },
  // 스킬 2: 느리게 쫓는 여우불 다섯. 상대가 피하는 동안 파고들 틈을 만든다
  skill2: { total: 44, cancel: 30, cost: 250, hits: [], shots: [-110, -55, 0, 55, 110].map((spread, i) => ({ at: 12 + i * 2, kind: 'e_foxfire', spread })) },
  shot: shot('e_charm', 7, 21),
  ult: ult({ feel: 'blade', speed: 5200, at: 21 }),
});

const YEOUL = makeMoves({ key: 'w', tempo: 105, power: 100, reach: 0.25 * M, gap: 1.35 * M, feel: 'shield', feels: { sweep: 'foot', pull: 'foot' }, count: { l3: 2, body: 2, spin: 2 } }, {
  // 스킬 1: 두 방패를 맞대고 밀고 들어간다. 약한 공격은 모두 튕겨 낸다
  skill1: {
    total: 62, cancel: 48, cost: 250, gap: 1.3 * M, armor: { from: 1, to: 40 }, lunge: { from: 8, to: 38, speed: 4100 },
    hits: [light({ area: 'gut', feel: 'shield', from: 14, to: 32, damage: 430, reach: 2.2 * M, stun: 34, stop: 8, guard: 160, push: 1500 }), heavy({ area: 'face', feel: 'shield', from: 39, to: 43, damage: 1190, reach: 2.7 * M, push: 5000, stop: 17, guard: 280 })],
  },
  // 스킬 2: 방패를 세우고 기다린다. 이때 맞으면 피해 없이 받아 물살로 되갚는다
  skill2: { total: 50, cancel: 46, cost: 250, hits: [], counter: { from: 3, to: 34, move: 'w_riposte' } },
  riposte: {
    total: 56, cancel: 36, lunge: { from: 3, to: 14, speed: 3800 }, gap: 1.3 * M,
    hits: [heavy({ area: 'gut', feel: 'shield', from: 13, to: 18, damage: 1780, reach: 2.8 * M, width: 2 * M, react: 'launch', push: 1100, lift: 3300, stop: 20, guard: 300 })],
  },
  shot: shot('w_ripple', 9, 25),
  ult: ult({ feel: 'shield', speed: 4700, at: 24 }),
});

const TAEHWANG = makeMoves({ key: 't', tempo: 113, power: 106, reach: 0.4 * M, gap: 1.6 * M, drive: 94, feel: 'fist', feels: { charged: 'blast', push: 'blast', quake: 'blast' }, count: { body: 2 }, tough: true }, {
  // 스킬 1: 상대 자리에 중력 구슬을 연다. 끌려 들어가면 터지며 솟는다
  skill1: { total: 64, cancel: 50, cost: 250, hits: [], shots: [{ at: 20, kind: 't_well', spread: 0, foe: true }] },
  // 스킬 2: 고리 조각 다섯이 늦게 출발하는 창이 되어 날아간다
  skill2: { total: 60, cancel: 46, cost: 250, hits: [], shots: [0, -28, 28, -56, 56].map((spread, i) => ({ at: 16 + i * 5, kind: 't_shard', spread })) },
  shot: shot('t_orb', 10, 28),
  ult: ult({ speed: 4400, at: 26, reach: 2.6 * M, gap: 1.55 * M }),
});

export const KIT_MOVES: Readonly<Record<string, Move>> = { ...CHEOLSAN, ...SEOLRIN, ...HEUKJO, ...BIA, ...NOEJIN, ...MIR, ...NARAE, ...EUNWOL, ...YEOUL, ...TAEHWANG };

/** 견제용 작은 탄. 대시로 뚫린다. */
const small = (speed: number, damage: number, o: Partial<ProjectileKind> = {}): ProjectileKind => ({ speed, turn: 3, life: 68, radius: 0.35 * M, small: true, times: 1, every: 1, hit: light({ feel: 'blast', from: 0, damage, stun: 15, push: 400, stop: 2, guard: 25 }), ...o });
/** 스킬로 쏘는 큰 탄. */
const large = (speed: number, damage: number, o: Partial<ProjectileKind> = {}, hit: Partial<Hit> = {}): ProjectileKind => ({ speed, turn: 2, life: 62, radius: 0.5 * M, small: false, times: 1, every: 1, hit: light({ feel: 'blast', from: 0, damage, stun: 32, push: 600, stop: 4, guard: 60, ...hit }), ...o });
/** 바닥에서 터지는 것. arm 프레임 동안 표시만 보인다. */
const burst = (arm: number, radius: number, damage: number, o: Partial<ProjectileKind>, hit: Partial<Hit> = {}): ProjectileKind => ({ speed: 0, turn: 0, life: arm + 16, radius, small: false, ground: true, arm, times: 1, every: 1, hit: heavy({ area: 'chin', feel: 'blast', from: 0, damage, react: 'launch', push: 500, lift: 3200, stop: 12, guard: 220, ...hit }), ...o });

export const KIT_PROJECTILES: Readonly<Record<string, ProjectileKind>> = {
  c_slag: small(3500, 210, { radius: 0.5 * M, turn: 2 }),
  c_lava: burst(14, 1.5 * M, 780, { look: 'lava' }, { lift: 2700, stop: 10 }),
  s_shard: small(5000, 100, { turn: 2 }),
  s_pillar: burst(28, 1.35 * M, 1580, { look: 'spike', life: 58 }, { feel: 'ice', lift: 3400, stop: 15 }),
  h_dart: small(5400, 135, { turn: 2 }),
  h_feather: large(4700, 290, { radius: 0.42 * M }, { feel: 'blade', stun: 26, stop: 3 }),
  b_round: small(5600, 140, { turn: 3 }),
  b_shell: large(7600, 680, { radius: 0.75 * M, turn: 1, times: 3, every: 5, life: 44 }, { stun: 40, stop: 7, guard: 130, push: 900 }),
  b_drone: large(3500, 290, { radius: 0.4 * M, turn: 13, life: 84 }, { stun: 24, stop: 3, guard: 40 }),
  n_spark: small(6000, 115, { turn: 2, life: 50 }),
  n_thunder: burst(19, 1.15 * M, 600, { look: 'bolt', life: 27 }, { lift: 1900, stop: 9, guard: 120 }),
  m_flame: small(3900, 175, { radius: 0.45 * M, turn: 5 }),
  r_plume: small(5000, 140, { turn: 5 }),
  r_quill: large(4500, 225, { radius: 0.42 * M, turn: 4 }, { feel: 'blade', stun: 24, stop: 3, guard: 40 }),
  e_charm: small(4300, 145, { turn: 7 }),
  e_foxfire: large(2500, 330, { radius: 0.5 * M, turn: 11, life: 140 }, { stun: 34, stop: 4, guard: 50 }),
  w_ripple: small(3900, 160, { radius: 0.5 * M, turn: 3 }),
  t_orb: small(3300, 190, { radius: 0.5 * M, turn: 7, life: 90 }),
  t_well: burst(34, 1.6 * M, 1500, { look: 'orb', life: 52, pull: 620, pullRange: 5.5 * M }, { lift: 3300, stop: 17 }),
  t_shard: large(5100, 350, { radius: 0.55 * M, turn: 5 }, { feel: 'blade', stun: 32, stop: 5, guard: 80 }),
};
