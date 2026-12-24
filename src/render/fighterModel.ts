import * as THREE from 'three';
import { armorMaterial, outlineMaterial } from './materials';
import { blade, joint, loft, mergeParts, place, type Placed } from './parts';
import { Ribbon } from './ribbon';

/** 공용 뼈대. 외부 3D 파일도 이 이름의 뼈를 갖추면 바꿔 끼울 수 있다. */
export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR'] as const;
export type BoneName = (typeof BONES)[number];
/** 허벅지와 정강이 길이(m). 발을 바닥에 붙이는 계산에 쓴다. */
export const THIGH = 0.45;
export const SHIN = 0.43;
/** 가슴·목·손목 관절의 높이. 부품은 허리/아래팔 기준으로 적고 여기서 옮긴다. */
const SHIFT: Partial<Record<BoneName, number>> = { chest: -0.12, neck: -0.41, handL: 0.28, handR: 0.28 };

interface Palette { main: number; sub: number; glow: number; frame: number }
type V3 = [number, number, number];

interface Spec {
  palette: Palette;
  /** 1P와 같은 기체일 때 쓰는 2P 색. */
  alt: Palette;
  scale: number;
  shoulder: number;
  hip: number;
  chest: number;
  waist: number;
  arm: number;
  fist: number;
  leg: number;
  extra: (add: (bone: BoneName, ...parts: Placed[]) => void, glow: (bone: BoneName, ...parts: Placed[]) => void, p: Palette) => void;
  ribbons?: { bone: BoneName; at: V3; length: number; width: number; tone: keyof Palette }[];
}

const SPECS: Readonly<Record<string, Spec>> = {
  gangrim: {
    palette: { main: 0x262d33, sub: 0xb4bfc2, glow: 0x2fe0c8, frame: 0x14181b },
    alt: { main: 0x5d6b52, sub: 0xd8cfae, glow: 0xb9f04a, frame: 0x1a1d16 },
    scale: 1, shoulder: 0.33, hip: 0.13, chest: 1.12, waist: 0.95, arm: 1, fist: 1.65, leg: 1,
    extra(add, glow, p) {
      // 뒤로 젖혀진 외뿔
      add('head', place(blade([[0, 0], [0.07, 0.03], [-0.16, 0.24], [-0.34, 0.34], [-0.13, 0.13], [-0.06, 0.02]], 0.05), p.sub, [0, 0.24, 0.02], [0, -Math.PI / 2, 0]));
      // 큰 주먹 장갑
      for (const s of [1, -1] as const) {
        const bone = s > 0 ? 'foreL' : 'foreR';
        add(bone, place(loft([{ y: -0.02, w: 0.13, d: 0.15 }, { y: -0.1, w: 0.2, d: 0.21 }, { y: -0.27, w: 0.22, d: 0.23 }, { y: -0.31, w: 0.17, d: 0.18 }]), p.main));
        add(bone, place(blade([[-0.05, -0.02], [0.05, -0.05], [0.035, -0.26], [-0.035, -0.24]], 0.03), p.sub, [s * 0.115, -0.02, 0], [0, Math.PI / 2, 0]));
        glow(bone, place(loft([{ y: -0.12, w: 0.02, d: 0.09 }, { y: -0.23, w: 0.02, d: 0.05 }]), p.glow, [s * 0.135, 0, 0]));
      }
    },
    ribbons: [
      { bone: 'chest', at: [0.07, 0.32, -0.14], length: 1.15, width: 0.17, tone: 'glow' },
      { bone: 'chest', at: [-0.06, 0.3, -0.15], length: 0.9, width: 0.14, tone: 'glow' },
    ],
  },
  yuhwa: {
    palette: { main: 0xa8182c, sub: 0xefe5d2, glow: 0xff7a2e, frame: 0x2a1518 },
    alt: { main: 0x2c4f86, sub: 0xe6e9ee, glow: 0x5ee0ff, frame: 0x141b28 },
    scale: 0.97, shoulder: 0.24, hip: 0.125, chest: 0.84, waist: 0.68, arm: 0.76, fist: 0.95, leg: 1.12,
    extra(add, glow, p) {
      // 이마 장식과 뒤로 묶은 머리꼴 방열기
      add('head', place(blade([[0, 0.02], [0.05, 0], [0.02, 0.1], [-0.05, 0.2], [-0.03, 0.09]], 0.035), p.sub, [0, 0.21, 0.09], [0, -Math.PI / 2, 0]));
      add('head', place(loft([{ y: 0.12, w: 0.08, d: 0.07, z: -0.12 }, { y: 0.24, w: 0.13, d: 0.12, z: -0.2 }, { y: 0.31, w: 0.05, d: 0.05, z: -0.26 }]), p.main));
      // 골반을 감싸는 갈래 치마 장갑
      for (const [x, z, ry] of [[0.17, 0.02, 1.4], [-0.17, 0.02, -1.4], [0.11, -0.13, 2.6], [-0.11, -0.13, -2.6]] as const) {
        add('hips', place(blade([[-0.07, 0.05], [0.07, 0.05], [0.09, -0.18], [0.01, -0.36], [-0.06, -0.2]], 0.025), p.main, [x, 0, z], [0.32, ry, 0, ]));
      }
      // 정강이 앞뒤로 뻗은 날
      for (const s of [1, -1] as const) {
        const bone = s > 0 ? 'shinL' : 'shinR';
        add(bone, place(blade([[0, 0.12], [0.07, 0.02], [0.05, -0.3], [-0.02, -0.46], [0.0, -0.2]], 0.03), p.sub, [s * 0.02, -0.02, 0.07], [0, -Math.PI / 2, 0]));
        add(bone, place(blade([[0, 0.05], [-0.16, 0.2], [-0.1, -0.05], [-0.05, -0.34], [0.01, -0.36]], 0.025), p.sub, [s * 0.02, -0.04, -0.05], [0, -Math.PI / 2, 0]));
        glow(bone, place(loft([{ y: 0.02, w: 0.02, d: 0.02 }, { y: -0.3, w: 0.012, d: 0.02 }]), p.glow, [s * 0.062, 0, 0.03]));
      }
    },
    ribbons: [
      { bone: 'head', at: [0.05, 0.25, -0.24], length: 1.25, width: 0.1, tone: 'main' },
      { bone: 'head', at: [-0.05, 0.25, -0.24], length: 1.35, width: 0.1, tone: 'main' },
      { bone: 'head', at: [0.01, 0.2, -0.25], length: 1.05, width: 0.07, tone: 'glow' },
      { bone: 'hips', at: [0, 0.02, -0.18], length: 0.95, width: 0.15, tone: 'sub' },
    ],
  },
  cheolsan: {
    palette: { main: 0xb5562a, sub: 0x2b2a2a, glow: 0xff5a1c, frame: 0x1c1816 },
    alt: { main: 0x5a6670, sub: 0x23272a, glow: 0xffb02e, frame: 0x181a1c },
    scale: 1.22, shoulder: 0.47, hip: 0.18, chest: 1.55, waist: 1.35, arm: 1.75, fist: 2.3, leg: 1.4,
    extra(add, glow, p) {
      for (const s of [1, -1] as const) {
        add('chest', place(loft([{ y: 0.3, w: 0.13, d: 0.13 }, { y: 0.72, w: 0.15, d: 0.15 }, { y: 0.78, w: 0.19, d: 0.19 }]), p.sub, [s * 0.2, 0, -0.24], [-0.25, 0, -s * 0.12]));
        glow('chest', place(loft([{ y: 0.785, w: 0.12, d: 0.12 }, { y: 0.795, w: 0.12, d: 0.12 }]), p.glow, [s * 0.2, 0, -0.24], [-0.25, 0, -s * 0.12]));
      }
    },
  },
  seolrin: {
    palette: { main: 0xe9eef2, sub: 0x24365e, glow: 0x7fd4ff, frame: 0x18203a },
    alt: { main: 0x3d3558, sub: 0xd9d4e8, glow: 0xc79bff, frame: 0x17142a },
    scale: 1, shoulder: 0.25, hip: 0.12, chest: 0.86, waist: 0.7, arm: 0.78, fist: 0.95, leg: 0.95,
    extra(add, glow, p) {
      for (let i = 0; i < 7; i++) {
        const a = (i / 6 - 0.5) * 4.6 + Math.PI;
        add('hips', place(blade([[-0.08, 0.04], [0.08, 0.04], [0.15, -0.5], [0, -0.66], [-0.15, -0.5]], 0.025), i % 2 ? p.sub : p.main, [Math.sin(a) * 0.13, 0.03, Math.cos(a) * 0.12], [0.42, a, 0, ]));
      }
      for (const x of [-0.08, 0, 0.08]) glow('head', place(blade([[-0.02, 0], [0.02, 0], [0, 0.2 - Math.abs(x)]], 0.02), p.glow, [x, 0.25, 0.02], [-0.2, 0, -x * 3]));
      // 긴 얼음 창
      add('handR', place(joint(0.018, 2.1), p.sub, [0, -0.33, 0.25], [0, Math.PI / 2, 0]));
      glow('handR', place(blade([[0, 0.07], [0.5, 0], [0, -0.07], [-0.08, 0]], 0.04), p.glow, [0, -0.33, 1.3], [0, -Math.PI / 2, 0]));
    },
  },
};

export interface FighterModel {
  readonly root: THREE.Group;
  readonly bones: Readonly<Record<BoneName, THREE.Group>>;
  readonly base: Readonly<Record<BoneName, THREE.Vector3>>;
  readonly ribbons: readonly Ribbon[];
  readonly glowColor: THREE.Color;
  readonly scale: number;
  /** 0 평소, 1 각성. 장갑 사이 빛이 커진다. */
  setAwaken(amount: number, time: number): void;
  /** 맞는 순간 하얗게 번쩍인다. */
  setFlash(amount: number): void;
  readonly meshes: readonly THREE.Mesh[];
  dispose(): void;
}

function shifted(bone: BoneName, part: Placed): Placed {
  if (SHIFT[bone]) part.geometry.translate(0, SHIFT[bone]!, 0);
  return part;
}

function bodyParts(spec: Spec, p: Palette) {
  const parts = new Map<BoneName, Placed[]>(BONES.map((b) => [b, []]));
  const lights = new Map<BoneName, Placed[]>(BONES.map((b) => [b, []]));
  const add = (bone: BoneName, ...list: Placed[]) => void parts.get(bone)!.push(...list.map((q) => shifted(bone, q)));
  const glow = (bone: BoneName, ...list: Placed[]) => void lights.get(bone)!.push(...list.map((q) => shifted(bone, q)));
  const { chest: c, waist: w, arm: a, fist: f, leg: l } = spec;

  // 골반
  add('hips',
    place(loft([{ y: 0.08, w: 0.2 * w, d: 0.15 * w }, { y: 0.0, w: 0.27 * w, d: 0.19 * w }, { y: -0.1, w: 0.12 * w, d: 0.14 * w }]), p.main),
    place(blade([[-0.05, 0.05], [0.05, 0.05], [0.035, -0.1], [0, -0.16], [-0.035, -0.1]], 0.05), p.sub, [0, 0, 0.1 * w]));
  // 허리 안쪽 골격과 가슴 장갑
  add('spine',
    place(loft([{ y: -0.06, w: 0.15 * w, d: 0.12 * w }, { y: 0.15, w: 0.16 * w, d: 0.12 * w }]), p.frame),
    // 배를 덮는 마디 장갑. 허리를 꺾으면 마디 사이가 벌어진다
    place(loft([{ y: -0.02, w: 0.18 * w, d: 0.06 }, { y: 0.03, w: 0.2 * w, d: 0.07 }]), p.sub, [0, 0, 0.055 * w]),
    place(loft([{ y: 0.045, w: 0.19 * w, d: 0.06 }, { y: 0.09, w: 0.17 * w, d: 0.06 }]), p.sub, [0, 0, 0.055 * w]));
  add('chest',
    place(loft([{ y: 0.06, w: 0.15 * w, d: 0.12 * w }, { y: 0.14, w: 0.17 * c, d: 0.14 * c }]), p.frame),
    place(loft([{ y: 0.09, w: 0.2 * c, d: 0.17 * c }, { y: 0.2, w: 0.31 * c, d: 0.25 * c, z: 0.015 }, { y: 0.34, w: 0.4 * c, d: 0.28 * c, z: 0.01 }, { y: 0.43, w: 0.28 * c, d: 0.2 * c, z: -0.02 }]), p.main),
    place(loft([{ y: 0.2, w: 0.2 * c, d: 0.12 }, { y: 0.4, w: 0.24 * c, d: 0.12 }]), p.frame, [0, 0, -0.15 * c]));
  add('neck', place(loft([{ y: 0.38, w: 0.12, d: 0.12 }, { y: 0.53, w: 0.09, d: 0.09 }]), p.frame, [0, 0, -0.01]));
  for (const s of [1, -1] as const) {
    add('chest', place(blade([[0.02, 0.02], [0.17 * c, 0.05], [0.19 * c, -0.05], [0.05, -0.14], [0.02, -0.1]], 0.05), p.sub, [0, 0.33, 0.135 * c], [-0.12, s > 0 ? 0.24 : Math.PI - 0.24, 0]));
  }
  glow('chest', place(new THREE.OctahedronGeometry(0.052, 0), p.glow, [0, 0.27, 0.15 * c], [0, 0, 0], [0.9, 1.35, 0.5]));

  // 머리: 투구, 얼굴 가면, 눈
  add('head',
    place(loft([{ y: 0.03, w: 0.1, d: 0.12, z: 0.01 }, { y: 0.1, w: 0.155, d: 0.18 }, { y: 0.2, w: 0.165, d: 0.195 }, { y: 0.265, w: 0.09, d: 0.12, z: -0.015 }]), p.main),
    place(loft([{ y: 0.015, w: 0.06, d: 0.05 }, { y: 0.09, w: 0.115, d: 0.06 }, { y: 0.13, w: 0.12, d: 0.05 }]), p.sub, [0, 0, 0.075]),
    place(loft([{ y: 0.128, w: 0.125, d: 0.05 }, { y: 0.168, w: 0.135, d: 0.05 }]), p.frame, [0, 0, 0.078]),
    place(loft([{ y: 0.165, w: 0.17, d: 0.06 }, { y: 0.195, w: 0.12, d: 0.05 }]), p.main, [0, 0, 0.075]));
  for (const s of [1, -1] as const) {
    add('head', place(loft([{ y: 0.08, w: 0.03, d: 0.08 }, { y: 0.2, w: 0.03, d: 0.1 }]), p.sub, [s * 0.09, 0, 0]));
    glow('head', place(blade([[0.008, 0], [0.055, 0.018], [0.052, 0.0], [0.012, -0.013]], 0.02), p.glow, [0, 0.147, 0.103], [0, s > 0 ? 0.12 : Math.PI - 0.12, 0]));
  }

  for (const s of [1, -1] as const) {
    const side = s > 0 ? 'L' : 'R';
    // 어깨는 바깥쪽이 두꺼운 두 겹 장갑
    add(`arm${side}`,
      place(joint(0.055 * a, 0.12 * a), p.frame),
      place(loft([{ y: -0.02, w: 0.085 * a, d: 0.09 * a }, { y: -0.3, w: 0.07 * a, d: 0.075 * a }]), p.frame),
      place(loft([{ y: 0.09 * a, w: 0.1 * a, d: 0.13 * a, x: s * 0.0 }, { y: 0.04 * a, w: 0.18 * a, d: 0.2 * a, x: s * 0.03 }, { y: -0.1 * a, w: 0.13 * a, d: 0.17 * a, x: s * 0.055 }]), p.main),
      place(loft([{ y: 0.02 * a, w: 0.04, d: 0.13 * a }, { y: -0.13 * a, w: 0.035, d: 0.09 * a }]), p.sub, [s * 0.125 * a, 0, 0], [0, 0, s * 0.12]),
      place(loft([{ y: -0.14, w: 0.105 * a, d: 0.11 * a }, { y: -0.26, w: 0.085 * a, d: 0.095 * a }]), p.sub));
    // 아래팔과 손가락 달린 손
    add(`fore${side}`,
      place(joint(0.045 * a, 0.1 * a), p.frame),
      place(loft([{ y: -0.01, w: 0.075 * a, d: 0.08 * a }, { y: -0.12, w: 0.11 * a, d: 0.12 * a }, { y: -0.27, w: 0.085 * a, d: 0.09 * a }]), p.main));
    add(`hand${side}`,
      place(joint(0.032 * f, 0.05 * f), p.frame, [0, -0.285, 0]),
      place(loft([{ y: -0.28, w: 0.06 * f, d: 0.075 * f }, { y: -0.29 - 0.07 * f, w: 0.065 * f, d: 0.085 * f }]), p.frame));
    for (let k = 0; k < 4; k++) {
      add(`hand${side}`, place(loft([{ y: 0, w: 0.03 * f, d: 0.019 * f }, { y: -0.035 * f, w: 0.034 * f, d: 0.019 * f }]), p.sub, [-s * 0.022 * f, -0.29 - 0.055 * f, (k - 1.5) * 0.0215 * f]));
    }
    add(`hand${side}`, place(loft([{ y: 0, w: 0.022 * f, d: 0.02 * f }, { y: -0.05 * f, w: 0.022 * f, d: 0.02 * f }]), p.frame, [-s * 0.02 * f, -0.3 - 0.01 * f, 0.048 * f], [-0.3, 0, 0]));

    // 허벅지, 정강이, 발
    add(`leg${side}`,
      place(joint(0.06 * l, 0.12 * l), p.frame),
      place(loft([{ y: -0.02, w: 0.09 * l, d: 0.1 * l }, { y: -0.44, w: 0.075 * l, d: 0.08 * l }]), p.frame),
      place(loft([{ y: 0.02, w: 0.12 * l, d: 0.14 * l, x: s * 0.01 }, { y: -0.16, w: 0.15 * l, d: 0.18 * l, x: s * 0.012, z: 0.01 }, { y: -0.37, w: 0.1 * l, d: 0.125 * l, z: 0.01 }]), p.main));
    add(`shin${side}`,
      place(joint(0.05 * l, 0.11 * l), p.frame),
      place(blade([[-0.05 * l, 0.02], [0, 0.08], [0.05 * l, 0.02], [0.03 * l, -0.07], [-0.03 * l, -0.07]], 0.04), p.sub, [0, 0, 0.065 * l]),
      place(loft([{ y: -0.03, w: 0.085 * l, d: 0.1 * l }, { y: -0.14, w: 0.125 * l, d: 0.155 * l, z: -0.012 }, { y: -0.36, w: 0.1 * l, d: 0.11 * l }, { y: -0.42, w: 0.12 * l, d: 0.13 * l, z: 0.005 }]), p.main),
      place(joint(0.012, 0.16), p.sub, [0, -0.2, -0.085 * l], [0, 0, Math.PI / 2]));
    add(`foot${side}`,
      place(loft([{ y: 0.03, w: 0.075 * l, d: 0.1 }, { y: -0.02, w: 0.1 * l, d: 0.2, z: 0.04 }, { y: -0.055, w: 0.11 * l, d: 0.25, z: 0.05 }]), p.main),
      place(loft([{ y: 0.0, w: 0.07 * l, d: 0.06 }, { y: -0.055, w: 0.1 * l, d: 0.09 }]), p.sub, [0, 0, 0.145]));
  }
  spec.extra(add, glow, p);
  return { parts, lights };
}

export function createFighterModel(id: string, alternate = false): FighterModel {
  const spec = SPECS[id]!;
  const palette = alternate ? spec.alt : spec.palette;
  const { parts, lights } = bodyParts(spec, palette);
  const root = new THREE.Group();
  const bones = Object.fromEntries(BONES.map((b) => [b, new THREE.Group()])) as Record<BoneName, THREE.Group>;
  const s = spec.shoulder;
  const attach: [BoneName, BoneName | null, V3][] = [
    ['hips', null, [0, 0.98, 0]], ['spine', 'hips', [0, 0.1, 0]], ['chest', 'spine', [0, 0.12, 0]], ['neck', 'chest', [0, 0.29, 0]], ['head', 'neck', [0, 0.08, 0]],
    ['armL', 'chest', [s, 0.26, 0]], ['foreL', 'armL', [0, -0.31, 0]], ['handL', 'foreL', [0, -0.28, 0]],
    ['armR', 'chest', [-s, 0.26, 0]], ['foreR', 'armR', [0, -0.31, 0]], ['handR', 'foreR', [0, -0.28, 0]],
    ['legL', 'hips', [spec.hip, -0.04, 0]], ['shinL', 'legL', [0, -THIGH, 0]], ['footL', 'shinL', [0, -SHIN, 0]],
    ['legR', 'hips', [-spec.hip, -0.04, 0]], ['shinR', 'legR', [0, -THIGH, 0]], ['footR', 'shinR', [0, -SHIN, 0]],
  ];
  for (const [name, parent, at] of attach) {
    bones[name].position.set(...at);
    (parent ? bones[parent] : root).add(bones[name]);
  }
  root.scale.setScalar(spec.scale);

  const armor = armorMaterial();
  const lightColor = new THREE.Color(palette.glow);
  const light = new THREE.MeshBasicMaterial({ color: lightColor });
  const meshes: THREE.Mesh[] = [];
  const glowMeshes: THREE.Mesh[] = [];
  for (const name of BONES) {
    const list = parts.get(name)!;
    const geometry = mergeParts(list);
    const mesh = new THREE.Mesh(geometry, armor);
    mesh.castShadow = true;
    bones[name].add(mesh, new THREE.Mesh(geometry, outlineMaterial));
    meshes.push(mesh);
    const glowList = lights.get(name)!;
    if (glowList.length) {
      const g = new THREE.Mesh(mergeParts(glowList), light);
      bones[name].add(g);
      glowMeshes.push(g);
    }
  }
  const ribbons = (spec.ribbons ?? []).map((r) => new Ribbon(bones[r.bone], r.at, r.length, r.width, palette[r.tone], r.tone === 'glow'));
  const white = new THREE.Color(1, 1, 1);
  return {
    root, bones, ribbons, meshes, scale: spec.scale,
    glowColor: new THREE.Color(palette.glow),
    base: Object.fromEntries(BONES.map((b) => [b, bones[b].position.clone()])) as Record<BoneName, THREE.Vector3>,
    setAwaken(amount, time) {
      const pulse = amount * (0.25 + 0.12 * Math.sin(time * 9));
      light.color.copy(lightColor).lerp(white, pulse);
      for (const g of glowMeshes) g.scale.setScalar(1 + amount * 0.1);
      armor.emissive.set(palette.glow).multiplyScalar(amount * (0.1 + 0.04 * Math.sin(time * 9)));
    },
    setFlash(amount) {
      if (amount > 0) armor.emissive.setScalar(amount);
    },
    dispose() {
      root.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
      armor.dispose();
      light.dispose();
      for (const r of ribbons) r.dispose();
    },
  };
}
