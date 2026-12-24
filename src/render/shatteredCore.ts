import * as THREE from 'three';

/**
 * 12조각으로 갈라진 마더 코어.
 * 구를 정이십면체의 꼭짓점 12개 기준으로 나누고, 조각마다 두께와 깨진 단면을 만든다.
 */

const OUTER = 1;
const INNER = 0.66;
const DETAIL = 34;
/** 갈라지기 전의 하나였던 빛. 조각이 나뉘었어도 틈에서는 같은 색이 샌다. */
const GLOW = 0x2fe0c8;

const vertexShader = /* glsl */ `
  attribute float aFace; // 0 겉면, 1 깨진 단면, 2 안쪽 면
  varying float vFace;
  varying vec3 vLocal;
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  void main() {
    vFace = aFace;
    vLocal = position;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uGlow;
  uniform float uPulse;
  varying float vFace;
  varying vec3 vLocal;
  varying vec3 vNormalW;
  varying vec3 vViewDir;

  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 43758.5); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z);
  }
  float groove(float v, float count, float width) {
    float d = abs(fract(v * count) - 0.5) / count;
    return 1.0 - smoothstep(width, width + 0.0025, d);
  }

  void main() {
    vec3 n = normalize(vNormalW);
    vec3 ink = vec3(0.007, 0.009, 0.011);
    vec3 color;
    if (vFace < 0.5) {
      // 먹의 농담 3단계. 경계를 붓 자국처럼 흔든다.
      float brush = noise(vLocal * vec3(5.0, 22.0, 5.0)) * 0.6 + noise(vLocal * 46.0) * 0.4;
      float light = dot(n, normalize(vec3(-0.55, 0.75, 0.5))) + (brush - 0.5) * 0.34;
      float tone = 0.0;
      tone += smoothstep(0.30, 0.34, light) * 0.016;
      tone += smoothstep(0.66, 0.70, light) * 0.055;
      tone += smoothstep(0.93, 0.97, light) * 0.22;
      color = ink + tone * vec3(0.92, 1.0, 1.0);

      // 장갑 패널 선: 층마다 세로 이음매를 엇갈리게 둔다.
      float lat = asin(clamp(normalize(vLocal).y, -1.0, 1.0)) / 3.14159;
      float lon = atan(vLocal.z, vLocal.x) / 6.28318;
      float row = floor(lat * 9.0 + 0.5);
      float cols = 6.0 + 3.0 * mod(abs(row), 3.0);
      float line = max(groove(lat, 9.0, 0.0012), groove(lon + row * 0.037, cols, 0.0009));
      color = mix(color, ink * 0.3, line * 0.9);
      float rim = pow(1.0 - max(dot(n, vViewDir), 0.0), 4.0);
      color += rim * 0.05;
    } else {
      // 깨진 단면과 안쪽: 코어에 가까울수록 밝게 빛난다.
      float r = length(vLocal);
      float depth = 1.0 - smoothstep(${INNER.toFixed(2)}, ${OUTER.toFixed(2)}, r);
      float strata = step(0.5, fract(r * 26.0 + noise(vLocal * 9.0) * 1.2));
      float heat = (0.015 + pow(depth, 2.2) * 1.05) * (0.6 + 0.4 * strata) * uPulse;
      color = mix(ink, uGlow, clamp(heat, 0.0, 1.0));
      color += uGlow * max(heat - 0.8, 0.0) * 0.8;
    }
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

interface Shard {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  direction: THREE.Vector3;
  axis: THREE.Vector3;
  /** 벌어지는 거리. 조각마다 달라야 깨진 느낌이 난다. */
  spread: number;
  phase: number;
}

export interface ShatteredCore {
  readonly group: THREE.Group;
  update(seconds: number): void;
}

function cellCenters(): THREE.Vector3[] {
  const t = (1 + Math.sqrt(5)) / 2;
  const raw = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t],
    [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
  ] as const;
  return raw.map(([x, y, z], i) => {
    // 규칙적인 축구공 무늬로 보이지 않도록 중심을 조금씩 어긋나게 한다.
    const v = new THREE.Vector3(x, y, z).normalize();
    v.x += Math.sin(i * 7.3) * 0.2;
    v.y += Math.sin(i * 3.1 + 1) * 0.2;
    v.z += Math.sin(i * 5.7 + 2) * 0.2;
    return v.normalize();
  });
}

const key = (v: THREE.Vector3) => `${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`;

/** 곧은 선이 꺾이며 이어지는 파형(-1~1). 돌이 갈라진 선처럼 보이게 한다. */
const zigzag = (v: number) => Math.abs((v - Math.floor(v)) * 2 - 1) * 2 - 1;

/** 삼각형 격자 때문에 생기는 톱니 모양 경계를 펴서 깨끗한 균열로 만든다. */
function smoothBorders(triangles: readonly (readonly THREE.Vector3[])[], owner: readonly number[]): void {
  const edgeOwner = new Map<string, number>();
  const points = new Map<string, { at: THREE.Vector3; next: Set<string> }>();
  const point = (v: THREE.Vector3) => {
    const k = key(v);
    if (!points.has(k)) points.set(k, { at: v.clone(), next: new Set() });
    return points.get(k)!;
  };
  triangles.forEach((tri, t) => {
    for (let e = 0; e < 3; e++) {
      const a = tri[e]!;
      const b = tri[(e + 1) % 3]!;
      const other = edgeOwner.get(`${key(b)}|${key(a)}`);
      if (other === undefined) edgeOwner.set(`${key(a)}|${key(b)}`, owner[t]!);
      else if (other !== owner[t]) {
        point(a).next.add(key(b));
        point(b).next.add(key(a));
      }
    }
  });
  for (let pass = 0; pass < 4; pass++) {
    const moved = [...points.values()].map(({ at, next }) => {
      const sum = at.clone();
      for (const k of next) sum.add(points.get(k)!.at);
      return sum.normalize().multiplyScalar(OUTER);
    });
    [...points.values()].forEach((p, i) => p.at.copy(moved[i]!));
  }
  for (const tri of triangles) {
    for (const v of tri) {
      const p = points.get(key(v));
      if (p) v.copy(p.at);
    }
  }
}

function buildShardGeometries(centers: readonly THREE.Vector3[], detail: number): THREE.BufferGeometry[] {
  const source = new THREE.IcosahedronGeometry(OUTER, detail);
  const pos = source.getAttribute('position');
  const triangles: [THREE.Vector3, THREE.Vector3, THREE.Vector3][] = [];
  const owner: number[] = [];
  const mid = new THREE.Vector3();

  for (let i = 0; i < pos.count; i += 3) {
    const at = (k: number) => new THREE.Vector3().fromBufferAttribute(pos, i + k);
    const tri: [THREE.Vector3, THREE.Vector3, THREE.Vector3] = [at(0), at(1), at(2)];
    mid.copy(tri[0]).add(tri[1]).add(tri[2]).normalize();
    const crack = zigzag(mid.x * 2.6 + mid.y * 1.7) * 0.07 + zigzag(mid.z * 5.3 - mid.y * 4.1) * 0.035;
    let best = 0;
    let bestScore = -Infinity;
    centers.forEach((c, index) => {
      const score = c.dot(mid) + crack * (index % 2 === 0 ? 1 : -1);
      if (score > bestScore) { bestScore = score; best = index; }
    });
    triangles.push(tri);
    owner.push(best);
  }
  source.dispose();
  smoothBorders(triangles, owner);
  const cells: THREE.Vector3[][] = centers.map(() => []);
  triangles.forEach((tri, i) => cells[owner[i]!]!.push(...tri));

  return cells.map((triangles) => {
    const positions: number[] = [];
    const normals: number[] = [];
    const faces: number[] = [];
    const add = (v: THREE.Vector3, n: THREE.Vector3, face: number) => {
      positions.push(v.x, v.y, v.z);
      normals.push(n.x, n.y, n.z);
      faces.push(face);
    };
    const edges = new Map<string, [THREE.Vector3, THREE.Vector3]>();
    const shrink = (v: THREE.Vector3) => v.clone().multiplyScalar(INNER / OUTER);

    for (let i = 0; i < triangles.length; i += 3) {
      const tri = [triangles[i]!, triangles[i + 1]!, triangles[i + 2]!] as const;
      for (const v of tri) add(v, v.clone().normalize(), 0);
      for (const v of [tri[2], tri[1], tri[0]]) add(shrink(v), v.clone().normalize().negate(), 2);
      for (const [a, b] of [[tri[0], tri[1]], [tri[1], tri[2]], [tri[2], tri[0]]] as const) {
        // 이웃 삼각형과 맞닿은 변은 지우고, 남은 변(조각의 테두리)만 단면으로 세운다.
        const reverse = `${key(b)}|${key(a)}`;
        if (edges.has(reverse)) edges.delete(reverse);
        else edges.set(`${key(a)}|${key(b)}`, [a, b]);
      }
    }
    for (const [a, b] of edges.values()) {
      const ai = shrink(a);
      const bi = shrink(b);
      const n = ai.clone().sub(a).cross(b.clone().sub(a)).normalize();
      for (const v of [a, ai, b, b, ai, bi]) add(v, n, 1);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('aFace', new THREE.Float32BufferAttribute(faces, 1));
    return geometry;
  });
}

export function createShatteredCore(detail = DETAIL): ShatteredCore {
  const group = new THREE.Group();
  const centers = cellCenters();
  const shards: Shard[] = buildShardGeometries(centers, detail).map((geometry, i) => {
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uGlow: { value: new THREE.Color(GLOW) },
        uPulse: { value: 1 },
      },
    });
    const mesh = new THREE.Mesh(geometry, material);
    group.add(mesh);
    return {
      mesh,
      direction: centers[i]!,
      axis: new THREE.Vector3(Math.sin(i * 4.1), Math.cos(i * 2.3), Math.sin(i * 1.7)).normalize(),
      spread: 0.1 + 0.16 * Math.abs(Math.sin(i * 2.7 + 0.6)),
      phase: i * 0.52,
    };
  });

  const heart = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.6, 5),
    new THREE.MeshBasicMaterial({ color: 0x9ffbee }),
  );
  group.add(heart);

  return {
    group,
    update(seconds) {
      for (const { mesh, direction, axis, spread, phase } of shards) {
        const breath = Math.sin(seconds * 0.7 + phase);
        mesh.position.copy(direction).multiplyScalar(spread * (1 + 0.22 * breath));
        mesh.quaternion.setFromAxisAngle(axis, 0.07 + 0.035 * breath);
        mesh.material.uniforms['uPulse']!.value = 0.95 + 0.2 * Math.sin(seconds * 1.4 + phase * 2);
      }
      heart.scale.setScalar(1 + 0.02 * Math.sin(seconds * 2.1));
    },
  };
}
