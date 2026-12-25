import { ASSISTS } from '../data/assists';
import { AWAKEN_HP, HP_BAR, MAX_BURST, MAX_HP, MAX_KI, SUB_BAR } from '../data/battle';
import { CHARACTERS } from '../data/characters';
import { MOVES } from '../data/moves';
import type { ButtonName } from '../sim/input';
import type { BattleState } from '../sim/state';

const el = (cls: string, parent: Element, text = ''): HTMLElement => {
  const d = document.createElement('div');
  d.className = cls;
  if (text) d.textContent = text;
  parent.append(d);
  return d;
};

interface Side { root: HTMLElement; front: HTMLElement; ghost: HTMLElement; bar: HTMLElement; ki: HTMLElement; burst: HTMLElement; subs: HTMLElement[]; assists: HTMLElement[]; combo: HTMLElement; count: HTMLElement; damage: HTMLElement; lag: number; shown: number; hold: number }

/** 체력, 기력, 필살기 게이지, 시간, 콤보 숫자 표시. 내 정보는 항상 왼쪽에 둔다. */
export class Hud {
  readonly root = document.createElement('div');
  private readonly sides: [Side, Side];
  private readonly time: HTMLElement;
  private readonly banner: HTMLElement;
  private readonly ultName: HTMLElement;
  private readonly flash: HTMLElement;
  private readonly skipButton: HTMLButtonElement;
  private bannerT = 0;
  private lastTime = '';

  constructor(private readonly human: number, chars: readonly string[], allies: BattleState['allies'], portraits: readonly string[], private readonly calm: boolean, onSkip: () => void, onPause: () => void) {
    this.root.className = 'hud';
    this.sides = [this.buildSide('me', chars[human]!, allies[human as 0 | 1], portraits[human]!), this.buildSide('foe', chars[1 - human]!, allies[(1 - human) as 0 | 1], portraits[1 - human]!)];
    const middle = el('clock', this.root);
    this.time = el('time', middle, '180');
    const pause = document.createElement('button');
    pause.className = 'pause';
    pause.setAttribute('aria-label', '일시정지');
    pause.addEventListener('click', onPause);
    middle.append(pause);
    this.banner = el('banner', this.root);
    this.ultName = el('ult-name', this.root);
    this.flash = el('flash', this.root);
    this.skipButton = document.createElement('button');
    this.skipButton.className = 'skip';
    this.skipButton.textContent = '건너뛰기 (Enter)';
    this.skipButton.addEventListener('click', onSkip);
    this.root.append(this.skipButton);
  }

  private buildSide(cls: string, char: string, allies: readonly string[], portrait: string): Side {
    const root = el(`side ${cls}`, this.root);
    const face = el('face', root);
    face.style.backgroundImage = `url(${portrait})`;
    const info = el('info', root);
    el('name', info, CHARACTERS[char]!.name);
    const hp = el('hp', info);
    const back = el('hp-back', hp);
    const ghost = el('hp-ghost', hp);
    const front = el('hp-front', hp);
    const ki = el('ki-fill', el('ki', info));
    const burst = el('burst-fill', el('burst', info));
    const row = el('row', info);
    const subs = [0, 1, 2, 3].map(() => el('sub-fill', el('sub', row)));
    const assists = allies.map((id) => {
      const a = ASSISTS[id]!;
      const icon = el('assist', row, a.name);
      return el('assist-wait', icon);
    });
    const combo = el(`combo ${cls}`, this.root);
    const count = el('count', combo);
    const damage = el('damage', combo);
    return { root, front, ghost, bar: back, ki, burst, subs, assists, combo, count, damage, lag: MAX_HP, shown: 0, hold: 0 };
  }

  say(text: string, frames = 70): void {
    this.banner.textContent = text;
    this.banner.classList.remove('show');
    void this.banner.offsetWidth;
    this.banner.classList.add('show');
    this.bannerT = frames;
  }

  /** 전투 계산 한 프레임마다. */
  onStep(s: BattleState): void {
    if (this.bannerT > 0 && --this.bannerT === 0) this.banner.classList.remove('show');
    for (const e of s.events) {
      if (e.k === 'start') this.say('시작!', 42);
      if (e.k === 'overtime') this.say('연장전: 먼저 맞으면 패배', 110);
      if (e.k === 'ko') this.say(s.winner === 2 ? '동시 파괴' : '격파!', 150);
      if (e.k === 'nope' && e.id === 'ult' && e.who === this.human) this.say('싸워서 필살기 게이지를 채우세요', 60);
      if (e.k === 'break') { this.flash.className = `flash crack${this.calm ? ' calm' : ''}`; void this.flash.offsetWidth; this.flash.classList.add('go'); }
    }
    if (s.phase === 'over' && s.phaseT === 200 && s.time <= 0) this.say(s.winner === 2 ? '무승부' : '시간 종료', 120);
  }

  update(s: BattleState, dt: number, screenOf: (side: number) => { x: number; y: number }, buttons: Map<ButtonName, HTMLElement>): void {
    this.sides.forEach((ui, n) => {
      const i = n === 0 ? this.human : 1 - this.human;
      const f = s.fighters[i as 0 | 1];
      // 체력 2줄: 위에 겹친 줄이 먼저 깎이고, 다 깎이면 아래 줄이 드러난다.
      const second = f.hp > HP_BAR;
      const part = (v: number) => Math.max(0, Math.min(1, second ? (v - HP_BAR) / HP_BAR : v / HP_BAR));
      ui.lag = ui.lag < f.hp ? f.hp : f.comboHits > 0 && ui.lag - f.hp < HP_BAR ? ui.lag : Math.max(f.hp, ui.lag - dt * 16000);
      ui.front.style.transform = `scaleX(${part(f.hp)})`;
      ui.ghost.style.transform = `scaleX(${part(ui.lag)})`;
      ui.root.classList.toggle('last', !second);
      ui.root.classList.toggle('danger', f.hp * 100 <= MAX_HP * AWAKEN_HP);
      ui.root.classList.toggle('awake', f.awaken > 0);
      ui.ki.style.transform = `scaleX(${f.ki / MAX_KI})`;
      ui.ki.classList.toggle('full', f.ki >= MOVES[CHARACTERS[f.char]!.skills[0]]!.cost!);
      ui.burst.style.transform = `scaleX(${f.burst / MAX_BURST})`;
      ui.burst.parentElement!.classList.toggle('full', f.burst >= MAX_BURST);
      ui.subs.forEach((b, k) => {
        const v = Math.max(0, Math.min(1, (f.sub - k * SUB_BAR) / SUB_BAR));
        b.style.transform = `scaleY(${v})`;
        b.classList.toggle('full', v === 1);
      });
      s.allies[i as 0 | 1].forEach((id, k) => {
        const a = ASSISTS[id]!;
        const wait = (k === 0 ? f.cd1 : f.cd2) / a.cooldown;
        ui.assists[k]!.style.transform = `scaleY(${wait})`;
        ui.assists[k]!.parentElement!.classList.toggle('ready', wait === 0);
      });

      // 콤보 숫자: 맞고 있는 쪽 가까이에 띄운다.
      const hits = f.comboHits;
      if (hits >= 2 && hits !== ui.shown) {
        ui.shown = hits;
        ui.hold = 0.9;
        ui.count.textContent = String(hits);
        ui.damage.textContent = `피해 ${f.comboDamage.toLocaleString('ko-KR')}`;
        ui.combo.classList.add('show');
        ui.count.animate([{ transform: `scale(${hits % 5 === 0 ? 1.9 : 1.5})` }, { transform: 'scale(1)' }], { duration: 150, easing: 'cubic-bezier(.2,.9,.3,1)' });
      } else if (hits >= 2) ui.hold = 0.9;
      else if (ui.hold > 0) {
        ui.hold -= dt;
        if (ui.hold <= 0) { ui.combo.classList.remove('show'); ui.shown = 0; }
      }
      if (ui.hold > 0 && !s.cut) {
        const p = screenOf(i);
        const x = Math.max(0.14, Math.min(0.86, p.x + (n === 1 ? 0.12 : -0.12)));
        const y = Math.max(0.3, Math.min(0.6, p.y));
        ui.combo.style.left = `${x * 100}%`;
        ui.combo.style.top = `${y * 100}%`;
      }
    });
    const text = s.training ? '연습' : String(Math.max(0, Math.ceil(s.time / 60)));
    if (text !== this.lastTime) { this.time.textContent = this.lastTime = text; this.time.classList.toggle('hurry', !s.training && s.time < 600); }
    this.root.classList.toggle('cinema', s.cut !== null);
    const name = s.cut && s.cut.t > 96 && s.cut.t < 150 ? CHARACTERS[s.fighters[s.cut.who as 0 | 1].char]!.ultimate.name : '';
    if (this.ultName.textContent !== name) { this.ultName.textContent = name; this.ultName.style.setProperty('--n', String(Math.max(5, name.length))); this.ultName.classList.toggle('show', name !== ''); }
    this.skipButton.hidden = !(s.cut && s.skippable && s.cut.t > 20);

    const me = s.fighters[this.human as 0 | 1];
    const c = CHARACTERS[me.char]!;
    const set = (b: ButtonName, ready: boolean, hide = false) => {
      const node = buttons.get(b)!;
      node.classList.toggle('ready', ready);
      node.classList.toggle('gone', hide);
    };
    set('skill1', me.ki >= MOVES[c.skills[0]]!.cost!);
    set('skill2', me.ki >= MOVES[c.skills[1]]!.cost!);
    set('ult', me.burst >= MAX_BURST);
    buttons.get('ult')!.style.setProperty('--full', `${(me.burst / MAX_BURST) * 100}%`);
    set('sub', me.sub >= SUB_BAR);
    const canAwaken = !me.awakenUsed && me.hp * 100 <= MAX_HP * AWAKEN_HP;
    set('awaken', canAwaken, !canAwaken);
    set('assist1', me.cd1 === 0, me.cd1 > 0);
    set('assist2', me.cd2 === 0, me.cd2 > 0);
  }
}
