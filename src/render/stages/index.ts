import type * as THREE from 'three';
import type { StageId } from '../../data/stages';
import { dome, neonmarket, steelworks } from './indoor';
import type { StageKit, V3 } from './kit';
import { desert, icelab, sanctum, temple } from './land';
import { cloudcity, garden, tower } from './sky';

export interface StageLook {
  /** 하늘빛, 땅에서 올라오는 빛, 세기. */
  hemi: readonly [THREE.ColorRepresentation, THREE.ColorRepresentation, number];
  /** 해(주된 빛)의 색, 세기, 방향. */
  sun: readonly [THREE.ColorRepresentation, number, V3];
  /** 보이지 않는 벽의 자리를 알려 주는 바닥 선. */
  edge: number;
  /** 부품 합치기를 스테이지가 직접 끝냈으면 true. */
  done?: boolean;
}

export const STAGE_BUILDERS: Readonly<Record<StageId, (k: StageKit) => StageLook>> = { cloudcity, neonmarket, steelworks, icelab, tower, temple, garden, dome, desert, sanctum };
