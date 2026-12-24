import type { BattleSetup } from './battle';
import { BOSS_TOUGH } from './arcade';
import { CHAPTERS, EPISODES } from './data/story/episodes';

/** 스토리 모드의 진행. 몇 편까지 이겼는지 하나만 기억한다(0~15). 캐릭터 선택에는 영향을 주지 않는다. */
const STORE = 'gangcheol.story.v1';

export function loadStory(): number {
  try {
    const n: unknown = (JSON.parse(localStorage.getItem(STORE) ?? '{}') as { done?: unknown }).done;
    return Number.isInteger(n) ? Math.min(EPISODES.length, Math.max(0, n as number)) : 0;
  } catch {
    return 0;
  }
}
/** at번째 편을 이겼다. 예전 편을 다시 이긴 것은 진행을 되돌리지 않는다. */
export function winEpisode(at: number): void {
  try { localStorage.setItem(STORE, JSON.stringify({ done: Math.max(loadStory(), at + 1) })); } catch { /* 저장이 막힌 브라우저에서는 이번 접속 동안만 진행된다. */ }
}

export const chapterOf = (at: number): number => Math.floor(at / 3);
export const isChapterStart = (at: number): boolean => at % 3 === 0;
export const chapterCard = (at: number): { small: string; big: string } => ({ small: `${chapterOf(at) + 1}장`, big: CHAPTERS[chapterOf(at)]!.name });

/** easy면 지고 나서 고른 '쉬움으로 도전'이다. 보스 보정도 뺀다. */
export function episodeSetup(at: number, easy: boolean): BattleSetup {
  const e = EPISODES[at]!;
  return { mine: e.mine, foe: e.foe, assists: [...e.assists], foeAssists: [...e.foeAssists], stage: e.stage, level: easy ? 'easy' : e.level, ...(e.boss && !easy ? { bossTough: BOSS_TOUGH } : {}) };
}
