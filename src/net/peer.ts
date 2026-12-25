import { EMOTE_WAIT, EMOTES } from '../data/emotes';
import { Link, type LinkMode, type Relay } from './link';
import type { Packet } from './session';

/** 상대와 주고받는 묶음. 짧은 이름을 쓴다. */
interface Message {
  /** 몇 번째 판인지. 방에 있으면 0. */ m: number;
  /** 보낸 시각과, 마지막으로 받은 상대 시각·그 뒤 지난 시간. */ t: number; e?: [number, number];
  p?: Packet;
  /** 어긋났을 때 방장이 주는 전체 상태. */ s?: { f: number; s: string };
  /** 마지막으로 고른 말: [번호, 몇 번째 말]. */ c?: [number, number];
  /** 자리를 비움. */ a?: 1;
  /** 이 판을 그만둠. */ q?: number;
  /** 상대가 시간 안에 돌아오지 않아 끝냄. */ z?: number;
}

/** 연결 상태, 반응 시간, 정해진 말, 나감 신호를 다룬다. */
export class Peer {
  /** 왕복 시간(ms). 아직 모르면 -1. */
  rtt = -1;
  onEmote: (id: number, mine: boolean) => void = () => {};
  onPacket: (p: Packet) => void = () => {};
  onState: (s: { f: number; s: string }) => void = () => {};
  /** 지금 하는 판. 0이면 방에서 준비 중. */
  match = 0;
  /** 상대가 그만둔 판, 상대가 나를 기다리다 끝낸 판. */
  quitAt = 0;
  timedOut = 0;
  /** 상대가 이 판을 불러왔는가. */
  loaded = 0;
  /** 상대가 있는 판(0이면 방). */
  peerMatch = 0;
  private readonly link: Link;
  private heardAt = performance.now();
  private awayAt = -1;
  private theirs: [number, number] | null = null;
  private emote: [number, number] | null = null;
  private emoteAt = -1e9;
  private heardEmote = -1;
  private quit = 0;
  private enough = 0;

  constructor(host: boolean, relay: Relay) {
    this.link = new Link(host, relay);
    this.link.onText = (t) => this.read(t);
  }

  get mode(): LinkMode { return this.link.mode; }
  /** 상대 소식이 끊기거나 자리를 비운 시간(ms). */
  get silence(): number {
    const now = performance.now();
    return Math.max(now - this.heardAt, this.awayAt < 0 ? 0 : now - this.awayAt);
  }
  begin(match: number): void { this.match = match; this.heardAt = performance.now(); this.awayAt = -1; }
  giveUp(): void { this.quit = this.match; }
  /** 상대가 돌아오지 않아 내가 판을 끝냈다고 알린다. */
  closeMatch(): void { this.enough = this.match; }

  say(id: number): void {
    const now = performance.now();
    if (now - this.emoteAt < EMOTE_WAIT || !EMOTES[id]) return;
    this.emoteAt = now;
    this.emote = [(this.emote?.[0] ?? Math.floor(Math.random() * 1000)) + 1, id];
    this.onEmote(id, true);
    this.send();
  }

  send(more: { p?: Packet; s?: { f: number; s: string }; away?: boolean } = {}): void {
    const now = performance.now();
    const m: Message = { m: this.match, t: Math.round(now) };
    if (this.theirs) m.e = [this.theirs[0], Math.round(now - this.theirs[1])];
    if (more.p) m.p = more.p;
    if (more.s) m.s = more.s;
    if (this.emote && now - this.emoteAt < 3000) m.c = this.emote;
    if (more.away) m.a = 1;
    if (this.quit) m.q = this.quit;
    if (this.enough) m.z = this.enough;
    this.link.send(JSON.stringify(m));
  }

  private read(text: string): void {
    let m: Message;
    if (text.length > 40000) return;
    try { m = JSON.parse(text) as Message; } catch { return; }
    if (typeof m !== 'object' || m === null || !Number.isFinite(m.t) || !Number.isInteger(m.m)) return;
    const now = performance.now();
    // 중계로 남아 있던 예전 묶음은 무시한다.
    if (this.theirs && m.t < this.theirs[0] - 5000) return;
    this.heardAt = now;
    if (m.a) { if (this.awayAt < 0) this.awayAt = now; } else this.awayAt = -1;
    if (!this.theirs || m.t > this.theirs[0]) this.theirs = [m.t, now];
    if (Array.isArray(m.e)) {
      const rtt = now - m.e[0] - m.e[1];
      if (rtt >= 0 && rtt < 5000) this.rtt = this.rtt < 0 ? rtt : this.rtt * 0.9 + rtt * 0.1;
    }
    if (Array.isArray(m.c) && Number.isInteger(m.c[0]) && Number.isInteger(m.c[1]) && m.c[0] !== this.heardEmote && EMOTES[m.c[1]]) { this.heardEmote = m.c[0]; this.onEmote(m.c[1], false); }
    this.peerMatch = m.m;
    if (Number.isInteger(m.q)) this.quitAt = Math.max(this.quitAt, m.q!);
    if (Number.isInteger(m.z)) this.timedOut = Math.max(this.timedOut, m.z!);
    if (!this.match || m.m !== this.match) return;
    this.loaded = m.m;
    if (Array.isArray(m.p)) this.onPacket(m.p);
    if (m.s) this.onState(m.s);
  }

  close(): void { this.link.close(); }
}
