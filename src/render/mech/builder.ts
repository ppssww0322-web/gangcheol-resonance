import * as THREE from 'three';
import { edge, hinge, hull, type Ring, rod, type V3 } from './kit';

/** 공용 뼈대. 외부 3D 파일도 이 이름의 뼈를 갖추면 바꿔 끼울 수 있다. */
export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR'] as const;
export type BoneName = (typeof BONES)[number];

/** 주색 60%, 보조색 30%, 발광색 10%. deep은 주색의 그늘진 판, accent는 또렷하게 갈리는 둘째 색(없으면 sub), frame은 안쪽 골격, scarf는 빛나는 천. */
export interface Palette { readonly main: number; readonly deep: number; readonly sub: number; readonly accent?: number; readonly glow: number; readonly frame: number; readonly scarf: number }
export type Tone = keyof Palette;

/** 기본 뼈대에 더 붙이는 움직이는 부품(어깨 덮개, 치마판, 각성 때 열리는 판). */
export interface ExtraBone {
  readonly name: string;
  readonly parent: BoneName | string;
  readonly at: V3;
  readonly rot?: V3;
  /** 다른 뼈가 움직인 만큼의 k배만 따라 돈다. 팔을 들어도 어깨 덮개가 목을 뚫지 않게 한다. */
  readonly follow?: { readonly bone: BoneName; readonly k: number };
  /** 치마판: 이 방향(도)으로 다리가 올라오면 밀려 올라간다. */
  readonly skirt?: { readonly angle: number; readonly legs: readonly ('L' | 'R')[]; readonly k?: number };
  /** 저절로 흔들리는 부품(꼬리 마디, 떠 있는 드론). turn 흔들리는 각도(도), lift 오르내리는 높이(m), beat 빠르기, phase 시작 어긋남. */
  readonly sway?: { readonly turn?: V3; readonly lift?: number; readonly beat: number; readonly phase: number };
  /** 각성했을 때 움직이는 양과 회전(도). hidden이면 평소에는 접혀 보이지 않는다. */
  readonly open?: { readonly move?: V3; readonly rot?: V3; readonly hidden?: boolean };
}

export interface RibbonSpec { readonly bone: BoneName; readonly at: V3; readonly length: number; readonly width: number; readonly tone: Tone }

/** 기체 한 대의 설계도. */
export interface Design {
  readonly palette: Palette;
  /** 1P와 같은 기체일 때 쓰는 2P 색. */
  readonly alt: Palette;
  readonly scale: number;
  /** 어깨와 고관절이 중심에서 떨어진 거리. */
  readonly shoulder: number;
  readonly hip: number;
  readonly extras?: readonly ExtraBone[];
  readonly ribbons?: readonly RibbonSpec[];
  build(b: Builder): void;
}

export interface Piece { bone: string; color: number; position: Float32Array; thin: boolean }

/** 부품을 뼈에 붙인다. both는 왼쪽 기준으로 만든 부품을 오른쪽에도 거울처럼 붙인다. */
export class Builder {
  readonly armor: Piece[] = [];
  readonly lights: Piece[] = [];
  constructor(readonly palette: Palette) {}

  private put(bone: string, tone: Tone, g: THREE.BufferGeometry, at: V3, rot: V3, scale: V3, mirror: boolean, thin: boolean): void {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot.map((d) => (d * Math.PI) / 180) as [number, number, number])), new THREE.Vector3(...scale));
    if (mirror) m.premultiply(new THREE.Matrix4().makeScale(-1, 1, 1));
    const flat = g.index ? g.toNonIndexed() : g;
    const p = Float32Array.from(flat.getAttribute('position').array);
    const v = new THREE.Vector3();
    for (let i = 0; i < p.length; i += 3) v.set(p[i]!, p[i + 1]!, p[i + 2]!).applyMatrix4(m).toArray(p, i);
    // 거울로 뒤집으면 면이 안쪽을 보므로 삼각형 순서를 되돌린다.
    if (m.determinant() < 0) for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) [p[i + 3 + k], p[i + 6 + k]] = [p[i + 6 + k]!, p[i + 3 + k]!];
    (tone === 'glow' ? this.lights : this.armor).push({ bone, color: this.palette[tone] ?? this.palette.sub, position: p, thin });
  }

  add(bone: string, tone: Tone, g: THREE.BufferGeometry, at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale: V3 = [1, 1, 1]): this {
    this.put(bone, tone, g, at, rot, scale, false, false);
    return this;
  }

  /** 좌우 한 쌍. bone은 'arm'처럼 L/R을 뺀 이름이거나 'chest'처럼 하나뿐인 뼈. */
  both(bone: string, tone: Tone, g: THREE.BufferGeometry, at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale: V3 = [1, 1, 1], thin = false): this {
    const single = ['hips', 'spine', 'chest', 'neck', 'head'].includes(bone) || bone.endsWith('*');
    const name = bone.replace('*', '');
    this.put(single ? name : `${name}L`, tone, g, at, rot, scale, false, thin);
    this.put(single ? name : `${name}R`, tone, g, at, rot, scale, true, thin);
    return this;
  }

  /** 외곽선을 그리지 않는 얇은 띠(패널 선). */
  line(bone: string, g: THREE.BufferGeometry, tone: Tone = 'frame'): this { return this.both(bone, tone, g, undefined, undefined, undefined, true); }

  /** 유압 피스톤: 굵은 통, 가는 막대, 양 끝 고리. */
  piston(bone: string, from: V3, to: V3, r: number): this {
    const mid = from.map((v, i) => v + (to[i]! - v) * 0.58) as unknown as V3;
    return this.both(bone, 'deep', rod(from, mid, r)).both(bone, 'sub', rod(mid, to, r * 0.5)).both(bone, 'sub', hinge(r * 1.35, r * 1.7), from).both(bone, 'sub', hinge(r * 1.2, r * 1.5), to);
  }

  /** 손가락 달린 손. curl은 손가락을 쥐는 정도(도, 한 마디마다). s는 크기. */
  hand(s: number, curl: number, o: { palm?: Tone; tips?: Tone; slim?: number } = {}): this {
    const { palm = 'frame', tips = 'sub', slim = 1 } = o;
    const box = (w: number, d: number, l: number): Ring[] => [{ y: 0, w, d, n: 4 }, { y: -l * 0.5, w: w * 1.06, d: d * 1.06, n: 4 }, { y: -l, w: w * 0.86, d: d * 0.86, n: 4 }];
    this.both('hand', palm, hull([{ y: 0.012, w: 0.032 * s, d: 0.045 * s, n: 3 }, { y: -0.02 * s, w: 0.042 * s, d: 0.078 * s * slim, n: 4 }, { y: -0.062 * s, w: 0.044 * s, d: 0.086 * s * slim, n: 4 }], { seg: 10, steps: 2 }));
    // 손등 장갑
    this.both('hand', tips, edge([[0.004 * s, 0, -0.004 * s, 0, 0.03 * s], [0.012 * s, -0.022 * s, -0.004 * s, -0.022 * s, 0.075 * s], [0.012 * s, -0.056 * s, -0.004 * s, -0.056 * s, 0.08 * s], [0, -0.07 * s, -0.004 * s, -0.07 * s, 0.05 * s]]), [0.022 * s, 0, 0]);
    const chain = (at: V3, w: number, lengths: readonly number[], base: V3, step: number) => {
      const m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...base)), new THREE.Vector3(1, 1, 1));
      lengths.forEach((l, i) => {
        this.both('hand', i % 2 ? palm : tips, hull(box(w, w, l * 0.94), { seg: 8, steps: 1 }).applyMatrix4(m));
        m.multiply(new THREE.Matrix4().makeTranslation(0, -l, 0)).multiply(new THREE.Matrix4().makeRotationZ(-step));
      });
    };
    const c = (curl * Math.PI) / 180;
    for (let k = 0; k < 4; k++) {
      const long = [0.92, 1.04, 1, 0.82][k]!;
      chain([0.004 * s, -0.062 * s, (1.5 - k) * 0.0215 * s * slim], 0.0195 * s * slim, [0.03 * s * long, 0.025 * s * long, 0.02 * s * long], [0, 0, -c * 0.8], c);
    }
    chain([-0.01 * s, -0.024 * s, 0.042 * s * slim], 0.02 * s * slim, [0.03 * s, 0.026 * s], [-0.75 + c * 0.1, 0, -c * 0.25], c * 0.75);
    return this;
  }
}
