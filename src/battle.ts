import type * as THREE from 'three';
import type { Sfx } from './audio/sfx';
import type { Coach } from './lesson';
import type { CpuLevelId } from './data/cpu';
import { STAGE_IDS, type StageId } from './data/stages';
import { BattleView, type Quality, renderPortrait } from './render/battleView';
import { CHARACTER_IDS, CHARACTERS } from './data/characters';
import { cpuInput, createCpu } from './sim/cpu';
import { TICKS_PER_SECOND } from './sim/constants';
import { type BattleState, createBattle } from './sim/state';
import { step } from './sim/step';
import type { Controls } from './ui/controls';
import { Hud } from './ui/hud';

export interface BattleSetup { mine: string; foe: string; assists: [string, string]; level: CpuLevelId | 'training'; stage: StageId | 'random'; /** 보스전이면 상대가 받는 피해 보정. */ bossTough?: number; /** 비우면 상대 지원은 무작위. */ foeAssists?: [string, string] }

/** 온라인 대전이나 관전에서 전투를 움직이는 쪽. */
export interface Driver {
  /** 화면 앞쪽에 둘 기체. */
  readonly human: 0 | 1;
  readonly initial: BattleState;
  readonly stage: StageId;
  /** 한 프레임 나아간 상태. 기다려야 하면 null. */
  tick(input: number): BattleState | null;
  /** 결과가 정해졌으면 true. */
  over(): boolean;
  /** 관전이 많이 밀려 두 배로 따라잡아야 하면 true. */
  hurry(): boolean;
  dispose(): void;
}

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
  private readonly human: 0 | 1;
  private pool = 0;
  private done = false;

  constructor(renderer: THREE.WebGLRenderer, setup: BattleSetup, options: { quality: Quality; calm: boolean }, private readonly controls: Controls, private readonly sfx: Sfx, seed: number, private readonly onEnd: (s: BattleState) => void, onPause: () => void, readonly driver: Driver | null = null, private readonly coach: Coach | null = null) {
    this.human = driver?.human ?? 0;
    this.state = driver ? driver.initial : createBattle({ chars: [setup.mine, setup.foe], allies: [setup.assists, setup.foeAssists ?? pickAssists(setup.foe, seed)], training: setup.level === 'training', skippable: true, ...(setup.bossTough ? { bossTough: setup.bossTough } : {}) });
    const chars = [this.state.fighters[0].char, this.state.fighters[1].char] as const;
    this.cpu = driver || setup.level === 'training' ? null : createCpu(setup.level, seed);
    const portraits = [renderPortrait(renderer, chars[0], false), renderPortrait(renderer, chars[1], chars[0] === chars[1])];
    this.stage = driver ? driver.stage : setup.stage === 'random' ? STAGE_IDS[seed % STAGE_IDS.length]! : setup.stage;
    this.view = new BattleView(renderer, this.state, this.human, options, this.stage);
    this.hud = new Hud(this.human, chars, this.state.allies, portraits, options.calm, () => controls.skip(), onPause);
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
        if (this.driver?.hurry()) this.tick();
      }
    }
    this.view.render(this.paused ? 1 : this.pool / TICK, this.paused ? 0 : Math.min(dt, 0.05));
    this.hud.update(this.state, this.paused ? 0 : dt, (i) => this.view.screenOf(i), this.controls.buttons);
  }

  private tick(): void {
    const prev = this.state;
    const mine = this.controls.read();
    const next = this.driver ? this.driver.tick(mine) : step(prev, mine, this.coach ? this.coach.foe(prev) : this.cpu ? cpuInput(this.cpu, prev, 1) : 0);
    if (!next) return this.finish(this.state);
    this.state = next;
    this.view.onStep(prev, next);
    this.hud.onStep(next);
    this.coach?.seen(prev, next);
    // 컷신을 건너뛰면 남은 타격이 한 프레임에 몰린다. 마지막 한 방만 소리 낸다.
    const last = next.events.filter((e) => e.k === 'cutHit').pop();
    for (const e of next.events) if (e.k === 'cutHit' ? e === last : e.k !== 'nope' || e.who === this.human) this.sfx.play(e, next.fighters[e.who as 0 | 1]?.char);
    const ult = next.cut && CHARACTERS[next.fighters[next.cut.who as 0 | 1].char]!.ultimate.beats;
    this.sfx.cutscene(next.cut?.t ?? -1, ult ? ult[ult.length - 1]![0] : 0);
    this.sfx.charge(next.fighters.some((f) => f.st === 'charge' && f.t > 8) && next.phase === 'fight' && !next.cut);
    this.finish(next);
  }

  private finish(next: BattleState): void {
    if (!this.done && (this.driver ? this.driver.over() : next.phase === 'over' && next.phaseT === 0)) {
      this.done = true;
      this.onEnd(next);
    }
  }

  dispose(): void {
    this.sfx.charge(false);
    this.sfx.cutscene(-1, 0);
    this.driver?.dispose();
    this.coach?.dispose();
    this.view.dispose();
    this.hud.root.remove();
  }
}
