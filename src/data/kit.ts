import type { Area, Character, Feel, Hit, Move, RouteKey } from './types';

/**
 * 기체 한 대의 기본 기술 한 벌을 만드는 틀.
 * 모든 기체가 같은 누르는 법(연타, 앞, 뒤, 옆, 한 박자 쉬기, 점프)을 쓰고, 빠르기·힘·거리·타수로 성격이 갈린다.
 */

export const M = 10000;
export type HitInput = Partial<Hit> & Pick<Hit, 'from' | 'damage'>;

/** 가벼운 한 대. 적지 않은 값은 이 기본값을 쓴다. */
export const light = (h: HitInput): Hit => ({
  to: h.from + 2, reach: 1.9 * M, width: 0.9 * M, height: 1.5 * M,
  react: 'stagger', stun: 30, push: 650, lift: 0, stop: 4, guard: 45, ...h,
});
/** 묵직한 마무리. */
export const heavy = (h: HitInput): Hit => ({
  to: h.from + 3, reach: 2.3 * M, width: 1.1 * M, height: 1.9 * M,
  react: 'blow', stun: 50, push: 3600, lift: 1500, stop: 13, guard: 150, ...h,
});

/** 기본 기술 자리. l1~l4 연타, front·body·spin 갈래, 나머지는 마무리와 공중 연타. */
export type Slot = 'l1' | 'l2' | 'l3' | 'l4' | 'front' | 'body' | 'spin' | 'charged' | 'quake' | 'sweep' | 'neutral' | 'push' | 'pull' | 'launch' | 'dash' | 'step' | 'a1' | 'a2' | 'a3';

export interface KitSpec {
  /** 기술 이름 앞에 붙는 글자. */
  readonly key: string;
  /** 빠르기(%). 100이 강림. 줄이면 모든 기본기가 빨라진다. */
  readonly tempo: number;
  /** 힘(%). 100이 강림. 기본기의 피해에 곱한다. */
  readonly power: number;
  /** 닿는 거리에 더하는 값. */
  readonly reach?: number;
  /** 칠 때 상대와 벌려 두는 거리(창·칼). */
  readonly gap?: number;
  /** 파고드는 속도(%). */
  readonly drive?: number;
  readonly feel: Feel;
  /** 자리마다 몇 번 맞는지. 피해는 나눠 갖고, 마지막 타가 가장 크다. */
  readonly count?: Partial<Record<Slot, number>>;
  /** 자리마다 때리는 느낌. */
  readonly feels?: Partial<Record<Slot, Feel>>;
  /** 마무리에서 약한 공격을 버티는지(느린 기체용). */
  readonly tough?: boolean;
}

interface Base { readonly at: number; readonly total: number; readonly cancel: number; readonly speed: number; readonly damage: number; readonly areas: readonly Area[]; readonly big?: Partial<Hit>; readonly small?: Partial<Hit>; readonly quake?: number }

const BASE: Readonly<Record<Slot, Base>> = {
  l1: { at: 5, total: 24, cancel: 8, speed: 2900, damage: 285, areas: ['face'] },
  l2: { at: 5, total: 25, cancel: 8, speed: 2500, damage: 290, areas: ['jawL', 'jawR'] },
  l3: { at: 7, total: 30, cancel: 11, speed: 2300, damage: 400, areas: ['gut', 'jawL', 'jawR'], small: { stun: 40, stop: 5 } },
  l4: { at: 9, total: 36, cancel: 14, speed: 2400, damage: 460, areas: ['jawR', 'jawL', 'flankR'], small: { stun: 44, stop: 8, guard: 80 } },
  front: { at: 8, total: 32, cancel: 12, speed: 3400, damage: 460, areas: ['gut'], small: { stun: 34, stop: 8, guard: 90 } },
  body: { at: 6, total: 27, cancel: 10, speed: 1900, damage: 560, areas: ['flankL', 'flankR', 'leg', 'gut'], small: { stun: 36, stop: 6, guard: 70 } },
  spin: { at: 11, total: 36, cancel: 15, speed: 2600, damage: 445, areas: ['jawL', 'jawR'], small: { stun: 36, stop: 8, width: 1.7 * M, guard: 80 } },
  charged: { at: 17, total: 54, cancel: 24, speed: 3900, damage: 1280, areas: ['gut'], big: { push: 5200, lift: 1300, stop: 18, guard: 320 } },
  quake: { at: 26, total: 66, cancel: 38, speed: 2300, damage: 1430, areas: ['crown'], quake: 23, big: { react: 'launch', push: 500, lift: 3500, stop: 18, reach: 2.7 * M, width: 2.2 * M, height: 1.3 * M, guard: 340 } },
  sweep: { at: 12, total: 46, cancel: 20, speed: 2400, damage: 870, areas: ['leg'], big: { react: 'slam', push: 1300, lift: 1500, width: 1.9 * M } },
  neutral: { at: 17, total: 54, cancel: 24, speed: 2400, damage: 980, areas: ['crown'], quake: 12, big: { react: 'slam', push: 700, lift: 1900, stop: 15 } },
  push: { at: 12, total: 46, cancel: 18, speed: 3000, damage: 930, areas: ['face'], big: { push: 4300 } },
  pull: { at: 11, total: 42, cancel: 16, speed: 2000, damage: 560, areas: ['gut'], big: { react: 'stagger', push: -900, lift: 0, stun: 46, stop: 10, reach: 2.8 * M } },
  launch: { at: 9, total: 40, cancel: 14, speed: 2500, damage: 520, areas: ['chin'], big: { react: 'launch', push: 350, lift: 3300, stop: 11 } },
  dash: { at: 7, total: 32, cancel: 12, speed: 3100, damage: 385, areas: ['jawL'], small: { stun: 34, stop: 8, guard: 70 } },
  step: { at: 7, total: 30, cancel: 11, speed: 4300, damage: 345, areas: ['jawR'], small: { stun: 34, stop: 6, width: 1.3 * M } },
  a1: { at: 5, total: 26, cancel: 8, speed: 3100, damage: 255, areas: ['face'], small: { lift: 900 } },
  a2: { at: 5, total: 24, cancel: 8, speed: 2700, damage: 360, areas: ['jawL', 'jawR', 'gut'], small: { lift: 950 } },
  a3: { at: 13, total: 43, cancel: 18, speed: 2700, damage: 785, areas: ['crown'], big: { react: 'slam', push: 1500, lift: -4200, stop: 14 } },
};
const TOUGH: readonly Slot[] = ['l4', 'front', 'neutral', 'push'];

export function makeMoves(k: KitSpec, special: Readonly<Record<string, Move>>): Record<string, Move> {
  const out: Record<string, Move> = {};
  const time = (n: number) => Math.max(1, Math.round((n * k.tempo) / 100));
  for (const [slot, b] of Object.entries(BASE) as [Slot, Base][]) {
    const n = k.count?.[slot] ?? 1;
    const feel = k.feels?.[slot] ?? k.feel;
    // 여러 번 맞는 기술은 4~5프레임 간격으로 이어 친다.
    const every = Math.max(3, time(5));
    const first = Math.max(3, time(b.at));
    const last = first + every * (n - 1);
    const late = last - time(b.at);
    const whole = (b.damage * k.power) / 100;
    const hits = Array.from({ length: n }, (_, i) => {
      const end = i === n - 1;
      const share = n === 1 ? 1 : end ? 1.6 / (n + 0.6) : 1 / (n + 0.6);
      const base = {
        area: b.areas[i % b.areas.length]!, feel, from: first + every * i, damage: Math.round((whole * share) / 10) * 10,
      };
      const far = (h: Hit): Hit => ({ ...h, reach: h.reach + (k.reach ?? 0) });
      if (b.big) return far(end ? heavy({ ...base, ...b.big, ...(slot === 'quake' ? { to: base.from + 3 } : {}) }) : light(base));
      return far(light({ ...base, ...(end ? b.small : { lift: b.small?.lift ?? 0 }) }));
    });
    const armored = slot === 'charged' || slot === 'quake' || (k.tough && TOUGH.includes(slot));
    out[`${k.key}_${slot}`] = {
      total: time(b.total) + late, cancel: time(b.cancel) + late, hits,
      lunge: { from: slot === 'quake' ? time(6) : slot === 'charged' ? time(8) : 1, to: last, speed: Math.round((b.speed * (k.drive ?? 100)) / 100) },
      ...(k.gap ? { gap: k.gap } : {}),
      ...(armored ? { armor: { from: 3, to: first } } : {}),
      ...(b.quake ? { quake: { at: last, size: Math.round((b.quake * (90 + k.power / 10)) / 100), ahead: (k.gap ?? M) } } : {}),
    };
  }
  for (const [id, m] of Object.entries(special)) out[`${k.key}_${id}`] = m;
  return out;
}

/** 공용 연타 길. 어떤 기체를 골라도 누르는 법이 같다. */
export function makeRoutes(key: string): Pick<Character, 'first' | 'combo' | 'launch' | 'afterDash' | 'afterStep' | 'airChain' | 'shot' | 'skills' | 'ult'> {
  const m = (slot: string) => `${key}_${slot}`;
  const route = (r: Partial<Record<RouteKey, string>>) => Object.fromEntries(Object.entries(r).map(([a, b]) => [a, m(b)]));
  const branch = { front: 'front', back: 'body', side: 'spin' };
  return {
    first: m('l1'),
    combo: {
      [m('l1')]: route({ neutral: 'l2' }),
      [m('l2')]: route({ neutral: 'l3', ...branch, late: 'charged' }),
      [m('l3')]: route({ neutral: 'l4', front: 'push', back: 'pull', side: 'spin', late: 'quake' }),
      [m('l4')]: route({ neutral: 'neutral', front: 'push', back: 'pull', side: 'sweep', late: 'quake' }),
      [m('front')]: route({ neutral: 'push' }),
      [m('body')]: route({ neutral: 'neutral', back: 'pull', front: 'push' }),
      [m('spin')]: route({ neutral: 'sweep', front: 'push' }),
      [m('dash')]: route({ neutral: 'l2', ...branch }),
      [m('step')]: route({ neutral: 'l2', ...branch }),
    },
    launch: m('launch'), afterDash: m('dash'), afterStep: m('step'), airChain: [m('a1'), m('a2'), m('a3')],
    shot: m('shot'), skills: [m('skill1'), m('skill2')], ult: m('ult'),
  };
}
