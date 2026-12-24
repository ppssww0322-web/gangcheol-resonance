import * as THREE from 'three';

/**
 * 메카 부품 공방. 모든 부품은 "단면(Ring)을 이은 곡면"에서 나온다.
 * 각도(도)는 0 = 정면(+z), 90 = 바깥(+x), 180 = 등 뒤. 왼쪽만 만들면 builder가 오른쪽을 거울처럼 뒤집는다.
 */

/** 높이 y의 단면. w 너비, d 깊이, x·z 중심 이동, n 모서리(2 타원, 3~5 각진 네모, 1.4 마름모). */
export interface Ring { readonly y: number; readonly w: number; readonly d: number; readonly x?: number; readonly z?: number; readonly n?: number }
export type V3 = readonly [number, number, number];
type P3 = [number, number, number];

/** 곡면을 얼마나 잘게 나눌지. 화질 "하"에서는 줄인다. */
let detail = 1;
export function setDetail(v: number): void { detail = v; }
const cut = (n: number, least: number) => Math.max(least, Math.round(n * detail));

/** 삼각형을 모으는 통. */
class Soup {
  readonly pos: number[] = [];
  tri(a: P3, b: P3, c: P3): void { this.pos.push(...a, ...b, ...c); }
  quad(a: P3, b: P3, c: P3, d: P3): void { this.tri(a, b, c); this.tri(a, c, d); }
  /** inside에서 멀어지는 쪽을 바깥으로 삼아 면을 놓는다. */
  away(inside: P3, a: P3, b: P3, c: P3): void {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const;
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] as const;
    const o = [(a[0] + b[0] + c[0]) / 3 - inside[0], (a[1] + b[1] + c[1]) / 3 - inside[1], (a[2] + b[2] + c[2]) / 3 - inside[2]] as const;
    if (n[0] * o[0] + n[1] * o[1] + n[2] * o[2] >= 0) this.tri(a, b, c);
    else this.tri(a, c, b);
  }
  done(): THREE.BufferGeometry {
    return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
  }
}

const spline = (a: number, b: number, c: number, d: number, t: number) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

/** 단면들 사이를 부드럽게 이어 t(0~1) 위치의 단면을 구한다. */
function ringAt(rings: readonly Ring[], t: number): Required<Ring> {
  const last = rings.length - 1;
  const f = Math.min(0.99999, Math.max(0, t)) * last;
  const i = Math.floor(f);
  const [a, b, c, d] = [rings[Math.max(0, i - 1)]!, rings[i]!, rings[i + 1]!, rings[Math.min(last, i + 2)]!];
  const mix = (k: keyof Ring, base: number) => spline(a[k] ?? base, b[k] ?? base, c[k] ?? base, d[k] ?? base, f - i);
  return { y: mix('y', 0), w: Math.max(0.001, mix('w', 0)), d: Math.max(0.001, mix('d', 0)), x: mix('x', 0), z: mix('z', 0), n: Math.max(1.05, mix('n', 2.6)) };
}

/** 단면 r의 각도 a(라디안)에서 겉으로 out만큼 떨어진 점. */
function onRing(r: Required<Ring>, a: number, out: number): P3 {
  const s = Math.sin(a);
  const c = Math.cos(a);
  const e = 2 / r.n;
  const ux = Math.sign(s) * Math.abs(s) ** e;
  const uz = Math.sign(c) * Math.abs(c) ** e;
  const nx = (Math.sign(ux) * Math.abs(ux) ** (r.n - 1)) / r.w;
  const nz = (Math.sign(uz) * Math.abs(uz) ** (r.n - 1)) / r.d;
  const l = Math.hypot(nx, nz) || 1;
  return [r.x + (r.w / 2) * ux + (nx / l) * out, r.y, r.z + (r.d / 2) * uz + (nz / l) * out];
}

/** 속이 찬 곡면 덩어리. 안쪽 골격과 몸통. facets를 주면 그만큼 각지게 깎는다. */
export function hull(rings: readonly Ring[], o: { seg?: number; steps?: number } = {}): THREE.BufferGeometry {
  const soup = new Soup();
  const seg = cut(o.seg ?? 14, 6);
  const rows = (rings.length - 1) * cut(o.steps ?? 2, 1);
  const up = rings[0]!.y <= rings[rings.length - 1]!.y;
  const grid = Array.from({ length: rows + 1 }, (_, i) => {
    const r = ringAt(rings, i / rows);
    return Array.from({ length: seg }, (_, j) => onRing(r, ((j + 0.5) / seg) * Math.PI * 2, 0));
  });
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < seg; j++) {
      const k = (j + 1) % seg;
      const [a, b, c, d] = [grid[i]![j]!, grid[i]![k]!, grid[i + 1]![k]!, grid[i + 1]![j]!];
      if (up) soup.quad(a, b, c, d); else soup.quad(a, d, c, b);
    }
  }
  for (const [row, flip] of [[grid[0]!, up], [grid[rows]!, !up]] as const) {
    for (let j = 1; j < seg - 1; j++) if (flip) soup.tri(row[0]!, row[j + 1]!, row[j]!); else soup.tri(row[0]!, row[j]!, row[j + 1]!);
  }
  return soup.done();
}

export interface PlateShape {
  /** [t, 시작 각도, 끝 각도] 목록. t는 단면 위치(0~1). 이 선이 장갑판의 윤곽이 된다. */
  readonly edge: readonly (readonly [number, number, number])[];
  /** 밑바탕 곡면에서 띄운 거리와 두께(m). */
  readonly out?: number;
  readonly thick?: number;
  /** 모서리를 깎는 너비. */
  readonly bevel?: number;
  /** 가운데 세로 능선 높이. */
  readonly ridge?: number;
  /** 뒷면도 만든다(치마·어깨처럼 안쪽이 보이는 판). */
  readonly back?: boolean;
  readonly nu?: number;
  readonly nv?: number;
}

/** 곡면을 따라 휘어진 장갑판. 두께와 깎인 모서리가 있어 판 사이 틈으로 안쪽 골격이 보인다. */
export function plate(rings: readonly Ring[], o: PlateShape): THREE.BufferGeometry {
  const soup = new Soup();
  const { edge, out = 0.004, thick = 0.014, bevel = 0.009, ridge = 0, back = false } = o;
  const nu = cut(o.nu ?? Math.max(3, Math.ceil((edge.length - 1) * 1.5)), 2);
  const nv = cut((o.nv ?? 6) / 2, 1) * 2;
  const t0 = edge[0]![0];
  const t1 = edge[edge.length - 1]![0];
  const span = (t: number): readonly [number, number] => {
    let i = 0;
    while (i < edge.length - 2 && t > edge[i + 1]![0]) i++;
    const [a, b] = [edge[i]!, edge[i + 1]!];
    const k = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0] || 1)));
    return [((a[1] + (b[1] - a[1]) * k) * Math.PI) / 180, ((a[2] + (b[2] - a[2]) * k) * Math.PI) / 180];
  };
  const at = (u: number, v: number, off: number): P3 => {
    const t = t0 + (t1 - t0) * u;
    const [a0, a1] = span(t);
    return onRing(ringAt(rings, t), a0 + (a1 - a0) * v, off + ridge * (1 - Math.abs(2 * v - 1)));
  };
  const gap = (a: P3, b: P3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const bu = Math.min(0.3, bevel / (gap(at(0, 0.5, 0), at(1, 0.5, 0)) || 1));
  // 줄 위치를 윤곽의 꺾이는 점에 맞춰 뾰족한 모양이 뭉개지지 않게 한다.
  const us = Array.from({ length: nu + 1 }, (_, i) => i / nu);
  for (const e of edge.slice(1, -1)) {
    const u = (e[0] - t0) / (t1 - t0);
    let best = 1;
    for (let i = 1; i < nu; i++) if (Math.abs(us[i]! - u) < Math.abs(us[best]! - u)) best = i;
    if (best > 0 && best < nu) us[best] = u;
  }
  us.sort((a, b) => a - b);
  const top: P3[][] = [];
  const rim: P3[][] = [];
  const low: P3[][] = [];
  const core: P3[][] = [];
  for (let i = 0; i <= nu; i++) {
    const u = us[i]!;
    const uu = Math.min(1 - bu, Math.max(bu, u));
    const wide = gap(at(u, 0.25, 0), at(u, 0.75, 0)) * 2;
    const bv = Math.min(0.42, bevel / (wide || 1));
    top.push([]); rim.push([]); low.push([]); core.push([]);
    for (let j = 0; j <= nv; j++) {
      const v = j / nv;
      top[i]!.push(at(uu, bv + (1 - 2 * bv) * v, out + thick));
      rim[i]!.push(at(u, v, out + thick * 0.45));
      low[i]!.push(at(u, v, back ? out : out - 0.012));
      core[i]!.push(at(0.5 + (u - 0.5) * 0.6, 0.5 + (v - 0.5) * 0.6, out));
    }
  }
  const up = ringAt(rings, t0).y <= ringAt(rings, t1).y;
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const q = (g: P3[][], flip: boolean) => {
        const [a, b, c, d] = [g[i]![j]!, g[i]![j + 1]!, g[i + 1]![j + 1]!, g[i + 1]![j]!];
        if (flip) soup.quad(a, b, c, d); else soup.quad(a, d, c, b);
      };
      q(top, up);
      if (back) q(low, !up);
    }
  }
  const loop: [number, number][] = [];
  for (let j = 0; j < nv; j++) loop.push([0, j]);
  for (let i = 0; i < nu; i++) loop.push([i, nv]);
  for (let j = nv; j > 0; j--) loop.push([nu, j]);
  for (let i = nu; i > 0; i--) loop.push([i, 0]);
  loop.forEach(([i, j], k) => {
    const [p, q] = loop[(k + 1) % loop.length]!;
    const inside = core[i]![j]!;
    for (const [g, h] of [[top, rim], [rim, low]] as const) {
      soup.away(inside, g[i]![j]!, h[i]![j]!, h[p]![q]!);
      soup.away(inside, g[i]![j]!, h[p]![q]!, g[p]![q]!);
    }
  });
  return soup.done();
}

/** 장갑 위에 긋는 얇은 띠: 패널 선(어두운 색)이나 빛줄기(발광색). path는 [t, 각도] 목록. */
export function seam(rings: readonly Ring[], path: readonly (readonly [number, number])[], width: number, out: number): THREE.BufferGeometry {
  const soup = new Soup();
  const pts: { p: P3; r: Required<Ring>; a: number }[] = [];
  for (let i = 0; i < path.length - 1; i++) {
    const [a, b] = [path[i]!, path[i + 1]!];
    const n = cut(4, 2);
    for (let k = i ? 1 : 0; k <= n; k++) {
      const r = ringAt(rings, a[0] + ((b[0] - a[0]) * k) / n);
      const ang = ((a[1] + ((b[1] - a[1]) * k) / n) * Math.PI) / 180;
      pts.push({ p: onRing(r, ang, out), r, a: ang });
    }
  }
  const sides = pts.map(({ p, r, a }, i) => {
    const q = pts[Math.min(pts.length - 1, i + 1)]!.p;
    const o = pts[Math.max(0, i - 1)]!.p;
    const dir = new THREE.Vector3(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize();
    const f = onRing(r, a, out + 0.01);
    const normal = new THREE.Vector3(f[0] - p[0], f[1] - p[1], f[2] - p[2]).normalize();
    const s = dir.cross(normal).normalize().multiplyScalar(width / 2);
    return { a: [p[0] + s.x, p[1] + s.y, p[2] + s.z] as P3, b: [p[0] - s.x, p[1] - s.y, p[2] - s.z] as P3, inside: onRing(r, a, out - 0.05) };
  });
  for (let i = 0; i < sides.length - 1; i++) {
    const [s, e] = [sides[i]!, sides[i + 1]!];
    soup.away(s.inside, s.a, s.b, e.b);
    soup.away(s.inside, s.a, e.b, e.a);
  }
  return soup.done();
}

/** 날의 한 마디: 날끝(ax, ay), 등(bx, by), 두께 t, 옆으로 휨 z. */
export type Station = readonly [ax: number, ay: number, bx: number, by: number, t: number, z?: number];
/** 단면이 마름모인 날. 뿔, 칼날, 깃, 꽃잎에 쓴다. xy 평면에서 만들고 z가 두께다. ridge는 능선 위치(0 날끝~1 등). */
export function edge(list: readonly Station[], ridge = 0.5): THREE.BufferGeometry {
  const soup = new Soup();
  const rows = list.map(([ax, ay, bx, by, t, z = 0]) => {
    const mx = ax + (bx - ax) * ridge;
    const my = ay + (by - ay) * ridge;
    return { ring: [[ax, ay, z], [mx, my, z + t / 2], [bx, by, z], [mx, my, z - t / 2]] as P3[], mid: [(ax + bx) / 2, (ay + by) / 2, z] as P3 };
  });
  for (let i = 0; i < rows.length - 1; i++) {
    const [r, s] = [rows[i]!, rows[i + 1]!];
    const inside: P3 = [(r.mid[0] + s.mid[0]) / 2, (r.mid[1] + s.mid[1]) / 2, (r.mid[2] + s.mid[2]) / 2];
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4;
      soup.away(inside, r.ring[j]!, r.ring[k]!, s.ring[k]!);
      soup.away(inside, r.ring[j]!, s.ring[k]!, s.ring[j]!);
    }
  }
  for (const [end, near] of [[rows[0]!, rows[1]!], [rows[rows.length - 1]!, rows[rows.length - 2]!]] as const) {
    soup.away(near.mid, end.ring[0]!, end.ring[1]!, end.ring[2]!);
    soup.away(near.mid, end.ring[0]!, end.ring[2]!, end.ring[3]!);
  }
  return soup.done();
}

/** 돌려 깎은 관절. 축은 x(좌우). 가장자리가 두 단으로 파인 원판이다. */
export function hinge(radius: number, width: number): THREE.BufferGeometry {
  const w = width / 2;
  const p = [[0, -w * 0.7], [radius * 0.55, -w * 0.7], [radius * 0.62, -w], [radius * 0.95, -w], [radius, -w * 0.8], [radius, w * 0.8], [radius * 0.95, w], [radius * 0.62, w], [radius * 0.55, w * 0.7], [0, w * 0.7]] as const;
  return new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), cut(12, 8)).rotateZ(Math.PI / 2).toNonIndexed();
}

/** 두 점을 잇는 막대. r1에서 r2로 굵기가 변한다. */
export function rod(from: V3, to: V3, r1: number, r2 = r1, seg = 8): THREE.BufferGeometry {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const g = new THREE.CylinderGeometry(r2, r1, a.distanceTo(b), cut(seg, 5));
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2).toNonIndexed();
}

/** 휘어진 케이블. */
export function cable(points: readonly V3[], radius: number): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(curve, cut(points.length * 3, 4), radius, cut(7, 5)).toNonIndexed();
}

/** 보석처럼 깎은 발광 코어. 앞(+z)을 본다. */
export function gem(w: number, h: number, d: number, sides = 6): THREE.BufferGeometry {
  const soup = new Soup();
  const ring = (k: number, z: number) => Array.from({ length: sides }, (_, i): P3 => {
    const a = ((i + 0.5) / sides) * Math.PI * 2;
    return [Math.sin(a) * (w / 2) * k, Math.cos(a) * (h / 2) * k, z];
  });
  const [rim, face] = [ring(1, 0), ring(0.62, d)];
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    soup.away([0, 0, 0], rim[i]!, rim[j]!, face[j]!);
    soup.away([0, 0, 0], rim[i]!, face[j]!, face[i]!);
    soup.away([0, 0, 0], face[i]!, face[j]!, [0, 0, d * 1.15]);
  }
  return soup.done();
}
