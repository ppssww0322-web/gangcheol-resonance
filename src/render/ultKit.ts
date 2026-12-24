import * as THREE from 'three';
import { Particles, SHAPE } from './particles';

/** 필살기 장면을 짓는 공용 도구: 커다란 기운 덩어리, 빛기둥, 폭발, 화면 효과. */
export const PAPER = 0xf4f2e8;
export const INK = 0x0b0e10;
export const TAU = Math.PI * 2;
/** 공격하는 쪽에서 맞는 쪽까지의 거리(m). 장면은 공격하는 쪽을 원점, 맞는 쪽을 +z로 놓고 짠다. */
export const FOE = 1.28;
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
/** a에서 b까지 0→1. */
export const span = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
export const out = (x: number) => 1 - (1 - x) ** 3;
export const into = (x: number) => x ** 3;
/** 끝을 살짝 지나쳤다 돌아온다. */
export const pop = (x: number) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;

const NOISE = /* glsl */ `
  float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z); }`;

type U = Record<string, THREE.IUniform>;
export type Spirit = THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

/** 기운으로 빚은 덩어리. 가장자리는 밝고 속은 먹색이며, uShow를 0→1로 올리면 타들어 가듯 나타난다. */
function spiritMaterial(color: THREE.ColorRepresentation, body: THREE.ColorRepresentation, ink: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: ink ? THREE.BackSide : THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uBody: { value: new THREE.Color(body) }, uShow: { value: 0 }, uHeat: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `varying vec3 vN, vV, vP; void main() {
      vec3 p = position ${ink ? '+ normalize(position + 1e-4) * 0.035 + position * 0.02' : ''};
      vec4 w = modelMatrix * vec4(p, 1.0); vN = mat3(modelMatrix) * normal; vV = cameraPosition - w.xyz; vP = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uColor, uBody; uniform float uShow, uHeat, uTime; varying vec3 vN, vV, vP; ${NOISE}
      void main() {
        float n = noise(vP * 3.1 - vec3(0.0, uTime * 2.6, 0.0)) * 0.65 + noise(vP * 8.0 - vec3(0.0, uTime * 5.0, 0.0)) * 0.35;
        if (n > uShow * 1.25) discard;
        float burn = smoothstep(0.16, 0.0, uShow * 1.25 - n) * step(uShow, 0.985);
        ${ink ? 'vec3 c = mix(vec3(0.012, 0.015, 0.018), uColor, burn);' : `
        float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
        // 속은 어둡게 두고 갈라진 틈으로만 빛이 샌다. uHeat가 오르면 틈이 넓어진다.
        float vein = 1.0 - smoothstep(0.0, 0.025 + uHeat * 0.075, abs(n - 0.5));
        vec3 body = mix(uBody, uColor, 0.12 + 0.3 * uHeat + step(0.2, rim) * 0.22);
        vec3 c = mix(body, uColor, clamp(step(0.45, rim) + vein, 0.0, 1.0));
        c = mix(c, vec3(1.0), clamp(step(0.74, rim) * 0.8 + burn + vein * uHeat * 0.8, 0.0, 1.0));`}
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

/** 흐르는 빛. uv.y를 따라 빠르게 흘러 빛기둥, 물기둥, 충격 벽에 쓴다. */
function streamMaterial(color: THREE.ColorRepresentation): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uColor: { value: new THREE.Color(color) }, uShow: { value: 0 }, uTime: { value: 0 }, uSolid: { value: 0.5 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN, vV; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vN = mat3(modelMatrix) * normal; vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 uColor; uniform float uShow, uTime, uSolid; varying vec2 vUv; varying vec3 vN, vV; ${NOISE}
      void main() {
        float a = vUv.x * 6.28318;
        float n = noise(vec3(cos(a) * 2.6, sin(a) * 2.6, vUv.y * 7.0 - uTime * 9.0));
        float core = abs(dot(normalize(vN), normalize(vV)));
        float m = smoothstep(0.32, 0.62, n * 0.7 + core * 0.55) ;
        vec3 c = mix(uColor, vec3(1.0), smoothstep(0.62, 0.95, core * 0.8 + n * 0.35));
        float alpha = m * uShow * smoothstep(0.0, 0.05, vUv.y) * smoothstep(1.0, 0.75, vUv.y);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * alpha, alpha * uSolid);
      }`,
  });
}

/** 만화풍 폭발 덩어리. uAge 0→1 동안 하얗게 터져 색을 지나 먹 연기로 찢어진다. */
function blastMaterial(color: THREE.ColorRepresentation): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uAge: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `uniform float uAge; varying vec3 vP; varying float vF; ${NOISE}
      void main() { float k = noise(position * 3.4 + uAge * 1.4); vP = position; vec3 p = position * (0.72 + k * 0.55);
        vec4 w = modelMatrix * vec4(p, 1.0); vF = dot(normalize(mat3(modelMatrix) * normal), normalize(cameraPosition - w.xyz)); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uAge; varying vec3 vP; varying float vF; ${NOISE}
      void main() {
        float n = noise(vP * 5.2 + uAge * 2.2) * 0.6 + noise(vP * 13.0 - uAge * 3.0) * 0.4;
        if (n < uAge * 1.15 - 0.25) discard;
        float heat = n * 0.55 + vF * 0.55 - uAge * 0.95;
        vec3 c = vec3(0.03, 0.035, 0.04);
        c = mix(c, uColor * 0.45, step(-0.12, heat));
        c = mix(c, uColor, step(0.12, heat));
        c = mix(c, vec3(1.0, 0.98, 0.92), step(0.42, heat));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

/** 화면 전체 효과: 집중선, 하얀 번쩍임, 흑백 뒤집기. */
export class ScreenFx {
  readonly group = new THREE.Group();
  private readonly lines: THREE.ShaderMaterial;
  private readonly flip: THREE.ShaderMaterial;
  constructor() {
    const quad = new THREE.PlaneGeometry(2, 2);
    const vertexShader = 'varying vec2 vUv; void main() { vUv = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    this.lines = new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false,
      uniforms: { uLines: { value: 0 }, uFlash: { value: 0 }, uTick: { value: 0 }, uColor: { value: new THREE.Color(INK) } },
      vertexShader,
      fragmentShader: `uniform float uLines, uFlash, uTick; uniform vec3 uColor; varying vec2 vUv;
        float hash(float p) { return fract(sin(p * 91.7 + uTick * 13.1) * 43758.5); }
        void main() {
          float r = length(vUv * vec2(1.0, 0.82));
          float k = (atan(vUv.y, vUv.x) + 3.14159) * 21.0;
          float w = abs(fract(k) - 0.5) * 2.0;
          float reach = 1.35 - hash(floor(k)) * 0.75 * uLines;
          float line = step(reach + w * 0.55, r) * step(0.001, uLines);
          gl_FragColor = vec4(mix(uColor, vec3(1.0), step(0.5, uFlash)), 1.0);
          #include <colorspace_fragment>
          gl_FragColor.a = max(line, uFlash);
        }`,
    });
    this.flip = new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, vertexShader, fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }',
      blending: THREE.CustomBlending, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.ZeroFactor,
    });
    for (const [m, order] of [[this.lines, 20], [this.flip, 21]] as const) {
      const mesh = new THREE.Mesh(quad, m);
      mesh.frustumCulled = false;
      mesh.renderOrder = order;
      this.group.add(mesh);
    }
    this.set(0, 0, false, 0);
  }
  set(lines: number, flash: number, flip: boolean, tick: number, color: THREE.ColorRepresentation = INK): void {
    this.lines.uniforms['uLines']!.value = lines;
    this.lines.uniforms['uFlash']!.value = flash;
    this.lines.uniforms['uTick']!.value = tick;
    (this.lines.uniforms['uColor']!.value as THREE.Color).set(color);
    this.group.children[0]!.visible = lines > 0 || flash > 0;
    this.group.children[1]!.visible = flip;
  }
  dispose(): void { (this.group.children[0] as THREE.Mesh).geometry.dispose(); this.lines.dispose(); this.flip.dispose(); }
}

/** battleView가 빌려주는 이펙트. 자리는 모두 세계 좌표다. */
export interface Fx {
  readonly particles: Particles;
  burst(at: THREE.Vector3, color: number, size: number, sparks: number): void;
  quake(at: THREE.Vector3, size: number, color: number): void;
  spikes(at: THREE.Vector3, r: number): void;
  bolt(at: THREE.Vector3, color: number): void;
  lava(at: THREE.Vector3, color: number): void;
  kick(shake: number, punch: number): void;
}

/** 한 기체의 필살기 무대. 만든 것은 모두 여기에 모여 한꺼번에 치운다. */
export class Stage {
  readonly group = new THREE.Group();
  private readonly trash = new Set<{ dispose(): void }>();
  private readonly timed: U[] = [];
  private readonly v = new THREE.Vector3();
  constructor(readonly color: number, readonly fx: Fx, readonly low: boolean, readonly calm: boolean) {}

  own<T extends { dispose(): void }>(x: T): T { this.trash.add(x); return x; }

  /** 커다란 기운 덩어리 하나. show(0~1)로 나타나고 사라진다. */
  spirit(g: THREE.BufferGeometry, body: THREE.ColorRepresentation = INK, color: THREE.ColorRepresentation = this.color, parent: THREE.Object3D = this.group): Spirit {
    this.own(g);
    const mesh = new THREE.Mesh(g, this.own(spiritMaterial(color, body, false)));
    const line = new THREE.Mesh(g, this.own(spiritMaterial(color, body, true)));
    line.material.uniforms['uShow'] = mesh.material.uniforms['uShow']!;
    mesh.add(line);
    this.timed.push(mesh.material.uniforms, line.material.uniforms);
    mesh.frustumCulled = line.frustumCulled = false;
    parent.add(mesh);
    this.show(mesh, 0);
    return mesh;
  }
  show(m: THREE.Mesh, amount: number, heat = 0): void {
    const u = (m.material as THREE.ShaderMaterial).uniforms;
    u['uShow']!.value = amount;
    if (u['uHeat']) u['uHeat'].value = heat;
    m.visible = amount > 0.01;
  }
  /** 세로로 선 흐르는 기둥. 눕혀서 광선으로도 쓴다. solid 1이면 덮고 0이면 빛처럼 더한다. */
  stream(r0: number, r1: number, length: number, color: THREE.ColorRepresentation = this.color, solid = 0.5): THREE.Mesh {
    const m = new THREE.Mesh(this.own(new THREE.CylinderGeometry(r1, r0, length, 28, 1, true).translate(0, length / 2, 0)), this.own(streamMaterial(color)));
    m.material.uniforms['uSolid']!.value = solid;
    this.timed.push(m.material.uniforms);
    m.frustumCulled = false;
    m.renderOrder = 4;
    this.group.add(m);
    this.show(m, 0);
    return m;
  }
  /** 흐르는 빛으로 된 공. 충격파 거품에 쓴다. */
  bubble(color: THREE.ColorRepresentation = this.color, solid = 0.2): THREE.Mesh {
    const m = this.stream(1, 1, 1, color, solid);
    m.geometry = this.own(new THREE.SphereGeometry(1, 36, 20));
    return m;
  }
  blast(color: THREE.ColorRepresentation = this.color): THREE.Mesh {
    const m = new THREE.Mesh(this.own(new THREE.IcosahedronGeometry(1, this.low ? 3 : 5)), this.own(blastMaterial(color)));
    m.visible = false;
    m.frustumCulled = false;
    this.group.add(m);
    return m;
  }
  /** 폭발을 t 프레임째 모습으로. */
  boom(m: THREE.Mesh, t: number, size: number, life = 62): void {
    const f = t / life;
    m.visible = f > 0 && f < 1;
    if (!m.visible) return;
    (m.material as THREE.ShaderMaterial).uniforms['uAge']!.value = f;
    m.scale.setScalar(size * 0.78 * (0.35 + 0.65 * out(Math.min(1, f * 3.2)) + f * 0.25));
  }
  basic(g: THREE.BufferGeometry, color: THREE.ColorRepresentation, parent: THREE.Object3D = this.group): THREE.Mesh {
    const m = new THREE.Mesh(this.own(g), this.own(new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })));
    m.frustumCulled = false;
    parent.add(m);
    return m;
  }
  /** 무대 좌표를 세계 좌표로. */
  at(x: number, y: number, z: number): THREE.Vector3 { return this.group.localToWorld(new THREE.Vector3(x, y, z)); }
  private dir(x: number, y: number, z: number): THREE.Vector3 { return this.v.set(x, y, z).applyQuaternion(this.group.quaternion); }

  /** 빛줄기 하나. */
  streak(x: number, y: number, z: number, vx: number, vy: number, vz: number, size = 0.04, stretch = 12, life = 0.3, color: number = this.color): void {
    const v = this.dir(vx, vy, vz);
    this.fx.particles.add({ at: this.at(x, y, z), shape: SHAPE.streak, color, life, size, stretch, v: { x: v.x, y: v.y, z: v.z }, add: 0.55 });
  }
  puff(x: number, y: number, z: number, size: number, vy = 1, color: number = INK, life = 0.6): void {
    this.fx.particles.add({ at: this.at(x, y, z), shape: SHAPE.ink, color, life, size, grow: 1.8, v: { x: rand(-1, 1), y: vy, z: rand(-1, 1) }, drag: 2, alpha: 0.8 });
  }
  glow(x: number, y: number, z: number, size: number, life = 0.1, color: number = this.color): void {
    this.fx.particles.add({ at: this.at(x, y, z), shape: SHAPE.glow, color, life, size, add: 0.85, alpha: this.calm ? 0.3 : 0.75 });
  }
  ring(x: number, y: number, z: number, size: number, flat: boolean, life = 0.5, color: number = this.color): void {
    this.fx.particles.add({ at: this.at(x, y, z), shape: SHAPE.ring, color, life, size: size * 0.2, grow: 5, flat, alpha: 0.95 });
  }
  /** 사방에서 한 점으로 빨려드는 빛. */
  gather(x: number, y: number, z: number, far: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU);
      const b = rand(-0.4, 1.2);
      const d = rand(far * 0.6, far);
      const [dx, dy, dz] = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)];
      this.streak(x + dx * d, Math.max(0.05, y + dy * d), z + dz * d, -dx * d * 3.4, -dy * d * 3.4, -dz * d * 3.4, 0.045, 14, 0.28, i % 3 ? this.color : PAPER);
    }
  }
  tick(time: number): void { for (const u of this.timed) u['uTime']!.value = time; }
  dispose(): void { for (const x of this.trash) x.dispose(); }
}
