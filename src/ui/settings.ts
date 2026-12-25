import type { ButtonName } from '../sim/input';
import type { Quality } from '../render/battleView';
import { DEFAULT_PICKS, type SoundPicks } from '../audio/sfx';

export type MoveKey = 'up' | 'down' | 'left' | 'right';
export type Action = MoveKey | Exclude<ButtonName, 'skip'>;

export interface Settings {
  keys: Record<Action, string>;
  volume: number;
  /** 배경 음악 음량(%). */
  music: number;
  /** 효과음 계열마다 고른 후보 번호(0부터). 8단계에 새 소리를 기본으로 바꾸며 이름도 바꿔, 예전 선택은 쓰지 않는다. */
  strikeSounds: SoundPicks;
  quality: Quality;
  /** 번쩍임과 흔들림 줄이기. */
  calm: boolean;
  /** 터치 조작 크기(%), 진하기(%), 가장자리에서 떨어진 거리(px). */
  touch: { stick: number; size: number; opacity: number; x: number; y: number };
}

export const ACTION_NAMES: Record<Action, string> = {
  up: '앞으로', down: '뒤로', left: '왼쪽', right: '오른쪽',
  melee: '근접', jump: '점프', shot: '원거리', dash: '대시', guard: '가드', sub: '잔상 회피', charge: '기력 충전',
  skill1: '스킬 1', skill2: '스킬 2', ult: '필살기', awaken: '각성', assist1: '지원 1', assist2: '지원 2',
};

export const DEFAULT_SETTINGS: Settings = {
  keys: {
    up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD',
    melee: 'KeyJ', jump: 'KeyK', shot: 'KeyL', dash: 'Space', guard: 'KeyI', sub: 'KeyO', charge: 'KeyU',
    skill1: 'KeyQ', skill2: 'KeyE', ult: 'KeyR', awaken: 'KeyF', assist1: 'KeyG', assist2: 'KeyH',
  },
  volume: 70,
  music: 50,
  strikeSounds: { ...DEFAULT_PICKS },
  quality: 'mid',
  calm: false,
  touch: { stick: 100, size: 100, opacity: 80, x: 0, y: 0 },
};

const STORE = 'gangcheol.settings.v1';

/** 저장된 값 가운데 기본값과 종류가 같은 것만 받아들인다. 망가진 기록 때문에 소리나 조작이 죽지 않게 한다. */
function mend<T extends object>(base: T, saved: unknown): T {
  const from = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
  return Object.fromEntries(Object.entries(base).map(([k, v]) => {
    const s = from[k];
    if (v && typeof v === 'object') return [k, mend(v as object, s)];
    return [k, typeof s === typeof v && (typeof s !== 'number' || Number.isFinite(s)) ? s : v];
  })) as T;
}

export function loadSettings(): Settings {
  const base = structuredClone(DEFAULT_SETTINGS);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) base.calm = true;
  try {
    const s = mend(base, JSON.parse(localStorage.getItem(STORE) ?? '{}'));
    const percent = (n: number) => Math.min(100, Math.max(0, n));
    return { ...s, volume: percent(s.volume), music: percent(s.music), quality: ['low', 'mid', 'high'].includes(s.quality) ? s.quality : base.quality };
  } catch {
    return base;
  }
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(STORE, JSON.stringify(s));
  } catch { /* 저장이 막힌 브라우저에서는 이번 접속 동안만 유지된다. */ }
}

/** 이미 다른 동작이 쓰는 키면 그 동작을 돌려준다. */
export const keyOwner = (keys: Settings['keys'], code: string, except: Action): Action | undefined =>
  (Object.keys(keys) as Action[]).find((a) => a !== except && keys[a] === code);

export function keyLabel(code: string): string {
  const named: Record<string, string> = { Space: '스페이스', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ShiftLeft: '왼쪽 Shift', ShiftRight: '오른쪽 Shift', ControlLeft: '왼쪽 Ctrl', Enter: 'Enter', Tab: 'Tab' };
  return named[code] ?? code.replace(/^Key|^Digit/, '').replace('Numpad', '숫자패드 ');
}
