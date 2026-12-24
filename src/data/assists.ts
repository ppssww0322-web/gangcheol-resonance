import { CHARACTERS } from './characters';
import { MOVES } from './moves';
import type { Assist } from './types';

/** 다시 부를 때까지 기다리는 시간(초). 줄이면 지원을 자주 부를 수 있다. */
const WAIT: Readonly<Record<string, number>> = {
  gangrim: 14, yuhwa: 14, cheolsan: 16, seolrin: 13, heukjo: 13, bia: 14, noejin: 13, mir: 15, narae: 14, eunwol: 13, yeoul: 14, taehwang: 16,
};

/** 지원 기체. 12기 모두 부를 수 있고, 잠깐 나타나 스킬 1을 쓰고 돌아간다. */
export const ASSISTS: Readonly<Record<string, Assist>> = Object.fromEntries(Object.values(CHARACTERS).map((c) => {
  const move = `help_${c.skills[0]}`;
  return [c.id, { id: c.id, name: c.name, cooldown: WAIT[c.id]! * 60, move, near: MOVES[move]!.hits.length > 0 }];
}));
