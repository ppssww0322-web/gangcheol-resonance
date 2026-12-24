import type { Assist } from './types';

const M = 10000;

/** 지원 기체. 1단계에서는 두 기가 고정이고, 3단계에서 고를 수 있게 된다. */
export const ASSISTS: Readonly<Record<string, Assist>> = {
  // 상대 곁에 떨어져 바닥을 내려친다. 띄우므로 콤보를 잇기 좋다.
  cheolsan: {
    id: 'cheolsan', name: '철산', cooldown: 15 * 60,
    move: {
      total: 78, cancel: 0, quake: { at: 28, size: 20, ahead: 1.2 * M }, lunge: { from: 6, to: 24, speed: 4600 },
      hits: [{ from: 28, to: 32, reach: 2.8 * M, width: 2 * M, height: 1.8 * M, damage: 700, area: 'crown', react: 'launch', stun: 40, push: 500, lift: 3000, stop: 12, guard: 260 }],
    },
  },
  // 뒤에서 얼음 창을 던진다. 오래 휘청이므로 거리를 좁힐 틈이 난다.
  seolrin: {
    id: 'seolrin', name: '설린', cooldown: 12 * 60,
    move: { total: 72, cancel: 0, hits: [], shots: [{ at: 24, kind: 'ice', spread: 0 }] },
  },
};
