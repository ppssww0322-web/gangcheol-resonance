import * as THREE from 'three';
import { flatToon } from './materials';

interface Slab { x: number; z: number; yaw: number; tilt: number; roll: number; w: number; h: number; d: number; rise: number; age: number; hold: number }

const MAX = 150;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const UP = new THREE.Vector3(0, 1, 0);

/** 땅 깨기: 바닥에서 바위판이 솟구쳐 기울었다가 천천히 가라앉는다. 보이기만 하고 판정은 없다. */
export class GroundBreak {
  readonly mesh: THREE.InstancedMesh;
  private slabs: Slab[] = [];
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly tilt = new THREE.Quaternion();
  private readonly e = new THREE.Euler();
  private readonly p = new THREE.Vector3();
  private readonly s = new THREE.Vector3();

  constructor(colors: readonly [number, number, number]) {
    // 모서리가 어긋난 돌판. 면마다 각이 지게 꼭짓점을 나눈다.
    const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
    const pos = g.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
      const k = Math.sin(x * 12.1 + y * 45.7 + z * 78.3) * 0.5;
      const pinch = y > 0 ? 0.72 : 1;
      pos.setXYZ(i, x * pinch + k * 0.2, y + k * 0.24, z * pinch - k * 0.22);
    }
    g.computeVertexNormals();
    this.mesh = new THREE.InstancedMesh(g, flatToon(0xffffff), MAX);
    const color = new THREE.Color();
    for (let i = 0; i < MAX; i++) this.mesh.setColorAt(i, color.setHex(colors[i % 3]!));
    this.mesh.count = 0;
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
  }

  private add(slab: Slab): void {
    if (this.slabs.length >= MAX) this.slabs.shift();
    this.slabs.push(slab);
  }

  /** 한 점을 중심으로 바깥으로 벌어지며 깨진다. size는 반지름(m). */
  burst(x: number, z: number, size: number, detail: number): void {
    const rings = size > 1.6 ? [0.42, 0.72, 1] : [0.55, 1];
    for (const r of rings) {
      const n = Math.max(4, Math.round((6 + r * size * 4) * detail));
      const start = rand(0, 6);
      for (let i = 0; i < n; i++) {
        const a = start + ((i + rand(-0.25, 0.25)) / n) * Math.PI * 2;
        const d = r * size * rand(0.88, 1.1);
        this.add({
          x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, yaw: Math.PI / 2 - a, tilt: rand(0.45, 0.95) * (0.6 + r * 0.5), roll: rand(-0.2, 0.2),
          w: rand(0.32, 0.62) * (0.6 + size * 0.25), h: rand(0.35, 0.7) * (0.45 + size * 0.28), d: rand(0.12, 0.22) * (0.8 + size * 0.2),
          rise: rand(0.1, 0.3) * size * (1.15 - r * 0.55), age: -r * 0.05, hold: rand(0.9, 1.5),
        });
      }
    }
  }

  /** 땅을 가르며 나아가는 줄기 한 마디. 가는 방향으로 기운 바위가 양옆으로 솟는다. */
  fissure(x: number, z: number, yaw: number, size: number): void {
    for (const side of [1, -1]) {
      const a = yaw + side * rand(0.5, 1.1);
      const d = rand(0.1, 0.42) * size;
      this.add({
        x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, yaw: Math.PI / 2 - a, tilt: rand(0.25, 0.7), roll: rand(-0.3, 0.3),
        w: rand(0.28, 0.5) * size, h: rand(0.6, 1.15) * size, d: rand(0.18, 0.3) * size, rise: rand(0.2, 0.42) * size, age: 0, hold: rand(0.45, 0.8),
      });
    }
  }

  update(dt: number): void {
    this.slabs = this.slabs.filter((s) => (s.age += dt) < s.hold + 0.6);
    let n = 0;
    for (const s of this.slabs) {
      const up = Math.min(1, Math.max(0, s.age / 0.08));
      const over = s.age > 0.08 && s.age < 0.24 ? Math.sin(((s.age - 0.08) / 0.16) * Math.PI) * 0.22 : 0;
      const sink = Math.max(0, (s.age - s.hold) / 0.6) ** 2;
      const k = up * (1 + over);
      this.e.set(s.tilt * k, 0, s.roll);
      this.q.setFromAxisAngle(UP, s.yaw).multiply(this.tilt.setFromEuler(this.e));
      this.p.set(s.x, -s.h * 0.62 + (s.rise + s.h * 0.4) * k - sink * (s.h + s.rise), s.z);
      this.mesh.setMatrixAt(n++, this.m.compose(this.p, this.q, this.s.set(s.w, s.h, s.d)));
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
  }
}
