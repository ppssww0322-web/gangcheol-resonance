import { heavy, light, M, makeMoves } from './kit';
import type { Hit, Move, ProjectileKind } from './types';

/** 3단계에서 더한 10기의 기술. 강림(g)과 유화(y)는 moves.ts에 있다. */

/** 필살기 첫 타. 닿으면 컷신으로 넘어간다. */
const ult = (o: Partial<Hit> & { speed?: number; at?: number; gap?: number }): Move => {
  const { speed = 4900, at = 23, gap, ...hit } = o;
  return { total: at + 53, cancel: 999, cost: 1000, lunge: { from: at - 2, to: at + 22, speed }, ...(gap ? { gap } : {}), hits: [heavy({ area: 'gut', from: at, to: at + 22, damage: 320, reach: 2.2 * M, react: 'stagger', stop: 18, guard: 350, ult: true, ...hit })] };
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
  // 스킬 1: 길게 파고들어 찔러 얼리고, 한 바퀴 돌아 얼음째 깨뜨린다
  skill1: {
    total: 78, cancel: 62, cost: 250, gap: 2.35 * M, lunge: { from: 9, to: 26, speed: 5000 },
    hits: [light({ area: 'gut', feel: 'ice', from: 18, to: 27, damage: 460, stun: 62, reach: 3.6 * M, stop: 12, push: 0, guard: 120 }), heavy({ area: 'flankR', feel: 'ice', from: 49, to: 52, damage: 1430, reach: 3.9 * M, width: 1.8 * M, push: 4700, stop: 18, guard: 240 })],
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
  // 스킬 2: 깃날 넷이 몸 둘레를 돈다. 붙기만 해도 베이지만 내가 맞으면 흩어진다
  skill2: { total: 34, cancel: 22, cost: 250, hits: [], shots: [0, 256, 512, 768].map((spread) => ({ at: 12, kind: 'h_feather', spread })) },
  // 기 모아 베기: 초승달 검기가 날아간다
  charged: { total: 50, cancel: 34, hits: [], armor: { from: 3, to: 17 }, shots: [{ at: 18, kind: 'h_crescent', spread: 0 }] },
  shot: shot('h_dart', 6, 20),
  ult: ult({ feel: 'blade', speed: 5400, at: 20, reach: 2.6 * M, gap: 1.6 * M }),
});

const BIA = makeMoves({ key: 'b', tempo: 96, power: 100, reach: 0.15 * M, drive: 106, feel: 'foot', feels: { l1: 'fist', l2: 'fist', neutral: 'fist', charged: 'blast', push: 'blast', a3: 'blast' }, count: { l3: 2, body: 2 } }, {
  // 스킬 1: 등의 긴 포를 내려 한 발. 곧고 빠르며 세 번 꿰뚫는다
  skill1: { total: 70, cancel: 58, cost: 250, hits: [], shots: [{ at: 26, kind: 'b_shell', spread: 0, ahead: 1.6 * M }] },
  // 스킬 2: 앞쪽 모래 밑에 덫 셋을 묻는다. 5초 동안 밟기를 기다린다
  skill2: { total: 40, cancel: 30, cost: 250, hits: [], shots: [0, -110, 110].map((spread, i) => ({ at: 12 + i * 3, kind: 'b_mine', spread, ahead: 3.2 * M })) },
  shot: { total: 26, cancel: 16, hits: [], shots: [{ at: 6, kind: 'b_round', spread: 0 }, { at: 11, kind: 'b_round', spread: 0 }] },
  ult: ult({ feel: 'blast', speed: 4700 }),
});

const NOEJIN = makeMoves({ key: 'n', tempo: 78, power: 85, drive: 118, feel: 'fist', feels: { spin: 'foot', sweep: 'foot' }, count: { l2: 2, l3: 3, l4: 3, body: 4, a2: 3, dash: 2, step: 2 } }, {
  // 스킬 1: 북을 두드리듯 쉬지 않는 난타
  skill1: {
    total: 68, cancel: 56, cost: 250, lunge: { from: 6, to: 46, speed: 3300 },
    hits: [...[9, 13, 17, 21, 25, 29, 33, 37].map((from, i) => light({ area: (['jawL', 'jawR', 'gut', 'flankR'] as const)[i % 4]!, from, damage: 130, stun: 24, stop: 2, push: 420 })), heavy({ area: 'chin', feel: 'blast', from: 47, damage: 900, react: 'launch', push: 900, lift: 3200, stop: 16, guard: 200 })],
  },
  // 스킬 2: 큰북처럼 땅을 내리쳐 번개 고리를 사방으로 퍼뜨린다. 뛰면 피한다
  skill2: { total: 58, cancel: 44, cost: 250, hits: [], armor: { from: 6, to: 22 }, quake: { at: 22, size: 15, ahead: 0 }, shots: [{ at: 22, kind: 'n_ring', spread: 0, ahead: 0 }] },
  // 기 모아 치기: 상대 머리 위로 벼락 한 줄기
  charged: { total: 50, cancel: 36, hits: [], armor: { from: 3, to: 14 }, shots: [{ at: 14, kind: 'n_thunder', spread: 0, foe: true }] },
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
  // 기 모으기: 용의 불길을 짧게 내뿜는다
  charged: { total: 62, cancel: 44, armor: { from: 3, to: 16 }, hits: [], shots: [0, 1, 2, 3, 4, 5].map((i) => ({ at: 17 + i * 3, kind: 'm_breath', spread: i % 2 ? 14 : -14 })) },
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
  // 스킬 2: 천천히 나아가는 회오리. 휘말리면 돌며 떠오른다
  skill2: { total: 50, cancel: 38, cost: 250, hits: [], shots: [{ at: 18, kind: 'r_twister', spread: 0, ahead: 1.4 * M }] },
  // 기 모아 날개 치기: 넓은 돌풍으로 멀리 밀어낸다
  charged: { total: 50, cancel: 34, hits: [], armor: { from: 3, to: 15 }, shots: [{ at: 16, kind: 'r_gust', spread: 0 }] },
  shot: shot('r_plume', 6, 20),
  ult: ult({ feel: 'foot', speed: 5300, at: 20 }),
});

const EUNWOL = makeMoves({ key: 'e', tempo: 92, power: 86, reach: 0.1 * M, drive: 108, feel: 'blade', feels: { l3: 'foot', front: 'foot', sweep: 'foot', launch: 'foot' }, count: { l2: 2, l4: 2, body: 3, a2: 2 } }, {
  // 스킬 1: 분신 셋이 양옆과 등 뒤에서 덮치고, 본체가 정면에서 마무리한다
  skill1: {
    total: 66, cancel: 52, cost: 250, clones: [{ at: 6, angle: 256, move: 'e_clone' }, { at: 12, angle: -256, move: 'e_clone' }, { at: 18, angle: 512, move: 'e_clone' }], lunge: { from: 26, to: 42, speed: 4300 },
    hits: [heavy({ area: 'chin', feel: 'blade', from: 41, to: 45, damage: 820, react: 'launch', push: 600, lift: 3200, stop: 15, guard: 190 })],
  },
  clone: { total: 42, cancel: 0, lunge: { from: 4, to: 16, speed: 2600 }, hits: [light({ area: 'flankL', feel: 'blade', from: 14, to: 18, damage: 280, stun: 44, stop: 5 })] },
  // 스킬 2: 느리게 쫓는 여우불 다섯. 상대가 피하는 동안 파고들 틈을 만든다
  skill2: { total: 44, cancel: 30, cost: 250, hits: [], shots: [-110, -55, 0, 55, 110].map((spread, i) => ({ at: 12 + i * 2, kind: 'e_foxfire', spread })) },
  shot: shot('e_charm', 7, 21),
  ult: ult({ feel: 'blade', speed: 5200, at: 21 }),
});

const YEOUL = makeMoves({ key: 'w', tempo: 105, power: 100, reach: 0.25 * M, gap: 1.35 * M, feel: 'shield', feels: { sweep: 'foot', pull: 'foot' }, count: { l3: 2, body: 2, spin: 2 } }, {
  // 스킬 1: 방패로 바다를 밀어 넓은 해일을 일으킨다. 옆으로는 못 피하고 뛰어야 한다
  skill1: { total: 62, cancel: 48, cost: 250, hits: [], armor: { from: 1, to: 22 }, shots: [{ at: 22, kind: 'w_tide', spread: 0 }] },
  // 기 모으기: 방패를 던진다. 갔다가 손으로 돌아온다
  charged: { total: 52, cancel: 36, hits: [], armor: { from: 3, to: 15 }, shots: [{ at: 16, kind: 'w_disc', spread: 0 }] },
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
  // 스킬 2: 고리 조각 다섯이 상대를 에워쌌다가 한꺼번에 조여든다. 빈틈으로 대시하면 빠져나간다
  skill2: { total: 60, cancel: 44, cost: 250, hits: [], shots: [0, 205, 410, 614, 819].map((spread) => ({ at: 16, kind: 't_shard', spread, ahead: 3.4 * M, around: true })) },
  // 기 모으기: 멀리 있는 상대를 끌어당겨 터뜨린다
  charged: {
    total: 62, cancel: 40, armor: { from: 3, to: 34 }, gap: 1.6 * M,
    hits: [light({ area: 'gut', from: 17, to: 20, damage: 260, reach: 6.5 * M, width: 1.3 * M, height: 1.8 * M, stun: 34, push: -4200, stop: 6 }), heavy({ area: 'gut', feel: 'blast', from: 34, to: 37, damage: 1080, reach: 2.9 * M, push: 5000, stop: 18, guard: 300 })],
  },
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
  c_slag: small(3500, 210, { radius: 0.5 * M, turn: 2, look: 'slag' }),
  c_lava: burst(14, 1.5 * M, 780, { look: 'lava' }, { lift: 2700, stop: 10 }),
  s_shard: small(5000, 100, { turn: 2, look: 'shard' }),
  s_pillar: burst(28, 1.35 * M, 1580, { look: 'spike', life: 58 }, { feel: 'ice', lift: 3400, stop: 15 }),
  h_dart: small(5400, 135, { turn: 2, look: 'feather' }),
  h_feather: large(26, 250, { radius: 0.5 * M, orbit: 1.5 * M, life: 200, times: 2, every: 26, look: 'feather' }, { feel: 'blade', stun: 26, stop: 3, push: 500 }),
  h_crescent: large(5200, 1180, { radius: 0.9 * M, life: 46, look: 'crescent' }, { feel: 'blade', react: 'blow', push: 3600, lift: 1400, stun: 50, stop: 14, guard: 240 }),
  b_round: small(5600, 140, { turn: 3, look: 'bullet' }),
  b_shell: large(7600, 680, { radius: 0.75 * M, turn: 1, times: 3, every: 5, life: 44, look: 'bullet' }, { stun: 40, stop: 7, guard: 130, push: 900 }),
  b_mine: burst(0, 1.7 * M, 980, { mine: 1.5 * M, life: 300, look: 'mine' }, { lift: 2700, stop: 12 }),
  n_spark: small(6000, 115, { turn: 2, life: 50, look: 'spark' }),
  n_thunder: burst(16, 1.15 * M, 1050, { look: 'bolt', life: 24 }, { lift: 1900, stop: 14, guard: 240 }),
  n_ring: burst(0, 0.8 * M, 1900, { speed: 2700, ring: true, life: 32, look: 'thunder' }, { area: 'leg', lift: 2700, stop: 14, guard: 220 }),
  m_flame: small(3900, 175, { radius: 0.45 * M, turn: 5, look: 'flame' }),
  m_breath: large(3000, 230, { radius: 0.65 * M, life: 15, look: 'flame' }, { stun: 34, stop: 3, push: 900, guard: 50 }),
  r_plume: small(5000, 140, { turn: 5, look: 'plume' }),
  r_twister: large(1500, 330, { radius: 1.1 * M, turn: 5, life: 125, times: 5, every: 9, look: 'twister' }, { feel: 'blade', react: 'launch', lift: 1700, push: 250, stun: 40, stop: 3, guard: 50 }),
  r_gust: large(5200, 1100, { radius: 0.7 * M, width: 2.2 * M, life: 26, look: 'gust' }, { react: 'blow', push: 6400, lift: 1500, stun: 50, stop: 10, guard: 260 }),
  e_charm: small(4300, 145, { turn: 7, look: 'card' }),
  e_foxfire: large(2500, 330, { radius: 0.5 * M, turn: 11, life: 140, look: 'foxfire' }, { stun: 34, stop: 4, guard: 50 }),
  w_ripple: small(3900, 160, { radius: 0.5 * M, turn: 3, look: 'ripple' }),
  w_tide: large(2900, 1560, { ground: true, radius: 0.8 * M, width: 3.4 * M, turn: 0, life: 70, look: 'tide' }, { area: 'gut', react: 'blow', push: 5600, lift: 2300, stun: 50, stop: 15, guard: 300 }),
  w_disc: large(4600, 640, { radius: 0.7 * M, back: 20, life: 100, times: 1, look: 'disc' }, { feel: 'shield', stun: 40, stop: 9, push: 300, guard: 130 }),
  t_orb: small(3300, 190, { radius: 0.5 * M, turn: 7, life: 90, look: 'dark' }),
  t_well: burst(34, 1.6 * M, 1500, { look: 'orb', life: 52, pull: 620, pullRange: 5.5 * M }, { lift: 3300, stop: 17 }),
  t_shard: large(4300, 380, { radius: 0.6 * M, turn: 0, hold: 30, life: 46, look: 'arc' }, { feel: 'blade', stun: 36, stop: 5, guard: 80, push: 0 }),
};
