import * as THREE from 'three';
import { ASSISTS } from '../data/assists';
import { CHARACTERS } from '../data/characters';
import { MOVES } from '../data/moves';
import type { Move } from '../data/types';
import type { AssistState, BattleState, Fighter } from '../sim/state';
import { BONES, type BoneName, type FighterModel } from './fighterModel';
import { MOVE_ANIMATIONS, type Pose, POSES, type PoseName, ULT_POSES } from './poses';

const RAD = Math.PI / 180;

/** 전투 상태를 보고 자세를 고른다. 정해진 자세 사이를 빠르기 다르게 이어 예비 동작·타격·여운을 만든다. */
export class Animator {
  private readonly current = new Map<BoneName, THREE.Vector3>(BONES.map((b) => [b, new THREE.Vector3()]));
  private y = 0;
  private spin = 0;
  private walk = 0;
  private clock = 0;

  constructor(readonly model: FighterModel, private readonly dance: boolean) {}

  private toward(pose: Pose, k: number): void {
    for (const b of BONES) {
      const t = pose[b];
      const c = this.current.get(b)!;
      c.x += ((t?.[0] ?? 0) - c.x) * k;
      c.y += ((t?.[1] ?? 0) - c.y) * k;
      c.z += ((t?.[2] ?? 0) - c.z) * k;
    }
    this.y += ((pose.y ?? 0) - this.y) * k;
  }

  private apply(): void {
    for (const b of BONES) {
      const c = this.current.get(b)!;
      this.model.bones[b].rotation.set(c.x * RAD, c.y * RAD, c.z * RAD);
    }
    const hips = this.model.bones.hips;
    hips.rotation.y += this.spin;
    hips.position.y = this.model.base.hips.y + this.y;
  }

  private attack(id: string, move: Move, t: number): void {
    const a = MOVE_ANIMATIONS[id];
    if (!a) return;
    const times = move.hits.length ? move.hits.map((h) => h.from) : [move.shots?.[0]?.at ?? 10];
    const first = times[0]!;
    const last = times[times.length - 1]!;
    const windEnd = Math.max(1, first - 3);
    if (t < windEnd) this.toward(POSES[a.wind], Math.min(0.75, 2.6 / windEnd));
    else if (t <= last + 7) {
      let i = 0;
      while (i < times.length - 1 && t >= times[i + 1]! - 3) i++;
      this.toward(POSES[a.hits[Math.min(i, a.hits.length - 1)]!], 0.62);
    } else this.toward(this.dance ? POSES.idleDance : POSES.idle, 0.13);
    if (a.spin) {
      const p = Math.min(1, Math.max(0, (t - windEnd) / Math.max(1, last + 4 - windEnd)));
      this.spin = p * a.spin * Math.PI * 2;
    }
  }

  private run(speed: number, sideways: number): void {
    // 발을 엇갈리며 상체를 앞으로 숙인다. 보폭은 속도에 비례한다.
    this.walk += 0.052 + speed * 0.115;
    const s = Math.sin(this.walk * Math.PI);
    const c = Math.cos(this.walk * Math.PI);
    const r = 0.35 + speed * 0.65;
    this.toward({
      hips: [8 + 20 * speed, s * 9 * r, -sideways * 12],
      spine: [6 + 8 * speed, -s * 18 * r, 0],
      head: [-10 - 16 * speed, s * 9 * r, 0],
      armL: [(this.dance ? 34 : 6) + s * 50 * r, 0, this.dance ? 26 : 14], foreL: [-52 - 34 * r, 0, 0],
      armR: [(this.dance ? 34 : 6) - s * 50 * r, 0, this.dance ? -26 : -14], foreR: [-52 - 34 * r, 0, 0],
      legL: [-14 - s * 56 * r, 0, 3], shinL: [30 + Math.max(0, c) * 78 * r, 0, 0], footL: [8 - s * 18, 0, 0],
      legR: [-14 + s * 56 * r, 0, -3], shinR: [30 + Math.max(0, -c) * 78 * r, 0, 0], footR: [8 + s * 18, 0, 0],
      y: -0.09 + Math.abs(c) * 0.06 * r,
    }, 0.42);
  }

  /** 전투 계산 한 프레임에 한 번 부른다. 히트스톱 동안에는 부르지 않아 자세가 멈춘다. */
  tick(f: Fighter, s: BattleState, side: number): void {
    this.clock++;
    if (f.st !== 'attack') this.spin *= 0.6;
    const idle: PoseName = this.dance ? 'idleDance' : 'idle';
    if (s.phase === 'over' && s.winner === side && (f.st === 'free' || f.st === 'air') && f.y === 0) {
      this.toward(POSES[this.dance ? 'winDance' : 'win'], 0.09);
      return this.apply();
    }
    switch (f.st) {
      case 'attack': this.attack(f.move, MOVES[f.move]!, f.t); break;
      case 'dash': this.toward(POSES[f.t < 6 ? 'crouch' : 'dash'], f.t < 6 ? 0.45 : 0.6); break;
      case 'guard': this.toward(POSES.guard, 0.5); break;
      case 'charge': this.toward(POSES.charge, 0.22); this.y += Math.sin(this.clock * 1.4) * 0.004; break;
      case 'awaken': this.toward(POSES[f.t < 16 ? 'crouch' : 'roar'], f.t < 16 ? 0.2 : 0.5); break;
      case 'stun': this.toward(POSES[f.comboHits % 2 ? 'stunA' : 'stunB'], f.t < 8 ? 0.7 : 0.1); break;
      case 'break': this.toward(POSES[f.t < 14 ? 'stunA' : 'dizzy'], f.t < 14 ? 0.6 : 0.1); break;
      case 'launched': this.toward(POSES.flung, 0.45); this.spin = Math.sin(this.clock * 0.2) * 0.5; break;
      case 'down':
      case 'ko': this.toward(POSES.lying, 0.4); break;
      case 'getup': this.toward(f.t < 12 ? POSES.crouch : POSES[idle], 0.22); break;
      case 'rest': this.toward(POSES[f.y > 0 ? 'fall' : 'crouch'], 0.25); break;
      case 'air': this.toward(POSES[f.vy > 500 ? 'rise' : 'fall'], 0.28); break;
      default: {
        const speed = Math.hypot(f.vx, f.vz) / CHARACTERS[f.char]!.runSpeed;
        if (speed > 0.12) this.run(Math.min(1.15, speed), 0);
        else {
          this.toward(POSES[s.phase === 'intro' && s.phaseT > 70 ? 'charge' : idle], 0.16);
          this.y += Math.sin(this.clock * 0.075) * 0.0022;
          this.current.get('spine')!.x += Math.sin(this.clock * 0.075) * 0.25;
        }
      }
    }
    this.apply();
  }

  /** 필살기 컷신. t는 컷신 프레임. */
  tickCutscene(t: number, attacker: boolean, char: string): void {
    this.clock++;
    this.spin = 0;
    const u = ULT_POSES[char]!;
    if (!attacker) {
      const beaten = t > 160;
      this.toward(POSES[t > 316 ? 'flung' : beaten && Math.floor(t / 9) % 2 ? 'stunB' : 'stunA'], beaten ? 0.55 : 0.3);
    } else if (t < 64) this.toward(POSES.idle, 0.2);
    else if (t < 150) this.toward(POSES[t < 104 ? 'crouch' : 'roar'], t < 104 ? 0.12 : 0.35);
    else if (t < 252) this.toward(POSES[u.flurry[Math.floor((t - 150) / 11) % u.flurry.length]!], 0.55);
    else if (t < 316) this.toward(POSES[u.wind], 0.1);
    else this.toward(POSES[u.last], 0.7);
    this.apply();
  }

  tickAssist(a: AssistState): void {
    if (a.t < 8) this.toward(POSES.fall, 0.5);
    else this.attack(a.id, ASSISTS[a.id]!.move, a.t);
    this.apply();
  }
}
