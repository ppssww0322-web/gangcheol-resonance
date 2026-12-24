import type * as THREE from 'three';
import type { Sfx } from './audio/sfx';
import type { CpuLevelId } from './data/cpu';
import { STAGE_IDS, type StageId } from './data/stages';
import { BattleView, type Quality, renderPortrait } from './render/battleView';
import { CHARACTER_IDS } from './data/characters';
import { cpuInput, createCpu } from './sim/cpu';
import { TICKS_PER_SECOND } from './sim/constants';
import { type BattleState, createBattle } from './sim/state';
import { step } from './sim/step';
import type { Controls } from './ui/controls';
import { Hud } from './ui/hud';

export interface BattleSetup { mine: string; foe: string; assists: [string, string]; level: CpuLevelId | 'training'; stage: StageId | 'random'; /** 보스전이면 상대가 받는 피해 보정. */ bossTough?: number; /** 비우면 상대 지원은 무작위. */ foeAssists?: [string, string] }

const TICK = 1 / TICKS_PER_SECOND;

/** 상대가 데려올 지원 기체 2기를 고른다. */
function pickAssists(foe: string, seed: number): [string, string] {
  const list = CHARACTER_IDS.filter((id) => id !== foe);
  const a = seed % list.length;
  const b = (a + 1 + (Math.floor(seed / 97) % (list.length - 1))) % list.length;
  return [list[a]!, list[b]!];
}

/** 한 판을 진행한다. 화면 주사율과 상관없이 전투는 항상 초당 60번 계산한다. */
export class Battle {
  state: BattleState;
  paused = false;
  /** 무작위까지 정해진 실제 스테이지. */
  readonly stage: StageId;
  private readonly view: BattleView;
  readonly hud: Hud;
  private readonly cpu;
  private pool = 0;
  private done = false;

  constructor(renderer: THREE.WebGLRenderer, setup: BattleSetup, options: { quality: Quality; calm: boolean }, private readonly controls: Controls, private readonly sfx: Sfx, seed: number, private readonly onEnd: (s: BattleState) => void, onPause: () => void) {
    const chars = [setup.mine, setup.foe] as const;
    this.state = createBattle({ chars, allies: [setup.assists, setup.foeAssists ?? pickAssists(setup.foe, seed)], training: setup.level === 'training', skippable: true, ...(setup.bossTough ? { bossTough: setup.bossTough } : {}) });
    this.cpu = setup.level === 'training' ? null : createCpu(setup.level, seed);
    const portraits = [renderPortrait(renderer, setup.mine, false), renderPortrait(renderer, setup.foe, setup.mine === setup.foe)];
    this.stage = setup.stage === 'random' ? STAGE_IDS[seed % STAGE_IDS.length]! : setup.stage;
    this.view = new BattleView(renderer, this.state, 0, options, this.stage);
    this.hud = new Hud(0, chars, this.state.allies, portraits, options.calm, () => controls.skip(), onPause);
  }

  setOptions(options: { quality: Quality; calm: boolean }): void { this.view.setOptions(options); }
  resize(w: number, h: number): void { this.view.resize(w, h); }

  frame(dt: number): void {
    if (!this.paused) {
      // 화면이 잠깐 멈췄다 돌아와도 한꺼번에 몰아서 계산하지 않는다.
      this.pool = Math.min(this.pool + dt, TICK * 5);
      while (this.pool >= TICK) {
        this.pool -= TICK;
        this.tick();
      }
    }
    this.view.render(this.paused ? 1 : this.pool / TICK, this.paused ? 0 : Math.min(dt, 0.05));
    this.hud.update(this.state, this.paused ? 0 : dt, (i) => this.view.screenOf(i), this.controls.buttons);
  }

  private tick(): void {
    const prev = this.state;
    const mine = this.controls.read();
    const next = step(prev, mine, this.cpu ? cpuInput(this.cpu, prev, 1) : 0);
    this.state = next;
    this.view.onStep(prev, next);
    this.hud.onStep(next);
    for (const e of next.events) if (e.k !== 'nope' || e.who === 0) this.sfx.play(e);
    this.sfx.charge(next.fighters.some((f) => f.st === 'charge' && f.t > 8) && next.phase === 'fight' && !next.cut);
    if (next.phase === 'over' && next.phaseT === 0 && !this.done) {
      this.done = true;
      this.onEnd(next);
    }
  }

  dispose(): void {
    this.sfx.charge(false);
    this.view.dispose();
    this.hud.root.remove();
  }
}
