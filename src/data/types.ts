/**
 * 전투 데이터의 모양(타입) 모음.
 * 단위: 거리 10000 = 1m, 시간 1 = 1프레임(60분의 1초), 각도 1024 = 한 바퀴.
 */

/** 맞았을 때의 반응. stagger 휘청, launch 띄움, blow 멀리 날림, slam 바닥에 내리꽂음 */
export type Reaction = 'stagger' | 'launch' | 'blow' | 'slam';

/** 맞는 자리. 맞는 쪽 몸이 꺾이는 방향을 정한다(L·R은 맞는 쪽의 왼쪽·오른쪽으로 돌아감). 전투 결과에는 영향이 없다. */
export type Area = 'face' | 'jawL' | 'jawR' | 'gut' | 'leg' | 'flankL' | 'flankR' | 'crown' | 'chin';
/** 때리는 느낌. 효과음 계열을 정한다: 주먹, 발차기, 탄 폭발, 얼음. */
export type Feel = 'fist' | 'foot' | 'blast' | 'ice';

export interface Hit {
  readonly area?: Area;
  readonly feel?: Feel;
  /** 판정이 시작되고 끝나는 프레임. 시작을 줄이면 빨라지고, 끝을 늘리면 맞히기 쉬워진다. */
  readonly from: number;
  readonly to: number;
  /** 앞으로 닿는 거리 / 좌우 폭 / 위아래 허용 높이. */
  readonly reach: number;
  readonly width: number;
  readonly height: number;
  /** 피해량. 전체 체력은 battle.ts의 MAX_HP. */
  readonly damage: number;
  readonly react: Reaction;
  /** 휘청이는 시간. 늘리면 다음 공격으로 잇기 쉬워진다. */
  readonly stun: number;
  /** 밀리는 속도(앞) / 뜨는 속도(위). push가 음수면 끌려온다. */
  readonly push: number;
  readonly lift: number;
  /** 히트스톱(맞는 순간 멈칫). 늘리면 묵직하고, 너무 길면 답답하다. */
  readonly stop: number;
  /** 가드에 막혔을 때 깎는 가드 내구도. */
  readonly guard: number;
  /** 가드 무시(잡기). */
  readonly throw?: boolean;
  /** 필살기 첫 타. 맞으면 컷신으로 넘어간다. */
  readonly ult?: boolean;
}

export interface Move {
  /** 동작 전체 길이. 줄이면 빈틈이 작아진다. */
  readonly total: number;
  /** 이 프레임부터 다음 연타·스킬로 이어갈 수 있다. 줄이면 연타가 빨라진다. */
  readonly cancel: number;
  readonly hits: readonly Hit[];
  /** 상대 쪽으로 파고드는 구간과 속도. */
  readonly lunge?: { readonly from: number; readonly to: number; readonly speed: number };
  /** 발사체: at 프레임에 kind를 쏜다. spread는 좌우 각도. */
  readonly shots?: readonly { readonly at: number; readonly kind: string; readonly spread: number }[];
  /** 이 구간에는 약한 공격을 맞아도 멈추지 않는다. */
  readonly armor?: { readonly from: number; readonly to: number };
  /** 땅 깨기 연출: at 프레임에 앞쪽 ahead 거리의 바닥이 size(m×10)만큼 부서진다. 피해는 hits가 정한다. */
  readonly quake?: { readonly at: number; readonly size: number; readonly ahead: number };
  /** 기력 소모. */
  readonly cost?: number;
}

export interface ProjectileKind {
  readonly speed: number;
  /** 프레임마다 상대 쪽으로 꺾이는 각도. 0이면 직진. */
  readonly turn: number;
  readonly life: number;
  readonly radius: number;
  /** 작은 탄은 코어 대시와 큰 탄에 지워진다. */
  readonly small: boolean;
  /** 땅을 타고 간다. 뛰면 피할 수 있다. */
  readonly ground?: boolean;
  /** 몇 번까지 맞는지와 그 간격. */
  readonly times: number;
  readonly every: number;
  readonly hit: Hit;
}

export interface Ultimate {
  readonly name: string;
  /** 컷신 길이. */
  readonly frames: number;
  /** [프레임, 피해량] 목록. */
  readonly beats: readonly (readonly [number, number])[];
}

/** 연타 도중 근접 버튼을 누른 방식: 그냥 / 앞 / 뒤 / 옆 / 한 박자 쉬고. */
export type RouteKey = 'neutral' | 'front' | 'back' | 'side' | 'late';

export interface Character {
  readonly id: string;
  readonly name: string;
  readonly runSpeed: number;
  readonly walkSpeed: number;
  /** 지상 연타의 첫 동작. */
  readonly first: string;
  /** 연타 갈래: 지금 동작에서 어떻게 누르면 어떤 동작으로 이어지는지. 없는 방향은 neutral로 간다. */
  readonly combo: Readonly<Record<string, Partial<Readonly<Record<RouteKey, string>>>>>;
  /** 연타 중 점프로 나가는 띄우기. */
  readonly launch: string;
  /** 돌진이 맞은 직후 / 방향 대시 직후의 근접 공격. */
  readonly afterDash: string;
  readonly afterStep: string;
  readonly airChain: readonly string[];
  readonly shot: string;
  readonly skills: readonly [string, string];
  readonly skillNames: readonly [string, string];
  readonly ult: string;
  readonly ultimate: Ultimate;
}

export interface Assist {
  readonly id: string;
  readonly name: string;
  /** 다시 부를 때까지 기다리는 시간. */
  readonly cooldown: number;
  readonly move: Move;
}
