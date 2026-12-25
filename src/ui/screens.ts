import { CHARACTER_IDS, CHARACTERS } from '../data/characters';
import { INKS } from '../data/inks';
import { STAGE_IDS, STAGES } from '../data/stages';
import type { BattleSetup } from '../battle';
import type { BattleState } from '../sim/state';
import { HP_BAR, MATCH_TIME, MAX_HP } from '../data/battle';
import type { Sfx } from '../audio/sfx';
import { FAMILIES, type Family, SOUNDS } from '../audio/sounds';
import { ACTION_NAMES, type Action, DEFAULT_SETTINGS, keyLabel, keyOwner, saveSettings, type Settings } from './settings';

const $ = <T extends HTMLElement = HTMLElement>(q: string, root: ParentNode = document) => root.querySelector<T>(q)!;

export const showOnly = (id: string | null): void => {
  for (const s of document.querySelectorAll<HTMLElement>('.screen')) s.hidden = s.id !== id;
};

const LEVELS: readonly (readonly [BattleSetup['level'], string, string])[] = [
  ['easy', '쉬움', '천천히 반응하고 콤보가 짧다'],
  ['normal', '보통', '막고 피하며 콤보를 잇는다'],
  ['hard', '어려움', '빈틈을 놓치지 않는다'],
  ['training', '연습', '상대가 가만히 있고 게이지가 줄지 않는다'],
];

type Slot = 'mine' | 'foe' | 'assist1' | 'assist2';
const SLOTS: readonly (readonly [Slot, string])[] = [['mine', '내 기체'], ['foe', '상대'], ['assist1', '지원 1'], ['assist2', '지원 2']];
let slot: Slot | 'stage' = 'mine';
export const stageName = (id: BattleSetup['stage']): string => (id === 'random' ? '무작위' : STAGES[id].name);
export const stagePic = (id: BattleSetup['stage']): string => (id === 'random' ? '' : `<img src="stages/${id}.jpg" alt="" loading="lazy" />`);

const inSlot = (s: BattleSetup, k: Slot): string => (k === 'mine' ? s.mine : k === 'foe' ? s.foe : s.assists[k === 'assist1' ? 0 : 1]);

/** 자리에 기체를 넣는다. 내 기체와 지원 두 기는 서로 겹치지 않게, 겹치면 자리를 맞바꾼다. */
export function place(s: BattleSetup, k: Slot, id: string): void {
  const old = inSlot(s, k);
  const set = (to: Slot, v: string) => {
    if (to === 'mine') s.mine = v;
    else if (to === 'foe') s.foe = v;
    else s.assists[to === 'assist1' ? 0 : 1] = v;
  };
  if (k !== 'foe') for (const other of ['mine', 'assist1', 'assist2'] as const) if (other !== k && inSlot(s, other) === id) set(other, old);
  set(k, id);
}

/** 기체 얼굴 카드. 바탕에 그 기체의 붓자국 색을 깐다. */
export const faceCard = (id: string, src: string | undefined, extra = ''): string =>
  `<button class="card" data-id="${id}" style="--c: ${INKS[id]}" aria-label="${CHARACTERS[id]!.name}"><img data-face="${id}" ${src ? `src="${src}"` : ''} alt="" /><span>${CHARACTERS[id]!.name}</span>${extra}</button>`;
/** 3D로 선 기체 앞의 이름과 기술. */
export const heroText = (id: string): string => {
  const c = CHARACTERS[id]!;
  return `<b>${c.name}</b><small>${c.type}</small>`;
};
export const skillText = (id: string): string => {
  const c = CHARACTERS[id]!;
  return `${c.about}<br /><b>${c.skillNames[0]}</b> ${c.skillTips[0]}<br /><b>${c.skillNames[1]}</b> ${c.skillTips[1]}<br /><b>${c.ultimate.name}</b> 필살기`;
};
export const assistText = (id: string): string => {
  const c = CHARACTERS[id]!;
  return `<b>${c.name}</b> 부르면 나타나 스킬 1을 쓰고 돌아간다<br /><b>${c.skillNames[0]}</b> ${c.skillTips[0]}`;
};

/** 배틀 준비. 양쪽에 선 3D 기체는 SelectView가 그리고, 여기서는 그 위의 글자와 단추만 만든다. */
export function buildSetup(setup: BattleSetup, portraits: Record<string, string>, stand: (ids: readonly string[]) => void, start: () => void, back: () => void): void {
  const root = $('#setup');
  root.innerHTML = `
    <header><button class="line back">뒤로</button></header>
    ${SLOTS.slice(0, 2).map(([k, title]) => `<button class="slot hero ${k}" data-slot="${k}"><i>${title}</i><div></div></button>`).join('')}
    <div class="center">
      <div class="cards">${CHARACTER_IDS.map((id) => faceCard(id, portraits[id])).join('')}</div>
      <div class="cards places" hidden>${([...STAGE_IDS, 'random'] as const).map((id) => `
        <button class="card" data-stage="${id}">${stagePic(id)}<span>${stageName(id)}</span></button>`).join('')}</div>
      <p class="about" role="status"></p>
      <div class="minis">${SLOTS.slice(2).map(([k, title]) => `
        <button class="slot mini" data-slot="${k}"><img data-face="" alt="" /><i>${title}</i><b></b></button>`).join('')}
        <button class="slot mini place" data-slot="stage"><span class="view"></span><i>스테이지</i><b></b></button></div>
      <div class="foot"><div class="levels" role="group" aria-label="난이도">${LEVELS.map(([id, name]) => `
        <button class="level" data-level="${id}">${name}</button>`).join('')}</div>
      <button class="ink big go">전투 시작</button></div>
    </div>`;
  const about = $('.about', root);
  const draw = () => {
    stand([setup.mine, setup.foe]);
    for (const b of root.querySelectorAll<HTMLElement>('.slot:not(.place)')) {
      const k = b.dataset['slot'] as Slot;
      const id = inSlot(setup, k);
      b.setAttribute('aria-pressed', String(k === slot));
      const img = b.querySelector('img');
      if (!img) { $('div', b).innerHTML = heroText(id); continue; }
      $('b', b).textContent = CHARACTERS[id]!.name;
      b.style.setProperty('--c', INKS[id]!);
      img.dataset['face'] = id;
      if (portraits[id]) img.src = portraits[id];
    }
    const placeSlot = $('.slot.place', root);
    placeSlot.setAttribute('aria-pressed', String(slot === 'stage'));
    $('b', placeSlot).textContent = stageName(setup.stage);
    $('.view', placeSlot).innerHTML = stagePic(setup.stage);
    for (const b of root.querySelectorAll<HTMLElement>('.level')) b.setAttribute('aria-pressed', String(b.dataset['level'] === setup.level));
    $('.cards:not(.places)', root).hidden = slot === 'stage';
    $('.places', root).hidden = slot !== 'stage';
    if (slot === 'stage') {
      for (const b of root.querySelectorAll<HTMLElement>('[data-stage]')) b.setAttribute('aria-pressed', String(b.dataset['stage'] === setup.stage));
      const info = setup.stage === 'random' ? null : STAGES[setup.stage];
      about.innerHTML = info
        ? `<b>${info.name}</b> ${info.home.map((id) => CHARACTERS[id]!.name).join('·')}의 홈 스테이지<br />${info.about}`
        : '<b>무작위</b> 싸울 때마다 열 곳 가운데 하나가 나온다<br />어디서 싸워도 경기장 크기와 판정은 같다';
      return;
    }
    const now = inSlot(setup, slot);
    for (const b of root.querySelectorAll<HTMLElement>('.card[data-id]')) b.setAttribute('aria-pressed', String(b.dataset['id'] === now));
    about.innerHTML = slot === 'assist1' || slot === 'assist2' ? assistText(now) : skillText(now);
  };
  for (const b of root.querySelectorAll<HTMLElement>('.slot')) b.onclick = () => { slot = b.dataset['slot'] as Slot | 'stage'; draw(); };
  for (const b of root.querySelectorAll<HTMLElement>('.card[data-id]')) b.onclick = () => { if (slot !== 'stage') place(setup, slot, b.dataset['id']!); draw(); };
  for (const b of root.querySelectorAll<HTMLElement>('[data-stage]')) b.onclick = () => { setup.stage = b.dataset['stage'] as BattleSetup['stage']; draw(); };
  for (const b of root.querySelectorAll<HTMLElement>('.level')) b.onclick = () => {
    setup.level = b.dataset['level'] as BattleSetup['level'];
    draw();
    const [, name, text] = LEVELS.find(([id]) => id === setup.level)!;
    about.innerHTML = `<b>${name}</b> ${text}`;
  };
  $('.go', root).onclick = start;
  $('.back', root).onclick = back;
  draw();
}

/** 초상화는 하나씩 만들어지는 대로 끼워 넣는다. */
export function showPortrait(id: string, src: string): void {
  for (const img of document.querySelectorAll<HTMLImageElement>(`.screen img[data-face="${id}"]`)) img.src = src;
}

export function buildHelp(settings: Settings, back: () => void): void {
  const k = (a: Action) => `<kbd>${keyLabel(settings.keys[a])}</kbd>`;
  const row = (keys: string, name: string, text: string) => `<tr><th>${name}</th><td>${keys}</td><td>${text}</td></tr>`;
  const root = $('#help');
  root.innerHTML = `
    <header><button class="line back">뒤로</button><h2>조작법</h2></header>
    <div class="scroll"><table>
      ${row(k('up') + k('left') + k('down') + k('right'), '이동', '상대를 자동으로 바라본다. 폰은 화면 왼쪽을 눌러 조이스틱')}
      ${row(k('melee'), '근접', '연타하면 콤보. 두 번 친 뒤부터 아래처럼 갈라진다')}
      ${row(`${k('melee')} + 앞 · 뒤 · 옆`, '연타 갈래', '앞 = 파고드는 한 방, 뒤 = 몸통·다리 연타와 끌어당기기, 옆 = 회전 공격과 쓸기')}
      ${row(`${k('melee')} 한 박자 쉬고`, '모아치기', '둘째 타 뒤 = 가장 센 한 방, 셋째·넷째 타 뒤 = 공중제비를 돌아 땅 부수기')}
      ${row(`연타 중 ${k('jump')}`, '띄우기', '띄운 뒤 다시 점프하면 따라 올라가 공중 콤보')}
      ${row(k('jump'), '점프', '두 번까지. 공중에서도 공격과 대시를 쓸 수 있다')}
      ${row(k('dash'), '코어 대시', '방향 없이, 또는 앞과 함께 누르면 상대에게 돌진. 직후에 근접을 누르면 전용 공격')}
      ${row(`${k('dash')} + 옆 · 뒤 · 대각선`, '방향 대시', '누른 쪽으로 짧게 빠르게. 뒤는 백덤블링. 공중에서도 된다. 기력을 조금 쓴다')}
      ${row(`맞는 중 ${k('dash')} + 옆 · 뒤`, '탈출', '세 대 넘게 맞았을 때 빠져나간다. 기력 20%, 10초에 한 번')}
      ${row(k('shot'), '원거리', '작은 탄. 대시로 뚫린다')}
      ${row(k('guard'), '가드', '정면을 막는다. 오래 막으면 깨진다. 가드한 채 근접 = 잡기')}
      ${row(k('sub'), '잔상 회피', '맞은 직후 누르면 상대 뒤로 이동. 회피 칸 1개')}
      ${row(k('charge'), '기력 충전', '누르고 있는 동안 찬다. 무방비')}
      ${row(k('skill1') + k('skill2'), '스킬', '기체마다 두 가지. 기력을 쓴다. 아래 표를 보세요')}
      ${row(k('ult'), '필살기', '필살기 게이지가 가득 차면 쓴다. 게이지는 때리거나 맞아야만 찬다. 빗나가면 절반이 남는다')}
      ${row(k('awaken'), '각성', '체력 35% 이하에서 한 번, 15초')}
      ${row(k('assist1') + k('assist2'), '지원', '고른 두 기가 나타나 자기 스킬 1을 쓰고 돌아간다')}
    </table>
    <h3>기체별 기술</h3>
    <table>${CHARACTER_IDS.map((id) => { const c = CHARACTERS[id]!; return `<tr><th>${c.name}</th><td>${c.type}</td><td>${c.skillNames.map((n, i) => `<b>${n}</b> ${c.skillTips[i]}`).join('<br />')}<br /><b>${c.ultimate.name}</b> 필살기</td></tr>`; }).join('')}</table></div>`;
  $('.back', root).onclick = back;
}

/** 효과음 들어보기. 누르면 소리가 나고 그 번호가 게임에 바로 쓰인다. */
export function buildSounds(settings: Settings, sfx: Sfx, back: () => void): void {
  const root = $('#sounds');
  const row = (f: Family) => `
    <fieldset class="sound"><legend>${SOUNDS[f].label}<small>${SOUNDS[f].when}</small></legend>${SOUNDS[f].picks.map((p, i) => `
      <button data-family="${f}" data-pick="${i}" aria-pressed="${settings.strikeSounds[f] === i}"><b>${i + 1}</b><span>${p.name}</span></button>`).join('')}</fieldset>`;
  root.innerHTML = `
    <header><button class="line back">뒤로</button><h2>소리 고르기</h2><button class="ink mix">섞어 듣기</button></header>
    <p class="note">누르면 네 번 이어서 들려주고, 고른 소리가 게임에 바로 쓰여요. 소리: Kenney의 무료 녹음(CC0)에 저음을 더했어요</p>
    <div class="scroll">${FAMILIES.map(row).join('')}</div>`;
  for (const b of root.querySelectorAll<HTMLElement>('[data-pick]')) {
    b.onclick = () => {
      const family = b.dataset['family'] as Family;
      settings.strikeSounds = { ...settings.strikeSounds, [family]: Number(b.dataset['pick']) };
      sfx.picks = settings.strikeSounds;
      saveSettings(settings);
      for (const o of root.querySelectorAll(`[data-family="${family}"]`)) o.setAttribute('aria-pressed', String(o === b));
      const gap = family === 'punch' || family === 'kick' ? 0.2 : 0.6;
      for (let i = 0; i < 4; i++) sfx.strike(family, i === 3 ? 1 : 0.6, undefined, i * gap, i);
    };
  }
  $('.mix', root).onclick = () => {
    // 실제 콤보와 비슷한 순서로 섞어 들려준다.
    const list: [Family, number, number][] = [['punch', 0.5, 0], ['punch', 0.5, 0.2], ['kick', 0.5, 0.4], ['kick', 0.6, 0.6], ['punch', 1, 0.95], ['smash', 0.65, 0.97], ['thud', 0.9, 1.6], ['kick', 1, 2.2], ['blast', 0.6, 2.22], ['thud', 1, 3]];
    for (const [f, power, at] of list) sfx.strike(f, power, undefined, at);
  };
  $('.back', root).onclick = back;
}

/** 따라 하기 연습을 마친 화면. */
export function buildLearned(fight: () => void, again: () => void, back: () => void): void {
  const root = $('#finale');
  root.innerHTML = `
    <h2>다 배웠어요</h2>
    <p>필살기 게이지는 싸워야만 차요. 기력이 모자라면 충전, 위험하면 회피를 쓰세요. 나머지 조작은 첫 화면의 조작법에 있어요.</p>
    <nav><button class="ink big go">배틀 하러 가기</button><button class="line again">한 번 더</button><button class="line home">타이틀로</button></nav>`;
  $('.go', root).onclick = fight;
  $('.again', root).onclick = again;
  $('.home', root).onclick = back;
}

export function buildSettings(settings: Settings, change: () => void, back: () => void, sounds: () => void): void {
  const root = $('#settings');
  const slider = (id: string, name: string, min: number, max: number, value: number, unit: string) =>
    `<label class="slide"><span>${name}</span><input type="range" id="${id}" min="${min}" max="${max}" step="5" value="${value}" /><output>${value}${unit}</output></label>`;
  root.innerHTML = `
    <header><button class="line back">뒤로</button><h2>설정</h2></header>
    <div class="scroll columns">
      <div>
        <h3>소리와 화면</h3>
        ${slider('volume', '효과음', 0, 100, settings.volume, '%')}
        ${slider('music', '배경 음악', 0, 100, settings.music, '%')}
        <button class="line sounds">때리는 소리 고르기</button>
        <div class="choice"><span>화질</span>${(['low', 'mid', 'high'] as const).map((q, i) => `<button data-quality="${q}" aria-pressed="${settings.quality === q}">${'하중상'[i]}</button>`).join('')}</div>
        <label class="check"><input type="checkbox" id="calm" ${settings.calm ? 'checked' : ''} /><span>번쩍임과 흔들림 줄이기</span></label>
        <h3>터치 조작</h3>
        ${slider('stick', '조이스틱 크기', 70, 150, settings.touch.stick, '%')}
        ${slider('size', '버튼 크기', 70, 140, settings.touch.size, '%')}
        ${slider('opacity', '버튼 진하기', 25, 100, settings.touch.opacity, '%')}
        ${slider('x', '버튼을 왼쪽으로', 0, 120, settings.touch.x, 'px')}
        ${slider('y', '버튼을 위로', 0, 100, settings.touch.y, 'px')}
      </div>
      <div>
        <h3>키보드</h3>
        <p class="note" role="status">바꿀 동작을 누르고 새 키를 누르세요</p>
        <div class="keys">${(Object.keys(ACTION_NAMES) as Action[]).map((a) => `<button data-key="${a}"><span>${ACTION_NAMES[a]}</span><kbd>${keyLabel(settings.keys[a])}</kbd></button>`).join('')}</div>
        <button class="line reset">키를 처음 값으로</button>
      </div>
    </div>`;
  const done = () => { saveSettings(settings); change(); };
  const bind = (id: string, unit: string, set: (v: number) => void) => {
    const input = $<HTMLInputElement>(`#${id}`, root);
    input.oninput = () => {
      set(Number(input.value));
      input.nextElementSibling!.textContent = `${input.value}${unit}`;
      done();
    };
  };
  bind('volume', '%', (v) => { settings.volume = v; });
  bind('music', '%', (v) => { settings.music = v; });
  bind('stick', '%', (v) => { settings.touch.stick = v; });
  bind('size', '%', (v) => { settings.touch.size = v; });
  bind('opacity', '%', (v) => { settings.touch.opacity = v; });
  bind('x', 'px', (v) => { settings.touch.x = v; });
  bind('y', 'px', (v) => { settings.touch.y = v; });
  $<HTMLInputElement>('#calm', root).onchange = (e) => { settings.calm = (e.target as HTMLInputElement).checked; done(); };
  for (const b of root.querySelectorAll<HTMLElement>('[data-quality]')) {
    b.onclick = () => {
      settings.quality = b.dataset['quality'] as Settings['quality'];
      for (const o of root.querySelectorAll('[data-quality]')) o.setAttribute('aria-pressed', String(o === b));
      done();
    };
  }
  const note = $('.note', root);
  let waiting: HTMLElement | null = null;
  const listen = (e: KeyboardEvent) => {
    if (!waiting) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const action = waiting.dataset['key'] as Action;
    if (e.code !== 'Escape') {
      const owner = keyOwner(settings.keys, e.code, action);
      if (owner || e.code === 'Enter') {
        note.textContent = owner ? `${keyLabel(e.code)} 키는 이미 "${ACTION_NAMES[owner]}"에 쓰고 있어요. 다른 키를 누르세요` : 'Enter는 컷신 건너뛰기에 쓰여요. 다른 키를 누르세요';
        note.classList.add('warn');
        return;
      }
      settings.keys[action] = e.code;
      $('kbd', waiting).textContent = keyLabel(e.code);
      done();
    }
    waiting.classList.remove('waiting');
    waiting = null;
    note.classList.remove('warn');
    note.textContent = '저장했어요';
  };
  addEventListener('keydown', listen, true);
  for (const b of root.querySelectorAll<HTMLElement>('[data-key]')) {
    b.onclick = () => {
      waiting?.classList.remove('waiting');
      waiting = b;
      b.classList.add('waiting');
      note.classList.remove('warn');
      note.textContent = `"${ACTION_NAMES[b.dataset['key'] as Action]}"에 쓸 키를 누르세요 (Esc 취소)`;
    };
  }
  const leave = () => removeEventListener('keydown', listen, true);
  $('.reset', root).onclick = () => {
    settings.keys = { ...DEFAULT_SETTINGS.keys };
    done();
    leave();
    buildSettings(settings, change, back, sounds);
  };
  $('.back', root).onclick = () => { leave(); back(); };
  $('.sounds', root).onclick = () => { leave(); sounds(); };
}

export function buildPause(actions: { resume: () => void; settings: () => void; help: () => void; quit: () => void }): void {
  const root = $('#pause');
  root.innerHTML = `<h2>일시정지</h2><button class="ink big resume">계속하기</button><button class="line help">조작법</button><button class="line settings">설정</button><button class="line quit">그만두기</button>`;
  $('.resume', root).onclick = actions.resume;
  $('.help', root).onclick = actions.help;
  $('.settings', root).onclick = actions.settings;
  $('.quit', root).onclick = actions.quit;
}

/** 남은 체력, 걸린 시간, 최대 콤보로 등급을 매긴다. 진 판은 C. */
export function gradeOf(s: BattleState, side: 0 | 1 = 0): 'S' | 'A' | 'B' | 'C' {
  if (s.winner !== side) return 'C';
  const me = s.fighters[side];
  const score = (me.hp / MAX_HP) * 60 + (s.time / MATCH_TIME) * 25 + Math.min(15, me.maxCombo);
  return score >= 62 ? 'S' : score >= 42 ? 'A' : score >= 24 ? 'B' : 'C';
}

/** 결과 화면. buttons의 첫째가 큰 버튼이다. */
export function buildResult(s: BattleState, buttons: readonly [string, () => void][], online: { side: 0 | 1; title: string; note: string; grade: boolean } | null = null): void {
  const root = $('#result');
  const side = online?.side ?? 0;
  const me = s.fighters[side];
  const bars = me.hp > HP_BAR ? '2줄 중 2줄째' : me.hp > 0 ? '마지막 줄' : '없음';
  const used = Math.round((MATCH_TIME - s.time) / 60);
  root.innerHTML = `
    <h2></h2><p class="why"></p>
    ${online?.grade === false ? '' : `<p class="grade" data-grade="${gradeOf(s, side)}">${gradeOf(s, side)}</p>`}
    <dl>
      <div><dt>남은 체력</dt><dd>${Math.round((me.hp / MAX_HP) * 100)}% <small>${bars}</small></dd></div>
      <div><dt>걸린 시간</dt><dd>${s.overtime ? '연장전' : `${Math.floor(used / 60)}분 ${used % 60}초`}</dd></div>
      <div><dt>최대 콤보</dt><dd>${me.maxCombo}타</dd></div>
    </dl>
    ${buttons.map(([text], i) => `<button class="${i ? 'line setup' : 'ink big again'}">${text}</button>`).join('')}`;
  $('h2', root).textContent = online?.title ?? (s.winner === 2 ? '무승부' : s.winner === 0 ? '승리' : '패배');
  const why = $('.why', root);
  why.textContent = online?.note ?? '';
  why.hidden = !online?.note;
  root.querySelectorAll<HTMLElement>('button').forEach((b, i) => { b.onclick = buttons[i]![1]; });
}
