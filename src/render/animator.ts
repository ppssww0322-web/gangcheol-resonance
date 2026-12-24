import * as THREE from 'three';
import { INTRO, M, STEP_MOVE, STEP_TIME, STRIKE_GAP } from '../data/battle';
import { CHARACTERS } from '../data/characters';
import { MOVES } from '../data/moves';
import type { Area, Move } from '../data/types';
import type { AssistState, BattleState, Fighter } from '../sim/state';
import { BONES, type BoneName, type FighterModel, SHIN, THIGH } from './fighterModel';
import type { Gesture } from '../data/story';
import { GESTURE_POSES, RIGHT_BUSY, STANCES } from './talkPoses';
import { MOVE_ANIMATIONS, type Pose, POSES, type PoseName, type Scene, type Style, STYLES, ULT_POSES } from './poses';

const RAD = Math.PI / 180;
const TURN = Math.PI * 2;
const UP = new THREE.Vector3(0, 1, 0);
export const SOMERSAULT = 22;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** 힘이 전해지는 순서: 골반·허리 → 가슴·위팔·허벅지 → 아래팔·정강이·손발. */
const ORDER: Readonly<Record<BoneName, 0 | 1 | 2>> = {
  hips: 0, spine: 0, chest: 1, neck: 1, head: 1, armL: 1, armR: 1, legL: 1, legR: 1,
  foreL: 2, foreR: 2, handL: 2, handR: 2, shinL: 2, shinR: 2, footL: 2, footR: 2,
};
/** 때리기 몇 프레임 전부터 움직이는지와 따라가는 빠르기. 뒤로 갈수록 늦게 시작해 채찍처럼 빠르게 나온다. */
const LEAD = [4, 3, 2] as const;
const SNAP = [0.5, 0.62, 0.82] as const;

/** 바닥 자세로 공중에 있을 때 쓰는 접은 다리. */
const TUCK: Pose = { legL: [-62, 0, 6], shinL: [84, 0, 0], footL: [24, 0, 0], legR: [-6, 0, -6], shinR: [62, 0, 0], footR: [30, 0, 0] };
/** 때리는 부위의 끝점(뼈 기준). */
const TIP: Partial<Record<BoneName, [number, number, number]>> = { handL: [0, -0.12, 0], handR: [0, -0.12, 0], foreL: [0, 0, 0], foreR: [0, 0, 0], shinL: [0, 0, 0.06], shinR: [0, 0, 0.06], footL: [0, -0.05, 0.04], footR: [0, -0.05, 0.04], head: [0, 0.14, 0.08], armR: [-0.06, 0, 0] };
/** 자세가 움직이는 덧붙인 부품들. */
const GEAR = new Set((Object.values(POSES) as Pose[]).flatMap((p) => Object.keys(p.gear ?? {})));
const HURT: Readonly<Record<Area, PoseName>> = {
  face: 'hurtFace', jawL: 'hurtJawL', jawR: 'hurtJawR', gut: 'hurtGut', leg: 'hurtLeg', flankL: 'hurtFlankL', flankR: 'hurtFlankR', crown: 'hurtCrown', chin: 'hurtFace',
};

interface Leg { side: 'L' | 'R'; at: THREE.Vector3; weight: number; pitch: number }

/** 발이 떠서 앞으로 돌아오는 길 [앞뒤, 높이, 발끝 각도]. 앞뒤는 보폭에 대한 비율, 높이는 m. 첫 칸은 밀어낸 뒤, 끝 칸은 딛는 순간이다. */
type Swing = readonly (readonly [number, number, number])[];
const RUN_SWING: Swing = [[-0.58, 0.13, 58], [-0.72, 0.42, 92], [-0.3, 0.5, 70], [0.24, 0.42, 22], [0.52, 0.2, -14], [0.42, 0, -8]];
const WALK_SWING: Swing = [[-0.5, 0.1, 42], [-0.42, 0.19, 52], [-0.05, 0.14, 24], [0.3, 0.1, -8], [0.52, 0.05, -20], [0.5, 0.012, -18]];
/** 길 위의 u(0~1) 지점을 부드럽게 잇는다. */
function along(path: Swing, u: number, k: 0 | 1 | 2): number {
  const x = u * (path.length - 1);
  const i = Math.min(path.length - 2, Math.floor(x));
  const f = x - i;
  const at = (n: number) => path[clamp(n, 0, path.length - 1)]![k];
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
}
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** 전투 상태를 보고 자세를 고른다. 정해진 자세 사이를 빠르기 다르게 이어 예비 동작·타격·여운을 만든다. */
const talkPoses = new Map<string, Pose>();
/** 싸움 자세에서 다리는 그대로 두고 팔과 고개만 대화하는 모습으로 바꾼 자세. */
function talkPose(char: string, idle: PoseName, gesture: Exclude<Gesture, '등장' | '승리'> | '', fallen: boolean, away: number): Pose {
  const key = `${char}/${gesture}/${fallen}/${away}`;
  let pose = talkPoses.get(key);
  if (pose) return pose;
  const out: Record<string, unknown> = { ...POSES[fallen ? 'kneel' : idle] };
  delete out['tip'];
  // 진 쪽은 무릎을 꿇은 채 고개를 들어 상대를 올려다본다.
  if (fallen) Object.assign(out, { hips: [16, 0, 0], spine: [8, 0, 0], chest: [6, 0, 0], neck: [-10, 0, 0], head: gesture === '숙임' ? [6, 0, 0] : [-14, 0, 0] });
  const layers = [...(fallen ? [] : [STANCES[char]!]), ...(gesture && !(fallen && gesture === '숙임') ? [GESTURE_POSES[gesture]] : [])];
  for (const layer of layers) for (const [b, r] of Object.entries(layer) as [BoneName, readonly [number, number, number]][]) {
    if (/R$/.test(b) && RIGHT_BUSY.has(char)) continue;
    const turn = gesture === '외면' && layer === GESTURE_POSES['외면'] ? away : 1;
    const old = (out[b] as readonly number[] | undefined) ?? [0, 0, 0];
    out[b] = /^(arm|fore|hand)/.test(b) ? r : [old[0]! + r[0], old[1]! + r[1] * turn, old[2]! + r[2]];
  }
  // 싸울 때보다 허리를 편다.
  if (!fallen) for (const b of ['hips', 'spine', 'chest'] as const) { const r = out[b] as readonly number[] | undefined; if (r) out[b] = [r[0]! * 0.4, r[1]! * 0.7, r[2]!]; }
  pose = out as Pose;
  talkPoses.set(key, pose);
  return pose;
}

export class Animator {
  private readonly current = new Map<BoneName, THREE.Vector3>(BONES.map((b) => [b, new THREE.Vector3()]));
  private readonly legs: [Leg, Leg] = [
    { side: 'L', at: new THREE.Vector3(0.15, 0, 0.2), weight: 1, pitch: 0 }, { side: 'R', at: new THREE.Vector3(-0.17, 0.05, -0.2), weight: 1, pitch: 0.2 },
  ];
  private readonly reach = new Map<Pose, number>();
  private y = 0;
  /** 때리는 부위가 상대 겉면에 닿도록 몸을 앞뒤로 옮긴 거리. */
  private slide = 0;
  private slideTo = 0;
  private spin = 0;
  /** 공중제비(앞뒤)와 옆 재주넘기 각도, 뛰어오른 높이. */
  private flip = 0;
  private roll = 0;
  hop = 0;
  private flipping = false;
  /** 2단 점프 공중제비가 남은 프레임. */
  somersault = 0;
  /** 맞고 날아갈 때 프레임마다 구르는 각도. */
  tumble = 0;
  private walk = 0;
  /** 달릴 때 몸이 상대 쪽에서 가는 쪽으로 돌아간 각도. */
  private heading = 0;
  /** 걷고 뛰기 시작한 뒤 발이 제 길에 올라탄 정도(0~1). */
  private gaitIn = 0;
  private moving = false;
  private clock = 0;
  private air = false;
  /** 방향 대시 때 몸을 눕히는 양 [앞뒤, 좌우]. */
  private readonly lean = new THREE.Vector2();
  private way: 'back' | 'front' | 'left' | 'right' = 'front';
  /** 마지막으로 맞은 자리. 화면이 타격 신호를 받을 때 넣어 준다. */
  hurt: Area = 'face';
  /** 지금 때리고 있는 부위. 불꽃 높이를 맞추는 데 쓴다. */
  striking: BoneName | null = null;

  private grounded = true;
  private readonly style: Style;

  constructor(readonly model: FighterModel, char: string) {
    this.style = STYLES[char] ?? STYLES['gangrim']!;
    for (const name of model.extras) if (GEAR.has(name)) model.gear.set(name, [0, 0, 0, 0, 0, 0]);
    for (const pose of Object.values(POSES) as Pose[]) if (pose.tip) this.reach.set(pose, this.measure(pose, pose.tip));
    this.toward(POSES[this.style.idle], 1);
    this.apply();
  }

  /** 이 자세에서 때리는 부위가 앞으로 얼마나 나가는지 잰다. */
  private measure(pose: Pose, tip: BoneName): number {
    this.toward(pose, 1);
    this.apply();
    const p = pose.blade ? new THREE.Vector3(0, -0.086, pose.blade) : new THREE.Vector3(...TIP[tip]!);
    for (let o: THREE.Object3D | null = this.model.bones[tip]; o && o !== this.model.root; o = o.parent) p.applyQuaternion(o.quaternion).add(o.position);
    return p.z;
  }

  private toward(pose: Pose, k: number, only?: 0 | 1 | 2): void {
    for (const b of BONES) {
      if (only !== undefined && ORDER[b] !== only) continue;
      const leg = b.startsWith('leg') || b.startsWith('shin') || b.startsWith('foot');
      const t = pose[b] ?? (leg ? TUCK[b] : undefined);
      const c = this.current.get(b)!;
      c.x += ((t?.[0] ?? 0) - c.x) * k;
      c.y += ((t?.[1] ?? 0) - c.y) * k;
      c.z += ((t?.[2] ?? 0) - c.z) * k;
    }
    if (only !== 1 && only !== 2) for (const [name, now] of this.model.gear) {
      const to = pose.gear?.[name];
      for (let i = 0; i < 6; i++) now[i]! += ((to?.[i] ?? 0) - now[i]!) * k;
    }
    if (only) return;
    this.y += ((pose.y ?? 0) - this.y) * k;
    for (const leg of this.legs) {
      const at = leg.side === 'L' ? pose.stepL : pose.stepR;
      const planted = at && !this.air;
      leg.weight += ((planted ? 1 : 0) - leg.weight) * Math.min(1, k * 1.3);
      if (!at) continue;
      leg.at.x += (at[0] - leg.at.x) * k;
      leg.at.y += ((at[2] ?? 0) - leg.at.y) * k;
      leg.at.z += (at[1] - leg.at.z) * k;
      leg.pitch += (Math.min(0.9, (at[2] ?? 0) * 4.5) - leg.pitch) * k;
    }
  }

  private readonly q1 = new THREE.Quaternion();
  private readonly q2 = new THREE.Quaternion();
  private readonly mat = new THREE.Matrix4();
  private readonly v1 = new THREE.Vector3();
  private readonly v2 = new THREE.Vector3();
  private readonly v3 = new THREE.Vector3();
  private readonly v4 = new THREE.Vector3();

  /** 발 위치에 맞춰 허벅지·무릎·발목 각도를 거꾸로 계산한다. */
  private plant(leg: Leg): void {
    if (leg.weight < 0.02) return;
    const cos = Math.cos(this.spin + this.heading);
    const sin = Math.sin(this.spin + this.heading);
    // 앞발은 몸을 따라 나가고 뒷발은 절반만 따라가 자연스럽게 벌어진다.
    const z = leg.at.z + this.slide * (leg.at.z > 0 ? 1 : 0.4);
    this.stretch(leg.side, this.v2.set(leg.at.x * cos + z * sin, 0.062 + leg.at.y, z * cos - leg.at.x * sin), leg.pitch, leg.weight);
  }

  /** 자유롭게 휘두르는 발이 땅속으로 들어가면 바닥 위로 끌어올린다. */
  private surface(leg: Leg): void {
    if (leg.weight > 0.98) return;
    const { bones, base } = this.model;
    const q = Q1.copy(bones.hips.quaternion);
    const ankle = this.v2.copy(base[`leg${leg.side}`]).applyQuaternion(q).add(bones.hips.position);
    ankle.add(this.v3.copy(base[`shin${leg.side}`]).applyQuaternion(q.multiply(bones[`leg${leg.side}`].quaternion)));
    ankle.add(this.v3.copy(base[`foot${leg.side}`]).applyQuaternion(q.multiply(bones[`shin${leg.side}`].quaternion)));
    if (ankle.y >= 0.062) return;
    const deep = Math.min(1, (0.062 - ankle.y) / 0.06);
    ankle.y = 0.062;
    this.stretch(leg.side, ankle, 0, deep);
  }

  /** 발목이 target(발밑 기준 좌표)에 닿도록 허벅지와 무릎을 접는다. */
  private stretch(side: 'L' | 'R', target: THREE.Vector3, pitch: number, weight: number): void {
    const { bones, base } = this.model;
    const thigh = bones[`leg${side}`];
    const shin = bones[`shin${side}`];
    const foot = bones[`foot${side}`];
    const hip = this.v1.copy(base[`leg${side}`]).applyQuaternion(bones.hips.quaternion).add(bones.hips.position);
    const cos = Math.cos(this.spin + this.heading);
    const sin = Math.sin(this.spin + this.heading);
    const down = target.sub(hip);
    const d = clamp(down.length(), 0.2, THIGH + SHIN - 0.004);
    down.normalize();
    const out = side === 'L' ? 0.28 : -0.28;
    const forward = this.v3.set(out * cos + sin, 0, cos - out * sin);
    forward.addScaledVector(down, -forward.dot(down)).normalize();
    const up = this.v4.copy(down).negate();
    const x = hip.crossVectors(up, forward);
    this.mat.makeBasis(x, up, forward);
    const raise = Math.acos(clamp((THIGH ** 2 + d ** 2 - SHIN ** 2) / (2 * THIGH * d), -1, 1));
    const fold = Math.PI - Math.acos(clamp((THIGH ** 2 + SHIN ** 2 - d ** 2) / (2 * THIGH * SHIN), -1, 1));
    const whole = this.q1.setFromRotationMatrix(this.mat);
    const turn = this.q2.setFromAxisAngle(X, -raise);
    whole.multiply(turn);
    const thighWorld = Q1.copy(whole);
    const local = Q2.copy(bones.hips.quaternion).invert().multiply(whole);
    thigh.quaternion.slerp(local, weight);
    shin.quaternion.slerp(turn.setFromAxisAngle(X, fold), weight);
    const flat = Q2.setFromEuler(E.set(pitch, this.spin + this.heading + out * 0.8, 0, 'YXZ'));
    const shinWorld = thighWorld.multiply(turn);
    foot.quaternion.slerp(shinWorld.invert().multiply(flat), weight);
  }

  private apply(): void {
    this.slide += (this.slideTo - this.slide) * (this.slideTo ? 0.6 : 0.16);
    this.slideTo = 0;
    for (const b of BONES) {
      const c = this.current.get(b)!;
      this.model.bones[b].rotation.set(c.x * RAD, c.y * RAD, c.z * RAD);
    }
    const hips = this.model.bones.hips;
    hips.rotation.y += this.spin;
    hips.rotation.x += this.lean.x;
    hips.rotation.z += this.lean.y;
    hips.rotation.x += this.flip;
    hips.rotation.z += this.roll;
    // 몸을 가는 쪽으로 통째로 돌린다. 숙인 방향도 함께 돈다.
    if (!this.moving) this.heading *= 0.6;
    this.moving = false;
    if (Math.abs(this.heading) > 0.002) hips.quaternion.premultiply(Q1.setFromAxisAngle(UP, this.heading));
    hips.position.set(0, this.model.base.hips.y + this.y + this.hop, this.slide);
    if (!this.flipping) {
      // 도중에 끊긴 공중제비는 가까운 쪽으로 마저 돌아 바로 선다.
      const near = Math.round(this.flip / TURN) * TURN;
      this.flip += (near - this.flip) * 0.3;
      this.roll += (Math.round(this.roll / TURN) * TURN - this.roll) * 0.3;
      if (Math.abs(near - this.flip) < 0.02) this.flip = 0;
      if (Math.abs(this.roll % TURN) < 0.02) this.roll = 0;
      this.hop *= 0.6;
    }
    this.flipping = false;
    this.plant(this.legs[0]);
    this.plant(this.legs[1]);
    if (this.grounded) for (const leg of this.legs) this.surface(leg);
    this.model.settle();
  }

  /** 정해진 장면(등장·승리·각성)을 시간에 맞춰 이어 간다. */
  private scene(list: Scene, t: number): void {
    let i = 0;
    while (i < list.length - 1 && t >= list[i + 1]![0]) i++;
    const [from, pose, k, turns] = list[i]!;
    this.toward(POSES[pose], k);
    if (turns) {
      // 처음에 빠르게 돌고 스르르 멈춘다.
      const p = clamp((t - from) / 38, 0, 1);
      this.spin = p < 1 ? (1 - (1 - p) ** 2.4) * turns * TURN : 0;
    }
  }

  /** 상대까지의 거리(m)에 맞춰 때리는 부위를 겉면에 댄다. */
  private touch(pose: Pose, gap: number): void {
    const reach = this.reach.get(pose);
    if (reach !== undefined && gap < 3.4) this.slideTo = clamp((gap - 0.2) / this.model.scale - reach, -0.35, 0.55) || 0.001;
  }

  private attack(id: string, move: Move, t: number, gap: number): void {
    const a = MOVE_ANIMATIONS[id];
    if (!a) return;
    const times = move.hits.length ? move.hits.map((h) => h.from) : [move.shots?.[0]?.at ?? 10];
    const last = times[times.length - 1]!;
    const first = times[0]!;
    if (a.flip) this.somer(a.flip, t, first, last);
    let i = 0;
    while (i < times.length - 1 && t > times[i]! + 1) i++;
    const at = times[i]!;
    const strike = POSES[a.hits[Math.min(i, a.hits.length - 1)]!] as Pose;
    const curl = a.flip && !a.flip.after && a.flip.turns !== 0 && t > first - 17 && t < first - 5;
    const wind = POSES[curl ? 'tuck' : i === 0 ? a.wind : (a.between?.[i - 1] ?? a.wind)] as Pose;
    if (t <= at + 2) {
      for (const g of [0, 1, 2] as const) {
        // 빠른 기술도 접는 모습이 한 번은 보이도록 아래팔·정강이가 가장 늦게 펴진다.
        if (t > at - LEAD[g]) this.toward(strike, SNAP[g], g);
        else this.toward(wind, curl ? 0.4 : i === 0 ? Math.min(0.8, 3.2 / Math.max(1, at - LEAD[g])) : 0.7, g);
      }
      if (t > at - 4) this.touch(strike, gap);
      this.striking = strike.tip ?? null;
    } else {
      // 치고 난 뒤: 때린 팔다리를 먼저 접고, 허리와 골반은 천천히 돌아온다.
      const back: Pose = { ...POSES[this.style.idle] };
      const since = t - last;
      const low = strike.tip?.startsWith('foot') && since < 8 ? (strike.tip === 'footL' ? 'L' : 'R') : null;
      if (low) {
        back[`leg${low}`] = [-72, 0, low === 'L' ? 14 : -14];
        back[`shin${low}`] = [112, 0, 0];
        delete back[`step${low}`];
      }
      if (a.flip?.after && since > 2 && since < a.flip.after - 3) this.toward(POSES.tuck, 0.3);
      else if (since < 5) {
        this.toward(strike, 0.12, 0);
        this.toward(back, 0.1, 1);
        this.toward(back, 0.3, 2);
      } else this.toward(back, 0.17);
    }
    if (a.spin) {
      const from = Math.max(0, first - 9);
      const p = clamp((t - from) / (last - from), 0, 1);
      this.spin = p < 1 ? p * p * (3 - 2 * p) * a.spin * Math.PI * 2 : 0;
    }
  }

  /** 때리기 전(또는 after 프레임 동안 때린 뒤)에 뛰어올라 돈다. */
  private somer(f: NonNullable<(typeof MOVE_ANIMATIONS)[string]['flip']>, t: number, first: number, last: number): void {
    const from = f.after ? last : Math.max(0, first - 20);
    const p = (t - from) / (f.after ?? first - 1 - from);
    if (p <= 0 || p > 1) return;
    this.flipping = true;
    this.air = true;
    this.flip = (f.after ? 1 - (1 - p) ** 2 : p ** 1.3) * f.turns * TURN;
    this.hop = Math.sin(Math.min(1, p) ** (f.after ? 0.8 : 1.1) * Math.PI) * f.hop;
  }

  /**
   * 걷기와 달리기. 디딘 발은 땅이 흘러가는 빠르기 그대로 뒤로 밀려 미끄러지지 않고, 뜬 발은 정해진 길로 돌아온다.
   * 빠를수록 두 발이 모두 뜨는 달리기로 이어지고, 몸은 가는 쪽으로 돌면서 가슴과 고개만 상대를 본다.
   */
  private run(f: Fighter, speed: number): void {
    const g = this.style.gait;
    const face = (f.facing / 1024) * TURN;
    const ahead = f.vx * Math.cos(face) + f.vz * Math.sin(face);
    const side = f.vx * Math.sin(face) - f.vz * Math.cos(face);
    const way = Math.atan2(side, ahead);
    const w = clamp((speed - 0.5) / 0.32, 0, 1);
    if (this.gaitIn === 0) this.walk = way > 0 ? 0.5 : 0;
    this.gaitIn = Math.min(1, this.gaitIn + 0.1);
    this.moving = true;
    // 뛸 때는 온몸을 돌리고, 걸을 때는 상대를 본 채 그 방향으로 발을 옮긴다.
    const turn = wrap(way * w - this.heading);
    this.heading = wrap(this.heading + clamp(turn * 0.24, -0.3, 0.3));
    const rest = wrap(way - this.heading);
    const [dx, dz] = [Math.sin(rest), Math.cos(rest)];

    const metres = (Math.hypot(f.vx, f.vz) * 60) / M / this.model.scale;
    const ground = 0.6 - 0.3 * w;
    const length = (0.84 + 0.18 * w) * g.stride * (0.75 + 0.25 * Math.abs(dz));
    this.walk = (this.walk + (Math.min(metres, 8.6) * ground * g.pace) / length / 60) % 1;
    const p = this.walk;

    for (const leg of this.legs) {
      const u = (p + (leg.side === 'L' ? 0 : 0.5)) % 1;
      let z: number; let y: number; let pitch: number;
      const front = 0.5 - 0.08 * w;
      if (u < ground) {
        const q = u / ground;
        z = front - q;
        // 뒤꿈치부터 딛고, 끝에는 발끝으로 민다.
        const push = clamp((q - 0.55) / 0.45, 0, 1) ** 1.6;
        pitch = q < 0.2 ? (-18 + 10 * w) * (1 - q / 0.2) : push * (42 + 16 * w);
        y = push * (0.1 + 0.03 * w);
      } else {
        const q = (u - ground) / (1 - ground);
        const mix = (k: 0 | 1 | 2) => along(WALK_SWING, q, k) * (1 - w) + along(RUN_SWING, q, k) * w;
        z = mix(0); y = Math.max(0, mix(1)); pitch = mix(2);
      }
      const hip = this.model.base[`leg${leg.side}`].x;
      const e = this.gaitIn;
      leg.at.lerp(this.v1.set(hip * (0.95 - 0.35 * w * Math.abs(dz)) + z * length * dx, y, z * length * dz), e);
      leg.pitch += (pitch * RAD * dz - leg.pitch) * e;
      leg.weight += (1 - leg.weight) * 0.4;
    }

    // s: 왼발이 앞이면 1, 뒤면 -1. 골반은 앞발을 따라가고 어깨와 팔은 반대로 돈다.
    const s = Math.cos((p + 0.02) * TURN);
    const c = Math.sin(p * TURN);
    const sway = Math.abs(dz);
    const r = 0.55 + 0.45 * w;
    const flow = g.flow * w;
    const swing = (g.swing * (0.62 + 0.38 * w) - 30 * flow) * sway;
    const elbow = g.elbow * (0.6 + 0.4 * w) - 30 * w + flow * 62;
    const arm = g.arm * (0.4 + 0.6 * w) + 34 * flow;
    const lean = (3 + 13 * w) * g.lean * (dz * 0.8 + 0.2);
    // 달리기는 딛는 동안 가라앉았다가 차고 오르며, 걷기는 딛은 다리 위를 넘을 때 가장 높다.
    const beat = Math.cos((p - ground / 2) * 2 * TURN);
    const y = -0.075 - 0.035 * w + (0.016 * (1 - w) - g.bounce * 0.75 * w) * beat;
    // 등지고 달아날 때는 고개를 억지로 돌리지 않는다.
    const look = -this.heading / RAD * (1 - clamp((Math.abs(this.heading) - 1.7) / 0.9, 0, 0.85));
    const [twist, glance] = [clamp(look * 0.5, -46, 46), clamp(look * 0.5, -56, 56)];
    this.toward({
      hips: [lean, -s * 9 * r * sway, -c * 4 * r - clamp(turn, -1, 1) * 9 * w],
      spine: [lean * 0.45, s * 11 * r * sway + twist * 0.45, c * 3 * r], chest: [lean * 0.35 + 2, s * 13 * r * sway + twist * 0.55, c * 2 * r],
      neck: [-lean * 0.7, -s * 7 * r * sway + glance * 0.45, 0], head: [-lean * 0.9, -s * 8 * r * sway + glance * 0.55, 0],
      armL: [arm + s * swing, 0, g.open + flow * 8], foreL: [elbow + s * 18 * r, 0, 0], handL: [(g.wrist?.[0] ?? -8) + s * 10, 0, 0],
      armR: [arm - s * swing, 0, -g.open - flow * 8], foreR: [elbow - s * 18 * r, 0, 0], handR: [(g.wrist?.[1] ?? -8) - s * 10, 0, 0],
      legL: [0, 0, 3], shinL: [20, 0, 0], legR: [0, 0, -3], shinR: [20, 0, 0],
      stepL: [this.legs[0].at.x, this.legs[0].at.z, this.legs[0].at.y], stepR: [this.legs[1].at.x, this.legs[1].at.z, this.legs[1].at.y],
      y: this.y, ...(g.gear ? { gear: g.gear } : {}),
    }, 0.4);
    this.y += (y - this.y) * 0.6;
  }

  /** 맞은 자리로 확 꺾였다가 반대로 살짝 되튕기고 자세를 되찾는다. */
  private stagger(f: Fighter, idle: PoseName): void {
    const pose = POSES[HURT[this.hurt]] as Pose;
    if (f.t < 3) {
      this.toward(pose, 0.8);
    } else if (f.t < 9) this.toward(pose, 0.3);
    else this.toward(f.stun - f.t < 8 ? POSES[idle] : POSES.dizzy, 0.1);
  }

  /** 전투 계산 한 프레임에 한 번 부른다. 히트스톱 동안에는 부르지 않아 자세가 멈춘다. */
  tick(f: Fighter, s: BattleState, side: number): void {
    this.grounded = f.y <= 0;
    this.clock++;
    this.air = f.y > 0;
    this.striking = null;
    const foe = s.fighters[1 - side]!;
    const gap = Math.hypot(foe.x - f.x, foe.z - f.z) / M;
    if (f.st !== 'air') this.somersault = 0;
    if (f.st !== 'attack' && f.st !== 'step') this.spin = Math.abs(this.spin) < 0.01 ? 0 : this.spin * 0.6;
    if (f.st === 'step' && f.t <= STEP_MOVE) {
      // 움직이는 쪽으로 몸을 눕힌다.
      const a = (f.facing / 512) * Math.PI;
      const n = Math.hypot(f.vx, f.vz) || 1;
      const ahead = (f.vx * Math.cos(a) + f.vz * Math.sin(a)) / n;
      const right = (f.vz * Math.cos(a) - f.vx * Math.sin(a)) / n;
      this.lean.x += (ahead * 0.35 - this.lean.x) * 0.5;
      this.lean.y += (right * 0.55 - this.lean.y) * 0.5;
      if (f.t <= 1) this.way = ahead < -0.55 ? 'back' : ahead > 0.55 ? 'front' : right > 0 ? 'right' : 'left';
    } else this.lean.multiplyScalar(0.72);
    const idle = this.style.idle;
    if (s.phase === 'over' && s.winner === side && (f.st === 'free' || f.st === 'air') && f.y === 0) {
      this.scene(this.style.win, s.phaseT);
      return this.apply();
    }
    switch (f.st) {
      case 'attack': this.attack(f.move, MOVES[f.move]!, f.t, gap); break;
      case 'dash': this.toward(POSES[f.t < 6 ? 'crouch' : 'dash'], f.t < 6 ? 0.45 : 0.6); break;
      case 'step': {
        // 뒤로는 백덤블링, 옆은 기체마다 재주넘기·회전·미끄러지기로 다르다.
        const p = Math.min(1, f.t / STEP_TIME);
        const back = this.way === 'back';
        const wheel = this.style.side === 'wheel' && (this.way === 'left' || this.way === 'right');
        const side = this.way === 'right' ? 1 : -1;
        if (back || wheel) {
          this.flipping = true;
          this.air = p < 0.85;
          this.lean.multiplyScalar(0);
          if (back) this.flip = -(1 - (1 - p) ** 1.5) * TURN;
          else this.roll = (1 - (1 - p) ** 1.5) * TURN * side;
          this.hop = Math.sin(p * Math.PI) * (back ? 0.55 : 0.2);
          this.toward(POSES[p > 0.85 ? idle : back ? (p < 0.5 ? 'arch' : 'tuck') : 'wheel'], 0.55);
        } else {
          if (this.way !== 'front' && this.style.side === 'spin') this.spin = (1 - (1 - p) ** 2) * TURN * -side;
          if (p >= 1) this.spin = 0;
          this.toward(POSES[f.t <= STEP_MOVE ? 'slip' : idle], f.t <= STEP_MOVE ? 0.55 : 0.2);
        }
        break;
      }
      case 'guard': this.toward(POSES.guard, 0.5); break;
      case 'charge': this.toward(POSES[this.style.charge], 0.22); this.y += Math.sin(this.clock * 1.4) * 0.004; break;
      case 'awaken': this.scene(this.style.awaken, f.t); break;
      case 'stun': this.stagger(f, idle); break;
      case 'break': this.toward(POSES[f.t < 14 ? 'hurtFace' : 'dizzy'], f.t < 14 ? 0.6 : 0.1); break;
      case 'launched':
        this.toward(POSES[this.hurt === 'gut' || this.hurt === 'crown' ? (f.t < 12 ? 'folded' : 'flung') : 'flung'], f.t < 3 ? 0.65 : 0.3);
        this.spin = Math.sin(this.clock * 0.2) * 0.5;
        this.flipping = true;
        this.flip += this.tumble;
        break;
      case 'down':
      case 'ko': this.toward(POSES.lying, 0.4); break;
      case 'getup': this.toward(f.t < 12 ? POSES.crouch : POSES[idle], 0.22); break;
      case 'rest': this.toward(POSES[f.y > 0 ? 'fall' : 'crouch'], 0.25); break;
      case 'air':
        if (this.somersault > 0) {
          this.somersault--;
          this.flipping = true;
          this.flip = (1 - this.somersault / SOMERSAULT) * TURN;
          this.toward(POSES[this.somersault > 4 ? 'tuck' : 'fall'], 0.4);
        } else this.toward(POSES[f.vy > 500 ? 'rise' : 'fall'], 0.28);
        break;
      default: {
        const speed = Math.hypot(f.vx, f.vz) / CHARACTERS[f.char]!.runSpeed;
        if (s.phase === 'intro') this.scene(this.style.intro, INTRO - s.phaseT);
        else if (speed > 0.12) this.run(f, speed);
        else {
          this.toward(POSES[idle], 0.16);
          // 숨쉬기: 무릎, 가슴, 팔이 조금씩 따로 움직인다.
          this.y += Math.sin(this.clock * 0.075) * 0.0026;
          this.current.get('chest')!.x += Math.sin(this.clock * 0.075) * 0.3;
          this.current.get('armL')!.x += Math.sin(this.clock * 0.075 - 0.8) * 0.35;
          this.current.get('armR')!.x += Math.sin(this.clock * 0.075 - 1.1) * 0.35;
        }
      }
    }
    if (!this.moving) this.gaitIn = 0;
    this.apply();
  }

  /** 필살기 컷신. t는 컷신 프레임. */
  tickCutscene(t: number, attacker: boolean, char: string): void {
    this.grounded = true;
    this.clock++;
    this.spin = 0;
    this.air = false;
    this.lean.set(0, 0);
    const u = ULT_POSES[char]!;
    // 피해가 들어가는 프레임에 때리는 자세가 맞아떨어지게 한다. 드문드문 치는 기체는 크게, 촘촘한 기체는 빠르게 친다.
    const beats = CHARACTERS[char]!.ultimate.beats;
    const done = beats.filter(([at]) => t >= at - 2).length;
    const beat = Math.max(0, done - 1);
    const since = done ? t - beats[beat]![0] + 2 : 99;
    const near = done < beats.length ? beats[done]![0] - t : 99;
    const inBeat = since < 9 || near > 14 ? 5 : 0;
    const count = done && since < Math.min(9, near + since - 4) ? beat : done;
    if (!attacker) {
      const cycle = (['hurtJawL', 'hurtGut', 'hurtJawR', 'hurtFace'] as const)[((beat % 4) + 4) % 4]!;
      this.toward(POSES[t > 316 ? 'flung' : t > 252 ? 'dizzy' : t > 160 ? cycle : 'hurtFace'], t > 316 ? 0.5 : t > 252 ? 0.12 : inBeat < 5 ? 0.6 : 0.3);
      if (t > 320) {
        this.flipping = true;
        this.flip -= 0.17;
      }
    } else if (t < 64) this.toward(POSES[this.style.idle], 0.2);
    else if (t < 150) this.scene(this.style.awaken, t < 104 ? 0 : t - 88);
    else if (t < 252) {
      const [wind, hit] = u.flurry[count % u.flurry.length]!;
      const pose = POSES[count === done || inBeat < 4 ? wind : hit] as Pose;
      this.toward(pose, 0.68);
      if (count !== done) this.touch(pose, STRIKE_GAP / M);
    } else if (t < 316) this.toward(POSES[u.wind], 0.1);
    else {
      this.toward(POSES[u.last], 0.7);
      if (t < 330) this.touch(POSES[u.last], STRIKE_GAP / M);
    }
    this.apply();
  }

  /** 대화 장면. t는 이 대사가 시작된 뒤 지난 프레임, away는 고개를 돌릴 쪽(카메라가 있는 쪽). */
  tickTalk(char: string, t: number, gesture: Gesture | '', speaking: boolean, fallen: boolean, away: number, heard: Gesture | '' = ''): void {
    this.grounded = true;
    this.clock++;
    this.air = false;
    this.lean.multiplyScalar(0.8);
    if (gesture === '등장' || gesture === '승리') {
      this.scene(gesture === '등장' ? this.style.intro : this.style.win, t);
      return this.apply();
    }
    this.spin = Math.abs(this.spin) < 0.01 ? 0 : this.spin * 0.6;
    const base = talkPose(char, this.style.idle, '', fallen, away);
    // 몸짓은 살짝 뒤로 뺐다가 → 빠르게 → 머물다가 천천히 푼다.
    const live = gesture !== '' && t < 170;
    if (live && t < 7) this.toward(base, 0.12);
    else this.toward(live ? talkPose(char, this.style.idle, gesture, fallen, away) : base, live ? (t < 30 ? 0.17 : 0.1) : 0.055);
    const c = (b: BoneName) => this.current.get(b)!;
    if (live && t < 7) { c('chest').x -= 0.9; c('armL').x += 1.6; }
    if (gesture === '고개' && t > 8 && t < 62) { const nod = Math.sin(((t - 8) / 27) * Math.PI) ** 2; c('head').x += nod * 2.6; c('neck').x += nod * 1.5; }
    // 숨쉬기와 말할 때의 끄덕임. 말하는 동안 머리, 가슴, 팔이 서로 다른 박자로 조금씩 움직인다.
    const s = this.clock;
    this.y += Math.sin(s * 0.06) * 0.0022;
    c('chest').x += Math.sin(s * 0.06) * 0.12;
    c('armL').x += Math.sin(s * 0.06 - 0.8) * 0.14;
    c('armR').x += Math.sin(s * 0.06 - 1.1) * 0.14;
    c('head').y += Math.sin(s * 0.021) * 0.14;
    // 듣는 쪽: 잠깐 뒤에 반응한다. 상대가 고개를 숙이거나 돌리면 살피듯 기울이고, 손짓하면 가슴을 젖히고, 그 밖에는 작게 끄덕인다.
    if (heard && t > 22 && t < 78) {
      const k = Math.sin(((t - 22) / 56) * Math.PI);
      if (heard === '숙임' || heard === '외면') { c('head').z += k * 0.9; c('neck').x += k * 0.6; c('chest').x += k * 0.4; }
      else if (heard === '가리킴' || heard === '주먹') { c('chest').x -= k * 0.8; c('head').x += k * 0.5; }
      else c('head').x += Math.sin(((t - 22) / 28) * Math.PI) ** 2 * 1.3;
    }
    if (speaking) {
      c('head').x += (Math.sin(s * 0.31) + Math.sin(s * 0.47)) * 0.24;
      c('head').z += Math.sin(s * 0.19) * 0.16;
      c('chest').y += Math.sin(s * 0.13) * 0.16;
      c('foreL').x += Math.sin(s * 0.23) * 0.5;
      c('handL').x += Math.sin(s * 0.29) * 0.7;
      c('foreR').x += Math.sin(s * 0.17 + 1) * 0.35;
    }
    this.apply();
  }

  tickAssist(a: AssistState): void {
    this.air = false;
    if (a.t < 8) this.toward(POSES.fall, 0.5);
    else this.attack(a.move, MOVES[a.move]!, a.t, 9);
    this.apply();
  }
}

const X = new THREE.Vector3(1, 0, 0);
const E = new THREE.Euler();
const Q1 = new THREE.Quaternion();
const Q2 = new THREE.Quaternion();
