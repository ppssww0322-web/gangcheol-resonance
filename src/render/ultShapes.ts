import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { blade, loft } from './parts';
import { TAU } from './ultKit';

/** 필살기에 나오는 커다란 모양들. 모두 새로 그린 것이며 크기는 약 1m로 맞춰 두고 쓸 때 키운다. */
type P3 = readonly [number, number, number];
const put = (g: THREE.BufferGeometry, at: P3 = [0, 0, 0], rot: P3 = [0, 0, 0], scale: P3 = [1, 1, 1]): THREE.BufferGeometry => {
  const r = (g.index ? g.toNonIndexed() : g).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)));
  for (const n of Object.keys(r.attributes)) if (n !== 'position') r.deleteAttribute(n);
  r.computeVertexNormals();
  return r;
};
const join = (list: THREE.BufferGeometry[]): THREE.BufferGeometry => { const g = mergeGeometries(list)!; for (const x of list) x.dispose(); return g; };
const block = (w: number, h: number, d: number) => loft([{ y: -h / 2, w: w * 0.86, d: d * 0.86 }, { y: -h * 0.3, w, d }, { y: h * 0.3, w, d }, { y: h / 2, w: w * 0.86, d: d * 0.86 }]);

/** 주먹. 앞이 +z. */
export const fist = () => join([
  put(block(0.92, 0.8, 0.6), [0, 0, -0.1]),
  ...[0, 1, 2, 3].flatMap((i) => [put(block(0.22, 0.5, 0.34), [-0.345 + i * 0.23, 0.14, 0.32]), put(block(0.21, 0.32, 0.4), [-0.345 + i * 0.23, -0.23, 0.2])]),
  put(block(0.24, 0.26, 0.6), [-0.5, -0.12, 0.12], [0, 0.35, 0]),
  put(block(0.74, 0.66, 0.5), [0, 0, -0.62]), put(block(1.02, 0.9, 0.26), [0, 0, -0.92]),
]);
/** 꽃잎. 뿌리가 원점, 위로 1m. */
export const petal = () => {
  const g = blade([[0, 0], [0.2, 0.18], [0.36, 0.5], [0.3, 0.78], [0.1, 0.94], [0, 1.08], [-0.1, 0.94], [-0.3, 0.78], [-0.36, 0.5], [-0.2, 0.18]], 0.05);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - Math.sin(p.getY(i) * 2.4) * 0.22 + Math.abs(p.getX(i)) * 0.5);
  return put(g);
};
/** 망치. 자루 끝이 원점, 머리가 위. */
export const hammer = () => join([
  put(new THREE.CylinderGeometry(0.05, 0.06, 1, 7), [0, 0.5, 0]),
  put(block(0.42, 0.42, 0.62), [0, 1.05, 0]), put(block(0.52, 0.52, 0.16), [0, 1.05, 0.38]), put(block(0.52, 0.52, 0.16), [0, 1.05, -0.38]),
  put(new THREE.TorusGeometry(0.08, 0.025, 4, 8), [0, 0.02, 0]),
]);
/** 얼음 창. 촉이 -y(아래). */
export const lance = () => join([
  put(new THREE.ConeGeometry(0.12, 0.5, 5), [0, -0.75, 0], [Math.PI, 0, 0]),
  put(new THREE.CylinderGeometry(0.12, 0.05, 0.14, 5), [0, -0.43, 0]),
  put(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 5), [0, 0.2, 0]),
  ...[0, 1, 2, 3].map((i) => put(blade([[0.04, -0.4], [0.3, -0.12], [0.1, -0.16], [0.05, 0]], 0.03), [0, 0, 0], [0, (i * Math.PI) / 2, 0])),
]);
export const crystal = () => put(new THREE.OctahedronGeometry(1, 0), [0, 0, 0], [0, 0.4, 0], [0.7, 1.25, 0.7]);
/** 큰 날개 한쪽. 뿌리가 원점, +x로 펼쳐진다. */
export const wing = () => join([0, 1, 2, 3, 4, 5, 6].flatMap((i) => {
  const a = 0.95 - i * 0.27;
  const n = 1.05 - Math.abs(i - 2) * 0.09;
  return [put(blade([[0, 0.02], [0.35, 0.09], [0.8, 0.08], [1, -0.02], [0.75, -0.08], [0.3, -0.07]], 0.03), [0, 0, i * 0.012], [0, 0, a], [n, n, 1])];
}));
/** 눈꼴 칼자국. 가운데가 굵고 양 끝이 뾰족하다. x로 길다. */
export const slash = () => put(new THREE.OctahedronGeometry(1, 0), [0, 0, 0], [0, 0, 0], [1, 0.03, 0.03]);
/** 긴 포신. +z로 뻗고 뒤 끝이 원점. */
export const cannon = () => join([
  put(new THREE.CylinderGeometry(0.13, 0.17, 1.7, 9), [0, 0, 0.95], [Math.PI / 2, 0, 0]),
  put(new THREE.CylinderGeometry(0.23, 0.2, 0.28, 9), [0, 0, 1.85], [Math.PI / 2, 0, 0]),
  put(block(0.5, 0.5, 0.7), [0, 0, 0]), put(block(0.2, 0.2, 0.55), [0, 0.32, 0.15]),
  ...[0.5, 0.9, 1.3].map((z) => put(new THREE.TorusGeometry(0.2, 0.045, 4, 9), [0, 0, z])),
  ...[-1, 1].map((x) => put(blade([[0, 0], [0.45, -0.3], [0.55, -0.75], [0.2, -0.4]], 0.06), [x * 0.2, -0.1, -0.1], [0, x > 0 ? 0 : Math.PI, 0])),
]);
/** 북. 가죽이 +z를 본다. */
export const drum = () => join([
  put(new THREE.CylinderGeometry(0.5, 0.5, 0.5, 14), [0, 0, 0], [Math.PI / 2, 0, 0]),
  put(new THREE.TorusGeometry(0.5, 0.06, 5, 14), [0, 0, 0.26]), put(new THREE.TorusGeometry(0.5, 0.06, 5, 14), [0, 0, -0.26]),
  ...[0, 1, 2].map((i) => put(new THREE.OctahedronGeometry(0.12, 0), [Math.cos((i / 3) * TAU + 0.5) * 0.22, Math.sin((i / 3) * TAU + 0.5) * 0.22, 0.27], [0, 0, 0], [1, 1, 0.4])),
]);
/** 용 머리. 앞이 +z. */
export const dragonHead = () => join([
  put(block(0.62, 0.34, 0.95), [0, 0.16, 0.2], [0.12, 0, 0]), put(block(0.42, 0.26, 0.6), [0, 0.14, 0.72], [0.1, 0, 0]),
  put(block(0.46, 0.16, 0.95), [0, -0.24, 0.36], [0.42, 0, 0]),
  ...[-1, 1].flatMap((x) => [
    put(blade([[0, 0], [0.14, 0.3], [0.05, 0.62], [0.34, 0.95], [-0.12, 0.7], [-0.1, 0.3]], 0.07), [x * 0.2, 0.3, -0.15], [-0.95, x * 0.25, 0]),
    put(new THREE.ConeGeometry(0.06, 0.3, 4), [x * 0.16, -0.08, 0.9], [Math.PI, 0, 0]), put(new THREE.ConeGeometry(0.05, 0.24, 4), [x * 0.18, -0.08, 0.6], [Math.PI, 0, 0]),
    put(blade([[0, 0], [0.4, 0.22], [0.75, 0.1], [0.42, 0]], 0.05), [x * 0.28, 0, -0.1], [0, x > 0 ? 0.9 : Math.PI - 0.9, 0]),
  ]),
]);
/** 용 몸통 한 마디. */
export const dragonLink = () => join([put(new THREE.CylinderGeometry(0.34, 0.4, 0.62, 7), [0, 0, 0], [Math.PI / 2, 0, 0]), put(new THREE.ConeGeometry(0.13, 0.5, 4), [0, 0.45, -0.1], [-0.6, 0, 0], [0.5, 1, 1.4])]);
/** 꼬리. 뿌리가 원점, 위로 자라며 앞(+z)으로 휜다. */
export const tail = () => {
  const g = new THREE.CylinderGeometry(1, 1, 1, 6, 12);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const u = p.getY(i) + 0.5;
    const w = 0.075 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.13)) ** 0.8;
    p.setXYZ(i, p.getX(i) * w, u - u * u * 0.18, p.getZ(i) * w + Math.sin(u * 5.2) * 0.13 + u * u * 0.18);
  }
  return put(g);
};
/** 문짝 한쪽. 안쪽 모서리가 x=0, 바깥으로 +x. 높이 1. */
export const gate = () => join([
  put(block(0.56, 1, 0.1), [0.28, 0.5, 0]), put(block(0.42, 0.82, 0.08), [0.28, 0.5, 0.06]),
  ...[0, 1, 2, 3].map((i) => put(new THREE.TorusGeometry(0.12, 0.022, 4, 9, Math.PI), [0.17 + (i % 2) * 0.2, 0.2 + i * 0.19, 0.11])),
  put(blade([[0, 0], [0.56, 0], [0.5, 0.1], [0.28, 0.2], [0, 0.32]], 0.12), [0, 1, 0]),
]);
/** 부서진 고리 조각. */
export const ringPiece = () => join([
  put(new THREE.TorusGeometry(1, 0.07, 5, 9, 0.86), [0, 0, 0], [0, 0, 0], [1, 1, 1.6]),
  ...[0.15, 0.43, 0.7].map((a) => put(new THREE.ConeGeometry(0.06, 0.26, 4), [Math.cos(a) * 1.13, Math.sin(a) * 1.13, 0], [0, 0, a - Math.PI / 2])),
]);
/** 할퀸 자국 하나. 위에서 아래로 휜다. */
export const claw = () => blade([[0, 1], [0.13, 0.4], [0.13, -0.3], [-0.08, -1], [0.04, -0.3], [0.03, 0.4]], 0.05);
