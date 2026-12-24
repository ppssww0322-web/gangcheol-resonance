import { CHARACTERS } from '../data/characters';
import { CHAPTERS, EPISODES } from '../data/story/episodes';
import { chapterOf } from '../story';

const name = (id: string): string => CHARACTERS[id]!.name;

/** 스토리 목록: 5장 15편. 이긴 편은 다시 볼 수 있고, 다음 편 하나만 새로 열린다. */
export function buildStory(done: number, portraits: Record<string, string>, play: (at: number) => void, back: () => void): void {
  const root = document.querySelector<HTMLElement>('#story')!;
  const face = (id: string) => `<img data-face="${id}" ${portraits[id] ? `src="${portraits[id]}"` : ''} alt="" />`;
  const next = EPISODES[done];
  root.innerHTML = `
    <header><button class="line back">뒤로</button><h2>스토리</h2><p class="lead">시점이 바뀌며 이어지는 열두 공명기의 이야기</p></header>
    <div class="chapters">${CHAPTERS.map((c, i) => `
      <section class="${i > chapterOf(done) ? 'shut' : ''}"><h3><i>${i + 1}장</i>${c.name}</h3>${c.episodes.map((e, k) => {
        const at = i * 3 + k;
        const state = at < done ? 'seen' : at === done ? 'now' : 'locked';
        return `<button class="episode ${state}" data-at="${at}" ${state === 'locked' ? 'disabled' : ''} aria-label="${i + 1}장 ${k + 1}편 ${state === 'locked' ? '아직 볼 수 없음' : e.name}">
          ${state === 'locked' ? '' : `${face(e.mine)}${face(e.foe)}`}<span>${state === 'locked' ? '?' : e.name}</span></button>`;
      }).join('')}</section>`).join('')}</div>
    <div class="foot"><p class="lead">${next ? `${chapterOf(done) + 1}장 ${(done % 3) + 1}편, 내 기체는 ${name(next.mine)}, 상대는 ${name(next.foe)}` : '모든 이야기를 보았다. 다시 보고 싶은 편을 고르면 된다'}</p>
      ${next ? `<button class="ink big go">${done ? '이어서 보기' : '처음부터 보기'}</button>` : ''}</div>`;
  for (const b of root.querySelectorAll<HTMLElement>('.episode:not(:disabled)')) b.onclick = () => play(Number(b.dataset['at']));
  const go = root.querySelector<HTMLElement>('.go');
  if (go) go.onclick = () => play(done);
  root.querySelector<HTMLElement>('.back')!.onclick = back;
}

export function buildStoryEnd(list: () => void, title: () => void): void {
  const root = document.querySelector<HTMLElement>('#finale')!;
  root.innerHTML = `
    <h2>강철공명, 끝</h2>
    <p class="lead">열다섯 번의 싸움을 끝까지 함께해 주셨습니다. 아케이드에서는 기체마다 다른 결말을 볼 수 있습니다.</p>
    <button class="ink big again">이야기 목록</button><button class="line title">타이틀로</button>`;
  root.querySelector<HTMLElement>('.again')!.onclick = list;
  root.querySelector<HTMLElement>('.title')!.onclick = title;
}
