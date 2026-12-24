/**
 * 한 프레임의 조작을 정수 하나로 담는다. 온라인 전송과 재생에도 같은 값을 쓴다.
 * 0~13번 비트 버튼, 14~18번 방향(32단계, 0 = 화면 위쪽, 시계 방향), 19~20번 세기(0 정지, 1 걷기, 2 달리기)
 */
export const BTN = {
  melee: 1, jump: 2, shot: 4, dash: 8, guard: 16, sub: 32, charge: 64,
  skill1: 128, skill2: 256, ult: 512, awaken: 1024, assist1: 2048, assist2: 4096, skip: 8192,
} as const;
export type ButtonName = keyof typeof BTN;

export const packInput = (buttons: number, dir = 0, power = 0): number =>
  (buttons & 0x3fff) | ((dir & 31) << 14) | (power << 19);
export const buttonsOf = (input: number): number => input & 0x3fff;
export const dirOf = (input: number): number => (input >> 14) & 31;
export const powerOf = (input: number): number => Math.min(2, (input >> 19) & 3);
