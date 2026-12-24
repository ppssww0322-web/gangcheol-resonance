import { BASE_POSES, type Pose } from './posesBase';
import { KIT_ANIMATIONS, KIT_STYLES, KIT_ULTS } from './kitMotions';
import { KIT_POSES } from './posesKit';

export type { Pose } from './posesBase';
export const POSES = { ...BASE_POSES, ...KIT_POSES };
export type PoseName = keyof typeof POSES;

export interface MoveAnimation {
  /** 예비 동작 → 판정마다의 타격 자세. */
  readonly wind: PoseName;
  readonly hits: readonly PoseName[];
  /** 두 번째 타격부터의 예비 동작. */
  readonly between?: readonly PoseName[];
  /** 타격까지 몸을 돌리는 횟수. */
  readonly spin?: number;
  /** 공중제비: 앞(+)·뒤(-)로 도는 바퀴 수와 뛰는 높이(m). after면 때린 뒤에 돈다. */
  readonly flip?: { readonly turns: number; readonly hop: number; readonly after?: number };
}

const CORE_ANIMATIONS: Readonly<Record<string, MoveAnimation>> = {
  g_l1: { wind: 'jabLBack', hits: ['jabL'] },
  g_l2: { wind: 'crossRBack', hits: ['crossR'] },
  g_l3: { wind: 'jabLBack', hits: ['jabL', 'crossR'], between: ['crossRBack'] },
  g_l4: { wind: 'hookLBack', hits: ['hookL'] },
  g_elbow: { wind: 'crossRBack', hits: ['elbowR'] },
  g_body: { wind: 'hookLBack', hits: ['bodyL', 'bodyR', 'bodyL'], between: ['crossRBack', 'hookLBack'] },
  g_spin: { wind: 'backfistWind', hits: ['backfist'], spin: 1 },
  g_sweep: { wind: 'sweepWind', hits: ['sweepR'], spin: 1 },
  g_charged: { wind: 'smashBack', hits: ['smash'] },
  g_dash: { wind: 'smashBack', hits: ['overR'] },
  g_step: { wind: 'hookLBack', hits: ['hookL'] },
  g_neutral: { wind: 'hammerBack', hits: ['hammer'], flip: { turns: 1, hop: 0.75 } },
  g_quake: { wind: 'smashBack', hits: ['groundPunch'], flip: { turns: 1, hop: 1.5 } },
  g_push: { wind: 'crossRBack', hits: ['smash'] },
  g_pull: { wind: 'push', hits: ['drag'] },
  g_launch: { wind: 'upperBack', hits: ['upperR'] },
  g_a1: { wind: 'jabLBack', hits: ['jabL'] },
  g_a2: { wind: 'crossRBack', hits: ['crossR', 'hookL'], between: ['hookLBack'] },
  g_a3: { wind: 'hammerBack', hits: ['hammer'], flip: { turns: 1, hop: 0 } },
  g_shot: { wind: 'aimBack', hits: ['aim'] },
  g_skill1: { wind: 'smashBack', hits: ['crossR', 'hookL', 'smash'], between: ['hookLBack', 'smashBack'] },
  g_skill2: { wind: 'smashBack', hits: ['groundPunch'], flip: { turns: 0, hop: 0.7 } },
  g_ult: { wind: 'smashBack', hits: ['smash'] },
  y_l1: { wind: 'kneeUp', hits: ['frontKick'] },
  y_l2: { wind: 'roundChR', hits: ['roundR', 'roundL'], between: ['roundChL'] },
  y_l3: { wind: 'sideCh', hits: ['sideKick'] },
  y_l4: { wind: 'roundChL', hits: ['roundL', 'roundR', 'heelL'], between: ['roundChR', 'heelWind'] },
  y_knee: { wind: 'crouch', hits: ['knee'] },
  y_low: { wind: 'roundChR', hits: ['lowR', 'lowL', 'roundR'], between: ['roundChL', 'roundChR'] },
  y_heel: { wind: 'heelWind', hits: ['heelL'], spin: 1 },
  y_sweep: { wind: 'sweepWind', hits: ['sweepR'], spin: 1 },
  y_charged: { wind: 'coil', hits: ['sideKick'] },
  y_dash: { wind: 'kneeUp', hits: ['knee'] },
  y_step: { wind: 'roundChL', hits: ['roundL'] },
  y_neutral: { wind: 'axeBack', hits: ['axe'], flip: { turns: 1, hop: 0.7 } },
  y_quake: { wind: 'axeBack', hits: ['heelDrop'], flip: { turns: 2, hop: 1.6 } },
  y_push: { wind: 'sideCh', hits: ['sideKick'] },
  y_pull: { wind: 'frontKick', hits: ['hookBack'] },
  y_launch: { wind: 'crouch', hits: ['flipKick'], flip: { turns: -1, hop: 0.9, after: 20 } },
  y_a1: { wind: 'kneeUp', hits: ['frontKick'] },
  y_a2: { wind: 'roundChR', hits: ['roundR', 'roundL', 'sideKick'], between: ['roundChL', 'sideCh'] },
  y_a3: { wind: 'axeBack', hits: ['axe'], flip: { turns: 1, hop: 0 } },
  y_shot: { wind: 'roundChR', hits: ['roundR'] },
  y_skill1: { wind: 'coil', hits: ['roundR', 'roundL', 'roundR', 'heelL', 'flipKick'], between: ['roundChL', 'roundChR', 'heelWind', 'crouch'], flip: { turns: -1, hop: 0.9, after: 18 } },
  y_skill2: { wind: 'heelWind', hits: ['roundR'], spin: 1 },
  y_ult: { wind: 'coil', hits: ['sideKick'] },
  grab: { wind: 'pushBack', hits: ['grab', 'toss'] },
};

/** 지원 기체는 본체의 스킬 1과 같은 동작을 쓴다. */
const ALL_ANIMATIONS = { ...CORE_ANIMATIONS, ...KIT_ANIMATIONS };
export const MOVE_ANIMATIONS: Readonly<Record<string, MoveAnimation>> = { ...ALL_ANIMATIONS, ...Object.fromEntries(Object.entries(ALL_ANIMATIONS).filter(([id]) => id.endsWith('_skill1')).map(([id, a]) => [`help_${id}`, a])) };

/** [이 프레임부터, 자세, 따라가는 빠르기, 도는 바퀴 수] 를 차례로 잇는다. */
export type Scene = readonly (readonly [from: number, pose: PoseName, k: number, turns?: number])[];
/** 걸음새. 숫자는 도(각도)이며, 값을 바꾸면 달리는 모습만 달라지고 실제 속도는 characters.ts의 runSpeed가 정한다. */
export interface Gait {
  /** 팔을 몸에서 벌리는 정도 / 팔의 기본 앞뒤 위치(양수는 뒤) / 팔꿈치 접힘 / 팔을 흔드는 폭. */
  readonly open: number; readonly arm: number; readonly elbow: number; readonly swing: number;
  /** 달릴 때 팔을 뒤로 흘리는 정도(0~1). */
  readonly flow: number;
  /** 상체를 숙이는 정도 / 보폭 / 위아래로 들썩이는 높이(m) / 발놀림 빠르기. 1이 보통. */
  readonly lean: number; readonly stride: number; readonly bounce: number; readonly pace: number;
  /** 무기를 쥔 손목의 각도 [왼손, 오른손]. */
  readonly wrist?: readonly [number, number];
  /** 달리는 동안의 날개·꼬리·포 자세. */
  readonly gear?: Pose['gear'];
}
export interface Style {
  readonly idle: PoseName; readonly charge: PoseName;
  readonly gait: Gait;
  /** 옆 대시: spin 돌며 비켜서기, wheel 옆 재주넘기, slide 낮게 미끄러지기. */
  readonly side: 'spin' | 'wheel' | 'slide';
  readonly intro: Scene; readonly win: Scene; readonly awaken: Scene;
}
/** 기체의 성격이 드러나는 동작. */
export const STYLES: Readonly<Record<string, Style>> = {
  gangrim: {
    idle: 'idle', charge: 'charge', side: 'spin',
    gait: { open: 14, arm: -4, elbow: -58, swing: 50, flow: 0, lean: 1, stride: 1, bounce: 0.06, pace: 1 },
    intro: [[0, 'kneel', 1], [34, 'charge', 0.12], [58, 'fists', 0.42], [80, 'idle', 0.18]],
    win: [[0, 'charge', 0.12], [22, 'fists', 0.45], [52, 'crouch', 0.16], [66, 'win', 0.34]],
    awaken: [[0, 'crouch', 0.2], [16, 'roar', 0.5]],
  },
  yuhwa: {
    idle: 'idleDance', charge: 'gather', side: 'wheel',
    gait: { open: 26, arm: 20, elbow: -58, swing: 50, flow: 1, lean: 1, stride: 1, bounce: 0.06, pace: 1 },
    intro: [[0, 'bud', 1], [26, 'bloom', 0.22, 2], [66, 'curtsy', 0.16], [92, 'idleDance', 0.16]],
    win: [[0, 'bud', 0.14], [22, 'bloom', 0.26, 2], [70, 'winDance', 0.12], [128, 'curtsy', 0.08]],
    awaken: [[0, 'bud', 0.24], [16, 'bloom', 0.4, 1]],
  },
  ...KIT_STYLES,
};

export interface UltPoses { flurry: readonly (readonly [PoseName, PoseName])[]; wind: PoseName; last: PoseName }
/** 필살기 컷신에서 번갈아 쓰는 [예비, 타격] 자세와 마지막 한 방. */
export const ULT_POSES: Readonly<Record<string, UltPoses>> = {
  gangrim: { flurry: [['jabLBack', 'jabL'], ['crossRBack', 'crossR'], ['hookLBack', 'hookL'], ['smashBack', 'elbowR']], wind: 'smashBack', last: 'smash' },
  yuhwa: { flurry: [['roundChR', 'roundR'], ['roundChL', 'roundL'], ['kneeUp', 'frontKick'], ['sideCh', 'sideKick']], wind: 'axeBack', last: 'axe' },
  ...KIT_ULTS,
};
