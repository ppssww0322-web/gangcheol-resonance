import type { StageId } from './stages';

/** 곡의 재료가 되는 소리. 모두 브라우저가 직접 만든다. */
export type Voice = 'pluck' | 'flute' | 'bell' | 'lead' | 'organ' | 'glass';
export type Kit = 'buk' | 'club' | 'forge' | 'soft';

export interface Song {
  /** 빠르기(1분에 치는 박). */
  readonly bpm: number;
  /** 으뜸음(60 = 가운데 도). */
  readonly key: number;
  /** 쓰는 음계: 으뜸음에서 떨어진 반음 수. */
  readonly scale: readonly number[];
  /** 마디마다 화음의 뿌리(음계의 몇 번째 음). 이 순서를 두 번 돈다. */
  readonly chords: readonly number[];
  /** 가락. 한 줄이 한 마디, 숫자는 음계의 몇 번째 음(0이 으뜸음), '.'은 쉼, '-'는 앞 음을 끈다. 한 마디 8칸. */
  readonly tune: readonly string[];
  readonly voice: Voice;
  /** 잘게 뜯는 반주. 한 마디 16칸, 화음의 몇 번째 음인지. */
  readonly riff: string;
  readonly riffVoice: Voice;
  /** 낮은 음. 한 마디 16칸, x는 뿌리음, o는 한 옥타브 위. */
  readonly bass: string;
  /** 북·작은북·쇳소리. 한 마디 16칸, X는 세게, x는 약하게. */
  readonly drums: readonly [string, string, string];
  readonly kit: Kit;
  /** 뒤에 까는 화음의 크기와 밝기(Hz). */
  readonly pad: readonly [number, number];
  /** 바탕에 깔리는 소리: 바람, 비, 쇳물, 물속. */
  readonly air: readonly ['wind' | 'rain' | 'rumble' | 'water', number];
}

/** 스테이지 곡 열 개와 메뉴 곡 둘. */
export type SongId = StageId | 'title' | 'select';

export const SONGS: Readonly<Record<SongId, Song>> = {
  // 첫 화면·스토리 목록·설정: 느린 북과 피리. 안개 낀 산처럼 비워 둔다.
  title: { bpm: 92, key: 50, scale: [0, 3, 5, 7, 10], chords: [0, 2, 4, 3], voice: 'flute', tune: ['5---4-3-', '4-------', '3---4-2-', '3-------', '5---7-6-', '7---5---', '4-3-2-3-', '0-------'], riff: '0...2.4...2.4...', riffVoice: 'pluck', bass: 'x.......x.....x.', drums: ['X.........x.x...', '............x...', '........x.......'], kit: 'buk', pad: [0.8, 850], air: ['wind', 0.8] },
  // 기체 고르기·상대 소개: 싸우기 전에 달아오르는 북과 뜯는 현.
  select: { bpm: 128, key: 45, scale: [0, 2, 3, 5, 7, 8, 10], chords: [0, 6, 5, 6], voice: 'pluck', tune: ['4.4-5.4.', '7---6---', '4.4-5.4.', '2---3---', '4.4-5.7.', '9---8-7-', '6.6-5.4.', '6---7---'], riff: '0.4.2.4.0.4.2.4.', riffVoice: 'pluck', bass: 'x..x..x.x..x..x.', drums: ['X...x.X.X...x...', '....X.......X..x', 'x.xxx.xxx.xxx.xx'], kit: 'buk', pad: [0.5, 1000], air: ['wind', 0.3] },
  // 폐도시: 넓고 쓸쓸하게 시작해 북이 밀어 준다. 주인공의 주제.
  cloudcity: { bpm: 132, key: 50, scale: [0, 2, 3, 5, 7, 9, 10], chords: [0, 5, 2, 6], voice: 'lead', tune: ['4---2-3-', '4-6-5---', '4---2-1-', '1-2-3---', '7---6-4-', '5-6-7---', '8-7-6-4-', '4-------'], riff: '0.2.4.2.0.2.4.2.', riffVoice: 'pluck', bass: 'x..x..x.x..x..o.', drums: ['X.....x.X..x....', '....X.......X..x', 'x.x.x.x.x.x.x.x.'], kit: 'buk', pad: [0.5, 900], air: ['wind', 0.5] },
  // 야시장: 빠르고 번들거리는 전자음.
  neonmarket: { bpm: 140, key: 45, scale: [0, 2, 3, 5, 7, 8, 10], chords: [0, 0, 5, 6], voice: 'lead', tune: ['7.7.6.7.', '9---7---', '7.7.6.4.', '6-------', '5.5.4.5.', '7---9---', '8.7.6.4.', '6---8---'], riff: '0.4.2.4.7.4.2.4.', riffVoice: 'glass', bass: 'x.x.o.x.x.x.o.x.', drums: ['X...X...X...X...', '....X.......X...', '..X...X...X...Xx'], kit: 'club', pad: [0.35, 1500], air: ['rain', 0.7] },
  // 제철소: 망치질 같은 박자와 무거운 저음.
  steelworks: { bpm: 116, key: 40, scale: [0, 1, 3, 5, 7, 8, 10], chords: [0, 0, 1, 0], voice: 'organ', tune: ['0---....', '3---1---', '4---3-1-', '0-------', '0---....', '5---4---', '7---5-4-', '3---1---'], riff: '0...0.0...0.0...', riffVoice: 'pluck', bass: 'x.xx..x.x.xx..x.', drums: ['X..X..X.X..X....', '....X..x....X...', 'X.......X...X...'], kit: 'forge', pad: [0.4, 500], air: ['rumble', 0.9] },
  // 빙하: 유리 같은 종소리, 넓은 쉼.
  icelab: { bpm: 120, key: 52, scale: [0, 2, 3, 5, 7, 8, 11], chords: [0, 5, 3, 4], voice: 'glass', tune: ['7---..9-', '8---7---', '5---..7-', '6-------', '7---..9-', '11--9---', '10--8-6-', '7-------'], riff: '0.4.7.4.2.4.7.4.', riffVoice: 'bell', bass: 'x.....x...x.....', drums: ['X.......X.x.....', '....X.......X...', '..x...x...x...x.'], kit: 'club', pad: [0.75, 1300], air: ['wind', 1] },
  // 송전탑: 가장 빠르다. 쉬지 않고 몰아친다.
  tower: { bpm: 152, key: 47, scale: [0, 2, 3, 5, 7, 8, 11], chords: [0, 3, 5, 4], voice: 'lead', tune: ['0.2.4.7.', '6---4---', '3.5.7.8.', '7---5---', '9.8.7.5.', '7---9---', '8.6.8.9.', '11------'], riff: '0024002400240424', riffVoice: 'pluck', bass: 'x.xxx.xxx.xxx.xx', drums: ['X..xX...X.xxX...', '....X..x....X.xx', 'xxxxxxxxxxxxxxxx'], kit: 'buk', pad: [0.4, 800], air: ['rumble', 0.6] },
  // 기계사원: 다섯 음으로 된 가락, 뜯는 현과 피리, 굿거리처럼 출렁이는 북.
  temple: { bpm: 126, key: 57, scale: [0, 2, 4, 7, 9], chords: [0, 3, 1, 4], voice: 'flute', tune: ['5--67---', '6-5-3---', '4--56-5-', '3-------', '7--89---', '8-7-6---', '5-6-7-5-', '5-------'], riff: '0..2.4.2..4.2...', riffVoice: 'pluck', bass: 'x.....x.x.....x.', drums: ['X..x..X.x..x..x.', '...x..x...x.X.x.', 'x...x...x...x...'], kit: 'buk', pad: [0.45, 1100], air: ['wind', 0.35] },
  // 부유 정원: 밝은 장조, 통통 튀는 반주.
  garden: { bpm: 138, key: 55, scale: [0, 2, 4, 5, 7, 9, 11], chords: [0, 4, 5, 3], voice: 'flute', tune: ['4-5-7---', '6-7-8---', '9-8-7-5-', '7-------', '4-5-7-9-', '8---6---', '7-6-5-4-', '4-------'], riff: '0.2.4.7.4.2.4.2.', riffVoice: 'bell', bass: 'x...x.o.x...x.o.', drums: ['X.....X.X.......', '....X.......X...', 'x.xxx.xxx.xxx.xx'], kit: 'soft', pad: [0.55, 1600], air: ['water', 0.45] },
  // 심해 돔: 느리게 일렁이는 화음과 물방울 같은 종.
  dome: { bpm: 112, key: 53, scale: [0, 2, 4, 6, 7, 9, 11], chords: [0, 1, 5, 4], voice: 'bell', tune: ['4---6---', '7---8-6-', '5---....', '4---2---', '4---6---', '8---9-7-', '6---4---', '4-------'], riff: '0..4..7..4..2...', riffVoice: 'glass', bass: 'x.....x.x.......', drums: ['X.......X..x....', '....x.......X...', '..x...x...x...x.'], kit: 'soft', pad: [0.9, 800], air: ['water', 1] },
  // 사막: 반음이 꺾이는 음계와 마른 북.
  desert: { bpm: 122, key: 50, scale: [0, 1, 4, 5, 7, 8, 10], chords: [0, 1, 0, 6], voice: 'pluck', tune: ['4.4.5.4.', '3-2-1---', '2.2.3.2.', '1-0-----', '7.7.8.7.', '6-5-4---', '5-4-3-2-', '1-0-----'], riff: '0..0..2.0..0..4.', riffVoice: 'pluck', bass: 'x..x..x.x..x.x..', drums: ['X..x..X...x.X...', '....x..x....X.xx', 'x.xxx.xxx.xxx.xx'], kit: 'buk', pad: [0.4, 700], air: ['wind', 0.9] },
  // 성소: 낮은 파이프 화음과 장엄한 가락. 마지막 싸움의 곡.
  sanctum: { bpm: 128, key: 43, scale: [0, 2, 3, 5, 7, 8, 11], chords: [0, 5, 3, 4], voice: 'organ', tune: ['7---9---', '11--9-7-', '10--8---', '8-------', '7---9-11', '12--11--', '10-9-8-6', '7-------'], riff: '0.4.7.9.7.4.7.4.', riffVoice: 'bell', bass: 'x...x.x.x...x.xx', drums: ['X...x...X..xX...', '....X.......X..x', 'x...x...x...x...'], kit: 'forge', pad: [0.8, 1000], air: ['rumble', 0.7] },
};
