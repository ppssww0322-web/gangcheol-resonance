import * as THREE from 'three';
import { ARENA, M } from '../data/battle';
import type { StageId } from '../data/stages';
import { STAGE_BUILDERS } from './stages';
import { StageKit } from './stages/kit';

/** 고른 스테이지를 짓는다. 크기와 판정은 모두 같고 보이는 것만 다르다. */
export function createArena(renderer: THREE.WebGLRenderer, id: StageId, low: boolean, calm: boolean) {
  const kit = new StageKit(renderer, low, calm);
  const look = STAGE_BUILDERS[id](kit);
  if (!look.done) kit.finish();
  const radius = ARENA / M;
  const edge = new THREE.Mesh(kit.own(new THREE.RingGeometry(radius - 0.05, radius + 0.03, 96).rotateX(-Math.PI / 2)), kit.own(kit.tone(new THREE.MeshBasicMaterial({ color: look.edge }), false, 0)));
  edge.position.y = 0.018;
  kit.group.add(edge);
  const sky = new THREE.HemisphereLight(look.hemi[0], look.hemi[1], look.hemi[2]);
  let time = 0;
  return {
    group: kit.group,
    look,
    light: sky,
    update(dt: number): void {
      time += dt;
      kit.update(time, dt);
      sky.intensity = look.hemi[2] * (1 + kit.u.uFlash.value * 0.8);
    },
    /** 카메라와 싸우는 기체 사이의 거리. 그보다 앞을 막는 배경은 그리지 않는다. */
    setNear(distance: number): void { kit.u.uNear.value = distance; },
    /** 0이면 평소, 1이면 컷신용 어둠. 필살기마다 세상이 다른 색으로 물든다. */
    setDark(amount: number, tint?: THREE.Color): void {
      kit.u.uDark.value = amount;
      if (tint) kit.u.uTint.value.copy(tint);
    },
    dispose(): void { kit.dispose(); },
  };
}
export type Arena = ReturnType<typeof createArena>;
