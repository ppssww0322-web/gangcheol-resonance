import type { Gait, MoveAnimation, PoseName, Style, UltPoses } from './poses';
import type { Slot } from '../data/kit';

/** 3단계 10기가 기술마다 쓰는 자세. [예비, 타격]을 맞는 횟수만큼 적는다. */
type Pair = readonly [PoseName, PoseName];
type Extra = Pick<MoveAnimation, 'spin' | 'flip'>;
const a = (pairs: readonly Pair[], extra: Extra = {}): MoveAnimation => ({ wind: pairs[0]![0], hits: pairs.map((p) => p[1]), between: pairs.slice(1).map((p) => p[0]), ...extra });
const one = (wind: PoseName, hit: PoseName, extra: Extra = {}): MoveAnimation => a([[wind, hit]], extra);
const spin: Extra = { spin: 1 };
const flip = (turns: number, hop: number, after?: number): Extra => ({ flip: { turns, hop, ...(after ? { after } : {}) } });

type Table = Readonly<Record<Slot | 'shot' | 'skill1' | 'skill2' | 'ult', MoveAnimation>> & Readonly<Record<string, MoveAnimation>>;
const TABLES: Readonly<Record<string, Table>> = {
  // 철산: 휘두르고, 들이받고, 밟는다
  c: {
    l1: one('clubWindR', 'clubR'), l2: one('clubWindL', 'clubL'), l3: one('headWind', 'headbutt'), l4: one('smashBack', 'overR'),
    front: one('crouch', 'tackle'), body: a([['hookLBack', 'bodyL'], ['crossRBack', 'bodyR']]), spin: one('clubWindL', 'clubL', spin), charged: one('smashBack', 'smash'),
    quake: one('hammerBack', 'slamDown', flip(1, 1.2)), sweep: one('stompWind', 'stomp'), neutral: one('hammerBack', 'hammer', flip(0, 0.45)), push: one('headWind', 'tackle'), pull: one('push', 'drag'), launch: one('upperBack', 'upperR'),
    dash: one('crouch', 'tackle'), step: one('clubWindR', 'clubR'), a1: one('clubWindR', 'clubR'), a2: one('clubWindL', 'clubL'), a3: one('hammerBack', 'hammer', flip(1, 0)),
    shot: one('aimBack', 'aim'), skill1: one('hammerBack', 'slamDown', flip(1, 1.9)), skill2: one('headWind', 'erupt'), ult: one('crouch', 'tackle'),
  },
  // 설린: 창
  s: {
    l1: one('spearBack', 'thrust'), l2: one('spearWindR', 'spearR'), l3: a([['spearBack', 'thrustHigh'], ['spearBack', 'thrustLow']]), l4: one('spearWindL', 'spearL'),
    front: one('sideCh', 'sideKick'), body: a([['spearBack', 'thrustLow'], ['spearBack', 'thrust'], ['spearBack', 'thrustLow']]), spin: one('spearWindR', 'spearR', spin), charged: one('spearBack', 'thrustDeep'),
    quake: one('spearHigh', 'spearPlant', flip(1, 1.5)), sweep: one('spearLow', 'spearSweep', spin), neutral: one('spearHigh', 'spearDrop', flip(1, 0.7)), push: one('spearBack', 'thrustDeep'), pull: one('thrust', 'spearWindL'), launch: one('spearLow', 'spearUp', flip(-1, 0.7, 20)),
    dash: one('spearBack', 'thrust'), step: one('spearWindL', 'spearL'), a1: one('kneeUp', 'frontKick'), a2: one('spearWindR', 'spearR'), a3: one('spearHigh', 'spearDrop', flip(1, 0)),
    shot: one('spearWindL', 'spearL'), skill1: a([['spearBack', 'thrust'], ['spearBack', 'thrustLow'], ['spearBack', 'thrustHigh'], ['spearBack', 'thrust'], ['spearBack', 'thrustLow'], ['spearBack', 'thrustDeep']]), skill2: one('spearHigh', 'spearPlant'), ult: one('spearBack', 'thrustDeep'),
  },
  // 흑조: 쌍검
  h: {
    l1: one('cutWindR', 'cutR'), l2: a([['cutWindL', 'cutL'], ['cutWindR', 'cutR']]), l3: one('crossWind', 'crossCut'), l4: a([['cutWindR', 'cutR'], ['cutWindL', 'cutL']], spin),
    front: one('kneeUp', 'knee'), body: a([['cutWindL', 'cutL'], ['cutWindR', 'cutR'], ['crossWind', 'crossCut']]), spin: a([['cutWindL', 'cutL'], ['cutWindR', 'cutR']], spin), charged: one('bladesUp', 'crossCut'),
    quake: one('bladesUp', 'bladesGround', flip(2, 1.7)), sweep: one('sweepWind', 'sweepR', spin), neutral: one('bladesUp', 'bladesDown', flip(1, 0.9)), push: one('crossWind', 'crossCut'), pull: one('crossCut', 'cutWindL'), launch: one('spearLow', 'riseCut', flip(-1, 0.9, 20)),
    dash: one('cutWindL', 'cutL'), step: one('cutWindR', 'cutR', spin), a1: one('cutWindR', 'cutR'), a2: a([['cutWindL', 'cutL'], ['cutWindR', 'cutR']]), a3: one('bladesUp', 'bladesDown', flip(1, 0)),
    shot: one('cutWindR', 'featherThrow'), skill1: a([['crossWind', 'cutL'], ['cutWindR', 'crossCut']]), skill2: one('crossWind', 'featherThrow', spin), ult: one('crossWind', 'crossCut'),
  },
  // 비아: 군화와 팔꿈치, 마무리는 포
  b: {
    l1: one('crossRBack', 'elbowR'), l2: one('jabLBack', 'jabL'), l3: a([['kneeUp', 'frontKick'], ['kneeUpL', 'frontKickL']]), l4: one('roundChL', 'roundL'),
    front: one('kneeUp', 'knee'), body: a([['roundChR', 'lowR'], ['sideCh', 'sideKick']]), spin: one('heelWind', 'heelL', spin), charged: one('gunSwingWind', 'shoulderGun'),
    quake: one('axeBack', 'heelDrop', flip(1, 1.4)), sweep: one('sweepWind', 'sweepR', spin), neutral: one('hammerBack', 'hammer', flip(1, 0.6)), push: one('gunSwingWind', 'shoulderGun'), pull: one('push', 'drag'), launch: one('crouch', 'flipKick', flip(-1, 0.9, 20)),
    dash: one('sideCh', 'sideKick'), step: one('roundChR', 'roundR'), a1: one('kneeUp', 'frontKick'), a2: one('roundChL', 'roundL'), a3: one('gunSwingWind', 'shoulderGun', flip(1, 0)),
    shot: one('aimBack', 'aim'), skill1: one('shoulderGun', 'gunKick'), skill2: one('aimBack', 'order'), ult: one('kneeUp', 'bootStomp'),
  },
  // 뇌진: 북 치기
  n: {
    l1: one('jabLBack', 'jabL'), l2: a([['crossRBack', 'crossR'], ['jabLBack', 'jabL']]), l3: a([['drumUp', 'drumL'], ['drumL', 'drumR'], ['drumR', 'drumL']]), l4: a([['hookLBack', 'bodyL'], ['crossRBack', 'bodyR'], ['hookLBack', 'hookL']]),
    front: one('crossRBack', 'palmR'), body: a([['drumUp', 'drumR'], ['drumR', 'drumL'], ['drumL', 'drumR'], ['crossRBack', 'palmR']]), spin: one('heelWind', 'heelL', spin), charged: one('smashBack', 'palmR'),
    quake: one('drumUp', 'slamDown', flip(2, 1.6)), sweep: one('sweepWind', 'sweepR', spin), neutral: one('drumUp', 'hammer', flip(1, 0.8)), push: one('smashBack', 'palmR'), pull: one('push', 'drag'), launch: one('crouch', 'flipKick', flip(-1, 1, 20)),
    dash: a([['jabLBack', 'jabL'], ['crossRBack', 'elbowR']]), step: a([['hookLBack', 'hookL'], ['crossRBack', 'crossR']]), a1: one('crossRBack', 'crossR'), a2: a([['drumUp', 'drumL'], ['drumL', 'drumR'], ['drumR', 'drumL']]), a3: one('drumUp', 'hammer', flip(1, 0)),
    shot: one('crossRBack', 'palmR'), skill1: a([['drumUp', 'drumL'], ['drumL', 'drumR'], ['jabLBack', 'jabL'], ['crossRBack', 'crossR'], ['drumUp', 'drumL'], ['drumL', 'drumR'], ['hookLBack', 'bodyL'], ['crossRBack', 'bodyR'], ['upperBack', 'upperR']]), skill2: one('thunderCall', 'thunderDrop'), ult: one('smashBack', 'palmR'),
  },
  // 미르: 발톱, 꼬리, 던지기
  m: {
    l1: one('clawWindL', 'clawL'), l2: one('clawWindR', 'clawR'), l3: a([['clawWindL', 'clawL'], ['jawWind', 'jaw']]), l4: one('clawWindR', 'clawR', spin),
    front: one('jawWind', 'jaw'), body: a([['clawWindL', 'clawL'], ['clawWindR', 'clawR'], ['jawWind', 'jaw']]), spin: one('tailWind', 'tailLash', spin), charged: one('jawWind', 'push'),
    quake: one('hammerBack', 'slamDown', flip(1, 1.5)), sweep: one('tailWind', 'tailLash', spin), neutral: one('hammerBack', 'hammer', flip(1, 0.6)), push: one('jawWind', 'push'), pull: one('tailWind', 'drag'), launch: one('upperBack', 'upperR'),
    dash: one('clawWindR', 'clawR'), step: one('clawWindL', 'clawL'), a1: one('clawWindL', 'clawL'), a2: one('clawWindR', 'clawR'), a3: one('hammerBack', 'hammer', flip(1, 0)),
    shot: one('headWind', 'headbutt'), skill1: a([['pushBack', 'grab'], ['hammerBack', 'slamDown']]), skill2: a([['tailWind', 'tailLash'], ['tailWind', 'tailLash']], { spin: 2 }), grab: a([['pushBack', 'grab'], ['hammerBack', 'toss']]), ult: one('pushBack', 'grab'),
  },
  // 나래: 발톱과 날개
  r: {
    l1: one('kneeUpL', 'frontKickL'), l2: a([['roundChR', 'roundR'], ['kneeUp', 'frontKick']]), l3: one('heelWind', 'heelL'), l4: one('axeBack', 'axe'),
    front: one('kneeUp', 'knee'), body: a([['roundChL', 'lowL'], ['roundChR', 'roundR']]), spin: a([['wingWind', 'wingCut'], ['wingWind', 'wingCut']], spin), charged: one('nest', 'sideKick'),
    quake: one('talonUp', 'heelDrop', flip(2, 1.9)), sweep: one('nest', 'wingCut', spin), neutral: one('axeBack', 'axe', flip(1, 1)), push: one('talonUp', 'sideKick'), pull: one('frontKick', 'hookBack'), launch: one('crouch', 'flipKick', flip(-1, 1.2, 22)),
    dash: one('talonUp', 'talon'), step: one('roundChL', 'roundL', spin), a1: a([['kneeUp', 'frontKick'], ['kneeUpL', 'frontKickL']]), a2: a([['roundChR', 'roundR'], ['roundChL', 'roundL'], ['sideCh', 'sideKick']]), a3: one('talonUp', 'talon', flip(1, 0)),
    shot: one('wingWind', 'wingCut'), skill1: one('talonUp', 'talon'), skill2: one('talonUp', 'hover'), ult: one('talonUp', 'talon'),
  },
  // 은월: 할퀴기와 속임수
  e: {
    l1: one('rakeWindR', 'rakeR'), l2: a([['rakeWindL', 'rakeL'], ['rakeWindR', 'rakeR']]), l3: one('roundChL', 'roundL'), l4: a([['rakeWindR', 'rakeR'], ['rakeWindL', 'rakeL']], spin),
    front: one('sideCh', 'sideKick'), body: a([['rakeWindL', 'rakeL'], ['rakeWindR', 'rakeR'], ['pounceWind', 'pounce']]), spin: one('rakeWindL', 'rakeL', spin), charged: one('pounceWind', 'pounce'),
    quake: one('pounceWind', 'pounceLow', flip(2, 1.6)), sweep: one('sweepWind', 'sweepR', spin), neutral: one('pounceWind', 'pounce', flip(1, 0.8)), push: one('pounceWind', 'pounce'), pull: one('pounce', 'drag'), launch: one('crouch', 'flipKick', flip(-1, 0.9, 20)),
    dash: one('pounceWind', 'pounce'), step: one('rakeWindL', 'rakeL', spin), a1: one('rakeWindR', 'rakeR'), a2: a([['rakeWindL', 'rakeL'], ['rakeWindR', 'rakeR']]), a3: one('pounceWind', 'pounce', flip(1, 0)),
    shot: one('rakeWindR', 'rakeR'), skill1: one('mask', 'upperR'), clone: one('rakeWindL', 'rakeL'), skill2: one('mask', 'bow'), ult: one('pounceWind', 'pounce'),
  },
  // 여울: 방패
  w: {
    l1: one('bashWindL', 'bashL'), l2: one('bashWindR', 'bashR'), l3: a([['bashWindL', 'bashL'], ['gate', 'gatePush']]), l4: one('bashWindR', 'bashR', spin),
    front: one('gate', 'gatePush'), body: a([['bashWindL', 'bashL'], ['bashWindR', 'bashR']]), spin: a([['bashWindL', 'bashL'], ['bashWindR', 'bashR']], spin), charged: one('gate', 'gatePush'),
    quake: one('gateHigh', 'slamDown', flip(1, 1.3)), sweep: one('sweepWind', 'sweepR', spin), neutral: one('gateHigh', 'gateDrop', flip(1, 0.6)), push: one('gate', 'gatePush'), pull: one('frontKick', 'hookBack'), launch: one('upperBack', 'tideUp'),
    dash: one('gate', 'gatePush'), step: one('bashWindL', 'bashL'), a1: one('bashWindL', 'bashL'), a2: one('bashWindR', 'bashR'), a3: one('gateHigh', 'gateDrop', flip(1, 0)),
    shot: one('bashWindR', 'bashR'), skill1: a([['gate', 'gatePush'], ['bashWindR', 'bashR']]), skill2: one('gate', 'gate'), riposte: one('gate', 'tideUp', spin), ult: one('gate', 'gatePush'),
  },
  // 태황: 손짓과 중력
  t: {
    l1: one('scornWind', 'scorn'), l2: one('pressWind', 'press'), l3: one('hookLBack', 'hookL'), l4: one('scornWind', 'scorn', spin),
    front: one('stompWind', 'bootStomp'), body: a([['hookLBack', 'bodyL'], ['pressWind', 'press']]), spin: one('scornWind', 'scorn', spin), charged: one('summon', 'push'),
    quake: one('hammerBack', 'groundPunch', flip(1, 1.7)), sweep: one('stompWind', 'stomp'), neutral: one('pressWind', 'press', flip(0, 0.7)), push: one('summon', 'push'), pull: one('push', 'drag'), launch: one('upperBack', 'lift'),
    dash: one('smashBack', 'overR'), step: one('scornWind', 'scorn'), a1: one('scornWind', 'scorn'), a2: one('pressWind', 'press'), a3: one('hammerBack', 'hammer', flip(1, 0)),
    shot: one('pressWind', 'press'), skill1: one('summon', 'collapse'), skill2: one('summon', 'press'), ult: one('pressWind', 'press'),
  },
};
export const KIT_ANIMATIONS: Readonly<Record<string, MoveAnimation>> = Object.fromEntries(Object.entries(TABLES).flatMap(([key, t]) => Object.entries(t).map(([slot, m]) => [`${key}_${slot}`, m])));

const gait = (g: Partial<Gait>): Gait => ({ open: 14, arm: -4, elbow: -58, swing: 50, flow: 0, lean: 1, stride: 1, bounce: 0.06, pace: 1, ...g });
export const KIT_STYLES: Readonly<Record<string, Style>> = {
  cheolsan: {
    idle: 'idleHeavy', charge: 'stoke', side: 'slide', gait: gait({ open: 24, elbow: -34, swing: 34, lean: 0.9, stride: 0.84, bounce: 0.09, pace: 0.82 }),
    intro: [[0, 'sleep', 1], [40, 'stoke', 0.1], [66, 'roar', 0.4], [92, 'idleHeavy', 0.16]],
    win: [[0, 'stoke', 0.12], [30, 'slamDown', 0.5], [62, 'hug', 0.16]],
    awaken: [[0, 'sleep', 0.24], [16, 'erupt', 0.4], [30, 'roar', 0.5]],
  },
  seolrin: {
    idle: 'idleSpear', charge: 'frost', side: 'slide', gait: gait({ open: 18, arm: 10, elbow: -44, swing: 26, flow: 0.4, lean: 0.8, stride: 0.94, bounce: 0.03, wrist: [-8, 78] }),
    intro: [[0, 'spearRest', 1], [30, 'spearHigh', 0.2], [48, 'spearL', 0.4, 1], [86, 'idleSpear', 0.16]],
    win: [[0, 'spearHigh', 0.16], [24, 'spearSweep', 0.3, 1], [64, 'spearRest', 0.1]],
    awaken: [[0, 'frost', 0.24], [16, 'spearPlant', 0.5]],
  },
  heukjo: {
    idle: 'idleShade', charge: 'veil', side: 'spin', gait: gait({ open: 20, arm: 34, elbow: -20, swing: 16, flow: 1, lean: 1.5, stride: 1.1, bounce: 0.02, pace: 1.1, wrist: [74, 74] }),
    intro: [[0, 'veil', 1], [30, 'crossWind', 0.2], [46, 'crossCut', 0.6], [76, 'idleShade', 0.16]],
    win: [[0, 'crossCut', 0.5], [26, 'veil', 0.14], [64, 'sheath', 0.1]],
    awaken: [[0, 'veil', 0.3], [16, 'featherThrow', 0.5]],
  },
  bia: {
    idle: 'idleScout', charge: 'charge', side: 'wheel', gait: gait({ open: 16, elbow: -66, swing: 44, bounce: 0.05 }),
    intro: [[0, 'lookout', 1], [44, 'order', 0.24], [74, 'idleScout', 0.16]],
    win: [[0, 'order', 0.18], [34, 'shoulderGun', 0.2], [80, 'lookout', 0.1]],
    awaken: [[0, 'crouch', 0.24], [16, 'shoulderGun', 0.4]],
  },
  noejin: {
    idle: 'idleBolt', charge: 'drumUp', side: 'spin', gait: gait({ open: 20, arm: -20, elbow: -78, swing: 62, lean: 1.3, stride: 1.08, bounce: 0.09, pace: 1.16 }),
    intro: [[0, 'thunderCall', 1], [24, 'drumR', 0.5], [34, 'drumL', 0.5], [44, 'drumR', 0.5], [58, 'roar', 0.4], [84, 'idleBolt', 0.2]],
    win: [[0, 'drumR', 0.5], [12, 'drumL', 0.5], [24, 'drumR', 0.5], [36, 'drumL', 0.5], [56, 'thunderCall', 0.24]],
    awaken: [[0, 'drumUp', 0.3], [16, 'thunderCall', 0.6]],
  },
  mir: {
    idle: 'idleDragon', charge: 'drill', side: 'slide', gait: gait({ open: 26, arm: -30, elbow: -56, swing: 36, lean: 1.2, stride: 0.95, bounce: 0.07, pace: 0.92 }),
    intro: [[0, 'beard', 1], [40, 'tailLash', 0.3, 1], [84, 'idleDragon', 0.16]],
    win: [[0, 'roar', 0.3], [40, 'drill', 0.16], [78, 'beard', 0.1]],
    awaken: [[0, 'crouch', 0.24], [16, 'jaw', 0.4], [30, 'roar', 0.5]],
  },
  narae: {
    idle: 'idleWing', charge: 'nest', side: 'wheel', gait: gait({ open: 30, arm: 24, elbow: -30, swing: 24, flow: 0.8, lean: 1.2, stride: 1.06, bounce: 0.1, pace: 0.96, gear: { wingL: [30, 0, -8], wingR: [30, 0, 8], tipL: [0, 0, 26], tipR: [0, 0, -26] } }),
    intro: [[0, 'nest', 1], [30, 'spread', 0.26], [70, 'idleWing', 0.14]],
    win: [[0, 'nest', 0.16], [24, 'spread', 0.24, 1], [84, 'hover', 0.08]],
    awaken: [[0, 'nest', 0.3], [16, 'spread', 0.5]],
  },
  eunwol: {
    idle: 'idleFox', charge: 'mask', side: 'spin', gait: gait({ open: 14, arm: 30, elbow: -44, swing: 20, flow: 0.9, lean: 1.1, stride: 0.96, bounce: 0.03, pace: 1.08 }),
    intro: [[0, 'mask', 1], [44, 'bow', 0.18], [78, 'idleFox', 0.14]],
    win: [[0, 'bow', 0.16], [40, 'rakeR', 0.3, 1], [80, 'mask', 0.1]],
    awaken: [[0, 'mask', 0.3], [16, 'pounceLow', 0.4], [28, 'roar', 0.4]],
  },
  yeoul: {
    idle: 'idleTide', charge: 'prayer', side: 'slide', gait: gait({ open: 24, arm: -14, elbow: -62, swing: 28, lean: 0.9, stride: 0.94, bounce: 0.04, pace: 0.94 }),
    intro: [[0, 'prayer', 1], [36, 'gate', 0.3], [70, 'idleTide', 0.14]],
    win: [[0, 'gate', 0.3], [36, 'gateHigh', 0.12, 1], [82, 'prayer', 0.08]],
    awaken: [[0, 'gate', 0.3], [16, 'wideGuard', 0.5]],
  },
  taehwang: {
    idle: 'idleThrone', charge: 'summon', side: 'slide', gait: gait({ open: 22, arm: 14, elbow: -36, swing: 14, flow: 0.3, lean: 0.5, stride: 0.8, bounce: 0.02, pace: 0.86 }),
    intro: [[0, 'crown', 1], [44, 'summon', 0.12], [84, 'idleThrone', 0.12]],
    win: [[0, 'summon', 0.12], [40, 'press', 0.16], [90, 'crown', 0.08]],
    awaken: [[0, 'collapse', 0.24], [16, 'summon', 0.5]],
  },
};

export const KIT_ULTS: Readonly<Record<string, UltPoses>> = {
  cheolsan: { flurry: [['clubWindR', 'clubR'], ['clubWindL', 'clubL'], ['headWind', 'headbutt']], wind: 'hammerBack', last: 'slamDown' },
  seolrin: { flurry: [['spearBack', 'thrust'], ['spearBack', 'thrustLow'], ['spearWindR', 'spearR'], ['spearBack', 'thrustHigh']], wind: 'spearBack', last: 'thrustDeep' },
  heukjo: { flurry: [['cutWindR', 'cutR'], ['cutWindL', 'cutL'], ['crossWind', 'crossCut'], ['bladesUp', 'bladesDown']], wind: 'crossWind', last: 'crossCut' },
  bia: { flurry: [['kneeUp', 'frontKick'], ['crossRBack', 'elbowR'], ['roundChL', 'roundL']], wind: 'shoulderGun', last: 'gunKick' },
  noejin: { flurry: [['drumL', 'drumR'], ['drumR', 'drumL'], ['crossRBack', 'crossR'], ['jabLBack', 'jabL']], wind: 'thunderCall', last: 'hammer' },
  mir: { flurry: [['clawWindL', 'clawL'], ['clawWindR', 'clawR'], ['jawWind', 'jaw']], wind: 'hammerBack', last: 'slamDown' },
  narae: { flurry: [['kneeUp', 'frontKick'], ['wingWind', 'wingCut'], ['roundChL', 'roundL'], ['heelWind', 'heelL']], wind: 'spread', last: 'axe' },
  eunwol: { flurry: [['rakeWindR', 'rakeR'], ['rakeWindL', 'rakeL'], ['roundChR', 'roundR'], ['pounceWind', 'pounce']], wind: 'mask', last: 'rakeR' },
  yeoul: { flurry: [['bashWindL', 'bashL'], ['bashWindR', 'bashR'], ['gate', 'gatePush']], wind: 'gate', last: 'gatePush' },
  taehwang: { flurry: [['scornWind', 'scorn'], ['pressWind', 'press'], ['upperBack', 'lift']], wind: 'summon', last: 'collapse' },
};
