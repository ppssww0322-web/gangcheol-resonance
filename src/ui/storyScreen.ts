import { CHARACTER_IDS, CHARACTERS } from '../data/characters';
import { INKS } from '../data/inks';
import { STAGES } from '../data/stages';
import { CHAPTERS, type Episode, EPISODES } from '../data/story/episodes';
import { TALES } from '../data/story/tales';
import { chapterOf, MAIN, type StoryProgress } from '../story';

const name = (id: string): string => CHARACTERS[id]!.name;
type Faces = Record<string, string>;
const face = (id: string, portraits: Faces) => `<img data-face="${id}" ${portraits[id] ? `src="${portraits[id]}"` : ''} alt="" />`;
const page = (html: string, back: () => void): HTMLElement => {
  const root = document.querySelector<HTMLElement>('#story')!;
  root.innerHTML = html;
  root.querySelector<HTMLElement>('.back')!.onclick = back;
  return root;
};
const stateOf = (at: number, done: number) => (at < done ? 'seen' : at === done ? 'now' : 'locked');

/** 스토리 첫 화면: 본편과 기체 12기의 이야기 가운데 고른다. 모두 처음부터 열려 있다. */
export function buildStoryHub(done: StoryProgress, portraits: Faces, open: (story: string) => void, back: () => void): void {
  const count = (id: string, all: number) => (done[id]! >= all ? '다 봄' : `${done[id]}/${all}`);
  const root = page(`
    <header><button class="line back">뒤로</button><h2>스토리</h2><p class="lead">모두가 만나는 본편과, 기체마다 따로 보는 이야기</p></header>
    <div class="hub">
      <button class="saga" data-story="${MAIN}">${face('gangrim', portraits)}<em>${count(MAIN, EPISODES.length)}</em><span><small>본편</small>하나와 열둘</span></button>
      <div class="cards">${CHARACTER_IDS.map((id) => `
        <button class="card" data-story="${id}" style="--c: ${INKS[id]}" aria-label="${name(id)}의 이야기, ${TALES[id]!.name}">${face(id, portraits)}<em>${count(id, 3)}</em><span>${name(id)}</span></button>`).join('')}</div>
    </div>`, back);
  for (const b of root.querySelectorAll<HTMLElement>('[data-story]')) b.onclick = () => open(b.dataset['story']!);
}

/** 본편 목록: 5장 15편. 이긴 편은 다시 볼 수 있고, 다음 편 하나만 새로 열린다. */
export function buildSaga(done: number, portraits: Faces, play: (at: number) => void, back: () => void): void {
  const next = EPISODES[done];
  const root = page(`
    <header><button class="line back">뒤로</button><h2>본편</h2><p class="lead">시점이 바뀌며 이어지는 열두 공명기의 이야기</p></header>
    <div class="chapters">${CHAPTERS.map((c, i) => `
      <section class="${i > chapterOf(done) ? 'shut' : ''}"><h3><i>${i + 1}장</i>${c.name}</h3>${c.episodes.map((e, k) => {
        const at = i * 3 + k;
        const state = stateOf(at, done);
        return `<button class="episode ${state}" data-at="${at}" ${state === 'locked' ? 'disabled' : ''} aria-label="${i + 1}장 ${k + 1}편 ${state === 'locked' ? '아직 볼 수 없음' : e.name}">
          ${state === 'locked' ? '' : `${face(e.mine, portraits)}${face(e.foe, portraits)}`}<span>${state === 'locked' ? '?' : e.name}</span></button>`;
      }).join('')}</section>`).join('')}</div>
    <div class="foot"><p class="lead">${next ? `${chapterOf(done) + 1}장 ${(done % 3) + 1}편, 내 기체는 ${name(next.mine)}, 상대는 ${name(next.foe)}` : '모든 이야기를 보았다. 다시 보고 싶은 편을 고르면 된다'}</p>
      ${next ? goButton(done) : ''}</div>`, back);
  wire(root, done, play);
}

/** 한 기체의 이야기 3편. */
export function buildTale(id: string, done: number, portraits: Faces, play: (at: number) => void, back: () => void): void {
  const { name: title, episodes } = TALES[id]!;
  const row = (e: Episode, at: number) => {
    const state = stateOf(at, done);
    const shut = state === 'locked';
    return `<button class="episode ${state}" data-at="${at}" ${shut ? 'disabled' : ''}>${shut ? '' : face(e.foe, portraits)}<i>${at + 1}</i><b>${shut ? '?' : e.name}</b><small>${shut ? '앞 편을 이기면 열린다' : `${name(e.foe)}, ${STAGES[e.stage].name}`}</small></button>`;
  };
  const root = page(`
    <header><button class="line back">뒤로</button><h2>${title}</h2><p class="lead">${name(id)}의 이야기</p></header>
    <div class="tale"><div class="hero" style="--c: ${INKS[id]}">${face(id, portraits)}<b>${name(id)}</b></div><div class="rows">${episodes.map(row).join('')}</div></div>
    <div class="foot"><p class="lead">${CHARACTERS[id]!.about}</p>${done < 3 ? goButton(done) : ''}</div>`, back);
  wire(root, done, play);
}

const goButton = (done: number) => `<button class="ink big go">${done ? '이어서 보기' : '처음부터 보기'}</button>`;
function wire(root: HTMLElement, done: number, play: (at: number) => void): void {
  for (const b of root.querySelectorAll<HTMLElement>('.episode:not(:disabled)')) b.onclick = () => play(Number(b.dataset['at']));
  const go = root.querySelector<HTMLElement>('.go');
  if (go) go.onclick = () => play(done);
}

/** 이야기 하나를 끝까지 봤을 때. */
export function buildStoryEnd(story: string, list: () => void, title: () => void): void {
  const root = document.querySelector<HTMLElement>('#finale')!;
  root.innerHTML = `
    <h2>${story === MAIN ? '강철공명전, 끝' : `${name(story)}의 이야기, 끝`}</h2>
    <p class="lead">${story === MAIN ? '열다섯 번의 싸움을 끝까지 함께해 주셨습니다. 기체마다 따로 보는 이야기도 있습니다.' : `「${TALES[story]!.name}」을 모두 보았습니다.`}</p>
    <button class="ink big again">다른 이야기 보기</button><button class="line title">타이틀로</button>`;
  root.querySelector<HTMLElement>('.again')!.onclick = list;
  root.querySelector<HTMLElement>('.title')!.onclick = title;
}
