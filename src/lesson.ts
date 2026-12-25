import type { Sfx } from './audio/sfx';
import { M } from './data/battle';
import { LESSONS } from './data/lessons';
import { BTN, packInput } from './sim/input';
import type { BattleState } from './sim/state';
import type { Controls } from './ui/controls';
import { type Action, keyLabel, type Settings } from './ui/settings';

/** 전투 옆에서 지켜보며 상대를 움직이고 진행을 세는 쪽. */
export interface Coach {
  foe(s: BattleState): number;
  seen(prev: BattleState, next: BattleState): void;
  dispose(): void;
}

/** 다음 걸음으로 넘어가기 전에 칭찬을 보여 주는 시간(프레임). */
const PRAISE = 70;

/** 따라 하기 연습. 전투 규칙은 그대로 두고 화면 안내와 상대의 입력만 맡는다. */
export class LessonCoach implements Coach {
  readonly root = document.createElement('div');
  private at = 0;
  private counts: number[] = [0, 0];
  private praise = 0;
  private walked = 0;
  private drawn = '';

  constructor(private readonly controls: Controls, private readonly settings: Settings, private readonly sfx: Sfx, private readonly done: () => void, quit: () => void) {
    this.root.className = 'lesson';
    this.root.innerHTML = '<p class="step"></p><h3></h3><p class="say" role="status"></p><p class="goal"></p><button class="line leave">그만하기</button>';
    this.root.querySelector<HTMLElement>('.leave')!.onclick = quit;
    this.draw(false);
  }

  /** 막기를 배울 때만 다가와서 천천히 때린다. 그 밖에는 가만히 서 있다. */
  foe(s: BattleState): number {
    if (LESSONS[this.at]?.id !== 'guard' || this.praise) return 0;
    const [a, b] = s.fighters;
    const far = Math.hypot(a.x - b.x, a.z - b.z);
    if (far > 1.7 * M) return packInput(0, 0, far > 3 * M ? 2 : 1);
    return s.frame % 75 === 0 ? BTN.melee : 0;
  }

  seen(prev: BattleState, next: BattleState): void {
    if (this.praise < 0) return;
    if (next.phase !== 'fight') return this.draw(next.cut !== null);
    const now = LESSONS[this.at]!;
    if (this.praise) {
      if (!next.cut && --this.praise === 0) {
        if (++this.at === LESSONS.length) { this.at--; this.praise = -1; this.root.hidden = true; return this.done(); }
        this.counts = [0, 0];
        this.walked = 0;
      }
      return this.draw(next.cut !== null);
    }
    const [a, b] = next.fighters;
    if (now.id === 'move') {
      if (a.st === 'free' && a.y === 0) this.walked += Math.hypot(a.x - prev.fighters[0].x, a.z - prev.fighters[0].z);
      this.counts[0] = Math.floor(this.walked / M);
    }
    if (now.id === 'combo') this.counts[0] = b.comboHits;
    for (const e of next.events) {
      if (e.who !== 0) continue;
      if (now.id === 'dash' && e.k === 'dash') this.counts[e.n ? 1 : 0]!++;
      if (now.id === 'guard' && e.k === 'guard') this.counts[0]!++;
      if (now.id === 'ult' && e.k === 'cut') this.counts[0]!++;
    }
    if (now.goals.every(([, goal], i) => this.counts[i]! >= goal)) { this.praise = PRAISE; this.sfx.ui(true); }
    this.draw(next.cut !== null);
  }

  private draw(hidden: boolean): void {
    const now = LESSONS[this.at]!;
    const touch = this.controls.device === 'touch';
    const name = (a: Action) => (touch ? this.controls.buttons.get(a as never)?.textContent ?? '' : keyLabel(this.settings.keys[a]));
    const goal = now.goals.map(([label, n], i) => `${label} ${Math.min(n, this.counts[i]!)}/${n}`).join('   ');
    const key = `${this.at} ${touch} ${hidden} ${this.praise > 0} ${goal}`;
    if (key === this.drawn) return;
    this.drawn = key;
    this.root.classList.toggle('good', this.praise > 0);
    this.root.hidden = hidden;
    const put = (q: string, text: string) => { this.root.querySelector(q)!.textContent = text; };
    put('.step', `따라 하기 ${this.at + 1}/${LESSONS.length}`);
    put('h3', this.praise > 0 ? '좋아요!' : now.title);
    this.root.querySelector('.say')!.innerHTML = (touch ? now.touch : now.keys).replace(/\{(\w+)\}/g, (_, a: string) => `<kbd>${name(a as Action)}</kbd>`);
    put('.goal', goal);
    for (const [id, b] of this.controls.buttons) b.classList.toggle('teach', !this.praise && (now.buttons as readonly string[]).includes(id));
  }

  dispose(): void {
    for (const b of this.controls.buttons.values()) b.classList.remove('teach');
    this.root.remove();
  }
}
