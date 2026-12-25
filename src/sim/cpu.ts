import { AWAKEN_HP, DASH_COST, MAX_BURST, ESCAPE_COST, LATE, STEP_COST, M, MAX_HP, SUB_BAR } from '../data/battle';
import { CPU_LEVELS, type CpuLevelId } from '../data/cpu';
import { CHARACTERS } from '../data/characters';
import { MOVES } from '../data/moves';
import { div, length, nextRandom } from './fixed';
import { BTN, packInput } from './input';
import type { BattleState, FighterState } from './state';

/** CPU가 "본" 상대 모습. 반응 속도만큼 지난 장면만 판단에 쓴다. 상대의 버튼 입력은 보지 않는다. */
interface Sight { st: FighterState; move: string; t: number; dist: number; y: number; shot: boolean }

export interface CpuMemory {
  level: CpuLevelId;
  seed: number;
  sights: Sight[];
  /** 지금 하기로 한 이동. */
  dir: number; power: number;
  hold: number; holdT: number;
  thinkT: number;
  /** 같은 위협이나 콤보에 주사위를 한 번만 굴리기 위한 표시. */
  threat: string; seenHits: number; subWait: number;
  tap: number;
  escape: boolean;
  keepGoing: boolean; finisher: number;
  lastMove: string;
}

export function createCpu(level: CpuLevelId, seed: number): CpuMemory {
  return { level, seed, sights: [], dir: 0, power: 0, hold: 0, holdT: 0, thinkT: 30, threat: '', seenHits: 0, subWait: -1, tap: 0, escape: false, keepGoing: true, finisher: 0, lastMove: '' };
}

/** 상태를 보고 이번 프레임에 누를 버튼을 정한다. 사람과 똑같이 입력값만 돌려준다. */
export function cpuInput(m: CpuMemory, s: BattleState, side: number): number {
  const lv = CPU_LEVELS[m.level];
  const me = s.fighters[side]!;
  const foe = s.fighters[1 - side]!;
  const roll = (percent: number) => {
    m.seed = nextRandom(m.seed);
    return (m.seed >>> 8) % 100 < percent;
  };
  const pick = (n: number) => {
    m.seed = nextRandom(m.seed);
    return (m.seed >>> 8) % n;
  };

  m.sights.push({
    st: foe.st, move: foe.move, t: foe.t, y: foe.y, dist: length(foe.x - me.x, foe.z - me.z),
    shot: s.projectiles.some((p) => p.owner !== side && length(p.x - me.x, p.z - me.z) < 6 * M),
  });
  if (m.sights.length > lv.reaction) m.sights.shift();
  if (s.phase !== 'fight' || s.cut) return 0;
  const seen = m.sights[0]!;
  const dist = m.sights[m.sights.length - 1]!.dist;

  // 버튼은 눌렀다 떼야 다시 인식되므로 한 프레임씩 번갈아 누른다.
  const out = (buttons: number, dir = m.dir, power = m.power) => {
    const taps = s.frame % 2 === 0 ? buttons : 0;
    return packInput(taps, dir, power);
  };

  /** 거리에 맞는 스킬 버튼. 맞는 것이 없으면 스킬 1. */
  const use = CHARACTERS[me.char]!.skillUse;
  const skillFor = (range: 'near' | 'far'): number => {
    const fits = [use[0] === range || use[0] === 'any', use[1] === range || use[1] === 'any'];
    return fits[0] && fits[1] ? (pick(2) ? BTN.skill1 : BTN.skill2) : fits[1] ? BTN.skill2 : BTN.skill1;
  };

  // ── 맞는 중: 콤보마다 몇 번째 타격에서 회피할지 주사위로 정한다 ──
  if (me.st === 'stun' || me.st === 'launched') {
    m.holdT = 0;
    if (me.comboHits !== m.seenHits) {
      m.seenHits = me.comboHits;
      if (me.comboHits % 4 === 2 && me.sub >= SUB_BAR && roll(lv.evade)) m.subWait = 3 + pick(8);
      if (me.comboHits % 4 === 0 && me.esc === 0 && me.ki >= ESCAPE_COST && roll(lv.evade * 2)) m.escape = true;
    }
    if (m.subWait >= 0 && m.subWait-- === 0) return packInput(BTN.sub);
    if (m.escape) {
      m.escape = false;
      return packInput(BTN.dash, [8, 16, 24][pick(3)]!, 2);
    }
    return 0;
  }
  m.seenHits = 0;
  m.subWait = -1;

  // ── 공격 중: 맞았으면 이어 치고, 마무리와 연결을 고른다 ──
  if (me.st === 'attack') {
    if (me.move !== m.lastMove) {
      m.lastMove = me.move;
      m.keepGoing = roll(me.connected === 2 ? 40 : lv.combo);
      if (/_(l1|dash|step)$/.test(me.move)) m.finisher = pick(8);
    }
    if (!m.keepGoing) return 0;
    const move = MOVES[me.move]!;
    if (me.connected === 1 && me.t >= move.cancel) {
      if (me.move.endsWith('_launch') && roll(lv.extend)) return out(BTN.jump);
      const ender = /_(neutral|push|a3|skill1|sweep|charged|quake)$/.test(me.move);
      if ((ender || me.move.endsWith('_pull')) && roll(lv.extend)) {
        if (me.burst >= MAX_BURST && !ender && roll(60)) return out(BTN.ult);
        if (me.ki >= 350 && roll(50)) return out(skillFor('near'));
        if (me.ki >= DASH_COST && !me.move.endsWith('_pull')) return out(BTN.dash, 0, 0);
      }
    }
    if (me.connected !== 1 && me.t > move.cancel + 4) return 0;
    // 뒤로 이어 치기로 했으면 끌어당기기까지 간다.
    if (m.finisher === 2 && /_(body|low)$/.test(me.move)) return out(BTN.melee, 16, 2);
    if (/_(l[234]|spin|heel)$/.test(me.move)) {
      if (m.finisher === 1) return out(BTN.melee, 0, 2);
      if (m.finisher === 2) return out(BTN.melee, 16, 2);
      if (m.finisher === 3 && me.connected === 1) return out(BTN.jump, 0, 0);
      if (m.finisher === 4) return out(BTN.melee, 8, 2);
      if (m.finisher === 5 && /_l[234]$/.test(me.move)) return me.t < move.cancel + LATE ? 0 : out(BTN.melee, 0, 0);
      // 셋째·넷째 타까지 이어 간 뒤 한 박자 쉬고 땅 부수기
      if (m.finisher === 6 && me.move.endsWith('_l3') || m.finisher === 7 && me.move.endsWith('_l4')) return me.t < move.cancel + LATE ? 0 : out(BTN.melee, 0, 0);
    }
    return out(BTN.melee, 0, 0);
  }
  m.lastMove = '';
  if (me.st !== 'free' && me.st !== 'air' && me.st !== 'guard' && me.st !== 'charge') return 0;

  // ── 위협을 알아챘을 때: 막기, 비키기, 뛰기 ──
  const attackNear = seen.st === 'attack' && seen.dist < 4 * M && seen.move !== 'grab';
  const threat = seen.st === 'dash' ? 'dash' : attackNear ? 'attack' : seen.shot ? 'shot' : '';
  if (threat !== m.threat) {
    m.threat = threat;
    if (threat && roll(lv.guard)) {
      const parry = use.indexOf('parry');
      if (parry >= 0 && threat !== 'shot' && me.ki >= 350 && roll(40)) return out(parry ? BTN.skill2 : BTN.skill1);
      const way = pick(10);
      if (threat === 'attack' || way < 6) {
        m.hold = BTN.guard;
        // 탄은 짧게만 막는다. 오래 막으면 연사에 갇힌다.
        m.holdT = threat === 'shot' ? 12 + pick(10) : 26 + pick(24);
      } else {
        m.hold = 0;
        m.holdT = 26;
        m.dir = way < 8 ? 8 : 24;
        m.power = 2;
        if (way === 9) return out(BTN.jump);
        if (me.ki >= STEP_COST) return packInput(BTN.dash, m.dir, 2);
      }
    }
  }
  if (m.holdT > 0) {
    m.holdT--;
    if (m.hold === BTN.guard && dist < 17000 && m.holdT < 10 && roll(6)) return packInput(BTN.guard | BTN.melee);
    // 충전 중에 상대가 다가오면 멈춘다.
    if (m.hold === BTN.charge && (seen.dist < 5 * M || me.ki >= 1000)) m.holdT = 0;
    return packInput(m.hold, m.dir, m.hold ? 0 : m.power);
  }
  m.hold = 0;

  if (!me.awakenUsed && me.hp * 100 <= MAX_HP * AWAKEN_HP && dist > 3 * M && roll(8)) return out(BTN.awaken);
  const helpless = seen.st === 'down' || seen.st === 'getup';

  if (m.thinkT > 0) {
    m.thinkT--;
    return packInput(0, m.dir, m.power);
  }
  m.thinkT = lv.pause + pick(lv.pause + 6);

  // ── 다음 행동 고르기 ──
  if (helpless) {
    // 쓰러진 상대에게는 거리를 벌리거나 기력을 모은다.
    if (me.ki < 800) {
      m.hold = BTN.charge;
      m.holdT = 40 + pick(40);
      return packInput(BTN.charge);
    }
    m.dir = pick(2) ? 8 : 24;
    m.power = 2;
    return packInput(0, m.dir, m.power);
  }
  const canAssist = (me.cd1 === 0 || me.cd2 === 0) && dist > 2 * M && dist < 11 * M;
  if (canAssist && roll(lv.skill)) return out(me.cd1 === 0 && pick(2) ? BTN.assist1 : BTN.assist2);
  if (dist < 24000) {
    if (seen.st === 'guard' && roll(lv.grab)) {
      m.hold = BTN.guard;
      m.holdT = 9;
      return packInput(BTN.guard);
    }
    if (me.burst >= MAX_BURST && roll(div(lv.skill, 3))) return out(BTN.ult);
    if (me.ki >= 250 && roll(div(lv.skill, 3))) return out(skillFor('near'));
    m.power = 0;
    m.thinkT = 2;
    return out(BTN.melee, 0, 0);
  }
  m.dir = [0, 0, 0, 4, 28, 8, 24][pick(7)]!;
  m.power = 2;
  if (dist < 5 * M) {
    m.dir = 0;
    m.thinkT = Math.min(m.thinkT, 12);
    if (me.ki >= DASH_COST && roll(30)) return out(BTN.dash, 0, 0);
    if (me.ki >= STEP_COST * 3 && roll(lv.extend) && roll(40)) return packInput(BTN.dash, pick(2) ? 5 : 27, 2);
    return packInput(0, m.dir, m.power);
  }
  // 탄이 계속 날아오면 멀리서 버티지 않고 돌진으로 뚫거나 비스듬히 달려든다.
  if (seen.shot && roll(lv.combo)) {
    if (me.ki >= DASH_COST && roll(70)) return out(BTN.dash, 0, 0);
    m.dir = pick(2) ? 3 : 29;
    m.thinkT = Math.min(m.thinkT, 14);
    return packInput(0, m.dir, m.power);
  }
  const plan = pick(100);
  if (plan < 34 && me.ki >= DASH_COST) return out(BTN.dash, 0, 0);
  if (plan < 52) return out(BTN.shot);
  if (plan < 58) return out(BTN.jump);
  if (me.ki >= 400 && roll(lv.skill)) return out(skillFor('far'));
  if (me.ki < 500 && dist > 7 * M) {
    m.hold = BTN.charge;
    m.holdT = 40 + pick(50);
    return packInput(BTN.charge);
  }
  return packInput(0, m.dir, m.power);
}
