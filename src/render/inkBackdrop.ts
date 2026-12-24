import * as THREE from 'three';

/** 안개 낀 먹 산수 배경. 움직이지 않으므로 화면 크기가 바뀔 때 한 번만 그려 저장해 둔다. */

const fragmentShader = /* glsl */ `
  uniform float uAspect;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 6; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
    return s;
  }
  void main() {
    vec2 p = vec2(vUv.x * uAspect, vUv.y);
    vec3 color = vec3(0.838, 0.850, 0.829);
    color -= (fbm(p * 2.2) - 0.5) * 0.07;
    for (int i = 0; i < 4; i++) {
      float k = float(i);
      float ridge = 0.50 - k * 0.115 + (fbm(vec2(p.x * (1.5 + k * 0.45) + k * 9.7, k)) - 0.5) * (0.62 - k * 0.08);
      float below = ridge - vUv.y;
      float edge = smoothstep(0.0, 0.006 + 0.012 * noise(p * 30.0), below);
      float fade = exp(-max(below, 0.0) * (7.5 - k * 0.8));
      float wash = 0.65 + 0.7 * fbm(vec2(p.x * 7.0, p.y * 16.0) + k * 4.0);
      float amount = edge * fade * wash * (0.17 + k * 0.10);
      color = mix(color, vec3(0.17, 0.21, 0.23), clamp(amount, 0.0, 0.85));
    }
    color += (hash(gl_FragCoord.xy) - 0.5) * 0.022;
    // 위 색은 화면에 보이는 값 그대로 적었으므로 저장용(선형) 값으로 바꾼다.
    gl_FragColor = vec4(pow(color, vec3(2.2)), 1.0);
  }
`;

export function createInkBackdrop(renderer: THREE.WebGLRenderer) {
  const target = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  target.texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.ShaderMaterial({
    uniforms: { uAspect: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader,
    depthTest: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const scene = new THREE.Scene().add(quad);
  const camera = new THREE.Camera();
  const draw = () => {
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
  };
  renderer.domElement.addEventListener('webglcontextrestored', draw);
  return {
    texture: target.texture,
    resize(width: number, height: number) {
      target.setSize(width, height);
      material.uniforms['uAspect']!.value = width / height;
      draw();
    },
  };
}
