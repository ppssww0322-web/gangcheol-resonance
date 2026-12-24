import * as THREE from 'three';
import type { ProjectileKind } from '../data/types';
import { blade } from './parts';

/**
 * 날아가는 것의 생김새. 기술마다 모양이 달라 멀리서도 무엇이 오는지 알 수 있다.
 * +z가 나아가는 쪽이다. 밝은 몸통 위에 먹선(뒤집은 껍데기)을 두른다. 판정에는 영향을 주지 않는다.
 */
const PAPER = new THREE.Color(0xf4f2e8);
const INK = 0x0b0e10;

export interface ShotModel {
  readonly root: THREE.Group;
  /** t는 나타난 뒤 지난 프레임, time은 초. */
  update(t: number, time: number): void;
  dispose(): void;
}

type V2 = readonly (readonly [number, number])[];
/** 납작한 날개꼴: 뿌리에서 끝까지 휘어지는 깃. */
const FEATHER: V2 = [[0, -0.5], [0.16, -0.2], [0.2, 0.2], [0.08, 0.75], [0, 1], [-0.07, 0.6], [-0.05, 0], [-0.03, -0.4]];
const crescent = (r: number, thick: number, from: number, to: number, n = 14): V2 => {
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const a = from + ((to - from) * i) / n; out.push([Math.cos(a) * r, Math.sin(a) * r]); }
  for (let i = n; i >= 0; i--) { const a = from + ((to - from) * i) / n; const w = r - thick * Math.sin((Math.PI * i) / n); out.push([Math.cos(a) * w, Math.sin(a) * w]); }
  return out;
};

export function createShot(kind: ProjectileKind, r: number, glow: THREE.Color): ShotModel {
  const root = new THREE.Group();
  const trash: { dispose(): void }[] = [];
  const mat = (color: THREE.ColorRepresentation, side: THREE.Side = THREE.DoubleSide) => { const m = new THREE.MeshBasicMaterial({ color, side }); trash.push(m); return m; };
  const light = mat(PAPER.clone().lerp(glow, 0.35));
  const deep = mat(glow.clone());
  const ink = mat(INK, THREE.BackSide);
  const dark = mat(INK);
  const put = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = root, line = 1.14): THREE.Mesh => {
    trash.push(g);
    const mesh = new THREE.Mesh(g, m);
    if (line) { const o = new THREE.Mesh(g, ink); o.scale.setScalar(line); mesh.add(o); }
    parent.add(mesh);
    return mesh;
  };
  /** blade()는 xy평면에 놓이므로 +z로 눕힌다. */
  const flat = (p: V2, thick: number, size: number) => blade(p.map(([x, y]) => [x * size, y * size] as const), thick).rotateX(Math.PI / 2);
  let move: (t: number, time: number) => void = () => {};

  switch (kind.look) {
    case 'fist': {
      const fist = new THREE.Group();
      put(new THREE.BoxGeometry(r * 0.9, r * 0.8, r * 0.7), light, fist);
      for (let i = 0; i < 4; i++) put(new THREE.BoxGeometry(r * 0.2, r * 0.75, r * 0.35), deep, fist).position.set(r * (i - 1.5) * 0.23, 0, r * 0.45);
      root.add(fist);
      move = (_t, time) => { fist.rotation.z = time * 9; };
      break;
    }
    case 'petal':
      for (let i = 0; i < 3; i++) put(flat([[0, -0.6], [0.35, 0], [0, 0.9], [-0.35, 0]], 0.04, r), i ? deep : light).rotation.z = (i * Math.PI * 2) / 3;
      move = (_t, time) => { root.children.forEach((c, i) => { c.rotation.z = (i * Math.PI * 2) / 3 + time * 14; }); };
      break;
    case 'hoop': {
      const hoop = new THREE.Group();
      put(new THREE.TorusGeometry(r * 0.8, r * 0.1, 5, 22).rotateX(Math.PI / 2), light, hoop, 0);
      const tongue = new THREE.ConeGeometry(r * 0.17, r * 0.6, 4).rotateX(Math.PI / 2);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const m = put(tongue, deep, hoop);
        m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
        m.rotation.y = -a + 0.5;
      }
      root.add(hoop);
      root.rotation.z = 0.25;
      move = (_t, time) => { hoop.rotation.y = time * 17; };
      break;
    }
    case 'slag': case 'flame': case 'foxfire': {
      const tail = kind.look === 'foxfire' ? 3 : 2;
      for (let i = 0; i <= tail; i++) put(kind.look === 'slag' ? new THREE.IcosahedronGeometry(r * (0.7 - i * 0.2), 0) : new THREE.OctahedronGeometry(r * (0.7 - i * 0.16), 0).scale(0.8, 0.9, 1.7), i ? deep : light);
      move = (_t, time) => {
        root.children.forEach((c, i) => {
          c.position.set(Math.sin(time * 16 + i * 1.7) * r * 0.16 * i, Math.cos(time * 13 + i * 2.1) * r * 0.2 * i, -i * r * 0.62);
          c.rotation.z = time * (7 + i * 2);
          if (kind.look !== 'slag') c.scale.setScalar(0.85 + 0.25 * Math.sin(time * 30 + i));
        });
      };
      break;
    }
    case 'shard': put(new THREE.OctahedronGeometry(r, 0).scale(0.3, 0.3, 1.7), light); move = (_t, time) => { root.children[0]!.rotation.z = time * 6; }; break;
    case 'feather': {
      // 도는 깃날은 날 끝이 도는 쪽을 향한다.
      const m = put(flat(FEATHER, 0.03, r * (kind.orbit ? 2 : 1.6)), dark, root, 0);
      put(flat(FEATHER, 0.045, r * (kind.orbit ? 1.3 : 1)), deep, m, 0);
      if (!kind.orbit) move = (_t, time) => { m.rotation.z = time * 20; };
      else move = (_t, time) => { m.rotation.z = Math.sin(time * 8) * 0.5; };
      break;
    }
    case 'crescent': {
      const tilt = new THREE.Group();
      put(blade(crescent(r * 1.5, r * 0.75, 0.15, Math.PI - 0.15), 0.05).rotateX(Math.PI / 2), dark, tilt, 0).position.z = -r;
      put(blade(crescent(r * 1.42, r * 0.42, 0.25, Math.PI - 0.25), 0.09).rotateX(Math.PI / 2), light, tilt, 0).position.z = -r;
      tilt.rotation.z = 0.5;
      root.add(tilt);
      break;
    }
    case 'bullet': put(new THREE.CylinderGeometry(r * 0.32, r * 0.42, r * 2, 7).rotateX(Math.PI / 2), deep); put(new THREE.ConeGeometry(r * 0.4, r * 1.1, 7).rotateX(Math.PI / 2), light).position.z = r * 1.5; move = (_t, time) => { root.rotation.z = time * 20; }; root.rotation.order = 'YXZ'; break;
    case 'mine': {
      put(new THREE.CylinderGeometry(0.34, 0.46, 0.12, 8), dark, root, 0).position.y = 0.06;
      const eye = put(new THREE.SphereGeometry(0.15, 8, 6), deep, root, 1.25);
      eye.position.y = 0.16;
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const m = put(new THREE.ConeGeometry(0.06, 0.3, 4), light, root, 0); m.position.set(Math.cos(a) * 0.42, 0.14, Math.sin(a) * 0.42); m.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); }
      move = (t) => { eye.scale.setScalar(t % 30 < 8 ? 1.5 : 0.8); root.position.y = Math.min(0, t / 14 - 1) * -1.4; };
      break;
    }
    case 'spark': put(flat([[0, 1.5], [0.35, 0.25], [0.1, 0.3], [0.3, -1.3], [-0.35, -0.05], [-0.08, -0.1]], 0.05, r), light); move = (_t, time) => { root.children[0]!.rotation.z = Math.floor(time * 24) * 1.3; }; break;
    case 'plume': { const m = put(flat(FEATHER, 0.04, r * 1.6), light); move = (_t, time) => { m.rotation.z = time * 5; }; break; }
    case 'thunder': break; // 고리는 battleView가 입자로 그린다.
    case 'twister': {
      for (let i = 0; i < 7; i++) {
        const w = r * (0.35 + i * 0.16);
        const m = put(new THREE.TorusGeometry(w, 0.07 + i * 0.012, 4, 14, Math.PI * 1.55).rotateX(Math.PI / 2), i % 2 ? deep : light, root, 0);
        m.position.y = -0.95 + i * 0.46;
      }
      move = (t, time) => { root.children.forEach((c, i) => { c.rotation.set(0.14 * Math.sin(time * 6 + i), time * (15 - i) + i, 0); c.position.x = Math.sin(time * 5 + i * 0.7) * 0.16 * i * 0.5; c.scale.setScalar(Math.min(1, t / 10)); }); };
      break;
    }
    case 'gust':
      for (let i = 0; i < 3; i++) { const m = put(blade(crescent((kind.width ?? 1) / 10000 * (1 - i * 0.22), 0.3, 0.35, Math.PI - 0.35), 0.05).rotateX(Math.PI / 2), i === 1 ? deep : light, root, 0); m.position.set(0, (i - 1) * 0.55, -1.3 - i * 0.3); }
      move = (_t, time) => { root.children.forEach((c, i) => { c.rotation.z = Math.sin(time * 18 + i * 2) * 0.13; }); };
      break;
    case 'card': put(new THREE.BoxGeometry(r * 0.9, r * 0.06, r * 1.5), light); put(new THREE.OctahedronGeometry(r * 0.3, 0).scale(1, 0.4, 1), deep, root, 0); move = (_t, time) => { root.rotation.z = time * 11; }; root.rotation.order = 'YXZ'; break;
    case 'ripple': for (let i = 0; i < 2; i++) put(new THREE.TorusGeometry(r * (0.9 - i * 0.4), r * 0.12, 4, 18), i ? deep : light, root, 0).position.z = -i * r * 0.5; move = (t) => { root.children.forEach((c, i) => c.scale.setScalar(0.75 + 0.3 * Math.sin(t * 0.4 + i * 2))); }; break;
    case 'tide': {
      // 앞으로 말리는 물마루. 단면을 옆으로 길게 뽑아 만든다.
      const wide = (kind.width ?? 0) / 10000;
      const curl: V2 = [[-1.5, 0], [-0.7, 0.55], [-0.15, 1.35], [0.45, 1.75], [0.95, 1.6], [1.1, 1.2], [0.75, 1.35], [0.4, 1.15], [0.3, 0.6], [0.55, 0]];
      const shape = new THREE.Shape(curl.map(([x, y]) => new THREE.Vector2(x, y)));
      const g = new THREE.ExtrudeGeometry(shape, { depth: wide * 2, steps: 12, bevelEnabled: false }).translate(0, 0, -wide);
      const p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) { const e = p.getZ(i) / wide; const k = (1 - e * e * 0.55) * (1 + 0.12 * Math.sin(p.getZ(i) * 3.1)); p.setXYZ(i, p.getX(i) * k - e * e * 0.9, p.getY(i) * k, p.getZ(i)); }
      g.rotateY(-Math.PI / 2);
      put(g, deep, root, 0);
      // 물결 결: 앞면을 따라 휘는 밝은 줄과 어두운 줄.
      const crest = (x: number, y: number, thick: number, m: THREE.Material) => {
        const line = new THREE.CatmullRomCurve3(Array.from({ length: 15 }, (_, i) => {
          const z = (i / 7 - 1) * wide * 0.98;
          const e = z / wide;
          const k = (1 - e * e * 0.55) * (1 + 0.12 * Math.sin(z * 3.1));
          return new THREE.Vector3(-z, y * k + Math.sin(i * 2.1 + y * 4) * 0.05, x * k - e * e * 0.9);
        }));
        put(new THREE.TubeGeometry(line, 28, thick, 4), m, root, 0);
      };
      crest(0.95, 1.55, 0.13, light); crest(0.42, 0.95, 0.045, light); crest(0.38, 0.55, 0.03, dark); crest(0.5, 0.2, 0.06, light);
      crest(-0.45, 1, 0.05, light); crest(-0.95, 0.42, 0.035, dark); crest(-0.7, 0.68, 0.03, light);
      const shell = new THREE.Mesh(g, ink);
      shell.scale.set(1.02, 1.05, 1.12);
      root.add(shell);
      const drop = new THREE.OctahedronGeometry(0.2, 0);
      for (let i = 0; i < 13; i++) put(drop, light, root, 0).userData['i'] = i;
      move = (t, time) => {
        root.scale.set(Math.min(1, 0.4 + t / 16), Math.min(1, t / 9) * (0.95 + 0.06 * Math.sin(time * 12)), 1);
        for (const c of root.children) { const i = c.userData['i'] as number | undefined; if (i === undefined) continue; const e = (i - 6) / 6; c.position.set(e * wide * 0.95, (1.75 + Math.abs(Math.sin(time * 9 + i * 1.9)) * 0.45) * (1 - e * e * 0.5), 0.8 - e * e); c.rotation.set(time * 9 + i, time * 7, 0); }
      };
      break;
    }
    case 'disc': {
      const d = new THREE.Group();
      put(new THREE.CylinderGeometry(r, r * 0.75, 0.14, 6), deep, d);
      put(new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.22, 6), light, d, 0);
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; const m = put(new THREE.ConeGeometry(0.13, 0.5, 4).rotateX(Math.PI / 2), light, d, 0); m.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); m.rotation.y = a + 1.2; }
      root.add(d);
      root.rotation.z = 0.2;
      move = (_t, time) => { d.rotation.y = time * 22; };
      break;
    }
    case 'dark': put(new THREE.IcosahedronGeometry(r * 0.7, 1), dark, root, 0); put(new THREE.TorusGeometry(r, r * 0.09, 4, 20), light, root, 0); move = (_t, time) => { root.children[1]!.rotation.set(time * 5, time * 3, 0); }; break;
    case 'arc': {
      const g = put(blade(crescent(r * 1.6, r * 0.6, 0.35, Math.PI - 0.35), 0.14).rotateX(Math.PI / 2), dark, root, 0);
      g.position.z = -r * 1.2;
      const edge = put(blade(crescent(r * 1.62, r * 0.22, 0.35, Math.PI - 0.35), 0.17).rotateX(Math.PI / 2), deep, root, 0);
      edge.position.z = -r * 1.2;
      for (const x of [-0.7, 0, 0.7]) { const m = put(new THREE.ConeGeometry(r * 0.18, r * 0.8, 4).rotateX(Math.PI / 2), light, root, 0); m.position.set(x * r, 0, r * (0.7 - Math.abs(x) * 0.6)); }
      const hold = kind.hold ?? 0;
      move = (t, time) => { const k = Math.min(1, t / 12); root.scale.setScalar(k); root.position.y = t < hold ? Math.sin(time * 9) * 0.1 : 0; };
      break;
    }
    default: put(new THREE.OctahedronGeometry(r * 0.6, 0).scale(0.55, 0.8, 2.2), light);
  }
  const holder = new THREE.Group();
  holder.add(root);
  return { root: holder, update: (t, time) => move(t, time), dispose: () => { for (const x of trash) x.dispose(); } };
}
