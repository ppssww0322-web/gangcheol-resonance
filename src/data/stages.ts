/** 스테이지 10곳. 경기장 크기와 판정은 모두 같고, 여기 값은 보이는 것과 들리는 것에만 쓴다. */
export interface StageFeel {
  /** 땅을 찼을 때 이는 먼지의 두 색. */
  readonly dust: readonly [number, number];
  /** 땅이 깨질 때 솟는 바위판의 세 색. */
  readonly slab: readonly [number, number, number];
  /** 튀는 부스러기의 색. */
  readonly chunk: number;
  /** 땅이 깨질 때 함께 튀는 것: 색, 개수, 크기, 위로 튀는 힘, 떨어지는 힘, 떠 있는 시간(초). */
  readonly spray: { readonly look: 'drop' | 'spark' | 'flake' | 'glow'; readonly colors: readonly [number, number]; readonly count: number; readonly size: number; readonly up: number; readonly fall: number; readonly life: number };
}
export interface StageInfo { readonly id: string; readonly name: string; readonly home: readonly string[]; readonly about: string; readonly feel: StageFeel }

export const STAGES = {
  cloudcity: { id: 'cloudcity', name: '구름 위 폐도시', home: ['gangrim'], about: '대침묵 이후 버려진 고층 도시. 구름을 뚫고 부서진 빌딩이 솟아 있다', feel: { dust: [0xb9b2a4, 0x7f827f], slab: [0xa8a79d, 0x8a8c86, 0x6f7472], chunk: 0x5d6466, spray: { look: 'flake', colors: [0xe9dfca, 0x9aa09c], count: 14, size: 0.05, up: 5, fall: 9, life: 0.8 } } },
  neonmarket: { id: 'neonmarket', name: '네온 야시장', home: ['heukjo', 'eunwol'], about: '비 오는 밤의 골목. 젖은 바닥에 한글 간판 불빛이 비친다', feel: { dust: [0x51607a, 0x2b3347], slab: [0x39415a, 0x2b3248, 0x20263a], chunk: 0x2d3550, spray: { look: 'drop', colors: [0xa9e8ff, 0xff9ad5], count: 26, size: 0.03, up: 7, fall: 16, life: 0.6 } } },
  steelworks: { id: 'steelworks', name: '잠든 제철소', home: ['cheolsan'], about: '사람이 떠난 뒤에도 쇳물만 흐르는 공장. 거대한 집게가 멈춰 있다', feel: { dust: [0x6b5a50, 0x3a302c], slab: [0x57504c, 0x433c39, 0x322c2a], chunk: 0x3b3431, spray: { look: 'spark', colors: [0xffc04a, 0xff6a1e], count: 30, size: 0.025, up: 8, fall: 13, life: 0.7 } } },
  icelab: { id: 'icelab', name: '빙하 연구소', home: ['seolrin'], about: '얼음 속에 로봇들이 갇힌 연구소. 밤하늘에 오로라가 흐른다', feel: { dust: [0xe8f4fa, 0x9cc4d8], slab: [0xcfeaf5, 0xa3d0e4, 0x7bb2cf], chunk: 0x9fd2e8, spray: { look: 'flake', colors: [0xffffff, 0xaee6ff], count: 24, size: 0.045, up: 5, fall: 6, life: 1.1 } } },
  tower: { id: 'tower', name: '뇌운 송전탑', home: ['noejin'], about: '먹구름 위로 솟은 철탑 꼭대기. 번개가 쉬지 않고 떨어진다', feel: { dust: [0x77718a, 0x3d3a4a], slab: [0x5b5a68, 0x474653, 0x35343f], chunk: 0x45434f, spray: { look: 'spark', colors: [0xfff3a0, 0xb9a8ff], count: 26, size: 0.022, up: 6, fall: 5, life: 0.4 } } },
  temple: { id: 'temple', name: '꽃비 기계사원', home: ['yuhwa'], about: '기와지붕 뒤로 거대한 톱니바퀴가 도는 사원. 꽃잎이 비처럼 내린다', feel: { dust: [0xcdb7a6, 0x927d74], slab: [0xb5a596, 0x978679, 0x7b6c63], chunk: 0x85756b, spray: { look: 'flake', colors: [0xffb3cb, 0xffe3ec], count: 28, size: 0.075, up: 5, fall: 3, life: 1.4 } } },
  garden: { id: 'garden', name: '부유 정원', home: ['narae'], about: '폭포가 쏟아지는 하늘섬. 빛나는 새 떼가 날아다닌다', feel: { dust: [0xb7c98a, 0x71854f], slab: [0x9c8f72, 0x7f7358, 0x6d8a48], chunk: 0x7d6b4c, spray: { look: 'flake', colors: [0x8fce4f, 0xfff0a8], count: 22, size: 0.06, up: 5, fall: 4, life: 1.2 } } },
  dome: { id: 'dome', name: '심해 돔', home: ['yeoul'], about: '깊은 바닷속 유리 돔. 천장 너머로 고래가 지나간다', feel: { dust: [0x8fc3c4, 0x3f7580], slab: [0x9ec2bf, 0x7aa3a5, 0x567f87], chunk: 0x5f8f95, spray: { look: 'glow', colors: [0xbdfbff, 0x5fe6e0], count: 20, size: 0.07, up: 3.5, fall: -3, life: 1.3 } } },
  desert: { id: 'desert', name: '로봇 무덤 사막', home: ['mir', 'bia'], about: '거대 로봇들이 모래에 묻힌 땅. 붉은 해가 지지 않는다', feel: { dust: [0xe0a368, 0xa8683c], slab: [0xc98d58, 0xad7345, 0x8d5a37], chunk: 0x9c6840, spray: { look: 'flake', colors: [0xffcf8f, 0xc77f45], count: 34, size: 0.04, up: 7, fall: 12, life: 0.9 } } },
  sanctum: { id: 'sanctum', name: '마더 코어 성소', home: ['taehwang'], about: '갈라진 마더 코어가 잠든 곳. 열두 빛이 떠 있고 중력이 거꾸로 흐른다', feel: { dust: [0x6d5f86, 0x2c2440], slab: [0x4a4260, 0x362f4b, 0x262036], chunk: 0x3c3454, spray: { look: 'glow', colors: [0xffd76a, 0xb58cff], count: 24, size: 0.06, up: 4, fall: -7, life: 1.3 } } },
} as const satisfies Readonly<Record<string, StageInfo>>;

export type StageId = keyof typeof STAGES;
export const STAGE_IDS = Object.keys(STAGES) as StageId[];
/** 그 기체의 홈 스테이지. */
export const homeOf = (char: string): StageId => STAGE_IDS.find((id) => (STAGES[id].home as readonly string[]).includes(char)) ?? 'cloudcity';
