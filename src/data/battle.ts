/**
 * 전투 공통 수치. 여기 값을 바꾸면 모든 기체에 적용된다.
 * 단위: 거리 10000 = 1m, 시간 60 = 1초, 각도 1024 = 한 바퀴.
 */
export const M = 10000;

// ── 한 판 ──
/** 제한 시간 180초. */
export const MATCH_TIME = 180 * 60;
/** 비겼을 때 연장전 20초(먼저 맞으면 패배). */
export const OVERTIME = 20 * 60;
/** 시작 연출 길이. 이 동안 조작할 수 없다. */
export const INTRO = 130;
/** 승부가 난 뒤 결과 화면까지. */
export const OUTRO = 210;
/** 경기장 반지름. 키우면 거리 싸움이 늘고, 줄이면 난타전이 된다. */
export const ARENA = 14 * M;

// ── 체력과 게이지 ──
/** 체력 한 줄 / 전체(2줄). 키우면 한 판이 길어진다. */
export const HP_BAR = 25000;
export const MAX_HP = HP_BAR * 2;
export const MAX_KI = 1000;
export const START_KI = 400;
/** 가만히 있어도 차는 기력(3프레임마다 1) / 충전 버튼을 누를 때 프레임당. 8이면 약 2초에 가득 찬다. */
export const KI_REGEN_EVERY = 4;
export const KI_CHARGE = 8;
/** 때렸을 때 / 맞았을 때 얻는 기력. */
export const KI_ON_HIT = 14;
export const KI_ON_HURT = 9;
/**
 * 필살기 게이지. 기력과 따로 돌고, 충전 버튼이나 시간으로는 차지 않는다. 싸움으로만 찬다.
 * 상대 체력을 BURST_DEALT만큼 깎으면 1칸(1000 중 1), 내 체력이 BURST_TAKEN만큼 깎이면 1칸. 값을 올리면 필살기가 드물어진다.
 * 필살기 자체의 피해로는 차지 않는다.
 */
export const MAX_BURST = 1000;
export const BURST_DEALT = 24;
export const BURST_TAKEN = 48;
/** 필살기가 빗나가거나 막혔을 때 잃는 양. 맞으면 모두 쓴다. */
export const BURST_MISS = 500;
/** 회피 한 칸이 차는 시간(12초). 줄이면 회피가 잦아지고 콤보가 짧아진다. */
export const SUB_BAR = 12 * 60;
export const MAX_SUB = SUB_BAR * 4;
/** 맞은 뒤 회피가 먹히는 시간. 늘리면 쉬워진다. */
export const SUB_WINDOW = 14;
export const SUB_INVINCIBLE = 24;
export const MAX_GUARD = 1000;
export const GUARD_REGEN = 4;
/** 막은 뒤 가드가 다시 차기 시작할 때까지. */
export const GUARD_WAIT = 90;
/** 가드 브레이크로 무방비가 되는 시간. */
export const BREAK_TIME = 80;

// ── 이동 ──
export const GRAVITY = 115;
export const JUMP = 2750;
export const JUMP2 = 2400;
/** 맞고 떠 있는 동안의 중력. 콤보가 길수록 더 무거워져 저절로 떨어진다. */
export const HIT_GRAVITY = 95;

// ── 코어 대시 ──
export const DASH_COST = 100;
/** 작은 탄에 한 번 굳은 뒤 다시 굳지 않는 시간. 늘리면 원거리 연사를 뚫고 다가가기 쉬워진다. 그동안 탄 피해는 SHOT_WORN %만 들어간다. */
export const SHOT_RESIST = 90;
export const SHOT_WORN = 50;
export const DASH_START = 6;
/** 날아가는 최대 시간과 속도. 속도를 올리면 피하기 어려워진다. */
export const DASH_TIME = 32;
export const DASH_SPEED = 5200;
/** 프레임마다 상대 쪽으로 꺾이는 각도. 줄이면 옆으로 피하기 쉬워진다. */
export const DASH_TURN = 5;
/** 이 거리 안에서는 더 꺾지 않는다. 늘리면 가까이서 옆으로 피하기 쉬워진다. */
export const DASH_LOCK = 6 * M;
export const DASH_REST = 12;

// ── 방향 대시: 앞이 아닌 방향을 누른 채 대시하면 그쪽으로 짧게 빠르게 움직인다 ──
export const STEP_COST = 40;
/** 전체 길이 / 빠르게 움직이는 시간 / 속도. 속도×시간이 거리다(5400×9 = 약 5m). */
export const STEP_TIME = 15;
export const STEP_MOVE = 9;
export const STEP_SPEED = 5400;
/** 이 프레임부터 공격·점프·다음 대시로 이어진다. */
export const STEP_CANCEL = 7;
/** 시작 직후 무적. 늘리면 피하기 쉬워진다. */
export const STEP_INVINCIBLE = 6;
/** 대시가 끝난 뒤 전용 공격이 나가는 시간. */
export const AFTER_DASH = 14;
/** 맞는 중 탈출(방향 + 대시): 이 타수부터, 기력, 다시 쓸 때까지의 시간, 무적. */
export const ESCAPE_HITS = 3;
export const ESCAPE_COST = 200;
export const ESCAPE_WAIT = 10 * 60;
export const ESCAPE_INVINCIBLE = 20;

/** 근접 공격이 멈춰 서는 거리 / 두 기체가 서로 밀어내는 거리. 팔다리가 몸을 뚫지 않게 한다. */
export const STRIKE_GAP = 12800;
export const BODY_GAP = 10500;
/** 연타를 이 프레임만큼 늦게 누르면 "한 박자 쉬고" 갈래가 된다. */
export const LATE = 5;

// ── 콤보 제한 ──
/** 이 타수까지는 피해가 그대로, 이후 한 대마다 SCALE_DROP%씩 줄고 SCALE_MIN% 아래로는 안 내려간다. */
export const SCALE_FREE = 4;
export const SCALE_DROP = 5;
export const SCALE_MIN = 25;
/** 이 타수나 시간을 넘으면 강제로 날아가며 무적이 된다(무한 콤보 방지). */
export const COMBO_HITS = 26;
export const COMBO_TIME = 330;
export const DOWN_TIME = 38;
export const GETUP_TIME = 20;
/** 일어난 직후 무적. */
export const WAKE_INVINCIBLE = 26;
/** 벽에 세게 부딪혔을 때 추가 피해. */
export const WALL_DAMAGE = 450;

// ── 각성 ──
/** 발동 가능한 체력(%) / 지속 시간 15초 / 공격력과 속도(%). */
export const AWAKEN_HP = 35;
export const AWAKEN_TIME = 15 * 60;
export const AWAKEN_POWER = 125;
export const AWAKEN_SPEED = 115;
export const AWAKEN_START = 44;
