import { ARMOR } from '../data/balance';
import { div } from './fixed';
import { ARENA, INTRO, M, MATCH_TIME, MAX_GUARD, MAX_HP, MAX_SUB, START_KI } from '../data/battle';

/**
 * free 땅에서 자유, air 공중에서 자유, attack 공격 중, dash 코어 대시, step 방향 대시, rest 짧은 빈틈,
 * guard 가드, break 가드 브레이크, charge 충전, awaken 각성 연출,
 * stun 휘청, launched 떠서 날아감, down 쓰러짐, getup 일어남, ko 패배
 */
export type FighterState =
  | 'free' | 'air' | 'attack' | 'dash' | 'step' | 'rest' | 'guard' | 'break' | 'charge' | 'awaken'
  | 'stun' | 'launched' | 'down' | 'getup' | 'ko';

export interface Fighter {
  char: string;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  facing: number;
  /** 카메라와 조작의 기준 방향. 상대 쪽을 부드럽게 따라간다. */
  camYaw: number;
  hp: number; ki: number;
  /** 필살기 게이지. */
  burst: number;
  sub: number; guard: number; guardWait: number;
  st: FighterState;
  /** 현재 상태가 된 뒤 지난 프레임. */
  t: number;
  move: string;
  /** 이미 맞힌 판정(비트). */
  hitMask: number;
  /** 0 아직, 1 맞힘, 2 막힘 */
  connected: number;
  /** 마지막 근접 버튼 때의 방향: 1 앞, -1 뒤, 2 옆, 0 없음. */
  lean: number;
  /** 대시 직후 전용 공격: 1 돌진 뒤, 2 방향 대시 뒤와 남은 시간. */
  after: number; afterT: number;
  /** 대시를 누른 순간의 방향 입력. */
  dashIn: number;
  /** 맞는 중 탈출을 다시 쓸 때까지. */
  esc: number;
  stun: number;
  inv: number;
  /** 작은 탄에 굳지 않는 남은 시간. */
  grit: number;
  /** 콤보 제한에 걸려 바닥에 닿을 때까지 무적. */
  locked: number;
  jumps: number;
  held: number;
  buf: number; bufT: number; subT: number;
  /** 지금 맞고 있는 콤보. */
  comboHits: number; comboDamage: number; comboT: number; sinceHit: number;
  walled: number;
  awaken: number; awakenUsed: number;
  cd1: number; cd2: number;
  maxCombo: number;
  /** 받는 피해 보정(100이 보통, 클수록 덜 다친다). 기체별 맷집에 보스 보정을 곱한 값. */
  tough: number;
}

export interface Projectile {
  id: number; owner: number; kind: string;
  x: number; y: number; z: number; yaw: number; vy: number;
  t: number; left: number; wait: number;
}

export interface AssistState {
  owner: number; id: string; move: string;
  /** 0, 1은 분신, 2는 지원 기체. 같은 기체가 함께 나와도 화면이 구분할 수 있게 한다. */
  slot: number;
  x: number; y: number; z: number; facing: number;
  t: number; hitMask: number;
}

/** 화면과 소리에 알려 주는 일. 전투 결과에는 쓰이지 않는다. */
export interface BattleEvent {
  k: 'hit' | 'guard' | 'break' | 'wall' | 'land' | 'dash' | 'clash' | 'sub' | 'jump' | 'shot' | 'swing' | 'skill'
    | 'awaken' | 'assist' | 'cut' | 'cutHit' | 'ko' | 'start' | 'overtime' | 'quake' | 'fizzle' | 'nope';
  /** 일을 일으킨 쪽(0, 1). */
  who: number;
  x: number; y: number; z: number; yaw: number;
  /** 세기(히트스톱 길이 등). */
  n: number;
  id: string;
  /** 맞은 자리와 때린 느낌('face:fist'). 맞았을 때만 채운다. */
  by: string;
}

export interface BattleState {
  frame: number;
  phase: 'intro' | 'fight' | 'over';
  phaseT: number;
  time: number;
  overtime: number;
  /** -1 진행 중, 0/1 승자, 2 무승부 */
  winner: number;
  hitstop: number;
  slow: number;
  cut: { who: number; t: number } | null;
  nextId: number;
  training: number;
  skippable: number;
  fighters: [Fighter, Fighter];
  /** 양쪽의 지원 기체 두 기씩. */
  allies: readonly [readonly [string, string], readonly [string, string]];
  projectiles: Projectile[];
  assists: AssistState[];
  events: BattleEvent[];
}

export interface BattleOptions {
  chars: readonly [string, string];
  allies?: readonly [readonly [string, string], readonly [string, string]];
  /** 연습: 체력과 게이지가 다시 찬다. */
  training?: boolean;
  /** CPU전에서만 컷신을 건너뛸 수 있다. */
  skippable?: boolean;
  /** 상대(1번)가 보스일 때의 피해 보정. */
  bossTough?: number;
}

function createFighter(char: string, x: number, facing: number, tough: number): Fighter {
  return {
    char, x, y: 0, z: 0, vx: 0, vy: 0, vz: 0, facing, camYaw: facing,
    hp: MAX_HP, ki: START_KI, burst: 0, sub: MAX_SUB, guard: MAX_GUARD, guardWait: 0,
    st: 'free', t: 0, move: '', hitMask: 0, connected: 0, lean: 0, after: 0, afterT: 0, esc: 0, dashIn: 0, stun: 0, inv: 0, grit: 0, locked: 0, jumps: 0,
    held: 0, buf: 0, bufT: 0, subT: 0, comboHits: 0, comboDamage: 0, comboT: 0, sinceHit: 0, walled: 0,
    awaken: 0, awakenUsed: 0, cd1: 0, cd2: 0, maxCombo: 0, tough,
  };
}

export function createBattle(options: BattleOptions): BattleState {
  const gap = Math.min(4 * M, ARENA);
  return {
    frame: 0, phase: 'intro', phaseT: INTRO, time: MATCH_TIME, overtime: 0, winner: -1,
    hitstop: 0, slow: 0, cut: null, nextId: 1,
    training: options.training ? 1 : 0, skippable: options.skippable ? 1 : 0,
    fighters: [createFighter(options.chars[0], 0 - gap, 0, ARMOR[options.chars[0]]!), createFighter(options.chars[1], gap, 512, div(ARMOR[options.chars[1]]! * (options.bossTough ?? 100), 100))],
    allies: options.allies ?? [['cheolsan', 'seolrin'], ['cheolsan', 'seolrin']],
    projectiles: [], assists: [], events: [],
  };
}

export function cloneState(s: BattleState): BattleState {
  return {
    ...s,
    cut: s.cut ? { ...s.cut } : null,
    fighters: [{ ...s.fighters[0] }, { ...s.fighters[1] }],
    projectiles: s.projectiles.map((p) => ({ ...p })),
    assists: s.assists.map((a) => ({ ...a })),
    events: s.events.map((e) => ({ ...e })),
  };
}

/** 상태 요약값. 두 기기의 결과가 같은지 비교할 때 쓴다. */
export function hashState(s: BattleState): number {
  const text = JSON.stringify(s);
  let h = 0x811c9dc5 | 0;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}
