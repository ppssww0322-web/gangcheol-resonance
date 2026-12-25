import type { CpuLevelId } from './data/cpu';
import { CHARACTER_IDS } from './data/characters';
import { homeOf, type StageId } from './data/stages';
import { keepSaves } from './keep';

/** 아케이드 8전의 난이도. 6전은 라이벌전, 8전은 최종전이다. */
export const ARCADE_LEVELS: readonly CpuLevelId[] = ['easy', 'easy', 'easy', 'normal', 'normal', 'normal', 'hard', 'hard'];
export const RIVAL_AT = 5;
export const FINAL_AT = 7;
/** 최종 보스 태황이 받는 피해: 100을 이 값으로 나눈 만큼. 올리면 더 오래 버틴다. 플레이어가 쓰는 태황에는 쓰지 않는다. */
export const BOSS_TOUGH = 110;

const RIVALS: Readonly<Record<string, string>> = {
  gangrim: 'heukjo', heukjo: 'gangrim', yuhwa: 'narae', narae: 'yuhwa', cheolsan: 'mir', mir: 'cheolsan',
  seolrin: 'noejin', noejin: 'seolrin', bia: 'eunwol', eunwol: 'bia',
  // 여울의 라이벌은 최종전에서 만나므로 6전은 강림이다.
  yeoul: 'gangrim', taehwang: 'yeoul',
};
export const rivalOf = (id: string): string => RIVALS[id]!;
export const finalOf = (id: string): string => (id === 'taehwang' ? 'gangrim' : 'taehwang');

export interface ArcadeRun {
  mine: string;
  assists: [string, string];
  /** 상대 여덟. */
  foes: string[];
  /** 지금 몇 번째 상대인지(0~7). 8이면 끝까지 이겼다. */
  at: number;
  retries: number;
  /** 싸운 시간(초)을 모두 더한 값. */
  seconds: number;
}

/** 라이벌과 최종 상대를 빼고 여섯을 겹치지 않게 뽑는다. */
export function createRun(mine: string, assists: readonly [string, string], random: () => number = Math.random): ArcadeRun {
  const rival = rivalOf(mine);
  const last = finalOf(mine);
  const pool = CHARACTER_IDS.filter((id) => id !== mine && id !== rival && id !== last);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j]!, pool[i]!];
  }
  return { mine, assists: [...assists], foes: [...pool.slice(0, 5), rival, pool[5]!, last], at: 0, retries: 0, seconds: 0 };
}

export const stageOf = (run: ArcadeRun): StageId => homeOf(run.foes[run.at]!);
export const isBoss = (run: ArcadeRun): boolean => run.at === FINAL_AT && run.foes[run.at] === 'taehwang';

const STORE = 'gangcheol.arcade.v1';
interface Saved { run: ArcadeRun | null; cleared: string[] }

function read(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) ?? '{}') as Partial<Saved>;
    const known = (id: unknown): id is string => (CHARACTER_IDS as readonly unknown[]).includes(id);
    const r = s.run;
    const ok = r && known(r.mine) && r.assists?.length === 2 && r.assists.every(known) && r.foes?.length === 8 && r.foes.every(known) && Number.isInteger(r.at) && r.at >= 0 && r.at < 8;
    return { run: ok ? { ...r, retries: r.retries || 0, seconds: r.seconds || 0 } : null, cleared: Array.isArray(s.cleared) ? s.cleared.filter(known) : [] };
  } catch {
    return { run: null, cleared: [] };
  }
}
function write(s: Saved): void {
  keepSaves();
  try { localStorage.setItem(STORE, JSON.stringify(s)); } catch { /* 저장이 막힌 브라우저에서는 이번 접속 동안만 진행된다. */ }
}
export const loadRun = (): ArcadeRun | null => read().run;
export const loadCleared = (): string[] => read().cleared;
export const saveRun = (run: ArcadeRun | null): void => write({ ...read(), run });
export function saveCleared(id: string): void {
  const s = read();
  write({ run: null, cleared: s.cleared.includes(id) ? s.cleared : [...s.cleared, id] });
}
