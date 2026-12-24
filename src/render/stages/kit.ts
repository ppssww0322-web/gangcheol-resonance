import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { armorMaterial } from '../materials';
import { mergeParts, type Placed } from '../parts';

/** 스테이지를 짓는 공용 도구. 스테이지는 보이기만 하고 전투에는 아무 영향을 주지 않는다. */
export type V3 = readonly [number, number, number];
export const TAU = Math.PI * 2;
export const RAD = Math.PI / 180;

export const NOISE = /* glsl */ `
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float hash3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
  float noise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(mix(hash3(i), hash3(i+vec3(1,0,0)), f.x), mix(hash3(i+vec3(0,1,0)), hash3(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(hash3(i+vec3(0,0,1)), hash3(i+vec3(1,0,1)), f.x), mix(hash3(i+vec3(0,1,1)), hash3(i+vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a*noise(p); p = p*2.03+17.1; a *= 0.5; } return s; }
  float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a*noise(p); p = p*2.03+17.1; a *= 0.5; } return s; }
  float line(float x, float w) { return 1.0 - smoothstep(w * 0.5, w, abs(x)); }`;

/** 하늘 그림의 세로 위치 → 올려다본 각도. 화면에 자주 보이는 지평선 가까이를 더 촘촘히 그린다. */
const elevation = (v: number) => (v < 0.7 ? -0.16 + (v / 0.7) * 0.62 : 0.46 + ((v - 0.7) / 0.3) * (Math.PI / 2 - 0.46));

export interface WeatherOptions {
  n: number;
  /** 뿌리는 범위의 반지름과 높이(m), 바닥 높이. */
  r: number; h: number; y?: number;
  /** 가운데 이 반지름 안에는 뿌리지 않는다. */
  hole?: number;
  /** 날아가는 속도(m/초)와 흔들림. */
  v: V3; sway?: number;
  size: readonly [number, number];
  /** 속도 방향으로 늘이는 배율. 1이면 둥글다. */
  stretch?: number;
  colors: readonly [number, number];
  shape: 'dot' | 'petal' | 'streak' | 'bubble';
  /** 1이면 빛처럼 더해지고 0이면 물감처럼 덮는다. */
  add?: number; alpha?: number;
}

export interface Prop { group: THREE.Group; base: THREE.Vector3 }

export class StageKit {
  readonly group = new THREE.Group();
  /** 장갑처럼 먹선이 있는 가까운 것 / 먹선 없는 먼 것 / 스스로 빛나는 것. */
  readonly solid: Placed[] = [];
  readonly far: Placed[] = [];
  readonly glow: Placed[] = [];
  readonly u = {
    uTime: { value: 0 }, uDark: { value: 0 }, uTint: { value: new THREE.Color(0) }, uFlash: { value: 0 },
    /** 카메라에서 이 거리보다 가까운 배경은 점점이 사라진다. 벽 쪽에서 싸워도 배경이 시야를 가리지 않는다. */
    uNear: { value: 0 },
    uHaze: { value: new THREE.Color(0) }, uHazeAt: { value: new THREE.Vector4(20, 80, -3, -12) },
  };
  private readonly windows: THREE.BufferGeometry[] = [];
  private readonly halos: { at: V3; size: number; color: number; beat: number }[] = [];
  private readonly moves: ((t: number, dt: number) => void)[] = [];
  private readonly trash: { dispose(): void }[] = [];
  private readonly toon: THREE.MeshToonMaterial;
  private readonly ink: THREE.ShaderMaterial;
  private readonly light: THREE.MeshBasicMaterial;
  /** 젖은 바닥이나 거울 바닥에 거꾸로 비칠 것들. */
  readonly mirrored: THREE.Mesh[] = [];
  private seed = 7;

  constructor(private readonly renderer: THREE.WebGLRenderer, readonly low: boolean, readonly calm: boolean) {
    this.toon = this.own(this.tone(armorMaterial(), true));
    this.light = this.own(this.tone(new THREE.MeshBasicMaterial({ vertexColors: true }), false));
    this.ink = this.own(new THREE.ShaderMaterial({
      side: THREE.BackSide, uniforms: this.u,
      vertexShader: `attribute vec3 aSmooth; varying vec3 vW; void main() {
        vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 p = projectionMatrix * viewMatrix * w;
        vec3 n = normalize(normalMatrix * aSmooth); vec2 d = normalize((projectionMatrix * vec4(n, 0.0)).xy + 1e-5);
        p.xy += d * 0.0034 * vec2(projectionMatrix[0][0] / projectionMatrix[1][1], 1.0) * min(p.w, 16.0); gl_Position = p; }`,
      fragmentShader: `varying vec3 vW; ${StageKit.TONE} void main() { gl_FragColor = vec4(tone(vec3(0.012, 0.015, 0.02), vW, 0.75), 1.0);
        #include <colorspace_fragment>
      }`,
    }));
  }

  /** 먼 것은 안개 색으로 흐려지고, 필살기 때는 어두워진다. */
  private static readonly TONE = `uniform float uDark, uFlash, uNear; uniform vec3 uTint, uHaze; uniform vec4 uHazeAt;
    vec3 tone(vec3 c, vec3 w, float amount) {
      if (w.y > 0.06 && length(w.xz) > 14.1) {
        float gone = (distance(w, cameraPosition) - uNear) / 1.6;
        if (gone < fract(52.9829 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711, 0.00584))))) discard;
      }
      float far = smoothstep(uHazeAt.x, uHazeAt.y, length(w.xz)) ; float deep = smoothstep(uHazeAt.z, uHazeAt.w, w.y);
      c = mix(c, uHaze, max(far, deep) * amount) * (1.0 + uFlash);
      return c * (1.0 - uDark * 0.94) + uTint * uDark * 1.5; }`;

  /** three의 재질에 붓 자국, 안개, 필살기 어둠을 더한다. */
  tone<T extends THREE.Material>(m: T, brush: boolean, haze = 1): T {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
        .replace('#include <project_vertex>', `#include <project_vertex>
          vec4 stageW = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            stageW = instanceMatrix * stageW;
          #endif
          vW = (modelMatrix * stageW).xyz;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; ${brush ? NOISE.replaceAll('hash', 'stageHash').replaceAll('noise(', 'stageNoise(') : ''} ${StageKit.TONE}`)
        .replace('#include <opaque_fragment>', `${brush ? 'outgoingLight *= 0.86 + 0.28 * stageNoise(vW * vec3(1.7, 0.45, 1.7)) * (0.55 + 0.9 * stageNoise(vW * vec3(7.0, 1.1, 7.0)));' : ''}
          outgoingLight = tone(outgoingLight, vW, ${haze.toFixed(2)});
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => `stage${brush}${haze}`;
    return m;
  }

  own<T extends { dispose(): void }>(o: T): T { this.trash.push(o); return o; }
  every(move: (t: number, dt: number) => void): void { this.moves.push(move); }
  /** 늘 같은 순서로 나오는 난수. 스테이지 모양이 판마다 같다. */
  rnd(a = 0, b = 1): number {
    this.seed = (Math.imul(this.seed, 1103515245) + 12345) & 0x7fffffff;
    return a + ((this.seed >>> 8) / 0x7fffff) * (b - a);
  }

  /** 경기장 둘레의 자리. deg 0은 시작할 때 상대가 서 있는 쪽. 부품의 +z가 가운데를 본다. */
  spot(deg: number, r: number, y = 0, turn = 0, tilt = 0, roll = 0, scale = 1): THREE.Matrix4 {
    const a = deg * RAD;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, Math.atan2(-Math.cos(a), -Math.sin(a)) + turn, roll, 'YXZ'));
    return new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), q, new THREE.Vector3(scale, scale, scale));
  }

  move(list: readonly Placed[], m: THREE.Matrix4): Placed[] { return list.map(({ geometry, color }) => ({ geometry: geometry.clone().applyMatrix4(m), color })); }

  /** 겉면에 창문이 줄지은 건물. jag가 크면 꼭대기가 부서져 있고, lit은 불 켜진 창의 비율. */
  building(m: THREE.Matrix4, w: number, d: number, h: number, color: number, jag = 0, lit = 0, base = -14): void {
    const n = jag > 0 ? 5 : 1;
    const top: number[][] = Array.from({ length: n + 1 }, () => Array.from({ length: n + 1 }, () => h - (jag > 0 ? this.rnd() ** 2 * jag : 0)));
    const pos: number[] = [];
    const win: number[] = [];
    const seed = this.rnd(1, 90);
    const p = (i: number, k: number) => [(i / n - 0.5) * w, top[i]![k]!, (k / n - 0.5) * d] as const;
    const quad = (list: readonly (readonly [number, number, number])[], uv: (v: readonly [number, number, number]) => [number, number]) => {
      for (const i of [0, 1, 2, 0, 2, 3]) { const v = list[i]!; pos.push(...v); win.push(...uv(v), seed + lit); }
    };
    for (let i = 0; i < n; i++) {
      for (const [k, s] of [[0, -1], [n, 1]] as const) {
        const a = p(i, k); const b = p(i + 1, k);
        const q = [[a[0], base, a[2]], [b[0], base, b[2]], b, a] as const;
        quad(s > 0 ? q : [q[1], q[0], q[3], q[2]], (v) => [v[0] + w / 2 + (s > 0 ? 40 : 0), v[1]]);
        const c = p(k, i); const e = p(k, i + 1);
        const r = [[e[0], base, e[2]], [c[0], base, c[2]], c, e] as const;
        quad(s > 0 ? r : [r[1], r[0], r[3], r[2]], (v) => [v[2] + d / 2 + (s > 0 ? 80 : 120), v[1]]);
      }
      for (let k = 0; k < n; k++) quad([p(i, k + 1), p(i + 1, k + 1), p(i + 1, k), p(i, k)], () => [-9, -9]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aWin', new THREE.Float32BufferAttribute(win, 3));
    const c = new THREE.Color(color);
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: pos.length }, (_, i) => c.toArray()[i % 3]!), 3));
    g.computeVertexNormals();
    this.windows.push(g.applyMatrix4(m));
  }

  /** 동그란 빛 번짐. beat를 주면 그 빠르기로 깜박인다. */
  halo(at: V3, size: number, color: number, beat = 0): void { this.halos.push({ at, size, color, beat }); }

  /** 지평선이 촘촘한 하늘. body는 vec3 d(보는 방향), float el(높이각), float az(방위각)를 받아 c를 정한다. */
  sky(body: string): void {
    const seg = 64;
    const g = new THREE.PlaneGeometry(1, 1, seg, 28);
    const pos = g.getAttribute('position');
    const uv = g.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) {
      const el = uv.getY(i) === 0 ? -1.2 : elevation(uv.getY(i));
      const az = uv.getX(i) * TAU;
      pos.setXYZ(i, Math.cos(az) * Math.cos(el) * 90, Math.sin(el) * 90 + 1.5, Math.sin(az) * Math.cos(el) * 90);
    }
    const map = this.bake(`${NOISE}
      float ridge(vec3 d, float el, float at, float amp, float freq, float seed) { vec2 h = normalize(d.xz); return smoothstep(0.0, 0.004, at + (fbm(vec3(h * freq, seed)) - 0.5) * amp - el); }
      float disc(float el, float az, float ael, float aaz, float r) { return 1.0 - smoothstep(r - 0.0035, r, length(vec2((mod(az - aaz + 3.14159, 6.28318) - 3.14159) * cos(el), el - ael))); }
      vec4 paint(vec2 uv) {
        float el = uv.y < 0.7 ? -0.16 + uv.y / 0.7 * 0.62 : 0.46 + (uv.y - 0.7) / 0.3 * 1.1108;
        float az = uv.x * 6.28318; vec3 d = vec3(cos(az) * cos(el), sin(el), sin(az) * cos(el)); vec3 c; ${body}
        return vec4(c, 1.0); }`, this.low ? 2048 : 4096, this.low ? 512 : 1024);
    const m = this.own(this.tone(new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, depthWrite: false }), false, 0));
    const dome = new THREE.Mesh(this.own(g), m);
    dome.renderOrder = -10;
    dome.frustumCulled = false;
    this.group.add(dome);
  }

  /** 싸우는 바닥. body는 vec2 p(m), float r, float an으로 c(색)와 a(1이면 불투명)를 정한다. */
  floor(radius: number, body: string, clear = false): THREE.Mesh {
    const map = this.bake(`${NOISE} vec4 paint(vec2 uv) { vec2 p = (uv * 2.0 - 1.0) * ${radius.toFixed(2)}; float r = length(p), an = atan(p.y, p.x), a = 1.0; vec3 c; ${body} return vec4(c, a); }`, this.low ? 1024 : 2048, this.low ? 1024 : 2048);
    const m = this.own(this.tone(new THREE.MeshToonMaterial({ map, transparent: clear }), false));
    // 그림의 위아래와 실제 방향을 맞춘다: p = (x, z)
    const g = this.own(new THREE.CircleGeometry(radius, 72).rotateX(Math.PI / 2).scale(1, -1, 1));
    g.setIndex(Array.from(g.index!.array).reverse());
    for (let i = 0, n = g.getAttribute('normal'); i < n.count; i++) n.setXYZ(i, 0, 1, 0);
    const mesh = new THREE.Mesh(g, m);
    mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }

  /** 움직이는 면(구름바다, 쇳물, 폭포, 오로라). body는 vec2 uv, vec3 w, float t로 vec4 o를 정한다. */
  flow(geometry: THREE.BufferGeometry, body: string, o: { clear?: boolean; add?: boolean; haze?: number; at?: V3; order?: number } = {}): THREE.Mesh {
    const m = this.own(new THREE.ShaderMaterial({
      uniforms: this.u, side: THREE.DoubleSide, transparent: Boolean(o.clear || o.add), depthWrite: !(o.clear || o.add), blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: 'varying vec2 vUv; varying vec3 vW; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uTime; varying vec2 vUv; varying vec3 vW; ${StageKit.TONE} ${NOISE}
        void main() { vec2 uv = vUv; vec3 w = vW; float t = uTime; vec4 o; ${body}
          gl_FragColor = vec4(${o.add ? 'o.rgb * (1.0 - uDark * 0.9)' : `tone(o.rgb, vW, ${(o.haze ?? 1).toFixed(2)})`}, o.a);
          #include <colorspace_fragment>
        }`,
    }));
    const mesh = new THREE.Mesh(this.own(geometry), m);
    if (o.at) mesh.position.set(...o.at);
    if (o.order) mesh.renderOrder = o.order;
    this.group.add(mesh);
    return mesh;
  }

  /** 넓은 바깥 땅이나 구름바다. */
  plain(radius: number, y: number, body: string, hole = 0): THREE.Mesh {
    return this.flow(hole ? new THREE.RingGeometry(hole, radius, 72, 1).rotateX(-Math.PI / 2) : new THREE.CircleGeometry(radius, 72).rotateX(-Math.PI / 2), body, { at: [0, y, 0] });
  }

  /** 따로 움직이는 덩어리. */
  prop(parts: readonly Placed[], at: THREE.Matrix4 | null = null, ink = true): Prop {
    const group = new THREE.Group();
    const g = this.own(mergeParts(parts));
    group.add(new THREE.Mesh(g, this.toon));
    if (ink && !this.low) group.add(new THREE.Mesh(g, this.ink));
    if (at) at.decompose(group.position, group.quaternion, group.scale);
    this.group.add(group);
    return { group, base: group.position.clone() };
  }

  glowProp(parts: readonly Placed[]): THREE.Mesh {
    const mesh = new THREE.Mesh(this.own(mergeParts(parts)), this.light);
    this.group.add(mesh);
    return mesh;
  }

  /** 비, 눈, 꽃잎, 불티. 움직임을 그래픽 장치가 계산하므로 개수가 많아도 가볍다. */
  weather(o: WeatherOptions): void {
    const n = Math.round(o.n * (this.low ? 0.4 : 1));
    const g = this.own(new THREE.InstancedBufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, () => this.rnd()), 4));
    const [a, b] = o.colors.map((c) => new THREE.Color(c));
    const m = this.own(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { ...this.u, uV: { value: new THREE.Vector3(...o.v) }, uBox: { value: new THREE.Vector4(o.r, o.h, o.y ?? 0, o.hole ?? 0) }, uSize: { value: new THREE.Vector3(o.size[0], o.size[1], o.stretch ?? 1) }, uA: { value: a }, uB: { value: b }, uMore: { value: new THREE.Vector3(o.sway ?? 0, o.add ?? 0, o.alpha ?? 1) } },
      vertexShader: `attribute vec4 aSeed; uniform float uTime; uniform vec3 uV, uSize, uMore, uA, uB; uniform vec4 uBox; varying vec2 vQ; varying vec4 vC;
        void main() {
          vec3 span = vec3(uBox.x * 2.0, uBox.y, uBox.x * 2.0);
          vec3 p = mod(aSeed.xyz * span + uV * (0.75 + aSeed.w * 0.5) * uTime, span) + vec3(-uBox.x, uBox.z, -uBox.x);
          p.x += sin(uTime * (0.6 + aSeed.w) + aSeed.x * 40.0) * uMore.x; p.z += cos(uTime * (0.5 + aSeed.y) + aSeed.z * 40.0) * uMore.x;
          float edge = smoothstep(uBox.x, uBox.x * 0.8, length(p.xz)) * step(uBox.w, length(p.xz)) * smoothstep(0.0, 0.08, (p.y - uBox.z) / uBox.y) * smoothstep(1.0, 0.85, (p.y - uBox.z) / uBox.y);
          vec4 e = viewMatrix * vec4(p, 1.0);
          float s = mix(uSize.x, uSize.y, aSeed.w); vec2 q = position.xy; vQ = q;
          edge *= smoothstep(0.6, 2.2, -e.z);
          ${o.shape === 'streak' ? `vec2 d = normalize((viewMatrix * vec4(uV, 0.0)).xy + 1e-4); e.xy += d * q.y * s * uSize.z + vec2(-d.y, d.x) * q.x * s;`
            : o.shape === 'petal' ? `float k = uTime * (1.5 + aSeed.y * 2.5) + aSeed.x * 30.0; q *= vec2(1.0, 0.25 + 0.75 * abs(sin(k * 1.3))); e.xy += mat2(cos(k), sin(k), -sin(k), cos(k)) * q * s;`
            : 'e.xy += q * s;'}
          vC = vec4(mix(uA, uB, step(0.5, aSeed.z)), edge * uMore.z);
          gl_Position = projectionMatrix * e; }`,
      fragmentShader: `uniform vec3 uMore; uniform float uDark; varying vec2 vQ; varying vec4 vC;
        void main() { float r = length(vQ);
          float k = ${{ dot: 'smoothstep(1.0, 0.15, r)', petal: 'step(length(vQ * vec2(1.0, 1.0 + 0.6 * vQ.x)), 0.92)', streak: 'smoothstep(1.0, 0.0, abs(vQ.x)) * smoothstep(1.0, 0.2, abs(vQ.y))', bubble: 'max(smoothstep(0.7, 0.85, r) * smoothstep(1.0, 0.9, r), smoothstep(0.3, 0.1, length(vQ - vec2(-0.35, 0.4))))' }[o.shape]} * vC.a * (1.0 - uDark * 0.8);
          gl_FragColor = vec4(vC.rgb, 1.0);
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * k, k * (1.0 - uMore.y)); }`,
    }));
    g.instanceCount = n;
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    this.group.add(mesh);
  }

  /** 모아 둔 부품을 재질별로 한 덩어리씩 합쳐 그리기 횟수를 줄인다. */
  finish(): void {
    if (this.solid.length) {
      const g = this.own(mergeParts(this.solid));
      this.group.add(new THREE.Mesh(g, this.toon));
      if (!this.low) this.group.add(new THREE.Mesh(g, this.ink));
    }
    if (this.far.length) this.group.add(new THREE.Mesh(this.own(mergeParts(this.far)), this.toon));
    if (this.glow.length) this.mirrored.push(this.glowProp(this.glow));
    if (this.windows.length) this.addWindows();
    if (this.halos.length) this.addHalos();
  }

  private addWindows(): void {
    const m = armorMaterial();
    m.side = THREE.DoubleSide;
    this.tone(m, true);
    const before = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      before(s, r);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aWin; varying vec3 vWin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWin = aWin;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWin;')
        .replace('outgoingLight = tone(', `
          vec2 cell = vWin.xy / vec2(1.25, 1.7); vec2 id = floor(cell), f = fract(cell);
          float blur = clamp(fwidth(cell.x) * 1.4, 0.0, 1.0);
          float pane = step(0.0, vWin.x) * smoothstep(0.12, 0.2, f.x) * smoothstep(0.12, 0.2, 1.0 - f.x) * smoothstep(0.2, 0.28, f.y) * smoothstep(0.08, 0.16, 1.0 - f.y);
          float dice = stageHash(id + floor(vWin.z) * 7.0); float on = step(dice, fract(vWin.z) );
          vec3 glass = outgoingLight * (0.36 + 0.3 * step(0.7, dice));
          vec3 lamp = mix(vec3(1.0, 0.62, 0.26), vec3(0.45, 0.9, 1.0), step(0.72, stageHash(id * 3.1 + 5.0))) * (0.5 + 0.5 * stageHash(id + 9.0));
          outgoingLight = mix(outgoingLight * (0.9 + 0.1 * step(0.1, f.y)), mix(glass, lamp, on), pane * mix(1.0, 0.45, blur));
          outgoingLight = tone(`);
    };
    m.customProgramCacheKey = () => 'stageWindows';
    const mesh = new THREE.Mesh(this.own(mergeGeometries(this.windows)!), this.own(m));
    this.group.add(mesh);
    this.mirrored.push(mesh);
  }

  private addHalos(): void {
    const g = this.own(new THREE.InstancedBufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const c = new THREE.Color();
    g.setAttribute('aAt', new THREE.InstancedBufferAttribute(Float32Array.from(this.halos.flatMap((h) => [...h.at, h.size])), 4));
    g.setAttribute('aColor', new THREE.InstancedBufferAttribute(Float32Array.from(this.halos.flatMap((h) => [...c.set(h.color).toArray(), h.beat])), 4));
    g.instanceCount = this.halos.length;
    const mesh = new THREE.Mesh(g, this.own(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.u, side: THREE.DoubleSide,
      vertexShader: 'attribute vec4 aAt, aColor; varying vec2 vQ; varying vec4 vC; void main() { vQ = position.xy; vC = aColor; vec4 e = modelViewMatrix * vec4(aAt.xyz, 1.0); vC.rgb *= smoothstep(5.0, 11.0, -e.z); e.xy += position.xy * aAt.w; gl_Position = projectionMatrix * e; }',
      fragmentShader: `uniform float uTime, uDark; varying vec2 vQ; varying vec4 vC; void main() { float r = length(vQ); float k = max(0.0, 1.0 - r); k = k * k * 0.75; k *= vC.a > 0.0 ? 0.65 + 0.35 * sin(uTime * vC.a) : 1.0;
        gl_FragColor = vec4(vC.rgb * k * (1.0 - uDark * 0.85), 1.0);
        #include <colorspace_fragment>
      }`,
    })));
    mesh.frustumCulled = false;
    this.group.add(mesh);
    this.mirrored.push(mesh);
  }

  /** 바닥 아래에 뒤집힌 그림을 두어 비친 것처럼 보이게 한다. 바닥은 clear로 만든다. */
  mirror(): void {
    for (const m of this.mirrored) {
      const copy = new THREE.Mesh(m.geometry, m.material);
      copy.scale.y = -1;
      copy.frustumCulled = m.frustumCulled;
      copy.renderOrder = -5;
      this.group.add(copy);
    }
  }

  update(t: number, dt: number): void {
    this.u.uTime.value = t;
    for (const m of this.moves) m(t, dt);
  }

  private bake(paint: string, w: number, h: number): THREE.Texture {
    const target = this.own(new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }));
    target.texture.colorSpace = THREE.SRGBColorSpace;
    target.texture.anisotropy = 8;
    target.texture.wrapS = THREE.RepeatWrapping;
    const material = new THREE.ShaderMaterial({
      depthTest: false, blending: THREE.NoBlending,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      // 색은 화면에 보이는 값(sRGB)으로 적고 저장할 때 바꾼다.
      fragmentShader: `varying vec2 vUv; ${paint} void main() { vec4 o = paint(vUv); gl_FragColor = vec4(pow(max(o.rgb, 0.0), vec3(2.2)), o.a); }`,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    quad.frustumCulled = false;
    const scene = new THREE.Scene().add(quad);
    const camera = new THREE.Camera();
    const draw = () => {
      const old = this.renderer.getRenderTarget();
      this.renderer.setRenderTarget(target);
      this.renderer.render(scene, camera);
      this.renderer.setRenderTarget(old);
      material.dispose();
      quad.geometry.dispose();
    };
    draw();
    // 폰이 다른 앱에 다녀오면 그려 둔 그림이 사라질 수 있다. 그때 다시 그린다.
    const canvas = this.renderer.domElement;
    canvas.addEventListener('webglcontextrestored', draw);
    this.own({ dispose: () => canvas.removeEventListener('webglcontextrestored', draw) });
    return target.texture;
  }

  dispose(): void { for (const o of this.trash) o.dispose(); }
}
