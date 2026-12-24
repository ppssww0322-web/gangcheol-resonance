import { describe, expect, it } from 'vitest';
import { CHARACTER_IDS } from '../src/data/characters';
import { createFighterModel, DESIGNS, DETAIL } from '../src/render/fighterModel';
import { BONES, Builder } from '../src/render/mech/builder';
import { setDetail } from '../src/render/mech/kit';
import { POSES, STYLES } from '../src/render/poses';

describe('기체 모델', () => {
  for (const id of CHARACTER_IDS) {
    it(`${id}: 모든 부품이 있는 뼈에 붙어 있고 숫자가 깨지지 않는다`, () => {
      const design = DESIGNS[id]!;
      const known = new Set<string>([...BONES, ...(design.extras ?? []).map((e) => e.name)]);
      setDetail(DETAIL.high);
      const b = new Builder(design.palette);
      design.build(b);
      expect(b.armor.length).toBeGreaterThan(20);
      expect(b.lights.length).toBeGreaterThan(3);
      for (const p of [...b.armor, ...b.lights]) {
        expect(known.has(p.bone), p.bone).toBe(true);
        expect(p.position.every(Number.isFinite), p.bone).toBe(true);
      }
    });

    it(`${id}: 삼각형이 1만~2만 2천 개이고 낮은 화질은 더 적다`, () => {
      const high = createFighterModel(id).triangles;
      expect(high).toBeGreaterThan(10000);
      expect(high).toBeLessThan(22000);
      expect(createFighterModel(id, false, DETAIL.low).triangles).toBeLessThan(high);
    });

    it(`${id}: 등장·승리·각성 동작이 자기 것이다`, () => {
      const style = STYLES[id]!;
      for (const scene of [style.intro, style.win, style.awaken]) {
        expect(scene[0]![0]).toBe(0);
        for (const [i, cut] of scene.entries()) {
          expect(POSES[cut[1]]).toBeDefined();
          if (i) expect(cut[0]).toBeGreaterThan(scene[i - 1]![0]);
        }
      }
    });
  }
  it('기체마다 동작이 다르다', () => {
    const seen = CHARACTER_IDS.map((id) => JSON.stringify([STYLES[id]!.intro, STYLES[id]!.win]));
    expect(new Set(seen).size).toBe(CHARACTER_IDS.length);
  });
});
