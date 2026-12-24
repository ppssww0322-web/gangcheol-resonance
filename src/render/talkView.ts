import * as THREE from 'three';
import type { Line } from '../data/story';
import type { StageId } from '../data/stages';
import { Animator } from './animator';
import { type Arena, createArena } from './arena';
import type { ViewOptions } from './battleView';
import { createFighterModel, DETAIL, type FighterModel } from './fighterModel';

interface Cast { id: string; model: FighterModel; animator: Animator; at: THREE.Vector3; yaw: number; fallen: boolean }
/** 두 기체 사이의 절반(m). */
const HALF = 1.3;
const TICK = 1 / 60;
const smooth = (dt: number, speed: number) => 1 - Math.exp(-dt * speed);

/** 대화 장면. 두 기체가 마주 보고, 말하는 쪽을 카메라가 비춘다. 왼쪽이 주인공이다. */
export class TalkView {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(32, 1, 0.05, 160);
  private readonly arena: Arena;
  private readonly sun = new THREE.DirectionalLight();
  private readonly cast: Cast[];
  private readonly eye = new THREE.Vector3();
  private readonly look = new THREE.Vector3();
  private readonly drift = new THREE.Vector3();
  private readonly back = new THREE.Vector3();
  private line: Line = { who: '', gesture: '', text: '' };
  private count = -1;
  private age = 0;
  private ticks = 0;
  private pool = 0;
  private time = 0;
  private fov = 32;

  constructor(private readonly renderer: THREE.WebGLRenderer, stage: StageId, ids: readonly string[], options: ViewOptions, fallen: string | null) {
    this.arena = createArena(renderer, stage, options.quality === 'low', options.calm);
    const [color, power, from] = this.arena.look.sun;
    this.sun.color.set(color);
    this.sun.intensity = power;
    this.sun.position.fromArray(from).setLength(17);
    this.sun.shadow.mapSize.set(1024, 1024);
    const shadow = this.sun.shadow.camera;
    shadow.left = shadow.bottom = -5;
    shadow.right = shadow.top = 5;
    shadow.far = 40;
    this.sun.shadow.bias = -0.0015;
    this.sun.shadow.normalBias = 0.03;
    renderer.shadowMap.enabled = this.sun.castShadow = options.quality !== 'low';
    renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene.add(this.arena.group, this.arena.light, this.sun, this.sun.target);
    // 카메라는 늘 -x 쪽에서 +x(스테이지의 주된 풍경)를 본다. 그래서 화면 왼쪽이 -z다.
    this.cast = ids.map((id, i) => {
      const model = createFighterModel(id, false, DETAIL[options.quality]);
      const side = ids.length === 1 ? 0 : i === 0 ? -1 : 1;
      const c: Cast = { id, model, animator: new Animator(model, id), at: new THREE.Vector3(0, 0, side * HALF * (0.6 + model.scale * 0.4)), yaw: side === 0 ? -Math.PI / 2 + 0.35 : side < 0 ? -0.22 : Math.PI + 0.22, fallen: id === fallen };
      model.root.position.copy(c.at);
      model.root.rotation.y = c.yaw;
      this.scene.add(model.root, ...model.ribbons.map((r) => r.mesh));
      for (let n = 0; n < 40; n++) c.animator.tickTalk(id, 99, '', false, c.fallen, side || 1);
      model.root.updateMatrixWorld(true);
      for (const r of model.ribbons) r.reset();
      return c;
    });
    this.arena.setNear(0.5);
    renderer.compile(this.scene, this.camera);
  }

  /** 다음 대사로 넘어갈 때. 카메라가 바뀐다. */
  say(line: Line): void {
    this.line = line;
    this.count++;
    this.age = 0;
    this.ticks = 0;
    this.frameShot();
  }

  private frameShot(): void {
    const { eye, look, drift, count } = this;
    const speaker = this.cast.find((c) => c.id === this.line.who);
    const solo = this.cast.length === 1;
    const big = this.line.gesture === '등장' || this.line.gesture === '승리';
    if (!speaker) {
      // 해설: 풍경과 함께 넓게. 번갈아 낮은 곳과 높은 곳에서 본다.
      const high = count % 4 >= 2;
      const h = Math.max(...this.cast.map((c) => c.model.scale));
      const side = count % 2 ? 1.6 : -1.6;
      eye.set(solo ? -5.4 : -6.4, high ? 3.1 : 0.55, side);
      look.set(0, (high ? 0.95 : 1.5) * h, solo ? side * -0.35 : 0);
      drift.set(0.12, high ? -0.1 : 0.04, side * -0.12);
      this.fov = 40;
    } else {
      const other = this.cast.find((c) => c !== speaker);
      const h = speaker.model.scale;
      // 무릎을 꿇은 쪽은 머리가 낮다.
      const head = this.headOf(speaker);
      const fwd = new THREE.Vector3(Math.sin(speaker.yaw), 0, Math.cos(speaker.yaw));
      const cam = new THREE.Vector3(-1, 0, 0);
      const side = new THREE.Vector3(-fwd.z, 0, fwd.x);
      const p = speaker.at;
      if (count === 0 && !solo && !big) {
        eye.set(-6, 1.35, 0);
        look.set(0, 0.92, 0);
        drift.set(0.16, 0, 0);
        this.fov = 34;
      } else if (big) {
        // 크게 움직이는 동작: 온몸이 들어오게 낮은 곳에서.
        eye.copy(p).addScaledVector(cam, 4.6 * h).addScaledVector(fwd, solo ? 0 : 1.2);
        eye.y = 0.6;
        look.copy(p).setY(1.12 * h);
        drift.set(0.1, 0.04, 0.05);
        this.fov = 40;
      } else {
        const wide = this.line.gesture === '펼침' || this.line.gesture === '가리킴' || this.line.gesture === '팔짱';
        const kind = solo ? [0, 2, 3][count % 3]! : [1, 0, 2][count % 3]!;
        if (kind === 1 && other && !other.fallen && !speaker.fallen) {
          // 상대의 어깨 너머로.
          eye.copy(other.at).addScaledVector(fwd, 1.25).addScaledVector(cam, 0.72 * other.model.scale);
          eye.y = this.headOf(other).y + 0.12;
          look.copy(p).setY(head.y - 0.34 * h);
          drift.copy(cam).multiplyScalar(0.05);
          this.fov = 26;
        } else if (kind === 3) {
          eye.copy(p).addScaledVector(fwd, 1.4 * h).addScaledVector(side, 1.7 * h);
          eye.y = head.y + 0.1;
          look.copy(p).setY(head.y - 0.16 * h);
          drift.copy(side).multiplyScalar(-0.06);
          this.fov = 32;
        } else if (kind === 2) {
          // 낮은 곳에서 올려다보기.
          eye.copy(p).addScaledVector(fwd, (solo ? 2 : 1.1) * h).addScaledVector(cam, (solo ? 0.3 : 1.5) * h);
          eye.y = Math.max(0.3, head.y - 0.8 * h);
          look.copy(p).setY(head.y - 0.2 * h);
          drift.set(0, 0.03, 0);
          this.fov = 38;
        } else {
          eye.copy(p).addScaledVector(fwd, (solo ? 2.2 : 1.35) * h).addScaledVector(cam, (solo ? 0.2 : 1.6) * h);
          eye.y = head.y + 0.04;
          look.copy(p).setY(head.y - 0.16 * h);
          drift.copy(fwd).multiplyScalar(-0.05);
          this.fov = 32;
        }
        if (wide || speaker.fallen) this.fov += 7;
        // 이름표와 대사가 아래를 덮으므로 말하는 이를 가운데보다 살짝 보는 쪽 반대로 둔다.
        look.addScaledVector(fwd, 0.16 * h);
      }
    }
    if (this.camera.aspect < 1.5) this.fov += 5;
    this.camera.fov = this.fov;
    this.camera.updateProjectionMatrix();
  }

  private headOf(c: Cast): THREE.Vector3 { return c.model.bones.head.getWorldPosition(new THREE.Vector3()); }

  render(dt: number, speaking: boolean): void {
    this.time += dt;
    this.age += dt;
    this.pool = Math.min(this.pool + dt, 0.1);
    while (this.pool >= TICK) {
      this.pool -= TICK;
      this.ticks++;
      this.cast.forEach((c, i) => {
        const mine = c.id === this.line.who;
        c.animator.tickTalk(c.id, this.ticks, mine ? this.line.gesture : '', mine && speaking, c.fallen, i === 0 ? -1 : 1, !mine && this.line.who ? this.line.gesture || '고개' : '');
      });
    }
    for (const c of this.cast) {
      c.model.root.position.y = 0;
      c.model.setAwaken(0, this.time);
      c.model.root.updateMatrixWorld(true);
      this.back.set(-Math.sin(c.yaw), 0, -Math.cos(c.yaw));
      for (const r of c.model.ribbons) r.update(dt, this.back);
    }
    // 장면마다 처음엔 조금 빠르게, 그 뒤로는 아주 천천히 움직인다.
    const move = 1.6 * smooth(this.age, 1.4) + this.age * 0.22;
    this.camera.position.copy(this.eye).addScaledVector(this.drift, move);
    this.camera.lookAt(this.look);
    this.arena.update(dt);
    this.renderer.render(this.scene, this.camera);
  }

  resize(width: number, height: number): void {
    this.camera.aspect = width / height;
    if (this.count >= 0) this.frameShot();
    else this.camera.updateProjectionMatrix();
  }

  dispose(): void {
    this.arena.dispose();
    for (const c of this.cast) c.model.dispose();
    this.sun.dispose();
  }
}
