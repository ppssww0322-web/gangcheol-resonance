import * as THREE from 'three';
import { loft, place, type Placed } from '../parts';
import { createShatteredCore } from '../shatteredCore';
import { RAD, type StageKit, TAU, type V3 } from './kit';
import { beam, box, cone, gear, giantHand, giantHead, husk, plate, puff, rock, rod, tiledRoof } from './props';
import type { StageLook } from './index';

/** 4. 빙하 연구소 — 얼음 속에 갇힌 로봇, 오로라, 눈보라. */
export function icelab(k: StageKit): StageLook {
  k.u.uHaze.value.set(0x7fb2cc);
  k.u.uHazeAt.value.set(26, 84, -20, -40);
  k.sky(`c = mix(vec3(0.60, 0.80, 0.86), vec3(0.16, 0.36, 0.55), smoothstep(-0.02, 0.2, el)); c = mix(c, vec3(0.05, 0.10, 0.26), smoothstep(0.12, 0.7, el)); vec2 s = vec2(az * 60.0, el * 70.0); c += step(0.985, hash(floor(s))) * smoothstep(0.3, 0.1, length(fract(s) - 0.5)) * smoothstep(0.15, 0.4, el) * 0.9;
    float a = ridge(d, el, 0.11, 0.24, 2.6, 5.0); c = mix(c, vec3(0.42, 0.66, 0.80), a); c = mix(c, vec3(0.80, 0.93, 0.97), a * smoothstep(0.52, 0.56, fbm(vec3(normalize(d.xz) * 9.0, el * 16.0)))); float b = ridge(d, el, 0.045, 0.14, 4.4, 11.0); c = mix(c, vec3(0.58, 0.79, 0.88), b); c = mix(c, vec3(0.90, 0.97, 0.99), b * smoothstep(0.48, 0.52, fbm(vec3(normalize(d.xz) * 14.0, el * 26.0))));`);
  k.floor(18, `
    float n = fbm(p * 0.5); c = mix(vec3(0.55, 0.78, 0.88), vec3(0.72, 0.89, 0.95), smoothstep(0.38, 0.6, n)) * 0.93; float deep = smoothstep(0.55, 0.7, fbm(p * 0.35 + 20.0)); c = mix(c, vec3(0.32, 0.60, 0.77), deep * 0.7);
    for (int i = 0; i < 3; i++) { float s = 0.32 + float(i) * 0.31; float cr = abs(fbm(p * s + float(i) * 13.0) - 0.5); c = mix(c, vec3(0.94, 0.99, 1.0), smoothstep(0.012 / (1.0 + float(i)), 0.002, cr) * 0.9); c = mix(c, vec3(0.22, 0.48, 0.66), smoothstep(0.004, 0.0, abs(cr - 0.012)) * 0.35); }
    float hx = max(abs(p.x) * 0.866 + abs(p.y) * 0.5, abs(p.y)); float g = line(hx - 6.0, 0.12) + line(hx - 6.45, 0.05); c = mix(c, vec3(0.10, 0.28, 0.46), g * 0.8); float tick = step(abs(fract(an / 6.28318 * 36.0) - 0.5) * r, 0.16) * step(9.7, r) * step(r, 10.3); c = mix(c, vec3(0.10, 0.28, 0.46), tick * 0.7); c = mix(c, vec3(0.93, 0.98, 1.0), smoothstep(0.55, 0.7, fbm(p * 0.8 + 40.0) + smoothstep(12.0, 18.0, r) * 0.35));`);
  k.plain(88, -0.06, `float n = fbm(w.xz * 0.12); float m = fbm(w.xz * 0.5); vec3 c = mix(vec3(0.62, 0.82, 0.91), vec3(0.93, 0.98, 1.0), smoothstep(0.40, 0.52, n + (m - 0.5) * 0.3)); o = vec4(pow(c, vec3(2.2)), 1.0);`);
  // 오로라 커튼
  const curtain = (r: number, y: number, h: number, from: number, to: number, a: string, b: string, add: number) => {
    const g = new THREE.PlaneGeometry(1, 1, 60, 1);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5; const az = (from + (to - from) * u) * RAD; const rr = r + Math.sin(u * 17) * 5 + Math.sin(u * 7) * 4; p.setXYZ(i, Math.cos(az) * rr, y + (p.getY(i) + 0.5) * h + Math.sin(u * 9) * 1.5, Math.sin(az) * rr); }
    k.flow(g, `float n = noise(vec2(uv.x * 26.0 + t * 0.35, t * 0.12)); float f = noise(vec2(uv.x * 90.0 - t * 0.5, 2.0)); float v = pow(1.0 - uv.y, 1.6) * smoothstep(0.0, 0.10, uv.y); o = vec4(mix(vec3(${a}), vec3(${b}), uv.y * 1.3) * v * (0.25 + n * 0.9) * (0.55 + 0.45 * f) * smoothstep(0.0, 0.1, uv.x) * smoothstep(1.0, 0.9, uv.x) * ${add.toFixed(2)}, 1.0);`, { add: true });
  };
  curtain(62, 7, 27, -70, 80, '0.10,0.95,0.55', '0.35,0.25,0.95', 1.25);
  curtain(68, 9, 24, 110, 265, '0.12,0.85,0.75', '0.75,0.20,0.85', 1.05);
  // 얼음 기둥 무리
  const crystals = (s: number, seed: number): Placed[] => Array.from({ length: 7 }, (_, i) => { const a = seed + i * 2.4; const d = i ? s * 0.32 * (0.6 + (i % 3) * 0.4) : 0; const h = s * (i ? 0.45 + ((i * 37) % 10) / 18 : 1.25); return place(loft([{ y: -0.3, w: s * 0.3, d: s * 0.28 }, { y: h * 0.72, w: s * 0.34, d: s * 0.3 }, { y: h, w: s * 0.04, d: s * 0.04 }]), [0xbfe6f4, 0x93cce4, 0xe2f6fc][i % 3]!, [Math.cos(a) * d, 0, Math.sin(a) * d], [Math.sin(a) * 0.36 * Math.sign(i), a, -Math.cos(a) * 0.36 * Math.sign(i)]); });
  for (const [deg, r, s] of [[24, 19, 3.2], [56, 21, 4.6], [84, 18.6, 2.6], [128, 20, 3.8], [152, 23, 5.4], [196, 19, 2.8], [222, 21.5, 4.6], [262, 19, 3.4], [288, 23, 5.6], [322, 19.4, 3]] as const) k.solid.push(...k.move(crystals(s, deg), k.spot(deg, r)));
  for (let i = 0; i < 16; i++) k.far.push(...k.move(crystals(k.rnd(5, 11), i), k.spot(i * 22.5 + k.rnd(-6, 6), k.rnd(36, 58), -0.5)));
  for (let i = 0; i < 40; i++) k.solid.push(...k.move([puff(k.rnd(0.5, 1.5), 0xf3fbff, [0, -0.1, 0], 0.38, 1)], k.spot(i * 9 + k.rnd(-3, 3), k.rnd(16.4, 21))));
  // 얼음에 갇힌 로봇 셋
  const ice = k.own(k.tone(new THREE.MeshToonMaterial({ color: 0x8fdcf5, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }), true, 0.5));
  for (const [deg, r, s, turn] of [[-9, 21.5, 6.6, 0.1], [104, 20.5, 5.4, -0.2], [174, 21, 6, 0.2], [242, 20.4, 5.2, -0.1]] as const) {
    const m = k.spot(deg, r, 0, turn, -0.08, turn * 0.6);
    k.solid.push(...k.move(husk([0x3a5a78, 0x7a4a62, 0x46647a, 0x5a5478][deg & 3]!, 0x1d2c3e).map((p) => ({ ...p, geometry: p.geometry.scale(s, s, s) })), m));
    k.glow.push(...k.move([-0.03, 0.03].map((x) => box(0.045 * s, 0.018 * s, 0.03 * s, 0x9ff2ff, [x * s, 0.94 * s, 0.075 * s])), m));
    const block = loft([{ y: -0.4, w: s * 0.82, d: s * 0.62, c: s * 0.14 }, { y: s * 0.5, w: s * 0.9, d: s * 0.66, c: s * 0.2, x: s * 0.03 }, { y: s * 0.96, w: s * 0.68, d: s * 0.52, c: s * 0.12 }, { y: s * 1.14, w: s * 0.3, d: s * 0.24, c: s * 0.06, x: -s * 0.05 }]).applyMatrix4(m);
    const mesh = new THREE.Mesh(k.own(block), ice);
    mesh.renderOrder = 2;
    k.group.add(mesh);
    k.solid.push(...k.move(crystals(s * 0.34, deg).map((p) => ({ ...p, geometry: p.geometry.translate(s * 0.52, 0, s * 0.1) })), m), ...k.move(crystals(s * 0.26, deg + 2).map((p) => ({ ...p, geometry: p.geometry.translate(-s * 0.5, 0, s * 0.18) })), m));
  }
  // 연구소 건물과 접시 안테나
  for (const [deg, r, s] of [[12, 40, 1], [74, 44, 1.2], [208, 38, 1.1]] as const) {
    const m = k.spot(deg, r, 0, 0, 0, 0, s);
    k.far.push(...k.move([rod(5, 3.4, 0x54758c, [0, 1.7, 0], [0, 0, 0], 16), place(new THREE.SphereGeometry(5.05, 18, 7, 0, TAU, 0, Math.PI / 2), 0xd9eef6, [0, 3.4, 0], [0, 0, 0], [1, 0.75, 1]), rod(5.3, 0.4, 0x2d4a66, [0, 3.4, 0], [0, 0, 0], 16), box(9, 2.6, 4, 0x486a83, [-8, 1.3, 0]), box(9.3, 0.5, 4.3, 0xe8f6fb, [-8, 2.8, 0]), rod(0.12, 6, 0x2d4a66, [0, 9, 0]), ...[-10, -6].map((x) => rod(0.35, 2, 0x2d4a66, [x, 3.8, 0]))], m));
    k.glow.push(...k.move([...Array.from({ length: 7 }, (_, i) => { const a = -0.9 + i * 0.3; return box(0.9, 0.7, 0.12, 0xffd98a, [Math.sin(a) * 5, 1.9, Math.cos(a) * 5], [0, a, 0]); }), ...[-11, -9, -7, -5].map((x) => box(1, 0.7, 0.12, 0xffd98a, [x, 1.5, 2.05])), place(new THREE.IcosahedronGeometry(0.3, 0), 0xff5a4a, [0, 12, 0])], m));
    k.halo(new THREE.Vector3(0, 12, 0).applyMatrix4(m).toArray(), 1.6, 0xff4030, 2);
    k.halo(new THREE.Vector3(0, 1.8, 5.4).applyMatrix4(m).toArray(), 5, 0x8a6a2c);
  }
  k.far.push(...k.move([rod(0.9, 6, 0x486a83, [0, 3, 0], [0, 0, 0], 10, 0.6), place(new THREE.SphereGeometry(5, 18, 6, 0, TAU, 0, 0.95), 0xcfe6ef, [0, 10.2, -1.6], [Math.PI * 0.72, 0, 0]), beam([0, 7, 0.2], [0, 11, 5], 0.12, 0x2d4a66)], k.spot(142, 38)));
  k.weather({ n: 420, r: 19, h: 10, v: [4.4, -1.7, 2.2], sway: 0.5, size: [0.012, 0.045], colors: [0xffffff, 0xd8f2ff], shape: 'dot', add: 0.2, alpha: 0.9 });
  k.weather({ n: 90, r: 19, h: 8, v: [9, -1.4, 4.4], size: [0.008, 0.014], stretch: 40, colors: [0xffffff, 0xd8f2ff], shape: 'streak', add: 0.3, alpha: 0.5 });
  return { hemi: [0xdcf2ff, 0x7fa8c4, 1.7], sun: [0xe8f6ff, 2.4, [-8, 12, -4]], edge: 0x2f8fe0 };
}

/** 6. 꽃비 기계사원 — 기와지붕과 톱니바퀴, 흩날리는 꽃잎. */
export function temple(k: StageKit): StageLook {
  k.u.uHaze.value.set(0xf3b9ae);
  k.u.uHazeAt.value.set(28, 92, -20, -40);
  k.sky(`c = mix(vec3(1.0, 0.80, 0.66), vec3(0.95, 0.60, 0.62), smoothstep(-0.02, 0.2, el)); c = mix(c, vec3(0.52, 0.38, 0.58), smoothstep(0.18, 0.95, el)); float s = disc(el, az, 0.17, 0.5, 0.12); c = mix(c, vec3(1.0, 0.95, 0.84), s); c = mix(c, c + 0.09, smoothstep(0.55, 0.6, fbm(vec3(d.xz * 2.2, d.y * 16.0))) * step(0.02, el));
    for (int i = 0; i < 4; i++) { float f = float(i); float rg = ridge(d, el, 0.115 - f * 0.032, 0.26 - f * 0.045, 2.0 + f * 1.2, f * 6.1 + 1.0); vec3 mc = mix(vec3(0.88, 0.58, 0.62), vec3(0.42, 0.28, 0.42), f / 3.0); c = mix(c, mix(mc, vec3(0.98, 0.74, 0.68), smoothstep(0.12, -0.02, el) * 0.55), rg); }`);
  k.floor(18.2, `
    vec2 q = p / vec2(1.9, 1.25); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 id = floor(q); vec2 f = abs(fract(q) - 0.5); c = mix(vec3(0.70, 0.62, 0.58), vec3(0.61, 0.53, 0.51), hash(id)); c -= (fbm(p * 1.8) - 0.5) * 0.16; c *= 1.0 - max(line(f.x - 0.5, 0.022), line(f.y - 0.5, 0.034)) * 0.5;
    float disk = step(r, 8.4); vec3 st = vec3(0.80, 0.73, 0.66) - (fbm(p * 2.2) - 0.5) * 0.14; c = mix(c, st, disk); float tooth = 7.35 + 0.55 * smoothstep(-0.25, 0.25, sin(an * 24.0)); float gr = step(r, tooth) * step(6.0, r); c = mix(c, vec3(0.66, 0.42, 0.24), gr * 0.85); c = mix(c, vec3(0.30, 0.18, 0.17), (line(r - tooth, 0.07) + line(r - 6.0, 0.07) + line(r - 8.4, 0.12)) * 0.8);
    float lot = 0.0; for (int i = 0; i < 2; i++) { float a2 = an + float(i) * 0.3927; float pe = abs(fract(a2 / 6.28318 * 8.0) - 0.5) * 2.0; float ed = (4.9 - float(i) * 1.5) * (1.0 - pow(pe, 2.2) * 0.45); lot = max(lot, line(r - ed, 0.09) * step(1.5, r)); c = mix(c, vec3(0.80, 0.36, 0.40), step(r, ed) * step(ed - 0.95, r) * 0.35 * disk); } c = mix(c, vec3(0.40, 0.17, 0.20), clamp(lot, 0.0, 1.0) * disk * 0.85); c = mix(c, vec3(0.86, 0.62, 0.30), step(r, 1.15)); c = mix(c, vec3(0.40, 0.17, 0.20), line(r - 1.2, 0.08));
    vec2 pf = p * 2.6; float ph = hash(floor(pf)); vec2 po = fract(pf) - 0.5 - (vec2(ph, hash(floor(pf) + 2.0)) - 0.5) * 0.5; float pt = step(0.80 - smoothstep(5.0, 18.0, r) * 0.3, ph) * smoothstep(0.17, 0.12, length(po * vec2(1.0, 1.7))); c = mix(c, vec3(1.0, 0.76, 0.82), pt);`);
  k.plain(88, -0.06, `float n = fbm(w.xz * 0.2); vec3 c = mix(vec3(0.44, 0.40, 0.32), vec3(0.58, 0.52, 0.38), smoothstep(0.4, 0.6, n)); vec2 f = w.xz * 1.9; float h = hash(floor(f)); c = mix(c, vec3(0.98, 0.70, 0.77), step(0.72, h) * smoothstep(0.3, 0.22, length(fract(f) - 0.5))); o = vec4(pow(c, vec3(2.2)), 1.0);`);
  const [wood, dark, tile, trim, gold, white] = [0xa33a2c, 0x4a2420, 0x4d5a68, 0x343d4a, 0xd09a42, 0xf1e4d2];
  const hall = (w: number, d: number, h: number, tiers: number): Placed[] => {
    const list: Placed[] = [box(w * 1.12, 1, d * 1.2, 0xa79688, [0, 0.5, 0]), box(w * 0.36, 0.7, d * 0.4, 0xb8a898, [0, 0.35, d * 0.72])];
    let y = 1;
    for (let t = 0; t < tiers; t++) {
      const s = 1 - t * 0.24;
      const hh = h * (t ? 0.62 : 1);
      list.push(box(w * s * 0.86, hh, d * s * 0.74, white, [0, y + hh / 2, 0], [0, 0, 0], 0.02), box(w * s * 0.98, hh * 0.13, d * s * 0.94, dark, [0, y + hh * 0.94, 0]), box(w * s * 0.9, hh * 0.09, d * s * 0.8, wood, [0, y + hh * 0.72, 0]));
      const n = 6 - t;
      for (let i = 0; i <= n; i++) { const x = (i / n - 0.5) * w * s * 0.92; list.push(rod(0.2 * s + w * 0.008, hh, wood, [x, y + hh / 2, d * s * 0.42], [0, 0, 0], 8)); if (i < n) list.push(box((w * s * 0.92) / n * 0.72, hh * 0.56, 0.16, i % 2 ? 0x7c4a30 : 0x8f5636, [x + (w * s * 0.46) / n, y + hh * 0.33, d * s * 0.39])); }
      list.push(...tiledRoof(w * s * 1.36, d * s * 1.5, h * 0.62, tile, trim, y + hh));
      y += hh + h * 0.26;
    }
    return list;
  };
  const gm = k.spot(1, 35);
  k.solid.push(...k.move(hall(15, 9, 4, 2), gm));
  k.glow.push(...k.move([-5.2, -1.7, 1.7, 5.2].map((x) => box(1.3, 1.2, 0.1, 0xffc070, [x, 3, 3.62])), gm));
  // 본당 뒤에서 도는 거대한 톱니바퀴
  const spin = (deg: number, r: number, y: number, size: number, teeth: number, speed: number, c = 0xb07a3a) => {
    const holder = new THREE.Group();
    k.spot(deg, r, y).decompose(holder.position, holder.quaternion, holder.scale);
    const p = k.prop(gear(size, size * 0.13, teeth, c, 0x6d4326), null, false);
    holder.add(p.group);
    k.group.add(holder);
    k.every((t) => { p.group.rotation.z = t * speed; });
  };
  spin(-9, 44, 9.5, 8.4, 26, 0.07);
  spin(12.5, 45, 6.2, 5.9, 18, -0.1, 0xc58f45);
  spin(120, 42, 8, 8.8, 28, -0.06);
  spin(243, 40, 7.6, 7.4, 22, 0.08, 0xc58f45);
  spin(258, 42, 3.5, 4.2, 13, -0.14);
  k.far.push(...k.move(hall(8, 7, 3.2, 3), k.spot(66, 36)), ...k.move(hall(12, 7, 3.4, 1), k.spot(130, 32)), ...k.move(hall(12, 7.5, 3.4, 2), k.spot(200, 34)), ...k.move(hall(7.5, 6.5, 3, 3), k.spot(296, 33)));
  // 낮은 담과 석등
  for (let i = 0; i < 30; i++) if (i % 10 && (i + 1) % 10) k.far.push(...k.move([box(5.2, 1.5, 0.6, 0xe6d5c2, [0, 0.75, 0]), box(5.2, 0.45, 0.72, 0x9a8474, [0, 0.2, 0]), place(loft([{ y: 1.45, w: 5.4, d: 1.5 }, { y: 1.55, w: 5.4, d: 1.45 }, { y: 1.95, w: 5.4, d: 0.24 }]), tile), beam([-2.6, 2, 0], [2.6, 2, 0], 0.1, trim)], k.spot(i * 12 + 6, 23.6)));
  for (let i = 0; i < 10; i++) {
    const d = i * 36 + 18;
    k.solid.push(...k.move([rod(0.62, 0.4, 0xa99a8c, [0, 0.2, 0], [0, 0, 0], 8), rod(0.22, 1.3, 0xb8a898, [0, 1, 0], [0, 0, 0], 8), rod(0.5, 0.26, 0xa99a8c, [0, 1.75, 0], [0, 0, 0], 8), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => box(0.12, 0.6, 0.12, 0xa99a8c, [x * 0.28, 2.15, z * 0.28]))), cone(0.82, 0.55, 0x8c7c70, [0, 2.7, 0], [0, 0.4, 0], 8), rod(0.12, 0.3, gold, [0, 3.05, 0])], k.spot(d, 17.3)));
    const at: V3 = [Math.cos(d * RAD) * 17.3, 2.15, Math.sin(d * RAD) * 17.3];
    k.glow.push(box(0.42, 0.5, 0.42, 0xffd890, at));
    k.halo(at, 1.6, 0xb0602a, 1.5 + (i % 4) * 0.4);
  }
  // 꽃나무
  const tree = (s: number, seed: number): Placed[] => {
    const list: Placed[] = [beam([0, -0.2, 0], [0.35 * s, 1.5 * s, 0], 0.2 * s, 0x4a2f2c, 7), beam([0.35 * s, 1.4 * s, 0], [-0.4 * s, 2.7 * s, 0.2 * s], 0.13 * s, 0x4a2f2c, 6), beam([0.35 * s, 1.5 * s, 0], [1.4 * s, 2.5 * s, -0.2 * s], 0.1 * s, 0x4a2f2c, 6), beam([0.1 * s, 1.9 * s, 0], [-1.3 * s, 2.3 * s, -0.3 * s], 0.08 * s, 0x4a2f2c, 5)];
    for (let i = 0; i < 7; i++) { const a = seed + i * 2.4; const d = i ? s * (0.7 + (i % 3) * 0.4) : 0; list.push(puff(s * (0.58 + ((i * 7) % 5) * 0.07), [0xffb0c4, 0xff93b0, 0xffcbd8, 0xf47c9e][i % 4]!, [Math.cos(a) * d, s * (2.8 + ((i * 5) % 4) * 0.22 - d * 0.18 / s), Math.sin(a) * d * 0.8], 0.72, 1)); }
    return list;
  };
  for (const [deg, r, s] of [[27, 21, 1.9], [48, 25.5, 2.4], [92, 20.4, 1.7], [109, 25, 2.2], [162, 21, 2], [180, 26, 2.5], [224, 20.6, 1.8], [270, 21.4, 2.1], [318, 25, 2.4], [336, 20.8, 1.7]] as const) k.solid.push(...k.move(tree(s, deg), k.spot(deg, r, 0, deg)));
  k.weather({ n: 300, r: 19, h: 9, v: [1.5, -0.85, 0.7], sway: 0.8, size: [0.04, 0.085], colors: [0xffc0d0, 0xff93b0], shape: 'petal' });
  return { hemi: [0xffe6de, 0xa07a78, 1.65], sun: [0xffdcb8, 2.6, [11, 10, 5]], edge: 0xe0405a };
}

/** 9. 로봇 무덤 사막 — 모래에 묻힌 거대 로봇, 모래바람, 붉은 해. */
export function desert(k: StageKit): StageLook {
  k.u.uHaze.value.set(0xf09a55);
  k.u.uHazeAt.value.set(26, 90, -20, -40);
  k.sky(`c = mix(vec3(1.0, 0.66, 0.34), vec3(0.93, 0.42, 0.24), smoothstep(-0.02, 0.24, el)); c = mix(c, vec3(0.46, 0.17, 0.20), smoothstep(0.16, 1.0, el)); float s = disc(el, az, 0.135, 6.02, 0.185); c = mix(c, mix(vec3(0.98, 0.22, 0.13), vec3(1.0, 0.44, 0.20), smoothstep(0.3, -0.05, el)), s); float bd = fbm(vec3(d.xz * 1.6, d.y * 24.0)); c = mix(c, vec3(1.0, 0.72, 0.42), smoothstep(0.55, 0.6, bd) * smoothstep(0.02, 0.06, el) * smoothstep(0.4, 0.2, el) * 0.65);
    for (int i = 0; i < 3; i++) { float f = float(i); float rg = ridge(d, el, 0.06 - f * 0.03, 0.10 - f * 0.012, 1.5 + f * 0.9, f * 4.3 + 7.0); c = mix(c, mix(vec3(0.86, 0.42, 0.26), vec3(0.72, 0.36, 0.22), f / 2.0), rg); }`);
  const sand = (p: string) => `float n = fbm(${p} * 0.22); float wv = sin((${p}.x * 0.8 + ${p}.y * 0.45) * 5.2 + fbm(${p} * 0.6) * 9.0); vec3 c0 = mix(vec3(0.80, 0.52, 0.31), vec3(0.91, 0.66, 0.41), smoothstep(0.38, 0.6, n)); c0 = mix(c0, vec3(0.68, 0.41, 0.25), smoothstep(0.55, 0.95, wv) * 0.45); c0 += (noise(${p} * 40.0) - 0.5) * 0.05;`;
  k.floor(19, `${sand('p')} c = c0; vec2 q = p / 3.1; vec2 id = floor(q); vec2 f = abs(fract(q) - 0.5); float shown = smoothstep(0.52, 0.56, fbm(p * 0.33 + 3.0)) * (1.0 - smoothstep(11.0, 15.0, r)); vec3 pl = vec3(0.47, 0.42, 0.38) * (0.85 + 0.3 * hash(id)) - (fbm(p * 1.5) - 0.5) * 0.12; pl *= 1.0 - max(line(f.x - 0.5, 0.02), line(f.y - 0.5, 0.02)) * 0.6; pl = mix(pl, vec3(0.62, 0.30, 0.18), smoothstep(0.52, 0.62, fbm(p * 1.1 + 8.0)) * 0.6); pl = mix(pl, vec3(0.85, 0.72, 0.5), smoothstep(0.05, 0.03, length(f - 0.42)));
    float rg = line(r - 7.6, 0.3) + line(r - 8.3, 0.08); pl = mix(pl, vec3(0.82, 0.35, 0.18), rg * 0.8); c = mix(c, pl, shown); c = mix(c, vec3(0.62, 0.36, 0.22), smoothstep(0.05, 0.0, abs(fbm(p * 0.33 + 3.0) - 0.515)) * 0.35);`);
  k.plain(88, -0.06, `${sand('w.xz')} o = vec4(pow(c0, vec3(2.2)), 1.0);`);
  const [rust, iron, brass, bone] = [0x9a5236, 0x43363a, 0xc48a4a, 0xb89878];
  // 묻힌 거대 로봇: 머리, 두 손, 갈비뼈, 발
  k.solid.push(...k.move(giantHead(rust, iron, brass), k.spot(4, 29, 2.2, -0.34, -0.2, 0.24, 1.55)));
  k.glow.push(...k.move([box(1.1, 0.26, 0.2, 0xffc870, [1.1, 0.35, 3.52])], k.spot(4, 29, 2.2, -0.34, -0.2, 0.24, 1.55)));
  k.solid.push(...k.move(giantHand(0x8a6a52, iron, 0.42), k.spot(-24, 26, 1.4, 0.4, 0.05, -0.2, 0.95)), ...k.move(giantHand(0x6f7c80, 0x33383f, 0.3), k.spot(118, 25, 1.6, -0.3, -0.12, 0.25, 1.05)));
  k.solid.push(...k.move(giantHead(0x5f7278, 0x2f343c, 0xb8b0a0), k.spot(206, 28, 0.6, 0.5, 0.3, -0.42, 1.35)));
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const pts: V3[] = [[s * 0.4, 0.2, 0], [s * 3.4, 2.6, 0], [s * 4.3, 5.6, 0], [s * 3, 8.4, 0], [s * 0.9, 9.5, 0]]; const h = 1 - Math.abs(i - 3) * 0.12; for (let j = 0; j < 4; j++) if (!(i % 3 === 1 && s > 0 && j > 1)) k.solid.push(...k.move([beam(pts[j]!.map((v) => v * h) as unknown as V3, pts[j + 1]!.map((v) => v * h) as unknown as V3, 0.42 - j * 0.07, bone, 6)], new THREE.Matrix4().multiplyMatrices(k.spot(66, 31, -2.4, 1.1), new THREE.Matrix4().makeTranslation(0, 0, (i - 3) * 2.5)))); }
  // 꽂힌 거대한 칼
  for (const [deg, r, s, lean] of [[33, 24, 1, 0.22], [160, 26, 1.25, -0.28], [262, 23, 1.1, 0.16], [316, 27, 1.4, -0.12]] as const) k.solid.push(...k.move([plate([[-0.75, -2], [0.75, -2], [0.75, 5.4], [-0.75, 5.4]], 0.32, 0x9a9490), plate([[-0.75, 0], [-0.4, 0], [-0.4, 5], [-0.75, 5]], 0.36, 0x6d6664), box(3.4, 0.6, 0.9, rust, [0, 5.6, 0]), rod(0.26, 2.4, iron, [0, 7, 0], [0, 0, 0], 8), place(new THREE.IcosahedronGeometry(0.45, 0), brass, [0, 8.3, 0])], k.spot(deg, r, 0, k.rnd(-0.5, 0.5), 0.1, lean, s)));
  // 작은 기체들의 무덤
  for (let i = 0; i < 13; i++) k.solid.push(...k.move(husk([rust, 0x6f7c80, 0x8a7a52, 0x7a4a4a][i % 4]!, iron), k.spot(i * 27.7 + 11, k.rnd(17.6, 21), -k.rnd(0.4, 1.6), k.rnd(-0.8, 0.8), k.rnd(-0.3, 0.45), k.rnd(-0.35, 0.35), k.rnd(3, 4.4))));
  for (let i = 0; i < 24; i++) k.solid.push(...k.move([i % 3 ? rock(k.rnd(0.4, 1.2), 0xa06a48, [0, 0, 0], 0.7, i) : box(k.rnd(0.8, 2), 0.3, k.rnd(0.8, 1.6), i % 2 ? rust : 0x6f7c80, [0, 0.1, 0], [k.rnd(-0.4, 0.4), 0, k.rnd(-0.4, 0.4)])], k.spot(i * 15 + k.rnd(-5, 5), k.rnd(16, 20))));
  // 모래 언덕
  for (let i = 0; i < 26; i++) k.far.push(...k.move([puff(k.rnd(5, 11), [0xdc9a60, 0xcf8c55, 0xe4a56a][i % 3]!, [0, -0.6, 0], 0.24, 2)], k.spot(i * 13.8 + k.rnd(-4, 4), k.rnd(31, 62))));
  k.weather({ n: 380, r: 19, h: 6, v: [9, -0.25, 3.4], sway: 0.35, size: [0.007, 0.014], stretch: 24, colors: [0xffd49a, 0xe8a060], shape: 'streak', add: 0.25, alpha: 0.6 });
  k.weather({ n: 100, r: 19, h: 5, v: [5, 0.05, 2], sway: 0.6, size: [0.02, 0.05], colors: [0xffd9a8, 0xd89058], shape: 'dot', add: 0.2, alpha: 0.7 });
  return { hemi: [0xffdcb8, 0xa06a48, 1.6], sun: [0xffc48a, 2.8, [11, 8.5, -4]], edge: 0xd8301c };
}

/** 10. 마더 코어 성소 — 갈라진 거대 구체, 떠 있는 열두 빛, 역류하는 중력. */
export function sanctum(k: StageKit): StageLook {
  k.u.uHaze.value.set(0x1c1336);
  k.u.uHazeAt.value.set(30, 84, -4, -26);
  k.sky(`c = mix(vec3(0.20, 0.12, 0.34), vec3(0.03, 0.02, 0.08), smoothstep(-0.1, 0.6, el)); float n = fbm(d * 2.4 + 3.0); float m = fbm(d * 5.0 + n * 3.0); c += vec3(0.62, 0.34, 0.16) * smoothstep(0.50, 0.72, n) * (0.35 + m) * 0.75; c += vec3(0.24, 0.12, 0.52) * smoothstep(0.48, 0.7, fbm(d * 3.0 + 20.0)) * 0.8; vec2 s = vec2(az * 75.0, el * 80.0); float h = hash(floor(s)); c += step(0.972, h) * smoothstep(0.34, 0.05, length(fract(s) - 0.5)) * mix(vec3(1.0, 0.85, 0.5), vec3(0.8, 0.8, 1.0), fract(h * 91.0)); `);
  k.floor(16.6, `
    c = vec3(0.115, 0.095, 0.17) + (fbm(p * 1.1) - 0.5) * 0.07; float vein = abs(fbm(p * 0.55 + 6.0) - 0.5); c = mix(c, vec3(0.34, 0.26, 0.46), smoothstep(0.02, 0.0, vein) * 0.5); float g = 0.0; g += line(r - 3.2, 0.06) + line(r - 3.45, 0.03) + line(r - 9.4, 0.11) + line(r - 9.75, 0.04) + line(r - 14.6, 0.07); float s12 = abs(fract(an / 6.28318 * 12.0) - 0.5); g += step((0.5 - s12) * r / 1.9099, 0.028) * step(3.45, r) * step(r, 9.4); float a12 = (floor(an / 6.28318 * 12.0) + 0.5) / 12.0 * 6.28318; vec2 ct = vec2(cos(a12), sin(a12)) * 12.1; float dc = length(p - ct); g += line(dc - 1.35, 0.055) + line(dc - 1.1, 0.03) + step(abs(p.x - ct.x) + abs(p.y - ct.y), 0.42); vec2 z = p; float star = 0.0; for (int i = 0; i < 6; i++) { float t2 = float(i) * 0.5236; star = max(star, line(dot(z, vec2(cos(t2), sin(t2))), 0.03)); } g += star * step(r, 3.2) * 0.6;
    c = mix(c, vec3(0.93, 0.70, 0.30), clamp(g, 0.0, 1.0) * (0.7 + 0.3 * noise(p * 3.0))); a = 0.82; `, true).renderOrder = -2;
  const gold = 0xd8a648;
  k.far.push(rod(60, 0.2, 0x080512, [0, -34, 0], [0, 0, 0], 24));
  // 부서져 떠 있는 바닥의 가장자리
  for (let i = 0; i < 34; i++) {
    const s = k.rnd(0.7, 2.2);
    const at = k.spot(i * 10.6 + k.rnd(-3, 3), k.rnd(17.6, 23), k.rnd(-1.6, 1), k.rnd(-1, 1), k.rnd(-0.3, 0.3), k.rnd(-0.3, 0.3));
    k.solid.push(...k.move([place(loft([{ y: -s * 0.9, w: s * 0.5, d: s * 0.4 }, { y: -0.15, w: s * 1.7, d: s * 1.3 }, { y: 0.1, w: s * 1.6, d: s * 1.2 }]), 0x3a3056), ...(i % 3 ? [] : [box(s * 1.3, 0.06, 0.1, gold, [0, 0.14, 0])])], at));
  }
  // 갈라진 마더 코어
  const core = createShatteredCore(k.low ? 12 : 18);
  const cm = k.spot(0, 41, 9.4);
  cm.decompose(core.group.position, core.group.quaternion, core.group.scale);
  core.group.scale.setScalar(6.2);
  k.group.add(core.group);
  const old = core.group.quaternion.clone();
  const turn = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  k.every((t) => { core.update(t); core.group.quaternion.copy(old).multiply(turn.setFromAxisAngle(up, 0.5 + t * 0.04)); core.group.visible = k.u.uDark.value < 0.5; });
  k.halo([41, 9.4, 0], 17, 0x2a9a90, 0.6);
  k.own({ dispose: () => core.group.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }) });
  // 코어를 감싼 부서진 고리들
  for (const [r, tilt, speed, c] of [[12.5, 0.35, 0.05, gold], [15.5, -0.5, -0.035, 0x6b5a90]] as const) {
    const list: Placed[] = [];
    for (let i = 0; i < 16; i++) if (i % 5 !== 2) { const a = (i / 16) * TAU; list.push(box(r * 0.34, 0.7, 1.3, i % 4 ? c : 0x3a3056, [Math.cos(a) * r, Math.sin(a) * r, 0], [0, 0, a + Math.PI / 2], 0.25), cone(0.32, 1.3, c, [Math.cos(a) * (r + 0.9), Math.sin(a) * (r + 0.9), 0], [0, 0, a - Math.PI / 2], 4)); }
    const holder = new THREE.Group();
    holder.position.set(41, 9.4, 0);
    holder.rotation.set(0, -Math.PI / 2 + tilt, tilt * 0.6);
    const p = k.prop(list, null, false);
    holder.add(p.group);
    k.group.add(holder);
    k.every((t) => { p.group.rotation.z = t * speed; });
  }
  // 열두 빛: 기체마다 하나씩, 자기 색으로 떠 있다.
  const LIGHTS = [0x2fe0d0, 0xff6a2a, 0xff4a14, 0x9fe8ff, 0xff3a90, 0xffb02e, 0xffe84a, 0x5cff7a, 0xff9fd0, 0xff4a5a, 0x4fd8ff, 0xffc23a];
  LIGHTS.forEach((c, i) => {
    const deg = i * 30 + 15;
    const at: V3 = [Math.cos(deg * RAD) * 19.5, 4.6 + (i % 2) * 1.1, Math.sin(deg * RAD) * 19.5];
    const m = k.glowProp([place(new THREE.OctahedronGeometry(0.42, 0), c, [0, 0, 0], [0, 0, 0], [0.8, 1.5, 0.8]), place(new THREE.OctahedronGeometry(0.2, 0), 0xffffff, [0, 0, 0], [0, 0, 0], [1, 1.9, 1])]);
    k.every((t) => { m.position.set(at[0], at[1] + Math.sin(t * 0.8 + i) * 0.22, at[2]); m.rotation.y = t * 0.9 + i; });
    k.halo(at, 2.2, c, 0.8);
    k.solid.push(...k.move([place(loft([{ y: -5, w: 0.5, d: 0.5 }, { y: 0.4, w: 1.5, d: 1.5 }, { y: 0.7, w: 1.9, d: 1.9 }, { y: 1, w: 1.2, d: 1.2 }, { y: 2.7, w: 0.8, d: 0.8 }, { y: 2.8, w: 1.3, d: 1.3 }, { y: 3.05, w: 1.3, d: 1.3 }]), 0x40365e), box(1.96, 0.12, 1.96, gold, [0, 0.62, 0])], k.spot(deg, 19.5)));
    // 거꾸로 흐르는 빛의 폭포
    if (i % 2 === 0) k.flow(new THREE.PlaneGeometry(3.6, 26, 1, 1).translate(0, 5, 0).applyMatrix4(k.spot(deg + 15, 30 + (i % 3) * 5)), `float n = noise(vec2(uv.x * 20.0, uv.y * 9.0 - t * 1.1)) * 0.6 + noise(vec2(uv.x * 46.0, uv.y * 16.0 - t * 2.0)) * 0.4; float e = smoothstep(0.0, 0.3, uv.x) * smoothstep(1.0, 0.7, uv.x) * smoothstep(0.0, 0.2, uv.y) * smoothstep(1.0, 0.35, uv.y); o = vec4(mix(vec3(0.95, 0.62, 0.22), vec3(0.45, 0.28, 0.95), uv.y * 1.2) * smoothstep(0.45, 0.75, n) * e * 0.85, 1.0);`, { add: true });
  });
  // 위로 떠오르는 바위
  const count = k.low ? 26 : 60;
  const rg = k.own(new THREE.IcosahedronGeometry(1, 0));
  const rocks = new THREE.InstancedMesh(rg, k.own(k.tone(new THREE.MeshToonMaterial({ color: 0x54487a }), true)), count);
  rocks.frustumCulled = false;
  k.group.add(rocks);
  const seeds = Array.from({ length: count }, () => [k.rnd(0, TAU), k.rnd(17.5, 38), k.rnd(0, 24), k.rnd(0.12, 0.7), k.rnd(0.5, 1.5)] as const);
  const [m, q, e, at, sc] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(), new THREE.Vector3(), new THREE.Vector3()];
  k.every((t) => {
    seeds.forEach(([a, r, y, s, v], i) => {
      const h = (y + t * v) % 24;
      rocks.setMatrixAt(i, m.compose(at.set(Math.cos(a) * r, h - 8, Math.sin(a) * r), q.setFromEuler(e.set(t * 0.3 * v, t * 0.2 + i, 0)), sc.setScalar(s * Math.min(1, h * 0.4, (24 - h) * 0.4))));
    });
    rocks.instanceMatrix.needsUpdate = true;
  });
  k.weather({ n: 240, r: 19, h: 10, v: [0, 1.5, 0], sway: 0.25, size: [0.014, 0.04], colors: [0xffd76a, 0xb89aff], shape: 'dot', add: 1 });
  k.weather({ n: 80, r: 19, h: 11, v: [0, 6.5, 0], size: [0.008, 0.014], stretch: 40, colors: [0xffe3a0, 0xb89aff], shape: 'streak', add: 1, alpha: 0.6 });
  k.finish();
  k.mirror();
  return { hemi: [0xcfc0f0, 0x5a4a80, 1.7], sun: [0xffe6b4, 2.2, [10, 13, 2]], edge: 0xffc23a, done: true };
}
