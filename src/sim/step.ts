import { ASSISTS } from '../data/assists';
import * as B from '../data/battle';
import { CHARACTERS } from '../data/characters';
import { DASH_HIT, MOVES, PROJECTILES } from '../data/moves';
import type { Character, Hit, Move, ProjectileKind, RouteKey } from '../data/types';
import { angleOf, clamp, cos, div, length, ONE, sin, turnDiff, turnToward } from './fixed';
import { BTN, buttonsOf, dirOf, packInput, powerOf } from './input';
import { type BattleEvent, type BattleState, cloneState, type Fighter, type FighterState } from './state';

const M = B.M;
const BODY = div(M, 2);
/** 순서대로 확인하는 "눌렀을 때 한 번" 동작 버튼. */
const TAPS = BTN.melee | BTN.jump | BTN.shot | BTN.dash | BTN.skill1 | BTN.skill2 | BTN.ult | BTN.awaken;
const BUFFER = 11;

const charOf = (f: Fighter): Character => CHARACTERS[f.char]!;
const moveOf = (f: Fighter): Move => MOVES[f.move]!;
const isHurt = (f: Fighter) => f.st === 'stun' || f.st === 'launched' || f.st === 'break';

function emit(s: BattleState, k: BattleEvent['k'], who: number, p: { x: number; y: number; z: number }, n = 0, id = '', yaw = 0, by = '') {
  s.events.push({ k, who, x: p.x, y: p.y, z: p.z, yaw, n, id, by });
}

function setState(f: Fighter, st: FighterState): void {
  f.st = st;
  f.t = 0;
}

function toNeutral(f: Fighter): void {
  setState(f, f.y > 0 ? 'air' : 'free');
  f.move = '';
}

const yawTo = (a: { x: number; z: number }, b: { x: number; z: number }) => angleOf(b.x - a.x, b.z - a.z);

/** 한 프레임(60분의 1초)을 계산한다. 원래 상태는 바꾸지 않고 새 상태를 돌려준다. */
export function step(prev: BattleState, in1: number, in2: number): BattleState {
  const s = cloneState(prev);
  s.events = [];
  s.frame++;
  const inputs = [in1, in2] as const;
  const [a, b] = s.fighters;
  readButtons(a, in1);
  readButtons(b, in2);

  if (s.cut) {
    stepCutscene(s, inputs);
    return s;
  }
  if (s.phase === 'intro') {
    a.buf = b.buf = 0;
    if (--s.phaseT <= 0) {
      s.phase = 'fight';
      emit(s, 'start', 0, a);
    }
    return s;
  }
  if (s.hitstop > 0) {
    s.hitstop--;
    trySubstitute(s, 0);
    trySubstitute(s, 1);
    return s;
  }
  if (s.slow > 0) {
    s.slow--;
    if (s.slow % 3 !== 0) return s;
  }

  for (let i = 0; i < 2; i++) {
    const f = s.fighters[i]!;
    tickGauges(s, f);
    if (!trySubstitute(s, i) && !tryEscape(s, i, inputs[i]!)) control(s, i, inputs[i]!);
  }
  for (let i = 0; i < 2; i++) moveBody(s, i);
  pushApart(a, b);
  for (const f of s.fighters) keepInside(s, f);
  stepAssists(s);
  stepProjectiles(s);
  resolveHits(s);
  for (let i = 0; i < 2; i++) {
    const f = s.fighters[i]!;
    const d = turnDiff(f.camYaw, yawTo(f, s.fighters[1 - i]!));
    f.camYaw = (f.camYaw + (Math.abs(d) < 7 ? Math.sign(d) : div(d, 7))) & 1023;
  }
  judge(s);
  return s;
}

function readButtons(f: Fighter, input: number): void {
  const now = buttonsOf(input);
  const pressed = now & ~f.held;
  f.held = now;
  if (f.bufT > 0) f.bufT--;
  else f.buf = 0;
  if (f.subT > 0) f.subT--;
  if (pressed & BTN.sub) f.subT = 5;
  if (pressed & TAPS) {
    const p = pressed & TAPS;
    // 여러 개를 동시에 누르면 큰 기술(높은 비트)을 고른다.
    let top = BTN.awaken as number;
    while (!(p & top)) top >>= 1;
    f.buf = top;
    f.bufT = BUFFER;
  }
  // 멈칫하는 동안 눌렀다 떼도 방향이 사라지지 않게 대시를 누른 순간의 방향을 기억한다.
  if (pressed & BTN.dash) f.dashIn = packInput(0, dirOf(input), powerOf(input));
  if (pressed & BTN.melee) {
    // 연타 순간의 방향을 기억해 두었다가 마무리를 고를 때 쓴다.
    const dir = dirOf(input);
    f.lean = powerOf(input) === 0 ? 0 : dir <= 4 || dir >= 28 ? 1 : dir >= 12 && dir <= 20 ? -1 : 2;
  }
}

function tickGauges(s: BattleState, f: Fighter): void {
  f.t++;
  f.sinceHit++;
  if (f.grit > 0) f.grit--;
  if (f.inv > 0) f.inv--;
  if (f.cd1 > 0) f.cd1--;
  if (f.cd2 > 0) f.cd2--;
  if (f.awaken > 0) f.awaken--;
  if (f.afterT > 0) f.afterT--;
  if (f.esc > 0) f.esc--;
  if (s.frame % B.KI_REGEN_EVERY === 0) f.ki = Math.min(B.MAX_KI, f.ki + 1);
  f.sub = Math.min(B.MAX_SUB, f.sub + 1);
  if (f.guardWait > 0) f.guardWait--;
  else if (f.st !== 'break') f.guard = Math.min(B.MAX_GUARD, f.guard + B.GUARD_REGEN);
  if (isHurt(f)) f.comboT++;
  else if (f.st !== 'down') f.comboHits = f.comboDamage = f.comboT = f.walled = 0;
}

/** 잔상 회피: 맞은 직후 누르면 상대 뒤로 순간이동. */
function trySubstitute(s: BattleState, i: number): boolean {
  const f = s.fighters[i]!;
  if (f.subT <= 0 || (f.st !== 'stun' && f.st !== 'launched') || f.locked || f.sinceHit > B.SUB_WINDOW) return false;
  if (f.sub < B.SUB_BAR || f.hp <= 0 || s.phase !== 'fight') return false;
  const foe = s.fighters[1 - i]!;
  emit(s, 'sub', i, f, 0);
  f.sub -= B.SUB_BAR;
  f.subT = f.buf = 0;
  f.x = foe.x - div(cos(foe.facing) * 2 * M, ONE);
  f.z = foe.z - div(sin(foe.facing) * 2 * M, ONE);
  f.y = foe.y;
  f.vx = f.vy = f.vz = 0;
  keepInside(s, f);
  f.facing = yawTo(f, foe);
  f.inv = B.SUB_INVINCIBLE;
  f.jumps = 1;
  f.comboHits = f.comboDamage = f.comboT = f.walled = 0;
  toNeutral(f);
  emit(s, 'sub', i, f, 1);
  s.hitstop = 0;
  return true;
}

/** 앞(좁은 범위)이나 방향 없음은 상대에게 돌진, 나머지는 누른 쪽으로 짧게 대시. */
const isSideways = (input: number) => powerOf(input) > 0 && dirOf(input) > 2 && dirOf(input) < 30;

const dashInput = (f: Fighter, input: number) => (powerOf(input) > 0 ? input : f.dashIn);

function startStep(s: BattleState, i: number, input: number, id: string): void {
  const f = s.fighters[i]!;
  const yaw = (f.camYaw + dirOf(input) * 32) & 1023;
  const speed = f.awaken > 0 ? div(B.STEP_SPEED * B.AWAKEN_SPEED, 100) : B.STEP_SPEED;
  f.buf = 0;
  f.move = '';
  f.vx = div(cos(yaw) * speed, ONE);
  f.vz = div(sin(yaw) * speed, ONE);
  f.vy = 0;
  f.facing = yawTo(f, s.fighters[1 - i]!);
  f.inv = Math.max(f.inv, B.STEP_INVINCIBLE);
  setState(f, 'step');
  emit(s, 'dash', i, f, 1, id, yaw);
}

/** 맞는 중 탈출: 여러 대 맞은 뒤 방향과 대시를 함께 누르면 그쪽으로 빠져나간다. */
function tryEscape(s: BattleState, i: number, held: number): boolean {
  const f = s.fighters[i]!;
  const input = dashInput(f, held);
  if (f.buf !== BTN.dash || !isSideways(input) || (f.st !== 'stun' && f.st !== 'launched')) return false;
  if (f.locked || f.esc > 0 || f.comboHits < B.ESCAPE_HITS || f.ki < B.ESCAPE_COST || f.hp <= 0 || s.phase !== 'fight') return false;
  f.ki -= B.ESCAPE_COST;
  f.esc = B.ESCAPE_WAIT;
  f.comboHits = f.comboDamage = f.comboT = f.walled = 0;
  f.jumps = f.y > 0 ? 1 : 0;
  startStep(s, i, input, 'escape');
  f.inv = B.ESCAPE_INVINCIBLE;
  return true;
}

function startMove(s: BattleState, i: number, id: string): void {
  const f = s.fighters[i]!;
  const move = MOVES[id]!;
  if (id === charOf(f).ult) f.burst -= B.BURST_MISS;
  else f.ki -= move.cost ?? 0;
  f.move = id;
  f.hitMask = 0;
  f.connected = 0;
  f.facing = yawTo(f, s.fighters[1 - i]!);
  setState(f, 'attack');
  emit(s, move.cost ? 'skill' : 'swing', i, f, move.cost ?? 0, id, f.facing);
}

/** 버튼으로 쓰는 기술. 스킬은 기력, 필살기는 필살기 게이지가 모자라면 못 쓴다. */
function trySpecial(s: BattleState, i: number): boolean {
  const f = s.fighters[i]!;
  const c = charOf(f);
  const id = f.buf === BTN.skill1 ? c.skills[0] : f.buf === BTN.skill2 ? c.skills[1] : f.buf === BTN.ult ? c.ult : '';
  if (!id) return false;
  f.buf = 0;
  const isUlt = id === c.ult;
  if (isUlt ? f.burst < B.MAX_BURST : f.ki < (MOVES[id]!.cost ?? 0)) {
    emit(s, 'nope', i, f, 0, isUlt ? 'ult' : '');
    return false;
  }
  startMove(s, i, id);
  return true;
}

function tryDash(s: BattleState, i: number, held: number): boolean {
  const f = s.fighters[i]!;
  const input = dashInput(f, held);
  if (f.buf !== BTN.dash) return false;
  if (isSideways(input) && f.ki >= B.STEP_COST) {
    f.ki -= B.STEP_COST;
    startStep(s, i, input, 'step');
    return true;
  }
  f.buf = 0;
  if (f.ki < B.DASH_COST) {
    emit(s, 'nope', i, f);
    return false;
  }
  f.ki -= B.DASH_COST;
  f.facing = yawTo(f, s.fighters[1 - i]!);
  f.vx = f.vy = f.vz = 0;
  f.move = '';
  setState(f, 'dash');
  emit(s, 'dash', i, f, 0, '', f.facing);
  return true;
}

function tryJump(s: BattleState, i: number): boolean {
  const f = s.fighters[i]!;
  if (f.buf !== BTN.jump || f.jumps >= (charOf(f).jumps ?? 2)) return false;
  f.buf = 0;
  f.vy = f.jumps === 0 && f.y === 0 ? B.JUMP : B.JUMP2;
  f.jumps = f.y === 0 ? 1 : Math.max(2, f.jumps + 1);
  f.move = '';
  f.y = Math.max(f.y, 1);
  setState(f, 'air');
  emit(s, 'jump', i, f, f.jumps);
  return true;
}

function callAssist(s: BattleState, i: number, slot: 0 | 1, pressed: boolean): void {
  const f = s.fighters[i]!;
  if (!pressed || (slot === 0 ? f.cd1 : f.cd2) > 0 || isHurt(f) || f.st === 'down' || f.st === 'getup') return;
  const id = s.allies[i as 0 | 1][slot];
  const def = ASSISTS[id]!;
  if (slot === 0) f.cd1 = def.cooldown;
  else f.cd2 = def.cooldown;
  const foe = s.fighters[1 - i]!;
  const yaw = yawTo(f, foe);
  const side = slot === 0 ? 256 : -256;
  // 근접 지원은 상대 옆앞에, 원거리 지원은 부른 쪽 옆에 나타난다.
  const p = def.near
    ? { x: foe.x - div(cos(yaw + div(side, 3)) * 26000, ONE), y: 0, z: foe.z - div(sin(yaw + div(side, 3)) * 26000, ONE) }
    : { x: f.x + div(cos(yaw + side) * 14000, ONE), y: 0, z: f.z + div(sin(yaw + side) * 14000, ONE) };
  s.assists.push({ owner: i, id, slot: 2, move: def.move, ...p, facing: yawTo(p, foe), t: 0, hitMask: 0 });
  emit(s, 'assist', i, p, slot, id);
}

function control(s: BattleState, i: number, input: number): void {
  const f = s.fighters[i]!;
  const foe = s.fighters[1 - i]!;
  const c = charOf(f);
  if (s.phase !== 'fight') {
    if (f.st === 'free' || f.st === 'guard' || f.st === 'charge') {
      setStill(f);
      if (f.st !== 'free') toNeutral(f);
    } else advanceState(s, i, 0);
    return;
  }
  callAssist(s, i, 0, (input & BTN.assist1) !== 0);
  callAssist(s, i, 1, (input & BTN.assist2) !== 0);

  const power = powerOf(input);
  const want = (f.camYaw + dirOf(input) * 32) & 1023;
  const free = f.st === 'free' || f.st === 'air';

  if (free || f.st === 'guard' || f.st === 'charge') {
    if (f.buf === BTN.awaken) {
      f.buf = 0;
      if (!f.awakenUsed && f.hp * 100 <= B.MAX_HP * B.AWAKEN_HP) {
        f.awakenUsed = 1;
        f.awaken = B.AWAKEN_TIME;
        f.inv = B.AWAKEN_START;
        f.vx = f.vy = f.vz = 0;
        f.ki = Math.min(B.MAX_KI, f.ki + 300);
        setState(f, 'awaken');
        emit(s, 'awaken', i, f);
        return;
      }
      emit(s, 'nope', i, f);
    }
    if (f.st === 'guard' && f.stun > 0) f.stun--;
    else {
      if (f.st === 'guard' && f.buf === BTN.melee && f.y === 0) {
        f.buf = 0;
        startMove(s, i, c.grab ?? 'grab');
        return;
      }
      if (trySpecial(s, i) || tryDash(s, i, input) || tryJump(s, i)) return;
      if (f.buf === BTN.melee) {
        f.buf = 0;
        startMove(s, i, meleeStart(f, c));
        return;
      }
      if (f.buf === BTN.shot) {
        f.buf = 0;
        startMove(s, i, c.shot);
        return;
      }
    }
  }

  if (f.st === 'free' || f.st === 'guard' || f.st === 'charge') {
    const holdGuard = (input & BTN.guard) !== 0 || (f.st === 'guard' && f.stun > 0);
    if (holdGuard) {
      if (f.st !== 'guard') {
        setState(f, 'guard');
        f.stun = 0;
        f.facing = yawTo(f, foe);
      }
      f.facing = turnToward(f.facing, yawTo(f, foe), 14);
      brake(f, 5);
      return;
    }
    if (input & BTN.charge) {
      if (f.st !== 'charge') setState(f, 'charge');
      f.facing = yawTo(f, foe);
      if (f.t > 8) f.ki = Math.min(B.MAX_KI, f.ki + B.KI_CHARGE);
      brake(f, 5);
      return;
    }
    if (f.st !== 'free') toNeutral(f);
  }
  if (f.st === 'free' || f.st === 'air') {
    steer(f, c, power, want, yawTo(f, foe));
    return;
  }
  advanceState(s, i, input);
}

/** 근접 버튼의 첫 동작. 대시 직후에는 전용 공격이 나간다. */
function meleeStart(f: Fighter, c: Character): string {
  if (f.y > 0) return c.airChain[0]!;
  const after = f.afterT > 0 ? f.after : 0;
  f.afterT = 0;
  return after === 1 ? c.afterDash : after === 2 ? c.afterStep : c.first;
}

function steer(f: Fighter, c: Character, power: number, want: number, toFoe: number): void {
  let speed = power === 0 ? 0 : power === 1 ? c.walkSpeed : c.runSpeed;
  if (f.awaken > 0) speed = div(speed * B.AWAKEN_SPEED, 100);
  const soft = f.y > 0 ? 12 : 4;
  f.vx += div(div(cos(want) * speed, ONE) - f.vx, soft);
  f.vz += div(div(sin(want) * speed, ONE) - f.vz, soft);
  if (power === 0 && f.y === 0 && Math.abs(f.vx) + Math.abs(f.vz) < 60) setStill(f);
  const aim = power === 0 || f.y > 0 ? toFoe : want;
  f.facing = (f.facing + div(turnDiff(f.facing, aim), 3)) & 1023;
}

function setStill(f: Fighter): void {
  f.vx = 0;
  f.vz = 0;
}
function brake(f: Fighter, amount: number): void {
  f.vx -= div(f.vx, amount);
  f.vz -= div(f.vz, amount);
}

/** 자유롭지 않은 상태(공격, 대시, 휘청임 등)를 한 프레임 진행한다. */
function advanceState(s: BattleState, i: number, input: number): void {
  const f = s.fighters[i]!;
  const foe = s.fighters[1 - i]!;
  switch (f.st) {
    case 'attack': advanceAttack(s, i, f, foe, input); break;
    case 'step': advanceStep(s, i, f, foe, input); break;
    case 'dash': {
      if (f.t <= B.DASH_START) break;
      if (length(foe.x - f.x, foe.z - f.z) > B.DASH_LOCK) f.facing = turnToward(f.facing, yawTo(f, foe), B.DASH_TURN);
      const speed = f.awaken > 0 ? div(B.DASH_SPEED * B.AWAKEN_SPEED, 100) : B.DASH_SPEED;
      f.vx = div(cos(f.facing) * speed, ONE);
      f.vz = div(sin(f.facing) * speed, ONE);
      f.vy = clamp(div(foe.y - f.y, 5), -3200, 3200);
      if (f.y > 0 || f.vy > 0) f.y = Math.max(f.y, 1);
      if (f.t > B.DASH_START + B.DASH_TIME) rest(f, B.DASH_REST);
      break;
    }
    case 'rest':
      brake(f, 5);
      if (f.t >= f.stun) toNeutral(f);
      break;
    case 'break':
    case 'stun':
      brake(f, 7);
      if (f.t >= f.stun) {
        if (f.st === 'break') f.guard = B.MAX_GUARD;
        toNeutral(f);
      }
      break;
    case 'launched':
      f.vx -= div(f.vx, 60);
      f.vz -= div(f.vz, 60);
      break;
    case 'down':
      brake(f, 8);
      f.inv = 2;
      if (f.t >= B.DOWN_TIME && s.phase === 'fight') setState(f, 'getup');
      break;
    case 'getup':
      setStill(f);
      f.inv = 2;
      if (f.t >= B.GETUP_TIME) {
        toNeutral(f);
        f.locked = 0;
        f.inv = B.WAKE_INVINCIBLE;
      }
      break;
    case 'awaken':
      f.vx = f.vy = f.vz = 0;
      if (f.t >= B.AWAKEN_START) toNeutral(f);
      break;
    default: brake(f, 6);
  }
}

function advanceStep(s: BattleState, i: number, f: Fighter, foe: Fighter, input: number): void {
  f.facing = turnToward(f.facing, yawTo(f, foe), 40);
  f.vy = 0;
  if (f.t > B.STEP_MOVE) brake(f, 3);
  if (f.t >= B.STEP_CANCEL && f.buf && s.phase === 'fight') {
    if (trySpecial(s, i) || tryDash(s, i, input) || tryJump(s, i)) return;
    if (f.buf === BTN.melee) {
      f.buf = 0;
      startMove(s, i, f.y > 0 ? charOf(f).airChain[0]! : charOf(f).afterStep);
      return;
    }
  }
  if (f.t >= B.STEP_TIME) {
    toNeutral(f);
    f.after = 2;
    f.afterT = B.AFTER_DASH;
  }
}

function rest(f: Fighter, frames: number): void {
  setState(f, 'rest');
  f.stun = frames;
  f.move = '';
}

/** 땅이 깨졌다고 화면과 소리에 알린다. */
function emitQuake(s: BattleState, who: number, p: { x: number; z: number }, yaw: number, q: NonNullable<Move['quake']>): void {
  emit(s, 'quake', who, { x: p.x + div(cos(yaw) * q.ahead, ONE), y: 0, z: p.z + div(sin(yaw) * q.ahead, ONE) }, q.size, '', yaw);
}

function advanceAttack(s: BattleState, i: number, f: Fighter, foe: Fighter, input: number): void {
  const move = moveOf(f);
  const c = charOf(f);
  const airborne = f.y > 0;
  const lunge = move.lunge;
  const firstHit = move.hits[0]?.from ?? move.shots?.[0]?.at ?? 0;
  if (f.t < firstHit) f.facing = turnToward(f.facing, yawTo(f, foe), 24);

  const dist = length(foe.x - f.x, foe.z - f.z);
  if (lunge && f.t >= lunge.from && f.t <= lunge.to) {
    // 상대 바로 앞에서 멈춰서 뚫고 지나가지 않게 한다.
    const speed = clamp(dist - (move.gap ?? B.STRIKE_GAP), 0, lunge.speed);
    f.vx = div(cos(f.facing) * speed, ONE);
    f.vz = div(sin(f.facing) * speed, ONE);
    if (airborne) f.vy = clamp(div(foe.y - f.y, 3), -2600, 2600);
  } else {
    brake(f, 4);
    if (airborne) f.vy = clamp(f.vy, -500, 500);
  }
  if (move.rise && f.t >= move.rise.from && f.t <= move.rise.to) {
    f.y = Math.max(f.y, 1);
    f.vy = move.rise.speed;
  }
  if (move.warp && move.warp.at === f.t) warp(s, i, f, foe, move.warp.behind);
  for (const [slot, c] of (move.clones ?? []).entries()) {
    if (c.at !== f.t) continue;
    const yaw = yawTo(foe, f) + c.angle;
    const p = { x: foe.x + div(cos(yaw) * 17000, ONE), y: 0, z: foe.z + div(sin(yaw) * 17000, ONE) };
    // 2번 자리는 지원 기체가 쓰므로 셋째 분신은 3번에 선다.
    s.assists.push({ owner: i, id: f.char, slot: slot < 2 ? slot : slot + 1, move: c.move, ...p, facing: yawTo(p, foe), t: 0, hitMask: 0 });
    emit(s, 'sub', i, p, 1);
  }

  if (move.quake && move.quake.at === f.t && !airborne) emitQuake(s, i, f, f.facing, move.quake);

  for (const shot of move.shots ?? []) {
    if (shot.at !== f.t) continue;
    const yaw = (f.facing + shot.spread) & 1023;
    fire(s, i, f, foe, yaw, shot);
  }

  if (f.t >= move.cancel && f.buf) {
    const chainIndex = airborne ? c.airChain.indexOf(f.move) : -1;
    const routes = airborne ? undefined : c.combo[f.move];
    if (f.connected) {
      if (trySpecial(s, i) || tryDash(s, i, input)) return;
      if (f.buf === BTN.jump) {
        // 지상 연타 중 점프 = 띄우기, 띄운 뒤 점프 = 따라 올라가기
        if (routes) {
          f.buf = 0;
          startMove(s, i, c.launch);
          return;
        }
        if (tryJump(s, i)) {
          f.vx = div(cos(f.facing) * 900, ONE);
          f.vz = div(sin(f.facing) * 900, ONE);
          if (f.jumps === 1) f.vy = 3000;
          return;
        }
      }
    }
    if (f.buf === BTN.melee && (chainIndex >= 0 || routes)) {
      f.buf = 0;
      const next = routes ? pickRoute(f, move, routes) : c.airChain[chainIndex + 1];
      if (next) startMove(s, i, next);
      return;
    }
    if (f.buf === BTN.shot && move.shots && f.move === c.shot && !airborne) {
      f.buf = 0;
      startMove(s, i, c.shot);
      return;
    }
  }
  if (f.t >= move.total) toNeutral(f);
}

/** 상대 뒤로 순간이동한다. */
function warp(s: BattleState, i: number, f: Fighter, foe: Fighter, behind: number): void {
  emit(s, 'sub', i, f, 0);
  const yaw = yawTo(f, foe);
  f.x = foe.x + div(cos(yaw) * behind, ONE);
  f.z = foe.z + div(sin(yaw) * behind, ONE);
  f.y = foe.y;
  f.vx = f.vy = f.vz = 0;
  keepInside(s, f);
  f.facing = yawTo(f, foe);
  emit(s, 'sub', i, f, 1);
}

/** 발사체 하나를 만든다. 본체와 지원 기체가 함께 쓴다. */
function fire(s: BattleState, owner: number, from: { x: number; y: number; z: number }, foe: Fighter, yaw: number, shot: NonNullable<Move['shots']>[number]): void {
  const kind = PROJECTILES[shot.kind]!;
  const ahead = shot.ahead ?? 9000;
  const base = shot.foe ? foe : from;
  const far = shot.foe ? shot.ahead ?? 0 : ahead;
  if (shot.around) {
    s.projectiles.push({
      id: s.nextId++, owner, kind: shot.kind,
      x: foe.x + div(cos(yaw) * ahead, ONE), y: foe.y + 10000, z: foe.z + div(sin(yaw) * ahead, ONE),
      yaw: (yaw + 512) & 1023, vy: 0, t: 0, left: kind.times, wait: 0,
    });
    emit(s, 'shot', owner, from, 1, shot.kind, yaw);
    return;
  }
  s.projectiles.push({
    id: s.nextId++, owner, kind: shot.kind,
    x: base.x + div(cos(yaw) * far, ONE), y: kind.ground ? 0 : from.y + 12000, z: base.z + div(sin(yaw) * far, ONE),
    yaw, vy: 0, t: 0, left: kind.times, wait: 0,
  });
  emit(s, 'shot', owner, from, kind.small ? 0 : 1, shot.kind, yaw);
}

/** 누른 방향, 누른 박자 순서로 연타의 다음 동작을 고른다. */
function pickRoute(f: Fighter, move: Move, routes: Partial<Record<RouteKey, string>>): string | undefined {
  const lean = f.lean === 1 ? routes.front : f.lean === -1 ? routes.back : f.lean === 2 ? routes.side : undefined;
  if (lean) return lean;
  if (routes.late && f.bufT >= BUFFER - 1 && f.t >= move.cancel + B.LATE) return routes.late;
  return routes.neutral;
}

function moveBody(s: BattleState, i: number): void {
  const f = s.fighters[i]!;
  f.x += f.vx;
  f.z += f.vz;
  if (f.y > 0 || f.vy > 0) {
    f.y += f.vy;
    if (f.st === 'launched') f.vy -= B.HIT_GRAVITY + Math.min(90, div(f.comboT, 3));
    else if (f.st === 'air' || f.st === 'rest' || f.st === 'stun') f.vy -= B.GRAVITY;
    else if (f.st === 'attack') f.vy -= 25;
  }
  if (f.y <= 0 && f.vy <= 0) {
    const fall = 0 - f.vy;
    f.y = 0;
    f.vy = 0;
    f.jumps = 0;
    if (f.st === 'launched') {
      emit(s, 'land', i, f, fall > 3000 ? 2 : 1);
      setState(f, f.hp <= 0 ? 'ko' : 'down');
      f.inv = 2;
    } else if (f.st === 'air') {
      toNeutral(f);
      if (fall > 600) emit(s, 'land', i, f, 0);
    } else if (f.st === 'attack' && charOf(f).airChain.includes(f.move)) rest(f, 8);
  }
}

function pushApart(a: Fighter, b: Fighter): void {
  const passes = (f: Fighter) => f.st === 'launched' || f.st === 'down' || f.st === 'getup' || f.st === 'ko';
  if (passes(a) || passes(b) || Math.abs(a.y - b.y) > 16000) return;
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const dist = length(dx, dz);
  const over = B.BODY_GAP - dist;
  if (over <= 0) return;
  const yaw = dist === 0 ? a.facing : angleOf(dx, dz);
  const px = div(cos(yaw) * div(over + 1, 2), ONE);
  const pz = div(sin(yaw) * div(over + 1, 2), ONE);
  a.x -= px;
  a.z -= pz;
  b.x += px;
  b.z += pz;
}

/** 보이지 않는 벽. 세게 부딪히면 충격파와 함께 튕긴다. */
function keepInside(s: BattleState, f: Fighter): void {
  const limit = B.ARENA - BODY;
  const r = length(f.x, f.z);
  if (r <= limit) return;
  const yaw = angleOf(f.x, f.z);
  f.x = div(cos(yaw) * limit, ONE);
  f.z = div(sin(yaw) * limit, ONE);
  if (f.st !== 'launched') return;
  const speed = length(f.vx, f.vz);
  f.vx = 0 - div(f.vx, 3);
  f.vz = 0 - div(f.vz, 3);
  if (speed < 1800 || f.walled) return;
  f.walled = 1;
  f.vy = 1700;
  f.hp = Math.max(s.training ? 1 : 0, f.hp - div(B.WALL_DAMAGE * 100, f.tough));
  f.comboDamage += B.WALL_DAMAGE;
  s.hitstop = Math.max(s.hitstop, 10);
  emit(s, 'wall', s.fighters.indexOf(f), f, speed, '', yaw);
}

function stepAssists(s: BattleState): void {
  for (const a of s.assists) {
    a.t++;
    const move = MOVES[a.move]!;
    const foe = s.fighters[1 - a.owner]!;
    const lunge = move.lunge;
    if (a.t < (move.hits[0]?.from ?? 24)) a.facing = turnToward(a.facing, yawTo(a, foe), 20);
    if (lunge && a.t >= lunge.from && a.t <= lunge.to) {
      const speed = clamp(length(foe.x - a.x, foe.z - a.z) - (move.gap ?? 14000), 0, lunge.speed);
      a.x += div(cos(a.facing) * speed, ONE);
      a.z += div(sin(a.facing) * speed, ONE);
    }
    if (move.quake && move.quake.at === a.t) emitQuake(s, a.owner, a, a.facing, move.quake);
    for (const shot of move.shots ?? []) {
      if (shot.at !== a.t) continue;
      fire(s, a.owner, a, foe, (a.facing + shot.spread) & 1023, shot);
    }
  }
  s.assists = s.assists.filter((a) => a.t < MOVES[a.move]!.total);
}

function stepProjectiles(s: BattleState): void {
  for (const p of s.projectiles) {
    const kind = PROJECTILES[p.kind]!;
    const foe = s.fighters[1 - p.owner]!;
    p.t++;
    if (p.wait > 0) p.wait--;
    const owner = s.fighters[p.owner]!;
    if (kind.orbit) {
      if (isHurt(owner) || owner.st === 'down') { p.left = 0; emit(s, 'fizzle', p.owner, p); continue; }
      p.yaw = (p.yaw + kind.speed) & 1023;
      p.x = owner.x + div(cos(p.yaw) * kind.orbit, ONE);
      p.z = owner.z + div(sin(p.yaw) * kind.orbit, ONE);
      p.y = owner.y + 10000;
      continue;
    }
    if (kind.mine) {
      // vy는 덫이 밟혔는지 적어 두는 자리로 쓴다. 날아가지 않으므로 겹치지 않는다.
      if (!p.vy && p.t > 14 && foe.y < 9000 && foe.inv === 0 && length(p.x - foe.x, p.z - foe.z) < kind.mine) {
        p.vy = 1;
        p.t = kind.life - 5;
        emit(s, 'quake', p.owner, p, div(kind.radius, 1000), p.kind, p.yaw);
      }
      continue;
    }
    if (kind.ring || p.t <= (kind.hold ?? 0)) continue;
    if (kind.back && p.t >= kind.back) {
      if (p.t === kind.back) p.left = kind.times;
      p.yaw = yawTo(p, owner);
      if (length(p.x - owner.x, p.z - owner.z) < 9000) { p.left = 0; continue; }
    }
    if (kind.arm === p.t && kind.ground) emit(s, 'quake', p.owner, p, div(kind.radius, 1000), p.kind, p.yaw);
    if (kind.pull && foe.inv === 0 && !foe.locked && foe.st !== 'down' && foe.st !== 'getup') {
      const dist = length(p.x - foe.x, p.z - foe.z);
      if (dist < (kind.pullRange ?? 0) && dist > 3000) {
        const yaw = yawTo(foe, p);
        foe.x += div(cos(yaw) * kind.pull, ONE);
        foe.z += div(sin(yaw) * kind.pull, ONE);
      }
    }
    if (kind.turn && p.left === kind.times) p.yaw = turnToward(p.yaw, yawTo(p, foe), kind.turn);
    // 이미 맞히기 시작한 큰 탄은 느려져서 여러 번 때린다.
    const speed = p.left < kind.times && !kind.back ? div(kind.speed, 4) : kind.speed;
    p.x += div(cos(p.yaw) * speed, ONE);
    p.z += div(sin(p.yaw) * speed, ONE);
    if (kind.ground) p.y = 0;
    else {
      const drop = foe.y + 10000 - p.y;
      // 높은 곳에서 쏜 탄은 상대에게 닿을 때 높이가 맞도록 비스듬히 내려간다. 뛰어오른 상대는 천천히만 쫓는다.
      const steps = Math.max(1, div(length(foe.x - p.x, foe.z - p.z), Math.max(1, speed)));
      p.y = Math.max(3000, p.y + (drop < 0 ? clamp(div(drop, steps), -4500, 0) : clamp(div(drop, 12), 0, 900)));
    }
  }
  // 작은 탄은 큰 탄이나 상대 돌진(준비 동작 포함)에 닿으면 사라진다.
  for (const p of s.projectiles) {
    if (!PROJECTILES[p.kind]!.small) continue;
    const near = (q: { x: number; y: number; z: number }, r: number) => length(p.x - q.x, p.z - q.z) < r && Math.abs(p.y - q.y) < 2 * M;
    const foe = s.fighters[1 - p.owner]!;
    const eaten = (foe.st === 'dash' && near(foe, 15000))
      || s.projectiles.some((q) => q.owner !== p.owner && q.left > 0 && near(q, PROJECTILES[q.kind]!.radius + 4000));
    if (eaten) {
      p.left = 0;
      emit(s, 'fizzle', p.owner, p);
    }
  }
  s.projectiles = s.projectiles.filter((p) => p.left > 0 && p.t < PROJECTILES[p.kind]!.life && length(p.x, p.z) < B.ARENA + 2 * M);
}

interface PendingHit { by: number; hit: Hit; src: { x: number; y: number; z: number }; yaw: number; small?: boolean; apply: (result: number) => void }

function inReach(src: { x: number; y: number; z: number }, yaw: number, hit: Hit, foe: Fighter): boolean {
  const dx = foe.x - src.x;
  const dz = foe.z - src.z;
  const ahead = div(dx * cos(yaw) + dz * sin(yaw), ONE);
  const side = Math.abs(div(dz * cos(yaw) - dx * sin(yaw), ONE));
  return ahead > -4000 && ahead <= hit.reach + BODY && side <= hit.width + BODY && Math.abs(foe.y - src.y) <= hit.height;
}

/** 발사체가 상대에게 닿았는지. 고리는 번진 둘레에서, 넓은 벽은 폭 전체에서 닿는다. */
function shotTouches(p: BattleState['projectiles'][number], kind: ProjectileKind, foe: Fighter): boolean {
  if (kind.mine && !p.vy) return false;
  const dist = length(p.x - foe.x, p.z - foe.z);
  if (kind.ring) return foe.y < 7000 && Math.abs(dist - p.t * kind.speed) < kind.radius + BODY;
  if (Math.abs(p.y - foe.y - 10000) > kind.radius + 11000) return false;
  if (!kind.width) return dist <= kind.radius + BODY;
  const dx = foe.x - p.x;
  const dz = foe.z - p.z;
  if (kind.ground && foe.y > 11000) return false;
  return Math.abs(div(dx * cos(p.yaw) + dz * sin(p.yaw), ONE)) <= kind.radius + BODY && Math.abs(div(dz * cos(p.yaw) - dx * sin(p.yaw), ONE)) <= kind.width + BODY;
}

/** 양쪽의 판정을 먼저 모두 모은 뒤 한꺼번에 적용한다. 먼저 계산되는 쪽이 유리하지 않게 하기 위해서다. */
function resolveHits(s: BattleState): void {
  const pending: PendingHit[] = [];
  const [a, b] = s.fighters;
  const flying = (f: Fighter) => f.st === 'dash' && f.t > B.DASH_START;
  const touching = length(a.x - b.x, a.z - b.z) < 15500 && Math.abs(a.y - b.y) < 17000;
  if (touching && flying(a) && flying(b)) {
    for (const f of s.fighters) {
      f.vx = 0 - div(cos(f.facing) * 2600, ONE);
      f.vz = 0 - div(sin(f.facing) * 2600, ONE);
      rest(f, 22);
    }
    s.hitstop = 10;
    emit(s, 'clash', 0, { x: div(a.x + b.x, 2), y: a.y, z: div(a.z + b.z, 2) }, 10);
    return;
  }
  for (let i = 0; i < 2; i++) {
    const f = s.fighters[i]!;
    const foe = s.fighters[1 - i]!;
    if (flying(f) && touching) {
      pending.push({
        by: i, hit: DASH_HIT, src: f, yaw: f.facing,
        apply: (result) => {
          if (f.st !== 'dash') return;
          if (result === 2) {
            f.vx = 0 - div(cos(f.facing) * 2200, ONE);
            f.vz = 0 - div(sin(f.facing) * 2200, ONE);
            rest(f, 24);
          } else if (result === 1) {
            setStill(f);
            f.vy = 0;
            toNeutral(f);
            f.after = 1;
            f.afterT = B.AFTER_DASH;
          }
        },
      });
    }
    if (f.st === 'attack') {
      moveOf(f).hits.forEach((hit, index) => {
        const bit = 1 << index;
        if (f.t < hit.from || f.t > hit.to || f.hitMask & bit) return;
        // 잡기의 던지기는 붙잡았을 때만 나간다.
        if (hit.throw && index > 0 && !(f.hitMask & 1)) return;
        if (!inReach(f, f.facing, hit, foe)) return;
        pending.push({ by: i, hit, src: f, yaw: f.facing, apply: (r) => { if (r) { f.hitMask |= bit; f.connected = r === 3 ? 1 : r; } } });
      });
    }
  }
  for (const p of s.assists) {
    MOVES[p.move]!.hits.forEach((hit, index) => {
      const bit = 1 << index;
      if (hit.throw && index > 0 && !(p.hitMask & 1)) return;
      if (p.t < hit.from || p.t > hit.to || p.hitMask & bit || !inReach(p, p.facing, hit, s.fighters[1 - p.owner]!)) return;
      pending.push({ by: p.owner, hit, src: p, yaw: p.facing, apply: (r) => { if (r) p.hitMask |= bit; } });
    });
  }
  for (const p of s.projectiles) {
    const kind = PROJECTILES[p.kind]!;
    const foe = s.fighters[1 - p.owner]!;
    if (p.wait > 0 || p.left <= 0 || p.t < (kind.arm ?? 0) || !shotTouches(p, kind, foe)) continue;
    pending.push({ by: p.owner, hit: kind.hit, small: kind.small, src: p, yaw: kind.ring || kind.mine ? yawTo(p, foe) : p.yaw, apply: (r) => { if (r) { p.left--; p.wait = kind.every; } } });
  }
  // 같은 프레임에 서로 필살기가 맞으면 하나만 컷신이 된다.
  for (const p of pending) p.apply(s.cut ? 0 : applyHit(s, p.by, p.hit, p.src, p.yaw, p.small));
}

/** 0 안 맞음, 1 맞음, 2 막힘, 3 버팀(아머) */
function applyHit(s: BattleState, by: number, hit: Hit, src: { x: number; z: number }, yaw: number, small = false): number {
  const a = s.fighters[by]!;
  const v = s.fighters[1 - by]!;
  if (v.inv > 0 || v.locked || v.st === 'down' || v.st === 'getup' || v.st === 'ko' || s.phase !== 'fight') return 0;
  const at = { x: v.x, y: v.y + 11000, z: v.z };

  if (v.st === 'guard' && !hit.throw && Math.abs(turnDiff(v.facing, yawTo(v, src))) <= 280) {
    v.guard -= hit.guard;
    v.guardWait = B.GUARD_WAIT;
    v.hp = Math.max(1, v.hp - div(hit.damage, 16));
    v.vx = div(cos(yaw) * 900, ONE);
    v.vz = div(sin(yaw) * 900, ONE);
    if (v.guard <= 0) {
      v.guard = 0;
      setState(v, 'break');
      v.stun = B.BREAK_TIME;
      v.comboHits = v.comboDamage = v.comboT = 0;
      s.hitstop = 16;
      emit(s, 'break', 1 - by, at, 16, '', yaw);
    } else {
      v.stun = 11;
      s.hitstop = Math.max(s.hitstop, Math.min(6, hit.stop));
      emit(s, 'guard', 1 - by, at, hit.stop, '', yaw);
    }
    return 2;
  }

  const counter = v.st === 'attack' ? moveOf(v).counter : undefined;
  if (counter && v.t >= counter.from && v.t <= counter.to && !hit.throw && !hit.ult) {
    startMove(s, 1 - by, counter.move);
    v.inv = Math.max(v.inv, 24);
    s.hitstop = Math.max(s.hitstop, 10);
    emit(s, 'guard', 1 - by, at, 14, 'counter', yaw);
    return 2;
  }

  const power = a.awaken > 0 ? B.AWAKEN_POWER : 100;
  const armor = v.st === 'attack' ? moveOf(v).armor : undefined;
  if (armor && v.t >= armor.from && v.t <= armor.to && hit.react === 'stagger' && !hit.throw && !hit.ult) {
    v.hp = Math.max(1, v.hp - div(hit.damage * power, 200));
    s.hitstop = Math.max(s.hitstop, 4);
    emit(s, 'guard', 1 - by, at, 4, 'armor', yaw);
    return 3;
  }

  // 원거리 연사로 상대를 묶어 둘 수 없게, 작은 탄은 한동안 다시 굳히지 못한다. 기를 모으는 상대는 언제나 끊는다.
  if (small) {
    if (v.grit > 0 && v.st !== 'charge') {
      v.hp = Math.max(1, v.hp - div(hit.damage * B.SHOT_WORN * power, 10000));
      emit(s, 'guard', 1 - by, at, 2, 'armor', yaw);
      return 3;
    }
    v.grit = B.SHOT_RESIST;
  }

  if (!isHurt(v)) v.comboHits = v.comboDamage = v.comboT = v.walled = 0;
  v.comboHits++;
  const scale = Math.max(B.SCALE_MIN, 100 - Math.max(0, v.comboHits - B.SCALE_FREE) * B.SCALE_DROP);
  const damage = div(hit.damage * scale * power, 100 * v.tough);
  v.hp = Math.max(s.training ? 1 : 0, v.hp - damage);
  v.comboDamage += damage;
  a.maxCombo = Math.max(a.maxCombo, v.comboHits);
  a.ki = Math.min(B.MAX_KI, a.ki + B.KI_ON_HIT);
  v.ki = Math.min(B.MAX_KI, v.ki + B.KI_ON_HURT);
  if (!hit.ult) {
    a.burst = Math.min(B.MAX_BURST, a.burst + div(damage, B.BURST_DEALT));
    v.burst = Math.min(B.MAX_BURST, v.burst + div(damage, B.BURST_TAKEN));
  }
  v.sinceHit = 0;
  if (v.st === 'break') v.guard = B.MAX_GUARD;
  v.move = '';
  v.facing = yawTo(v, a);

  let { react, push, lift } = hit;
  if (v.comboHits >= B.COMBO_HITS || v.comboT >= B.COMBO_TIME || v.hp <= 0) {
    if (v.hp > 0) v.locked = 1;
    if (react !== 'slam') {
      react = 'blow';
      push = Math.max(push, 2600);
      lift = Math.max(lift, 1700);
    }
  }
  v.vx = div(cos(yaw) * push, ONE);
  v.vz = div(sin(yaw) * push, ONE);
  if (react === 'stagger' && v.y === 0) {
    setState(v, 'stun');
    v.stun = hit.stun;
    v.vy = 0;
  } else {
    setState(v, 'launched');
    v.vy = react === 'stagger' ? Math.max(lift, 800) : react === 'slam' && v.y === 0 ? Math.abs(lift) : lift;
    v.y = Math.max(v.y, 1);
  }
  if (s.overtime) v.hp = 0;
  s.hitstop = Math.max(s.hitstop, hit.stop);
  emit(s, 'hit', by, at, hit.stop, react, yaw, `${hit.area ?? 'gut'}:${hit.feel ?? 'fist'}`);

  if (hit.ult && v.hp > 0) {
    s.cut = { who: by, t: 0 };
    a.burst = 0;
    // 컷신의 주먹과 발이 닿도록 상대 앞에 세운다.
    a.x = v.x - div(cos(yaw) * B.STRIKE_GAP, ONE);
    a.z = v.z - div(sin(yaw) * B.STRIKE_GAP, ONE);
    a.facing = yaw;
    s.hitstop = 0;
    s.projectiles = [];
    s.assists = [];
    emit(s, 'cut', by, at, 0, a.move);
  }
  return 1;
}

function stepCutscene(s: BattleState, inputs: readonly number[]): void {
  const cut = s.cut!;
  const a = s.fighters[cut.who]!;
  const v = s.fighters[1 - cut.who]!;
  const ult = charOf(a).ultimate;
  const power = a.awaken > 0 ? B.AWAKEN_POWER : 100;
  const skip = s.skippable && cut.t > 20 && ((inputs[0]! | inputs[1]!) & BTN.skip) !== 0;
  do {
    cut.t++;
    for (const [at, damage] of ult.beats) {
      if (at !== cut.t) continue;
      const real = div(damage * power, v.tough);
      v.hp = Math.max(s.training ? 1 : 0, v.hp - real);
      v.comboDamage += real;
      v.comboHits++;
      a.maxCombo = Math.max(a.maxCombo, v.comboHits);
      emit(s, 'cutHit', cut.who, v, damage, '', a.facing);
    }
  } while (skip && cut.t < ult.frames);
  if (cut.t < ult.frames) return;
  s.cut = null;
  a.vx = a.vy = a.vz = 0;
  a.buf = v.buf = 0;
  a.y = 0;
  toNeutral(a);
  v.y = 6000;
  v.locked = v.hp > 0 ? 1 : 0;
  setState(v, 'launched');
  v.vx = div(cos(a.facing) * 3400, ONE);
  v.vz = div(sin(a.facing) * 3400, ONE);
  v.vy = 1500;
  judge(s);
}

function judge(s: BattleState): void {
  const [a, b] = s.fighters;
  if (s.phase === 'over') {
    if (s.phaseT > 0) s.phaseT--;
    return;
  }
  if (s.cut) return;
  if (s.training) {
    for (const f of s.fighters) {
      f.ki = B.MAX_KI;
      f.burst = B.MAX_BURST;
      f.sub = B.MAX_SUB;
      if (!isHurt(f) && f.st !== 'down') f.hp = B.MAX_HP;
    }
    return;
  }
  if (a.hp <= 0 || b.hp <= 0) {
    finish(s, a.hp <= 0 && b.hp <= 0 ? 2 : a.hp <= 0 ? 1 : 0);
    s.slow = 75;
    emit(s, 'ko', s.winner, a.hp <= 0 ? a : b);
    return;
  }
  if (--s.time > 0) return;
  if (a.hp !== b.hp) finish(s, a.hp > b.hp ? 0 : 1);
  else if (!s.overtime) {
    s.overtime = 1;
    s.time = B.OVERTIME;
    emit(s, 'overtime', 0, a);
  } else finish(s, 2);
}

function finish(s: BattleState, winner: number): void {
  s.phase = 'over';
  s.phaseT = B.OUTRO;
  s.winner = winner;
}
