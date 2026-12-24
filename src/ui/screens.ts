import { CHARACTER_IDS, CHARACTERS } from '../data/characters';
import type { BattleSetup } from '../battle';
import type { BattleState } from '../sim/state';
import { HP_BAR, MATCH_TIME, MAX_HP } from '../data/battle';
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

export function buildSetup(setup: BattleSetup, portraits: Record<string, string>, start: () => void, back: () => void): void {
  const root = $('#setup');
  const pick = (side: 'mine' | 'foe', title: string) => `
    <fieldset class="pick"><legend>${title}</legend>${CHARACTER_IDS.map((id) => `
      <button class="card" data-side="${side}" data-id="${id}" aria-pressed="${setup[side] === id}">
        <img src="${portraits[id]}" alt="" /><span>${CHARACTERS[id]!.name}</span>
      </button>`).join('')}</fieldset>`;
  root.innerHTML = `
    <header><button class="line back">뒤로</button><h2>전투 준비</h2></header>
    <div class="picks">${pick('mine', '내 기체')}${pick('foe', '상대')}</div>
    <fieldset class="levels"><legend>난이도</legend>${LEVELS.map(([id, name, text]) => `
      <button class="level" data-level="${id}" aria-pressed="${setup.level === id}"><b>${name}</b><span>${text}</span></button>`).join('')}</fieldset>
    <button class="ink big go">전투 시작</button>`;
  for (const b of root.querySelectorAll<HTMLElement>('.card')) {
    b.onclick = () => {
      setup[b.dataset['side'] as 'mine' | 'foe'] = b.dataset['id']!;
      buildSetup(setup, portraits, start, back);
    };
  }
  for (const b of root.querySelectorAll<HTMLElement>('.level')) {
    b.onclick = () => {
      setup.level = b.dataset['level'] as BattleSetup['level'];
      buildSetup(setup, portraits, start, back);
    };
  }
  $('.go', root).onclick = start;
  $('.back', root).onclick = back;
}

export function buildHelp(settings: Settings, back: () => void): void {
  const k = (a: Action) => `<kbd>${keyLabel(settings.keys[a])}</kbd>`;
  const row = (keys: string, name: string, text: string) => `<tr><th>${name}</th><td>${keys}</td><td>${text}</td></tr>`;
  const root = $('#help');
  root.innerHTML = `
    <header><button class="line back">뒤로</button><h2>조작법</h2></header>
    <div class="scroll"><table>
      ${row(k('up') + k('left') + k('down') + k('right'), '이동', '상대를 자동으로 바라본다. 폰은 화면 왼쪽을 눌러 조이스틱')}
      ${row(k('melee'), '근접', '연타하면 콤보. 셋째 타부터 앞 = 밀쳐내기, 뒤 = 끌어당기기, 점프 = 띄우기')}
      ${row(k('jump'), '점프', '두 번까지. 띄운 직후 누르면 따라 올라가 공중 콤보')}
      ${row(k('dash'), '코어 대시', '기력을 써서 돌진. 콤보 중에 누르면 날아간 상대를 쫓아간다')}
      ${row(k('shot'), '원거리', '작은 탄. 대시로 뚫린다')}
      ${row(k('guard'), '가드', '정면을 막는다. 오래 막으면 깨진다. 가드한 채 근접 = 잡기')}
      ${row(k('sub'), '잔상 회피', '맞은 직후 누르면 상대 뒤로 이동. 회피 칸 1개')}
      ${row(k('charge'), '기력 충전', '누르고 있는 동안 찬다. 무방비')}
      ${row(k('skill1') + k('skill2'), '스킬', '기력 4분의 1')}
      ${row(k('ult'), '필살기', '기력 60%. 첫 타가 맞으면 컷신')}
      ${row(k('awaken'), '각성', '체력 35% 이하에서 한 번, 15초')}
      ${row(k('assist1') + k('assist2'), '지원', '철산은 띄우고, 설린은 멀리서 멈춰 세운다')}
    </table></div>`;
  $('.back', root).onclick = back;
}

export function buildSettings(settings: Settings, change: () => void, back: () => void): void {
  const root = $('#settings');
  const slider = (id: string, name: string, min: number, max: number, value: number, unit: string) =>
    `<label class="slide"><span>${name}</span><input type="range" id="${id}" min="${min}" max="${max}" step="5" value="${value}" /><output>${value}${unit}</output></label>`;
  root.innerHTML = `
    <header><button class="line back">뒤로</button><h2>설정</h2></header>
    <div class="scroll columns">
      <div>
        <h3>소리와 화면</h3>
        ${slider('volume', '음량', 0, 100, settings.volume, '%')}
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
    buildSettings(settings, change, back);
  };
  $('.back', root).onclick = () => { leave(); back(); };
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
export function gradeOf(s: BattleState): 'S' | 'A' | 'B' | 'C' {
  if (s.winner !== 0) return 'C';
  const me = s.fighters[0];
  const score = (me.hp / MAX_HP) * 60 + (s.time / MATCH_TIME) * 25 + Math.min(15, me.maxCombo);
  return score >= 62 ? 'S' : score >= 42 ? 'A' : score >= 24 ? 'B' : 'C';
}

export function buildResult(s: BattleState, again: () => void, setup: () => void): void {
  const root = $('#result');
  const me = s.fighters[0];
  const bars = me.hp > HP_BAR ? '2줄 중 2줄째' : me.hp > 0 ? '마지막 줄' : '없음';
  const used = Math.round((MATCH_TIME - s.time) / 60);
  root.innerHTML = `
    <h2>${s.winner === 2 ? '무승부' : s.winner === 0 ? '승리' : '패배'}</h2>
    <p class="grade" data-grade="${gradeOf(s)}">${gradeOf(s)}</p>
    <dl>
      <div><dt>남은 체력</dt><dd>${Math.round((me.hp / MAX_HP) * 100)}% <small>${bars}</small></dd></div>
      <div><dt>걸린 시간</dt><dd>${s.overtime ? '연장전' : `${Math.floor(used / 60)}분 ${used % 60}초`}</dd></div>
      <div><dt>최대 콤보</dt><dd>${me.maxCombo}타</dd></div>
    </dl>
    <button class="ink big again">다시 붙기</button><button class="line setup">기체 바꾸기</button>`;
  $('.again', root).onclick = again;
  $('.setup', root).onclick = setup;
}
