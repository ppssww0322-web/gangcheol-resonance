import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/** 모서리를 깎은 단면 하나. y 높이, w 너비, d 깊이, c 모서리 깎기, x·z 중심 이동. */
export interface Ring { y: number; w: number; d: number; c?: number; x?: number; z?: number }

/** 단면들을 이어 장갑 덩어리를 만든다. 팔다리, 몸통, 머리의 기본 부품. */
export function loft(rings: readonly Ring[]): THREE.BufferGeometry {
  const loops = rings.map(({ y, w, d, c = Math.min(w, d) * 0.28, x = 0, z = 0 }) => {
    const hw = w / 2;
    const hd = d / 2;
    return [[hw, hd - c], [hw - c, hd], [c - hw, hd], [-hw, hd - c], [-hw, c - hd], [c - hw, -hd], [hw - c, -hd], [hw, c - hd]]
      .map(([px, pz]) => new THREE.Vector3(px! + x, y, pz! + z));
  });
  const pos: number[] = [];
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => pos.push(...a.toArray(), ...b.toArray(), ...c.toArray());
  const up = rings[0]!.y < rings[rings.length - 1]!.y;
  const face = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => (up ? tri(a, b, c) : tri(a, c, b));
  for (let r = 0; r < loops.length - 1; r++) {
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      const [a, b, c, d] = [loops[r]![i]!, loops[r]![j]!, loops[r + 1]![j]!, loops[r + 1]![i]!];
      face(a, c, b);
      face(a, d, c);
    }
  }
  const first = loops[0]!;
  const last = loops[loops.length - 1]!;
  for (let i = 1; i < 7; i++) {
    face(first[0]!, first[i]!, first[i + 1]!);
    face(last[0]!, last[i + 1]!, last[i]!);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** 옆모습(x, y)을 두께만큼 밀어낸 판. 뿔, 날, 장식판에 쓴다. */
export function blade(points: readonly (readonly [number, number])[], thickness: number): THREE.BufferGeometry {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const bevel = thickness * 0.35;
  const g = new THREE.ExtrudeGeometry(shape, { depth: thickness - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 });
  g.translate(0, 0, bevel - thickness / 2);
  return g;
}

/** 관절 원통. 축은 x(좌우). */
export function joint(radius: number, width: number): THREE.BufferGeometry {
  return new THREE.CylinderGeometry(radius, radius, width, 10).rotateZ(Math.PI / 2);
}

export interface Placed { geometry: THREE.BufferGeometry; color: number }

export function place(geometry: THREE.BufferGeometry, color: number, at: readonly [number, number, number] = [0, 0, 0], rot: readonly [number, number, number] = [0, 0, 0], scale: readonly [number, number, number] = [1, 1, 1]): Placed {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...at),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
    new THREE.Vector3(...scale),
  );
  const g = (geometry.index ? geometry.toNonIndexed() : geometry.clone()).applyMatrix4(m);
  if (m.determinant() < 0) {
    // 좌우로 뒤집으면 면이 안쪽을 보므로 삼각형 순서를 되돌린다.
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i += 3) {
      const b = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)] as const;
      p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2));
      p.setXYZ(i + 2, ...b);
    }
  }
  for (const name of Object.keys(g.attributes)) if (name !== 'position') g.deleteAttribute(name);
  g.computeVertexNormals();
  return { geometry: g, color };
}

/** 같은 뼈에 붙은 부품을 한 덩어리로 합쳐 그리기 횟수를 줄인다. 외곽선용 부드러운 법선도 넣는다. */
export function mergeParts(parts: readonly Placed[]): THREE.BufferGeometry {
  const color = new THREE.Color();
  const list = parts.map(({ geometry, color: hex }) => {
    const n = geometry.getAttribute('position').count;
    color.set(hex);
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) color.toArray(colors, i * 3);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const welded = new THREE.BufferGeometry().setAttribute('position', geometry.getAttribute('position').clone());
    const smooth = mergeVertices(welded, 1e-4);
    smooth.computeVertexNormals();
    const index = smooth.index!;
    const normal = smooth.getAttribute('normal');
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) out.set([normal.getX(index.getX(i)), normal.getY(index.getX(i)), normal.getZ(index.getX(i))], i * 3);
    geometry.setAttribute('aSmooth', new THREE.BufferAttribute(out, 3));
    return geometry;
  });
  return mergeGeometries(list)!;
}
