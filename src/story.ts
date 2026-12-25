import type { BattleSetup } from './battle';
import { BOSS_TOUGH } from './arcade';
import { CHAPTERS, type Episode, EPISODES } from './data/story/episodes';
import { TALES } from './data/story/tales';
import { keepSaves } from './keep';

/**
 * 스토리 모드의 진행. 이야기는 본편('main') 15편과 기체마다 3편씩이다.
 * 이야기마다 몇 편까지 이겼는지만 기억한다. 어떤 이야기든 처음부터 고를 수 있고 캐릭터 선택에는 영향을 주지 않는다.
 */
export const MAIN = 'main';
export const STORY_IDS: readonly string[] = [MAIN, ...Object.keys(TALES)];
export const episodesOf = (story: string): readonly Episode[] => (story === MAIN ? EPISODES : TALES[story]!.episodes);

const STORE = 'gangcheol.story.v1';
export type StoryProgress = Readonly<Record<string, number>>;

export function loadStory(): StoryProgress {
  let saved: { done?: unknown; tales?: Record<string, unknown> | null } = {};
  try { saved = (JSON.parse(localStorage.getItem(STORE) ?? '{}') as typeof saved | null) ?? {}; } catch { /* 망가진 기록은 처음부터로 본다. */ }
  return Object.fromEntries(STORY_IDS.map((id) => {
    const n = id === MAIN ? saved.done : saved.tales?.[id];
    return [id, Number.isInteger(n) ? Math.min(episodesOf(id).length, Math.max(0, n as number)) : 0];
  }));
}
/** at번째 편을 이겼다. 예전 편을 다시 이긴 것은 진행을 되돌리지 않는다. */
export function winEpisode(story: string, at: number): void {
  const now = loadStory();
  const { [MAIN]: done, ...tales } = { ...now, [story]: Math.max(now[story]!, at + 1) };
  keepSaves();
  try { localStorage.setItem(STORE, JSON.stringify({ done, tales })); } catch { /* 저장이 막힌 브라우저에서는 진행이 남지 않는다. */ }
}

export const chapterOf = (at: number): number => Math.floor(at / 3);
/** 장이나 이야기가 시작될 때 띄우는 제목. 시작이 아니면 없다. */
export function cardOf(story: string, at: number, name: (id: string) => string): { small: string; big: string } | undefined {
  if (at % 3 !== 0) return undefined;
  return story === MAIN ? { small: `${chapterOf(at) + 1}장`, big: CHAPTERS[chapterOf(at)]!.name } : { small: `${name(story)}의 이야기`, big: TALES[story]!.name };
}

/** easy면 지고 나서 고른 '쉬움으로 도전'이다. 보스 보정도 뺀다. */
export function episodeSetup(story: string, at: number, easy: boolean): BattleSetup {
  const e = episodesOf(story)[at]!;
  return { mine: e.mine, foe: e.foe, assists: [...e.assists], foeAssists: [...e.foeAssists], stage: e.stage, level: easy ? 'easy' : e.level, ...(e.boss && !easy ? { bossTough: BOSS_TOUGH } : {}) };
}
