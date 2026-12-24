import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { BONES, type BoneName, type FighterModel } from './fighterModel';

/**
 * 외부 3D 파일(glTF)을 기체로 불러온다. 뼈 이름이 BONES와 같아야 한다.
 * 기본 자세는 팔을 내린 채 서 있고 모든 뼈의 회전이 0이어야 자세가 맞는다(+z가 정면).
 */
export async function loadFighterModel(url: string, scale = 1): Promise<FighterModel> {
  const { scene } = await new GLTFLoader().loadAsync(url);
  const bones = {} as Record<BoneName, THREE.Bone>;
  const missing: string[] = [];
  for (const name of BONES) {
    const node = scene.getObjectByName(name);
    if (node) bones[name] = node as THREE.Bone; else missing.push(name);
  }
  if (missing.length) throw new Error(`뼈 이름이 맞지 않아요. 없는 뼈: ${missing.join(', ')}`);
  const meshes: THREE.Mesh[] = [];
  scene.traverse((o) => { if (o instanceof THREE.Mesh) meshes.push(o); });
  const armor = meshes.find((m): m is THREE.SkinnedMesh => m instanceof THREE.SkinnedMesh);
  if (!armor) throw new Error('뼈대에 연결된 모델이 없어요');
  let triangles = 0;
  const solid: THREE.MeshStandardMaterial[] = [];
  for (const m of meshes) {
    m.castShadow = true;
    m.frustumCulled = false;
    triangles += (m.geometry.index?.count ?? m.geometry.getAttribute('position').count) / 3;
    for (const material of [m.material].flat()) if ('emissive' in material) solid.push(material as THREE.MeshStandardMaterial);
  }
  const root = new THREE.Group();
  root.add(scene);
  root.scale.setScalar(scale);
  const glowColor = new THREE.Color(0x9fe8ff);
  return {
    root, bones, armor, scale, triangles, glowColor, ribbons: [], light: null,
    outline: meshes.find((m) => m !== armor) ?? armor,
    base: Object.fromEntries(BONES.map((b) => [b, bones[b].position.clone()])) as Record<BoneName, THREE.Vector3>,
    gear: new Map(), extras: [], settle() { /* 덧붙인 부품이 없다 */ },
    setAwaken(amount) { for (const m of solid) m.emissive.copy(glowColor).multiplyScalar(amount * 0.12); },
    setFlash(amount) { if (amount > 0) for (const m of solid) m.emissive.setScalar(amount); },
    dispose() { for (const m of meshes) { m.geometry.dispose(); for (const x of [m.material].flat()) x.dispose(); } },
  };
}
