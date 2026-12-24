import { makeRoutes } from './kit';
import type { Character, Ultimate } from './types';

/** 필살기 컷신의 피해: [150~250 사이의 연타 횟수, 한 대 피해]와 마지막 한 방. 합은 7200 안팎으로 맞춘다. */
const finale = (name: string, count: number, each: number, last: number): Ultimate => ({ name, frames: 400, beats: [...Array.from({ length: count }, (_, i): [number, number] => [166 + Math.floor((i * 78) / Math.max(1, count - 1)), each]), [320, last]] });

/** 12기. 속도 단위는 프레임당 이동 거리(10000 = 1m). */
export const CHARACTERS: Readonly<Record<string, Character>> = {
  gangrim: {
    id: 'gangrim', name: '강림', type: '균형형 권투', about: '기억 없이 깨어난 권투가. 자신이 누구인지 찾는다', runSpeed: 1350, walkSpeed: 560,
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
    shot: 'g_shot', skills: ['g_skill1', 'g_skill2'], skillNames: ['삼중 관철', '지맥 가르기'], skillUse: ['near', 'far'],
    skillTips: ['약한 공격을 버티며 세 번 친다', '땅을 갈라 뻗는다. 뛰면 피한다'],
    ult: 'g_ult',
    ultimate: { name: '무명일권', frames: 400, beats: [[170, 260], [184, 260], [198, 260], [210, 260], [222, 260], [234, 260], [244, 260], [320, 5400]] },
  },
  yuhwa: {
    id: 'yuhwa', name: '유화', type: '빠른 발차기', about: '사원을 지키던 무용수. 다시 춤출 곳을 원한다', runSpeed: 1500, walkSpeed: 600,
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
    shot: 'y_shot', skills: ['y_skill1', 'y_skill2'], skillNames: ['꽃불 돌개', '되돌이 불꽃 고리'], skillUse: ['near', 'far'],
    skillTips: ['회전 발차기 다섯 번, 끝에 띄운다', '갔다가 되돌아오며 등 뒤에서 또 친다'],
    ult: 'y_ult',
    ultimate: { name: '재 위의 춤', frames: 400, beats: [[166, 220], [177, 220], [188, 220], [199, 220], [210, 220], [221, 220], [232, 220], [243, 220], [320, 5400]] },
  },
  cheolsan: {
    id: 'cheolsan', name: '철산', type: '느린 파워형', about: '멈춘 제철소의 동료들을 깨우려는 용광로', runSpeed: 1130, walkSpeed: 480,
    ...makeRoutes('c'), skillNames: ['용광로 찍기', '쇳물 세 줄기'], skillUse: ['near', 'far'],
    skillTips: ['버티며 뛰어올라 둘레째 띄운다', '앞쪽 바닥 세 곳이 차례로 터진다'],
    ultimate: finale('대용해', 4, 480, 5400),
  },
  seolrin: {
    id: 'seolrin', name: '설린', type: '긴 창 견제', about: '갇힌 창조자의 마지막 명령을 지키는 창', runSpeed: 1310, walkSpeed: 560,
    ...makeRoutes('s'), skillNames: ['얼림 꿰뚫기', '빙주'], skillUse: ['near', 'far'],
    skillTips: ['찔러 얼린 뒤 얼음째 깨뜨린다', '상대 발밑에서 얼음 기둥이 솟는다'],
    ultimate: finale('절대영도의 창', 9, 210, 5300),
  },
  heukjo: {
    id: 'heukjo', name: '흑조', type: '쌍검 암살', about: '강림의 형제기. 하나가 되어야 평화가 온다고 믿는다', runSpeed: 1530, walkSpeed: 610,
    ...makeRoutes('h'), skillNames: ['그림자 베기', '깃날 소용돌이'], skillUse: ['any', 'any'],
    skillTips: ['상대 뒤로 사라졌다가 두 번 벤다', '깃날 넷이 몸 둘레를 돈다. 맞으면 흩어진다'],
    ultimate: finale('검은 날개의 밤', 12, 160, 5300),
  },
  bia: {
    id: 'bia', name: '비아', type: '원거리 포격', about: '조각을 노리는 자들을 막는 사막의 사냥꾼', runSpeed: 1330, walkSpeed: 580,
    ...makeRoutes('b'), skillNames: ['모래폭풍 포격', '모래 덫'], skillUse: ['far', 'far'],
    skillTips: ['긴 포로 세 번 꿰뚫는 한 발', '밟으면 터지는 덫 셋을 묻는다'],
    ultimate: finale('일몰 저격', 6, 300, 5400),
  },
  noejin: {
    id: 'noejin', name: '뇌진', type: '초고속 연타', about: '싸움만이 살아 있다는 증거라 믿는 번개', runSpeed: 1620, walkSpeed: 630,
    ...makeRoutes('n'), skillNames: ['백팔 북치기', '천둥 파문'], skillUse: ['near', 'near'],
    skillTips: ['쉬지 않는 난타 끝에 띄운다', '번개 고리가 사방으로 퍼진다. 뛰면 피한다'],
    ultimate: finale('천둥 백팔타', 18, 110, 5200),
  },
  mir: {
    id: 'mir', name: '미르', type: '잡기와 변칙', about: '로봇 무덤에서 자격을 시험하는 늙은 용', runSpeed: 1260, walkSpeed: 540, grab: 'm_grab',
    ...makeRoutes('m'), skillNames: ['용아 포박', '꼬리 휩쓸기'], skillUse: ['near', 'near'],
    skillTips: ['가드를 무시하고 낚아채 메친다', '꼬리로 둘레를 두 번 쓴다'],
    ultimate: finale('무덤지기의 심판', 5, 390, 5300),
  },
  narae: {
    id: 'narae', name: '나래', type: '공중전', about: '정원을 되찾으려는 하늘의 추방자', runSpeed: 1500, walkSpeed: 600, jumps: 3,
    ...makeRoutes('r'), skillNames: ['급강하 발톱', '회오리 깃'], skillUse: ['any', 'far'],
    skillTips: ['솟구쳤다가 내리꽂는다. 공중에서도 된다', '천천히 가는 회오리가 상대를 띄운다'],
    ultimate: finale('만 리 낙하', 8, 230, 5300),
  },
  eunwol: {
    id: 'eunwol', name: '은월', type: '분신과 속임수', about: '진실을 숨긴 아홉 꼬리의 정보상', runSpeed: 1480, walkSpeed: 600,
    ...makeRoutes('e'), skillNames: ['세 그림자', '여우불'], skillUse: ['any', 'far'],
    skillTips: ['분신 셋이 에워싸 치고 본체가 끝낸다', '천천히 쫓는 불 다섯 개'],
    ultimate: finale('아홉 번째 거짓말', 9, 205, 5300),
  },
  yeoul: {
    id: 'yeoul', name: '여울', type: '방패와 반격', about: '마더 코어의 수호기. 태황의 옛 동료', runSpeed: 1290, walkSpeed: 550,
    ...makeRoutes('w'), skillNames: ['밀려오는 해일', '되받는 물결'], skillUse: ['any', 'parry'],
    skillTips: ['옆으로 못 피하는 넓은 물벽을 민다', '기다렸다가 맞으면 되갚는다'],
    ultimate: finale('심해의 문', 5, 390, 5300),
  },
  taehwang: {
    id: 'taehwang', name: '태황', type: '중력', about: '모두를 하나로 만들려는 제전의 주최자', runSpeed: 1190, walkSpeed: 500,
    ...makeRoutes('t'), skillNames: ['중력 붕괴', '부서진 고리'], skillUse: ['any', 'far'],
    skillTips: ['상대를 빨아들여 터뜨린다', '고리 조각이 에워쌌다가 조여든다'],
    ultimate: finale('하나로 돌아가라', 12, 157, 5400),
  },
};

/** 선택 화면 순서. */
export const CHARACTER_IDS = ['gangrim', 'yuhwa', 'cheolsan', 'seolrin', 'heukjo', 'bia', 'noejin', 'mir', 'narae', 'eunwol', 'yeoul', 'taehwang'] as const;
