import { describe, expect, it } from 'vitest';
import { ARCADE_LEVELS, BOSS_TOUGH, createRun, finalOf, rivalOf, stageOf } from '../src/arcade';
import { CHARACTER_IDS } from '../src/data/characters';
import { homeOf, STAGE_IDS } from '../src/data/stages';
import { ENDINGS, FINAL_WINS, OPENINGS, pairTalk, parseTalk, RIVAL_WINS } from '../src/data/story';
import { PAIR_TALKS } from '../src/data/story/pairs';
import { createBattle } from '../src/sim/state';

const pairs = CHARACTER_IDS.flatMap((a, i) => CHARACTER_IDS.slice(i + 1).map((b) => [a, b] as const));
const isLong = (a: string, b: string) => rivalOf(a) === b || rivalOf(b) === a || finalOf(a) === b || finalOf(b) === a;

describe('대화', () => {
  it('66조합이 빠짐없이 있고 남는 것이 없다', () => {
    expect(pairs).toHaveLength(66);
    expect(Object.keys(PAIR_TALKS).sort()).toEqual(pairs.map(([a, b]) => `${a}-${b}`).sort());
  });
  it.each(pairs)('%s-%s: 길이가 맞고 둘 다 말한다', (a, b) => {
    const lines = pairTalk(a, b);
    expect(lines).toEqual(pairTalk(b, a));
    expect(lines.length).toBeGreaterThanOrEqual(isLong(a, b) ? 6 : 4);
    expect(lines.length).toBeLessThanOrEqual(isLong(a, b) ? 10 : 6);
    expect(new Set(lines.map((l) => l.who))).toEqual(new Set([a, b]));
  });
  it('같은 대사를 두 번 쓰지 않는다', () => {
    const all = [...Object.values(PAIR_TALKS), ...Object.values(RIVAL_WINS), ...Object.values(FINAL_WINS), ...Object.values(OPENINGS).map((t) => t.text), ...Object.values(ENDINGS).map((t) => t.text)].flatMap(parseTalk).map((l) => l.text).filter((t) => t.length > 4);
    expect(all.filter((t, i) => all.indexOf(t) !== i)).toEqual([]);
    expect(all.filter((t) => t.length > 62)).toEqual([]);
  });
  it.each(CHARACTER_IDS.map((id) => [id]))('%s: 시작, 엔딩, 라이벌전과 최종전 승리 대사', (id) => {
    for (const t of [OPENINGS[id]!, ENDINGS[id]!]) {
      expect(STAGE_IDS).toContain(t.stage);
      expect(t.cast[0]).toBe(id);
      for (const l of parseTalk(t.text)) if (l.who) expect(t.cast).toContain(l.who);
    }
    expect(parseTalk(ENDINGS[id]!.text).length).toBeGreaterThanOrEqual(6);
    expect(new Set(parseTalk(RIVAL_WINS[id]!).map((l) => l.who))).toEqual(new Set([id, rivalOf(id)]));
    expect(new Set(parseTalk(FINAL_WINS[id]!).map((l) => l.who))).toEqual(new Set([id, finalOf(id)]));
  });
});

describe('아케이드', () => {
  it('난이도: 1~3 쉬움, 4~6 보통, 7~8 어려움', () => expect(ARCADE_LEVELS.join()).toBe('easy,easy,easy,normal,normal,normal,hard,hard'));
  it.each(CHARACTER_IDS.map((id) => [id]))('%s: 여덟 상대가 겹치지 않고 6전 라이벌, 8전 최종', (id) => {
    for (let n = 0; n < 50; n++) {
      const run = createRun(id, ['gangrim', 'yuhwa']);
      expect(run.foes).toHaveLength(8);
      expect(new Set([id, ...run.foes]).size).toBe(9);
      expect(run.foes[5]).toBe(id === 'yeoul' ? 'gangrim' : rivalOf(id));
      expect(run.foes[7]).toBe(id === 'taehwang' ? 'gangrim' : 'taehwang');
      for (run.at = 0; run.at < 8; run.at++) expect(stageOf(run)).toBe(homeOf(run.foes[run.at]!));
    }
  });
  it('보스 보정은 상대에게만 붙는다', () => {
    const s = createBattle({ chars: ['taehwang', 'taehwang'], bossTough: BOSS_TOUGH });
    expect(s.fighters.map((f) => f.tough)).toEqual([100, BOSS_TOUGH]);
    expect(createBattle({ chars: ['gangrim', 'taehwang'] }).fighters[1].tough).toBe(100);
  });
});
