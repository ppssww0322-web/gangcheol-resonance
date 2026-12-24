import * as THREE from 'three';
import { blade, loft, place, type Placed } from '../parts';
import type { V3 } from './kit';

/** 여러 스테이지가 함께 쓰는 모양. */
export const box = (w: number, h: number, d: number, color: number, at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], c = 0.12): Placed =>
  place(loft([{ y: -h / 2, w, d, c: Math.min(w, d) * c }, { y: h / 2, w, d, c: Math.min(w, d) * c }]), color, at, rot);
export const rod = (r: number, h: number, color: number, at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], n = 8, r2 = r): Placed => place(new THREE.CylinderGeometry(r2, r, h, n), color, at, rot);
export const cone = (r: number, h: number, color: number, at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], n = 6): Placed => place(new THREE.ConeGeometry(r, h, n), color, at, rot);
export const plate = (points: readonly (readonly [number, number])[], thick: number, color: number, at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]): Placed => place(blade(points, thick), color, at, rot);

/** 두 점을 잇는 막대. */
export function beam(a: V3, b: V3, r: number, color: number, n = 5): Placed {
  const p = new THREE.Vector3(...a);
  const q = new THREE.Vector3(...b);
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize()));
  const mid = p.clone().add(q).multiplyScalar(0.5);
  return place(new THREE.CylinderGeometry(r, r, p.distanceTo(q), n, 1), color, [mid.x, mid.y, mid.z], [e.x, e.y, e.z]);
}

/** 늘어진 줄. */
export function wire(a: V3, b: V3, sag: number, r: number, color: number, n = 8): Placed[] {
  const at = (i: number): V3 => { const u = i / n; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * sag, a[2] + (b[2] - a[2]) * u]; };
  return Array.from({ length: n }, (_, i) => beam(at(i), at(i + 1), r, color, 3));
}

/** 뭉게구름이나 나뭇잎처럼 부드러운 덩어리. */
export function puff(r: number, color: number, at: V3, squash = 0.7, detail = 2): Placed {
  const g = new THREE.IcosahedronGeometry(r, detail);
  g.applyMatrix4(new THREE.Matrix4().makeScale(1, squash, 1));
  g.translate(...at);
  g.deleteAttribute('uv');
  return { geometry: g, color };
}

/** 울퉁불퉁한 바위. */
export function rock(r: number, color: number, at: V3 = [0, 0, 0], squash = 0.7, seed = 1): Placed {
  const g = new THREE.IcosahedronGeometry(r, 1);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k = 1 + 0.28 * Math.sin((x * 3.1 + y * 5.3 + z * 4.1) / r + seed * 2.7);
    p.setXYZ(i, x * k, y * k * squash, z * k);
  }
  return place(g, color, at, [0, seed, 0]);
}

/** 처마 끝이 들린 기와지붕. 가운데가 원점, y=0이 처마. */
export function tiledRoof(w: number, d: number, h: number, color: number, trim: number, y = 0): Placed[] {
  const nx = 14;
  const nz = 8;
  const g = new THREE.PlaneGeometry(2, 2, nx, nz);
  const p = g.getAttribute('position');
  const ridge = 0.52;
  const height = (u: number, v: number) => {
    const t = Math.max(Math.abs(v), Math.max(0, Math.abs(u) - ridge) / (1 - ridge));
    return h * (1 - t) ** 1.55 + h * 0.3 * (Math.abs(u) ** 5) * (Math.abs(v) ** 3);
  };
  for (let i = 0; i < p.count; i++) { const [u, v] = [p.getX(i), p.getY(i)]; p.setXYZ(i, (u * w) / 2, height(u, v), (-v * d) / 2); }
  const list: Placed[] = [place(g, color, [0, y, 0]), place(g.clone().scale(1, 1, 1).rotateX(0), 0x3a2a28, [0, y - 0.18, 0], [0, 0, 0], [0.97, 0.6, 0.97])];
  // 뒤집어 보이는 면이 비지 않게 처마 밑을 막는다.
  list.push(box(w * 0.93, 0.22, d * 0.9, trim, [0, y - 0.02, 0]));
  const pt = (u: number, v: number): V3 => [(u * w) / 2, y + height(u, v) + 0.07, (-v * d) / 2];
  list.push(beam(pt(-ridge, 0), pt(ridge, 0), h * 0.075, trim, 6));
  for (const sx of [-1, 1]) {
    list.push(box(h * 0.16, h * 0.32, h * 0.16, trim, [(sx * ridge * w) / 2, y + h * 1.06, 0]));
    for (const sz of [-1, 1]) for (let i = 0; i < 4; i++) { const u = (k: number) => sx * (ridge + (1 - ridge) * (k / 4)); list.push(beam(pt(u(i), (sz * i) / 4), pt(u(i + 1), (sz * (i + 1)) / 4), h * 0.05, trim)); }
  }
  // 기왓골
  for (let i = 1; i < nx * 1.5; i++) {
    const u = -1 + (i / (nx * 1.5)) * 2;
    for (const s of [-1, 1]) { const top = Math.max(0, (Math.abs(u) - ridge) / (1 - ridge)); if (top < 0.85) list.push(beam(pt(u, s * Math.max(0.03, top)), pt(u, s * 0.99), h * 0.022, trim, 3)); }
  }
  return list;
}

/** 톱니바퀴. 축은 z. */
export function gear(r: number, thick: number, teeth: number, color: number, dark: number, spokes = 6): Placed[] {
  const list: Placed[] = [place(new THREE.TorusGeometry(r * 0.86, r * 0.12, 4, teeth * 2), color, [0, 0, 0], [0, 0, 0], [1, 1, thick / (r * 0.24)]), rod(r * 0.2, thick * 1.4, dark, [0, 0, 0], [Math.PI / 2, 0, 0], 12)];
  for (let i = 0; i < teeth; i++) { const a = (i / teeth) * Math.PI * 2; list.push(box((r * 2.6) / teeth, r * 0.2, thick, color, [Math.cos(a) * r, Math.sin(a) * r, 0], [0, 0, a - Math.PI / 2], 0.2)); }
  for (let i = 0; i < spokes; i++) { const a = (i / spokes) * Math.PI * 2; list.push(box(r * 0.13, r * 0.72, thick * 0.6, dark, [Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48, 0], [0, 0, a - Math.PI / 2])); }
  return list;
}

/** 철골 탑. 아래 너비 w에서 위로 좁아진다. */
export function lattice(w: number, h: number, steps: number, color: number, r = 0.12, top = 0.25): Placed[] {
  const list: Placed[] = [];
  const at = (i: number, c: number): V3 => { const s = (w / 2) * (1 - (1 - top) * (i / steps)); return [[1, 1, -1, -1][c]! * s, (h * i) / steps, [1, -1, -1, 1][c]! * s]; };
  for (let i = 0; i < steps; i++) for (let c = 0; c < 4; c++) {
    const n = (c + 1) % 4;
    list.push(beam(at(i, c), at(i + 1, c), r, color, 4), beam(at(i, c), at(i + 1, n), r * 0.55, color, 3), beam(at(i + 1, c), at(i + 1, n), r * 0.6, color, 3));
  }
  return list;
}

/** 쓰러진 거대 로봇의 머리. +z가 얼굴. */
export function giantHead(main: number, dark: number, trim: number): Placed[] {
  return [
    place(loft([{ y: -3.4, w: 3.2, d: 3.6, z: 0.3 }, { y: -1.8, w: 5, d: 5.2 }, { y: 0.6, w: 6, d: 6.4 }, { y: 2.6, w: 5.2, d: 5.8, z: -0.3 }, { y: 3.6, w: 2.8, d: 3.6, z: -0.7 }]), main),
    place(loft([{ y: -3.7, w: 2.4, d: 1, z: 3.1 }, { y: -1.6, w: 3.8, d: 1.2, z: 3.1 }, { y: -0.4, w: 3.4, d: 0.8, z: 3.2 }]), trim),
    box(5, 1.1, 1.2, dark, [0, 0.35, 2.9]),
    place(loft([{ y: 0.85, w: 6.4, d: 2, z: 2.6 }, { y: 1.7, w: 5.6, d: 1.6, z: 2.5 }]), main),
    ...[-1, 1].flatMap((s) => [rod(1.15, 1, dark, [s * 3.1, -0.2, 0], [0, 0, Math.PI / 2], 10), rod(0.7, 1.5, trim, [s * 3.2, -0.2, 0], [0, 0, Math.PI / 2], 8), box(0.3, 2, 0.24, dark, [s * 0.7, -2.4, 3.75], [0, 0, s * 0.1])]),
    plate([[-0.5, 0], [0.5, 0], [0.9, 2.6], [0.2, 4.6], [-0.5, 2.4]], 0.7, trim, [0, 3, -0.5], [0, Math.PI / 2, 0]),
  ];
}

/** 하늘로 뻗은 거대한 손. y=0이 손목. */
export function giantHand(main: number, dark: number, curl = 0.35): Placed[] {
  const list: Placed[] = [
    place(loft([{ y: -5, w: 2.4, d: 2 }, { y: -0.6, w: 2.8, d: 2.3 }, { y: -0.5, w: 1.8, d: 1.6 }]), main), rod(1, 1.2, dark, [0, 0, 0], [0, 0, 0], 10),
    place(loft([{ y: 0.4, w: 2.4, d: 1.3 }, { y: 1.4, w: 3.6, d: 1.6 }, { y: 3.4, w: 3.9, d: 1.4 }]), main), box(2.6, 1.8, 0.5, dark, [0, 2.2, 0.75]),
  ];
  const finger = (x: number, y: number, len: number, side: number, c: number) => {
    let [px, py, pz, a] = [x, y, 0, 0];
    for (let i = 0; i < 3; i++) {
      const l = len * (1 - i * 0.18);
      a += c * (i ? 1 : 0.5);
      const [dy, dz] = [Math.cos(a) * l, Math.sin(a) * l];
      list.push(place(new THREE.CylinderGeometry(0.42, 0.42, 0.8, 8), dark, [px, py, pz], [0, 0, Math.PI / 2]));
      list.push(place(loft([{ y: 0.15, w: 0.75, d: 0.75 }, { y: l * 0.55, w: 0.82, d: 0.85 }, { y: l * 0.92, w: 0.56, d: 0.6 }]), main, [px, py, pz], [a, 0, side]));
      px -= Math.sin(side) * l; py += dy; pz += dz;
    }
  };
  [-1.45, -0.48, 0.48, 1.45].forEach((x, i) => finger(x, 3.6, [1.5, 1.8, 1.7, 1.3][i]!, -x * 0.09, curl * (1 + i * 0.12)));
  finger(2, 1.4, 1.5, -0.9, curl * 0.8);
  return list;
}

/** 얼음 속이나 무덤에 서 있는 낡은 기체. 키 약 1(scale로 키운다). */
export function husk(main: number, dark: number): Placed[] {
  const s = 0.1;
  return [
    place(loft([{ y: 5 * s, w: 1.7 * s, d: 1.2 * s }, { y: 6.6 * s, w: 2.3 * s, d: 1.6 * s }, { y: 8 * s, w: 3.1 * s, d: 1.8 * s }, { y: 8.5 * s, w: 1.6 * s, d: 1.2 * s }]), main),
    place(loft([{ y: 8.5 * s, w: 0.8 * s, d: 0.9 * s }, { y: 9.3 * s, w: 1.1 * s, d: 1.2 * s }, { y: 9.9 * s, w: 0.7 * s, d: 0.8 * s }]), main),
    box(1.9 * s, 0.9 * s, 1.3 * s, dark, [0, 4.9 * s, 0]),
    ...[-1, 1].flatMap((k) => [
      place(loft([{ y: -0.7 * s, w: 1.3 * s, d: 1.3 * s }, { y: 0.8 * s, w: 1.6 * s, d: 1.5 * s }]), main, [k * 2.1 * s, 7.9 * s, 0], [0, 0, k * 0.25]),
      place(loft([{ y: 0, w: 0.6 * s, d: 0.6 * s }, { y: 1.9 * s, w: 0.8 * s, d: 0.8 * s }]), dark, [k * 2.5 * s, 5.4 * s, 0]), place(loft([{ y: 0, w: 0.7 * s, d: 0.7 * s }, { y: 1.9 * s, w: 1.1 * s, d: 1 * s }]), main, [k * 2.6 * s, 3.4 * s, 0.3 * s], [0.12, 0, 0]),
      place(loft([{ y: 2.5 * s, w: 0.9 * s, d: 1 * s }, { y: 4.7 * s, w: 1.2 * s, d: 1.2 * s }]), dark, [k * 0.7 * s, 0, 0]), place(loft([{ y: 0, w: 1.3 * s, d: 2 * s, z: 0.3 * s }, { y: 0.4 * s, w: 1.1 * s, d: 1.5 * s }, { y: 1.2 * s, w: 1 * s, d: 1.1 * s }, { y: 2.6 * s, w: 1.3 * s, d: 1.3 * s }]), main, [k * 0.75 * s, 0, 0]),
    ]),
  ];
}
