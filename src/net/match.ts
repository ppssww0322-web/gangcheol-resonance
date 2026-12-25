import { type BattleState, createBattle } from '../sim/state';
import type { Peer } from './peer';
import type { Recorder } from './replay';
import { Session } from './session';

/** 상대를 기다려 주는 시간. */
export const GRACE = 10000;
/** 상대 기기가 전투를 불러올 때까지 기다리는 시간. */
const LOAD_WAIT = 25000;

export type Ending = { winner: number; why: 'fight' | 'left' | 'away' | 'lost' };
export interface Lineup { chars: readonly [string, string]; allies: readonly [readonly [string, string], readonly [string, string]] }

/** 온라인 한 판. 조작을 주고받으며 계산하고, 끊김과 자리 비움을 판정한다. */
export class Match {
  readonly session: Session;
  ending: Ending | null = null;
  private lastTick = performance.now();
  private readonly timer: number;
  private readonly began = performance.now();
  private hiddenAt = -1;
  private giveState = false;

  constructor(readonly side: 0 | 1, readonly n: number, lineup: Lineup, delay: number, private readonly peer: Peer, private readonly recorder: Recorder | null, private readonly isConnected: () => boolean) {
    this.session = new Session(side, createBattle(lineup), delay);
    this.session.onConfirm = (f, i, after) => { recorder?.add(f, i, after); if (after.phase === 'over' && after.phaseT > 150) recorder?.end(); };
    peer.begin(n);
    peer.onPacket = (p) => { if (this.session.receive(p)) this.giveState = true; };
    peer.onState = (s) => this.session.adopt(s.f, s.s);
    // 화면이 멈춰도(다른 탭, 3D 끊김) 소식은 계속 보낸다.
    this.timer = window.setInterval(() => {
      const now = performance.now();
      if (now - this.lastTick > 300) this.send(now - this.lastTick > 1000);
      this.judge();
    }, 100);
    document.addEventListener('visibilitychange', this.onHide);
  }

  private readonly onHide = () => {
    const now = performance.now();
    if (document.hidden) { this.hiddenAt = now; this.send(true); return; }
    if (this.hiddenAt >= 0 && now - this.hiddenAt >= GRACE && !this.ending && !this.settled) { this.peer.giveUp(); this.ending = { winner: 1 - this.side, why: 'away' }; }
    this.hiddenAt = -1;
    this.lastTick = now;
  };

  private get settled(): boolean { return this.session.sureState.phase === 'over'; }

  private send(away = document.hidden): void {
    this.peer.send({ p: this.session.packet(), ...(this.giveState ? { s: this.session.snapshot() } : {}), ...(away ? { away: true } : {}) });
    this.giveState = false;
  }

  /** 한 프레임. 상대를 기다려야 하면 null. */
  tick(input: number): BattleState | null {
    this.lastTick = performance.now();
    this.judge();
    const stopped = this.ending !== null && this.ending.why !== 'fight';
    const moved = !stopped && this.peer.loaded === this.n && this.session.tick(input);
    this.send();
    return moved ? this.session.state : null;
  }

  private judge(): void {
    if (this.ending) return;
    if (this.settled) { this.ending = { winner: this.session.sureState.winner, why: 'fight' }; return; }
    if (this.peer.quitAt === this.n) this.ending = { winner: this.side, why: 'left' };
    else if (this.peer.timedOut === this.n) this.ending = { winner: 1 - this.side, why: 'away' };
    else if (document.hidden) return;
    else if (this.peer.silence >= GRACE || (this.peer.loaded !== this.n && performance.now() - this.began > LOAD_WAIT)) {
      // 상대가 조용해도 내 인터넷이 끊긴 것이면 이긴 것으로 치지 않는다.
      this.ending = this.isConnected() ? { winner: this.side, why: 'left' } : { winner: 2, why: 'lost' };
      this.peer.closeMatch();
    }
  }

  /** 화면에 보여 줄 안내. */
  get notice(): string {
    if (this.ending) return '';
    if (this.peer.loaded !== this.n) return '상대를 기다리는 중';
    if (this.peer.silence > 1500) return `상대의 연결이 끊겼습니다. ${Math.max(0, Math.ceil((GRACE - this.peer.silence) / 1000))}초 기다립니다`;
    return '';
  }

  /** 이 판을 그만둔다. 상대는 바로 이긴 것으로 처리된다. */
  surrender(): void {
    if (this.ending) return;
    this.peer.giveUp();
    this.ending = { winner: 1 - this.side, why: 'left' };
    this.send();
  }

  dispose(): void {
    clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.onHide);
    this.recorder?.end();
    this.peer.onPacket = this.peer.onState = () => {};
    // 상대가 마지막 조작을 못 받았을 수 있으니 잠깐 더 보낸다.
    const last = this.session.packet();
    let left = 20;
    const n = this.n;
    const id = window.setInterval(() => { if (--left < 0 || this.peer.match !== n) return clearInterval(id); this.peer.send({ p: last }); }, 50);
    window.setTimeout(() => { if (this.peer.match === n) this.peer.match = 0; }, 1100);
  }
}
