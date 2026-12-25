import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { CHARACTER_IDS } from '../src/data/characters';
import { FAMILIES, SOUND_FILES, SOUNDS, ULT_COLORS } from '../src/audio/sounds';

it('효과음에 쓰는 녹음 파일이 모두 있고 출처가 적혀 있다', () => {
  expect(SOUND_FILES.filter((f) => !existsSync(`public/sounds/${f}.mp3`))).toEqual([]);
  expect(existsSync('public/sounds/LICENSE.txt')).toBe(true);
});
it('계열마다 후보가 5개, 후보마다 서로 다른 변형이 5개다', () => {
  for (const f of FAMILIES) {
    expect(SOUNDS[f].picks).toHaveLength(5);
    for (const p of SOUNDS[f].picks) expect(new Set(p.variants.map((v) => JSON.stringify(v))).size).toBe(5);
  }
});
it('필살기 소리가 12기 모두 서로 다르다', () => {
  expect(Object.keys(ULT_COLORS).sort()).toEqual([...CHARACTER_IDS].sort());
  expect(new Set(Object.values(ULT_COLORS).map((c) => JSON.stringify([c.beat, c.last]))).size).toBe(12);
});
