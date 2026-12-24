import { describe, expect, it } from 'vitest';
import { CHARACTER_IDS } from '../src/data/characters';
import { cpuInput, createCpu } from '../src/sim/cpu';
import { BTN, packInput } from '../src/sim/input';
import { type BattleState, createBattle } from '../src/sim/state';
import { step } from '../src/sim/step';

/** 멀리서 원거리 버튼만 연타하는 상대에게 닿기까지 걸린 프레임. 15초 안에 못 가면 -1. */
function reach(shooter: string, walker: string, move: (s: BattleState) => number): number {
  let s = createBattle({ chars: [shooter, walker] });
  while (s.phase !== 'fight') s = step(s, 0, 0);
  s.fighters[0]!.x = -90000;
  s.fighters[1]!.x = 90000;
  for (let n = 0; n < 900; n++) {
    s = step(s, n % 3 ? 0 : packInput(BTN.shot), move(s));
    const [a, b] = s.fighters;
    if (Math.hypot(a!.x - b!.x, a!.z - b!.z) < 22000) return n;
  }
  return -1;
}

describe('원거리 연사', () => {
  it.each(CHARACTER_IDS)('%s의 연사를 맞으면서도 달려서 5초 안에 다가갈 수 있다', (id) => {
    const n = reach(id, 'cheolsan', () => packInput(0, 0, 2));
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThan(300);
  });

  it('보통 CPU도 연사를 뚫고 다가온다', () => {
    const late = CHARACTER_IDS.flatMap((id) => [1, 2, 3].map((seed) => {
      const cpu = createCpu('normal', seed * 77);
      return [id, seed, reach(id, 'cheolsan', (s) => cpuInput(cpu, s, 1))] as const;
    })).filter(([, , n]) => n < 0);
    expect(late).toEqual([]);
  });
});
