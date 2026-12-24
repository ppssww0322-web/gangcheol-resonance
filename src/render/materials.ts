import * as THREE from 'three';

const steps = new THREE.DataTexture(new Uint8Array([64, 64, 150, 255]), 4, 1, THREE.RedFormat);
steps.minFilter = steps.magFilter = THREE.NearestFilter;
steps.needsUpdate = true;

/** 먹의 농담 3단계로 끊어지는 명암. */
export const armorMaterial = () => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps });
export const flatToon = (color: number, glow = 0) => new THREE.MeshToonMaterial({ color, gradientMap: steps, side: THREE.DoubleSide, emissive: color, emissiveIntensity: glow });

/** 기체 장갑: 먹 농담 + 붓 자국처럼 거친 명암 경계 + 각진 반사광 + 발광색이 도는 테두리 빛. */
export function mechMaterial(rim: number): THREE.MeshToonMaterial & { userData: { rim: { value: THREE.Color } } } {
  const m = armorMaterial();
  const uRim = { value: new THREE.Color(rim) };
  m.userData = { rim: uRim };
  m.onBeforeCompile = (shader) => {
    shader.uniforms['uRim'] = uRim;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLocal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vLocal;
        uniform vec3 uRim;
        float inkHash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float inkNoise(vec3 x) {
          vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(inkHash(i), inkHash(i + vec3(1,0,0)), f.x), mix(inkHash(i + vec3(0,1,0)), inkHash(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(inkHash(i + vec3(0,0,1)), inkHash(i + vec3(1,0,1)), f.x), mix(inkHash(i + vec3(0,1,1)), inkHash(i + vec3(1,1,1)), f.x), f.y), f.z);
        }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 smoothNormal = normal;
        float brush = inkNoise(vLocal * vec3(46.0, 9.0, 46.0)) - 0.5;
        normal = normalize(normal + vec3(brush, brush * 0.6, 0.0) * 0.2);`)
      .replace('#include <opaque_fragment>', `
        vec3 toEye = normalize(vViewPosition);
        float edgeLight = pow(1.0 - max(dot(smoothNormal, toEye), 0.0), 3.0);
        outgoingLight += uRim * smoothstep(0.3, 0.42, edgeLight * (0.55 + 0.45 * smoothNormal.y)) * 0.38;
        float shine = dot(smoothNormal, normalize(vec3(-0.42, 0.62, 0.66)));
        outgoingLight += (diffuseColor.rgb * 0.8 + 0.09) * smoothstep(0.955, 0.965, shine + brush * 0.03);
        #include <opaque_fragment>`);
  };
  return m as ReturnType<typeof mechMaterial>;
}

/** 화면에서 두께가 일정한 먹선 외곽선. */
const outline = (color: string) => new THREE.ShaderMaterial({
  side: THREE.BackSide,
  uniforms: { uWidth: { value: 0.0042 } },
  vertexShader: /* glsl */ `
    attribute vec3 aSmooth;
    uniform float uWidth;
    #include <common>
    #include <skinning_pars_vertex>
    void main() {
      vec3 objectNormal = aSmooth;
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      vec3 transformed = position;
      #include <skinning_vertex>
      vec4 p = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
      vec3 n = normalize(normalMatrix * objectNormal);
      vec2 dir = normalize((projectionMatrix * vec4(n, 0.0)).xy + 1e-5);
      p.xy += dir * uWidth * vec2(projectionMatrix[0][0] / projectionMatrix[1][1], 1.0) * min(p.w, 9.0) * 0.9;
      gl_Position = p;
    }`,
  fragmentShader: `void main() { gl_FragColor = vec4(${color}, 1.0); }`,
});
export const outlineMaterial = outline('0.012, 0.015, 0.018');
