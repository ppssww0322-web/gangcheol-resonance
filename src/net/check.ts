import { CHARACTERS } from '../data/characters';
import { MOVES, PROJECTILES } from '../data/moves';
import { type StageId, STAGES } from '../data/stages';
import { type BattleState, createBattle, type FighterState } from '../sim/state';

/**
 * 인터넷으로 받은 값 검사. 상대는 고친 게임으로 아무 값이나 보낼 수 있으므로, 쓰기 전에 모두 여기를 거친다.
 * `이름 in 표`는 'constructor'처럼 자바스크립트에 원래 있는 이름도 통과시키므로 쓰지 않는다.
 */
export const isChar = (id: unknown): id is string => typeof id === 'string' && Object.hasOwn(CHARACTERS, id);
export const isStage = (id: unknown): id is StageId => typeof id === 'string' && Object.hasOwn(STAGES, id);

type Bag = Record<string, unknown>;
const STATES: Record<FighterState, 1> = { free: 1, air: 1, attack: 1, dash: 1, step: 1, rest: 1, guard: 1, break: 1, charge: 1, awaken: 1, stun: 1, launched: 1, down: 1, getup: 1, ko: 1 };
const isBag = (v: unknown): v is Bag => typeof v === 'object' && v !== null && !Array.isArray(v);
const isWho = (v: unknown): boolean => v === 0 || v === 1;
const isMove = (v: unknown): boolean => typeof v === 'string' && (v === '' || Object.hasOwn(MOVES, v));
/** keys가 모두 정수로 들어 있는가. */
const ints = (v: Bag, keys: readonly string[]): boolean => keys.every((k) => Number.isSafeInteger(v[k]));
const list = (v: unknown, max: number, ok: (x: Bag) => boolean): boolean => Array.isArray(v) && v.length <= max && v.every((x) => isBag(x) && ok(x));

const sample = createBattle({ chars: ['gangrim', 'gangrim'] });
const numbers = (v: object): string[] => Object.entries(v).filter(([, x]) => typeof x === 'number').map(([k]) => k);
const STATE_INTS = numbers(sample);
const FIGHTER_INTS = numbers(sample.fighters[0]);

/** 받은 전투 상태를 읽는다. 모양이 조금이라도 이상하면 null. */
export function readState(text: string): BattleState | null {
  let s: unknown;
  try { s = JSON.parse(text); } catch { return null; }
  if (!isBag(s) || !ints(s, STATE_INTS)) return null;
  const ok = (s['phase'] === 'intro' || s['phase'] === 'fight' || s['phase'] === 'over')
    && [-1, 0, 1, 2].includes(s['winner'] as number)
    && (s['cut'] === null || (isBag(s['cut']) && isWho(s['cut']['who']) && ints(s['cut'], ['t'])))
    && list(s['fighters'], 2, (f) => ints(f, FIGHTER_INTS) && isChar(f['char']) && typeof f['st'] === 'string' && Object.hasOwn(STATES, f['st']) && isMove(f['move']) && (f['st'] !== 'attack' || f['move'] !== ''))
    && (s['fighters'] as unknown[]).length === 2
    && Array.isArray(s['allies']) && s['allies'].length === 2 && s['allies'].every((a) => Array.isArray(a) && a.length === 2 && a.every(isChar))
    && list(s['projectiles'], 200, (p) => ints(p, ['id', 'x', 'y', 'z', 'yaw', 'vy', 't', 'left', 'wait']) && isWho(p['owner']) && typeof p['kind'] === 'string' && Object.hasOwn(PROJECTILES, p['kind']))
    && list(s['assists'], 40, (a) => ints(a, ['slot', 'x', 'y', 'z', 'facing', 't', 'hitMask']) && isWho(a['owner']) && isChar(a['id']) && a['move'] !== '' && isMove(a['move']))
    && list(s['events'], 200, (e) => ints(e, ['who', 'x', 'y', 'z', 'yaw', 'n']) && ['k', 'id', 'by'].every((k) => typeof e[k] === 'string'));
  return ok ? (s as unknown as BattleState) : null;
}
