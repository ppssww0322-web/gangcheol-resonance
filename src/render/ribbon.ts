import * as THREE from 'three';
import { flatToon } from './materials';

const SEGMENTS = 9;
/** 마디 사이를 몇 번 더 나눠 부드럽게 그릴지. */
const FINE = 3;
const ROWS = (SEGMENTS - 1) * FINE + 1;

/** 목도리·방열 리본. 매달린 점을 따라 물결치며 끌려온다(보이기만 하고 전투에는 영향 없음). */
export class Ribbon {
  readonly mesh: THREE.Mesh;
  private readonly points: THREE.Vector3[] = [];
  private readonly last: THREE.Vector3[] = [];
  private readonly position: THREE.BufferAttribute;
  private readonly anchor = new THREE.Object3D();
  private time = Math.random() * 9;
  private readonly side = new THREE.Vector3();
  private readonly root = new THREE.Vector3();

  constructor(bone: THREE.Object3D, at: readonly [number, number, number], private readonly length: number, private readonly width: number, color: number, glow = false) {
    this.anchor.position.set(...at);
    bone.add(this.anchor);
    for (let i = 0; i < SEGMENTS; i++) {
      this.points.push(new THREE.Vector3());
      this.last.push(new THREE.Vector3());
    }
    const g = new THREE.BufferGeometry();
    this.position = new THREE.BufferAttribute(new Float32Array(ROWS * 6), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.position);
    const index: number[] = [];
    for (let i = 0; i < ROWS - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(index);
    this.mesh = new THREE.Mesh(g, flatToon(color, glow ? 0.45 : 0));
    this.mesh.frustumCulled = false;
  }

  /** 순간이동이나 시작 때 늘어지지 않도록 뿌리 위치로 모은다. */
  reset(): void {
    this.anchor.getWorldPosition(this.root);
    this.points.forEach((p, i) => p.copy(this.root).add(this.side.set(0, -i * 0.03, 0)));
    this.last.forEach((p, i) => p.copy(this.points[i]!));
  }

  update(dt: number, back: THREE.Vector3): void {
    this.anchor.getWorldPosition(this.root);
    if (this.root.distanceToSquared(this.points[0]!) > 9) this.reset();
    this.time += dt;
    const k = Math.min(2, dt * 60);
    const link = this.length / (SEGMENTS - 1);
    for (let i = 1; i < SEGMENTS; i++) {
      const p = this.points[i]!;
      const old = this.last[i]!;
      const vx = (p.x - old.x) * 0.9;
      const vy = (p.y - old.y) * 0.9;
      const vz = (p.z - old.z) * 0.9;
      old.copy(p);
      const wave = Math.sin(this.time * 5 - i * 0.8) * 0.0035 * i * 0.5;
      p.x += vx + (back.x * 0.004 + back.z * wave) * k;
      p.y += vy + (-0.0035 + Math.sin(this.time * 3.3 - i) * 0.0018) * k;
      p.z += vz + (back.z * 0.004 - back.x * wave) * k;
      if (p.y < 0.04) p.y = 0.04;
    }
    this.points[0]!.copy(this.root);
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 1; i < SEGMENTS; i++) {
        const a = this.points[i - 1]!;
        const b = this.points[i]!;
        const d = b.distanceTo(a) || 1e-4;
        b.lerp(a, 1 - link / d);
      }
    }
    this.side.set(back.z, 0.25, -back.x).normalize();
    const spline = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    const p = this.root;
    for (let i = 0; i < ROWS; i++) {
      const k = Math.min(SEGMENTS - 2, Math.floor(i / FINE));
      const t = i / FINE - k;
      const [a, b, c, d] = [this.points[Math.max(0, k - 1)]!, this.points[k]!, this.points[k + 1]!, this.points[Math.min(SEGMENTS - 1, k + 2)]!];
      p.set(spline(a.x, b.x, c.x, d.x, t), spline(a.y, b.y, c.y, d.y, t), spline(a.z, b.z, c.z, d.z, t));
      const f = i / (ROWS - 1);
      // 뿌리는 좁고 가운데가 넓으며 끝은 붓끝처럼 모인다.
      const w = this.width * 0.5 * (0.55 + 0.7 * Math.sin(Math.min(1, f * 1.5) * 1.6)) * Math.min(1, (1 - f) * 3.2 + 0.04);
      this.position.setXYZ(i * 2, p.x + this.side.x * w, p.y + this.side.y * w, p.z + this.side.z * w);
      this.position.setXYZ(i * 2 + 1, p.x - this.side.x * w, p.y - this.side.y * w, p.z - this.side.z * w);
    }
    this.position.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
