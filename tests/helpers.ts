import type { CpuLevelId } from '../src/data/cpu';
import { cpuInput, createCpu } from '../src/sim/cpu';
import { nextRandom } from '../src/sim/fixed';
import { packInput } from '../src/sim/input';
import { type BattleState, createBattle } from '../src/sim/state';
import { step } from '../src/sim/step';

export function cpuMatch(chars: [string, string], levels: [CpuLevelId, CpuLevelId], seed: number) {
  let s = createBattle({ chars });
  const cpus = [createCpu(levels[0], seed * 2 + 1), createCpu(levels[1], seed * 2 + 99991)] as const;
  const inputs: [number, number][] = [];
  const counts: Record<string, number> = {};
  while (s.phase !== 'over' && s.frame < 60 * 600) {
    const pair: [number, number] = [cpuInput(cpus[0], s, 0), cpuInput(cpus[1], s, 1)];
    inputs.push(pair);
    s = step(s, ...pair);
    for (const e of s.events) counts[e.k] = (counts[e.k] ?? 0) + 1;
  }
  return { state: s, inputs, counts };
}

/** 버튼을 마구 누르는 입력. 결정성 시험용. */
export function randomInputs(seed: number, frames: number): [number, number][] {
  const list: [number, number][] = [];
  const held = [0, 0];
  for (let f = 0; f < frames; f++) {
    for (let i = 0; i < 2; i++) {
      seed = nextRandom(seed);
      if ((seed >>> 4) % 7 === 0) {
        seed = nextRandom(seed);
        const buttons = (1 << ((seed >>> 3) % 13)) | ((seed >>> 9) % 3 === 0 ? 1 : 0);
        held[i] = packInput(buttons, (seed >>> 12) & 31, (seed >>> 18) % 3);
      }
    }
    list.push([held[0]!, held[1]!]);
  }
  return list;
}

export function run(s: BattleState, inputs: readonly (readonly [number, number])[]): BattleState {
  for (const [a, b] of inputs) s = step(s, a, b);
  return s;
}
