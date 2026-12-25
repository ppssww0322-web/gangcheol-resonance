import { CHARACTER_IDS, CHARACTERS } from '../data/characters';
import { EMOTES } from '../data/emotes';
import { INKS } from '../data/inks';
import { STAGE_IDS } from '../data/stages';
import { isStage } from '../net/check';
import type { BattleSetup } from '../battle';
import type { Listing } from '../net/online';
import { assistText, faceCard, heroText, skillText, stageName, stagePic } from './screens';

const $ = <T extends HTMLElement = HTMLElement>(q: string, root: ParentNode): T => root.querySelector<T>(q)!;

export interface LobbyActions { quick: () => void; create: (open: boolean) => void; join: (code: string) => void; watch: (code: string) => void; rename: (name: string) => void; back: () => void }
export interface LobbyView { list: (rooms: Listing[]) => void; busy: (text: string) => void; error: (text: string) => void }

/** 온라인 첫 화면: 이름, 빠른 대전, 방 만들기, 번호로 들어가기, 공개 방 목록. */
export function buildLobby(name: string, a: LobbyActions): LobbyView {
  const root = document.querySelector<HTMLElement>('#online')!;
  root.innerHTML = `
    <header><button class="line back">뒤로</button><h2>온라인</h2><p class="note" role="status"></p></header>
    <div class="net">
      <div class="net-go">
        <label class="field"><span>내 이름</span><input id="nick" maxlength="10" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="2~10자" /></label>
        <button class="ink big quick">빠른 대전</button>
        <div class="pair"><button class="line open">공개 방 만들기</button><button class="line secret">비공개 방</button></div>
        <form class="field code"><span>방 번호</span><input id="code" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" enterkeyhint="go" placeholder="4자리" /><button class="line enter">들어가기</button><button class="line look" type="button">관전</button></form>
      </div>
      <div class="net-list"><h3>열려 있는 방</h3><ul class="scroll"></ul></div>
    </div>
    <p class="fine">상대와 직접 연결하므로 서로의 인터넷 주소(IP)가 상대 기기에 전달됩니다. 심판 서버가 없어 부정행위를 완전히 막지는 못하며, 순위는 매기지 않습니다.</p>`;
  const nick = $<HTMLInputElement>('#nick', root);
  const code = $<HTMLInputElement>('#code', root);
  const note = $('.note', root);
  const list = $('ul', root);
  nick.value = name;
  nick.onchange = () => a.rename(nick.value.trim());
  nick.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) nick.blur(); };
  code.oninput = () => { code.value = code.value.replace(/\D/g, ''); };
  $('.back', root).onclick = a.back;
  $('.quick', root).onclick = a.quick;
  $('.open', root).onclick = () => a.create(true);
  $('.secret', root).onclick = () => a.create(false);
  $('.look', root).onclick = () => a.watch(code.value);
  $<HTMLFormElement>('form', root).onsubmit = (e) => { e.preventDefault(); a.join(code.value); };
  const tell = (text: string, bad: boolean) => { note.textContent = text; note.classList.toggle('warn', bad); };
  return {
    busy: (text) => { tell(text, false); root.classList.toggle('waiting', text !== ''); },
    error: (text) => { root.classList.remove('waiting'); tell(text, true); },
    list: (rooms) => {
      list.replaceChildren(...rooms.map((r) => {
        const li = document.createElement('li');
        // 남이 지은 이름은 반드시 글자로만 넣는다.
        const who = document.createElement('b');
        who.textContent = r.gn ? `${r.hn} 대 ${r.gn}` : r.hn;
        const info = document.createElement('small');
        info.textContent = r.phase === 'fight' ? '싸우는 중' : r.full ? '준비하는 중' : '상대를 기다리는 중';
        const go = document.createElement('button');
        go.className = 'line';
        go.textContent = r.full ? '관전' : '들어가기';
        go.onclick = () => (r.full ? a.watch(r.code) : a.join(r.code));
        li.append(who, info, go);
        return li;
      }));
      if (!rooms.length) list.innerHTML = '<li class="none">아직 열린 방이 없습니다. 빠른 대전을 누르면 방을 만들고 상대를 기다립니다.</li>';
    },
  };
}

export interface RoomInfo {
  code: string; open: boolean; host: boolean; mine: string; foe: string; foeChar: string | null; foeReady: boolean; ready: boolean;
  stage: string; status: string; score: readonly [number, number]; viewers: number; mode: string;
}
export interface RoomActions { change: () => void; stage: (id: string) => void; ready: () => void; leave: () => void; emote: (id: number) => void }
export interface RoomView { draw: (r: RoomInfo) => void; bubble: (text: string, mine: boolean) => void }
type Tab = 'c' | 'a' | 'b' | 'stage';

/** 방 안: 기체와 지원을 고르고 준비한다. 배틀 준비 화면과 같은 배치를 쓴다. */
export function buildRoom(pick: { c: string; a: string; b: string }, portraits: Record<string, string>, stand: (ids: readonly string[]) => void, a: RoomActions): RoomView {
  const root = document.querySelector<HTMLElement>('#room')!;
  let tab: Tab = 'c';
  let now: RoomInfo | null = null;
  root.innerHTML = `
    <header><button class="line back">나가기</button></header>
    <button class="slot hero mine" data-tab="c"><i></i><div></div></button>
    <div class="slot hero foe"><i></i><div></div></div>
    <div class="center">
      <p class="top room-top" role="status"></p>
      <div class="cards">${CHARACTER_IDS.map((id) => faceCard(id, portraits[id])).join('')}</div>
      <div class="cards places" hidden>${([...STAGE_IDS, 'random'] as const).map((id) => `<button class="card" data-stage="${id}">${stagePic(id)}<span>${stageName(id)}</span></button>`).join('')}</div>
      <p class="about"></p>
      <div class="minis">${(['a', 'b'] as const).map((k, i) => `<button class="slot mini" data-tab="${k}"><img data-face="" alt="" /><i>지원 ${i + 1}</i><b></b></button>`).join('')}
        <button class="slot mini place" data-tab="stage"><span class="view"></span><i>스테이지</i><b></b></button></div>
      <div class="foot"><button class="line talk-open">인사말</button><button class="ink big go">준비</button></div>
    </div>
    <div class="phrases" hidden>${EMOTES.map((t, i) => `<button class="line" data-emote="${i}">${t}</button>`).join('')}</div>`;
  const about = $('.about', root);
  const phrases = $('.phrases', root);
  const place = (k: 'c' | 'a' | 'b', id: string) => {
    for (const other of ['c', 'a', 'b'] as const) if (other !== k && pick[other] === id) pick[other] = pick[k];
    pick[k] = id;
  };
  const redraw = () => {
    if (!now) return;
    const r = now;
    stand(r.foeChar ? [pick.c, r.foeChar] : [pick.c]);
    $('.room-top', root).textContent = r.status;
    $('.room-top', root).classList.toggle('call', r.status.includes(r.code));
    const [me, foe] = [$('.hero.mine', root), $('.hero.foe', root)];
    $('i', me).textContent = r.mine;
    $('i', foe).textContent = r.foe || '빈자리';
    $('div', me).innerHTML = heroText(pick.c);
    $('div', foe).innerHTML = r.foeChar ? heroText(r.foeChar) : '';
    me.classList.toggle('set', r.ready);
    foe.classList.toggle('set', r.foeReady);
    for (const b of root.querySelectorAll<HTMLElement>('[data-tab]')) b.setAttribute('aria-pressed', String(b.dataset['tab'] === tab));
    for (const k of ['a', 'b'] as const) {
      const b = $(`.mini[data-tab="${k}"]`, root);
      const img = $<HTMLImageElement>('img', b);
      $('b', b).textContent = CHARACTERS[pick[k]]!.name;
      b.style.setProperty('--c', INKS[pick[k]]!);
      img.dataset['face'] = pick[k];
      if (portraits[pick[k]]) img.src = portraits[pick[k]]!;
    }
    const stage = (isStage(r.stage) ? r.stage : 'random') as BattleSetup['stage'];
    $('.place b', root).textContent = stageName(stage);
    $('.place .view', root).innerHTML = stagePic(stage);
    $('.cards:not(.places)', root).hidden = tab === 'stage';
    $('.places', root).hidden = tab !== 'stage';
    for (const b of root.querySelectorAll<HTMLElement>('[data-stage]')) b.setAttribute('aria-pressed', String(b.dataset['stage'] === stage));
    if (tab === 'stage') about.innerHTML = r.host ? '방장이 싸울 곳을 고른다<br />어디서 싸워도 경기장 크기와 판정은 같다' : '스테이지는 방장이 고른다';
    else {
      for (const b of root.querySelectorAll<HTMLElement>('.card[data-id]')) b.setAttribute('aria-pressed', String(b.dataset['id'] === pick[tab]));
      about.innerHTML = tab === 'c' ? skillText(pick.c) : assistText(pick[tab]);
    }
    const go = $<HTMLButtonElement>('.go', root);
    go.textContent = r.ready ? '준비 취소' : '준비';
    go.disabled = !r.foe;
    $<HTMLButtonElement>('.talk-open', root).disabled = !r.foe;
    root.classList.toggle('locked', r.ready);
  };
  for (const b of root.querySelectorAll<HTMLElement>('[data-tab]')) b.onclick = () => { tab = b.dataset['tab'] as Tab; redraw(); };
  for (const b of root.querySelectorAll<HTMLElement>('.card[data-id]')) b.onclick = () => { if (tab === 'stage' || now?.ready) return; place(tab, b.dataset['id']!); a.change(); redraw(); };
  for (const b of root.querySelectorAll<HTMLElement>('[data-stage]')) b.onclick = () => { if (now?.host && !now.ready) a.stage(b.dataset['stage']!); };
  $('.back', root).onclick = a.leave;
  $('.go', root).onclick = a.ready;
  $('.talk-open', root).onclick = () => { phrases.hidden = !phrases.hidden; };
  for (const b of root.querySelectorAll<HTMLElement>('[data-emote]')) b.onclick = () => { phrases.hidden = true; a.emote(Number(b.dataset['emote'])); };
  return {
    draw: (r) => { now = r; redraw(); },
    bubble: (text, mine) => showBubble($(mine ? '.hero.mine' : '.hero.foe', root), text),
  };
}

export function showBubble(root: HTMLElement, text: string, cls = ''): void {
  root.querySelector(`.bubble${cls ? `.${cls}` : ''}`)?.remove();
  const b = document.createElement('p');
  b.className = `bubble ${cls}`;
  b.textContent = text;
  root.append(b);
  setTimeout(() => b.remove(), 2600);
}

/** 온라인 전투 중의 일시정지 자리. 싸움은 멈추지 않는다. */
export function buildNetMenu(a: { resume: () => void; quit: () => void; emote: ((id: number) => void) | null }): void {
  const root = document.querySelector<HTMLElement>('#pause')!;
  root.innerHTML = a.emote
    ? `<h2>대전 중</h2><p class="why">온라인에서는 싸움이 멈추지 않습니다</p><button class="ink big resume">계속하기</button><div class="says">${EMOTES.map((t, i) => `<button class="line" data-emote="${i}">${t}</button>`).join('')}</div><button class="line quit">기권하고 나가기</button>`
    : '<h2>관전 중</h2><button class="ink big resume">계속 보기</button><button class="line quit">관전 그만하기</button>';
  $('.resume', root).onclick = a.resume;
  $('.quit', root).onclick = a.quit;
  for (const b of root.querySelectorAll<HTMLElement>('[data-emote]')) b.onclick = () => { a.emote!(Number(b.dataset['emote'])); a.resume(); };
}

/** 관전자가 다음 판을 기다리는 화면. */
export function buildSeat(text: string, leave: () => void): void {
  const root = document.querySelector<HTMLElement>('#pause')!;
  root.innerHTML = '<h2>관전석</h2><p class="why"></p><button class="line quit">나가기</button>';
  $('.why', root).textContent = text;
  $('.quit', root).onclick = leave;
}
