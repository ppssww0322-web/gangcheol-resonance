import * as THREE from 'three';

const steps = new THREE.DataTexture(new Uint8Array([70, 70, 150, 255]), 4, 1, THREE.RedFormat);
steps.minFilter = steps.magFilter = THREE.NearestFilter;
steps.needsUpdate = true;

/** 먹의 농담 3단계로 끊어지는 명암. */
export const armorMaterial = () => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps });
export const flatToon = (color: number) => new THREE.MeshToonMaterial({ color, gradientMap: steps, side: THREE.DoubleSide });

/** 화면에서 두께가 일정한 먹선 외곽선. */
export const outlineMaterial = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  uniforms: { uWidth: { value: 0.0042 } },
  vertexShader: /* glsl */ `
    attribute vec3 aSmooth;
    uniform float uWidth;
    void main() {
      vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      vec3 n = normalize(normalMatrix * aSmooth);
      vec2 dir = normalize((projectionMatrix * vec4(n, 0.0)).xy + 1e-5);
      p.xy += dir * uWidth * vec2(projectionMatrix[0][0] / projectionMatrix[1][1], 1.0) * min(p.w, 9.0) * 0.9;
      gl_Position = p;
    }`,
  fragmentShader: 'void main() { gl_FragColor = vec4(0.012, 0.015, 0.018, 1.0); }',
});
