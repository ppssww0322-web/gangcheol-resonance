import { describe, expect, it } from 'vitest';
import { ARCADE_LEVELS, BOSS_TOUGH, createRun, finalOf, rivalOf, stageOf } from '../src/arcade';
import { CHARACTER_IDS } from '../src/data/characters';
import { homeOf, STAGE_IDS } from '../src/data/stages';
import { ENDINGS, FINAL_WINS, OPENINGS, pairTalk, parseTalk, RIVAL_WINS } from '../src/data/story';
import { PAIR_TALKS } from '../src/data/story/pairs';
import { CHAPTERS, EPISODES } from '../src/data/story/episodes';
import { ARMOR } from '../src/data/balance';
import { TALES } from '../src/data/story/tales';
import { createBattle } from '../src/sim/state';
import { episodeSetup, MAIN } from '../src/story';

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
    const all = [...Object.values(PAIR_TALKS), ...Object.values(RIVAL_WINS), ...Object.values(FINAL_WINS), ...Object.values(OPENINGS).map((t) => t.text), ...Object.values(ENDINGS).map((t) => t.text), ...[...EPISODES, ...Object.values(TALES).flatMap((t) => t.episodes)].flatMap((e) => [...e.before, ...e.after].map((b) => b.text))].flatMap(parseTalk).map((l) => l.text).filter((t) => t.length > 4);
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
    expect(s.fighters.map((f) => f.tough)).toEqual([ARMOR['taehwang'], Math.trunc((ARMOR['taehwang']! * BOSS_TOUGH) / 100)]);
    expect(createBattle({ chars: ['gangrim', 'taehwang'] }).fighters[1].tough).toBe(ARMOR['taehwang']);
  });
});

describe('스토리', () => {
  it('5장 15전, SPEC의 순서대로', () => {
    expect(CHAPTERS.map((c) => c.name)).toEqual(['깨어남', '공명제전', '균열', '진실', '하나와 열둘']);
    expect(EPISODES.map((e) => `${e.mine}-${e.foe}`)).toEqual([
      'gangrim-cheolsan', 'gangrim-yuhwa', 'yuhwa-narae', 'seolrin-noejin', 'noejin-bia', 'gangrim-heukjo', 'bia-eunwol', 'eunwol-mir',
      'cheolsan-mir', 'narae-seolrin', 'yeoul-gangrim', 'heukjo-yeoul', 'mir-noejin', 'taehwang-heukjo', 'gangrim-taehwang',
    ]);
  });
  it('12기를 모두 조작하고 스테이지 10곳이 모두 나온다', () => {
    expect(new Set(EPISODES.map((e) => e.mine)).size).toBe(12);
    expect(new Set(EPISODES.map((e) => e.stage)).size).toBe(10);
  });
  it.each([...EPISODES, ...Object.values(TALES).flatMap((t) => t.episodes)].map((e) => [e.name, e] as const))('%s: 전투 앞뒤에 대화가 있고 등장인물이 맞다', (_, e) => {
    expect(new Set([e.mine, e.foe, ...e.assists, ...e.foeAssists]).size).toBe(6);
    // 싸우기 직전 토막은 싸우는 곳에서, 왼쪽이 플레이어다. 싸운 뒤 첫 토막은 진 쪽이 무릎을 꿇는다.
    for (const b of [e.before.at(-1)!, e.after[0]!]) { expect(b.stage).toBe(e.stage); expect(b.cast).toEqual([e.mine, e.foe]); }
    expect(e.after[0]!.fallen).toBe(e.foe);
    for (const b of [...e.before, ...e.after]) {
      const lines = parseTalk(b.text);
      expect(lines.length).toBeLessThanOrEqual(12);
      for (const l of lines) if (l.who) expect(b.cast).toContain(l.who);
      for (const id of b.cast) expect(lines.some((l) => l.who === id)).toBe(true);
    }
  });
  it('12기마다 자기 이야기 3편이 있고, 상대가 겹치지 않는다', () => {
    expect(Object.keys(TALES).sort()).toEqual([...CHARACTER_IDS].sort());
    for (const [id, t] of Object.entries(TALES)) {
      expect(t.episodes.every((e) => e.mine === id && e.foe !== id)).toBe(true);
      expect(new Set(t.episodes.map((e) => e.foe)).size).toBe(3);
    }
    const names = [...EPISODES, ...Object.values(TALES).flatMap((t) => t.episodes)].map((e) => e.name);
    expect(new Set(names).size).toBe(names.length);
  });
  it('보스 보정은 마지막 편에만, 쉬움으로 도전하면 빠진다', () => {
    expect(EPISODES.map((_, i) => episodeSetup(MAIN, i, false).bossTough).filter(Boolean)).toEqual([BOSS_TOUGH]);
    expect(episodeSetup(MAIN, 14, false).bossTough).toBe(BOSS_TOUGH);
    expect(episodeSetup(MAIN, 14, true)).toMatchObject({ level: 'easy' });
    expect(episodeSetup(MAIN, 14, true).bossTough).toBeUndefined();
  });
});
