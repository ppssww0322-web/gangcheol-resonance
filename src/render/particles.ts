import * as THREE from 'three';

/** 입자 모양. 셰이더의 번호와 같아야 한다. */
export const SHAPE = { glow: 0, burst: 1, ring: 2, streak: 3, ink: 4, crack: 5 } as const;

export interface ParticleOptions {
  at: THREE.Vector3 | { x: number; y: number; z: number };
  shape: number;
  color: number;
  life: number;
  size: number;
  /** 끝날 때 크기 배율. */
  grow?: number;
  v?: { x: number; y: number; z: number };
  drag?: number;
  gravity?: number;
  /** 0이면 물감처럼 덮고, 1이면 빛처럼 더해진다. */
  add?: number;
  alpha?: number;
  /** 바닥에 눕힌다. */
  flat?: boolean;
  rot?: number;
  /** 길쭉함(번개·빛줄기용). */
  stretch?: number;
}

interface Particle {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  age: number; life: number; size: number; grow: number; drag: number; gravity: number;
  r: number; g: number; b: number; add: number; alpha: number; flat: number; rot: number; shape: number; stretch: number;
}

const MAX = 1200;

/** 모든 번쩍임, 파문, 먹 튀김을 한 번에 그린다. */
export class Particles {
  readonly mesh: THREE.Mesh;
  private list: Particle[] = [];
  private readonly geometry = new THREE.InstancedBufferGeometry();
  private readonly attr: Record<string, THREE.InstancedBufferAttribute> = {};
  private readonly color = new THREE.Color();

  constructor() {
    this.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    this.geometry.setIndex([0, 1, 2, 0, 2, 3]);
    for (const [name, size] of [['iPos', 3], ['iDir', 3], ['iColor', 4], ['iParam', 4], ['iMore', 2]] as const) {
      this.attr[name] = new THREE.InstancedBufferAttribute(new Float32Array(MAX * size), size).setUsage(THREE.DynamicDrawUsage);
      this.geometry.setAttribute(name, this.attr[name]);
    }
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: /* glsl */ `
        attribute vec3 iPos; attribute vec3 iDir; attribute vec4 iColor; attribute vec4 iParam; attribute vec2 iMore;
        varying vec2 vUv; varying vec4 vColor; varying vec3 vP;
        void main() {
          float size = iParam.x, rot = iParam.y, shape = iParam.z;
          vUv = position.xy; vColor = iColor; vP = vec3(shape, iParam.w, rot);
          float c = cos(rot), s = sin(rot);
          vec2 q = mat2(c, s, -s, c) * position.xy * size;
          vec4 view;
          if (iMore.x > 0.5) view = viewMatrix * vec4(iPos + vec3(q.x, 0.0, q.y), 1.0);
          else {
            view = viewMatrix * vec4(iPos, 1.0);
            if (shape > 2.5 && shape < 3.5) {
              vec2 d = (viewMatrix * vec4(iDir, 0.0)).xy;
              d = length(d) < 1e-4 ? vec2(0.0, 1.0) : normalize(d);
              view.xy += d * position.x * size * iMore.y + vec2(-d.y, d.x) * position.y * size;
            } else view.xy += q;
          }
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; varying vec4 vColor; varying vec3 vP;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
        void main() {
          float r = length(vUv), a = atan(vUv.y, vUv.x), m = 0.0;
          float shape = vP.x;
          vec3 col = vColor.rgb;
          if (shape < 0.5) m = pow(max(0.0, 1.0 - r), 1.6);
          else if (shape < 1.5) {
            // 뾰족한 별 모양 섬광. 가운데는 하얗다.
            float k = floor((a + 3.1416) * 2.0707);
            float spike = 0.34 + 0.66 * hash(vec2(k, floor(vP.z * 7.0)));
            float w = abs(fract((a + 3.1416) * 2.0707) - 0.5) * 2.0;
            float edge = mix(spike, 0.2, pow(w, 0.55));
            m = step(r, edge);
            col = mix(col, vec3(1.0), step(r, edge * 0.62));
          } else if (shape < 2.5) { m = smoothstep(0.78, 0.9, r) * (1.0 - smoothstep(0.94, 1.0, r)); }
          else if (shape < 3.5) { m = pow(max(0.0, 1.0 - abs(vUv.y)), 1.2) * pow(max(0.0, 1.0 - abs(vUv.x)), 0.6); }
          else if (shape < 4.5) {
            float edge = 0.55 + 0.4 * noise(vec2(a * 2.4 + vP.z * 9.0, vP.z * 5.0)) ;
            m = (1.0 - smoothstep(edge - 0.1, edge, r)) * (0.55 + 0.45 * noise(vUv * 7.0 + vP.z));
          } else {
            // 바닥 균열
            float k = a * 1.75 + noise(vec2(r * 6.0, vP.z * 4.0)) * 1.3;
            float line = abs(fract(k) - 0.5);
            float reach = 0.5 + 0.5 * hash(vec2(floor(k), vP.z));
            m = smoothstep(0.085 * (1.0 - r) + 0.02, 0.0, line * r) * (1.0 - smoothstep(reach * 0.55, reach * 0.95, r)) + (1.0 - smoothstep(0.1, 0.24, r)) * 0.8;
          }
          float alpha = clamp(m, 0.0, 1.0) * vColor.a;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * alpha, alpha * (1.0 - vP.y));
        }`,
    });
    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
  }

  add(o: ParticleOptions): void {
    if (this.list.length >= MAX) this.list.shift();
    this.color.set(o.color);
    this.list.push({
      x: o.at.x, y: o.at.y, z: o.at.z, vx: o.v?.x ?? 0, vy: o.v?.y ?? 0, vz: o.v?.z ?? 0,
      age: 0, life: o.life, size: o.size, grow: o.grow ?? 1, drag: o.drag ?? 0, gravity: o.gravity ?? 0,
      r: this.color.r, g: this.color.g, b: this.color.b, add: o.add ?? 0, alpha: o.alpha ?? 1,
      flat: o.flat ? 1 : 0, rot: o.rot ?? Math.random() * 6.28, shape: o.shape, stretch: o.stretch ?? 1,
    });
  }

  clear(): void { this.list = []; }

  update(dt: number): void {
    let n = 0;
    const { iPos, iDir, iColor, iParam, iMore } = this.attr;
    this.list = this.list.filter((p) => {
      p.age += dt;
      if (p.age >= p.life) return false;
      const keep = Math.exp(-p.drag * dt);
      p.vx *= keep;
      p.vy = p.vy * keep - p.gravity * dt;
      p.vz *= keep;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.gravity && p.y < 0.03) { p.y = 0.03; p.vy *= -0.35; }
      const f = p.age / p.life;
      const ease = 1 - (1 - f) * (1 - f);
      iPos!.setXYZ(n, p.x, p.y, p.z);
      iDir!.setXYZ(n, p.vx, p.vy, p.vz);
      iColor!.setXYZW(n, p.r, p.g, p.b, p.alpha * (f < 0.5 ? 1 : 2 - f * 2));
      iParam!.setXYZW(n, p.size * (1 + (p.grow - 1) * ease), p.rot, p.shape, p.add);
      iMore!.setXY(n, p.flat, p.stretch);
      n++;
      return true;
    });
    this.geometry.instanceCount = n;
    this.mesh.visible = n > 0;
    for (const a of Object.values(this.attr)) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * a.itemSize);
      a.needsUpdate = true;
    }
  }
}
