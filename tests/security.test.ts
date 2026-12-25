import { describe, expect, it } from 'vitest';
import { goodPick } from '../src/net/online';
import { Player } from '../src/net/replay';
import { Session } from '../src/net/session';
import { type BattleState, createBattle } from '../src/sim/state';
import { step } from '../src/sim/step';
import { CHARACTER_IDS } from '../src/data/characters';
import { readState } from '../src/net/check';
import { randomInputs } from './helpers';

// 온라인 상대는 고친 게임으로 아무 값이나 보낼 수 있다. 이상한 값이 와도 내 게임이 멈추면 안 된다.
const start = () => createBattle({ chars: ['gangrim', 'yuhwa'], allies: [['cheolsan', 'seolrin'], ['heukjo', 'bia']] });
const broken: [string, (s: any) => unknown][] = [
  ['null', () => null],
  ['빈 물건', () => ({})],
  ['로봇이 null', (s) => ({ ...s, fighters: [null, null] })],
  ['없는 기체', (s) => { s.fighters[0].char = 'constructor'; return s; }],
  ['숫자 자리에 글자', (s) => { s.fighters[0].hp = '<img src=x onerror=alert(1)>'; return s; }],
  ['없는 동작', (s) => { s.fighters[0].st = 'attack'; s.fighters[0].move = 'constructor'; return s; }],
  ['없는 탄', (s) => { s.projectiles = [{ id: 1, owner: 0, kind: 'toString', x: 0, y: 0, z: 0, yaw: 0, vy: 0, t: 0, left: 9, wait: 0 }]; return s; }],
  ['탄이 너무 많음', (s) => { s.projectiles = Array.from({ length: 1000 }, (_, id) => ({ id, owner: 0, kind: 'shot', x: 0, y: 0, z: 0, yaw: 0, vy: 0, t: 0, left: 9, wait: 0 })); return s; }],
  ['엉뚱한 컷신 주인', (s) => { s.cut = { who: 7, t: 1 }; return s; }],
  ['빠진 칸', (s) => { delete s.fighters[1].hp; return s; }],
];

describe('나쁜 상대 막기', () => {
  it('자바스크립트에 원래 있는 이름은 기체로 치지 않는다', () => {
    for (const c of ['constructor', 'valueof', 'toString', '__proto__']) expect(goodPick({ c, a: 'yuhwa', b: 'bia', ok: true })).toBe(false);
    expect(goodPick({ c: 'gangrim', a: 'yuhwa', b: 'bia', ok: true })).toBe(true);
  });
  it.each(broken)('관전: %s 상태는 버린다', (_, change) => {
    const p = new Player();
    p.snap({ f: 0, s: JSON.stringify(change(structuredClone(start()))) ?? 'null' });
    expect(p.state).toBeNull();
  });
  it.each(broken)('대전: 방장이 보낸 %s 상태는 받지 않는다', (_, change) => {
    const s = new Session(1, start());
    // 요약값을 일부러 틀리게 보내 "상태를 달라"고 만든다.
    s.receive([60, 0, 0, [0, 70], 0, 60, 12345, 0]);
    for (let i = 0; i < 65; i++) s.tick(0);
    expect(s.packet()[7]).toBe(1);
    expect(s.adopt(30, JSON.stringify(change(structuredClone(start()))) ?? 'null')).toBe(false);
    expect(s.tick(0)).toBe(true);
  });
  it.each(Array.from({ length: 6 }, (_, k) => [CHARACTER_IDS[k * 2]!, CHARACTER_IDS[k * 2 + 1]!]))('실제 싸움(%s 대 %s)에서 나오는 상태는 모두 받아들인다', (a, b) => {
    const rest = CHARACTER_IDS.filter((id) => id !== a && id !== b);
    let s: BattleState = createBattle({ chars: [a, b], allies: [[rest[0]!, rest[1]!], [rest[2]!, rest[3]!]] });
    let shots = 0;
    for (const [f, pair] of randomInputs(77, 3000).entries()) {
      // 기력을 채우고 체력을 낮춰 필살기, 각성, 지원까지 골고루 나오게 한다.
      if (f % 60 === 0) for (const x of s.fighters) { x.ki = 1000; x.burst = 1000; if (f < 2400) x.hp = 4000; }
      s = step(s, ...pair);
      shots += s.projectiles.length;
      const text = JSON.stringify(s);
      expect(readState(text), `${f}프레임`).toEqual(JSON.parse(text));
    }
    expect(shots).toBeGreaterThan(0);
  });
  it('조작을 산더미로 보내도 쌓아 두지 않는다', () => {
    const s = new Session(0, start());
    for (let k = 0; k < 50; k++) s.receive([0, 0, s.packet()[1], [0, 2000], 0, 0, 0, 0]);
    expect(s.packet()[1]).toBeLessThan(3000);
  });
});
