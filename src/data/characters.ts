import type { Character } from './types';

/** 1단계에서 싸울 수 있는 기체. 속도 단위는 프레임당 이동 거리(10000 = 1m). */
export const CHARACTERS: Readonly<Record<string, Character>> = {
  gangrim: {
    id: 'gangrim', name: '강림', runSpeed: 1350, walkSpeed: 560,
    chain: ['g_l1', 'g_l2', 'g_l3', 'g_l4'],
    enders: { neutral: 'g_neutral', push: 'g_push', pull: 'g_pull', launch: 'g_launch' },
    airChain: ['g_a1', 'g_a2', 'g_a3'],
    shot: 'g_shot', skills: ['g_skill1', 'g_skill2'], skillNames: ['삼중 관철', '청명파'],
    ult: 'g_ult',
    ultimate: { name: '무명일권', frames: 400, beats: [[170, 260], [184, 260], [198, 260], [210, 260], [222, 260], [234, 260], [244, 260], [320, 5400]] },
  },
  yuhwa: {
    id: 'yuhwa', name: '유화', runSpeed: 1500, walkSpeed: 600,
    chain: ['y_l1', 'y_l2', 'y_l3', 'y_l4'],
    enders: { neutral: 'y_neutral', push: 'y_push', pull: 'y_pull', launch: 'y_launch' },
    airChain: ['y_a1', 'y_a2', 'y_a3'],
    shot: 'y_shot', skills: ['y_skill1', 'y_skill2'], skillNames: ['꽃불 돌개', '다섯 잎 칼날'],
    ult: 'y_ult',
    ultimate: { name: '재 위의 춤', frames: 400, beats: [[166, 220], [177, 220], [188, 220], [199, 220], [210, 220], [221, 220], [232, 220], [243, 220], [320, 5400]] },
  },
};

export const CHARACTER_IDS = ['gangrim', 'yuhwa'] as const;
