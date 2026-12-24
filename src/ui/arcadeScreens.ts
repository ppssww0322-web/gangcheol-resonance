import { ARCADE_LEVELS, type ArcadeRun, FINAL_AT, RIVAL_AT, stageOf } from '../arcade';
import type { BattleSetup } from '../battle';
import { CHARACTER_IDS, CHARACTERS } from '../data/characters';
import { STAGES } from '../data/stages';
import { place } from './screens';

const $ = <T extends HTMLElement = HTMLElement>(q: string, root: ParentNode = document) => root.querySelector<T>(q)!;
const LEVEL_NAME = { easy: '쉬움', normal: '보통', hard: '어려움' } as const;
const face = (id: string, portraits: Record<string, string>) => `<img data-face="${id}" ${portraits[id] ? `src="${portraits[id]}"` : ''} alt="" />`;
export const timeText = (s: number): string => `${Math.floor(s / 60)}분 ${Math.round(s) % 60}초`;

type Slot = 'mine' | 'assist1' | 'assist2';
let slot: Slot = 'mine';

/** 아케이드 시작 화면: 내 기체와 지원 2기를 고른다. 하던 것이 있으면 이어서 할 수 있다. */
export function buildArcade(setup: BattleSetup, saved: ArcadeRun | null, cleared: readonly string[], portraits: Record<string, string>, actions: { start: () => void; resume: () => void; back: () => void }): void {
  const root = $('#arcade');
  const at = (k: Slot) => (k === 'mine' ? setup.mine : setup.assists[k === 'assist1' ? 0 : 1]);
  root.innerHTML = `
    <header><button class="line back">뒤로</button><h2>아케이드</h2><p class="lead">여덟 상대를 차례로 이기고 한 기체의 이야기를 끝까지 본다</p></header>
    <div class="picks">
      <div class="slots trio" role="group" aria-label="고를 자리">${([['mine', '내 기체'], ['assist1', '지원 1'], ['assist2', '지원 2']] as const).map(([k, title]) => `
        <button class="slot ${k}" data-slot="${k}"><i>${title}</i>${face(at(k), portraits)}<b></b></button>`).join('')}</div>
      <div class="roster">
        <div class="cards">${CHARACTER_IDS.map((id) => `
          <button class="card" data-id="${id}">${face(id, portraits)}<span>${CHARACTERS[id]!.name}</span>${cleared.includes(id) ? '<em>엔딩 봄</em>' : ''}</button>`).join('')}</div>
        <p class="about" role="status"></p>
      </div>
    </div>
    <div class="foot">${saved ? `<button class="line resume">이어서 하기: ${CHARACTERS[saved.mine]!.name}, ${saved.at + 1}전</button>` : '<span></span>'}
      <button class="ink big go">${saved ? '새로 시작' : '시작'}</button></div>`;
  const draw = () => {
    for (const b of root.querySelectorAll<HTMLElement>('.slot')) {
      const k = b.dataset['slot'] as Slot;
      b.setAttribute('aria-pressed', String(k === slot));
      $('b', b).textContent = CHARACTERS[at(k)]!.name;
      const img = $<HTMLImageElement>('img', b);
      img.dataset['face'] = at(k);
      if (portraits[at(k)]) img.src = portraits[at(k)]!;
    }
    for (const b of root.querySelectorAll<HTMLElement>('.card')) b.setAttribute('aria-pressed', String(b.dataset['id'] === at(slot)));
    const c = CHARACTERS[at(slot)]!;
    $('.about', root).innerHTML = slot === 'mine' ? `<b>${c.name}</b> ${c.type}. ${c.about}` : `<b>${c.name}</b> 부르면 나타나 <b>${c.skillNames[0]}</b>를 쓰고 돌아간다. ${c.skillTips[0]}`.replace(/<\/b>를/, '</b> 스킬을');
  };
  for (const b of root.querySelectorAll<HTMLElement>('.slot')) b.onclick = () => { slot = b.dataset['slot'] as Slot; draw(); };
  for (const b of root.querySelectorAll<HTMLElement>('.card')) b.onclick = () => { place(setup, slot, b.dataset['id']!); draw(); };
  $('.go', root).onclick = actions.start;
  const resume = root.querySelector<HTMLElement>('.resume');
  if (resume) resume.onclick = actions.resume;
  $('.back', root).onclick = actions.back;
  draw();
}

/** 다음 상대를 알려 주는 화면. */
export function buildLadder(run: ArcadeRun, portraits: Record<string, string>, go: () => void, quit: () => void): void {
  const root = $('#ladder');
  const foe = run.foes[run.at]!;
  const c = CHARACTERS[foe]!;
  const kind = run.at === RIVAL_AT ? '라이벌전' : run.at === FINAL_AT ? '최종전' : `${run.at + 1}전`;
  root.innerHTML = `
    <img class="place-pic" src="stages/${stageOf(run)}.jpg" alt="" />
    <header><h2>${kind}</h2><p class="lead">${CHARACTERS[run.mine]!.name}의 다음 상대</p></header>
    <div class="versus">${face(foe, portraits)}<div><strong>${c.name}</strong><p>${c.type}. ${c.about}</p><p>${STAGES[stageOf(run)].name}, 난이도 ${LEVEL_NAME[ARCADE_LEVELS[run.at]!]}</p></div></div>
    <ol class="steps">${run.foes.map((id, i) => `<li class="${i < run.at ? 'won' : i === run.at ? 'now' : ''}">${i <= run.at || i === RIVAL_AT || i === FINAL_AT ? face(id, portraits) : '<span>?</span>'}<small>${i === RIVAL_AT ? '라이벌' : i === FINAL_AT ? '최종' : i + 1}</small></li>`).join('')}</ol>
    <div class="foot"><button class="line quit">타이틀로</button><button class="ink big go">상대 만나기</button></div>`;
  $('.go', root).onclick = go;
  $('.quit', root).onclick = quit;
}

export function buildFinale(run: ArcadeRun, again: () => void, title: () => void): void {
  const root = $('#finale');
  root.innerHTML = `
    <h2>${CHARACTERS[run.mine]!.name}의 이야기, 끝</h2>
    <dl><div><dt>싸운 시간</dt><dd>${timeText(run.seconds)}</dd></div><div><dt>다시 도전한 횟수</dt><dd>${run.retries}번</dd></div></dl>
    <button class="ink big again">다른 기체의 이야기 보기</button><button class="line title">타이틀로</button>`;
  $('.again', root).onclick = again;
  $('.title', root).onclick = title;
}
