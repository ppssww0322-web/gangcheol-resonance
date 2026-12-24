/**
 * 기체별 맷집(%). 받는 피해를 이 값으로 나눈다. 100이 기준이고, 올리면 오래 버티고 내리면 빨리 쓰러진다.
 * 기술의 느낌을 바꾸지 않고 기체 사이의 세기만 맞추는 값이다.
 */
export const ARMOR: Readonly<Record<string, number>> = {
  gangrim: 88, yuhwa: 97, cheolsan: 97, seolrin: 109, heukjo: 91, bia: 102, noejin: 105, mir: 94, narae: 103, eunwol: 104, yeoul: 99, taehwang: 100,
};
