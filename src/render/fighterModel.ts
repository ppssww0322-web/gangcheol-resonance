import * as THREE from 'three';
import { mechMaterial, outlineMaterial } from './materials';
import { Builder, BONES, type BoneName, type Design, type ExtraBone, type Piece } from './mech/builder';
import { gangrim } from './mech/gangrim';
import { setDetail } from './mech/kit';
import { bia } from './mech/bia';
import { cheolsan } from './mech/cheolsan';
import { eunwol } from './mech/eunwol';
import { heukjo } from './mech/heukjo';
import { mir } from './mech/mir';
import { narae } from './mech/narae';
import { noejin } from './mech/noejin';
import { seolrin } from './mech/seolrin';
import { taehwang } from './mech/taehwang';
import { yeoul } from './mech/yeoul';
import { yuhwa } from './mech/yuhwa';
import { Ribbon } from './ribbon';

export { BONES, type BoneName } from './mech/builder';
/** 허벅지와 정강이 길이(m). 발을 바닥에 붙이는 계산에 쓴다. */
export const THIGH = 0.45;
export const SHIN = 0.43;

export const DESIGNS: Readonly<Record<string, Design>> = { gangrim, yuhwa, cheolsan, seolrin, heukjo, bia, noejin, mir, narae, eunwol, yeoul, taehwang };

/** 화질마다 곡면을 나누는 정도. */
export const DETAIL = { high: 0.75, mid: 0.75, low: 0.55 } as const;

export interface FighterModel {
  readonly root: THREE.Group;
  readonly bones: Readonly<Record<BoneName, THREE.Bone>>;
  readonly base: Readonly<Record<BoneName, THREE.Vector3>>;
  readonly ribbons: readonly Ribbon[];
  readonly glowColor: THREE.Color;
  readonly scale: number;
  /** 장갑, 먹선, 발광부. 각각 한 번에 그린다. */
  readonly armor: THREE.SkinnedMesh;
  readonly outline: THREE.Mesh;
  readonly light: THREE.SkinnedMesh | null;
  readonly triangles: number;
  /** 어깨 덮개·치마판처럼 뼈를 따라 움직이는 부품을 맞춘다. 자세를 바꾼 뒤 부른다. */
  settle(): void;
  /** 덧붙인 부품(날개·꼬리·포)을 자세에 맞춰 움직이는 값. animator가 채운다. */
  readonly gear: Map<string, number[]>;
  /** 덧붙인 부품의 이름들. */
  readonly extras: readonly string[];
  /** 0 평소, 1 각성. 장갑이 열리고 빛이 커진다. */
  setAwaken(amount: number, time: number): void;
  /** 맞는 순간 하얗게 번쩍인다. */
  setFlash(amount: number): void;
  dispose(): void;
}

/** 부품을 모두 합쳐 한 덩어리로 만든다. 꼭짓점마다 자기 뼈 번호를 가지며, 위치는 그 뼈 기준이다. */
function weld(pieces: readonly Piece[], index: ReadonlyMap<string, number>): THREE.BufferGeometry {
  // 얇은 띠는 맨 뒤로 보내 외곽선에서 뺀다.
  const list = [...pieces.filter((p) => !p.thin), ...pieces.filter((p) => p.thin)];
  const total = list.reduce((n, p) => n + p.position.length / 3, 0);
  const position = new Float32Array(total * 3);
  const normal = new Float32Array(total * 3);
  const smooth = new Float32Array(total * 3);
  const color = new Float32Array(total * 3);
  const bone = new Uint16Array(total * 4);
  const weight = new Float32Array(total * 4);
  const tint = new THREE.Color();
  let at = 0;
  let solid = 0;
  for (const piece of list) {
    const p = piece.position;
    const count = p.length / 3;
    const b = index.get(piece.bone);
    if (b === undefined) throw new Error(`없는 뼈: ${piece.bone}`);
    // 면 방향(넓이에 비례)을 구하고, 같은 자리의 꼭짓점끼리 모은다.
    const face = new Float32Array(count);
    const faces = new Float32Array(p.length);
    const near = new Map<string, number[]>();
    for (let i = 0; i < p.length; i += 9) {
      const [ux, uy, uz] = [p[i + 3]! - p[i]!, p[i + 4]! - p[i + 1]!, p[i + 5]! - p[i + 2]!];
      const [vx, vy, vz] = [p[i + 6]! - p[i]!, p[i + 7]! - p[i + 1]!, p[i + 8]! - p[i + 2]!];
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] as const;
      const l = Math.hypot(...n);
      for (let k = 0; k < 3; k++) {
        const v = i / 3 + k;
        face[v] = l;
        faces.set(n, v * 3);
        const key = `${Math.round(p[v * 3]! * 5000)},${Math.round(p[v * 3 + 1]! * 5000)},${Math.round(p[v * 3 + 2]! * 5000)}`;
        const same = near.get(key);
        if (same) same.push(v); else near.set(key, [v]);
      }
    }
    // 38도보다 완만하게 만나는 면끼리만 부드럽게 잇는다. 깎인 모서리는 날카롭게 남는다.
    for (const same of near.values()) {
      let [sx, sy, sz] = [0, 0, 0];
      for (const v of same) { sx += faces[v * 3]!; sy += faces[v * 3 + 1]!; sz += faces[v * 3 + 2]!; }
      const sl = Math.hypot(sx, sy, sz) || 1;
      for (const v of same) {
        let [x, y, z] = [0, 0, 0];
        for (const w of same) {
          const dot = faces[v * 3]! * faces[w * 3]! + faces[v * 3 + 1]! * faces[w * 3 + 1]! + faces[v * 3 + 2]! * faces[w * 3 + 2]!;
          if (v !== w && dot < 0.79 * face[v]! * face[w]!) continue;
          x += faces[w * 3]!; y += faces[w * 3 + 1]!; z += faces[w * 3 + 2]!;
        }
        const l = Math.hypot(x, y, z) || 1;
        normal.set([x / l, y / l, z / l], (at + v) * 3);
        smooth.set([sx / sl, sy / sl, sz / sl], (at + v) * 3);
      }
    }
    position.set(p, at * 3);
    tint.set(piece.color);
    for (let v = at; v < at + count; v++) {
      tint.toArray(color, v * 3);
      bone[v * 4] = b;
      weight[v * 4] = 1;
    }
    at += count;
    if (!piece.thin) solid = at;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  g.setAttribute('aSmooth', new THREE.BufferAttribute(smooth, 3));
  g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(bone, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
  g.userData['solid'] = solid;
  return g;
}

interface Built { armor: THREE.BufferGeometry; solid: THREE.BufferGeometry; light: THREE.BufferGeometry | null; triangles: number }
/** 같은 기체를 다시 만들 때(재대결, 초상화) 기다리지 않도록 만든 모양을 간직한다. */
const cache = new Map<string, Built>();

function build(id: string, alternate: boolean, detail: number, names: readonly string[]): Built {
  const key = `${id}/${alternate}/${detail}`;
  let made = cache.get(key);
  if (!made) {
    const design = DESIGNS[id]!;
    setDetail(detail);
    const b = new Builder(alternate ? design.alt : design.palette);
    design.build(b);
    const index = new Map(names.map((n, i) => [n, i]));
    const armor = weld(b.armor, index);
    const solid = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(armor.attributes)) if (name !== 'color') solid.setAttribute(name, a);
    solid.setDrawRange(0, armor.userData['solid'] as number);
    const light = b.lights.length ? weld(b.lights, index) : null;
    made = { armor, solid, light, triangles: (armor.getAttribute('position').count + (light?.getAttribute('position').count ?? 0)) / 3 };
    cache.set(key, made);
  }
  return made;
}

const DEG = Math.PI / 180;

export function createFighterModel(id: string, alternate = false, detail: number = DETAIL.high): FighterModel {
  const design = DESIGNS[id]!;
  const palette = alternate ? design.alt : design.palette;
  const extras = design.extras ?? [];
  const root = new THREE.Group();
  const nodes = new Map<string, THREE.Bone>();
  const s = design.shoulder;
  const attach: [string, string | null, readonly [number, number, number]][] = [
    ['hips', null, [0, 0.98, 0]], ['spine', 'hips', [0, 0.1, 0]], ['chest', 'spine', [0, 0.12, 0]], ['neck', 'chest', [0, 0.29, 0]], ['head', 'neck', [0, 0.08, 0]],
    ['armL', 'chest', [s, 0.26, 0]], ['foreL', 'armL', [0, -0.31, 0]], ['handL', 'foreL', [0, -0.28, 0]],
    ['armR', 'chest', [-s, 0.26, 0]], ['foreR', 'armR', [0, -0.31, 0]], ['handR', 'foreR', [0, -0.28, 0]],
    ['legL', 'hips', [design.hip, -0.04, 0]], ['shinL', 'legL', [0, -THIGH, 0]], ['footL', 'shinL', [0, -SHIN, 0]],
    ['legR', 'hips', [-design.hip, -0.04, 0]], ['shinR', 'legR', [0, -THIGH, 0]], ['footR', 'shinR', [0, -SHIN, 0]],
    ...extras.map((e): [string, string, readonly [number, number, number]] => [e.name, e.parent, e.at]),
  ];
  for (const [name, parent, at] of attach) {
    const bone = new THREE.Bone();
    bone.name = name;
    bone.position.set(...at);
    nodes.set(name, bone);
    (parent ? nodes.get(parent)! : root).add(bone);
  }
  const bones = Object.fromEntries(BONES.map((b) => [b, nodes.get(b)!])) as Record<BoneName, THREE.Bone>;
  root.scale.setScalar(design.scale);

  const made = build(id, alternate, detail, attach.map((a) => a[0]));
  const list = attach.map((a) => nodes.get(a[0])!);
  // 꼭짓점이 이미 뼈 기준 좌표라 기준 행렬이 필요 없다.
  const skeleton = new THREE.Skeleton(list, list.map(() => new THREE.Matrix4()));
  const still = new THREE.Matrix4();
  const skinned = (g: THREE.BufferGeometry, m: THREE.Material) => {
    const mesh = new THREE.SkinnedMesh(g, m);
    mesh.bind(skeleton, still);
    mesh.frustumCulled = false;
    root.add(mesh);
    return mesh;
  };
  const armorMat = mechMaterial(palette.glow);
  const glow = new THREE.Color(palette.glow);
  const lightMat = new THREE.MeshBasicMaterial({ color: glow });
  const armor = skinned(made.armor, armorMat);
  armor.castShadow = true;
  const outline = skinned(made.solid, outlineMaterial);
  const light = made.light ? skinned(made.light, lightMat) : null;
  const ribbons = (design.ribbons ?? []).map((r) => new Ribbon(bones[r.bone], r.at, r.length, r.width, palette[r.tone] ?? palette.sub, r.tone === 'scarf'));

  // ── 따라 움직이는 부품 ──
  const rest = extras.map((e) => ({ e, node: nodes.get(e.name)!, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(...((e.rot ?? [0, 0, 0]).map((v) => v * DEG) as [number, number, number]))), at: new THREE.Vector3(...e.at) }));
  const down = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const none = new THREE.Quaternion();
  const euler = new THREE.Euler();
  let opened = 0;
  const pushed = (k: NonNullable<ExtraBone['skirt']>): number => {
    const a = k.angle * DEG;
    let most = 0;
    for (const leg of k.legs) {
      down.set(0, -1, 0).applyQuaternion(bones[`leg${leg}`].quaternion);
      const out = down.x * Math.sin(a) + down.z * Math.cos(a);
      if (out > 0) most = Math.max(most, Math.atan2(out, -down.y));
    }
    return Math.min(2.1, most * (k.k ?? 0.9));
  };
  let beat = 0;
  const gear = new Map<string, number[]>();
  const settle = (): void => {
    beat += 1 / 60;
    for (const { e, node, q, at } of rest) {
      node.quaternion.copy(q);
      node.position.copy(at);
      if (e.follow) node.quaternion.premultiply(turn.copy(none).slerp(bones[e.follow.bone].quaternion, e.follow.k));
      if (e.skirt) {
        const a = e.skirt.angle * DEG;
        node.quaternion.premultiply(turn.setFromAxisAngle(axis.set(-Math.cos(a), 0, Math.sin(a)), pushed(e.skirt)));
      }
      if (e.sway) {
        const w = Math.sin(beat * e.sway.beat + e.sway.phase);
        if (e.sway.lift) node.position.y += w * e.sway.lift;
        const t = e.sway.turn;
        if (t) node.quaternion.multiply(turn.setFromEuler(euler.set(t[0] * DEG * w, t[1] * DEG * w, t[2] * DEG * w)));
      }
      const g = gear.get(e.name);
      if (g) {
        node.quaternion.multiply(turn.setFromEuler(euler.set(g[0]! * DEG, g[1]! * DEG, g[2]! * DEG)));
        node.position.addScaledVector(axis.set(g[3]!, g[4]!, g[5]!), 1);
      }
      if (e.open) {
        const { move, rot, hidden } = e.open;
        if (move) node.position.addScaledVector(axis.set(...move), opened);
        if (rot) node.quaternion.multiply(turn.setFromEuler(euler.set(rot[0] * DEG * opened, rot[1] * DEG * opened, rot[2] * DEG * opened)));
        if (hidden) node.scale.setScalar(Math.max(0.0001, opened));
      }
    }
  };
  settle();

  const white = new THREE.Color(1, 1, 1);
  return {
    root, bones, ribbons, armor, outline, light, settle, gear, extras: rest.map((r) => r.e.name), scale: design.scale, triangles: made.triangles,
    glowColor: glow.clone(),
    base: Object.fromEntries(BONES.map((b) => [b, bones[b].position.clone()])) as Record<BoneName, THREE.Vector3>,
    setAwaken(amount, time) {
      if (Math.abs(amount - opened) > 0.001) {
        opened = amount;
        settle();
      }
      lightMat.color.copy(glow).lerp(white, amount * (0.3 + 0.14 * Math.sin(time * 9)));
      armorMat.emissive.set(palette.glow).multiplyScalar(amount * (0.018 + 0.01 * Math.sin(time * 9)));
    },
    setFlash(amount) {
      if (amount > 0) armorMat.emissive.setScalar(amount);
    },
    dispose() {
      skeleton.dispose();
      armorMat.dispose();
      lightMat.dispose();
      for (const r of ribbons) r.dispose();
    },
  };
}
