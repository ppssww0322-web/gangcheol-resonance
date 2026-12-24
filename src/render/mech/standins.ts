/** 임시 지원 기체(철산·설린). 3단계에서 완성 모델로 바뀌면 이 파일은 지운다. */
import * as THREE from 'three';
import { BONES, type BoneName, type Design, type Palette } from './builder';
import { blade, joint, loft, place, type Placed } from '../parts';

/** 부품은 허리/아래팔 기준으로 적혀 있어 가슴·목·손목 관절 높이만큼 옮긴다. */
const SHIFT: Partial<Record<BoneName, number>> = { chest: -0.12, neck: -0.41, handL: 0.28, handR: 0.28 };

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
}

const SPECS: Readonly<Record<string, Spec>> = {
  cheolsan: {
    palette: { main: 0xb5562a, deep: 0x70351a, sub: 0x2b2a2a, glow: 0xff5a1c, frame: 0x1c1816, scarf: 0xff5a1c },
    alt: { main: 0x5a6670, deep: 0x373f45, sub: 0x23272a, glow: 0xffb02e, frame: 0x181a1c, scarf: 0xffb02e },
    scale: 1.22, shoulder: 0.47, hip: 0.18, chest: 1.55, waist: 1.35, arm: 1.75, fist: 2.3, leg: 1.4,
    extra(add, glow, p) {
      for (const s of [1, -1] as const) {
        add('chest', place(loft([{ y: 0.3, w: 0.13, d: 0.13 }, { y: 0.72, w: 0.15, d: 0.15 }, { y: 0.78, w: 0.19, d: 0.19 }]), p.sub, [s * 0.2, 0, -0.24], [-0.25, 0, -s * 0.12]));
        glow('chest', place(loft([{ y: 0.785, w: 0.12, d: 0.12 }, { y: 0.795, w: 0.12, d: 0.12 }]), p.glow, [s * 0.2, 0, -0.24], [-0.25, 0, -s * 0.12]));
      }
    },
  },
  seolrin: {
    palette: { main: 0xe9eef2, deep: 0x909396, sub: 0x24365e, glow: 0x7fd4ff, frame: 0x18203a, scarf: 0x7fd4ff },
    alt: { main: 0x3d3558, deep: 0x252036, sub: 0xd9d4e8, glow: 0xc79bff, frame: 0x17142a, scarf: 0xc79bff },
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


const design = (id: string): Design => {
  const spec = SPECS[id]!;
  return {
    palette: spec.palette, alt: spec.alt, scale: spec.scale, shoulder: spec.shoulder, hip: spec.hip,
    build(b) {
      const { parts, lights } = bodyParts(spec, b.palette);
      const tone = (color: number) => (Object.keys(b.palette) as (keyof Palette)[]).find((k) => k !== 'glow' && b.palette[k] === color) ?? 'main';
      for (const [bone, list] of parts) for (const p of list) b.add(bone, tone(p.color), p.geometry);
      for (const [bone, list] of lights) for (const p of list) b.add(bone, 'glow', p.geometry);
    },
  };
};
export const cheolsan = design('cheolsan');
export const seolrin = design('seolrin');
