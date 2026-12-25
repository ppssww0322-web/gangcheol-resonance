import * as THREE from 'three';
import { INKS } from '../data/inks';
import type { Gesture } from '../data/story';
import { Animator } from './animator';
import { createFighterModel, DETAIL, type FighterModel } from './fighterModel';
import type { Quality } from './battleView';

const TICK = 1 / 60;
const FOV = 24;
const TAU = Math.PI * 2;
/** 가만히 있을 때 가끔 하는 몸짓. */
const IDLE: readonly Gesture[] = ['주먹', '팔짱', '펼침', '고개'];
/** 등장 동작을 보여 주는 길이(초). */
const ENTER = 1.9;

interface Side { id: string; model: FighterModel; animator: Animator; scene: THREE.Scene; age: number; ticks: number; from: number }
export interface Panel { left: number; width: number }

/** 붓으로 두 번 그은 자국. 고를 때마다 바깥에서 안쪽으로 다시 칠해진다. */
const brushShader = /* glsl */ `
  uniform float uAspect;
  uniform vec3 uColor[2]; uniform float uDraw[2]; uniform float uEdge[2];
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p) { return noise(p) * 0.5 + noise(p * 2.1 + 7.0) * 0.3 + noise(p * 4.3 + 3.0) * 0.2; }
  // 비스듬히 내려긋는 붓: x는 획의 폭, y는 획의 길이 방향.
  float stroke(vec2 p, float at, float wide, float seed, float draw) {
    p.x += (p.y - 0.5) * 0.24;
    float rough = (fbm(vec2(p.x * 3.0 + seed, p.y * 7.0)) - 0.5) * 0.11;
    float d = abs(p.x - at + rough) - wide;
    float body = 1.0 - smoothstep(-0.006, 0.006, d);
    // 붓털이 갈라진 자리. 획의 가장자리와 끝에서 심해진다.
    float hair = noise(vec2(p.x * 95.0 + seed * 9.0, p.y * 2.6 + seed));
    float dry = smoothstep(0.52, 0.0, -d / wide) * 0.75 + smoothstep(0.62, 1.05, 1.0 - p.y) * 0.75;
    body *= smoothstep(dry - 0.32, dry - 0.18, hair);
    float reach = 1.25 - draw * 1.6;
    return body * smoothstep(reach - 0.03, reach + 0.03, p.y + (hair - 0.5) * 0.16);
  }
  void main() {
    vec2 p = vec2(vUv.x * uAspect, vUv.y);
    vec3 c = vec3(0.838, 0.850, 0.829) - (fbm(p * 2.4) - 0.5) * 0.06;
    for (int i = 0; i < 2; i++) {
      if (uEdge[i] <= 0.0) continue;
      vec2 q = i == 0 ? p : vec2(uAspect - p.x, p.y);
      float w = uEdge[i], s = float(i) * 4.7 + 1.3;
      float ink = stroke(q, w * 0.98, w * 0.30, s + 2.0, clamp(uDraw[i] * 1.25 - 0.25, 0.0, 1.0));
      c = mix(c, vec3(0.085, 0.10, 0.11), ink * 0.94);
      float paint = stroke(q, w * 0.46, w * 0.52, s, uDraw[i]);
      float pool = 0.86 + 0.24 * fbm(q * vec2(5.0, 2.2) + s);
      c = mix(c, uColor[i] * pool, paint);
      // 튄 물방울
      vec2 g = q * 9.0 + s; vec2 cell = floor(g); float r = hash(cell);
      float dot_ = smoothstep(0.02, 0.0, length(fract(g) - 0.5 - (vec2(hash(cell + 3.1), hash(cell + 5.7)) - 0.5) * 0.6) - 0.16 * r * r);
      float near = smoothstep(w * 0.75, w * 1.1, q.x) * smoothstep(w * 1.75, w * 1.15, q.x);
      c = mix(c, uColor[i] * 0.9, dot_ * near * step(0.62, r) * step(0.6, uDraw[i]));
    }
    gl_FragColor = vec4(c, 1.0);
  }`;
const copyShader = /* glsl */ `
  uniform sampler2D uMap; varying vec2 vUv;
  void main() { gl_FragColor = vec4(pow(texture2D(uMap, vUv).rgb, vec3(2.2)), 1.0);
    #include <colorspace_fragment>
  }`;
const flatShader = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

/** 캐릭터 선택 화면. 고른 기체가 돌면서 나타나 포즈를 잡는다. 왼쪽이 내 기체, 오른쪽이 상대다. */
export class SelectView {
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 40);
  private readonly paper = new THREE.Scene();
  private readonly flat = new THREE.Camera();
  private readonly u = {
    uAspect: { value: 1 }, uDraw: { value: [0, 0] }, uEdge: { value: [0, 0] },
    uColor: { value: [new THREE.Color(), new THREE.Color()] },
  };
  private readonly quad: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  /** 붓자국은 그리는 값이 비싸서, 달라질 때만 그려 두고 평소에는 그 그림을 붙인다. */
  private readonly drawn = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  private readonly brush: THREE.ShaderMaterial;
  private readonly copy: THREE.ShaderMaterial;
  private painted = '';
  private readonly sides: (Side | null)[] = [null, null];
  private readonly back = new THREE.Vector3();
  private pool = 0;
  private width = 1;
  private height = 1;

  constructor(private readonly renderer: THREE.WebGLRenderer, private readonly options: { quality: Quality; calm: boolean }, private readonly panels: () => (Panel | null)[]) {
    const flat = { depthTest: false, depthWrite: false, vertexShader: flatShader };
    this.brush = new THREE.ShaderMaterial({ ...flat, uniforms: this.u, fragmentShader: brushShader });
    this.copy = new THREE.ShaderMaterial({ ...flat, uniforms: { uMap: { value: this.drawn.texture } }, fragmentShader: copyShader });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.copy);
    this.quad.frustumCulled = false;
    this.paper.add(this.quad);
  }

  /** 고른 기체를 세운다. 바뀐 쪽만 새로 나타난다. */
  set(ids: readonly string[]): void {
    while (this.sides.length > ids.length) { this.sides.pop()?.model.dispose(); this.u.uEdge.value[this.sides.length] = 0; }
    ids.forEach((id, i) => {
      const alternate = i === 1 && ids[0] === id;
      const key = `${id}${alternate}`;
      if (this.sides[i]?.id === key) return;
      this.sides[i]?.model.dispose();
      const model = createFighterModel(id, alternate, DETAIL[this.options.quality]);
      const animator = new Animator(model, id);
      const scene = new THREE.Scene();
      const sun = new THREE.DirectionalLight(0xfff4e6, 2.7);
      sun.position.set(i ? 3 : -3, 4, 4);
      scene.add(model.root, ...model.ribbons.map((r) => r.mesh), new THREE.HemisphereLight(0xe4eef2, 0x6d7674, 1.55), sun);
      // 처음부터 선 자세로 시작하게 몇 박자 먼저 돌린다.
      for (let n = 0; n < 30; n++) animator.tickTalk(id, 99, '', false, false, i ? 1 : -1);
      model.root.updateMatrixWorld(true);
      for (const r of model.ribbons) r.reset();
      this.sides[i] = { id: key, model, animator, scene, age: 0, ticks: 0, from: i ? -1 : 1 };
      this.u.uColor.value[i]!.set(INKS[id]!).convertLinearToSRGB();
      this.u.uDraw.value[i] = this.options.calm ? 1 : 0;
    });
  }

  /** 3D 화면이 끊겼다 돌아오면 그려 둔 붓자국도 사라지므로 다시 그린다. */
  refresh(): void { this.painted = ''; }

  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.u.uAspect.value = width / height;
    this.camera.aspect = width / height;
    const w = Math.min(1280, Math.round(width * Math.min(devicePixelRatio, 1.5)));
    this.drawn.setSize(w, Math.round((w * height) / width));
    this.painted = '';
  }

  render(dt: number): void {
    this.pool = Math.min(this.pool + dt, 0.1);
    let steps = 0;
    while (this.pool >= TICK) { this.pool -= TICK; steps++; }
    const { renderer, camera } = this;
    const panels = this.panels();
    this.sides.forEach((s, i) => {
      const p = panels[i];
      this.u.uEdge.value[i] = s && p ? (i ? this.width - p.left : p.left + p.width) / this.height : 0;
      this.u.uDraw.value[i] = Math.min(1, this.u.uDraw.value[i]! + dt * 2.4);
    });
    const auto = renderer.autoClear;
    renderer.shadowMap.enabled = false;
    const now = [...this.u.uDraw.value, ...this.u.uEdge.value, ...this.u.uColor.value.map((c) => c.getHex())].join();
    if (now !== this.painted) {
      this.painted = now;
      this.quad.material = this.brush;
      renderer.setRenderTarget(this.drawn);
      renderer.render(this.paper, this.flat);
      renderer.setRenderTarget(null);
      this.quad.material = this.copy;
    }
    renderer.render(this.paper, this.flat);
    renderer.autoClear = false;
    this.sides.forEach((s, i) => {
      const p = panels[i];
      if (!s || !p || p.width < 1) return;
      s.age += dt;
      for (let n = 0; n < steps; n++) this.tick(s, i);
      const { model } = s;
      // 나타날 때 한 바퀴 돌고, 그 뒤로는 천천히 좌우를 살핀다.
      const k = this.options.calm ? 1 : 1 - (1 - Math.min(1, s.age / 0.85)) ** 3;
      model.root.rotation.y = s.from * (0.42 + (k - 1) * TAU + Math.sin(s.age * 0.5) * 0.13);
      model.root.position.set(s.from * (1 - k) * -0.7, 0, 0);
      model.setAwaken(0, s.age);
      model.root.updateMatrixWorld(true);
      this.back.set(-Math.sin(model.root.rotation.y), 0, -Math.cos(model.root.rotation.y));
      for (const r of model.ribbons) r.update(dt, this.back);
      // 칸이 넓고 낮으면(폰) 허리 위를 크게, 길면(PC) 온몸을 보여 준다.
      const size = model.scale;
      const tall = Math.max(1.5 * size, Math.min(2.75 * size, (1.3 * size * this.height) / p.width));
      const top = 2.16 * size;
      const y = tall > 2.4 * size ? 1.0 * size : top - tall / 2;
      const far = tall / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
      camera.position.set(0, y - 0.12 * tall, far);
      camera.lookAt(0, y, 0);
      camera.setViewOffset(this.width, this.height, this.width / 2 - (p.left + p.width / 2), 0, this.width, this.height);
      renderer.clearDepth();
      renderer.render(s.scene, camera);
    });
    renderer.autoClear = auto;
  }

  private tick(s: Side, i: number): void {
    s.ticks++;
    const id = s.id.replace(/(true|false)$/, '');
    const enter = ENTER * 60;
    if (s.ticks < enter) return s.animator.tickTalk(id, s.ticks, '승리', false, false, i ? 1 : -1);
    // 8초마다 4초쯤 몸짓을 하나씩 한다.
    const t = (s.ticks - enter) % 480;
    const n = Math.floor((s.ticks - enter) / 480) + i;
    s.animator.tickTalk(id, t < 240 ? 999 : t - 240, t < 240 ? '' : IDLE[n % IDLE.length]!, false, false, i ? 1 : -1);
  }

  dispose(): void {
    for (const s of this.sides) s?.model.dispose();
    this.quad.geometry.dispose();
    this.brush.dispose();
    this.copy.dispose();
    this.drawn.dispose();
  }
}
