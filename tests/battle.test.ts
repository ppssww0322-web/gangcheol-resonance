import { describe, expect, it } from 'vitest';
import * as B from '../src/data/battle';
import { CHARACTERS } from '../src/data/characters';
import { MOVES } from '../src/data/moves';
import { angleOf, cos, isqrt, sin } from '../src/sim/fixed';
import { BTN, packInput } from '../src/sim/input';
import { type BattleState, createBattle, hashState } from '../src/sim/state';
import { step } from '../src/sim/step';
import { cpuMatch, randomInputs, run } from './helpers';

const none = (n: number) => Array.from({ length: n }, (): [number, number] => [0, 0]);

/** 시작 연출을 건너뛰고 두 기체를 gap(m) 떨어뜨려 놓은 상태. */
function ready(gap = 1.5, edit?: (s: BattleState) => void): BattleState {
  const s = run(createBattle({ chars: ['gangrim', 'yuhwa'] }), none(B.INTRO));
  s.fighters[0].x = 0;
  s.fighters[1].x = gap * B.M;
  edit?.(s);
  return s;
}
/** 두 프레임마다 버튼을 눌렀다 뗀다. */
const mash = (n: number, button: number, dir = 0, power = 0): [number, number][] =>
  Array.from({ length: n }, (_, i) => [packInput(i % 2 ? 0 : button, dir, power), 0]);
const hold = (n: number, a: number, b = 0): [number, number][] => Array.from({ length: n }, () => [a, b]);

/** 진행하면서 어떤 일이 있었는지 모은다. */
function trace(s: BattleState, inputs: readonly (readonly [number, number])[]) {
  const seen: string[] = [];
  for (const [a, b] of inputs) {
    s = step(s, a, b);
    for (const e of s.events) seen.push(e.k);
  }
  return { s, seen };
}

describe('정수 수학', () => {
  it('각도 표와 역함수가 맞는다', () => {
    for (let a = 0; a < 1024; a++) {
      const back = angleOf(cos(a) * 100, sin(a) * 100);
      expect(Math.min((back - a) & 1023, (a - back) & 1023)).toBeLessThanOrEqual(1);
    }
  });
  it('제곱근은 내림 정수다', () => {
    for (const n of [0, 1, 2, 3, 4, 99, 100, 1e10, 98765432101]) {
      const r = isqrt(n);
      expect(r * r <= n && (r + 1) * (r + 1) > n).toBe(true);
    }
  });
});

describe('같은 입력이면 항상 같은 결과', () => {
  const inputs = randomInputs(20260, 3600);
  const start = createBattle({ chars: ['gangrim', 'yuhwa'] });

  it('두 번 돌려도 3,600프레임 뒤 상태가 같다', () => {
    expect(hashState(run(start, inputs))).toBe(hashState(run(start, inputs)));
  });
  it('중간에 저장했다가 복원해도 같다', () => {
    const middle = run(start, inputs.slice(0, 1700));
    const restored = JSON.parse(JSON.stringify(middle)) as BattleState;
    expect(hashState(run(restored, inputs.slice(1700)))).toBe(hashState(run(start, inputs)));
  });
  it('계산할 때 원래 상태를 바꾸지 않는다', () => {
    let s = start;
    for (const [a, b] of inputs.slice(0, 900)) {
      const before = hashState(s);
      const next = step(s, a, b);
      expect(hashState(s)).toBe(before);
      s = next;
    }
  });
  it('모든 값이 정수다', () => {
    let s = start;
    for (const [a, b] of inputs) {
      s = step(s, a, b);
      for (const item of [...s.fighters, ...s.projectiles, ...s.assists]) {
        for (const v of Object.values(item)) if (typeof v === 'number') expect(Number.isSafeInteger(v)).toBe(true);
      }
    }
  });
});

describe('전투 규칙', () => {
  it('근접 연타가 5번 동작으로 이어진다', () => {
    const { s, seen } = trace(ready(), mash(110, BTN.melee));
    expect(seen.filter((k) => k === 'swing').length).toBeGreaterThanOrEqual(5);
    expect(s.fighters[0].maxCombo).toBeGreaterThanOrEqual(6);
  });
  it.each([['앞', 0, 'g_push'], ['뒤', 16, 'g_pull']] as const)('연타 중 %s 방향이면 마무리가 달라진다', (_, dir, move) => {
    let s = ready();
    const moves = new Set<string>();
    for (const [a, b] of mash(110, BTN.melee, dir, 2)) {
      s = step(s, a, b);
      moves.add(s.fighters[0].move);
    }
    expect(moves).toContain(move);
  });
  it('연타 중 점프는 띄우기가 되고 공중 콤보로 이어진다', () => {
    let s = run(ready(), mash(8, BTN.melee));
    let air = false;
    for (let i = 0; i < 160; i++) {
      const f = s.fighters[0];
      const jump = f.move === 'g_l1' || f.move === 'g_launch';
      s = step(s, i % 2 ? 0 : jump ? BTN.jump : BTN.melee, 0);
      if (s.fighters[0].move === 'g_a3') air = true;
    }
    expect(air).toBe(true);
  });
  /** 근접을 두 번 친 뒤 정해진 방식으로 한 번 더 눌러 어떤 동작이 나오는지 본다. */
  const third = (who: string, dir: number, power: number, late: boolean): string => {
    const id = who === 'gangrim' ? 'g' : 'y';
    let s = run(createBattle({ chars: [who, 'yuhwa'] }), none(B.INTRO));
    s.fighters[0].x = 0;
    s.fighters[1].x = 1.5 * B.M;
    let wait = -1;
    for (let i = 0; i < 120; i++) {
      const f = s.fighters[0];
      let press = f.st === 'free' || f.move === `${id}_l1`;
      const second = f.move === `${id}_l2`;
      if (second) {
        if (wait < 0) wait = MOVES[f.move]!.cancel + (late ? B.LATE + 1 : 0);
        press = f.t >= wait;
      }
      s = step(s, packInput(press && i % 2 ? BTN.melee : 0, second ? dir : 0, second ? power : 0), 0);
      const m = s.fighters[0].move;
      if (second && m !== `${id}_l2`) return m;
    }
    return '';
  };
  it.each([
    ['gangrim', ['g_l3', 'g_elbow', 'g_body', 'g_spin', 'g_charged']],
    ['yuhwa', ['y_l3', 'y_knee', 'y_low', 'y_heel', 'y_charged']],
  ] as const)('%s: 두 번 친 뒤 그냥·앞·뒤·옆·한 박자 쉬고가 모두 다른 동작이다', (who, moves) => {
    expect([third(who, 0, 0, false), third(who, 0, 2, false), third(who, 16, 2, false), third(who, 8, 2, false), third(who, 0, 0, true)]).toEqual(moves);
  });
  it.each([['gangrim', 'g_quake'], ['yuhwa', 'y_quake']] as const)('%s: 셋째 타 뒤 한 박자 쉬고 누르면 땅 부수기가 나가고 바닥이 깨진다', (who, quake) => {
    const third = `${who === 'gangrim' ? 'g' : 'y'}_l3`;
    let s = run(createBattle({ chars: [who, 'yuhwa'] }), none(B.INTRO));
    s.fighters[0].x = 0;
    s.fighters[1].x = 1.5 * B.M;
    let broke = 0;
    let used = false;
    for (let i = 0; i < 200; i++) {
      const f = s.fighters[0];
      const press = f.move === quake ? false : f.move !== third || f.t > MOVES[third]!.cancel + B.LATE;
      s = step(s, !used && press && i % 2 ? BTN.melee : 0, 0);
      used ||= s.fighters[0].move === quake;
      broke += s.events.filter((e) => e.k === 'quake' && e.n >= 20).length;
    }
    expect(used).toBe(true);
    expect(broke).toBe(1);
  });
  it('지맥 가르기는 서 있으면 맞고 뛰면 피한다', () => {
    const hurt = (jumpAt: number) => {
      const s = ready(5);
      const full = s.fighters[1].hp;
      const list = Array.from({ length: 90 }, (_, i): [number, number] => [i === 0 ? BTN.skill2 : 0, i === jumpAt ? BTN.jump : 0]);
      return run(s, list).fighters[1].hp < full;
    };
    expect(hurt(-1)).toBe(true);
    expect(hurt(24)).toBe(false);
  });
  it('갈래에 적힌 동작이 모두 실제로 있다', () => {
    for (const c of Object.values(CHARACTERS)) {
      const ids = [c.first, c.launch, c.afterDash, c.afterStep, ...Object.keys(c.combo), ...Object.values(c.combo).flatMap((r) => Object.values(r))];
      for (const id of ids) expect(MOVES[id!], id).toBeDefined();
    }
  });
  it.each([[8, 0, 1], [16, -1, 0], [24, 0, -1], [4, 1, 1], [20, -1, -1]] as const)('방향 %i 대시는 누른 쪽으로 간다', (dir, x, z) => {
    const s = run(ready(8), [[packInput(BTN.dash, dir, 2), 0], ...hold(14, packInput(0, dir, 2))]);
    const f = s.fighters[0];
    expect([Math.sign(Math.round(f.x / 10000)), Math.sign(Math.round(f.z / 10000))]).toEqual([x, z]);
    expect(Math.hypot(f.x, f.z)).toBeGreaterThan(3 * B.M);
    expect(f.ki).toBeLessThan(B.START_KI);
  });
  it('공중에서도 방향 대시가 된다', () => {
    const up = run(ready(8), [[BTN.jump, 0], ...none(10)]);
    const s = run(up, [[packInput(BTN.dash, 8, 2), 0], ...none(8)]);
    expect(s.fighters[0].y).toBeGreaterThan(0);
    expect(s.fighters[0].z).toBeGreaterThan(3 * B.M);
  });
  it('돌진이 맞은 직후와 방향 대시 직후의 근접은 전용 공격이다', () => {
    const after = (start: BattleState, dash: number) => {
      const seen = new Set<string>();
      let s = step(start, dash, 0);
      for (let i = 0; i < 60; i++) {
        s = step(s, i % 2 && (s.fighters[0].st === 'free' || s.fighters[0].st === 'step') ? BTN.melee : 0, 0);
        seen.add(s.fighters[0].move);
      }
      return seen;
    };
    expect(after(ready(6), BTN.dash)).toContain('g_dash');
    expect(after(ready(6), packInput(BTN.dash, 8, 2))).toContain('g_step');
  });
  it('세 대 넘게 맞으면 방향 대시로 한 번 빠져나갈 수 있다', () => {
    let s = ready();
    let i = 0;
    while (s.fighters[1].comboHits < 2) s = step(s, i++ % 2 ? 0 : BTN.melee, 0);
    const away = packInput(BTN.dash, 16, 2);
    expect(run(s, [[0, away], [0, 0]]).fighters[1].st).toBe('stun');
    while (s.fighters[1].comboHits < B.ESCAPE_HITS) s = step(s, i++ % 2 ? 0 : BTN.melee, 0);
    s = run(s, [[0, 0], [0, away], ...none(16)]);
    const f = s.fighters[1];
    expect(f.comboHits).toBe(0);
    expect(f.esc).toBeGreaterThan(0);
    expect(f.x - s.fighters[0].x).toBeGreaterThan(3 * B.M);
  });
  it('가드는 정면 공격을 막고, 내구도가 바닥나면 깨진다', () => {
    const s = run(ready(), hold(4, 0, BTN.guard));
    const guarded = trace(s, mash(20, BTN.melee).map(([a]) => [a, BTN.guard] as const));
    expect(guarded.seen).toContain('guard');
    expect(guarded.seen).not.toContain('hit');
    s.fighters[1].guard = 30;
    expect(trace(s, mash(20, BTN.melee).map(([a]) => [a, BTN.guard] as const)).seen).toContain('break');
  });
  it('잡기는 가드를 무시한다', () => {
    const s = run(ready(1.2), hold(4, BTN.guard, BTN.guard));
    const { seen } = trace(s, [...hold(1, BTN.guard | BTN.melee, BTN.guard), ...hold(50, 0, BTN.guard)]);
    expect(seen.filter((k) => k === 'hit').length).toBe(2);
  });
  it('맞은 직후 회피하면 상대 뒤로 가고 한 칸을 쓴다', () => {
    let s = ready();
    let i = 0;
    while (s.fighters[1].st !== 'stun' && i < 30) s = step(s, i++ % 2 ? 0 : BTN.melee, 0);
    s = step(s, 0, BTN.sub);
    const [a, b] = s.fighters;
    expect(b.sub).toBe(B.MAX_SUB - B.SUB_BAR);
    expect(b.x).toBeLessThan(a.x);
    expect(b.inv).toBeGreaterThan(0);
  });
  it('회피 칸이 없으면 회피할 수 없다', () => {
    let s = ready(1.5, (r) => { r.fighters[1].sub = 0; });
    let i = 0;
    while (s.fighters[1].st !== 'stun' && i < 30) s = step(s, i++ % 2 ? 0 : BTN.melee, 0);
    expect(trace(s, hold(3, 0, BTN.sub)).seen).not.toContain('sub');
  });
  it('코어 대시는 멀리 있는 상대에게 닿고, 달려서 옆으로 피할 수 있다', () => {
    expect(trace(ready(11), hold(40, BTN.dash)).seen).toContain('hit');
    const side = packInput(0, 8, 2);
    const run1 = run(ready(11), hold(14, 0, side));
    expect(trace(run1, hold(40, BTN.dash, side)).seen).not.toContain('hit');
  });
  it('코어 대시는 작은 탄을 뚫는다', () => {
    const s = run(ready(11), hold(9, 0, BTN.shot));
    const { seen } = trace(s, hold(40, BTN.dash));
    expect(seen).toContain('fizzle');
  });
  it('기력을 모으는 동안 맞으면 끊긴다', () => {
    const s = run(ready(1.5), hold(30, 0, BTN.charge));
    expect(s.fighters[1].ki).toBeGreaterThan(B.START_KI + 100);
    expect(run(s, mash(12, BTN.melee).map(([a]) => [a, BTN.charge] as const)).fighters[1].st).toBe('stun');
  });
  it('필살기가 맞으면 컷신이 나오고 그동안 시간이 멈춘다', () => {
    let s = run(ready(3, (r) => { r.fighters[0].burst = B.MAX_BURST; }), hold(40, BTN.ult));
    expect(s.cut).not.toBeNull();
    const time = s.time;
    const hp = s.fighters[1].hp;
    s = run(s, none(200));
    expect(s.time).toBe(time);
    s = run(s, none(260));
    expect(s.cut).toBeNull();
    expect(s.fighters[1].hp).toBeLessThan(hp - 5000);
  });
  it('컷신 건너뛰기는 허용된 판에서만 되고 피해는 같다', () => {
    const go = (skippable: number, skip: number) => {
      let s = run(ready(3, (r) => { r.fighters[0].burst = B.MAX_BURST; r.skippable = skippable; }), hold(40, BTN.ult));
      s = run(s, hold(60, skip));
      const during = s.cut !== null;
      return { during, hp: run(s, none(400)).fighters[1].hp };
    };
    expect(go(0, BTN.skip).during).toBe(true);
    expect(go(1, BTN.skip).during).toBe(false);
    expect(go(1, BTN.skip).hp).toBe(go(0, 0).hp);
  });
  it('필살기 게이지는 0에서 시작해 싸움으로만 차고, 기력이 가득해도 대신 쓸 수 없다', () => {
    const idle = run(ready(8), hold(600, BTN.charge));
    expect(idle.fighters[0].ki).toBe(B.MAX_KI);
    expect(idle.fighters[0].burst).toBe(0);
    const tried = trace(idle, hold(40, BTN.ult));
    expect(tried.seen).toContain('nope');
    expect(tried.seen).not.toContain('skill');
    const fought = run(ready(1.5), mash(60, BTN.melee));
    expect(fought.fighters[0].burst).toBeGreaterThan(fought.fighters[1].burst);
    expect(fought.fighters[1].burst).toBeGreaterThan(0);
  });
  it('필살기는 맞으면 게이지를 모두 쓰고, 막히거나 빗나가면 절반이 남는다', () => {
    const full = (foe: number) => run(ready(3, (r) => { r.fighters[0].burst = B.MAX_BURST; }), hold(100, BTN.ult, foe));
    expect(full(0).fighters[0].burst).toBe(0);
    const blocked = full(BTN.guard);
    expect(blocked.cut).toBeNull();
    expect(blocked.fighters[0].burst).toBe(B.MAX_BURST - B.BURST_MISS);
  });
  it('각성은 체력 35% 이하에서 한 번만 되고 15초 뒤 끝난다', () => {
    expect(run(ready(8), hold(5, BTN.awaken)).fighters[0].awaken).toBe(0);
    let s = run(ready(8, (r) => { r.fighters[0].hp = B.MAX_HP * 0.35; }), hold(5, BTN.awaken));
    expect(s.fighters[0].awaken).toBeGreaterThan(0);
    s = run(s, none(B.AWAKEN_TIME));
    expect(s.fighters[0].awaken).toBe(0);
    expect(run(s, hold(5, BTN.awaken)).fighters[0].awaken).toBe(0);
  });
  it('지원 기체 2기의 대기 시간은 따로 돈다', () => {
    const s = run(ready(5), [...hold(1, BTN.assist1), ...none(110)]);
    expect(s.fighters[0].cd1).toBeGreaterThan(0);
    expect(s.fighters[0].cd2).toBe(0);
    expect(s.assists).toHaveLength(0);
    expect(s.fighters[1].hp).toBeLessThan(B.MAX_HP);
  });
  it('시간이 끝나면 체력이 많은 쪽이 이긴다', () => {
    const s = run(ready(8, (r) => { r.time = 5; r.fighters[1].hp -= 1; }), none(6));
    expect([s.phase, s.winner]).toEqual(['over', 0]);
  });
  it('체력이 같으면 연장전, 먼저 맞으면 진다. 결판이 안 나면 무승부', () => {
    const s = run(ready(1.5, (r) => { r.time = 5; }), none(6));
    expect([s.phase, s.overtime]).toEqual(['fight', 1]);
    expect(run(s, mash(20, BTN.melee)).winner).toBe(0);
    expect(run(s, none(B.OVERTIME + 5)).winner).toBe(2);
  });
  it('한쪽만 계속 때려도 콤보는 제한에 걸려 끝난다', () => {
    let s = ready(1.5, (r) => { r.training = 1; });
    let longest = 0;
    let current = 0;
    for (let i = 0; i < 3000; i++) {
      const b = [BTN.melee, BTN.dash, BTN.melee, BTN.jump, BTN.skill1, BTN.melee][(i >> 3) % 6]!;
      s = step(s, i % 2 ? 0 : b, 0);
      current = s.fighters[1].comboHits;
      longest = Math.max(longest, current);
    }
    expect(longest).toBeGreaterThan(5);
    expect(longest).toBeLessThanOrEqual(B.COMBO_HITS + 8);
  });
  it('데이터의 판정 구간이 모두 동작 길이 안에 있다', () => {
    for (const [id, m] of Object.entries(MOVES)) {
      for (const h of m.hits) expect(h.from <= h.to && h.to < m.total, id).toBe(true);
      for (const shot of m.shots ?? []) expect(shot.at < m.total, id).toBe(true);
    }
  });
});

describe('CPU', () => {
  it('CPU끼리 한 판을 끝까지 하고, 기록한 입력을 다시 넣으면 결과가 같다', () => {
    const { state, inputs } = cpuMatch(['gangrim', 'yuhwa'], ['hard', 'normal'], 7);
    expect(state.phase).toBe('over');
    expect(hashState(run(createBattle({ chars: ['gangrim', 'yuhwa'] }), inputs))).toBe(hashState(state));
  });
  it('보통 난이도 한 판은 평균 2~3분, 어려움은 쉬움을 이긴다', () => {
    const seeds = Array.from({ length: 16 }, (_, i) => i + 1);
    const normal = seeds.map((n) => cpuMatch(['gangrim', 'yuhwa'], ['normal', 'normal'], n).state.frame / 60);
    const average = normal.reduce((a, b) => a + b) / normal.length;
    expect(average).toBeGreaterThan(120);
    expect(average).toBeLessThan(180);
    const wins = seeds.filter((n) => cpuMatch(['gangrim', 'yuhwa'], ['hard', 'easy'], n).state.winner === 0).length;
    expect(wins).toBeGreaterThanOrEqual(14);
  });
});
