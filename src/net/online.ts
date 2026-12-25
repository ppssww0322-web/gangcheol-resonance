import type { FirebaseApp } from 'firebase/app';
import { deleteApp, initializeApp } from 'firebase/app';
import { browserSessionPersistence, initializeAuth, signInAnonymously } from 'firebase/auth';
import { connectDatabaseEmulator, type Database, get, getDatabase, goOffline, limitToLast, onChildAdded, onDisconnect, onValue, orderByChild, orderByKey, query, ref, serverTimestamp, startAt, update } from 'firebase/database';
import type { StageId } from '../data/stages';
import { isChar } from './check';
import { FIREBASE, testBase } from './config';
import type { Relay } from './link';
import { batchKey, BATCH, Player, type Snap } from './replay';
import { Peer } from './peer';

export const VERSION = __GAME_VERSION__;
/** 방장이 살아 있다고 알리는 간격과, 목록에서 숨기는·치우는 시간. */
const BEAT = 20000;
const FRESH = 50000;
const DEAD = 62000;
/** 방이 사라졌을 때 되살아나기를 기다리는 시간. 폰이 끊겼다 돌아와 방을 되살리는 데 15초 가까이 걸리기도 한다. */
const REVIVE = 30000;

export interface Pick { c: string; a: string; b: string; ok: boolean }
export interface GameInfo { n: number; stage: StageId; chars: string; delay: number }
export interface RoomData {
  v: string; host: string; hn: string; guest?: string; gn?: string; open: boolean; quick?: boolean; phase: 'wait' | 'fight'; beat: number; made: number;
  stage?: string; game?: GameInfo; picks?: { host?: Pick; guest?: Pick }; viewers?: Record<string, string>;
}
export interface Listing { code: string; hn: string; gn?: string; phase: 'wait' | 'fight'; full: boolean; quick: boolean; made: number; v: string }
export class OnlineError extends Error {}

const NAME = /^[가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9_-][가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9 _-]{0,8}[가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9_-]$/;
export const goodName = (s: string): boolean => NAME.test(s);
export const goodPick = (p: Pick | undefined): p is Pick => !!p && [p.c, p.a, p.b].every(isChar) && p.a !== p.b && p.c !== p.a && p.c !== p.b;

/** 데이터베이스 접속. 온라인 메뉴에 있을 때만 살아 있다. */
export class Online {
  connected = false;
  private offset = 0;
  private readonly undo: (() => void)[] = [];
  private readonly wakeups = new Set<() => void>();

  private constructor(private readonly app: FirebaseApp, readonly db: Database, readonly uid: string) {
    this.undo.push(onValue(ref(db, '.info/serverTimeOffset'), (s) => { this.offset = Number(s.val()) || 0; }));
    this.undo.push(onValue(ref(db, '.info/connected'), (s) => {
      this.connected = s.val() === true;
      if (this.connected) for (const f of this.wakeups) f();
    }));
  }

  static async open(): Promise<Online> {
    const test = testBase();
    const app = initializeApp(test ? { apiKey: 'test', projectId: 'demo', databaseURL: `http://localhost:${test.port}?ns=${test.ns}` } : FIREBASE!, `net${Date.now()}`);
    try {
      let uid: string;
      const db = getDatabase(app);
      if (test) {
        uid = `test-${Math.random().toString(36).slice(2, 12)}`;
        connectDatabaseEmulator(db, '127.0.0.1', test.port, { mockUserToken: { user_id: uid, sub: uid } });
      } else {
        // 탭마다 다른 사람으로 본다. 한 컴퓨터에서 두 탭으로 시험할 수 있다.
        const auth = initializeAuth(app, { persistence: browserSessionPersistence });
        await auth.authStateReady();
        uid = (auth.currentUser ?? (await signInAnonymously(auth)).user).uid;
      }
      const net = new Online(app, db, uid);
      // 동시 접속 한도(100명)에 걸리면 연결이 끝내 열리지 않는다.
      for (let i = 0; i < 80 && !net.connected; i++) await new Promise((r) => setTimeout(r, 100));
      if (!net.connected) { net.close(); throw new OnlineError('지금은 접속자가 많거나 인터넷이 불안정합니다. 잠시 뒤 다시 시도해 주세요.'); }
      return net;
    } catch (e) {
      void deleteApp(app).catch(() => {});
      if (e instanceof OnlineError) throw e;
      console.warn('온라인 접속 실패', e);
      throw new OnlineError(/quota|too-many/.test(String((e as { code?: string }).code)) ? '지금은 접속자가 많습니다. 잠시 뒤 다시 시도해 주세요.' : '온라인에 접속하지 못했습니다. 인터넷 연결을 확인해 주세요.');
    }
  }

  get now(): number { return Date.now() + this.offset; }
  onWake(f: () => void): () => void { this.wakeups.add(f); return () => this.wakeups.delete(f); }
  put(values: Record<string, unknown>): Promise<void> { return update(ref(this.db), values); }

  close(): void {
    for (const f of this.undo) f();
    this.wakeups.clear();
    goOffline(this.db);
    void deleteApp(this.app).catch(() => {});
  }

  /** 읽기 권한이 잠깐 사라져도(방장이 다시 접속하는 동안) 되살아나는 구독. */
  listen<T>(path: string, cb: (v: T | null) => void): () => void {
    let stop = () => {};
    let timer = 0;
    let dead = false;
    const go = () => { if (!dead) stop = onValue(ref(this.db, path), (s) => cb(s.val() as T | null), () => { timer = window.setTimeout(go, 1500); }); };
    go();
    return () => { dead = true; clearTimeout(timer); stop(); };
  }

  private get listing() { return query(ref(this.db, 'lobby'), orderByChild('made'), limitToLast(40)); }
  private sift(all: Record<string, Record<string, unknown>> | null): Listing[] {
    const out: Listing[] = [];
    for (const [code, r] of Object.entries(all ?? {})) {
      const age = this.now - Number(r['beat']);
      if (age > DEAD) { void this.put({ [`rooms/${code}`]: null, [`lobby/${code}`]: null, [`links/${code}`]: null, [`watch/${code}`]: null }).catch(() => {}); continue; }
      if (age > FRESH || r['v'] !== VERSION) continue;
      out.push({ code, hn: String(r['hn']), phase: r['phase'] === 'fight' ? 'fight' : 'wait', full: r['full'] === true, quick: r['quick'] === true, made: Number(r['made']), v: String(r['v']), ...(r['gn'] ? { gn: String(r['gn']) } : {}) });
    }
    return out.sort((a, b) => b.made - a.made);
  }
  watchLobby(cb: (list: Listing[]) => void): () => void {
    let last: Record<string, Record<string, unknown>> | null = null;
    const stop = onValue(this.listing, (s) => { last = s.val(); cb(this.sift(last)); }, () => cb([]));
    // 소식이 끊긴 방은 새 소식이 없어도 목록에서 빠져야 한다.
    const timer = window.setInterval(() => cb(this.sift(last)), 10000);
    return () => { clearInterval(timer); stop(); };
  }
  async lobby(): Promise<Listing[]> { return this.sift((await get(this.listing)).val()); }

  async create(name: string, open: boolean, quick = false): Promise<Room> {
    for (let i = 0; i < 12; i++) {
      const code = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
      const room = new Room(this, code, 0, name, open, quick);
      try { await room.raise(); room.start(); return room; } catch { /* 이미 쓰는 번호 */ }
    }
    throw new OnlineError('방을 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요.');
  }

  async peek(code: string): Promise<RoomData> {
    const data = /^\d{4}$/.test(code) ? ((await get(ref(this.db, `rooms/${code}`))).val() as RoomData | null) : null;
    if (!data || this.now - data.beat > DEAD) throw new OnlineError('그 번호의 방이 없습니다.');
    if (data.v !== VERSION) throw new OnlineError('서로 게임 버전이 다릅니다. 두 사람 모두 새로고침해 주세요.');
    return data;
  }

  async join(code: string, name: string): Promise<Room> {
    const data = await this.peek(code);
    if (data.guest) throw new OnlineError('이미 두 명이 찬 방입니다. 관전은 할 수 있습니다.');
    const room = new Room(this, code, 1, name, data.open, data.quick === true);
    try { await room.raise(); } catch { throw new OnlineError('방금 다른 사람이 먼저 들어갔습니다.'); }
    room.start();
    return room;
  }

  /** 기다리는 방이 있으면 들어가고, 없으면 만들어 기다린다. */
  async quick(name: string): Promise<Room> {
    for (const r of (await this.lobby()).filter((l) => l.quick && !l.full && l.phase === 'wait').reverse()) {
      try { return await this.join(r.code, name); } catch { /* 다음 방 */ }
    }
    return this.create(name, true, true);
  }
}

/** 두 선수가 들어 있는 방. 방장은 0, 손님은 1. */
export class Room {
  data: RoomData | null = null;
  peer: Peer | null = null;
  /** 이 방에서 나와 상대가 이긴 횟수. */
  readonly score: [number, number] = [0, 0];
  onChange: () => void = () => {};
  onPeer: () => void = () => {};
  /** 방이 사라졌거나 자리를 잃었을 때. */
  onClosed: (why: string) => void = () => {};
  /** 방장이 다시 접속해 방을 되살린 뒤. 관전 기록을 이어서 올린다. */
  onRevive: () => void = () => {};
  private readonly undo: (() => void)[] = [];
  private pick: Pick | null = null;
  private closed = false;
  private goneAt = 0;
  private reviving = false;
  private tied = '';
  private fighting = false;
  private sdpUndo: (() => void)[] = [];

  constructor(readonly net: Online, readonly code: string, readonly side: 0 | 1, readonly name: string, readonly open: boolean, readonly quick: boolean) {}

  get role(): 'host' | 'guest' { return this.side === 0 ? 'host' : 'guest'; }
  get foeName(): string { return (this.side === 0 ? this.data?.gn : this.data?.hn) ?? ''; }
  get foePick(): Pick | undefined { const p = this.side === 0 ? this.data?.picks?.guest : this.data?.picks?.host; return goodPick(p) ? p : undefined; }
  get foeHere(): boolean { return this.side === 0 ? !!this.data?.guest : !!this.data; }
  get viewers(): number { return Object.keys(this.data?.viewers ?? {}).length; }
  private at(path: string): string { return `rooms/${this.code}/${path}`; }

  private lobbyRow(d: Partial<RoomData>): Record<string, unknown> {
    return { v: VERSION, hn: this.name, ...(d.gn ? { gn: d.gn } : {}), quick: this.quick, full: !!d.guest, phase: d.phase ?? 'wait', beat: serverTimestamp(), made: d.made ?? serverTimestamp() };
  }

  /** 방을 만들거나 자리에 앉는다. 다시 접속했을 때도 같은 일을 한다. */
  async raise(): Promise<void> {
    if (this.side === 1) {
      await this.net.put({ [this.at('guest')]: this.net.uid, [this.at('gn')]: this.name, ...(this.pick ? { [this.at('picks/guest')]: this.pick } : {}) });
      if (!this.fighting) await this.arm();
      return;
    }
    const old = this.data;
    const { viewers: _, ...keep } = old ?? ({} as RoomData);
    const row = { ...keep, v: VERSION, host: this.net.uid, hn: this.name, open: this.open, quick: this.quick, phase: old?.phase ?? 'wait', beat: serverTimestamp(), made: old?.made ?? serverTimestamp() };
    await this.net.put({ [`rooms/${this.code}`]: row, ...(this.open ? { [`lobby/${this.code}`]: this.lobbyRow(old ?? {}) } : {}), [`links/${this.code}`]: null, [`watch/${this.code}`]: null });
    await this.arm();
  }

  /** 접속이 끊기면 서버가 대신 치우도록 맡겨 둔다. */
  arm(): Promise<void> {
    const c = this.code;
    return onDisconnect(ref(this.net.db)).update(this.side === 0
      ? { [`rooms/${c}`]: null, [`links/${c}`]: null, [`watch/${c}`]: null, ...(this.open ? { [`lobby/${c}`]: null } : {}) }
      : { [this.at('guest')]: null, [this.at('gn')]: null, [this.at('picks/guest')]: null });
  }

  start(): void {
    this.undo.push(this.net.listen<RoomData>(`rooms/${this.code}`, (d) => this.take(d)));
    let first = true;
    this.undo.push(this.net.onWake(() => {
      if (first && this.data === null) { first = false; return; }
      first = false;
      if (this.closed) return;
      const mine = this.side === 0 ? this.gone : this.gone || this.data?.guest !== this.net.uid;
      // 끊겼다 돌아왔다. 방장은 방을 되살리고, 손님은 자리에 다시 앉는다.
      window.setTimeout(() => { if (this.side === 0 ? this.gone : mine && !this.fighting) this.revive(); else void this.arm().catch(() => {}); }, 400);
    }));
    if (this.side === 0) {
      const beat = window.setInterval(() => {
        if (this.closed || this.gone || !this.data) return;
        const d = this.data;
        void this.net.put({ [this.at('beat')]: serverTimestamp(), ...(this.open ? { [`lobby/${this.code}`]: this.lobbyRow(d) } : {}) }).catch(() => {});
      }, BEAT);
      this.undo.push(() => clearInterval(beat));
    }
    const watch = window.setInterval(() => {
      const lost = this.gone ? performance.now() - this.goneAt : 0;
      // 되살리기가 실패했거나, 서버가 끊김을 늦게 알아채 돌아온 뒤에 방을 지운 경우 다시 되살린다.
      if (this.side === 0 && lost > 2500 && this.net.connected) this.revive();
      // 방장과 직접 이어져 있으면 방장이 방을 되살리는 중이니 더 기다린다.
      const alive = this.side === 0 || (this.peer !== null && this.peer.silence < 3000);
      if (!this.fighting && lost > (alive ? REVIVE : 7000)) this.fail('방이 닫혔습니다.');
      this.peer && !this.peer.match && this.peer.send();
    }, 500);
    this.undo.push(() => clearInterval(watch));
  }

  private get gone(): boolean { return this.goneAt > 0; }
  /** 다시 접속한 뒤 방을 되살리거나(방장) 자리에 다시 앉는다(손님). */
  private revive(): void {
    if (this.reviving || this.closed) return;
    this.reviving = true;
    void this.raise().then(() => { if (this.side === 0 && !this.closed) this.onRevive(); }).catch(() => {}).finally(() => { this.reviving = false; });
  }
  private fail(why: string): void { if (!this.closed) { void this.leave(); this.onClosed(why); } }

  private take(d: RoomData | null): void {
    if (this.closed) return;
    if (!d) { if (!this.goneAt) this.goneAt = performance.now(); return; }
    this.goneAt = 0;
    const before = this.data;
    this.data = d;
    if (this.side === 1 && d.guest && d.guest !== this.net.uid) return this.fail('자리를 다른 사람이 차지했습니다.');
    if (this.side === 1 && !d.guest && before?.guest === this.net.uid && !this.fighting && this.net.connected) {
      // 방장이 내보냈거나 잠깐 끊겼다. 한 번 다시 앉아 본다.
      void this.raise().catch(() => this.fail('방에서 나왔습니다.'));
    }
    const other = this.side === 0 ? d.guest ?? '' : d.host;
    if (this.side === 1 && d.guest !== this.net.uid) { /* 아직 앉기 전 */ } else if (other !== this.tied) this.tie(other);
    if (this.side === 0 && this.open && (before?.guest !== d.guest || before?.phase !== d.phase)) void this.net.put({ [`lobby/${this.code}`]: this.lobbyRow(d) }).catch(() => {});
    this.onChange();
  }

  /** 상대가 바뀌면 새로 연결한다. */
  private tie(other: string): void {
    this.tied = other;
    if (this.fighting && !other) return;
    this.untie();
    this.score[0] = this.score[1] = 0;
    if (!other) return;
    const mine = `links/${this.code}/${this.role}`;
    const theirs = `links/${this.code}/${this.side === 0 ? 'guest' : 'host'}`;
    const relay: Relay = {
      putSdp: (v) => { void this.net.put({ [`${mine}/sdp`]: v }).catch(() => {}); },
      onSdp: (cb) => { this.sdpUndo.push(this.net.listen<{ n: number; s: string }>(`${theirs}/sdp`, (v) => { if (v) cb(v); })); },
      put: (t) => { if (t.length <= 6000 && !this.gone && !this.closed) void this.net.put({ [`${mine}/relay`]: t }).catch(() => {}); },
      onText: (cb) => { this.sdpUndo.push(this.net.listen<string>(`${theirs}/relay`, (v) => { if (typeof v === 'string') cb(v); })); },
    };
    this.peer = new Peer(this.side === 0, relay);
    this.onPeer();
  }
  private untie(): void {
    for (const f of this.sdpUndo) f();
    this.sdpUndo = [];
    this.peer?.close();
    this.peer = null;
  }

  choose(p: Pick): void {
    this.pick = p;
    void this.net.put({ [this.at(`picks/${this.role}`)]: p }).catch(() => {});
  }
  chooseStage(id: string): void { void this.net.put({ [this.at('stage')]: id }).catch(() => {}); }

  /** 방장: 둘 다 준비되면 판을 시작한다. */
  begin(stage: StageId): void {
    const { host, guest } = this.data!.picks!;
    const oneWay = this.peer!.rtt < 0 ? 4 : this.peer!.rtt / 2 / (1000 / 60);
    const game: GameInfo = { n: (this.data!.game?.n ?? 0) + 1, stage, chars: [host!.c, guest!.c, host!.a, host!.b, guest!.a, guest!.b].join(), delay: Math.max(3, Math.min(20, Math.ceil(oneWay) - 2 + (this.peer!.mode === 'relay' ? 4 : 0))) };
    void this.net.put({ [this.at('game')]: game, [this.at('phase')]: 'fight', [this.at('beat')]: serverTimestamp() }).catch(() => {});
  }

  /** 판이 도는 동안에는 잠깐 끊겨도 손님 자리를 비우지 않는다. */
  setFighting(on: boolean): void {
    this.fighting = on;
    if (this.closed) return;
    if (this.side === 1) void (on ? onDisconnect(ref(this.net.db)).cancel() : this.arm()).catch(() => {});
    else if (!on) void this.net.put({ [this.at('phase')]: 'wait', [this.at('beat')]: serverTimestamp() }).catch(() => {});
    if (!on && this.data) this.take(this.gone ? null : this.data);
  }

  /** 방장: 돌아오지 않는 손님의 자리를 비운다. */
  clearGuest(): void {
    void this.net.put({ [this.at('guest')]: null, [this.at('gn')]: null, [this.at('picks/guest')]: null }).catch(() => {});
  }

  async leave(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    for (const f of this.undo) f();
    this.peer?.send();
    this.untie();
    const c = this.code;
    await onDisconnect(ref(this.net.db)).cancel().catch(() => {});
    if (this.side === 1 && this.gone) return; // 방이 이미 없어졌다
    await this.net.put(this.side === 0
      ? { [`rooms/${c}`]: null, [`links/${c}`]: null, [`watch/${c}`]: null, ...(this.open ? { [`lobby/${c}`]: null } : {}) }
      : { [this.at('guest')]: null, [this.at('gn')]: null, [this.at('picks/guest')]: null }).catch(() => {});
  }
}

/** 관전석. 방장이 올린 기록을 2~3초 늦게 다시 계산한다. */
export class Seat {
  data: RoomData | null = null;
  player: Player | null = null;
  over = false;
  onChange: () => void = () => {};
  /** 새 판의 첫 상태를 받았을 때. */
  onGame: () => void = () => {};
  onClosed: (why: string) => void = () => {};
  private readonly undo: (() => void)[] = [];
  private stopIn = () => {};
  private goneAt = 0;
  private closed = false;
  private turn = 0;
  private n = 0;

  private constructor(private readonly net: Online, readonly code: string, private readonly seat: string) {}

  static async take(net: Online, code: string): Promise<Seat> {
    const data = await net.peek(code);
    for (let i = 0; i < 8; i++) {
      if (data.viewers?.[`s${i}`]) continue;
      const path = `rooms/${code}/viewers/s${i}`;
      try { await net.put({ [path]: net.uid }); } catch { continue; }
      await onDisconnect(ref(net.db)).update({ [path]: null });
      const seat = new Seat(net, code, path);
      seat.start();
      return seat;
    }
    throw new OnlineError('관전석이 찼습니다(최대 8명).');
  }

  private start(): void {
    this.undo.push(this.net.listen<RoomData>(`rooms/${this.code}`, (d) => {
      if (!d) { if (!this.goneAt) this.goneAt = performance.now(); return; }
      this.goneAt = 0;
      this.data = d;
      this.onChange();
    }));
    this.undo.push(this.net.listen<number>(`watch/${this.code}/n`, (n) => { if (n) void this.open(n); }));
    this.undo.push(this.net.listen<boolean>(`watch/${this.code}/over`, (v) => { this.over = v === true; if (this.over) this.player?.hurry(); }));
    const timer = window.setInterval(() => { if (this.goneAt && performance.now() - this.goneAt > (this.player && !this.over ? REVIVE : 12000)) { this.leave(); this.onClosed('방이 닫혔습니다.'); } }, 1000);
    this.undo.push(() => clearInterval(timer));
  }

  private async open(n: number): Promise<void> {
    // 방장이 끊겼다 돌아와 같은 판을 다시 올린 것이면 보던 화면을 그대로 이어 간다.
    if (n === this.n && this.player) return;
    this.n = n;
    const turn = ++this.turn;
    this.stopIn();
    this.stopIn = () => {};
    const snap = (await get(ref(this.net.db, `watch/${this.code}/snap`)).catch(() => null))?.val() as Snap | null;
    if (!snap || this.closed || turn !== this.turn) return;
    const player = new Player();
    player.snap(snap);
    if (this.over) player.hurry();
    this.player = player;
    const from = query(ref(this.net.db, `watch/${this.code}/in`), orderByKey(), startAt(batchKey(Math.floor(snap.f / BATCH))));
    const stopBatches = onChildAdded(from, (s) => player.batch(s.key!, s.val()), () => {});
    const stopSnap = this.net.listen<Snap>(`watch/${this.code}/snap`, (v) => { if (v) player.snap(v); });
    this.stopIn = () => { stopBatches(); stopSnap(); };
    this.onGame();
  }

  leave(): void {
    if (this.closed) return;
    this.closed = true;
    this.stopIn();
    for (const f of this.undo) f();
    void onDisconnect(ref(this.net.db)).cancel().catch(() => {});
    void this.net.put({ [this.seat]: null }).catch(() => {});
  }
}
