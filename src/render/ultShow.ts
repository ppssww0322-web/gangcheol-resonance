import * as THREE from 'three';
import * as G from './ultShapes';
import { FOE, INK, into, out, PAPER, pop, rand, span, Stage, TAU, type Spirit } from './ultKit';

type V3 = readonly [number, number, number];
/** 카메라 한 컷: 시작 프레임, 눈의 처음과 끝, 보는 곳의 처음과 끝, 화각, 맞는 쪽도 보일지. */
export type Shot = readonly [from: number, eye: V3, eyeTo: V3, look: V3, lookTo: V3, fov: number, both: boolean];
export interface Show {
  readonly shots: readonly Shot[];
  /** 컷신 동안 세상이 물드는 색. */
  readonly sky: number;
  /** 프레임마다 무대를 움직인다. 프레임은 빠짐없이 차례로 온다. */
  update(t: number): void;
  /** 들려 올라가는 높이(m). who 0은 공격하는 쪽, 1은 맞는 쪽. */
  lift?(t: number, who: 0 | 1): number;
}
/** 마지막 한 방이 닿는 프레임. characters.ts의 마지막 피해 시점과 같다. */
export const HIT = 320;
const beatsOf = (list: readonly (readonly [number, number])[]) => list.slice(0, -1).map((b) => b[0]);
/** 허공에 흩뿌린 별. */
function mergeStars(n: number): THREE.BufferGeometry {
  const one = new THREE.OctahedronGeometry(1, 0).getAttribute('position');
  const list: number[] = [];
  for (let i = 0; i < n; i++) {
    const y = rand(-1, 1);
    const a = rand(0, TAU);
    const r = Math.sqrt(1 - y * y);
    const s = rand(0.008, 0.035);
    for (let j = 0; j < one.count; j++) list.push(Math.cos(a) * r * 7.9 + one.getX(j) * s, y * 7.9 + one.getY(j) * s * 1.8, Math.sin(a) * r * 7.9 + one.getZ(j) * s);
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(list, 3));
}
type Make = (k: Stage, beats: readonly number[]) => Show;
const each = (n: number) => Array.from({ length: n }, (_, i) => i);
/** 나타났다가 사라지는 정도. */
const life = (t: number, a: number, b: number, c: number, d: number) => span(t, a, b) * (1 - span(t, c, d));

const SHOWS: Readonly<Record<string, Make>> = {
  /** 무명일권: 등 뒤에 산만 한 주먹이 떠올라 길을 통째로 뚫는다. */
  gangrim(k, beats) {
    const big = k.spirit(G.fist());
    const small = each(6).map(() => k.spirit(G.fist()));
    const from = small.map(() => [0, 0, 0] as [number, number, number]);
    const beam = k.stream(1.5, 2.1, 17);
    beam.rotation.x = Math.PI / 2;
    const boom = k.blast();
    return {
      sky: 0x06302f,
      shots: [
        [64, [1.7, 0.4, 3.3], [-1.3, 0.5, 3.7], [0, 1.7, 0], [0, 2, 0], 50, false],
        [150, [3.6, 1.5, 0.2], [3.3, 1.3, 1.1], [0, 1.2, 0.7], [0, 1.2, 0.9], 50, true],
        [204, [-3.2, 0.6, 1.6], [-3.5, 0.7, 0.6], [0, 1.2, 0.6], [0, 1.3, 0.6], 50, true],
        [252, [1.3, 0.4, 4.1], [0.7, 0.35, 4.6], [0, 2.3, -1.2], [0, 2.9, -1.8], 58, false],
        [314, [7.6, 2.3, -1], [9.2, 3.2, 3.4], [0, 1.6, 2.2], [0, 1.7, 5], 54, true],
      ],
      update(t) {
        const rise = out(span(t, 74, 130));
        const back = into(span(t, 252, 312));
        const fly = span(t, 314, 330);
        big.position.set(0, 2.1 + rise * 0.5 + back * 0.7 - fly * 1.9, -2.2 - back * 2 + fly * 17);
        big.scale.setScalar(1.3 + rise * 0.5 + back * 1.5 + fly * 0.8);
        big.rotation.set(0, 0, Math.sin(t * 0.4) * 0.02 + fly * 3);
        k.show(big, t < 150 ? rise : t < 252 ? 0 : 1 - span(t, 334, 372), back + fly);
        if (t < 150) k.gather(0, 1.4, 0, 3.4, 4);
        beats.forEach((b, i) => {
          const f = small[i % 6]!;
          const s = from[i % 6]!;
          if (t === b - 9) s.splice(0, 3, rand(-2.6, 2.6), rand(0.5, 3.2), rand(-2.6, -1.4));
          if (t < b - 9 || t > b + 5) return;
          const u = into(span(t, b - 9, b));
          f.position.set(s[0] * (1 - u), s[1] + (1.15 - s[1]) * u, s[2] + (FOE - 0.35 - s[2]) * u);
          f.lookAt(k.at(0, 1.15, FOE + 1));
          f.scale.setScalar(0.75);
          k.show(f, 1 - span(t, b, b + 5), 0.6);
          k.glow(f.position.x, f.position.y, f.position.z, 0.8, 0.16);
        });
        if (back > 0 && fly === 0) k.gather(0, 2.9, -2.6, 5, 5);
        beam.position.set(0, 1.4, -1);
        k.show(beam, life(t, 314, 319, 336, 366));
        if (fly > 0 && fly < 1 && t % 2 === 0) k.fx.quake(k.at(0, 0, 1 + fly * 10), 1.7, k.color);
        if (t >= 314 && t < 344) for (const i of each(4)) k.streak(rand(-2, 2), rand(0.1, 3), i * 2, 0, 0, 34, 0.05, 26, 0.24, i % 2 ? PAPER : k.color);
        boom.position.set(0, 1.6, 8);
        k.boom(boom, t - 326, 5, 68);
      },
    };
  },
  /** 재 위의 춤: 불꽃 연꽃이 상대를 품었다가 활짝 피며 태운다. */
  yuhwa(k, beats) {
    const layers = [9, 8, 7];
    const petals = layers.flatMap((n, l) => each(n).map((i) => ({ m: k.spirit(G.petal(), l === 0 ? 0x5a0b10 : l === 1 ? 0xa3161a : 0xd8431c), a: (i / n) * TAU + l * 0.4, l })));
    const fire = k.stream(1.3, 2.7, 9, 0xff7a2a, 0.7);
    const boom = k.blast(0xff7a2a);
    return {
      sky: 0x3a0806,
      shots: [
        [64, [0.4, 4.2, 3.4], [-0.7, 1.3, 3.9], [0, 0.8, 0], [0, 1.1, 0], 50, false],
        [150, [-3.1, 1.2, 0.9], [-2.4, 1.6, 2.9], [0, 1.1, 0.7], [0, 1.1, 0.7], 52, true],
        [204, [2.6, 3.6, 2.6], [3.4, 2.4, -0.6], [0, 0.9, 0.7], [0, 0.9, 0.7], 50, true],
        [252, [0.5, 0.45, 5.6], [-0.7, 0.6, 5.9], [0, 1.3, 1], [0, 1.6, 1], 50, true],
        [314, [4.4, 4.6, 6.2], [7.2, 7.6, 7.2], [0, 0.9, FOE], [0, 1.6, FOE], 52, true],
      ],
      update(t) {
        const bloom = t < 150 ? pop(span(t, 84, 128)) * 0.85 : t < 252 ? 0.9 : t < HIT - 4 ? 0.9 - out(span(t, 252, 296)) * 0.86 : 0.04 + pop(span(t, HIT - 4, HIT + 18)) * 1.12;
        const z = t < 252 ? 0.3 : 0.3 + (FOE - 0.3) * span(t, 252, 290);
        for (const { m, a, l } of petals) {
          const open = bloom * (1.25 - l * 0.28);
          const turn = a + t * 0.012 * (l % 2 ? -1 : 1);
          const r = 0.55 + open * 0.35 - l * 0.08;
          m.position.set(Math.sin(turn) * r, 0.02, z + Math.cos(turn) * r);
          m.rotation.set(-0.12 + open * 1.05, turn, 0, 'YXZ');
          m.scale.setScalar((t < 252 ? 1.5 : 1.5 + 1.2 * span(t, 252, 296) + 2.1 * out(span(t, HIT - 4, HIT + 20))) * (1 - l * 0.12));
          k.show(m, span(t, 70, 96) * (1 - span(t, 356, 392)), t > 300 ? 0.9 : 0.25);
        }
        for (const i of each(t > HIT ? 7 : 3)) { const a = rand(0, TAU); const d = rand(0.6, t > HIT ? 5 : 2.2); k.puff(Math.cos(a) * d, rand(0, 0.6), z + Math.sin(a) * d, rand(0.03, 0.1), rand(3, 8), i % 2 ? 0xffb03a : k.color, 0.6); }
        for (const b of beats) if (t === b) { const a = rand(0, TAU); k.fx.lava(k.at(Math.cos(a) * 1.9, 0, FOE + Math.sin(a) * 1.9), k.color); k.ring(0, 1.1, FOE, 2.6, false, 0.25); }
        fire.position.set(0, 0, FOE);
        fire.scale.setScalar(0.4 + out(span(t, HIT - 4, HIT + 14)) * 0.9);
        fire.rotation.y = t * 0.1;
        k.show(fire, life(t, HIT - 4, HIT + 2, HIT + 26, HIT + 56));
        boom.position.set(0, 1.3, FOE);
        k.boom(boom, t - HIT, 3.6, 46);
      },
    };
  },
  /** 거대한 쇠망치가 세 번 내리치고, 마지막에 땅속 쇳물을 터뜨린다. */
  cheolsan(k, beats) {
    const maul = k.spirit(G.hammer(), 0x2a1008);
    const pillars = each(10).map(() => k.stream(0.5, 0.8, 7, 0xff6a14, 0.85));
    const boom = k.blast(0xff6a14);
    const blows = [...beats, HIT];
    return {
      sky: 0x3b1204,
      shots: [
        [64, [2.6, 0.35, 3.2], [4.4, 0.4, 3.6], [0, 1.6, 0], [0, 2.5, -0.6], 58, false],
        [150, [4.6, 1.1, 2.4], [4.2, 0.8, 1.6], [0, 1.8, 0.9], [0, 1.4, 0.9], 56, true],
        [219, [-3.6, 0.5, 3.7], [-3.9, 0.7, 2.8], [0, 1.5, 0.9], [0, 1.5, 0.9], 56, true],
        [252, [4.6, 0.3, 4.6], [5.6, 0.3, 5], [0, 2.6, -0.4], [0, 3.6, -1], 64, true],
        [312, [6.5, 2.4, 4.6], [8.6, 4.4, 6.6], [0, 1.5, FOE], [0, 2, FOE], 56, true],
      ],
      update(t) {
        const next = blows.find((b) => b + 7 >= t) ?? HIT;
        const last = next === HIT;
        const size = last ? 3 + 1.9 * out(span(t, 252, 300)) : 3;
        // 어깨 뒤로 젖혔다가 상대 자리까지 호를 그린다.
        const swing = into(span(t, next - (last ? 9 : 8), next));
        const raise = t < 150 ? out(span(t, 80, 130)) : last ? out(span(t, 252, 304)) : 1;
        maul.position.set(0, 0.35 + size * 0.12, FOE - size * 1.06);
        maul.rotation.set(-0.55 * raise + swing * (Math.PI / 2 + 0.5), 0, 0);
        maul.scale.setScalar(size);
        k.show(maul, t < 150 ? span(t, 76, 120) : 1 - span(t, HIT + 22, HIT + 50), last ? span(t, 252, 312) : 0.2);
        for (const b of beats) if (t === b) { k.fx.quake(k.at(0, 0, FOE), 2, k.color); k.fx.lava(k.at(-1.4, 0, FOE), k.color); k.fx.lava(k.at(1.4, 0, FOE + 0.8), k.color); }
        if (t < 316) { k.gather(0, 1, 0, 3, 2); k.puff(rand(-2, 2), 0.1, rand(-1, 3), rand(0.03, 0.08), rand(3, 7), 0xffa040, 0.6); }
        pillars.forEach((p, i) => {
          const a = (i / 10) * TAU;
          const d = i % 2 ? 2.1 : 3.9;
          const start = HIT + 3 + d * 3;
          p.position.set(Math.cos(a) * d, 0, FOE + Math.sin(a) * d);
          p.scale.set(1, 0.25 + out(span(t, start, start + 9)) * 0.9, 1);
          k.show(p, life(t, start, start + 3, start + 26, start + 46));
          if (t === Math.ceil(start)) k.fx.lava(k.at(p.position.x, 0, p.position.z), k.color);
        });
        boom.position.set(0, 0.8, FOE);
        k.boom(boom, t - HIT, 4.4, 60);
      },
    };
  },
  /** 절대영도의 창: 창비로 가두고, 얼어붙은 상대 위로 탑만 한 창이 떨어진다. */
  seolrin(k, beats) {
    const rain = beats.map((_, i) => ({ m: k.spirit(G.lance(), 0x9fdcf0, 0xe8fbff), a: i * 2.4, d: 0.75 + (i % 3) * 0.45 }));
    const ice = k.spirit(G.crystal(), 0x8fd4ee, 0xf2fdff);
    const tower = k.spirit(G.lance(), 0x7cc6e6, 0xffffff);
    const cold = k.stream(1, 1.6, 12, 0xbff0ff, 0.6);
    const shards = each(k.low ? 12 : 26).map(() => ({ m: k.spirit(new THREE.OctahedronGeometry(1, 0), 0x9fdcf0, 0xffffff), v: [rand(-1, 1), rand(0.3, 1.3), rand(-1, 1)] as const, s: rand(0.12, 0.42) }));
    const boom = k.blast(0xa8ecff);
    return {
      sky: 0x0a2440,
      shots: [
        [64, [-1.8, 0.5, 3.1], [1.2, 0.7, 3.4], [0, 1.3, 0], [0, 1.4, 0], 48, false],
        [150, [3.5, 2.7, 3.4], [2.9, 1.5, 3.9], [0, 1.1, 0.9], [0, 1, 1], 52, true],
        [252, [0.9, 0.35, 3.9], [0.5, 0.3, 4.4], [0, 1, FOE], [0, 4.6, FOE], 58, true],
        [312, [5.9, 1.8, 4.4], [8, 2.8, 5.4], [0, 2.2, FOE], [0, 1.8, FOE], 54, true],
      ],
      update(t) {
        if (t === 88 || t === 112) { const w = t === 88 ? 1.3 : 2.3; for (const i of each(5)) { const a = Math.PI + (i / 4) * Math.PI; k.fx.spikes(k.at(Math.cos(a) * w, 0, Math.sin(a) * w), t === 88 ? 0.4 : 0.8); } }
        for (const i of each(3)) k.streak(rand(-4, 4), rand(0, 5), rand(-3, 5), rand(1, 3), -2, 0, 0.022, 5, 0.6, i ? PAPER : k.color);
        rain.forEach(({ m, a, d }, i) => {
          const b = beats[i]!;
          const u = into(span(t, b - 10, b));
          m.position.set(Math.cos(a) * d * (3 - 2 * u), 7 - 5.75 * u, FOE + Math.sin(a) * d * (3 - 2 * u));
          m.rotation.set(-Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3);
          m.scale.setScalar(1.35);
          k.show(m, t < b - 10 ? 0 : 1 - span(t, HIT, HIT + 6));
          if (t === b) k.fx.spikes(k.at(m.position.x * 0.8, 0, FOE + Math.sin(a) * d * 0.8), 0.3);
        });
        ice.position.set(0, 1.05, FOE);
        ice.scale.setScalar(1.15);
        k.show(ice, t < HIT ? span(t, 250, 280) * 0.62 : 0);
        const fall = into(span(t, 306, HIT));
        tower.position.set(0, 11.5 - 5.3 * out(span(t, 262, 306)) * 0.35 - fall * 5.6, FOE);
        tower.scale.setScalar(5.2);
        tower.rotation.y = t * 0.02;
        k.show(tower, span(t, 262, 296) * (1 - span(t, HIT + 26, HIT + 54)), fall);
        cold.position.set(0, 0, FOE);
        k.show(cold, life(t, HIT - 1, HIT + 2, HIT + 14, HIT + 40));
        shards.forEach(({ m, v, s }, i) => {
          const u = (t - HIT) / 60;
          m.position.set(v[0] * u * 9, Math.max(0.1, 1 + v[1] * u * 9 - u * u * 9), FOE + v[2] * u * 9);
          m.rotation.set(t * 0.2 + i, t * 0.14, 0);
          m.scale.set(s * 0.5, s * 1.5, s * 0.5);
          k.show(m, u > 0 ? 1 - span(u, 0.8, 1.25) : 0, 0.4);
        });
        if (t === HIT + 2) { const n = k.low ? 5 : 9; for (const i of each(n)) k.fx.spikes(k.at(Math.cos((i / n) * TAU) * 2.7, 0, FOE + Math.sin((i / n) * TAU) * 2.7), 0.8); }
        boom.position.set(0, 1, FOE);
        k.boom(boom, t - HIT, 2, 32);
      },
    };
  },
  /** 검은 날개의 밤: 빛이 꺼진 세상에 칼자국만 쌓이고, 돌아선 뒤에 한꺼번에 터진다. */
  heukjo(k, beats) {
    const wings = [1, -1].map((s) => { const m = k.spirit(G.wing(), 0x0c0812); m.scale.set(s, 1, 1); return m; });
    const cuts = beats.flatMap((b, i) => each(3).map((j) => ({ m: k.spirit(G.slash(), PAPER, k.color), at: b - 3 + j * 3, r: [rand(-0.5, 0.5), rand(0, TAU), i * 1.1 + j * 2.1 + rand(-0.2, 0.2)] as const, y: rand(0.6, 1.6) })));
    const cross = [0.72, -0.72].map((z) => { const m = k.spirit(G.slash(), PAPER, k.color); m.rotation.set(0, Math.PI / 2, 0); m.rotation.z = z; return m; });
    const boom = k.blast(k.color);
    return {
      sky: 0x1c0930,
      shots: [
        [64, [0.6, 0.45, 3.9], [-0.6, 0.6, 4.6], [0, 1.5, 0], [0, 1.9, 0], 54, false],
        [150, [3.4, 1, 1.6], [3.4, 1.6, 0.2], [0, 1.15, 0.9], [0, 1.15, 0.9], 50, true],
        [200, [-2.4, 2.8, 2.6], [-3.2, 0.7, 1.9], [0, 1.1, 1], [0, 1.1, 1], 52, true],
        [252, [-1.5, 1, -2.3], [-1.2, 0.95, -2.7], [0.1, 1.35, 0.4], [0.1, 1.35, 0.4], 42, true],
        [312, [5.4, 1.3, 1.6], [7.4, 2.4, 2], [0, 1.4, FOE], [0, 1.7, FOE], 54, true],
      ],
      update(t) {
        const spread = pop(span(t, 84, 116));
        const beat = Math.sin(t * 0.12) * 0.12;
        wings.forEach((m, i) => {
          const s = i ? -1 : 1;
          m.position.set(s * 0.12, 1.45, -0.32);
          m.rotation.set(0, s * (1.2 - spread * 0.95 + beat), s * (0.1 + beat * 0.5));
          const w = 1.4 + spread * 1.9;
          m.scale.set(s * w, w, w);
          k.show(m, t < 150 ? span(t, 74, 104) : t < 252 ? 0 : t < 300 ? 0 : life(t, 304, 318, 350, 380), 0.2);
        });
        for (const i of each(2)) k.puff(rand(-3, 3), rand(0.5, 4), rand(-2, 3), rand(0.05, 0.14), -1.2, i ? 0x2a1836 : INK, 1);
        cuts.forEach(({ m, at, r, y }, i) => {
          const u = out(span(t, at, at + 5));
          m.position.set(0, y, FOE);
          m.rotation.set(r[0], r[1], r[2]);
          const swell = t < HIT ? 1 : 1 + (t - HIT) * 0.5;
          m.scale.set(2.7 * u, 0.6 * swell, 0.6 * swell);
          k.show(m, t < at ? 0 : t < 252 ? 1 : t < HIT ? 0.55 + 0.45 * Math.abs(Math.sin(t * 0.25 + i)) * span(t, 280, HIT) : 1 - span(t, HIT, HIT + 9), 1);
        });
        cross.forEach((m) => {
          m.position.set(0, 1.5, FOE);
          const u = out(span(t, HIT - 2, HIT + 4));
          m.scale.set(9 * u, 3.4 * (1 - span(t, HIT + 8, HIT + 40)), 3.4);
          k.show(m, t < HIT - 2 ? 0 : 1 - span(t, HIT + 14, HIT + 42), 1);
        });
        if (t === HIT) for (const i of each(40)) k.streak(0, 1.2, FOE, rand(-16, 16), rand(-3, 15), rand(-16, 16), 0.06, 16, 0.6, i % 2 ? k.color : PAPER);
        boom.position.set(0, 1.4, FOE);
        k.boom(boom, t - HIT - 2, 1.7, 40);
      },
    };
  },
  /** 일몰 저격: 붉은 해를 등지고 조준, 굵은 광선이 경기장을 가른다. */
  bia(k, beats) {
    const gun = k.spirit(G.cannon(), 0x3a2c14);
    const sun = k.basic(new THREE.CircleGeometry(9, 48), 0xff5a26);
    const beam = k.stream(1.25, 1.6, 30, 0xffb02e, 0.6);
    const core = k.stream(0.6, 0.8, 30, 0xfff6d8, 0.9);
    beam.rotation.x = core.rotation.x = Math.PI / 2;
    const pins = beats.map(() => { const m = k.stream(0.16, 0.16, 12, 0xffc04a, 0.6); return m; });
    const boom = k.blast(0xffa12e);
    const cap = k.blast(0xff7a26);
    return {
      sky: 0x47180a,
      shots: [
        [64, [-2.1, 0.7, 2.9], [-2.7, 0.8, 1.5], [0, 1.5, 0.3], [0.1, 1.6, 0.8], 50, false],
        [150, [2.9, 0.6, 3.3], [3.4, 0.9, 2.4], [0, 1.2, 0.9], [0, 1.2, 0.9], 52, true],
        [252, [2.5, 2.3, -2.7], [2.2, 1.9, -1.9], [0, 1.6, 3], [0, 1.5, 3], 50, true],
        [312, [8.2, 2.6, 0.6], [9.6, 3.6, 4.6], [0, 1.6, 2.6], [0, 2.4, 5.4], 58, true],
      ],
      update(t) {
        sun.visible = t >= 64;
        sun.position.set(0, 4.2, 38);
        sun.rotation.y = Math.PI;
        const kick = t >= HIT - 4 ? Math.exp(-(t - HIT + 4) * 0.12) : 0;
        gun.position.set(0.55, 1.75, -0.5 - kick * 0.9);
        gun.rotation.set(-kick * 0.16, 0, t < 252 ? 0 : 0);
        gun.scale.setScalar(1.25);
        k.show(gun, t < 150 ? span(t, 72, 118) : t < 252 ? 0 : 1 - span(t, 362, 392), span(t, 262, 314));
        beats.forEach((b, i) => {
          // 하늘의 드론이 표적을 찍듯 가는 광선을 꽂는다.
          const a = i * 1.9;
          const m = pins[i]!;
          m.position.set(Math.cos(a) * 0.35, 0, FOE + Math.sin(a) * 0.35);
          m.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
          k.show(m, life(t, b - 2, b, b + 3, b + 12));
          if (t === b) { k.ring(0, 1.2, FOE, 2.4 - i * 0.15, false, 0.3, PAPER); k.fx.quake(k.at(m.position.x, 0, m.position.z), 0.8, k.color); }
        });
        if (t > 252 && t < 314) { k.gather(0.55, 1.75, 2.1, 3, 6); k.glow(0.55, 1.75, 2.1, 0.4 + span(t, 252, 314) * 1.5); if (t % 12 === 0) k.ring(0, 1.2, FOE, 3 - span(t, 252, 314) * 2, false, 0.3, 0xff3a20); }
        const w = life(t, HIT - 4, HIT + 1, HIT + 34, HIT + 48);
        for (const m of [beam, core]) { m.position.set(0.4, 1.6, 2); m.scale.set(0.3 + w * 0.8, 1, 0.3 + w * 0.8); k.show(m, w); }
        if (w > 0.3) { k.fx.kick(0.22, 0); for (const i of each(5)) k.streak(rand(-1.6, 1.6), rand(0.2, 3.2), rand(1, 8), 0, 0, 40, 0.05, 30, 0.2, i % 2 ? PAPER : 0xffc04a); if (t % 5 === 0) k.fx.quake(k.at(0, 0, 3 + ((t - HIT) / 5) * 1.7), 1.5, k.color); }
        boom.position.set(0, 1.8, 10.5);
        k.boom(boom, t - HIT - 4, 4.6, 72);
        cap.position.set(0, 3 + out(span(t, HIT + 8, 400)) * 4, 11);
        k.boom(cap, t - HIT - 10, 3.6, 72);
      },
    };
  },
  /** 천둥 백팔타: 둘러선 여덟 북이 울리고 하늘이 통째로 떨어진다. */
  noejin(k, beats) {
    const drums = each(8).map(() => k.spirit(G.drum(), 0x2b2408, 0xffe14a));
    const pole = k.stream(1.5, 2.2, 22, 0xfff2a0, 0.7);
    const heart = k.stream(0.6, 0.9, 22, 0xffffff, 1);
    const boom = k.blast(0xffe14a);
    const strike = (a: number, r: number) => k.fx.bolt(k.at(Math.cos(a) * r, 0, FOE + Math.sin(a) * r), k.color);
    return {
      sky: 0x1b1a30,
      shots: [
        [64, [0.8, 4.2, 5.4], [-1.2, 0.6, 5], [0, 1.6, 0], [0, 2, 0], 58, false],
        [150, [3.1, 1.3, 1.4], [2.7, 1.2, 2.2], [0, 1.2, 0.8], [0, 1.2, 0.8], 54, true],
        [186, [-2.9, 0.6, 1.8], [-2.6, 0.7, 0.6], [0, 1.2, 0.8], [0, 1.2, 0.8], 54, true],
        [220, [1.8, 3.8, 2.9], [0.6, 4.4, 2.6], [0, 0.9, 0.9], [0, 0.9, 0.9], 56, true],
        [252, [-1.1, 0.4, 5], [-0.4, 0.35, 5.6], [0, 1.6, 0], [0, 4.8, 0], 62, true],
        [314, [6.4, 1.7, 3.8], [8.6, 3, 5.4], [0, 2.6, FOE], [0, 2.4, FOE], 58, true],
      ],
      update(t) {
        const tense = span(t, 252, 312);
        drums.forEach((m, i) => {
          // 카메라를 가리지 않게 등 뒤 반원에 늘어세운다.
          const turn = Math.PI + ((i + 0.5) / 8) * Math.PI + Math.sin(t * 0.03 + i) * 0.05;
          const r = 3.4 - tense * 0.5;
          const hit = beats.some((b, n) => n % 8 === i && Math.abs(t - b) < 5) || (t > 252 && t < HIT && (t + i * 3) % 8 < 3);
          m.position.set(Math.cos(turn) * r, 1.5 + Math.sin(t * 0.05 + i) * 0.2 + (i % 2) * 1.5 + tense * 1.2, 0.5 + Math.sin(turn) * r);
          m.lookAt(k.at(0, 1.3, 0.6));
          m.scale.setScalar(pop(span(t, 72 + i * 6, 84 + i * 6)) * (hit ? 1.5 : 1.15));
          k.show(m, span(t, 72 + i * 6, 84 + i * 6) * (1 - span(t, HIT, HIT + 12)), hit ? 1 : 0.1);
          if (hit && t % 2 === 0) k.ring(m.position.x, m.position.y, m.position.z, 1.6, false, 0.18);
          if (t === 72 + i * 6) strike(turn, 3);
        });
        for (const [n, b] of beats.entries()) if (t === b) { strike(n * 2.2, 0.7 + (n % 3) * 0.6); k.fx.kick(0.14, 0.3); }
        if (tense > 0 && t < HIT) { if (t % 7 === 0) strike(rand(0, TAU), rand(2, 5)); for (const i of each(4)) { const a = rand(0, TAU); k.puff(Math.cos(a) * 3, 6 + rand(-0.5, 0.5), FOE + Math.sin(a) * 3, rand(0.7, 1.4), 0, i % 2 ? 0x2c3040 : INK, 0.5); } }
        const w = life(t, HIT - 2, HIT + 1, HIT + 22, HIT + 44);
        for (const m of [pole, heart]) { m.position.set(0, 0, FOE); m.rotation.x = Math.PI; m.position.y = 22; m.scale.set(0.5 + w * 0.7, 1, 0.5 + w * 0.7); k.show(m, w); }
        if (t >= HIT && t < HIT + 34 && t % 3 === 0) strike(rand(0, TAU), rand(1.5, 6));
        boom.position.set(0, 0.9, FOE);
        k.boom(boom, t - HIT, 2.4, 40);
      },
    };
  },
  /** 무덤지기의 심판: 땅에서 나온 용이 하늘을 돌아 입을 벌리고 내리꽂힌다. */
  mir(k, beats) {
    const n = 26;
    const head = k.spirit(G.dragonHead(), 0x0a3a24);
    const links = each(n).map(() => k.spirit(G.dragonLink(), 0x0a3a24));
    const claws = beats.map((b, i) => each(3).map((j) => ({ b, j, m: k.spirit(G.claw(), PAPER), s: i % 2 ? 1 : -1 }))).flat();
    const boom = k.blast();
    const wave = k.stream(2.4, 3.6, 4.5, k.color, 0.6);
    /** 용이 지나는 길. u는 머리의 프레임. */
    const path = (u: number, v: THREE.Vector3): THREE.Vector3 => {
      if (u < 150) { const a = u * 0.085; const r = 1.9; return v.set(Math.cos(a) * r, -3 + Math.max(0, u - 64) * 0.075, Math.sin(a) * r); }
      if (u < 306) { const a = 150 * 0.085 + (u - 150) * 0.06; const r = 1.9 + span(u, 150, 230) * 1.7; return v.set(Math.cos(a) * r, 3.45 + span(u, 220, 300) * 4, Math.sin(a) * r + span(u, 150, 306) * 0.6); }
      const a = 150 * 0.085 + 156 * 0.06;
      const w = into(span(u, 306, 322));
      return v.set(Math.cos(a) * 3.6 * (1 - w), 7.45 - w * 8.6 - Math.max(0, u - 322) * 0.5, (Math.sin(a) * 3.6 + 0.6) * (1 - w) + FOE * w);
    };
    const p = new THREE.Vector3();
    const q = new THREE.Vector3();
    const w = new THREE.Vector3();
    return {
      sky: 0x062418,
      shots: [
        [64, [3.6, 1, 4.6], [-1.4, 1.5, 5.6], [0, 1.4, 0], [0, 2, 0], 56, false],
        [150, [3.1, 1.4, 2.6], [3.5, 1, 1.2], [0, 1.5, 0.8], [0, 1.5, 0.8], 58, true],
        [206, [-3.5, 0.7, 2.4], [-3.6, 1, 0.8], [0, 1.6, 0.8], [0, 1.6, 0.8], 58, true],
        [252, [1.6, 0.35, 7.2], [0.8, 0.3, 8], [0, 3.4, 0], [0, 4.6, 0.4], 66, true],
        [308, [7.4, 2.8, 3.4], [9, 4.2, 5.4], [0, 3.2, FOE], [0, 2, FOE], 60, true],
      ],
      update(t) {
        const shown = span(t, 66, 84) * (1 - span(t, 352, 384));
        const step = 3.4;
        const place = (m: Spirit, u: number, s: number) => {
          path(u, p); path(u + 1.5, q);
          m.position.copy(p);
          w.copy(q); k.group.localToWorld(w);
          m.lookAt(w);
          m.scale.setScalar(s);
          k.show(m, p.y < -1.4 ? 0 : shown, t > 300 ? 0.7 : 0.15);
        };
        place(head, t, 1.55);
        links.forEach((m, i) => place(m, t - (i + 1) * step * 0.95, 1.12 * (1 - (i / n) ** 2 * 0.75)));
        if (t < 150 && t % 6 === 0) k.fx.quake(k.at(Math.cos(t * 0.085) * 1.9, 0, Math.sin(t * 0.085) * 1.9), 0.8, k.color);
        for (const { b, j, m, s } of claws) {
          m.position.set(s * (j - 1) * 0.34, 1.2, FOE + (j - 1) * 0.3);
          m.rotation.set(0, Math.PI / 2 + s * 0.5, s * 0.55);
          m.scale.set(1.5, 1.55 * out(span(t, b - 2 + j, b + 3 + j)), 1.5);
          k.show(m, t < b - 2 + j ? 0 : 1 - span(t, b + 5, b + 14), 0.8);
        }
        if (t > 252 && t < HIT) k.gather(0, 1, FOE, 4, 3);
        wave.position.set(0, 0, FOE);
        const g = out(span(t, HIT, HIT + 30));
        wave.scale.set(0.4 + g * 1.5, 1 - g * 0.6, 0.4 + g * 1.5);
        k.show(wave, life(t, HIT, HIT + 2, HIT + 16, HIT + 40));
        boom.position.set(0, 1, FOE);
        k.boom(boom, t - HIT, 2.7, 46);
      },
    };
  },
  /** 만 리 낙하: 회오리로 구름 위까지 끌고 올라가 유성처럼 함께 떨어진다. */
  narae(k, beats) {
    const swirl = each(8).map((i) => { const m = k.spirit(new THREE.TorusGeometry(1.1 + i * 0.16, 0.09, 4, 20, Math.PI * 1.5).rotateX(Math.PI / 2), 0xd8f4ff, 0xffffff); return m; });
    const wings = [1, -1].map(() => k.spirit(G.wing(), 0x7fd0f2, 0xff9fd0));
    const meteor = k.stream(0.5, 1.7, 8, 0xff9fd0, 0.6);
    const pillar = k.stream(1.4, 2.8, 12, 0xbfeeff, 0.6);
    const boom = k.blast(0x9fe2ff);
    const top = 11;
    const height = (t: number) => (t < 150 ? 0 : t < 292 ? top * out(span(t, 150, 262)) : top * (1 - into(span(t, 292, HIT))));
    return {
      sky: 0x2a5a80,
      lift: (t, who) => height(t) + (who === 0 && t > 200 && t < HIT ? 0.55 : 0),
      shots: [
        [64, [1.2, 0.4, 3.9], [-1, 0.6, 4.6], [0, 1.6, 0], [0, 1.9, 0], 54, false],
        [150, [3.6, 0.5, 2.6], [4, 0.7, 2.2], [0, 1.6, 0.8], [0, 7, 0.8], 58, true],
        [206, [-2.6, 9.6, 3.2], [2.4, 12.6, 3.2], [0, 9.6, 0.8], [0, 12, 0.8], 54, true],
        [252, [1.7, 12.9, 2.4], [1.3, 13.4, 2.2], [0, 12.6, 0.7], [0, 12.5, 0.7], 46, true],
        [292, [2.6, 0.4, 4.8], [3.2, 0.5, 5.4], [0, 10.5, 0.9], [0, 5.6, 0.9], 66, true],
        [316, [6.4, 1.5, 5.2], [8.6, 3.4, 7], [0, 1.4, FOE], [0, 2.2, FOE], 56, true],
      ],
      update(t) {
        const h = height(t);
        swirl.forEach((m, i) => {
          m.position.set(Math.sin(t * 0.1 + i) * 0.2, (t < 150 ? 0 : h - 3.4) + i * 0.75, 0.6);
          m.rotation.set(0.1 * Math.sin(i + t * 0.07), t * (0.34 - i * 0.02) + i, 0);
          k.show(m, t < 64 ? 0 : t < 292 ? span(t, 74 + i * 4, 92 + i * 4) * (1 - span(t, 272, 290)) * 0.8 : 0);
        });
        wings.forEach((m, i) => {
          const s = i ? -1 : 1;
          const open = t < 252 ? pop(span(t, 90, 126)) : 1 - span(t, 292, 304) * 0.7;
          m.position.set(s * 0.1, 1.5 + h, -0.35);
          m.rotation.set(0, s * (1.1 - open * 0.9), s * (Math.sin(t * 0.2) * 0.14 + 0.1));
          m.scale.set(s * 2.7, 2.7, 2.7);
          k.show(m, t < 150 ? span(t, 82, 112) : t < 252 ? 0 : 1 - span(t, HIT - 8, HIT), 0.3);
        });
        const wind = t < 292 ? 5 : -26;
        for (const i of each(5)) { const a = rand(0, TAU); const d = rand(1, 4); k.streak(Math.cos(a) * d, Math.max(0.1, h + rand(-2, 4)), 0.6 + Math.sin(a) * d, -Math.sin(a) * 7, wind * (t < 292 ? 1 : -1), Math.cos(a) * 7, 0.035, t < 292 ? 9 : 22, 0.3, i % 3 ? PAPER : k.color); }
        for (const b of beats) if (t === b) { k.ring(0, 1.2 + h, FOE, 3, false, 0.3, PAPER); k.fx.burst(k.at(0, 1.2 + h, FOE), k.color, 0.8, 18); }
        meteor.position.set(0, h + 0.2, 0.9);
        k.show(meteor, life(t, 294, 302, HIT - 1, HIT + 3));
        pillar.position.set(0, 0, FOE);
        pillar.scale.setScalar(0.4 + out(span(t, HIT, HIT + 22)) * 0.9);
        k.show(pillar, life(t, HIT, HIT + 2, HIT + 24, HIT + 52));
        if (t > HIT) for (const i of each(3)) k.puff(rand(-4, 4), rand(1, 5), FOE + rand(-4, 4), 0.08, -0.6, i ? 0xffb6dc : PAPER, 1);
        boom.position.set(0, 1, FOE);
        k.boom(boom, t - HIT, 2.5, 42);
      },
    };
  },
  /** 아홉 번째 거짓말: 탑만 한 꼬리 아홉이 창처럼 차례로 꽂힌다. */
  eunwol(k, beats) {
    const tails = each(9).map((i) => ({ m: k.spirit(G.tail(), 0x4a1238, i % 2 ? 0xff4a5a : 0xffd0d8), a: (i - 4) / 4 }));
    const moon = k.basic(new THREE.CircleGeometry(6.5, 48), 0xffdfe2);
    const fires = beats.map(() => k.stream(0.17, 0.03, 1.5, k.color, 0.7));
    const boom = k.blast();
    return {
      sky: 0x3a0a2c,
      shots: [
        [64, [0.6, 0.5, 4.3], [-0.6, 0.9, 5.4], [0, 1.6, 0], [0, 2.4, 0], 56, false],
        [150, [2.8, 2.6, 3.3], [3.3, 1, 2.6], [0, 1.1, 1.1], [0, 1.1, 1.1], 56, true],
        [204, [-3.2, 0.7, 2.8], [-2.4, 1.8, 3.7], [0, 1.1, 1.1], [0, 1.1, 1.1], 56, true],
        [252, [1.2, 0.4, 5.4], [0.6, 0.35, 5.9], [0, 2, 0.4], [0, 3.4, 0.4], 62, true],
        [306, [5.6, 2.4, 4.6], [7.6, 3.6, 6], [0, 2, FOE], [0, 1.8, FOE], 58, true],
      ],
      update(t) {
        moon.visible = t >= 64;
        moon.position.set(0, 8, -36);
        tails.forEach(({ m, a }, i) => {
          const grow = pop(span(t, 72 + i * 4, 98 + i * 4));
          const big = out(span(t, 252, 296));
          const stab = into(span(t, 304 + i * 1.6, 311 + i * 1.6));
          const sway = Math.sin(t * 0.07 + i * 0.8) * 0.13;
          // 부챗살로 펼쳤다가 머리 위로 휘어 상대에게 꽂는다.
          m.position.set(a * 0.25 * (1 - stab) + a * 2.3 * stab, 0.9 * (1 - stab) + 4.6 * stab, -0.4 * (1 - stab) + (FOE - 2.6 + Math.abs(a) * 0.7) * stab);
          m.rotation.set((-0.25 + big * 0.5 + sway * 0.6) * (1 - stab) + 2.45 * stab, 0, (-a * 1.25 + sway) * (1 - stab) + a * 0.5 * stab);
          m.scale.setScalar(Math.max(0.01, grow) * (2.5 + big * 2.6));
          k.show(m, t < 150 ? span(t, 70 + i * 4, 92 + i * 4) : t < 252 ? 0 : 1 - span(t, 344, 376), t > 296 ? 0.8 : 0.15);
          if (t === Math.round(311 + i * 1.6)) k.fx.quake(k.at(a * 1.6, 0, FOE + 0.4), 1.2, k.color);
        });
        beats.forEach((b, i) => {
          const m = fires[i]!;
          const a = (i / beats.length) * TAU;
          m.position.set(Math.cos(a) * 1.9, 0, FOE + Math.sin(a) * 1.9);
          m.scale.setScalar(1 + 0.15 * Math.sin(t * 0.5 + i));
          k.show(m, t < b ? 0 : 1 - span(t, HIT, HIT + 10));
          if (t === b) k.fx.burst(k.at(m.position.x, 1, m.position.z), k.color, 0.6, 10);
        });
        if (t > 252 && t < 306) k.gather(0, 1.2, FOE, 3.6, 3);
        boom.position.set(0, 1.2, FOE);
        k.boom(boom, t - HIT, 2.5, 46);
      },
    };
  },
  /** 심해의 문: 바다 밑 문이 열리고 갇혀 있던 물이 쏟아진다. */
  yeoul(k, beats) {
    const doors = [1, -1].map(() => k.spirit(G.gate(), 0x0a3a44, 0xbff6f0));
    const slit = k.stream(0.05, 0.05, 6, 0xe8fffb, 0.3);
    const flood = k.stream(1.7, 3.1, 20, 0x2fc4cc, 0.95);
    const foam = k.stream(1, 1.9, 20, 0xeafffb, 0.8);
    flood.rotation.x = foam.rotation.x = Math.PI / 2;
    const whirl = each(5).map((i) => k.spirit(new THREE.TorusGeometry(1.15 + i * 0.24, 0.07, 4, 22, Math.PI * 1.4).rotateX(Math.PI / 2), 0x1f97a4, 0xeafffb));
    const spouts = each(7).map(() => k.stream(0.5, 0.9, 7, 0x6fe0e0, 0.85));
    const boom = k.blast(0x6fe6e6);
    return {
      sky: 0x04283a,
      shots: [
        [64, [1.6, 0.4, 4.6], [-0.8, 0.8, 6.2], [0, 1.6, 0], [0, 2.6, -1], 56, false],
        [150, [3.6, 1.5, 2.7], [3.2, 1, 3.3], [0, 1.1, 0.9], [0, 1.1, 0.9], 54, true],
        [204, [-2.9, 3, 2.8], [-3.6, 1.2, 1.9], [0, 1, 0.9], [0, 1, 0.9], 54, true],
        [252, [0.9, 0.5, 6.2], [0.3, 0.6, 6.8], [0, 2.4, -1.6], [0, 2.8, -1.8], 58, true],
        [314, [8, 2.8, 0.2], [9.6, 4.4, 4.4], [0, 1.8, 2.2], [0, 2, 4.4], 58, true],
      ],
      update(t) {
        const open = into(span(t, 268, 316));
        doors.forEach((m, i) => {
          const s = i ? -1 : 1;
          m.position.set(s * 2.75, -0.2 - 5 * (1 - out(span(t, 72, 126))), -2.4);
          m.rotation.y = s * open * 1.75;
          // 문짝의 안쪽 모서리가 가운데서 만나도록 바깥 모서리를 축으로 돌린다.
          m.scale.set(-s * 4.9, 4.9, 4.9);
          k.show(m, t < 150 ? span(t, 68, 92) : t < 252 ? 0 : 1 - span(t, 366, 394), open * 0.6);
        });
        if (t < 150 && t % 9 === 0) k.fx.quake(k.at(rand(-2, 2), 0, -2.2), 1, k.color);
        slit.position.set(0, 0, -2.5);
        slit.scale.set(1 + open * 30, 1, 1);
        k.show(slit, life(t, 256, 272, 330, 344));
        whirl.forEach((m, i) => {
          m.position.set(0, 0.25 + i * 0.42, FOE);
          m.rotation.y = -t * (0.3 - i * 0.03) + i;
          k.show(m, life(t, 152 + i * 6, 170 + i * 6, HIT - 6, HIT + 4), 0.2);
        });
        for (const b of beats) if (t === b) for (const i of each(12)) { const a = (i / 12) * TAU; k.streak(Math.cos(a) * 1.4, 0.2, FOE + Math.sin(a) * 1.4, Math.cos(a) * 3, rand(6, 12), Math.sin(a) * 3, 0.09, 6, 0.45, i % 2 ? PAPER : k.color); }
        const w = life(t, HIT - 5, HIT + 1, HIT + 40, HIT + 62);
        for (const m of [flood, foam]) { m.position.set(0, 1.9, -2.6); m.scale.set(0.35 + w * 0.75, 1, 0.35 + w * 0.6); m.rotation.y = 0; k.show(m, w); }
        if (w > 0.2) { k.fx.kick(0.2, 0); for (const i of each(7)) k.puff(rand(-3, 3), rand(0.1, 3), rand(-1, 12), rand(0.1, 0.4), rand(1, 5), i % 2 ? PAPER : 0x4fd2d6, 0.6); }
        spouts.forEach((m, i) => {
          const s = HIT + 6 + i * 4;
          m.position.set((i % 2 ? 1 : -1) * (1.7 + (i % 3) * 0.7), 0, 1 + i * 1.4);
          m.scale.set(1, 0.2 + out(span(t, s, s + 10)) * 0.8, 1);
          k.show(m, life(t, s, s + 3, s + 20, s + 38));
          if (t === s) k.fx.quake(k.at(m.position.x, 0, m.position.z), 1.1, k.color);
        });
        boom.position.set(0, 1.4, FOE + 1);
        k.boom(boom, t - HIT, 2, 36);
      },
    };
  },
  /** 하나로 돌아가라: 공명기 열둘의 빛이 허공에서 상대를 꿰뚫고, 하늘을 덮는 검은 별로 합쳐졌다가 새 별처럼 터진다. */
  taehwang(k, beats) {
    const GOLD = 0xffc23a;
    const LIGHTS = [0x2fe0d0, 0xff6a2a, 0xff4a14, 0x9fe8ff, 0xff3a90, 0xffb02e, 0xffe84a, 0x5cff7a, 0xff9fd0, 0xff4a5a, 0x4fd8ff, GOLD];
    /** 허공 장면이 벌어지는 높이. 이 둘레를 검은 공이 감싸 세상을 가린다. */
    const SKY = 8;
    const heart: V3 = [0, SKY + 1.15, FOE];
    const empty = k.basic(new THREE.IcosahedronGeometry(8.6, 3), 0x05020a);
    const stars = k.basic(mergeStars(k.low ? 90 : 220), PAPER);
    const galaxy = k.stream(1.4, 6.4, 0.02, 0xc8402a, 0.35);
    const orbs = LIGHTS.map((color, i) => {
      const a = (i / 12) * TAU;
      // 허공에서 상대를 꿰는 방향. 고르게 흩어지도록 황금각을 쓴다.
      const h = 1 - ((i + 0.5) / 12) * 2;
      const b = i * 2.4;
      const from = new THREE.Vector3(Math.cos(b) * Math.sqrt(1 - h * h), h * 0.8, Math.sin(b) * Math.sqrt(1 - h * h)).normalize();
      const trail = k.spirit(G.slash(), PAPER, color);
      trail.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), from);
      const ray = k.stream(0.05, 0.75, 17, color, 0.25);
      ray.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a), 0.22 + (i % 3) * 0.42, Math.sin(a)).normalize());
      return { color, a, from, trail, ray, m: k.basic(new THREE.IcosahedronGeometry(1, 1), new THREE.Color(PAPER).lerp(new THREE.Color(color), 0.35)) };
    });
    const pieces = each(7).map(() => k.spirit(G.ringPiece(), 0x1a1206, GOLD));
    const hole = k.basic(new THREE.IcosahedronGeometry(1, 5), 0x030104);
    const halo = k.spirit(new THREE.TorusGeometry(1.06, 0.035, 5, 72), GOLD, 0xfff2c0);
    const disk = k.stream(1.12, 2.7, 0.02, 0xffa42e, 0.35);
    const rocks = each(k.low ? 14 : 30).map((i) => ({ m: k.spirit(new THREE.DodecahedronGeometry(1, 0), 0x2a2622, GOLD), a: i * 2.4, d: rand(2.6, 9), s: rand(0.14, 0.6), y: rand(0.8, 3.4) }));
    const pillar = k.stream(1.7, 3.4, 30, GOLD, 0.6);
    const core = k.stream(0.8, 1.5, 30, 0xffffff, 1);
    const shells = [k.bubble(0xffa83a, 0.12), k.bubble(0xff5a2a, 0.15)];
    const wall = k.stream(3, 3.3, 3.4, 0xffd876, 0.4);
    const boom = k.blast(GOLD);
    const p = new THREE.Vector3();
    return {
      sky: 0x3c0c04,
      lift: (t, who) => {
        if (t >= 150 && t < 252) return SKY + Math.sin(t * 0.06 + who * 2) * 0.08;
        return who === 1 && t >= 252 && t < HIT ? 1.2 + into(span(t, 256, 304)) * 6 : 0;
      },
      shots: [
        [64, [0.9, 0.35, 2.9], [-0.5, 0.45, 6.6], [0, 1.9, 0], [0, 2.5, 0], 58, false],
        [150, [3.6, SKY + 1.7, 3.4], [4.2, SKY + 0.6, 0.6], [0, SKY + 1.1, 0.8], [0, SKY + 1.1, 0.8], 58, true],
        [196, [-2.4, SKY + 0.1, 4.2], [-3.9, SKY + 2.7, 2.6], [0, SKY + 1.1, 0.9], [0, SKY + 1.1, 0.9], 58, true],
        [252, [2.2, 0.35, 9.6], [0.9, 0.35, 11.6], [0, 3.4, 0], [0, 5.4, 0], 72, true],
        [304, [0, SKY + 1.15, 7.2], [0, SKY + 1.15, 5.6], heart, heart, 50, false],
        [HIT - 1, [8.4, 2.2, 8.2], [11.4, 5, 10.4], [0, 3.2, FOE], [0, 3.6, FOE], 62, true],
        [364, [1.7, 0.4, 4.9], [1.2, 0.5, 5.6], [0, 1.7, 0], [0, 1.9, 0], 52, true],
      ],
      update(t) {
        const inSky = (t >= 150 && t < 252) || (t >= 304 && t < HIT - 1);
        empty.visible = stars.visible = inSky;
        empty.position.set(0, SKY + 1.15, 0.9);
        stars.position.copy(empty.position);
        stars.rotation.y = t * 0.004;
        stars.visible = t >= 150 && t < 252;
        galaxy.position.set(0, SKY - 1.9, 0.9);
        galaxy.rotation.set(0.24, t * 0.03, 0.1);
        k.show(galaxy, t >= 150 && t < 252 ? 0.75 : 0);

        // 열두 빛: 등 뒤에 둘러섰다가, 허공에서 하나씩 상대를 꿰뚫고, 한 점으로 모인다.
        orbs.forEach(({ m, a, from, trail, ray, color }, i) => {
          const at = beats[i]!;
          const born = pop(span(t, 72 + i * 4, 84 + i * 4));
          m.visible = (t < 150 && born > 0.02) || (t >= 150 && t < 252);
          let size = 0.17 * born;
          if (t < 150) p.set(Math.cos(a + t * 0.02) * 2.75, 2.2 + Math.sin(a + t * 0.02) * 2.75, -0.9);
          else {
            const through = span(t, at - 6, at + 5);
            const gone = into(span(t, 238, 251));
            p.copy(from).multiplyScalar((through < 1 ? 2.8 * (1 - 2 * through) : -2.8 + Math.sin(t * 0.1 + i) * 0.1) * (1 - gone));
            p.x += heart[0]; p.y += heart[1]; p.z += heart[2];
            size = 0.1;
            if (through > 0 && through < 1) for (const n of each(2)) k.streak(p.x + rand(-0.1, 0.1), p.y + rand(-0.1, 0.1), p.z, from.x * 5, from.y * 5, from.z * 5, 0.05, 14, 0.2, n ? PAPER : color);
          }
          m.position.copy(p);
          m.scale.setScalar(Math.max(0.01, size));
          if (m.visible) k.glow(p.x, p.y, p.z, t < 150 ? 0.75 * born : 0.65, 0.07, color);
          if (t === 74 + i * 4) k.ring(p.x, p.y, p.z, 1.5, false, 0.3, color);
          trail.position.set(...heart);
          trail.scale.set(3.9 * out(span(t, at - 4, at + 2)), 1.5 - 0.9 * span(t, at + 2, at + 16), 1.5 - 0.9 * span(t, at + 2, at + 16));
          k.show(trail, t < at - 4 || t >= 252 ? 0 : 1 - span(t, 238, 250), 1);
          if (t === at) { k.ring(...heart, 3.2, false, 0.28, color); k.glow(...heart, 2.2, 0.14, color); }
          ray.position.set(0, 0.8, FOE);
          k.show(ray, life(t, HIT + 1 + (i % 4), HIT + 5 + (i % 4), HIT + 22, HIT + 40));
        });

        // 부서진 고리: 처음엔 후광, 검은 별의 띠, 끝에는 다시 후광으로.
        const band = t >= 252 && t < HIT;
        const grow = band ? 0.5 + out(span(t, 252, 292)) * 3.7 : 0;
        const [hx, hy, hz] = [0, 7.6, 0.4];
        pieces.forEach((m, i) => {
          m.position.set(band ? hx : 0, band ? hy : 2, band ? hz : -0.9);
          m.rotation.set(band ? 1.15 : 0, 0, (i / 7) * TAU + t * (band ? 0.035 : 0.01));
          m.scale.setScalar(band ? grow * 1.75 : t < 150 ? 2.2 : 1.9);
          k.show(m, t < 150 ? span(t, 66 + i * 4, 92 + i * 4) : band ? (t < 304 ? 1 : 0) : t >= 364 ? span(t, 362, 376) : 0, band ? 0.7 : 0.25);
        });
        hole.visible = band && t < 304;
        hole.position.set(hx, hy, hz);
        hole.scale.setScalar(Math.max(0.01, grow));
        halo.position.copy(hole.position);
        halo.lookAt(k.at(1.4, 0.35, 10.6));
        halo.scale.setScalar(Math.max(0.01, grow));
        k.show(halo, hole.visible ? 1 : 0, 1);
        disk.position.copy(hole.position);
        disk.rotation.set(-0.3, t * 0.09, 0.22);
        disk.scale.set(grow, 1, grow);
        k.show(disk, hole.visible ? 1 : 0);
        rocks.forEach(({ m, a, d, s, y }, i) => {
          const up = out(span(t, 254 + i * 0.5, 286 + i * 0.5));
          const suck = into(span(t, 270, 306));
          const turn = a + t * 0.025 + suck * 2.4;
          m.position.set(hx + Math.cos(turn) * d * (1 - suck * 0.8), up * y + (hy - y) * suck, hz + Math.sin(turn) * d * (1 - suck * 0.8));
          m.rotation.set(t * 0.06 + i, t * 0.05, 0);
          m.scale.setScalar(s * (1 - suck * 0.6));
          k.show(m, band && t < 304 ? up : 0, suck);
        });
        if (band && t < 304) {
          k.fx.kick(0.1 + span(t, 260, 304) * 0.16, 0);
          if (t % 8 === 0) k.fx.quake(k.at(rand(-5, 5), 0, rand(-4, 5)), 1.4, GOLD);
          for (const i of each(6)) { const a = rand(0, TAU); const r = rand(1, 8); k.streak(Math.cos(a) * r, rand(0, 2), Math.sin(a) * r, -Math.cos(a) * r * 1.6, rand(9, 17), -Math.sin(a) * r * 1.6, 0.05, 20, 0.35, i % 3 ? GOLD : LIGHTS[Math.floor(rand(0, 12))]!); }
        }
        // 세상이 꺼지고 점 하나만 남는다.
        if (t >= 304 && t < HIT - 1) {
          const u = span(t, 304, HIT - 2);
          k.gather(...heart, 4.6 * (1 - u) + 0.6, 6);
          k.glow(...heart, 1.6 * (1 - u) + 0.25, 0.05, 0xffffff);
          if (t % 5 === 0) k.ring(...heart, 0.8, false, 0.12, GOLD);
        }

        const g = out(span(t, HIT, HIT + 46));
        for (const [m, w] of [[pillar, 1], [core, 0.75]] as const) {
          m.position.set(0, 0, FOE);
          m.scale.set((0.35 + g * 1.25) * w, 1, (0.35 + g * 1.25) * w);
          k.show(m, life(t, HIT - 1, HIT + 1, HIT + 26, HIT + 46));
        }
        shells.forEach((m, i) => {
          const u = out(span(t, HIT + i * 8, HIT + 40 + i * 8));
          m.position.set(0, 0.6, FOE);
          m.scale.setScalar(0.5 + u * (i ? 7 : 9.5));
          k.show(m, life(t, HIT + i * 8, HIT + 2 + i * 8, HIT + 12 + i * 8, HIT + 40 + i * 8));
        });
        wall.position.set(0, 0, FOE);
        wall.scale.set(0.3 + g * 3.8, 1.3 - g * 0.6, 0.3 + g * 3.8);
        k.show(wall, life(t, HIT, HIT + 2, HIT + 26, HIT + 44));
        for (const [when, r, n] of [[HIT + 5, 3.4, 5], [HIT + 13, 6.4, 7]] as const) if (t === when) for (const i of each(k.low ? n - 2 : n)) { const a = (i / n) * TAU + r; k.fx.quake(k.at(Math.cos(a) * r, 0, FOE + Math.sin(a) * r), 1.8, GOLD); }
        if (t >= HIT && t < HIT + 20 && t % 5 === 0) k.ring(0, 0.1, FOE, 10 + (t - HIT) * 0.6, true, 0.55, LIGHTS[(t / 5) % 12]!);
        if (t > HIT + 20) for (const i of each(2)) k.puff(rand(-5, 5), rand(2, 6), rand(-3, 4), 0.05, -0.8, i ? GOLD : LIGHTS[Math.floor(rand(0, 12))]!, 0.9);
        boom.position.set(0, 0.9, FOE);
        k.boom(boom, t - HIT, 3, 40);
      },
    };
  },
};

export function createShow(char: string, stage: Stage, beats: readonly (readonly [number, number])[]): Show {
  return SHOWS[char]!(stage, beatsOf(beats));
}
export const SHOW_IDS = Object.keys(SHOWS);
