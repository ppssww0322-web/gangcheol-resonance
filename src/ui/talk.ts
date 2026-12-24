import type * as THREE from 'three';
import { CHARACTERS } from '../data/characters';
import type { Line } from '../data/story';
import type { StageId } from '../data/stages';
import type { ViewOptions } from '../render/battleView';
import { TalkView } from '../render/talkView';

export interface TalkScene { readonly stage: StageId; readonly cast: readonly string[]; readonly lines: readonly Line[]; /** 져서 무릎을 꿇은 기체. */ readonly fallen?: string; /** 장이 시작될 때 먼저 보여 주는 제목. */ readonly card?: { readonly small: string; readonly big: string }; /** 같은 편에서 앞서 지나간 대사('지난 대사'에 함께 나온다). */ readonly past?: readonly Line[] }
/** 장 제목이 떠 있는 시간(초). 누르면 바로 넘어간다. */
const CARD_TIME = 2.6;
/** 1초에 나타나는 글자 수. */
const SPEED = 30;
/** 쉼표나 마침표 뒤에서 말이 쉬는 시간(초). */
const REST: Readonly<Record<string, number>> = { ',': 0.16, '.': 0.3, '?': 0.32, '!': 0.24, '…': 0.4 };
const NEXT_KEYS = new Set(['Enter', 'Space', 'KeyJ', 'ArrowRight']);

/** 대화 장면의 글과 조작. 누르면 다음 대사, 건너뛰기, 지난 대사 보기. */
export class Talk {
  readonly root = document.createElement('section');
  readonly view: TalkView;
  index = -1;
  private shown = 0;
  private rest = 0;
  private ended = false;
  private card: HTMLElement | null = null;
  private cardTime = CARD_TIME;
  private readonly name: HTMLElement;
  private readonly text: HTMLElement;
  private readonly box: HTMLElement;
  private readonly log: HTMLElement;

  constructor(renderer: THREE.WebGLRenderer, private readonly scene: TalkScene, options: ViewOptions, private readonly onEnd: (skipped: boolean) => void) {
    this.view = new TalkView(renderer, scene.stage, scene.cast, options, scene.fallen ?? null);
    this.root.className = 'talk';
    this.root.innerHTML = `
      <div class="line-box"><b class="who"></b><p class="words" aria-live="polite"></p><i class="more" aria-hidden="true"></i></div>
      <div class="talk-tools"><button class="line log-open">지난 대사</button><button class="line skip-all">건너뛰기</button></div>
      <div class="log" hidden><header><h2>지난 대사</h2><button class="line log-close">닫기</button></header><div class="scroll"></div></div>`;
    const q = (s: string) => this.root.querySelector<HTMLElement>(s)!;
    this.name = q('.who');
    this.text = q('.words');
    this.box = q('.line-box');
    this.log = q('.log');
    this.root.onclick = (e) => { if (!(e.target as Element).closest('button, .log')) this.next(); };
    q('.log-open').onclick = () => this.openLog(true);
    q('.log-close').onclick = () => this.openLog(false);
    q('.skip-all').onclick = () => this.finish(true);
    addEventListener('keydown', this.onKey);
    if (scene.card) {
      this.card = document.createElement('div');
      this.card.className = 'chapter-card';
      this.card.append(Object.assign(document.createElement('i'), { textContent: scene.card.small }), Object.assign(document.createElement('b'), { textContent: scene.card.big }));
      this.root.append(this.card);
    } else this.next();
  }

  private readonly onKey = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    if (!this.log.hidden) { if (e.code === 'Escape') this.openLog(false); return; }
    if ((e.target as Element | null)?.closest?.('button') && (e.code === 'Enter' || e.code === 'Space')) return;
    if (e.code === 'Escape') this.finish(true);
    else if (NEXT_KEYS.has(e.code)) { e.preventDefault(); this.next(); }
  };

  private openLog(open: boolean): void {
    this.log.hidden = !open;
    if (!open) { (document.activeElement as HTMLElement | null)?.blur(); return; }
    const list = this.log.querySelector('.scroll')!;
    list.replaceChildren(...[...(this.scene.past ?? []), ...this.scene.lines.slice(0, this.index + 1)].map((l) => {
      const p = document.createElement('p');
      if (l.who) p.append(Object.assign(document.createElement('b'), { textContent: CHARACTERS[l.who]!.name }));
      p.append(l.text);
      return p;
    }));
    list.scrollTop = list.scrollHeight;
  }

  /** 글이 다 나오지 않았으면 한 번에 보여 주고, 다 나왔으면 다음 대사로 간다. */
  next(): void {
    if (this.ended) return;
    if (this.card) { this.card.remove(); this.card = null; }
    const now = this.scene.lines[this.index];
    if (now && this.shown < now.text.length) { this.shown = now.text.length; this.paint(); return; }
    const line = this.scene.lines[++this.index];
    if (!line) return this.finish();
    this.shown = 0;
    this.rest = 0;
    this.name.textContent = line.who ? CHARACTERS[line.who]!.name : '';
    this.box.dataset['side'] = !line.who ? 'none' : line.who === this.scene.cast[0] ? 'left' : 'right';
    this.view.say(line);
    this.paint();
  }

  private paint(): void {
    const line = this.scene.lines[this.index]!;
    const n = Math.floor(this.shown);
    // 아직 안 나온 글자도 자리를 차지하게 해서 줄이 출렁이지 않게 한다.
    const rest = document.createElement('span');
    rest.textContent = line.text.slice(n);
    this.text.replaceChildren(line.text.slice(0, n), rest);
    this.box.classList.toggle('done', n >= line.text.length);
  }

  private finish(skipped = false): void {
    if (this.ended) return;
    this.ended = true;
    this.onEnd(skipped);
  }

  frame(dt: number): void {
    if (this.card) { this.cardTime -= dt; if (this.cardTime <= 0) this.next(); return; }
    const line = this.scene.lines[this.index];
    const talking = !!line && this.shown < line.text.length;
    if (talking && this.log.hidden) {
      if (this.rest > 0) this.rest -= dt;
      else {
        const before = Math.floor(this.shown);
        // 한 번에 한 글자까지만 나아가야 쉬는 자리를 지나치지 않는다.
        this.shown = Math.min(line.text.length, before + 1, this.shown + dt * SPEED);
        if (Math.floor(this.shown) > before) this.rest = REST[line.text[before]!] ?? 0;
        this.paint();
      }
    }
    this.view.render(dt, talking && this.rest <= 0);
  }

  resize(w: number, h: number): void { this.view.resize(w, h); }
  dispose(): void {
    removeEventListener('keydown', this.onKey);
    this.view.dispose();
    this.root.remove();
  }
}
