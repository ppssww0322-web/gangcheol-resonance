import * as THREE from 'three';
import { ARENA, M } from '../data/battle';
import { armorMaterial, outlineMaterial } from './materials';
import { loft, mergeParts, place } from './parts';

const NOISE = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { s += a*noise(p); p = p*2.03+17.1; a *= 0.5; } return s; }`;

const SKY = /* glsl */ `
  varying vec2 vUv; ${NOISE}
  void main() {
    float an = vUv.x * 6.28318;
    vec2 c = vec2(cos(an), sin(an));
    vec3 color = mix(vec3(0.70, 0.74, 0.73), vec3(0.50, 0.57, 0.60), smoothstep(0.25, 1.0, vUv.y));
    color -= (fbm(c * 2.0 + vUv.y * 3.0) - 0.5) * 0.12;
    float sun = 1.0 - smoothstep(0.115, 0.12, length(vec2(abs(fract(vUv.x + 0.38) - 0.5) * 6.28318, (vUv.y - 0.56) * 1.9)));
    color = mix(color, vec3(0.88, 0.45, 0.34), sun * 0.75);
    for (int i = 0; i < 4; i++) {
      float k = float(i);
      float ridge = 0.50 - k * 0.075 + (fbm(c * (2.2 + k * 1.3) + k * 9.7) - 0.5) * (0.62 - k * 0.12);
      float below = ridge - vUv.y;
      float edge = smoothstep(0.0, 0.012, below);
      float amount = edge * exp(-max(below, 0.0) * (5.0 - k * 0.5)) * (0.35 + k * 0.13);
      color = mix(color, vec3(0.13, 0.17, 0.19), clamp(amount, 0.0, 0.9));
    }
    gl_FragColor = vec4(pow(color, vec3(2.2)), 1.0);
  }`;

const FLOOR = /* glsl */ `
  varying vec2 vUv; ${NOISE}
  float brush(float r, float at, float w, float an) {
    float wob = (fbm(vec2(cos(an), sin(an)) * 3.0 + at) - 0.5) * 0.03;
    float d = abs(r - at + wob);
    float dry = smoothstep(0.28, 0.62, noise(vec2(an * 14.0, r * 130.0)) + 0.25);
    return (1.0 - smoothstep(w * 0.6, w, d)) * dry;
  }
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p), an = atan(p.y, p.x);
    vec3 color = vec3(0.50, 0.535, 0.525) - (fbm(p * 7.0) - 0.5) * 0.18;
    // 돌판 이음매
    float row = floor(r * 9.0);
    float n = 6.0 + row * 6.0;
    float seam = min(abs(fract(r * 9.0) - 0.5) * -2.0 + 1.0, 1.0);
    float l1 = 1.0 - smoothstep(0.0, 0.035, seam);
    float l2 = 1.0 - smoothstep(0.0, 0.02 , min(fract(an / 6.28318 * n + row * 0.37), 1.0 - fract(an / 6.28318 * n + row * 0.37)) * r * 6.28318 / n * 9.0);
    color *= 1.0 - max(l1, l2) * 0.32;
    float ink = max(brush(r, 0.30, 0.018, an), brush(r, 0.78, 0.03, an));
    color = mix(color, vec3(0.12, 0.14, 0.15), ink * 0.8);
    color = mix(color, vec3(0.33, 0.38, 0.39), smoothstep(0.80, 1.0, r));
    gl_FragColor = vec4(pow(color, vec3(2.2)), 1.0);
  }`;

function bake(renderer: THREE.WebGLRenderer, fragmentShader: string, w: number, h: number): THREE.WebGLRenderTarget {
  const target = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  target.texture.colorSpace = THREE.SRGBColorSpace;
  target.texture.anisotropy = 8;
  target.texture.wrapS = THREE.RepeatWrapping;
  const material = new THREE.ShaderMaterial({ fragmentShader, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', depthTest: false });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  renderer.setRenderTarget(target);
  renderer.render(new THREE.Scene().add(quad), new THREE.Camera());
  renderer.setRenderTarget(null);
  material.dispose();
  quad.geometry.dispose();
  return target;
}

/** 1단계 임시 경기장. 먹빛 산과 돌바닥. 4단계에서 10개 스테이지로 바뀐다. */
export function createArena(renderer: THREE.WebGLRenderer) {
  const group = new THREE.Group();
  const radius = ARENA / M;
  const sky = bake(renderer, SKY, 2048, 512);
  const floor = bake(renderer, FLOOR, 2048, 2048);
  const skyMaterial = new THREE.MeshBasicMaterial({ map: sky.texture, side: THREE.BackSide, fog: false });
  const dome = new THREE.Mesh(new THREE.CylinderGeometry(70, 70, 60, 48, 1, true), skyMaterial);
  dome.position.y = 16;
  const cap = new THREE.Mesh(new THREE.CircleGeometry(71, 32).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.21, 0.28, 0.31) }));
  cap.position.y = 45.8;
  const floorMaterial = new THREE.MeshToonMaterial({ map: floor.texture });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(radius * 1.28, 64).rotateX(-Math.PI / 2), floorMaterial);
  ground.receiveShadow = true;
  const mistMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 0.24, 0.25) });
  const mist = new THREE.Mesh(new THREE.CircleGeometry(72, 48).rotateX(-Math.PI / 2), mistMaterial);
  mist.position.y = -13.5;
  const edge = new THREE.Mesh(new THREE.RingGeometry(radius - 0.05, radius + 0.03, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2fe0c8 }));
  edge.position.y = 0.015;

  // 경기장 밖에 비스듬히 박힌 부서진 기둥
  const slabs = [place(new THREE.CylinderGeometry(radius * 1.28, radius * 0.9, 9, 48, 1, true), 0x2a3236, [0, -4.52, 0])];
  for (let i = 0; i < 15; i++) {
    const a = i * 0.4189 + Math.sin(i * 5.1) * 0.12;
    const r = radius * (1.16 + 0.42 * Math.abs(Math.sin(i * 2.3)));
    const h = 2.5 + 7 * Math.abs(Math.sin(i * 1.7 + 0.5));
    const w = 0.9 + 0.9 * Math.abs(Math.sin(i * 3.3));
    slabs.push(place(loft([
      { y: -13, w, d: w * 0.8 }, { y: h * 0.62, w: w * 0.92, d: w * 0.75 }, { y: h * 0.64, w: w * 1.12, d: w * 0.9 },
      { y: h * 0.72, w: w * 1.12, d: w * 0.9 }, { y: h, w: w * 0.55, d: w * 0.5, x: w * 0.2 },
    ]), i % 3 ? 0x2a3236 : 0x39444a, [Math.cos(a) * r, -0.3, Math.sin(a) * r], [Math.sin(i * 4) * 0.2, i * 1.3, Math.cos(i * 3) * 0.22]));
  }
  const slabGeometry = mergeParts(slabs);
  const slabMaterial = armorMaterial();
  group.add(dome, cap, mist, ground, edge, new THREE.Mesh(slabGeometry, slabMaterial), new THREE.Mesh(slabGeometry, outlineMaterial));

  const tinted = [skyMaterial, floorMaterial, mistMaterial, cap.material, slabMaterial].map((m) => ({ m, base: m.color.clone() }));
  return {
    group,
    /** 0이면 평소, 1이면 컷신용 어둠. */
    setDark(amount: number, tint?: THREE.Color) {
      for (const { m, base } of tinted) {
        m.color.copy(base).multiplyScalar(1 - amount * 0.86);
        // 필살기마다 세상이 다른 색으로 물든다.
        if (tint) { m.color.r += tint.r * amount * 5; m.color.g += tint.g * amount * 5; m.color.b += tint.b * amount * 5; }
      }
    },
    dispose() {
      group.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); if (o.material !== outlineMaterial) (o.material as THREE.Material).dispose(); } });
      sky.dispose();
      floor.dispose();
    },
  };
}
