import type { Character } from './types';

/** 1단계에서 싸울 수 있는 기체. 속도 단위는 프레임당 이동 거리(10000 = 1m). */
export const CHARACTERS: Readonly<Record<string, Character>> = {
  gangrim: {
    id: 'gangrim', name: '강림', runSpeed: 1350, walkSpeed: 560,
    first: 'g_l1',
    combo: {
      g_l1: { neutral: 'g_l2' },
      g_l2: { neutral: 'g_l3', front: 'g_elbow', back: 'g_body', side: 'g_spin', late: 'g_charged' },
      g_l3: { neutral: 'g_l4', front: 'g_push', back: 'g_pull', side: 'g_spin', late: 'g_quake' },
      g_l4: { neutral: 'g_neutral', front: 'g_push', back: 'g_pull', side: 'g_sweep', late: 'g_quake' },
      g_elbow: { neutral: 'g_push' },
      g_body: { neutral: 'g_neutral', back: 'g_pull', front: 'g_push' },
      g_spin: { neutral: 'g_sweep', front: 'g_push' },
      g_dash: { neutral: 'g_l2', front: 'g_elbow', back: 'g_body', side: 'g_spin' },
      g_step: { neutral: 'g_l2', front: 'g_elbow', back: 'g_body', side: 'g_spin' },
    },
    launch: 'g_launch', afterDash: 'g_dash', afterStep: 'g_step',
    airChain: ['g_a1', 'g_a2', 'g_a3'],
    shot: 'g_shot', skills: ['g_skill1', 'g_skill2'], skillNames: ['삼중 관철', '지맥 가르기'],
    ult: 'g_ult',
    ultimate: { name: '무명일권', frames: 400, beats: [[170, 260], [184, 260], [198, 260], [210, 260], [222, 260], [234, 260], [244, 260], [320, 5400]] },
  },
  yuhwa: {
    id: 'yuhwa', name: '유화', runSpeed: 1500, walkSpeed: 600,
    first: 'y_l1',
    combo: {
      y_l1: { neutral: 'y_l2' },
      y_l2: { neutral: 'y_l3', front: 'y_knee', back: 'y_low', side: 'y_heel', late: 'y_charged' },
      y_l3: { neutral: 'y_l4', front: 'y_push', back: 'y_pull', side: 'y_heel', late: 'y_quake' },
      y_l4: { neutral: 'y_neutral', front: 'y_push', back: 'y_pull', side: 'y_sweep', late: 'y_quake' },
      y_knee: { neutral: 'y_push' },
      y_low: { neutral: 'y_neutral', back: 'y_pull', front: 'y_push' },
      y_heel: { neutral: 'y_sweep', front: 'y_push' },
      y_dash: { neutral: 'y_l2', front: 'y_knee', back: 'y_low', side: 'y_heel' },
      y_step: { neutral: 'y_l2', front: 'y_knee', back: 'y_low', side: 'y_heel' },
    },
    launch: 'y_launch', afterDash: 'y_dash', afterStep: 'y_step',
    airChain: ['y_a1', 'y_a2', 'y_a3'],
    shot: 'y_shot', skills: ['y_skill1', 'y_skill2'], skillNames: ['꽃불 돌개', '다섯 잎 칼날'],
    ult: 'y_ult',
    ultimate: { name: '재 위의 춤', frames: 400, beats: [[166, 220], [177, 220], [188, 220], [199, 220], [210, 220], [221, 220], [232, 220], [243, 220], [320, 5400]] },
  },
};

export const CHARACTER_IDS = ['gangrim', 'yuhwa'] as const;
