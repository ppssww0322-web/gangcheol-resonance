import * as THREE from 'three';
import { loft, place, type Placed } from '../parts';
import { RAD, type StageKit, TAU, type V3 } from './kit';
import { beam, box, plate, puff, rock, rod, wire } from './props';
import type { StageLook } from './index';

/** 간판 글자. 모두 지어낸 가게다. */
const SIGNS = ['국밥', '야시장', '만두', '부품상', '수리점', '찻집', '고철삽니다', '이십사시', '국수', '충전소', '약방', '노래방', '여관', '중고코어'] as const;
const NEON = ['#ff4fa3', '#39f0ff', '#ffd23f', '#ff5a3c', '#8dff5a', '#b98cff'] as const;

/** 간판 그림 한 장에 모든 가게 이름을 네온으로 쓴다. 4칸 × 4줄, 한 칸은 세로 간판. */
function signTexture(): { texture: THREE.CanvasTexture; cell(i: number): [number, number, number, number] } {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1536;
  const c = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const w = 2048 / SIGNS.length;
  const draw = () => {
    c.fillStyle = '#0b0a16';
    c.fillRect(0, 0, 2048, 1536);
    SIGNS.forEach((text, i) => {
      const x = i * w;
      const color = NEON[i % NEON.length]!;
      const fill = i % 4 === 2;
      c.fillStyle = fill ? color : '#120f22';
      c.fillRect(x + 6, 6, w - 12, 1012);
      c.lineWidth = 7;
      c.strokeStyle = color;
      c.shadowColor = color;
      c.shadowBlur = 26;
      c.strokeRect(x + 15, 15, w - 30, 994);
      const size = Math.min(w * 0.78, 940 / text.length);
      c.font = `400 ${size}px "Black Han Sans", sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      [...text].forEach((ch, n) => {
        const y = 512 + (n - (text.length - 1) / 2) * Math.min(size * 1.12, 960 / text.length);
        c.fillStyle = fill ? '#160f1e' : '#fff8ee';
        if (!fill) { c.strokeStyle = color; c.lineWidth = 9; c.strokeText(ch, x + w / 2, y); }
        else c.shadowBlur = 0;
        c.fillText(ch, x + w / 2, y);
      });
    });
    // 아래쪽: 가게 위에 거는 가로 간판
    SIGNS.forEach((text, i) => {
      const [x, y] = [(i % 4) * 512, 1024 + Math.floor(i / 4) * 128];
      const color = NEON[(i + 2) % NEON.length]!;
      c.fillStyle = i % 3 === 1 ? color : '#120f22';
      c.fillRect(x + 4, y + 4, 504, 120);
      c.shadowColor = color;
      c.shadowBlur = 18;
      c.strokeStyle = color;
      c.lineWidth = 6;
      c.strokeRect(x + 11, y + 11, 490, 106);
      c.font = '400 88px "Black Han Sans", sans-serif';
      if (i % 3 === 1) { c.shadowBlur = 0; c.fillStyle = '#160f1e'; }
      else { c.lineWidth = 8; c.strokeText(text, x + 256, y + 68, 450); c.fillStyle = '#fff8ee'; }
      c.fillText(text, x + 256, y + 68, 450);
      c.shadowBlur = 0;
    });
    texture.needsUpdate = true;
  };
  draw();
  // 글꼴이 늦게 도착하면 다시 쓴다.
  void document.fonts.load('80px "Black Han Sans"', SIGNS.join('')).then(draw).catch(() => {});
  return { texture, cell: (i) => {
    if (i >= 100) { const n = (i - 100) % SIGNS.length; const v = 1 / 3 - Math.floor(n / 4) / 12; return [(n % 4) / 4, v - 1 / 12, (n % 4 + 1) / 4, v]; }
    return [(i % SIGNS.length) / SIGNS.length, 1 / 3, ((i % SIGNS.length) + 1) / SIGNS.length, 1];
  } };
}

/** 2. 네온 야시장 — 비 오는 골목, 젖은 바닥에 비친 한글 간판. */
export function neonmarket(k: StageKit): StageLook {
  k.u.uHaze.value.set(0x2a1c4a);
  k.u.uHazeAt.value.set(24, 75, -30, -60);
  k.sky(`c = mix(vec3(0.42, 0.18, 0.42), vec3(0.09, 0.08, 0.22), smoothstep(-0.02, 0.4, el)); c += vec3(0.10, 0.02, 0.12) * smoothstep(0.45, 0.65, fbm(vec3(d.xz * 2.0, d.y * 5.0)));
    for (int i = 0; i < 3; i++) { float f = float(i); float b = floor(az * (11.0 + f * 5.0) + f * 3.0); float h = 0.05 + (2.0 - f) * 0.055 + hash(vec2(b, f)) * 0.15; float bl = step(el, h); vec3 bc = mix(vec3(0.26, 0.15, 0.38), vec3(0.10, 0.08, 0.20), f / 2.0); vec2 wi = vec2(az * 160.0, el * 190.0); float lit = step(0.80, hash(floor(wi) + f * 9.0)) * step(0.3, fract(wi.x)) * step(0.35, fract(wi.y)); bc = mix(bc, mix(vec3(1.0, 0.72, 0.35), vec3(0.4, 0.85, 1.0), step(0.5, hash(floor(wi) * 1.7))), lit * 0.75); c = mix(c, bc, bl); }`);
  k.floor(17.9, `
    float puddle = smoothstep(0.47, 0.53, fbm(p * 0.42 + 3.0)); c = vec3(0.20, 0.21, 0.30) - (fbm(p * 2.0) - 0.5) * 0.10; vec2 q = p / vec2(1.5, 0.75); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = abs(fract(q) - 0.5); float seam = max(line(f.x - 0.5, 0.03), line(f.y - 0.5, 0.06)); c *= 0.9 + 0.22 * hash(floor(q)); c *= 1.0 - seam * 0.5 * (1.0 - puddle);
    c = mix(c, vec3(0.09, 0.09, 0.17), puddle * 0.8); a = mix(0.80, 0.46, puddle); float mk = line(r - 6.6, 0.12) + line(r - 7.0, 0.05); c = mix(c, vec3(0.75, 0.72, 0.62), mk * 0.5 * smoothstep(0.4, 0.55, fbm(p * 1.8)) * (1.0 - puddle)); vec2 mh = p - vec2(4.6, -8.5); float ml = length(mh); c = mix(c, vec3(0.11, 0.11, 0.17) + 0.09 * step(0.5, fract((mh.x + mh.y) * 4.0)), step(ml, 0.9)); a = mix(a, 1.0, step(ml, 0.9));`, true).renderOrder = -2;
  k.far.push(rod(60, 0.2, 0x0c0a18, [0, -26, 0], [0, 0, 0], 24));
  // 골목을 둘러싼 가게: 아래는 진열대와 차양, 위는 창문
  const { texture, cell } = signTexture();
  k.own(texture);
  const signs: THREE.BufferGeometry[] = [];
  const sign = (i: number, m: THREE.Matrix4, w: number, h: number) => {
    const [u0, v0, u1, v1] = cell(i);
    for (const back of [0, 1]) {
      const g = new THREE.PlaneGeometry(w, h);
      const uv = g.getAttribute('uv');
      for (let n = 0; n < 4; n++) uv.setXY(n, u0 + (u1 - u0) * uv.getX(n), v0 + (v1 - v0) * uv.getY(n));
      if (back) g.rotateY(Math.PI);
      g.translate(0, 0, back ? -0.08 : 0.08);
      signs.push(g.applyMatrix4(m));
    }
  };
  let n = 0;
  for (let i = 0; i < 18; i++) {
    const deg = i * 20 + 4;
    const h = 5 + k.rnd(0, 3.6);
    const color = [0x3a3452, 0x2d3350, 0x4a3350, 0x33304a][i % 4]!;
    k.building(k.spot(deg, 23.4, 0, k.rnd(-0.05, 0.05)), 7.6, 6, h, color, 0, 0.42, 3.1);
    const tint = Number(`0x${NEON[i % 6]!.slice(1)}`);
    k.solid.push(...k.move([
      box(7.6, 0.4, 6.1, 0x231f38, [0, 3, 0]), box(0.5, 3, 0.5, 0x1d1a30, [-3.6, 1.5, 3]), box(0.5, 3, 0.5, 0x1d1a30, [3.6, 1.5, 3]), box(7.4, 3, 0.4, 0x171428, [0, 1.5, 0.4]),
      box(6.2, 0.95, 1.1, 0x54405e, [0, 0.47, 3.7]), box(6.5, 0.14, 1.35, 0x8b6a58, [0, 1, 3.7]),
      ...[-2.6, -1.3, 0, 1.3, 2.6].map((x, j) => plate([[-0.65, 0], [0.65, 0], [0.65, 1.7], [-0.65, 1.7]], 0.07, j % 2 ? 0xe8dcc8 : [0xc23a4c, 0x2f8f94, 0xd08a2c][i % 3]!, [x, 2.3, 4.5], [-1.08, 0, 0])),
      ...[-2.2, -0.9, 0.5, 1.9].map((x, j) => (j % 2 ? rod(0.24, 0.4, 0xb8bcc4, [x, 1.25, 3.7], [0, 0, 0], 9, 0.3) : box(0.6, 0.4, 0.5, [0xd8593a, 0xe6b24a, 0x59a05a][(i + j) % 3]!, [x, 1.25, 3.7]))),
    ], k.spot(deg, 23.4)));
    k.glow.push(...k.move([box(5.8, 0.12, 0.12, tint, [0, 2.85, 2.9]), box(5, 1.5, 0.08, 0xffb765, [0, 1.95, 0.66])], k.spot(deg, 23.4)));
    k.halo(new THREE.Vector3(0, 1.9, 3.5).applyMatrix4(k.spot(deg, 23.4)).toArray(), 3.4, 0x9a5a28);
    // 세로 간판
    const sm = k.spot(deg + (i % 2 ? 8.2 : -8), 19.4, 5.2 + k.rnd(-0.4, 0.9), i % 2 ? 0.62 : -0.62);
    const [sw, sh] = [1.35, 1.35 + SIGNS[n % 14]!.length * 0.78];
    sign(n++, sm, sw, sh);
    k.halo(new THREE.Vector3().setFromMatrixPosition(sm).toArray(), 2.2, tint, i % 5 === 1 ? 11 : 0);
    sign(100 + i, k.spot(deg, 19.85, 3.78, 0, 0.12), 5.4, 1.35);
    if (i % 2 === 0) { const s2 = k.spot(deg, 20.3, h - 0.6); sign(n++, s2.multiply(new THREE.Matrix4().makeRotationZ(0)), 1.5, 3.6); k.halo(new THREE.Vector3().setFromMatrixPosition(s2).toArray(), 3.4, tint); }
  }
  const merged = k.own(mergeAll(signs));
  const board = new THREE.Mesh(merged, k.own(k.tone(new THREE.MeshBasicMaterial({ map: texture }), false, 0)));
  k.group.add(board);
  k.mirrored.push(board);
  // 뒤쪽 고층 건물
  for (let i = 0; i < 16; i++) k.building(k.spot(i * 22.5 + 9, 34 + (i % 3) * 8, 0, k.rnd(-0.3, 0.3)), 9, 8, 11 + k.rnd(0, 9), 0x272443, 0, 0.3, 0);
  // 골목 위를 가로지르는 줄과 등
  for (let i = 0; i < 9; i++) {
    const [a, b] = [i * 40, i * 40 + 66];
    const p = (deg: number): V3 => [Math.cos(deg * RAD) * 20, 6.4, Math.sin(deg * RAD) * 20];
    const [s, e] = [p(a), p(b)];
    k.solid.push(...wire(s, e, 1.3, 0.025, 0x15122a, 10));
    for (let j = 1; j < 8; j++) {
      const u = j / 8;
      const at: V3 = [s[0] + (e[0] - s[0]) * u, 6.4 - Math.sin(u * Math.PI) * 1.3 - 0.38, s[2] + (e[2] - s[2]) * u];
      const c = [0xff7a45, 0xffc65a, 0xff5a78][(i + j) % 3]!;
      k.glow.push(place(new THREE.SphereGeometry(0.27, 8, 6), c, at, [0, 0, 0], [1, 1.2, 1]));
      k.solid.push(rod(0.13, 0.1, 0x2a1a20, [at[0], at[1] + 0.33, at[2]]));
      if (j % 2) k.halo(at, 1.3, c);
    }
  }
  for (const deg of [12, 100, 190, 283]) k.solid.push(...k.move([rod(0.34, 0.9, 0x5d6a86, [0, 0.45, 0], [0, 0, 0], 12), rod(0.3, 0.8, 0x86505a, [0.8, 0.4, 0.2], [0, 0, 0], 12), box(0.9, 0.7, 0.8, 0x7a5a44, [-0.8, 0.35, 0])], k.spot(deg, 17.4)));
  k.weather({ n: 750, r: 18, h: 11, v: [1.2, -17, 0.8], size: [0.005, 0.009], stretch: 36, colors: [0xb8d8ff, 0xffb8e6], shape: 'streak', add: 0.6, alpha: 0.55 });
  // 빗방울이 만드는 동그라미
  if (!k.low) k.flow(new THREE.CircleGeometry(17.5, 48).rotateX(-Math.PI / 2), `vec2 g = w.xz * 2.3; vec2 id = floor(g); float h = hash(id); float u = fract(t * 1.3 + h * 7.0); vec2 f = fract(g) - 0.5 - (vec2(hash(id + 3.0), hash(id + 8.0)) - 0.5) * 0.5; float r = length(f); float ring = smoothstep(0.05, 0.0, abs(r - u * 0.32)) * (1.0 - u); o = vec4(vec3(0.09, 0.12, 0.18) * ring, 1.0);`, { add: true, at: [0, 0.03, 0] });
  k.finish();
  k.mirror();
  return { hemi: [0xb0a8dc, 0x5a4a78, 1.75], sun: [0xffd0ea, 1.9, [-7, 12, 5]], edge: 0xff4fa3, done: true };
}

function mergeAll(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const flat = list.map((x) => x.toNonIndexed());
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]] as const) {
    const out = new Float32Array(flat.reduce((n, x) => n + x.getAttribute(name).array.length, 0));
    let at = 0;
    for (const x of flat) { out.set(x.getAttribute(name).array, at); at += x.getAttribute(name).array.length; }
    g.setAttribute(name, new THREE.BufferAttribute(out, size));
  }
  return g;
}

/** 3. 잠든 제철소 — 흐르는 쇳물, 불티, 멈춘 거대 집게. */
export function steelworks(k: StageKit): StageLook {
  k.u.uHaze.value.set(0x5a2414);
  k.u.uHazeAt.value.set(22, 62, -4, -14);
  k.sky(`c = mix(vec3(0.50, 0.20, 0.10), vec3(0.12, 0.08, 0.08), smoothstep(-0.05, 0.42, el)); c += vec3(0.16, 0.05, 0.0) * smoothstep(0.5, 0.7, fbm(vec3(d.xz * 2.4, d.y * 4.0)));
    float bay = az / 6.28318 * 24.0; float f = abs(fract(bay) - 0.5); vec2 g = vec2(fract(bay * 6.0), fract(el * 42.0)); float win = step(0.12, g.x) * step(0.16, g.y) * step(f, 0.36) * step(0.13, el) * step(el, 0.25); float br = hash(vec2(floor(bay * 6.0), floor(el * 42.0)));
    c = mix(c, mix(vec3(0.17, 0.08, 0.06), vec3(0.95, 0.52, 0.22), step(0.35, br) * (0.6 + 0.4 * br)), win); c = mix(c, vec3(0.10, 0.06, 0.06), step(0.45, f)); c = mix(c, vec3(0.10, 0.06, 0.06), line(el - 0.275, 0.012) + line(el - 0.105, 0.01)); float tr = step(0.36, el); c = mix(c, vec3(0.09, 0.06, 0.065), tr * step(0.42, abs(fract(az * 9.0 + el * 6.0) - 0.5)) );`);
  k.floor(15.5, `
    vec2 q = p / 2.4; vec2 id = floor(q); vec2 f = fract(q); c = vec3(0.30, 0.275, 0.27) * (0.86 + 0.26 * hash(id)); c -= (fbm(p * 1.3) - 0.5) * 0.14; float seam = max(line(abs(f.x - 0.5) - 0.5, 0.02), line(abs(f.y - 0.5) - 0.5, 0.02)); c *= 1.0 - seam * 0.65;
    vec2 b = abs(f - 0.5) - 0.42; float bolt = smoothstep(0.035, 0.022, length(b)); c = mix(c, vec3(0.52, 0.45, 0.40), bolt); vec2 dm = fract(p * 3.4) - 0.5; float tread = smoothstep(0.20, 0.14, abs(dm.x + dm.y * (mod(floor(p.x * 3.4) + floor(p.y * 3.4), 2.0) * 2.0 - 1.0)) + 0.45 * abs(dm.x)) * step(0.55, hash(id + 5.0)); c += tread * 0.055;
    c = mix(c, vec3(0.48, 0.22, 0.12), smoothstep(0.56, 0.66, fbm(p * 0.8 + 12.0)) * 0.55); float hz = step(13.9, r) * step(r, 15.0); c = mix(c, mix(vec3(0.12, 0.10, 0.10), vec3(0.92, 0.62, 0.14), step(0.5, fract(an / 6.28318 * 44.0 + r * 0.4))), hz * (0.5 + 0.45 * noise(p * 2.0))); c = mix(c, vec3(0.86, 0.60, 0.22), line(r - 5.6, 0.16) * smoothstep(0.35, 0.5, fbm(p * 1.7)) * 0.7);
    c += vec3(0.45, 0.13, 0.02) * smoothstep(13.0, 15.5, r) * 0.6;`);
  const lava = (dir: string) => `vec2 q = ${dir}; float n = fbm(q + fbm(q * 0.8 - t * 0.05) * 1.2); vec3 c = mix(vec3(1.0, 0.93, 0.55), vec3(1.0, 0.50, 0.07), smoothstep(0.34, 0.5, n)); c = mix(c, vec3(0.62, 0.10, 0.02), smoothstep(0.52, 0.6, n)); c = mix(c, vec3(0.13, 0.05, 0.04), smoothstep(0.62, 0.66, n)); o = vec4(pow(c, vec3(2.2)), 1.0);`;
  k.plain(21.5, -1.1, lava('vec2(atan(w.z, w.x) * 9.0 + t * 0.22, length(w.xz) * 0.55)'), 14.5);
  k.far.push(rod(15.5, 3, 0x3a2c28, [0, -1.52, 0], [0, 0, 0], 48, 15.5));
  k.far.push(place(new THREE.RingGeometry(21, 60, 48).rotateX(-Math.PI / 2), 0x2e2220, [0, -0.4, 0]), place(new THREE.CylinderGeometry(21.05, 21.05, 1.4, 48, 1, true).scale(-1, 1, 1), 0x4a332b, [0, -1.05, 0]));
  for (let i = 0; i < 20; i++) k.halo([Math.cos(i * 0.314) * 18, -0.6, Math.sin(i * 0.314) * 18], 4.6, 0x8a2a06, 1 + (i % 3) * 0.4);
  // 기둥과 지붕 골조
  for (let i = 0; i < 12; i++) {
    const deg = i * 30 + 15;
    k.solid.push(...k.move([box(1.5, 17, 1.2, 0x4d3a34, [0, 8, 0]), box(2, 0.8, 1.8, 0x5e463c, [0, 0, 0]), ...[3, 6.5, 10].map((y) => box(1.9, 0.35, 1.5, 0x6d5044, [0, y, 0])), box(0.3, 14, 0.4, 0x7a5a48, [0.95, 8, 0.5])], k.spot(deg, 25)));
    const p = (d: number): V3 => [Math.cos(d * RAD) * 25, 10.6, Math.sin(d * RAD) * 25];
    k.solid.push(beam(p(deg), p(deg + 30), 0.4, 0x4a3730, 4), beam([p(deg)[0], 8.8, p(deg)[2]], [p(deg + 30)[0], 8.8, p(deg + 30)[2]], 0.22, 0x4a3730, 4));
  }
  const fall = 'float n = noise(vec2(uv.x * 10.0, uv.y * 7.0 + t * 1.5)) * 0.6 + noise(vec2(uv.x * 26.0, uv.y * 12.0 + t * 2.4)) * 0.4; vec3 c = mix(vec3(1.0, 0.42, 0.05), vec3(1.0, 0.95, 0.62), smoothstep(0.36, 0.6, n)); float e = smoothstep(0.0, 0.1, uv.x) * smoothstep(1.0, 0.9, uv.x); o = vec4(pow(c, vec3(2.2)), e);';
  const pour = (m: THREE.Matrix4, w: number, h: number) => k.flow(new THREE.CylinderGeometry(w * 0.42, w * 0.55, h, 12, 1, true).translate(0, -h / 2, 0).applyMatrix4(m), fall, { clear: true, haze: 0 });
  // 용광로: 시작 방향의 주인공
  const fm = k.spot(3, 29.5);
  k.solid.push(...k.move([
    place(loft([{ y: -0.5, w: 10, d: 9, c: 3 }, { y: 4, w: 9.4, d: 8.6, c: 2.8 }, { y: 7.4, w: 10.6, d: 9.8, c: 3.2 }, { y: 11.5, w: 7, d: 6.6, c: 2.2 }, { y: 15, w: 5.4, d: 5.2, c: 1.7 }, { y: 16, w: 7, d: 6.6, c: 2.1 }]), 0x5b4038),
    ...[1.4, 4, 7.4, 11.5].map((y, i) => place(loft([{ y: y - 0.3, w: [10.3, 9.9, 11, 7.4][i]!, d: [9.3, 9, 10.2, 7][i]!, c: 3 }, { y: y + 0.3, w: [10.3, 9.9, 11, 7.4][i]!, d: [9.3, 9, 10.2, 7][i]!, c: 3 }]), 0x7d5a49)),
    box(4.2, 3.4, 1.4, 0x3d2c28, [0, 2, 4.5]), box(5, 0.6, 2, 0x8a624c, [0, 3.9, 4.6]), box(2.6, 0.7, 6.2, 0x4d3932, [0, 0.3, 7]),
    ...[-1, 1].flatMap((s) => [rod(0.8, 11, 0x6b4a3d, [s * 6.4, 5.5, 1], [0, 0, 0], 10), beam([s * 6.4, 10.6, 1], [s * 2.6, 13.4, 1], 0.7, 0x6b4a3d, 8), rod(1.05, 0.5, 0x8a624c, [s * 6.4, 7.6, 1], [0, 0, 0], 10)]),
  ], fm));
  k.glow.push(...k.move([box(2.5, 1.9, 0.2, 0xffd060, [0, 1.7, 5.2]), box(2, 0.14, 5.8, 0xffb038, [0, 0.72, 7.2]), ...[-2.4, 0, 2.4].map((x) => box(1.1, 0.5, 0.2, 0xff8a2a, [x, 6.1, 5]))], fm));
  k.halo(new THREE.Vector3(0, 2, 6).applyMatrix4(fm).toArray(), 7, 0xc24a10, 1.3);
  pour(new THREE.Matrix4().multiplyMatrices(fm, new THREE.Matrix4().makeTranslation(0, 0.7, 10.1)), 2.4, 2);
  // 기울어진 쇳물 통 둘
  for (const deg of [122, 238]) {
    const m = k.spot(deg, 24, 6.2);
    k.solid.push(...k.move([
      place(loft([{ y: -2.6, w: 3.2, d: 3.2, c: 0.95 }, { y: 2, w: 4.4, d: 4.4, c: 1.3 }, { y: 2.1, w: 4.8, d: 4.8, c: 1.4 }, { y: 2.6, w: 4.8, d: 4.8, c: 1.4 }]), 0x5a4640, [0, 0, 0], [0.75, 0, 0]), rod(0.5, 6.4, 0x8a624c, [0, 0.3, 0.2], [0, 0, Math.PI / 2], 10),
      ...[-1, 1].flatMap((s) => [box(0.6, 7, 0.8, 0x7a4a34, [s * 3.1, 3, 0.2]), box(1.1, 0.9, 1.3, 0x4a3730, [s * 3.1, 0.3, 0.2])]), box(7.4, 0.9, 1.2, 0x7a4a34, [0, 6.4, 0.2]),
    ], m));
    k.glow.push(...k.move([place(new THREE.CircleGeometry(1.95, 16), 0xffc850, [0, 1.75, 1.85], [-0.82, 0, 0])], m));
    pour(new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeTranslation(0, 0.4, 3.3)), 1.5, 7.6);
    k.halo(new THREE.Vector3(0, 0, 3.4).applyMatrix4(m).toArray(), 5, 0xb8420c, 1.7);
    k.halo(new THREE.Vector3(0, -6.6, 3.4).applyMatrix4(m).toArray(), 4, 0xd06018, 2.3);
  }
  // 멈춘 거대 집게
  for (const [deg, r, y] of [[62, 21, 7.6], [180, 22, 7], [302, 21, 8]] as const) {
    const list: Placed[] = [rod(1.3, 1.1, 0xb8652c, [0, 0, 0], [0, 0, 0], 12, 0.9), rod(0.5, 2.4, 0x3b2f2c, [0, 1.6, 0], [0, 0, 0], 10), box(1.6, 0.7, 1.6, 0xb8652c, [0, 2.9, 0])];
    for (let i = 0; i < 4; i++) list.push(plate([[0.5, 0.3], [1.9, 0.1], [2.7, -1.6], [2.3, -3.6], [1.2, -4.9], [1.7, -3.3], [1.8, -1.8], [1.2, -0.8], [0.5, -0.6]], 0.55, i % 2 ? 0xa65a28 : 0xc47433, [0, 0, 0], [0, (i / 4) * TAU + 0.4, 0]), rod(0.3, 0.9, 0x3b2f2c, [Math.cos(-(i / 4) * TAU - 0.4) * 1.9, -0.1, Math.sin(-(i / 4) * TAU - 0.4) * 1.9], [Math.PI / 2, 0, 0], 8));
    for (const s of [-0.5, 0.5]) for (let j = 0; j < 9; j++) list.push(box(0.16, 0.7, 0.3, 0x4a3b36, [s, 3.6 + j * 0.75, 0], [0, j % 2 ? Math.PI / 2 : 0, 0]));
    const p = k.prop(list, k.spot(deg, r, y));
    const yaw = p.group.rotation.y;
    k.every((t) => { p.group.rotation.set(Math.sin(t * 0.5 + deg) * 0.025, yaw, Math.sin(t * 0.37 + deg) * 0.03); });
  }
  // 배관
  for (let i = 0; i < 9; i++) { const d = 34 + i * 38; const c = [0x7a4a34, 0x5e4a42, 0x8a5a30][i % 3]!; k.solid.push(...k.move([rod(0.42, 6, c, [0, 3, 0], [0, 0, 0], 9), rod(0.56, 0.35, 0x3b2f2c, [0, 2, 0], [0, 0, 0], 9), rod(0.42, 3.4, c, [1.6, 5.9, 0], [0, 0, Math.PI / 2], 9), rod(0.34, 4.4, 0x5e4a42, [-1.1, 2.2, 0.3], [0, 0, 0], 9)], k.spot(d, 22.6))); }
  k.weather({ n: 190, r: 21, h: 9, y: -1, v: [0.4, 2.1, 0.2], sway: 0.7, size: [0.015, 0.045], colors: [0xffc45a, 0xff6a1e], shape: 'dot', add: 1 });
  k.weather({ n: 60, r: 21, h: 9, y: -1, hole: 13, v: [0.9, 4.2, 0.5], sway: 0.3, size: [0.012, 0.02], stretch: 9, colors: [0xffe08a, 0xff8a3a], shape: 'streak', add: 1 });
  return { hemi: [0xe0b8a0, 0x7a3a24, 1.7], sun: [0xffd9b0, 2.2, [9, 11, -4]], edge: 0xff8a2a };
}

/** 8. 심해 돔 — 유리 천장 너머 고래, 흔들리는 물빛. */
export function dome(k: StageKit): StageLook {
  k.u.uHaze.value.set(0x0e5468);
  k.u.uHazeAt.value.set(26, 74, -6, -30);
  k.sky(`c = mix(vec3(0.03, 0.24, 0.33), vec3(0.05, 0.42, 0.50), smoothstep(-0.1, 0.35, el)); c = mix(c, vec3(0.38, 0.80, 0.78), smoothstep(0.4, 1.5, el)); float ray = fbm(vec3(normalize(d.xz) * 3.4, 1.0)); c += vec3(0.10, 0.22, 0.20) * smoothstep(0.5, 0.62, ray) * smoothstep(0.02, 0.5, el) * 0.8;
    c = mix(c, vec3(0.03, 0.30, 0.38), ridge(d, el, 0.07, 0.17, 2.4, 3.0) * 0.8); c = mix(c, vec3(0.02, 0.20, 0.28), ridge(d, el, 0.02, 0.12, 4.0, 8.0));`);
  k.floor(22, `
    float row = floor(r / 1.6); float cnt = max(6.0, floor(row * 6.28318)); float cell = floor(an / 6.28318 * cnt + 0.5 * mod(row, 2.0)); float h = hash(vec2(cell, row)); c = mix(vec3(0.66, 0.79, 0.76), vec3(0.50, 0.69, 0.70), step(0.5, h)); c = mix(c, vec3(0.80, 0.86, 0.80), step(0.86, h)); c -= (fbm(p * 1.4) - 0.5) * 0.12;
    float f = abs(fract(an / 6.28318 * cnt + 0.5 * mod(row, 2.0)) - 0.5); float seam = max(line(abs(fract(r / 1.6) - 0.5) - 0.5, 0.025), line(f - 0.5, 0.035 / max(r, 0.6) * cnt / 6.28318)); c = mix(c, vec3(0.16, 0.36, 0.42), seam * 0.8);
    float wv = 0.0; for (int i = 0; i < 3; i++) wv += line(r - 8.6 - float(i) * 0.55 - 0.2 * sin(an * 18.0 + float(i) * 2.0), 0.1); c = mix(c, vec3(0.08, 0.32, 0.42), clamp(wv, 0.0, 1.0) * 0.85); float sp = step(abs(fract(an / 6.28318 * 2.0 - r * 0.13) - 0.5), 0.14) * step(r, 3.4) * step(0.4, r); c = mix(c, vec3(0.10, 0.42, 0.50), sp * 0.8); c = mix(c, vec3(0.93, 0.92, 0.86), line(r - 3.8, 0.12)); c *= 1.0 - smoothstep(15.0, 22.0, r) * 0.45;`);
  k.flow(new THREE.CircleGeometry(21.8, 56).rotateX(-Math.PI / 2), `vec2 q = w.xz * 0.55; float a = noise(vec3(q, t * 0.45)); float b = noise(vec3(q * 1.7 + 9.0, t * 0.6)); float n = 1.0 - abs(a - b) * 3.2; o = vec4(vec3(0.30, 0.62, 0.58) * pow(clamp(n, 0.0, 1.0), 5.0) * 0.2, 1.0);`, { add: true, at: [0, 0.02, 0] });
  k.plain(88, -1.2, `float n = fbm(w.xz * 0.16); float rp = sin(w.x * 1.1 + n * 9.0) * 0.5 + 0.5; vec3 c = mix(vec3(0.06, 0.26, 0.31), vec3(0.13, 0.38, 0.40), smoothstep(0.35, 0.65, n) * 0.6 + rp * 0.25); o = vec4(pow(c, vec3(2.2)), 1.0);`);
  // 유리 돔의 뼈대
  const ico = new THREE.IcosahedronGeometry(23, 2);
  const p = ico.getAttribute('position');
  const seen = new Set<string>();
  const v = (i: number): V3 => [p.getX(i), p.getY(i) - 1, p.getZ(i)];
  for (let i = 0; i < p.count; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]] as const) {
    const [s, e] = [v(i + a), v(i + b)];
    const key = [s, e].map((q) => q.map((n) => n.toFixed(1)).join()).sort().join('|');
    if (seen.has(key) || (s[1] < -0.5 && e[1] < -0.5)) continue;
    seen.add(key);
    k.solid.push(beam(s, e, 0.13, 0x9cc4c2, 4));
    if (seen.size % 2) k.solid.push(place(new THREE.IcosahedronGeometry(0.34, 0), 0xd8ebe4, s));
  }
  ico.dispose();
  k.flow(new THREE.SphereGeometry(23.1, 40, 14, 0, TAU, 0, Math.PI / 2), 'vec3 n = normalize(w); vec3 e = normalize(cameraPosition - w); float rim = pow(1.0 - abs(dot(n, e)), 3.0); float gl = smoothstep(0.0, 0.03, sin(n.x * 9.0 + n.y * 13.0) - 0.965); o = vec4(vec3(0.20, 0.52, 0.55) * (rim * 0.6 + gl * 0.25), 1.0);', { add: true, at: [0, -1, 0] });
  k.solid.push(place(new THREE.TorusGeometry(22.4, 0.55, 6, 60).rotateX(Math.PI / 2), 0xc7d9d2, [0, 0.1, 0]));
  for (let i = 0; i < 12; i++) { const d = i * 30 + 10; k.solid.push(...k.move([box(1.3, 0.5, 1.3, 0xd8e6de, [0, 0.25, 0]), rod(0.26, 1.9, 0x2f6f78, [0, 1.3, 0], [0, 0, 0], 8), rod(0.5, 0.25, 0xd8e6de, [0, 2.3, 0], [0, 0, 0], 8)], k.spot(d, 19.5))); const at: V3 = [Math.cos(d * RAD) * 19.5, 2.75, Math.sin(d * RAD) * 19.5]; k.glow.push(place(new THREE.SphereGeometry(0.34, 10, 8), 0xa8fff2, at)); k.halo(at, 1.7, 0x2f9a94, 0.8 + (i % 3) * 0.3); }
  // 바깥: 가라앉은 도시, 바위, 산호, 바닷말
  for (const [deg, r, w, h, lean] of [[-22, 44, 7, 13, 0.1], [30, 50, 9, 11, -0.14], [58, 38, 6, 8, 0.2], [118, 46, 8, 14, 0.05], [152, 36, 6, 6, -0.25], [203, 48, 9, 12, 0.12], [236, 37, 6, 9, -0.08], [286, 45, 8, 13, 0.16], [322, 40, 6, 7, 0]] as const) k.building(k.spot(deg, r, 0, k.rnd(-0.6, 0.6), 0, lean), w, w * 0.8, h, 0x2f6b74, 5, 0.12, -3);
  for (let i = 0; i < 26; i++) k.far.push(...k.move([rock(k.rnd(1.2, 3.4), [0x2a5f68, 0x346e72, 0x24525e][i % 3]!, [0, 0, 0], 0.8, i)], k.spot(i * 13.8 + k.rnd(-4, 4), k.rnd(26, 40), -0.8)));
  const coral = (c: number, s: number): Placed[] => Array.from({ length: 7 }, (_, i) => { const a = i * 0.9; return beam([0, 0, 0], [Math.cos(a) * s * 0.9, s * (1.2 + (i % 3) * 0.5), Math.sin(a) * s * 0.7], 0.16 * s, c, 5); }).concat(Array.from({ length: 7 }, (_, i) => { const a = i * 0.9; return puff(0.3 * s, c, [Math.cos(a) * s * 0.9, s * (1.2 + (i % 3) * 0.5), Math.sin(a) * s * 0.7], 0.9, 1); }));
  for (let i = 0; i < 20; i++) k.far.push(...k.move(coral([0xff7f86, 0xffb35c, 0xd873c8, 0x62d6b8][i % 4]!, k.rnd(0.8, 1.7)), k.spot(i * 18 + k.rnd(-5, 5), k.rnd(24.6, 29), -1.2)));
  const kelp: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 46; i++) { const g = new THREE.PlaneGeometry(0.75, k.rnd(5, 11), 1, 8); g.translate(0, g.parameters.height / 2, 0); kelp.push(g.applyMatrix4(k.spot(k.rnd(0, 360), k.rnd(25, 35), -1.4, k.rnd(-1, 1)))); }
  const kg = mergeAll(kelp);
  k.flow(kg, 'float s = abs(uv.x - 0.5 + 0.2 * sin(uv.y * 26.0 + t * 1.2)); if (s > 0.28) discard; vec3 c = mix(vec3(0.05, 0.30, 0.26), vec3(0.20, 0.58, 0.38), uv.y); o = vec4(pow(c, vec3(2.2)), 1.0);');
  // 고래: 몸통은 천천히 돌고 꼬리는 따로 흔들린다.
  const whale = (s: number, deg: number, r: number, y: number, speed: number) => {
    const main = 0x3f7f90;
    const body = k.prop([
      place(loft([{ y: -5, w: 0.7, d: 0.6 }, { y: -3, w: 1.7, d: 1.5 }, { y: 0, w: 3.1, d: 2.7 }, { y: 2.6, w: 3.2, d: 2.8, z: 0.1 }, { y: 4.6, w: 2.3, d: 1.9, z: 0.15 }, { y: 5.6, w: 1, d: 0.8, z: 0.1 }]), main, [0, 0, 0], [Math.PI / 2, 0, 0]),
      place(loft([{ y: -2.4, w: 1.1, d: 0.5 }, { y: 0.6, w: 2.4, d: 0.8 }, { y: 3.4, w: 2.5, d: 0.8 }, { y: 5.2, w: 1.5, d: 0.5 }]), 0xcfe5df, [0, -1.12, 0], [Math.PI / 2, 0, 0]),
      ...[-1, 1].flatMap((x) => [plate([[0, 0.7], [2.9, -1], [3.5, -2], [2.4, -1.8], [0, -0.7]], 0.22, main, [x * 1.3, -0.8, 1.9], [Math.PI / 2, 0, x > 0 ? 0 : Math.PI], ), ...[0, 1, 2, 3].map((i) => box(0.05, 0.05, 3.2 - i * 0.3, 0x86b8b8, [x * (0.25 + i * 0.27), -1.52 + i * 0.05, 2.4]))]),
      plate([[0, 0], [1.2, 0], [0.2, 0.75]], 0.16, main, [0, 1.15, -1.7], [0, Math.PI / 2, 0]),
    ], k.spot(deg, r, y, 0, 0, 0, s), false);
    const tail = k.prop([place(loft([{ y: -2.4, w: 0.45, d: 0.3 }, { y: 0, w: 0.75, d: 0.6 }]), main, [0, 0, 0], [Math.PI / 2, 0, 0]), ...[-1, 1].map((x) => plate([[0, 0.5], [2.1, -0.5], [2.6, -1.4], [1.3, -1], [0, -0.7]], 0.16, main, [0, 0, -2.4], [Math.PI / 2, 0, x > 0 ? 0 : Math.PI]))], null, false);
    body.group.add(tail.group);
    const eye = k.glowProp([-1, 1].map((x) => place(new THREE.SphereGeometry(0.11, 6, 5), 0xd8fff4, [x * 1.36, -0.15, 3.6])));
    body.group.add(eye);
    k.every((t) => {
      const a = deg * RAD + t * speed;
      body.group.position.set(Math.cos(a) * r, y + Math.sin(t * 0.32 + deg) * 1.1, Math.sin(a) * r);
      body.group.rotation.set(Math.cos(t * 0.32 + deg) * 0.08, -a + (speed < 0 ? Math.PI : 0), -0.12 * Math.sign(speed), 'YXZ');
      tail.group.position.set(0, 0, -4.8);
      tail.group.rotation.x = Math.sin(t * 1.1 + deg) * 0.36;
    });
  };
  whale(1.45, -20, 32, 6, 0.05);
  whale(0.7, -40, 30, 4.4, 0.05);
  whale(1.2, 165, 38, 7.5, -0.035);
  // 물고기 떼
  const count = k.low ? 40 : 90;
  const fish = new THREE.InstancedMesh(k.own(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.5, 0, 0.17, 0, 0, -0.17, 0, 0, 0.17, 0, 0, 0, -0.32, 0, -0.17, 0, 0, 0, -0.26, 0, 0.17, -0.55, 0, -0.17, -0.55], 3))), k.own(k.tone(new THREE.MeshBasicMaterial({ color: 0xe6fff4, side: THREE.DoubleSide }), false, 0.7)), count);
  fish.frustumCulled = false;
  k.group.add(fish);
  const [m, q, e, at, one] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(), new THREE.Vector3(), new THREE.Vector3(1.1, 1.1, 1.1)];
  const seeds = Array.from({ length: count }, () => [k.rnd(0, 0.5), k.rnd(-1.4, 1.4), k.rnd(-1.1, 1.1), k.rnd(0, 6)] as const);
  k.every((t) => {
    seeds.forEach(([lag, dr, dy, ph], i) => {
      const s = i % 3;
      const a = (s === 1 ? -1 : 1) * (t * 0.17 + lag * 0.6) + s * 2.2;
      const r = 27.5 + s * 3 + dr + Math.sin(t * 0.5 + ph) * 0.5;
      at.set(Math.cos(a) * r, 3 + s * 1.6 + dy + Math.sin(a * 3) * 1, Math.sin(a) * r);
      fish.setMatrixAt(i, m.compose(at, q.setFromEuler(e.set(0, -a + (s === 1 ? Math.PI : 0) + Math.sin(t * 9 + ph) * 0.2, 0)), one));
    });
    fish.instanceMatrix.needsUpdate = true;
  });
  k.weather({ n: 90, r: 40, h: 16, y: -1, hole: 23, v: [0, 1.3, 0], sway: 0.4, size: [0.07, 0.2], colors: [0xbff5f0, 0xe8fffb], shape: 'bubble', add: 0.7 });
  k.weather({ n: 80, r: 18, h: 8, v: [0.1, -0.08, 0.1], sway: 0.6, size: [0.012, 0.03], colors: [0xbff5f0, 0xe8fffb], shape: 'dot', add: 0.8, alpha: 0.6 });
  return { hemi: [0xc4f0ee, 0x2f7280, 1.75], sun: [0xe4fff6, 2.2, [-4, 15, 3]], edge: 0x39f0dc };
}
