import * as THREE from 'three';
import { createInkBackdrop } from './inkBackdrop';
import { createShatteredCore } from './shatteredCore';

const FOV = 30;
/** 갈라진 코어의 대략적인 반지름(조각이 벌어진 상태). */
const CORE_RADIUS = 1.32;

export interface TitleScene {
  resize(width: number, height: number, ratio: number): void;
  render(now: number): void;
}

export function createTitleScene(renderer: THREE.WebGLRenderer): TitleScene {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 50);
  const backdrop = createInkBackdrop(renderer);
  scene.background = backdrop.texture;
  const core = createShatteredCore();
  const pivot = new THREE.Group().add(core.group);
  scene.add(pivot);

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = new THREE.Vector2();
  addEventListener('pointermove', (e) => {
    pointer.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  });

  return {
    resize(width, height, ratio) {
      camera.aspect = width / height;
      // 코어가 화면 높이보다 조금 크게, 오른쪽에 자리 잡게 한다.
      const visibleHeight = CORE_RADIUS * 2 * 0.98;
      camera.position.z = visibleHeight / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
      camera.updateProjectionMatrix();
      pivot.position.x = (visibleHeight * camera.aspect) / 2 - CORE_RADIUS * 0.98;
      backdrop.resize(Math.round(width * ratio), Math.round(height * ratio));
    },
    render(now) {
      const seconds = calm.matches ? 0 : now / 1000;
      core.update(seconds);
      core.group.rotation.set(0.28, 0.5 + seconds * 0.05, -0.16);
      if (!calm.matches) {
        pivot.rotation.y += (pointer.x * 0.12 - pivot.rotation.y) * 0.05;
        pivot.rotation.x += (pointer.y * 0.08 - pivot.rotation.x) * 0.05;
      }
      renderer.render(scene, camera);
    },
  };
}
