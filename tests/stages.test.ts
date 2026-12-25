import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { pitchOf, readTune } from '../src/audio/music';
import { CHARACTER_IDS } from '../src/data/characters';
import { type SongId, SONGS } from '../src/data/music';
import { homeOf, STAGE_IDS, STAGES } from '../src/data/stages';

describe('스테이지', () => {
  it('10곳이고 이름이 모두 다르다', () => {
    expect(STAGE_IDS).toHaveLength(10);
    expect(new Set(STAGE_IDS.map((id) => STAGES[id].name)).size).toBe(10);
  });
  it('12기 모두 홈 스테이지가 하나씩 있다', () => {
    for (const c of CHARACTER_IDS) expect(STAGE_IDS.filter((id) => (STAGES[id].home as readonly string[]).includes(c)), c).toEqual([homeOf(c)]);
  });
  it.each(STAGE_IDS)('%s: 고르는 화면에 쓸 그림이 있다', (id) => expect(existsSync(`public/stages/${id}.jpg`)).toBe(true));
});

const SONG_IDS = Object.keys(SONGS) as SongId[];

describe('배경 음악', () => {
  it('12곡의 빠르기와 가락이 모두 다르다', () => {
    expect(new Set(SONG_IDS.map((id) => SONGS[id].tune.join())).size).toBe(12);
  });
  it.each(SONG_IDS)('%s: 악보의 칸 수가 맞고 음이 들리는 범위에 있다', (id) => {
    const song = SONGS[id];
    expect(song.tune).toHaveLength(8);
    for (const line of song.tune) {
      expect(line, line).toHaveLength(8);
      for (const [at, len, n] of readTune(line)) {
        expect(at + len).toBeLessThanOrEqual(8);
        expect(pitchOf(song, n)).toBeGreaterThanOrEqual(36);
        expect(pitchOf(song, n) + 24).toBeLessThanOrEqual(108);
      }
    }
    for (const line of [song.riff, song.bass, ...song.drums]) expect(line, line).toHaveLength(16);
  });
  it('두 자리 음을 한 음으로 읽는다', () => expect(readTune('11--9-7-')).toEqual([[0, 4, 11], [4, 2, 9], [6, 2, 7]]));
});
