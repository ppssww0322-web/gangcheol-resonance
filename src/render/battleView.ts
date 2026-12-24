import * as THREE from 'three';
import { CHARACTERS } from '../data/characters';
import { M } from '../data/battle';
import { MOVES, PROJECTILES } from '../data/moves';
import type { Area, ProjectileKind } from '../data/types';
import type { BattleEvent, BattleState, Projectile } from '../sim/state';
import { Animator, SOMERSAULT } from './animator';
import { STAGES, type StageFeel, type StageId } from '../data/stages';
import { type Arena, createArena } from './arena';
import { createFighterModel, DETAIL, type FighterModel } from './fighterModel';
import { GroundBreak } from './ground';
import { Particles, SHAPE } from './particles';
import { createShot, type ShotModel } from './shots';
import { type Fx, ScreenFx, span, Stage } from './ultKit';
import { createShow, HIT, type Show } from './ultShow';

export type Quality = 'low' | 'mid' | 'high';
export interface ViewOptions { quality: Quality; calm: boolean }

/** 맞은 자리의 높이(가슴 1.1m 기준). 불꽃이 주먹과 발이 닿은 곳에서 튄다. */
const AREA_HEIGHT: Readonly<Record<Area, number>> = { face: 0.42, jawL: 0.42, jawR: 0.42, chin: 0.36, crown: 0.5, gut: -0.02, flankL: 0, flankR: 0, leg: -0.62 };
const PAPER = 0xf4f2e8;
const INK = 0x0b0e10;
const TAU = Math.PI * 2;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const smooth = (dt: number, speed: number) => 1 - Math.exp(-dt * speed);

interface Actor { model: FighterModel; animator: Animator; at: THREE.Vector3; from: THREE.Vector3; to: THREE.Vector3; yaw: number; toYaw: number; flash: number; glow: number; lift: number }
interface Ghost { group: THREE.SkinnedMesh; pose: FrozenSkeleton; material: THREE.MeshBasicMaterial; life: number }

/** 잔상용 뼈대: 찍은 순간의 자세로 굳어 있다. */
class FrozenSkeleton extends THREE.Skeleton {
  constructor(source: THREE.Skeleton) { super(source.bones, source.boneInverses); }
  capture(source: THREE.Skeleton): void {
    source.bones.forEach((b, i) => b.matrixWorld.toArray(this.boneMatrices!, i * 16));
    if (this.boneTexture) this.boneTexture.needsUpdate = true;
  }
  override update(): void { /* 굳은 자세를 지킨다 */ }
}
interface Chunk { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; w: number; life: number; size: number }

/** 전투 상태를 3D로 그린다. 전투 결과에는 아무 영향을 주지 않는다. */
export class BattleView {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(48, 1, 0.1, 160);
  private readonly arena: Arena;
  private readonly feel: StageFeel;
  private readonly sunFrom = new THREE.Vector3();
  private readonly particles = new Particles();
  private readonly actors: [Actor, Actor];
  private readonly assistModels = new Map<string, Actor>();
  private spikes: { mesh: THREE.Mesh; age: number; tall: number; wide: number }[] = [];
  private readonly spike = new THREE.ConeGeometry(1, 1, 5).translate(0, 0.5, 0);
  private readonly spikeInk = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  private readonly spikeLight = new THREE.MeshToonMaterial({ color: 0xbfeaf6, emissive: 0x2f7f9c, emissiveIntensity: 0.5 });
  private readonly shots = new Map<number, ShotModel>();
  private readonly shields: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>[] = [];
  private readonly ghosts: Ghost[][] = [[], []];
  private readonly chunks: THREE.InstancedMesh;
  private chunkList: Chunk[] = [];
  private readonly ground: GroundBreak;
  private readonly sun = new THREE.DirectionalLight(0xfff4e6, 2.5);
  private state: BattleState;
  private time = 0;
  private shake = 0;
  private punch = 0;
  private dark = 0;
  private readonly shows: { stage: Stage; show: Show; sky: THREE.Color }[];
  private readonly screen = new ScreenFx();
  private sky: THREE.Color | undefined;
  /** 은월의 필살기에서 함께 치는 분신들. */
  private chorus = false;
  private readonly look = new THREE.Vector3(0, 1, 0);
  private readonly eye = new THREE.Vector3(0, 3, 9);
  private camYaw = 0;
  private cutCamera = -1;
  private cutFov = 48;
  private readonly tmp = new THREE.Vector3();
  private readonly tmp2 = new THREE.Vector3();
  private readonly back = new THREE.Vector3();

  constructor(private readonly renderer: THREE.WebGLRenderer, state: BattleState, private readonly human: number, private options: ViewOptions, stage: StageId) {
    this.state = state;
    this.feel = STAGES[stage].feel;
    this.ground = new GroundBreak(this.feel.slab);
    this.arena = createArena(renderer, stage, options.quality === 'low', options.calm);
    const [sunColor, sunPower, sunAt] = this.arena.look.sun;
    this.sun.color.set(sunColor);
    this.sun.intensity = sunPower;
    this.sunFrom.fromArray(sunAt).setLength(17);
    this.scene.add(this.arena.group, this.particles.mesh, this.arena.light, this.sun, this.sun.target);
    this.sun.shadow.mapSize.set(1024, 1024);
    const shadow = this.sun.shadow.camera;
    shadow.left = shadow.bottom = -9;
    shadow.right = shadow.top = 9;
    shadow.far = 40;
    this.sun.shadow.bias = -0.0015;
    this.sun.shadow.normalBias = 0.03;

    const same = state.fighters[0].char === state.fighters[1].char;
    this.actors = [this.createActor(state.fighters[0].char, false), this.createActor(state.fighters[1].char, same)];
    state.fighters.forEach((f, i) => {
      const a = this.actors[i]!;
      a.from.set(f.x / M, f.y / M, f.z / M);
      a.to.copy(a.from);
      a.at.copy(a.from);
      a.yaw = a.toYaw = this.yawOf(f.facing);
      this.placeActor(a);
      a.model.root.updateMatrixWorld(true);
      for (const r of a.model.ribbons) r.reset();
      this.shields.push(this.createShield(a.model.glowColor));
      this.ghosts[i] = this.createGhosts(a.model);
    });
    this.camYaw = (state.fighters[human]!.camYaw / 1024) * TAU;

    this.chunks = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1), new THREE.MeshToonMaterial({ color: this.feel.chunk }), 130);
    this.chunks.count = 0;
    this.chunks.frustumCulled = false;
    this.scene.add(this.chunks, this.ground.mesh);
    this.setOptions(options);
    const fx: Fx = {
      particles: this.particles,
      burst: (at, color, size, sparks) => this.burst(at, color, size, sparks, new THREE.Vector3()),
      quake: (at, size, color) => this.quake(at, size, color),
      spikes: (at, r) => this.erupt(at, 'spike', r, 0xffffff),
      bolt: (at, color) => this.erupt(at, 'bolt', 1, color),
      lava: (at, color) => this.erupt(at, 'lava', 1, color),
      kick: (shake, punch) => this.kick(shake, punch),
    };
    this.shows = state.fighters.map((f, i) => {
      const stage = new Stage(this.actors[i]!.model.glowColor.getHex(), fx, options.quality === 'low', options.calm);
      const show = createShow(f.char, stage, CHARACTERS[f.char]!.ultimate.beats);
      stage.group.visible = false;
      this.scene.add(stage.group);
      return { stage, show, sky: new THREE.Color(show.sky) };
    });
    this.scene.add(this.screen.group);
    // 처음 터질 때 끊기지 않도록 셰이더를 미리 준비한다.
    state.allies.forEach((pair, owner) => {
      for (const id of pair) this.assistActor(id, owner, 2).model.root.visible = false;
      const clones = Math.max(0, ...CHARACTERS[state.fighters[owner as 0 | 1].char]!.skills.map((m) => MOVES[m]!.clones?.length ?? 0));
      for (let n = 0; n < clones; n++) this.assistActor(state.fighters[owner as 0 | 1].char, owner, n < 2 ? n : n + 1).model.root.visible = false;
    });
    renderer.compile(this.scene, this.camera);
  }

  setOptions(options: ViewOptions): void {
    this.options = options;
    const shadows = options.quality !== 'low';
    this.renderer.shadowMap.enabled = shadows;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.sun.castShadow = shadows;
  }

  private yawOf(angle: number): number { return Math.PI / 2 - (angle / 1024) * TAU; }

  private createActor(char: string, alternate: boolean): Actor {
    const model = createFighterModel(char, alternate, DETAIL[this.options.quality]);
    this.scene.add(model.root, ...model.ribbons.map((r) => r.mesh));
    return { model, animator: new Animator(model, char), at: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3(), yaw: 0, toYaw: 0, flash: 0, glow: 0, lift: 0 };
  }

  private assistActor(id: string, owner: number, slot: number): Actor {
    const key = `${id}${owner}${slot}`;
    let a = this.assistModels.get(key);
    if (!a) {
      // 분신은 주인과 같은 색, 상대편 지원 기체는 2P 색으로 나온다.
      a = this.createActor(id, owner === 1 && (slot === 2 || this.state.fighters[0].char === id));
      this.assistModels.set(key, a);
    }
    return a;
  }

  /** 가드할 때 몸을 감싸는 둥근 보호막. 가장자리만 빛나고 육각 무늬가 흐른다. */
  private createShield(color: THREE.Color) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1.18, 32, 20), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uColor: { value: color.clone() }, uPower: { value: 1 }, uHit: { value: 0 }, uTime: { value: 0 } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); vP = position; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform vec3 uColor; uniform float uPower, uHit, uTime; varying vec3 vN, vV, vP;
        void main() {
          float rim = pow(1.0 - abs(dot(vN, vV)), 2.2);
          float bands = smoothstep(0.86, 0.95, abs(sin(vP.y * 9.0 + uTime * 3.0))) * 0.25;
          vec3 c = mix(vec3(1.0, 0.16, 0.12), uColor, smoothstep(0.1, 0.55, uPower));
          float a = rim * 0.85 + bands * 0.6 + 0.1 + uHit * 0.5;
          gl_FragColor = vec4(mix(c, vec3(1.0), uHit * 0.6 + rim * 0.25), clamp(a, 0.0, 0.92));
          #include <colorspace_fragment>
        }`,
    }));
    mesh.visible = false;
    mesh.renderOrder = 4;
    this.scene.add(mesh);
    return mesh;
  }

  private createGhosts(model: FighterModel): Ghost[] {
    return Array.from({ length: 4 }, () => {
      const material = new THREE.MeshBasicMaterial({ color: model.glowColor, transparent: true, depthWrite: false });
      const pose = new FrozenSkeleton(model.armor.skeleton);
      const group = new THREE.SkinnedMesh(model.outline.geometry, material);
      group.bindMode = THREE.DetachedBindMode;
      group.bind(pose, new THREE.Matrix4());
      group.frustumCulled = false;
      group.visible = false;
      this.scene.add(group);
      return { group, pose, material, life: 0 };
    });
  }

  private spawnGhost(side: number): void {
    const ghost = this.ghosts[side]!.reduce((a, b) => (a.life <= b.life ? a : b));
    const model = this.actors[side]!.model;
    model.root.updateMatrixWorld(true);
    ghost.pose.capture(model.armor.skeleton);
    ghost.group.visible = true;
    ghost.life = 1;
  }

  /** 전투 계산이 한 프레임 진행될 때마다 부른다. */
  onStep(prev: BattleState, next: BattleState): void {
    this.state = next;
    const frozen = prev.hitstop > 0 && next.hitstop < prev.hitstop && !next.cut;
    next.fighters.forEach((f, i) => {
      const a = this.actors[i]!;
      a.from.copy(a.to);
      a.to.set(f.x / M, f.y / M, f.z / M);
      if (a.from.distanceToSquared(a.to) > 1.4) a.from.copy(a.to);
      a.toYaw = this.yawOf(f.facing);
      if (next.cut) a.animator.tickCutscene(next.cut.t, next.cut.who === i, f.char);
      else if (!frozen) a.animator.tick(f, next, i);
      if ((f.st === 'dash' && f.t > 5 && f.t % 4 === 0) || (f.st === 'step' && f.t < 10 && f.t % 3 === 1)) this.spawnGhost(i);
      if (f.st === 'dash' && f.t > 5) this.trail(a);
      if (f.st === 'charge' && f.t > 8) this.chargeAura(a, f.t);
      if (f.st === 'free' && next.frame % 5 === 0 && Math.abs(f.vx) + Math.abs(f.vz) > 900) this.footLight(a);
      if (f.awaken > 0 && next.frame % 3 === 0) this.ember(a);
    });
    for (const s of next.assists) {
      const a = this.assistActor(s.id, s.owner, s.slot);
      if (s.t <= 1) {
        a.from.set(s.x / M, 0, s.z / M);
        a.to.copy(a.from);
        a.yaw = this.yawOf(s.facing);
      }
      a.from.copy(a.to);
      a.to.set(s.x / M, s.t < 8 ? (8 - s.t) * 0.35 : 0, s.z / M);
      a.toYaw = this.yawOf(s.facing);
      if (!frozen) a.animator.tickAssist(s);
      a.model.root.visible = true;
    }
    this.stepShow(next);
    for (const [key, a] of this.assistModels) {
      if (this.chorus) break;
      if (!a.model.root.visible || next.assists.some((s) => `${s.id}${s.owner}${s.slot}` === key)) continue;
      a.model.root.visible = false;
      this.smoke(a.to, 1);
    }
    for (const p of next.projectiles) {
      // 땅을 가르는 줄기: 지나간 자리마다 바위가 솟고 틈에서 빛이 샌다.
      const kind = PROJECTILES[p.kind]!;
      if (!kind.ground || next.hitstop > 0) continue;
      if (kind.arm) { this.omen(p, kind); continue; }
      if (kind.look) continue;
      if (p.t % 2) continue;
      const at = new THREE.Vector3(p.x / M, 0, p.z / M);
      const color = this.actors[p.owner as 0 | 1].model.glowColor.getHex();
      this.ground.fissure(at.x, at.z, (p.yaw / 1024) * TAU, 1);
      this.particles.add({ at: { x: at.x, y: 0.03, z: at.z }, shape: SHAPE.crack, color: INK, life: 1.6, size: 0.9, flat: true, alpha: 0.9 });
      this.particles.add({ at: { x: at.x, y: 0.05, z: at.z }, shape: SHAPE.glow, color, life: 0.45, size: 0.9, flat: true, add: 0.8 });
      this.dust(at, 2, 0.8);
      this.debris(at, 2, 3.4);
      this.kick(0.07);
    }
    for (const e of next.events) this.onEvent(e, next);
  }

  /** 필살기 무대를 한 프레임 진행한다. 컷신이 끝나거나 건너뛰면 바로 치운다. */
  private stepShow(s: BattleState): void {
    const cut = s.cut;
    this.shows.forEach(({ stage }, i) => { if (stage.group.visible && cut?.who !== i) stage.group.visible = false; });
    this.chorus = cut !== null && s.fighters[cut.who as 0 | 1].char === 'eunwol' && cut.t >= 150 && cut.t < 252;
    if (!cut) {
      this.screen.set(0, 0, false, 0);
      for (const a of this.actors) a.lift = 0;
      return;
    }
    const { stage, show, sky } = this.shows[cut.who]!;
    const me = this.actors[cut.who as 0 | 1];
    const t = cut.t;
    this.sky = sky;
    stage.group.visible = t >= 64;
    stage.group.position.copy(me.to);
    stage.group.rotation.y = me.toYaw;
    stage.group.updateMatrixWorld(true);
    me.lift = show.lift?.(t, 0) ?? 0;
    this.actors[(1 - cut.who) as 0 | 1].lift = show.lift?.(t, 1) ?? 0;
    if (t >= 64) show.update(t);
    const calm = this.options.calm;
    const lines = t < 64 ? 0.25 + span(t, 20, 60) * 0.3 : t < 252 ? 0 : t < HIT ? span(t, 262, 312) : 1 - span(t, HIT + 4, HIT + 30);
    // 닿는 순간 세 프레임만 흑백을 뒤집고 하얗게 번쩍인다. 번쩍임 줄이기를 켜면 뒤집지 않는다.
    const flash = t < HIT + 3 || t > HIT + 14 ? 0 : (1 - span(t, HIT + 3, HIT + 14)) * (calm ? 0.25 : 0.95);
    this.screen.set(calm ? lines * 0.5 : lines, flash, !calm && t >= HIT && t < HIT + 3, Math.floor(t / 3));
    if (t > 290 && t < HIT) this.kick(span(t, 290, HIT) * 0.12);
    if (!this.chorus) return;
    // 화질 하에서는 분신을 하나만 세워 폰의 부담을 던다.
    (this.options.quality === 'low' ? [1] : [0, 1, 3]).forEach((slot, i) => {
      const a = this.assistActor('eunwol', cut.who, slot);
      const angle = me.toYaw + ((i + 1) * TAU) / 4;
      const v = this.actors[(1 - cut.who) as 0 | 1].to;
      a.to.set(v.x - Math.sin(angle) * 1.28, 0, v.z - Math.cos(angle) * 1.28);
      a.from.copy(a.to);
      a.toYaw = a.yaw = angle;
      if (!a.model.root.visible) this.smoke(a.to, 0.8);
      a.model.root.visible = true;
      a.animator.tickCutscene(Math.min(251, t + 3 + i * 3), true, 'eunwol');
    });
  }

  // ── 이펙트 ──
  private pos(e: BattleEvent, y = 0): THREE.Vector3 { return new THREE.Vector3(e.x / M, e.y / M + y, e.z / M); }

  private kick(shake: number, punch = 0): void {
    const k = this.options.calm ? 0.2 : 1;
    this.shake = Math.max(this.shake, shake * k);
    this.punch = Math.max(this.punch, punch * k);
  }

  private burst(at: THREE.Vector3, color: number, size: number, sparks: number, dir: THREE.Vector3): void {
    const calm = this.options.calm;
    this.particles.add({ at, shape: SHAPE.ink, color: INK, life: 0.2, size: size * 1.15, grow: 1.5, alpha: 0.8 });
    this.particles.add({ at, shape: SHAPE.burst, color, life: 0.13, size: size * 1.25, grow: 1.35, alpha: calm ? 0.55 : 1 });
    this.particles.add({ at, shape: SHAPE.glow, color, life: 0.2, size: size * 1.6, add: 0.9, alpha: calm ? 0.25 : 0.7 });
    for (let i = 0; i < sparks; i++) {
      const v = new THREE.Vector3(rand(-1, 1), rand(-0.4, 1.1), rand(-1, 1)).normalize().multiplyScalar(rand(3, 11) * (0.6 + size * 0.4)).addScaledVector(dir, rand(2, 8));
      this.particles.add({ at, shape: SHAPE.streak, color: i % 3 ? color : PAPER, life: rand(0.16, 0.42), size: rand(0.018, 0.04) * (0.7 + size * 0.4), stretch: rand(6, 13), v, drag: 4, gravity: 11, add: 0.35 });
    }
  }

  private smoke(at: THREE.Vector3, size: number): void {
    // 카메라 바로 앞에서 터지면 화면을 덮으므로 가까울수록 작게 그린다.
    size *= Math.max(0.3, Math.min(1, (at.distanceTo(this.eye) - 1.5) / 4));
    for (let i = 0; i < 9; i++) {
      this.particles.add({ at: { x: at.x + rand(-0.3, 0.3), y: at.y + rand(0.2, 1.7), z: at.z + rand(-0.3, 0.3) }, shape: SHAPE.ink, color: i % 3 ? INK : 0x55636a, life: rand(0.25, 0.5), size: rand(0.3, 0.6) * size, grow: 1.9, v: { x: rand(-2, 2), y: rand(0, 2), z: rand(-2, 2) }, drag: 4, alpha: 0.85 });
    }
  }

  private ring(at: THREE.Vector3, color: number, size: number, flat: boolean, life = 0.35): void {
    this.particles.add({ at, shape: SHAPE.ring, color, life, size: size * 0.25, grow: 4, flat, alpha: 0.95 });
  }

  private debris(at: THREE.Vector3, count: number, power: number): void {
    for (let i = 0; i < count; i++) {
      if (this.chunkList.length >= 130) this.chunkList.shift();
      this.chunkList.push({ x: at.x + rand(-0.4, 0.4), y: at.y + 0.1, z: at.z + rand(-0.4, 0.4), vx: rand(-1, 1) * power, vy: rand(0.6, 1.5) * power, vz: rand(-1, 1) * power, r: rand(0, 6), w: rand(-14, 14), life: rand(0.6, 1.1), size: rand(0.03, 0.08) * (power > 5 ? 2 : 1) });
    }
  }

  private dust(at: THREE.Vector3, count: number, size: number): void {
    for (let i = 0; i < count; i++) {
      const a = rand(0, TAU);
      const v = rand(1.5, 5.5) * size;
      this.particles.add({ at: { x: at.x + Math.cos(a) * 0.3, y: 0.15, z: at.z + Math.sin(a) * 0.3 }, shape: SHAPE.ink, color: this.feel.dust[i % 3 ? 0 : 1], life: rand(0.45, 0.95), size: rand(0.3, 0.6) * size, grow: 2.3, v: { x: Math.cos(a) * v, y: rand(0.8, 3.2) * size, z: Math.sin(a) * v }, drag: 3.5, alpha: 0.6 });
    }
  }

  /** 스테이지마다 다른 것이 튄다: 물방울, 불티, 눈, 꽃잎, 모래, 빛. */
  private splash(at: THREE.Vector3, size: number, detail: number): void {
    const f = this.feel.spray;
    const look = f.look;
    for (let i = 0; i < f.count * Math.min(size, 2) * detail; i++) {
      const a = rand(0, TAU);
      const v = rand(0.3, 1) * f.up * 0.62;
      this.particles.add({
        at: { x: at.x + Math.cos(a) * size * 0.4, y: 0.1, z: at.z + Math.sin(a) * size * 0.4 },
        shape: look === 'drop' || look === 'spark' ? SHAPE.streak : look === 'glow' ? SHAPE.glow : SHAPE.ink,
        color: f.colors[i % 2 as 0 | 1], life: f.life * rand(0.6, 1.1), size: f.size * rand(0.7, 1.4),
        ...(look === 'drop' || look === 'spark' ? { stretch: 7 } : {}),
        v: { x: Math.cos(a) * v, y: rand(0.45, 1) * f.up, z: Math.sin(a) * v }, gravity: f.fall, drag: look === 'flake' ? 1.4 : 0.6, add: look === 'flake' ? 0 : 0.8,
      });
    }
  }

  /** 바닥이 크게 부서진다: 구덩이 균열, 솟는 바위판, 돌 파편, 먼지 고리, 틈에서 새는 빛. */
  private quake(at: THREE.Vector3, size: number, color: number): void {
    const detail = this.options.quality === 'low' ? 0.55 : 1;
    const flat = { x: at.x, y: 0.025, z: at.z };
    this.ground.burst(at.x, at.z, size * 0.72, detail);
    this.particles.add({ at: flat, shape: SHAPE.crack, color: INK, life: 3.4, size: size * 1.7, flat: true, alpha: 0.95 });
    this.particles.add({ at: { ...flat, y: 0.04 }, shape: SHAPE.crack, color: INK, life: 3.4, size: size * 1.05, flat: true, alpha: 0.95 });
    this.particles.add({ at: { ...flat, y: 0.06 }, shape: SHAPE.glow, color, life: 0.7, size: size * 1.3, flat: true, add: 0.9, alpha: this.options.calm ? 0.35 : 0.9 });
    this.ring(new THREE.Vector3(at.x, 0.07, at.z), PAPER, size * 1.9, true, 0.42);
    // 아주 큰 폭발에서도 먼지가 두 기체를 가리지 않게 개수와 크기에 한도를 둔다.
    this.dust(at, Math.round(12 * Math.min(size, 1.9) * detail), 0.7 + Math.min(size, 1.9) * 0.2);
    this.debris(at, Math.round(13 * size * detail), 3.4 + size * 1.5);
    this.splash(at, size, detail);
    this.kick(0.12 + size * 0.11, size > 1.5 ? 1 : 0.5);
  }

  /** 바닥에서 터지는 기술의 예고: 자리와 남은 시간을 고리로 보여 주고, 기술마다 다른 낌새를 낸다. */
  private omen(p: Projectile, kind: ProjectileKind): void {
    const arm = kind.arm!;
    const r = kind.radius / M;
    const at = { x: p.x / M, y: 0.05, z: p.z / M };
    const color = this.actors[p.owner as 0 | 1].model.glowColor.getHex();
    const left = 1 - p.t / arm;
    const around = (d: number, y: number) => { const a = rand(0, TAU); return { x: at.x + Math.cos(a) * d, y, z: at.z + Math.sin(a) * d }; };
    if (p.t < arm) {
      if (p.t % 2 === 0) this.particles.add({ at, shape: SHAPE.ring, color: PAPER, life: 0.07, size: r, flat: true, alpha: 0.9 });
      if (p.t % 2 === 1) this.particles.add({ at, shape: SHAPE.ring, color, life: 0.07, size: r * (0.25 + left), flat: true, alpha: 0.9 });
      this.particles.add({ at, shape: SHAPE.glow, color, life: 0.08, size: r * (1.2 - left * 0.7), flat: true, add: 0.6, alpha: 0.45 });
    }
    if (kind.look === 'orb') {
      // 검은 구슬이 주변의 빛과 돌을 빨아들인다.
      const size = p.t < arm ? 0.35 + (1 - left) * 0.55 : 0;
      if (size) {
        const core = { x: at.x, y: 1.1, z: at.z };
        this.particles.add({ at: core, shape: SHAPE.glow, color, life: 0.06, size: size * 2.1, add: 0.8, alpha: 0.7 });
        this.particles.add({ at: core, shape: SHAPE.ink, color: INK, life: 0.06, size, alpha: 1 });
        this.particles.add({ at: core, shape: SHAPE.ring, color: PAPER, life: 0.06, size: size * 1.15, alpha: 0.9 });
        for (let i = 0; i < 2; i++) {
          const from = around(rand(1.5, 3.4), rand(0.1, 2.4));
          this.particles.add({ at: from, shape: SHAPE.streak, color: i ? color : INK, life: 0.24, size: 0.035, stretch: 9, v: { x: (core.x - from.x) * 4, y: (core.y - from.y) * 4, z: (core.z - from.z) * 4 }, add: i ? 0.5 : 0 });
        }
      }
    } else if (kind.look === 'spike') {
      if (p.t % 3 === 0 && p.t < arm) this.particles.add({ at: around(rand(0, r), 0.1), shape: SHAPE.streak, color, life: 0.35, size: 0.03, stretch: 7, v: { x: 0, y: rand(1, 3), z: 0 }, add: 0.4 });
    } else if (kind.look === 'bolt') {
      if (p.t % 4 === 0 && p.t < arm) this.particles.add({ at: around(rand(0, r), 0.3), shape: SHAPE.streak, color: PAPER, life: 0.12, size: 0.03, stretch: 10, v: { x: rand(-6, 6), y: rand(2, 7), z: rand(-6, 6) }, add: 0.7 });
    } else if (p.t % 2 === 0) this.particles.add({ at: around(rand(0, r * 0.8), 0.1), shape: SHAPE.ink, color, life: 0.4, size: rand(0.08, 0.2), v: { x: 0, y: rand(1.5, 4), z: 0 }, gravity: 6 });
  }

  /** 예고가 끝나고 터지는 순간의 모양. */
  private erupt(at: THREE.Vector3, look: ProjectileKind['look'], r: number, color: number): void {
    if (look === 'mine') {
      this.burst(new THREE.Vector3(at.x, 0.7, at.z), color, 1.5, 30, new THREE.Vector3(0, 0.6, 0));
      for (let i = 0; i < 12; i++) this.particles.add({ at: { x: at.x, y: 0.2, z: at.z }, shape: SHAPE.ink, color: i % 2 ? 0xb99a63 : 0x6d5a3a, life: rand(0.5, 0.9), size: rand(0.25, 0.5), grow: 2.2, v: { x: rand(-3, 3), y: rand(3, 9), z: rand(-3, 3) }, drag: 2, gravity: 8, alpha: 0.8 });
    }
    void r;
    if (look === 'spike') {
      for (let i = 0; i < 9; i++) {
        const a = (i / 8) * TAU;
        const d = i === 8 ? 0 : r * rand(0.35, 0.8);
        const tall = i === 8 ? 2.6 : rand(1, 1.9);
        const mesh = new THREE.Mesh(this.spike, this.spikeInk);
        const glow = new THREE.Mesh(this.spike, this.spikeLight);
        glow.scale.set(0.8, 0.96, 0.8);
        mesh.add(glow);
        mesh.position.set(at.x + Math.cos(a) * d, 0, at.z + Math.sin(a) * d);
        mesh.rotation.set(Math.sin(a) * d * 0.45, a, -Math.cos(a) * d * 0.45);
        this.scene.add(mesh);
        this.spikes.push({ mesh, age: 0, tall, wide: 0.2 + tall * 0.09 });
      }
    } else if (look === 'bolt') {
      // 하늘에서 바닥까지 꺾이며 떨어지는 번개
      let x = at.x + rand(-1, 1);
      let z = at.z + rand(-1, 1);
      for (let i = 12; i >= 0; i--) {
        const y = i * 0.62;
        const nx = i === 0 ? at.x : x + rand(-0.42, 0.42) + (at.x - x) * 0.25;
        const nz = i === 0 ? at.z : z + rand(-0.42, 0.42) + (at.z - z) * 0.25;
        for (let k = 0; k < 5; k++) {
          const q = { x: x + (nx - x) * (k / 5), y: y + 0.62 * (1 - k / 5), z: z + (nz - z) * (k / 5) };
          this.particles.add({ at: q, shape: SHAPE.glow, color, life: 0.2, size: 0.34, add: 0.8, alpha: this.options.calm ? 0.25 : 0.6 });
          this.particles.add({ at: q, shape: SHAPE.ink, color: 0xffffff, life: 0.16, size: 0.085, grow: 0.4, alpha: 1 });
        }
        x = nx; z = nz;
      }
    } else if (look === 'lava') {
      for (let i = 0; i < 26; i++) this.particles.add({ at: { x: at.x + rand(-r, r) * 0.5, y: 0.2, z: at.z + rand(-r, r) * 0.5 }, shape: i % 3 ? SHAPE.ink : SHAPE.streak, color: i % 4 ? color : 0xffe08a, life: rand(0.5, 0.95), size: i % 3 ? rand(0.1, 0.26) : 0.05, stretch: i % 3 ? 1 : 6, v: { x: rand(-2.4, 2.4), y: rand(5, 11), z: rand(-2.4, 2.4) }, gravity: 17, grow: 0.5, add: 0.25 });
    } else if (look === 'orb') {
      const core = new THREE.Vector3(at.x, 1.1, at.z);
      this.burst(core, color, 2, 44, new THREE.Vector3());
      for (let i = 0; i < 3; i++) this.ring(core, i % 2 ? color : PAPER, 2 + i * 1.2, false, 0.3 + i * 0.12);
    }
  }

  private updateSpikes(dt: number): void {
    for (const s of this.spikes) {
      s.age += dt;
      const up = Math.min(1, s.age / 0.07);
      const down = Math.max(0, 1 - Math.max(0, s.age - 0.55) / 0.22);
      s.mesh.scale.set(s.wide * (0.5 + down * 0.5), Math.max(0.01, s.tall * up * down), s.wide * (0.5 + down * 0.5));
      if (down > 0) continue;
      this.scene.remove(s.mesh);
      const at = s.mesh.position;
      this.debris(at, 2, 2.4);
    }
    this.spikes = this.spikes.filter((s) => s.age < 0.77);
  }

  private crack(at: THREE.Vector3, size: number): void {
    const p = { x: at.x, y: 0.02 + Math.random() * 0.01, z: at.z };
    this.particles.add({ at: p, shape: SHAPE.crack, color: INK, life: 3.2, size, flat: true, alpha: 0.9 });
    this.ring(new THREE.Vector3(at.x, 0.05, at.z), PAPER, size * 1.3, true, 0.4);
    for (let i = 0; i < 8; i++) {
      const a = rand(0, TAU);
      this.particles.add({ at: p, shape: SHAPE.ink, color: 0x8d9694, life: rand(0.4, 0.8), size: rand(0.25, 0.5) * size * 0.5, grow: 2.2, v: { x: Math.cos(a) * 4, y: rand(0.4, 1.6), z: Math.sin(a) * 4 }, drag: 4, alpha: 0.6 });
    }
    this.debris(at, Math.round(6 * size), 3.4);
  }

  private trail(a: Actor): void {
    const color = a.model.glowColor.getHex();
    const v = this.tmp.copy(a.to).sub(a.from).multiplyScalar(-12);
    for (let i = 0; i < 3; i++) {
      this.particles.add({ at: { x: a.to.x + rand(-0.35, 0.35), y: a.to.y + rand(0.1, 1.6), z: a.to.z + rand(-0.35, 0.35) }, shape: SHAPE.streak, color, life: 0.26, size: rand(0.02, 0.05), stretch: 22, v: { x: v.x, y: v.y, z: v.z }, add: 0.4 });
    }
    this.particles.add({ at: { x: a.to.x, y: a.to.y + 0.9, z: a.to.z }, shape: SHAPE.glow, color, life: 0.22, size: 0.75, grow: 0.3, add: 0.6, alpha: 0.6 });
  }

  private footLight(a: Actor): void {
    this.particles.add({ at: { x: a.to.x, y: 0.03, z: a.to.z }, shape: SHAPE.glow, color: a.model.glowColor.getHex(), life: 0.4, size: 0.34, grow: 0.4, flat: true, add: 0.3, alpha: 0.75 });
  }

  private ember(a: Actor): void {
    this.particles.add({ at: { x: a.to.x + rand(-0.4, 0.4), y: a.to.y + rand(0, 1.6), z: a.to.z + rand(-0.4, 0.4) }, shape: SHAPE.streak, color: a.model.glowColor.getHex(), life: 0.45, size: 0.028, stretch: 7, v: { x: 0, y: rand(1.5, 3.5), z: 0 }, add: 0.4 });
  }

  private chargeAura(a: Actor, t: number): void {
    const color = a.model.glowColor.getHex();
    const angle = t * 0.42;
    for (const o of [0, Math.PI]) {
      const r = 0.95 - ((t * 0.03) % 0.4);
      this.particles.add({ at: { x: a.to.x + Math.cos(angle + o) * r, y: 0.1 + ((t * 0.045) % 1.5), z: a.to.z + Math.sin(angle + o) * r }, shape: SHAPE.streak, color, life: 0.3, size: 0.045, stretch: 6, v: { x: -Math.sin(angle + o) * 4, y: 1.3, z: Math.cos(angle + o) * 4 }, add: 0.35 });
    }
    if (t % 3 === 0) this.particles.add({ at: { x: a.to.x + rand(-0.9, 0.9), y: 0.1, z: a.to.z + rand(-0.9, 0.9) }, shape: SHAPE.ink, color: 0x9aa5a2, life: 0.6, size: 0.12, v: { x: 0, y: rand(1, 2.6), z: 0 }, alpha: 0.5 });
    if (t % 16 === 0) this.ring(new THREE.Vector3(a.to.x, 0.05, a.to.z), color, 1.6, true, 0.45);
  }

  private onEvent(e: BattleEvent, s: BattleState): void {
    const actor = this.actors[e.who === 1 ? 1 : 0];
    const color = actor.model.glowColor.getHex();
    const dir = new THREE.Vector3(Math.cos((e.yaw / 1024) * TAU), 0, Math.sin((e.yaw / 1024) * TAU));
    switch (e.k) {
      case 'hit': {
        this.actors[1 - e.who]!.animator.hurt = e.by.split(':')[0] as Area;
        // 멀리 날아갈수록 빠르게 구른다.
        this.actors[1 - e.who]!.animator.tumble = e.id === 'blow' ? -0.2 : e.id === 'launch' ? -0.1 : 0;
        const heavy = e.n >= 9;
        const at = this.pos(e).addScaledVector(dir, -0.22).add(new THREE.Vector3(rand(-0.06, 0.06), AREA_HEIGHT[this.actors[1 - e.who]!.animator.hurt] + rand(-0.05, 0.05), rand(-0.06, 0.06)));
        const tip = this.actors[e.who === 1 ? 1 : 0].animator.striking;
        if (tip && s.fighters[e.who === 1 ? 1 : 0].st === 'attack') at.y = actor.model.bones[tip].getWorldPosition(new THREE.Vector3()).y;
        this.burst(at, color, heavy ? 0.7 : e.n >= 6 ? 0.4 : 0.26, heavy ? 26 : e.n >= 6 ? 14 : 9, dir);
        this.actors[1 - e.who]!.flash = heavy ? 0.7 : 0.22;
        if (e.by.startsWith('gut:ice') && s.fighters[1 - e.who]!.stun > 50) this.erupt(new THREE.Vector3(e.x / M, 0, e.z / M), 'spike', 0.75, color);
        if (heavy) {
          this.kick(0.16 + e.n * 0.009, 1);
          this.ring(at, PAPER, 1.1, false, 0.24);
          this.debris(at, 7, 3.6);
          if (e.id === 'slam' && !(s.fighters[e.who === 1 ? 1 : 0].st === 'attack')) this.crack(at, 1.3);
        } else this.kick(0.03 + e.n * 0.007, 0.15);
        break;
      }
      case 'guard': {
        if (e.id === 'counter') {
          // 반격 성공: 물결 고리가 크게 번지고 잠깐 화면이 다가간다.
          for (let i = 0; i < 3; i++) this.ring(this.pos(e), i % 2 ? PAPER : color, 1.4 + i * 0.9, false, 0.24 + i * 0.1);
          this.burst(this.pos(e), color, 0.9, 20, dir);
          this.kick(0.14, 1);
          break;
        }
        const at = this.pos(e).addScaledVector(dir, -0.9);
        this.shields[e.who]!.material.uniforms['uHit']!.value = 1;
        this.ring(at, color, 0.8, false, 0.22);
        for (let i = 0; i < 6; i++) this.particles.add({ at, shape: SHAPE.streak, color: PAPER, life: 0.2, size: 0.025, stretch: 7, v: { x: rand(-5, 5), y: rand(-2, 5), z: rand(-5, 5) }, drag: 4 });
        this.kick(0.04);
        break;
      }
      case 'break':
        this.burst(this.pos(e), 0xff2d22, 1.7, 30, dir);
        this.ring(this.pos(e), 0xff2d22, 2.6, false, 0.45);
        this.kick(0.3, 1);
        break;
      case 'wall': {
        const at = this.pos(e, 1).addScaledVector(dir, 0.5);
        for (let i = 0; i < 3; i++) this.ring(at, i ? this.arena.look.edge : PAPER, 1.6 + i * 1.1, false, 0.3 + i * 0.14);
        this.burst(at, this.arena.look.edge, 1.1, 16, dir.clone().negate());
        this.debris(at, 10, 4);
        this.kick(0.3, 0.7);
        break;
      }
      case 'land':
        if (e.n === 2) this.quake(this.pos(e), 1.3, color);
        else if (e.n === 1) { this.crack(this.pos(e), 0.8); this.kick(0.07); }
        else this.particles.add({ at: this.pos(e, 0.05), shape: SHAPE.ring, color: PAPER, life: 0.25, size: 0.3, grow: 3, flat: true, alpha: 0.5 });
        break;
      case 'dash':
        if (e.n) {
          // 방향 대시: 바닥을 차고 나간 자리에 먼지와 작은 고리
          this.ring(this.pos(e, 0.06), e.id === 'escape' ? PAPER : color, e.id === 'escape' ? 2.2 : 0.9, true, 0.22);
          this.smoke(this.pos(e), e.id === 'escape' ? 0.8 : 0.35);
          break;
        }
        this.ring(this.pos(e, 0.06), color, 1.6, true, 0.3);
        this.ring(this.pos(e, 0.9), color, 1.2, false, 0.25);
        break;
      case 'clash':
        this.burst(this.pos(e, 1), PAPER, 1.6, 36, dir.set(0, 0, 0));
        this.ring(this.pos(e, 1), PAPER, 3, false);
        this.kick(0.26, 1);
        break;
      case 'sub':
        this.smoke(this.pos(e), 1.1);
        if (e.n === 0) this.debris(this.pos(e, 0.8), 8, 2.6);
        else this.ring(this.pos(e, 0.9), color, 1.3, false, 0.25);
        break;
      case 'quake':
        this.quake(this.pos(e), e.n / 10, color);
        this.erupt(this.pos(e), PROJECTILES[e.id]?.look, (PROJECTILES[e.id]?.radius ?? 0) / M, color);
        break;
      case 'jump':
        if (e.n === 2) actor.animator.somersault = SOMERSAULT;
        this.ring(this.pos(e, e.n === 2 ? 0 : 0.05), e.n === 2 ? color : PAPER, 1, true, 0.25);
        break;
      case 'shot': this.particles.add({ at: this.pos(e, 1.2).addScaledVector(dir, 0.9), shape: SHAPE.burst, color, life: 0.1, size: e.n ? 0.8 : 0.35 }); break;
      case 'skill':
        this.ring(this.pos(e, 0.9), color, 1.9, false, 0.3);
        this.particles.add({ at: this.pos(e, 1), shape: SHAPE.glow, color, life: 0.35, size: 1.7, add: 0.8, alpha: this.options.calm ? 0.25 : 0.6 });
        this.kick(0.05);
        break;
      case 'awaken':
        for (let i = 0; i < 4; i++) this.ring(this.pos(e, 0.06 + i * 0.5), color, 2 + i, i % 2 === 0, 0.4 + i * 0.12);
        this.burst(this.pos(e, 1), color, 1.8, 40, dir.set(0, 0, 0));
        this.crack(this.pos(e), 2);
        this.kick(0.3, 1);
        break;
      case 'assist': this.smoke(this.pos(e), 0.9); break;
      case 'fizzle': this.particles.add({ at: this.pos(e), shape: SHAPE.ink, color: INK, life: 0.2, size: 0.3, grow: 1.6 }); break;
      case 'cutHit': {
        const last = e.n > 1000;
        const at = this.pos(e, rand(0.8, 1.5) + this.actors[1 - e.who]!.lift).addScaledVector(dir, -0.2);
        this.burst(at, color, last ? 2.4 : 0.42, last ? 60 : 14, dir);
        this.actors[1 - e.who]!.flash = 0.8;
        this.kick(last ? 0.8 : 0.14 + Math.min(0.2, e.n / 2500), last ? 1 : 0.4);
        if (last) {
          this.quake(this.pos(e), 4, color);
          // 바닥에 깔려 번지는 충격파. 나머지 큰 연출은 기체마다 ultShow.ts에 있다.
          for (let i = 0; i < 3; i++) this.ring(this.pos(e, 0.08 + i * 0.03), i % 2 ? color : PAPER, 4 + i * 2.6, true, 0.35 + i * 0.13);
          this.debris(this.pos(e), 24, 6);
        }
        break;
      }
      case 'ko': this.kick(0.35, 1); break;
      default: void s;
    }
  }

  // ── 매 화면 프레임 ──
  private showActor(a: Actor, on: boolean): void {
    a.model.root.visible = on;
    for (const r of a.model.ribbons) r.mesh.visible = on;
  }

  private placeActor(a: Actor): void {
    a.model.root.position.copy(a.at);
    a.model.root.position.y += a.lift;
    a.model.root.rotation.y = a.yaw;
  }

  render(alpha: number, dt: number): void {
    this.time += dt;
    for (const { stage } of this.shows) if (stage.group.visible) stage.tick(this.time);
    const s = this.state;
    const slow = s.slow > 0 ? 0.35 : 1;
    const stop = s.hitstop > 0 && !s.cut;
    const fxDt = dt * slow * (stop ? 0.35 : 1);

    const all: Actor[] = [...this.actors];
    for (const a of this.assistModels.values()) if (a.model.root.visible) all.push(a);
    for (const a of all) {
      a.at.lerpVectors(a.from, a.to, alpha);
      const turn = Math.atan2(Math.sin(a.toYaw - a.yaw), Math.cos(a.toYaw - a.yaw));
      a.yaw += turn * smooth(dt, 26);
      this.placeActor(a);
      a.flash = Math.max(0, a.flash - dt * 7);
    }
    s.fighters.forEach((f, i) => {
      const a = this.actors[i]!;
      // 히트스톱 동안 맞은 쪽이 부르르 떤다.
      if (stop && (f.st === 'stun' || f.st === 'launched' || f.st === 'break')) {
        const n = Math.min(1, s.hitstop / 10) * 0.07;
        a.model.root.position.x += Math.sin(this.time * 130) * n;
        a.model.root.position.z += Math.cos(this.time * 117) * n;
      }
      a.glow += ((f.awaken > 0 ? 1 : 0) - a.glow) * smooth(dt, 6);
      a.model.setAwaken(a.glow, this.time);
      a.model.setFlash(this.options.calm ? a.flash * 0.35 : a.flash);
      const shield = this.shields[i]!;
      shield.visible = f.st === 'guard' && !s.cut;
      if (shield.visible) {
        shield.position.set(a.at.x, a.at.y + 0.95, a.at.z);
        const u = shield.material.uniforms;
        u['uPower']!.value = f.guard / 1000;
        u['uHit']!.value *= 1 - smooth(dt, 10);
        u['uTime']!.value = this.time;
      }
      for (const g of this.ghosts[i]!) {
        if (g.life <= 0) continue;
        g.life -= dt * 4.2;
        g.material.opacity = Math.max(0, g.life) * 0.4;
        if (g.life <= 0) g.group.visible = false;
      }
    });
    for (const a of all) {
      this.back.set(-Math.sin(a.yaw), 0, -Math.cos(a.yaw));
      a.model.root.updateMatrixWorld(true);
      for (const r of a.model.ribbons) r.update(fxDt, this.back);
    }
    for (const a of this.assistModels.values()) for (const r of a.model.ribbons) r.mesh.visible = a.model.root.visible;
    this.syncShots(alpha, fxDt);
    this.updateChunks(fxDt);
    this.ground.update(fxDt);
    this.particles.update(fxDt);

    this.dark += ((s.cut && s.cut.t < 384 ? 1 : 0) - this.dark) * smooth(dt, s.cut ? 9 : 5);
    this.arena.setDark(this.dark, this.sky);
    this.arena.update(dt);
    this.moveCamera(dt);
    const mid = this.tmp.addVectors(this.actors[0].at, this.actors[1].at).multiplyScalar(0.5);
    this.sun.target.position.set(mid.x, 0, mid.z);
    this.sun.position.copy(this.sunFrom).add(this.sun.target.position);
    this.renderer.render(this.scene, this.camera);
  }

  private syncShots(alpha: number, dt: number): void {
    const live = new Set<number>();
    for (const p of this.state.projectiles) {
      live.add(p.id);
      const kind = PROJECTILES[p.kind]!;
      const color = this.actors[p.owner as 0 | 1].model.glowColor;
      let shot = this.shots.get(p.id);
      const r = kind.radius / M;
      const at = this.tmp.set(p.x / M, p.y / M, p.z / M);
      if (kind.ring) { this.shockRing(p, kind, color.getHex()); continue; }
      if (kind.arm || (kind.ground && !kind.look)) continue; // 바닥 예고와 갈라지는 땅은 따로 그린다.
      if (!shot) {
        shot = createShot(kind, r, color);
        shot.root.position.copy(at);
        this.scene.add(shot.root);
        this.shots.set(p.id, shot);
      }
      shot.root.position.lerp(at, Math.max(0.5, alpha));
      shot.root.rotation.y = this.yawOf(kind.orbit ? (p.yaw + 256) & 1023 : kind.back && p.t >= kind.back ? (p.yaw + 512) & 1023 : p.yaw);
      shot.update(p.t, this.time);
      if (dt > 0 && kind.look !== 'mine') this.wake(shot.root.position, kind, r, color.getHex());
    }
    this.updateSpikes(dt);
    for (const [id, shot] of this.shots) {
      if (live.has(id)) continue;
      this.scene.remove(shot.root);
      shot.dispose();
      this.shots.delete(id);
    }
  }

  /** 날아가는 것 뒤에 남는 자취. */
  private wake(at: THREE.Vector3, kind: ProjectileKind, r: number, color: number): void {
    const p = this.particles;
    const near = () => ({ x: at.x + rand(-r, r) * 0.7, y: at.y + rand(-r, r) * 0.7, z: at.z + rand(-r, r) * 0.7 });
    switch (kind.look) {
      case 'feather': case 'crescent': p.add({ at: near(), shape: SHAPE.ink, color: INK, life: 0.26, size: r * 0.4, grow: 0.3, alpha: 0.75 }); break;
      case 'flame': case 'slag': case 'foxfire': case 'hoop': case 'petal':
        p.add({ at: near(), shape: SHAPE.ink, color, life: 0.3, size: r * 0.42, grow: 0.2, v: { x: 0, y: 1.6, z: 0 }, alpha: 0.9 });
        if (!kind.small) p.add({ at, shape: SHAPE.glow, color, life: 0.2, size: r * 1.7, grow: 0.4, add: 0.6, alpha: 0.6 });
        break;
      case 'twister': {
        const a = rand(0, TAU);
        p.add({ at: { x: at.x + Math.cos(a) * r, y: at.y + rand(-1, 1.6), z: at.z + Math.sin(a) * r }, shape: SHAPE.streak, color: Math.random() < 0.5 ? color : PAPER, life: 0.3, size: 0.04, stretch: 10, v: { x: -Math.sin(a) * 9, y: 2, z: Math.cos(a) * 9 }, add: 0.3 });
        if (Math.random() < 0.4) this.dust(at, 1, 0.6);
        break;
      }
      case 'tide':
        for (let i = 0; i < 3; i++) p.add({ at: { x: at.x + rand(-2.6, 2.6), y: rand(0.1, 1.8), z: at.z + rand(-2.6, 2.6) }, shape: SHAPE.ink, color: i ? PAPER : color, life: 0.45, size: rand(0.08, 0.24), v: { x: 0, y: rand(1, 4), z: 0 }, gravity: 10, alpha: 0.85 });
        this.kick(0.05);
        break;
      case 'arc': case 'dark': p.add({ at: near(), shape: SHAPE.streak, color, life: 0.2, size: 0.03, stretch: 8, v: { x: rand(-3, 3), y: rand(-3, 3), z: rand(-3, 3) }, add: 0.4 }); break;
      default: p.add({ at, shape: SHAPE.glow, color, life: 0.16, size: r * 1.3, grow: 0.3, add: 0.45, alpha: 0.6 });
    }
  }

  /** 천둥 파문: 바닥을 따라 번지는 번개 고리. */
  private shockRing(p: Projectile, kind: ProjectileKind, color: number): void {
    const size = (p.t * kind.speed) / M;
    const n = Math.round((this.options.quality === 'low' ? 10 : 20) + size * 2);
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU);
      const d = size + rand(-0.25, 0.25);
      this.particles.add({ at: { x: p.x / M + Math.cos(a) * d, y: rand(0.05, 0.75), z: p.z / M + Math.sin(a) * d }, shape: SHAPE.streak, color: i % 3 ? color : PAPER, life: 0.11, size: 0.045, stretch: rand(5, 11), v: { x: -Math.sin(a) * 5 + rand(-3, 3), y: rand(-1, 7), z: Math.cos(a) * 5 + rand(-3, 3) }, add: 0.5 });
    }
    this.particles.add({ at: { x: p.x / M, y: 0.06, z: p.z / M }, shape: SHAPE.ring, color, life: 0.09, size: size * 1.08, flat: true, add: 0.5 });
  }

  private updateChunks(dt: number): void {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    let n = 0;
    this.chunkList = this.chunkList.filter((c) => {
      c.life -= dt;
      if (c.life <= 0) return false;
      c.vy -= 15 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      if (c.y < 0.03) { c.y = 0.03; c.vy *= -0.4; c.vx *= 0.7; c.vz *= 0.7; }
      c.r += c.w * dt;
      m.compose(this.tmp.set(c.x, c.y, c.z), q.setFromEuler(e.set(c.r, c.r * 0.7, 0)), this.tmp2.setScalar(c.size * Math.min(1, c.life * 4)));
      this.chunks.setMatrixAt(n++, m);
      return true;
    });
    this.chunks.count = n;
    this.chunks.instanceMatrix.needsUpdate = true;
  }

  private moveCamera(dt: number): void {
    const s = this.state;
    let snap = false;
    let fov = 48;
    if (s.cut) {
      snap = this.cutsceneCamera(s.cut.who, s.cut.t);
      fov = this.cutFov;
    }
    else {
      if (this.cutCamera !== -1) {
        this.cutCamera = -1;
        snap = true;
        for (const a of this.actors) this.showActor(a, true);
      }
      const me = this.actors[this.human as 0 | 1].at;
      const foe = this.actors[(1 - this.human) as 0 | 1].at;
      const want = (s.fighters[this.human]!.camYaw / 1024) * TAU;
      this.camYaw += Math.atan2(Math.sin(want - this.camYaw), Math.cos(want - this.camYaw)) * smooth(dt, 14);
      const gap = Math.hypot(foe.x - me.x, foe.z - me.z);
      // 공중제비로 뛰는 높이는 계산에 없고 그림에만 있으므로 여기서 더한다.
      const meY = me.y + this.actors[this.human as 0 | 1].animator.hop;
      const foeY = foe.y + this.actors[(1 - this.human) as 0 | 1].animator.hop;
      const lift = Math.max(meY, foeY);
      const stepping = s.fighters[this.human]!.st === 'step';
      const near = Math.max(0, 1 - Math.max(0, gap - 1.2) / 8);
      // 내 로봇의 등 뒤. 가까울수록 옆으로 비켜서 두 기체가 겹치지 않게 한다.
      const swing = this.camYaw + Math.PI - (0.24 + near * 0.5);
      const distance = 3.7 + gap * 0.1 + near * 0.5 + lift * 0.95 + (stepping ? 1.3 : 0) + Math.max(0, this.actors[this.human as 0 | 1].model.scale - 1) * 4;
      const tx = me.x + (foe.x - me.x) * (0.28 + near * 0.2);
      const tz = me.z + (foe.z - me.z) * (0.28 + near * 0.2);
      const eyeX = me.x + (foe.x - me.x) * near * 0.4 + Math.cos(swing) * distance;
      const eyeZ = me.z + (foe.z - me.z) * near * 0.4 + Math.sin(swing) * distance;
      const eyeY = 1.75 + gap * 0.055 + meY * 0.5 + (lift - meY) * 0.12;
      const lookY = 1.02 + (lift + Math.min(meY, foeY)) * 0.5 + lift * 0.3;
      const intro = s.phase === 'intro' ? s.phaseT / 130 : 0;
      if (intro > 0) {
        // 시작 연출: 두 기체 사이를 돌아 등 뒤로 들어온다.
        const a = this.camYaw + Math.PI - 0.4 + intro * intro * 2.2;
        const d = distance + intro * 3;
        this.tmp.set(tx + Math.cos(a) * d, eyeY + intro * 1.2, tz + Math.sin(a) * d);
      } else if (s.phase === 'over' && s.winner < 2 && s.slow === 0) {
        const w = this.actors[s.winner as 0 | 1];
        const a = w.yaw;
        this.tmp.set(w.at.x + Math.sin(a - 0.45) * 3.3, 1.25, w.at.z + Math.cos(a - 0.45) * 3.3);
        // 왼쪽 결과 창에 가리지 않도록 승자를 화면 오른쪽에 둔다.
        this.tmp2.set(w.at.x + Math.sin(a - 0.45 - Math.PI / 2) * 0.8, 1.15, w.at.z + Math.cos(a - 0.45 - Math.PI / 2) * 0.8);
        this.eye.lerp(this.tmp, smooth(dt, 3));
        this.look.lerp(this.tmp2, smooth(dt, 4));
        this.finishCamera(dt, 44);
        return;
      } else this.tmp.set(eyeX, eyeY, eyeZ);
      this.tmp2.set(tx, lookY, tz);
      const k = snap ? 1 : smooth(dt, stepping ? 20 : 11);
      this.eye.lerp(this.tmp, k);
      this.look.lerp(this.tmp2, k);
      const f = s.fighters[this.human]!;
      if (f.st === 'dash' && f.t > 5) fov = 58;
    }
    this.finishCamera(dt, fov);
  }

  /** 눈 클로즈업 다음부터는 기체마다 짜 둔 컷(ultShow.ts)을 따른다. 장면이 바뀌면 true. */
  private cutsceneCamera(who: number, t: number): boolean {
    const a = this.actors[who as 0 | 1];
    const v = this.actors[(1 - who) as 0 | 1];
    const eye = this.eye;
    const look = this.look;
    const h = a.model.scale;
    let shot = 0;
    if (t < 64) {
      const f = this.tmp.set(Math.sin(a.toYaw), 0, Math.cos(a.toYaw)).clone();
      const r = new THREE.Vector3(-f.z, 0, f.x);
      a.model.bones.head.getWorldPosition(look);
      look.y += 0.14 * h;
      eye.copy(look).addScaledVector(f, 0.95 - t * 0.0045).addScaledVector(r, 0.28 - t * 0.003);
      eye.y -= 0.03;
      this.cutFov = 48;
      this.showActor(v, false);
    } else {
      const { show, stage } = this.shows[who]!;
      while (shot < show.shots.length && show.shots[shot]![0] <= t) shot++;
      const [from, eye0, eye1, look0, look1, fov, both] = show.shots[shot - 1]!;
      const p = span(t, from, show.shots[shot]?.[0] ?? 400);
      const u = p * (2 - p);
      const mix = (o: THREE.Vector3, m: readonly number[], n: readonly number[]) => stage.group.localToWorld(o.set(m[0]! + (n[0]! - m[0]!) * u, m[1]! + (n[1]! - m[1]!) * u, m[2]! + (n[2]! - m[2]!) * u));
      mix(eye, eye0, eye1);
      mix(look, look0, look1);
      // 폰처럼 옆으로 아주 긴 화면은 그대로, 좁은 화면은 조금 넓게 본다.
      this.cutFov = this.camera.aspect < 1.5 ? fov + 6 : fov;
      this.showActor(v, both);
    }
    const changed = shot !== this.cutCamera;
    if (changed) this.camera.fov = this.cutFov;
    this.cutCamera = shot;
    return changed;
  }

  private finishCamera(dt: number, fov: number): void {
    const cam = this.camera;
    this.shake *= 1 - smooth(dt, 9);
    this.punch *= 1 - smooth(dt, 10);
    cam.position.copy(this.eye);
    this.arena.setNear(Math.min(...this.actors.map((a) => a.at.distanceTo(this.eye))) + 0.8);
    if (cam.position.y < 0.25) cam.position.y = 0.25;
    cam.lookAt(this.look);
    const n = this.shake;
    cam.position.x += Math.sin(this.time * 71) * n * 0.5;
    cam.position.y += Math.sin(this.time * 93 + 1) * n * 0.6;
    cam.rotateZ(Math.sin(this.time * 61) * n * 0.05);
    cam.fov += (fov - cam.fov) * smooth(dt, 9);
    const base = cam.fov;
    cam.fov = base - this.punch * 6;
    cam.updateProjectionMatrix();
    cam.fov = base;
  }

  resize(width: number, height: number): void {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  /** 콤보 숫자를 띄울 화면 위치(0~1). */
  screenOf(side: number): { x: number; y: number } {
    const a = this.actors[side as 0 | 1].at;
    this.tmp.set(a.x, a.y + 1.75, a.z).project(this.camera);
    return { x: this.tmp.x * 0.5 + 0.5, y: 0.5 - this.tmp.y * 0.5 };
  }

  dispose(): void {
    this.arena.dispose();
    for (const a of [...this.actors, ...this.assistModels.values()]) a.model.dispose();
    for (const m of this.shots.values()) m.dispose();
    for (const m of this.shields) { m.geometry.dispose(); m.material.dispose(); }
    for (const list of this.ghosts) for (const g of list) { g.pose.dispose(); g.material.dispose(); }
    this.particles.mesh.geometry.dispose();
    (this.particles.mesh.material as THREE.Material).dispose();
    this.chunks.dispose();
    this.ground.dispose();
    for (const { stage } of this.shows) stage.dispose();
    this.screen.dispose();
    this.chunks.geometry.dispose();
    (this.chunks.material as THREE.Material).dispose();
    this.sun.dispose();
  }
}

/** 체력바 옆 초상화. 실제 모델의 머리를 한 번 찍어 그림으로 쓴다. */
export function renderPortrait(renderer: THREE.WebGLRenderer, char: string, alternate: boolean): string {
  const size = 384;
  const model = createFighterModel(char, alternate);
  const scene = new THREE.Scene();
  scene.add(model.root, new THREE.HemisphereLight(0xdfeaf0, 0x6d7674, 1.5));
  const sun = new THREE.DirectionalLight(0xfff4e6, 2.5);
  sun.position.set(-3, 4, 4);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 10);
  const y = 1.68 * model.scale;
  camera.position.set(0.62, y + 0.06, 1.35);
  camera.lookAt(0, y, 0);
  const target = new THREE.WebGLRenderTarget(size, size, { samples: 4 });
  target.texture.colorSpace = THREE.SRGBColorSpace;
  const old = renderer.getClearAlpha();
  renderer.setClearAlpha(0);
  renderer.setRenderTarget(target);
  renderer.clear();
  renderer.render(scene, camera);
  const pixels = new Uint8Array(size * size * 4);
  renderer.readRenderTargetPixels(target, 0, 0, size, size, pixels);
  renderer.setRenderTarget(null);
  renderer.setClearAlpha(old);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(size, size);
  for (let row = 0; row < size; row++) image.data.set(pixels.subarray((size - 1 - row) * size * 4, (size - row) * size * 4), row * size * 4);
  context.putImageData(image, 0, 0);
  target.dispose();
  model.dispose();
  return canvas.toDataURL();
}
