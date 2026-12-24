import { CHARACTER_IDS, CHARACTERS } from '../characters';
import { PAIR_TALKS } from './pairs';

export { ENDINGS, OPENINGS, type Tale } from './solos';
export { FINAL_WINS, RIVAL_WINS } from './victories';

export const GESTURES = ['주먹', '가리킴', '펼침', '고개', '팔짱', '숙임', '외면', '갸웃', '등장', '승리'] as const;
export type Gesture = (typeof GESTURES)[number];
/** who가 비어 있으면 해설이다. */
export interface Line { readonly who: string; readonly gesture: Gesture | ''; readonly text: string }

const ID_OF = new Map(CHARACTER_IDS.map((id) => [CHARACTERS[id]!.name, id]));

/** '이름(몸짓): 대사' 여러 줄을 읽는다. 잘못 적은 줄은 어디가 틀렸는지 알려 준다. */
export function parseTalk(text: string): Line[] {
  return text.trim().split('\n').map((row) => {
    const m = /^([^:(]*)(?:\(([^)]+)\))?: (.+)$/.exec(row.trim());
    if (!m) throw new Error(`대사를 읽을 수 없습니다: ${row}`);
    const [, name = '', gesture = '', line = ''] = m;
    const who = name === '' ? '' : ID_OF.get(name);
    if (who === undefined) throw new Error(`모르는 이름입니다: ${row}`);
    if (gesture && !(GESTURES as readonly string[]).includes(gesture)) throw new Error(`모르는 몸짓입니다: ${row}`);
    return { who, gesture: gesture as Gesture | '', text: line };
  });
}

/** 두 기체의 싸우기 전 대화. 순서는 상관없다. */
export function pairTalk(a: string, b: string): Line[] {
  const text = PAIR_TALKS[`${a}-${b}`] ?? PAIR_TALKS[`${b}-${a}`];
  if (!text) throw new Error(`대화가 없습니다: ${a}, ${b}`);
  return parseTalk(text);
}
