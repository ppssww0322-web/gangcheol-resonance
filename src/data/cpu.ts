export interface CpuLevel {
  /** 상대 행동을 알아채기까지의 시간(프레임). 사람은 보통 12~20. 줄이면 강해진다. */
  readonly reaction: number;
  /** 아래는 모두 확률(%). */
  readonly guard: number;
  readonly evade: number;
  /** 연타를 한 번 더 이어갈 확률. 콤보 길이를 정한다. */
  readonly combo: number;
  /** 콤보 뒤 대시·점프·스킬로 더 잇는 확률. */
  readonly extend: number;
  readonly skill: number;
  readonly grab: number;
  /** 다음 행동을 정하기 전에 머뭇거리는 시간. */
  readonly pause: number;
}

export type CpuLevelId = 'easy' | 'normal' | 'hard';

export const CPU_LEVELS: Readonly<Record<CpuLevelId, CpuLevel>> = {
  easy: { reaction: 34, guard: 22, evade: 8, combo: 62, extend: 10, skill: 12, grab: 15, pause: 48 },
  normal: { reaction: 22, guard: 48, evade: 22, combo: 86, extend: 42, skill: 28, grab: 40, pause: 22 },
  hard: { reaction: 17, guard: 58, evade: 30, combo: 92, extend: 56, skill: 35, grab: 50, pause: 16 },
};
