import * as THREE from 'three';
import { loft, place, type Placed } from '../parts';
import { RAD, type StageKit, TAU, type V3 } from './kit';
import { beam, box, lattice, plate, puff, rock, rod, wire } from './props';
import type { StageLook } from './index';

/** 구름바다. 물감처럼 세 단계로 끊어지는 밝기. */
export const cloudSea = (light: string, mid: string, dark: string, speed: number) => `
  vec2 q = w.xz * 0.055 + vec2(t * ${speed.toFixed(3)}, t * ${(speed * 0.4).toFixed(3)});
  float n = fbm(q + fbm(q * 1.7 - t * 0.02) * 0.9); float e = fbm(q + vec2(0.35, 0.2)) - n;
  vec3 c = mix(vec3(${dark}), vec3(${mid}), smoothstep(0.36, 0.42, n)); c = mix(c, vec3(${light}), smoothstep(0.5, 0.55, n + e * 0.5)); o = vec4(pow(c, vec3(2.2)), 1.0);`;

/** 1. 구름 위 폐도시 — 아침 햇살, 구름을 뚫고 솟은 빌딩, 떠다니는 잔해. */
export function cloudcity(k: StageKit): StageLook {
  k.u.uHaze.value.set(0xe9d3b4);
  k.u.uHazeAt.value.set(24, 78, -2, -9);
  k.sky(`c = mix(vec3(0.99, 0.87, 0.70), vec3(0.62, 0.77, 0.80), smoothstep(-0.02, 0.24, el)); c = mix(c, vec3(0.25, 0.47, 0.58), smoothstep(0.2, 1.1, el));
    float s = disc(el, az, 0.155, 0.3, 0.075); c = mix(c, vec3(1.0, 0.97, 0.86), max(s, 0.35 * exp(-length(vec2(mod(az - 0.3 + 3.1416, 6.2832) - 3.1416, (el - 0.155) * 1.3)) * 3.4)));
    float st = fbm(vec3(d.xz * 2.2, d.y * 17.0)); c = mix(c, vec3(1.0, 0.96, 0.89), smoothstep(0.52, 0.6, st) * smoothstep(0.03, 0.12, el) * smoothstep(0.8, 0.3, el) * 0.75);`);
  k.floor(17.4, `
    c = vec3(0.60, 0.605, 0.575) - (fbm(p * 0.9) - 0.5) * 0.26; vec2 g = fract(p / 2.6) - 0.5; float l = max(line(abs(g.x) - 0.5, 0.014), line(abs(g.y) - 0.5, 0.014)); c *= 1.0 - l * 0.45;
    vec2 id = floor(p / 2.6); c *= 0.93 + 0.12 * hash(id);
    float mk = max(line(r - 7.2, 0.34), line(r - 6.2, 0.08)); vec2 q = abs(p); float ar = step(q.x, 0.42) * step(2.1, q.y) * step(q.y, 4.4) + step(abs(p.x) + abs(q.y - 5.0) * 1.0, 1.05) * step(4.2, q.y) + step(max(q.x, q.y), 1.2) * step(0.85, max(q.x, q.y));
    float worn = smoothstep(0.34, 0.52, fbm(p * 2.1 + 9.0)); c = mix(c, vec3(0.80, 0.33, 0.22), clamp(mk + ar, 0.0, 1.0) * worn * 0.85);
    float cr = abs(fbm(p * 0.33 + 4.0) - 0.5); c = mix(c, vec3(0.16, 0.19, 0.20), smoothstep(0.012, 0.003, cr) * smoothstep(3.0, 9.0, r + noise(p) * 4.0));
    c = mix(c, vec3(0.36, 0.44, 0.33), smoothstep(0.55, 0.68, fbm(p * 0.7 + 30.0)) * smoothstep(9.0, 15.0, r) * 0.7); c *= 1.0 - smoothstep(15.4, 17.4, r) * 0.25;`);
  k.plain(88, -7, cloudSea('1.0,0.95,0.86', '0.93,0.85,0.76', '0.70,0.72,0.73', 0.012));
  // 서 있는 옥상의 난간과 설비
  k.building(k.spot(0, 0), 26, 26, -0.12, 0x71828a, 0, 0.05, -20);
  k.far.push(rod(17.4, 5, 0x5c6a70, [0, -2.56, 0], [0, 0, 0], 48, 17.4));
  for (let i = 0; i < 26; i++) if (k.rnd() > 0.32) k.solid.push(...k.move([box(3.4, k.rnd(0.35, 1.15), 0.4, 0x8d938d, [0, 0.3, 0], [0, 0, k.rnd(-0.06, 0.06)])], k.spot(i * 13.85, 16.7)));
  for (const [deg, r] of [[24, 16], [118, 15.9], [205, 16.1], [301, 16]] as const) k.solid.push(...k.move([box(2.2, 1.3, 1.4, 0x9aa7a6, [0, 0.65, 0]), rod(0.45, 0.2, 0x3b474b, [0.4, 1.38, 0], [0, 0, 0], 12), box(0.7, 0.8, 1, 0x6e7b7d, [-1.6, 0.4, 0])], k.spot(deg, r, 0, k.rnd(-0.4, 0.4))));
  for (const deg of [62, 165, 262]) k.solid.push(...k.move([...lattice(1.1, 6, 6, 0xa4513a, 0.05), beam([0, 6, 0], [0, 7.6, 0], 0.04, 0xa4513a)], k.spot(deg, 16.4, 0, 0, 0, k.rnd(-0.12, 0.12))));
  k.halo([Math.cos(62 * RAD) * 16.4, 7.4, Math.sin(62 * RAD) * 16.4], 0.6, 0xff4a30, 3);
  // 빌딩 숲: 시작 방향에 쌍둥이 빌딩과 끊어진 다리
  k.building(k.spot(-11, 40, 0, 0.3, 0, 0.05), 8.5, 8, 15.5, 0x5d7681, 6, 0.04);
  k.building(k.spot(13, 43, 0, -0.2, 0, -0.1), 9, 8, 12.5, 0x667a80, 5, 0.05);
  k.far.push(...k.move([box(6.6, 1.5, 2.6, 0x55686f), box(6.9, 0.25, 2.9, 0x8a9793, [0, 0.9, 0])], k.spot(-5, 40.5, 6.2, 0, 0, -0.12)), ...k.move([box(4, 1.5, 2.6, 0x55686f)], k.spot(7.5, 41.6, 5, 0, 0, 0.3)));
  for (const [deg, r, w, h, jag, lean] of [[34, 31, 5.5, 5.5, 4, 0.16], [52, 50, 9, 13, 5, -0.05], [74, 36, 6, 9.5, 5, 0.09], [97, 54, 11, 10, 7, 0], [112, 33, 6.5, 5, 3, -0.2], [139, 41, 8, 14, 6, 0.24], [161, 58, 10, 12, 4, 0], [178, 34, 5.5, 8, 5, -0.08], [199, 47, 9, 11.5, 6, 0.06], [222, 38, 7, 6, 4, -0.15], [243, 56, 11, 15, 6, 0.03], [264, 35, 6, 10.5, 5, 0.12], [287, 48, 9, 9, 6, -0.07], [309, 33, 5.5, 7, 4, 0.1], [329, 52, 10, 13, 5, 0]] as const) k.building(k.spot(deg, r, 0, k.rnd(-0.5, 0.5), 0, lean), w, w * k.rnd(0.75, 1), h, [0x5d7681, 0x748489, 0x86857c, 0x596b7a][Math.floor(k.rnd(0, 4))]!, jag, 0.03);
  // 끊어진 고가도로
  for (let i = 0; i < 6; i++) if (i !== 3) k.far.push(...k.move([box(9.2, 0.7, 4, 0x8d8a80, [0, 0, 0]), box(9.2, 0.5, 0.2, 0xb0aca0, [0, 0.5, 1.9]), box(1.3, 14, 1.6, 0x7a7a74, [2, -7.2, 0])], k.spot(196 + i * 17, 29, 1.4 + i * 0.35, 0, 0, i === 2 ? -0.22 : 0)));
  for (let i = 0; i < 30; i++) { const a = k.rnd(0, TAU); const r = k.rnd(27, 66); const s = k.rnd(2.4, 6); for (const j of [0, 1, 2]) k.far.push(puff(s * [1, 0.7, 0.6][j]!, 0xfff3df, [Math.cos(a) * r + [0, s, -s * 0.8][j]!, -6.6, Math.sin(a) * r + k.rnd(-1, 1)], 0.42)); }
  // 떠다니는 잔해
  for (let i = 0; i < 9; i++) {
    const s = k.rnd(0.5, 1.5);
    const p = k.prop([box(2.2 * s, 1.1 * s, 1.5 * s, 0x7e8581, [0, 0, 0], [0.2, 0, 0.1], 0.3), box(1.1 * s, 0.5 * s, 2 * s, 0x949a92, [0.4 * s, 0.6 * s, 0]), beam([-1 * s, 0, 0], [-2.1 * s, 0.7 * s, 0.4 * s], 0.05, 0x5b3a30), beam([0.8 * s, 0.2, 0], [1.9 * s, -0.5 * s, -0.4 * s], 0.05, 0x5b3a30)], k.spot([12, 48, 88, 127, 170, 214, 250, 296, 341][i]!, k.rnd(19.5, 26), k.rnd(3, 6.5)));
    const phase = k.rnd(0, 9);
    k.every((t) => { p.group.position.y = p.base.y + Math.sin(t * 0.45 + phase) * 0.7; p.group.rotation.set(Math.sin(t * 0.2 + phase) * 0.3, t * 0.06 + phase, 0.2); });
  }
  k.weather({ n: 90, r: 18, h: 9, v: [1.1, -0.15, 0.5], sway: 0.6, size: [0.012, 0.035], colors: [0xfff4d8, 0xffffff], shape: 'dot', add: 0.6, alpha: 0.7 });
  return { hemi: [0xf4eee0, 0x7f8a8c, 1.6], sun: [0xffedcf, 2.7, [9, 13, 4]], edge: 0xe2563a };
}

/** 5. 뇌운 송전탑 — 먹구름 위 철탑 꼭대기, 주기적인 번개. */
export function tower(k: StageKit): StageLook {
  k.u.uHaze.value.set(0x4b4560);
  k.u.uHazeAt.value.set(26, 82, -3, -11);
  k.sky(`float n = fbm(vec3(d.xz * 2.6, d.y * 5.0 + 3.0)); float m = fbm(d * 5.0 + n * 2.0);
    c = mix(vec3(0.86, 0.72, 0.36), vec3(0.36, 0.32, 0.46), smoothstep(-0.03, 0.085, el + (n - 0.5) * 0.09)); c = mix(c, vec3(0.13, 0.12, 0.20), smoothstep(0.1, 0.55, el + (n - 0.5) * 0.3));
    c = mix(c, c * 0.62, smoothstep(0.48, 0.52, m) * smoothstep(0.02, 0.1, el)); c = mix(c, c * 1.38 + 0.03, smoothstep(0.58, 0.61, m) * smoothstep(0.05, 0.16, el)); c = mix(c, vec3(0.17, 0.15, 0.24), ridge(d, el, 0.025, 0.09, 3.6, 2.0));`);
  k.floor(16.2, `
    float ring = floor(r / 2.7); c = mix(vec3(0.33, 0.33, 0.39), vec3(0.28, 0.28, 0.34), mod(ring, 2.0)); c -= (fbm(p * 1.6) - 0.5) * 0.12;
    vec2 h = p * 5.0; h.x += 0.5 * mod(floor(h.y), 2.0); float hole = smoothstep(0.30, 0.24, length(fract(h) - 0.5)); c = mix(c, vec3(0.10, 0.10, 0.14), hole * step(0.5, mod(ring, 2.0)) * 0.85);
    c *= 1.0 - max(line(fract(r / 2.7) - 0.0, 0.03), line(fract(an / 6.28318 * 12.0 + 0.5) - 0.5, 0.05 / max(r, 0.4))) * 0.55;
    float bolts = smoothstep(0.10, 0.07, length(vec2(fract(an / 6.28318 * 24.0) - 0.5, 0.0) * r * 0.26 + vec2(0.0, fract(r / 2.7) * 2.7 - 0.22))); c = mix(c, vec3(0.55, 0.55, 0.6), bolts);
    float hz = step(14.1, r) * step(r, 15.5); c = mix(c, mix(vec3(0.10, 0.10, 0.12), vec3(0.93, 0.74, 0.16), step(0.5, fract(an / 6.28318 * 48.0 + r * 0.35))), hz * (0.6 + 0.35 * noise(p * 3.0)));
    vec2 z = p; float zz = step(abs(z.x - (z.y > 0.0 ? 0.45 : -0.45) + z.y * 0.42), 0.55 - abs(z.y) * 0.13) * step(abs(z.y), 3.0); c = mix(c, vec3(0.93, 0.76, 0.2), max(zz, line(r - 3.9, 0.1)) * (0.45 + 0.4 * smoothstep(0.35, 0.5, fbm(p * 2.0))));`);
  k.plain(88, -9, `${cloudSea('0.46,0.42,0.58', '0.31,0.28,0.42', '0.19,0.17,0.28', 0.03)} float fl = pow(max(0.0, sin(t * 0.9 + noise(floor(w.xz * 0.05)) * 40.0)), 40.0); o.rgb += vec3(0.5, 0.45, 0.8) * fl * smoothstep(0.35, 0.6, n) * ${k.calm ? '0.25' : '0.9'};`);
  k.far.push(rod(16.2, 0.9, 0x3a3a46, [0, -0.47, 0], [0, 0, 0], 48, 16.2), ...lattice(22, 14, 3, 0x33333e, 0.5, 1).map((p) => ({ ...p, geometry: p.geometry.translate(0, -15, 0) })));
  // 둘레의 방전탑 여섯
  const coils: V3[] = [];
  for (let i = 0; i < 6; i++) {
    const deg = 30 + i * 60;
    k.solid.push(...k.move([rod(1, 0.6, 0x4a4a57, [0, 0.3, 0], [0, 0, 0], 10, 0.8), ...[0, 1, 2, 3, 4].map((n) => rod(0.62 - n * 0.06, 0.34, 0x7a4a36, [0, 0.9 + n * 0.5, 0], [0, 0, 0], 12, 0.5 - n * 0.06)), rod(0.25, 3, 0x2d2d37, [0, 1.8, 0]), place(new THREE.TorusGeometry(0.62, 0.2, 7, 16).rotateX(Math.PI / 2), 0xb8b2a0, [0, 3.6, 0]), rod(0.16, 1, 0xb8b2a0, [0, 4.1, 0])], k.spot(deg, 15.7)));
    const at: V3 = [Math.cos(deg * RAD) * 15.7, 4.8, Math.sin(deg * RAD) * 15.7];
    coils.push(at);
    k.glow.push(place(new THREE.IcosahedronGeometry(0.24, 1), 0xfff2a0, at));
    k.halo(at, 1.7, 0xe8c84a, 6 + i);
  }
  // 송전탑과 늘어진 전선
  const pylon = (h: number): Placed[] => [...lattice(5, h, 7, 0x3d3b4b, 0.16, 0.2), ...[0.68, 0.84].flatMap((u) => [plate([[-4.6, 0], [4.6, 0], [0.6, 0.9], [-0.6, 0.9]], 0.3, 0x45435a, [0, h * u, 0]), ...[-4.2, 4.2].map((x) => rod(0.2, 1.3, 0x9a5c3c, [x, h * u - 0.7, 0], [0, 0, 0], 6))])];
  const towers = [[4, 33, 17], [58, 44, 20], [112, 30, 15], [171, 40, 19], [232, 31, 16], [297, 42, 19]] as const;
  towers.forEach(([deg, r, h], i) => {
    k.far.push(...k.move(pylon(h + 9), k.spot(deg, r, -9)));
    const [d2, r2, h2] = towers[(i + 1) % 6]!;
    for (const u of [0.68, 0.84]) for (const s of [-4.2, 4.2]) {
      const a = new THREE.Vector3(s, (h + 9) * u - 1.4, 0).applyMatrix4(k.spot(deg, r, -9));
      const b = new THREE.Vector3(s, (h2 + 9) * u - 1.4, 0).applyMatrix4(k.spot(d2, r2, -9));
      k.far.push(...wire(a.toArray(), b.toArray(), 3, 0.045, 0x25232f, 9));
    }
    k.halo([Math.cos(deg * RAD) * r, h + 0.4, Math.sin(deg * RAD) * r], 1.3, 0xff3b2f, 2.5);
    k.glow.push(place(new THREE.IcosahedronGeometry(0.22, 0), 0xff6a55, [Math.cos(deg * RAD) * r, h + 0.2, Math.sin(deg * RAD) * r]));
  });
  // 번개: 하늘에서 떨어지는 큰 줄기와 방전탑 사이의 작은 줄기
  const bolt = (n: number, width: number) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 18), 3));
    const mesh = k.flow(g, 'o = vec4(vec3(1.0, 0.97, 0.8) * 1.4, 1.0);', { haze: 0 });
    mesh.frustumCulled = false;
    mesh.visible = false;
    return { mesh, draw(a: V3, b: V3, jag: number) {
      const p = g.getAttribute('position');
      const pt = Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const j = i && i < n ? jag : 0; return new THREE.Vector3(a[0] + (b[0] - a[0]) * u + (Math.random() - 0.5) * j, a[1] + (b[1] - a[1]) * u + (Math.random() - 0.5) * j * 0.6, a[2] + (b[2] - a[2]) * u + (Math.random() - 0.5) * j); });
      const side = new THREE.Vector3(b[0] - a[0], 0, b[2] - a[2]).lengthSq() > 1 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(-a[2], 0, a[0]).normalize();
      for (let i = 0; i < n; i++) {
        const w = width * (1 - (i / n) * 0.6);
        const [q, r] = [pt[i]!, pt[i + 1]!];
        [[q, -w], [q, w], [r, w], [q, -w], [r, w], [r, -w]].forEach(([v, s], j) => p.setXYZ(i * 6 + j, (v as THREE.Vector3).x + side.x * (s as number), (v as THREE.Vector3).y + side.y * (s as number), (v as THREE.Vector3).z + side.z * (s as number)));
      }
      p.needsUpdate = true;
    } };
  };
  const big = [bolt(16, 0.22), bolt(9, 0.1)];
  const arc = bolt(10, 0.045);
  let next = 1.5;
  let since = 9;
  let zap = 0.5;
  k.every((t, dt) => {
    since += dt;
    if (t > next) {
      next = t + 2.6 + Math.random() * 3.4;
      since = 0;
      const a = (Math.random() < 0.55 ? (Math.random() - 0.5) * 1.1 : Math.random() * TAU);
      const r = 34 + Math.random() * 24;
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      big[0]!.draw([x, 34, z], [x + 3, -9, z], 4);
      big[1]!.draw([x, 15, z], [x - z * 0.12, 2, z + x * 0.12], 3);
    }
    for (const b of big) b.mesh.visible = since < 0.09 || (since > 0.13 && since < 0.24);
    k.u.uFlash.value = Math.max(0, 1 - since * 2.6) * (k.calm ? 0.12 : 0.85) * (since > 0.09 && since < 0.13 ? 0.3 : 1);
    zap -= dt;
    if (zap < 0) { zap = 0.35 + Math.random() * 1.6; const i = Math.floor(Math.random() * 6); arc.draw(coils[i]!, coils[(i + 1) % 6]!, 1.6); }
    arc.mesh.visible = zap > 0.1 && Math.sin(t * 60) > -0.2 && zap < 0.6;
  });
  k.weather({ n: 420, r: 17, h: 11, v: [4, -19, 2], size: [0.006, 0.01], stretch: 34, colors: [0xb9b2d8, 0x8d88ad], shape: 'streak', add: 0.5, alpha: 0.5 });
  return { hemi: [0xb9b4d4, 0x4c4860, 1.7], sun: [0xffe9b0, 2.3, [10, 11, -3]], edge: 0xffd23c };
}

/** 7. 부유 정원 — 하늘섬, 폭포, 빛나는 새 떼. */
export function garden(k: StageKit): StageLook {
  k.u.uHaze.value.set(0xcfeaf6);
  k.u.uHazeAt.value.set(28, 95, -7, -20);
  k.sky(`c = mix(vec3(0.86, 0.95, 0.97), vec3(0.42, 0.74, 0.92), smoothstep(-0.05, 0.2, el)); c = mix(c, vec3(0.10, 0.42, 0.76), smoothstep(0.15, 0.95, el));
    vec2 h = normalize(d.xz); float base = 0.035 + 0.13 * smoothstep(0.42, 0.7, fbm(vec3(h * 2.1, 4.0))); float b = fbm(vec3(h * 7.0, el * 9.0)); float cu = smoothstep(0.0, 0.012, base + (b - 0.5) * 0.13 - el);
    float sh = fbm(vec3(h * 7.0 + 0.12, el * 9.0 + 0.5)); c = mix(c, mix(vec3(0.72, 0.86, 0.94), vec3(1.0, 1.0, 0.98), smoothstep(-0.02, 0.03, b - sh + el * 0.4)), cu);
    float w = fbm(vec3(d.xz * 3.0, d.y * 14.0)); c = mix(c, vec3(1.0), smoothstep(0.6, 0.68, w) * smoothstep(0.24, 0.4, el) * 0.6);`);
  k.floor(17.6, `
    float n = fbm(p * 0.8); c = mix(vec3(0.42, 0.60, 0.26), vec3(0.55, 0.71, 0.32), smoothstep(0.42, 0.56, n)); c *= 0.88 + 0.24 * noise(p * vec2(9.0, 5.0)); c = mix(c, vec3(0.30, 0.47, 0.22), smoothstep(0.62, 0.66, noise(p * 4.0)) * 0.6);
    vec3 st = vec3(0.86, 0.84, 0.76) - (fbm(p * 2.4) - 0.5) * 0.22; float row = floor((r - 3.0) / 1.15); float cnt = 14.0 + row * 7.0; float ja = fract(an / 6.28318 * cnt + row * 0.41) - 0.5;
    float seam = max(line(fract((r - 3.0) / 1.15 + 0.5) - 0.5, 0.055), line(abs(ja) - 0.5, 0.05 / max(r, 1.0) * cnt / 6.28318)); st = mix(st, vec3(0.42, 0.52, 0.28), seam);
    float paved = max(step(r, 5.3), step(7.6, r) * step(r, 9.9)); float path = step(abs(fract(an / 6.28318 * 4.0 + 0.5) - 0.5) * r, 0.2 + 0.03 * noise(p * 3.0)) * step(5.0, r); float gone = smoothstep(0.60, 0.64, fbm(p * 1.1 + 7.0));
    c = mix(c, st, max(paved, path) * (1.0 - gone)); float pet = abs(cos(an * 4.0)) * 1.5 + 0.7; c = mix(c, vec3(0.93, 0.55, 0.68), step(r, pet) * step(0.5, r) * 0.75); c = mix(c, vec3(0.98, 0.86, 0.5), step(r, 0.62));
    float fl = step(0.84, hash(floor(p * 3.0))) * smoothstep(0.26, 0.2, length(fract(p * 3.0) - 0.5)) * step(10.4, r); c = mix(c, mix(vec3(1.0, 0.72, 0.82), vec3(1.0, 0.97, 0.8), step(0.5, hash(floor(p * 3.0) + 4.0))), fl); c = mix(c, vec3(0.33, 0.45, 0.22), smoothstep(16.0, 17.6, r) * 0.6);`);
  k.plain(88, -17, cloudSea('1.0,1.0,1.0', '0.88,0.95,0.98', '0.66,0.83,0.92', 0.014));
  const crag = (r: number, h: number): Placed[] => [place(loft([{ y: 0.1, w: r * 2, d: r * 1.9, c: r * 0.55 }, { y: -h * 0.12, w: r * 2.1, d: r * 2, c: r * 0.6 }, { y: -h * 0.45, w: r * 1.35, d: r * 1.2, c: r * 0.35 }, { y: -h * 0.75, w: r * 0.75, d: r * 0.6, c: r * 0.2 }, { y: -h, w: r * 0.16, d: r * 0.12 }]), 0xa18f73), rock(r * 0.5, 0x8d7c63, [r * 0.55, -h * 0.35, r * 0.4], 1.3, 2), rock(r * 0.42, 0x937f64, [-r * 0.6, -h * 0.28, r * 0.35], 1.2, 5)];
  const tree = (s: number, pink = false): Placed[] => [rod(0.17 * s, 1.7 * s, 0x7a5a3d, [0, 0.8 * s, 0], [0, 0, 0.06], 6, 0.1 * s), ...([[0, 2.2, 0, 1], [0.6, 1.9, 0.25, 0.72], [-0.6, 1.85, -0.1, 0.75], [0.05, 2.85, 0.1, 0.66]] as const).map(([x, y, z, r], i) => puff(r * s, pink ? [0xff9cc0, 0xffb3cf, 0xf57fae, 0xffd0e0][i]! : [0x5fae4a, 0x77c04f, 0x4f9a48, 0x98d45c][i]!, [x * s, y * s, z * s], 0.8, 1))];
  k.far.push(...crag(17.4, 17).slice(0, 1).map((p) => ({ ...p, geometry: p.geometry.translate(0, -0.35, 0) })));
  // 둘레: 무너진 흰 기둥과 아치, 나무와 꽃 덤불
  const column = (h: number, broken: boolean): Placed[] => [box(1.2, 0.35, 1.2, 0xe9e4d6, [0, 0.17, 0]), rod(0.4, h, 0xf3efe3, [0, h / 2 + 0.3, 0], [0, 0, 0], 12, 0.34), ...(broken ? [] : [box(1.1, 0.32, 1.1, 0xe9e4d6, [0, h + 0.45, 0])]), ...[0, 1, 2, 3].map((i) => puff(0.24, 0x5da04a, [Math.cos(i * 1.7) * 0.36, 0.6 + i * h * 0.2, Math.sin(i * 1.7) * 0.36], 0.8, 0))];
  for (const deg of [-24, 96, 216]) {
    k.solid.push(...k.move(column(4.2, false), k.spot(deg, 16.3)), ...k.move(column(4.2, false), k.spot(deg + 12, 16.3)), ...k.move([box(4.8, 0.55, 1, 0xf0ebdd, [0, 0, 0]), box(5.1, 0.2, 1.25, 0xdcd6c6, [0, 0.36, 0]), ...[-1.6, -0.5, 0.7, 1.7].map((x, i) => puff(0.4 + (i % 2) * 0.14, i % 2 ? 0xff9cc0 : 0x6db552, [x, 0.55, 0.2], 0.6, 1))], k.spot(deg + 6, 16.2, 5.05)));
  }
  for (const [deg, h] of [[34, 2.6], [58, 1.4], [152, 3.1], [176, 1.7], [272, 2.2], [292, 3.3]] as const) k.solid.push(...k.move(column(h, true), k.spot(deg, 16.4)));
  for (const [deg, s, p] of [[20, 1.5, 0], [46, 1.2, 1], [76, 1.7, 0], [128, 1.4, 1], [164, 1.6, 0], [194, 1.2, 0], [252, 1.7, 1], [310, 1.5, 0], [324, 1.15, 1]] as const) k.solid.push(...k.move(tree(s, Boolean(p)), k.spot(deg, 16.9, 0, s * 3)));
  for (let i = 0; i < 34; i++) k.solid.push(...k.move([puff(k.rnd(0.22, 0.5), [0x6db552, 0x58a046, 0xff9cc0, 0xfff0b8][i % 4]!, [0, 0.12, 0], 0.7, 1)], k.spot(i * 10.6, k.rnd(15.6, 17))));
  // 이웃 하늘섬과 폭포
  const fall = `float n = noise(vec2(uv.x * 14.0, uv.y * 5.0 + t * 1.6)) * 0.6 + noise(vec2(uv.x * 34.0, uv.y * 9.0 + t * 2.6)) * 0.4; vec3 c = mix(vec3(0.42, 0.75, 0.9), vec3(1.0), smoothstep(0.42, 0.58, n)); float e = smoothstep(0.0, 0.12, uv.x) * smoothstep(1.0, 0.88, uv.x) * smoothstep(0.0, 0.4, uv.y); o = vec4(pow(c, vec3(2.2)), e * (0.65 + 0.35 * n));`;
  for (const [deg, r, y, s, water] of [[7, 39, 2.2, 8, 1], [-17, 58, 7, 9, 1], [40, 47, -2, 6, 0], [66, 34, 4.4, 4.4, 1], [101, 52, 3, 9, 1], [138, 36, -1, 5.5, 0], [168, 46, 5.4, 7.5, 1], [208, 38, 2.6, 5.5, 1], [246, 55, 6, 9, 1], [281, 35, 0.6, 5, 0], [318, 43, 4.6, 6.5, 1]] as const) {
    const at = k.spot(deg, r, y, k.rnd(-0.4, 0.4));
    k.far.push(...k.move([...crag(s, s * 1.5), place(new THREE.CylinderGeometry(s * 0.99, s * 1.02, 0.5, 14), 0x74b34d, [0, 0.12, 0]), ...tree(s * 0.42, deg % 2 === 0).map((p) => ({ ...p, geometry: p.geometry.translate(-s * 0.35, 0.3, -s * 0.2) })), ...tree(s * 0.3).map((p) => ({ ...p, geometry: p.geometry.translate(s * 0.45, 0.3, -s * 0.1) })), puff(s * 0.3, 0x83c457, [s * 0.1, 0.3, s * 0.45], 0.5, 1)], at));
    if (deg === 7) k.far.push(...k.move([...[-1, 1].flatMap((x) => [rod(0.5, 5, 0xf6f2e6, [x * 2.4, 2.9, -1], [0, 0, 0], 10), rod(0.5, 5, 0xf6f2e6, [x * 2.4, 2.9, -4], [0, 0, 0], 10)]), box(6.6, 0.8, 5, 0xefe9da, [0, 5.7, -2.5]), place(new THREE.SphereGeometry(2.5, 14, 7, 0, TAU, 0, Math.PI / 2), 0xf6a9c2, [0, 6, -2.5])], at));
    if (water) { const g = new THREE.PlaneGeometry(s * 0.42, s * 2.3, 1, 1).translate(s * 0.1, -s * 1.12, s * 1.03).applyMatrix4(at); k.flow(g, fall, { clear: true, haze: 0.6 }); }
  }
  // 빛나는 새 떼: 날개 두 장을 접었다 편다.
  const birds = Array.from({ length: k.low ? 9 : 18 }, (_, i) => ({ i, lane: i % 3, off: k.rnd(0, 1) }));
  const wing = k.own(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.22, 0, 0, -0.22, 1, 0, -0.12, 1, 0, -0.12, 0, 0, -0.22, 0.45, 0, -0.38], 3)));
  const flock = new THREE.InstancedMesh(wing, k.own(k.tone(new THREE.MeshBasicMaterial({ color: 0xfffbe0, side: THREE.DoubleSide }), false, 0)), birds.length * 2);
  flock.frustumCulled = false;
  k.group.add(flock);
  const [m, q, e, at, sc] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(0, 0, 0, 'YXZ'), new THREE.Vector3(), new THREE.Vector3()];
  k.every((t) => {
    for (const { i, lane, off } of birds) {
      const a = t * (0.13 + lane * 0.02) * (lane === 1 ? -1 : 1) + lane * 2.1 + i * 0.05 + off * 0.12;
      const r = 23 + lane * 7 + Math.sin(i * 2.3) * 1.6;
      at.set(Math.cos(a) * r, 5 + lane * 1.6 + Math.sin(t * 0.7 + i) * 0.6 + Math.sin(a * 2) * 1.4, Math.sin(a) * r);
      const flap = Math.sin(t * 9 + i * 1.7) * 0.7;
      for (const s of [0, 1]) { e.set(0, -a + (lane === 1 ? Math.PI : 0), s ? Math.PI - flap : flap); flock.setMatrixAt(i * 2 + s, m.compose(at, q.setFromEuler(e), sc.setScalar(0.75))); }
    }
    flock.instanceMatrix.needsUpdate = true;
  });
  k.weather({ n: 110, r: 18, h: 7, v: [0.5, 0.18, 0.3], sway: 0.9, size: [0.03, 0.08], colors: [0xfff6b8, 0xffd0e0], shape: 'dot', add: 0.8, alpha: 0.75 });
  return { hemi: [0xeaf6ff, 0x86a06a, 1.65], sun: [0xfff6dc, 2.8, [-6, 14, 7]], edge: 0xff7fb0 };
}
