import { describe, expect, it } from 'vitest';
import { ASSISTS } from '../src/data/assists';
import * as B from '../src/data/battle';
import { CHARACTER_IDS, CHARACTERS } from '../src/data/characters';
import { MOVES, PROJECTILES } from '../src/data/moves';
import { MOVE_ANIMATIONS, POSES } from '../src/render/poses';
import { BTN, packInput } from '../src/sim/input';
import { type BattleState, createBattle, hashState } from '../src/sim/state';
import { step } from '../src/sim/step';
import { cpuMatch, randomInputs, run } from './helpers';

const none = (n: number) => Array.from({ length: n }, (): [number, number] => [0, 0]);
const press = (a: number, b = 0): [number, number][] => [[a, b], [a, b]];

function ready(a: string, b: string, gap: number, edit?: (s: BattleState) => void): BattleState {
  const s = run(createBattle({ chars: [a, b] }), none(B.INTRO));
  s.fighters[0].x = 0;
  s.fighters[1].x = gap * B.M;
  for (const f of s.fighters) { f.ki = B.MAX_KI; f.burst = B.MAX_BURST; }
  edit?.(s);
  return s;
}
/** 여러 거리에서 써 보고 가장 많이 깎인 체력. */
const best = (id: string, button: number) => Math.max(...[1.5, 2.5, 4, 6].map((gap) => B.MAX_HP - run(ready(id, 'gangrim', gap), [...press(button), ...none(200)]).fighters[1].hp));

describe('12기', () => {
  it('모두 처음부터 고를 수 있다', () => expect(CHARACTER_IDS).toHaveLength(12));

  it('모든 기술에 동작이 있고, 동작의 자세가 실제로 있다', () => {
    for (const id of Object.keys(MOVES)) expect(MOVE_ANIMATIONS[id], id).toBeDefined();
    for (const [id, a] of Object.entries(MOVE_ANIMATIONS)) for (const name of JSON.stringify(a).match(/"[a-zA-Z]+"(?=[,\]])/g) ?? []) expect(Object.keys(POSES), id).toContain(name.slice(1, -1));
  });

  it('기술이 가리키는 발사체, 분신, 반격이 모두 있다', () => {
    for (const [id, m] of Object.entries(MOVES)) {
      for (const s of m.shots ?? []) expect(PROJECTILES[s.kind], id).toBeDefined();
      for (const c of m.clones ?? []) expect(MOVES[c.move], id).toBeDefined();
      if (m.counter) expect(MOVES[m.counter.move], id).toBeDefined();
    }
  });

  for (const id of CHARACTER_IDS) {
    it(`${id}: 스킬, 필살기, 각성이 작동한다`, () => {
      const c = CHARACTERS[id]!;
      expect(best(id, BTN.skill1), '스킬 1').toBeGreaterThan(500);
      if (c.skillUse[1] !== 'parry') expect(best(id, BTN.skill2), '스킬 2').toBeGreaterThan(500);
      const cut = Math.max(...[1.5, 2.5, 4].map((gap) => {
        let s = ready(id, 'gangrim', gap);
        for (const [a, b] of [...press(BTN.ult), ...none(120)]) { s = step(s, a, b); if (s.cut) return 1; }
        return 0;
      }));
      expect(cut, '필살기').toBe(1);
      const low = run(ready(id, 'gangrim', 8, (s) => { s.fighters[0].hp = B.MAX_HP * 0.3; }), press(BTN.awaken));
      expect(low.fighters[0].awaken).toBeGreaterThan(0);
    });

    it(`${id}: 지원으로 부르면 나타나 맞히고 돌아간다`, () => {
      const damage = [2, 4, 6].map((gap) => {
        const s = ready('gangrim', 'yuhwa', gap, (r) => { r.allies = [[id, 'yuhwa'], ['gangrim', 'mir']]; });
        const e = run(s, [...press(BTN.assist1), ...none(200)]);
        expect(e.assists).toHaveLength(0);
        expect(e.fighters[0].cd1).toBeGreaterThan(0);
        expect(e.fighters[0].cd1).toBeLessThan(ASSISTS[id]!.cooldown);
        return B.MAX_HP - e.fighters[1].hp;
      });
      expect(Math.max(...damage)).toBeGreaterThan(250);
    });

    it(`${id}: 마구 눌러도 결과가 같고 값이 모두 정수다`, () => {
      const foe = CHARACTER_IDS[(CHARACTER_IDS.indexOf(id) + 5) % 12]!;
      const start = () => createBattle({ chars: [id, foe], allies: [['eunwol', 'taehwang'], ['bia', 'noejin']], training: true });
      const inputs = randomInputs(CHARACTER_IDS.indexOf(id) + 11, 1500);
      const a = run(start(), inputs);
      const half = run(start(), inputs.slice(0, 700));
      expect(hashState(run(JSON.parse(JSON.stringify(half)), inputs.slice(700)))).toBe(hashState(a));
      JSON.stringify(a, (k, v) => { if (typeof v === 'number') expect(Number.isInteger(v), k).toBe(true); return v; });
    });

    it(`${id}: CPU끼리 한 판이 끝난다`, () => {
      const foe = CHARACTER_IDS[(CHARACTER_IDS.indexOf(id) + 1) % 12]!;
      expect(cpuMatch([id, foe], ['normal', 'normal'], 3).state.phase).toBe('over');
    });
  }
});

describe('기체만의 규칙', () => {
  it('은월의 분신은 세 기가 나왔다가 사라진다', () => {
    let s = ready('eunwol', 'gangrim', 3);
    let most = 0;
    const button = CHARACTERS['eunwol']!.skills.findIndex((m) => MOVES[m]!.clones) ? BTN.skill2 : BTN.skill1;
    for (const [a, b] of [...press(button), ...none(120)]) { s = step(s, a, b); most = Math.max(most, new Set(s.assists.map((x) => x.slot)).size); }
    expect(most).toBe(3);
    expect(s.assists).toHaveLength(0);
  });
  it('여울은 맞는 순간 받아넘기고 되친다. 아무도 안 때리면 빈틈만 남는다', () => {
    const s = ready('yeoul', 'gangrim', 1.5);
    const e = run(s, [...press(0, BTN.melee), ...press(BTN.skill2), ...none(70)]);
    expect(e.fighters[0].hp).toBe(B.MAX_HP);
    expect(e.fighters[1].hp).toBeLessThan(B.MAX_HP - 1000);
    expect(run(s, [...press(BTN.skill2), ...none(70)]).fighters[1].hp).toBe(B.MAX_HP);
  });
  it('태황의 중력은 상대를 끌어당긴다', () => {
    const i = CHARACTERS['taehwang']!.skills.findIndex((m) => MOVES[m]!.shots?.some((x) => PROJECTILES[x.kind]!.pull));
    const s = ready('taehwang', 'gangrim', 5);
    // 달아나도 가만히 있는 것보다 덜 멀어진다.
    const away = packInput(0, 24, 2);
    const free = run(s, Array.from({ length: 40 }, (): [number, number] => [0, away]));
    const held = run(s, [...press(i ? BTN.skill2 : BTN.skill1, away), ...Array.from({ length: 38 }, (): [number, number] => [0, away])]);
    expect(held.fighters[1].x !== free.fighters[1].x || held.fighters[1].z !== free.fighters[1].z).toBe(true);
  });
  it('나래는 세 번 뛴다', () => {
    let s = ready('narae', 'gangrim', 8);
    let jumps = 0;
    for (let i = 0; i < 60; i++) { s = step(s, i % 12 < 3 ? BTN.jump : 0, 0); jumps += s.events.filter((e) => e.k === 'jump' && e.who === 0).length; }
    expect(jumps).toBe(3);
  });
});
