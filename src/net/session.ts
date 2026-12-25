import { type BattleEvent, type BattleState, hashState } from '../sim/state';
import { step } from '../sim/step';
import { readState } from './check';

/**
 * 두 기기가 조작만 주고받으며 같은 전투를 계산하는 엔진. 화면과 통신 방법은 모른다.
 * - 내 조작은 delay 프레임 뒤에 반영한다(그동안 상대에게 도착할 시간을 번다).
 * - 상대 조작이 아직 안 왔으면 "직전과 같다"고 예측해 먼저 그리고, 틀렸으면 되감아 다시 계산한다(롤백).
 * - 예측이 MAX_GUESS 프레임까지 쌓이면 상대를 기다린다.
 */
export const MIN_DELAY = 3;
export const MAX_DELAY = 24;
export const MAX_GUESS = 8;
/** 양쪽 상태의 요약값을 비교하는 간격. */
export const CHECK_EVERY = 60;
/** 되감기와 상태 맞추기를 위해 지난 조작을 기억하는 길이. */
const KEEP = 900;
const INPUT_MAX = (1 << 21) - 1;

/** 조작이 담긴 통신 묶음. 짧게 줄이려고 배열로 보낸다. */
export type Packet = readonly [
  /** 보낸 쪽이 계산한 프레임. */ frame: number,
  /** 상대 조작을 여기까지(미만) 빠짐없이 받았다. */ got: number,
  /** 아래 조작이 시작되는 프레임. */ from: number,
  /** [값, 반복 횟수, 값, 반복 횟수, ...] */ inputs: readonly number[],
  /** 내가 상대보다 앞서 있는 정도. */ lead: number,
  /** 요약값을 낸 프레임. */ checkAt: number,
  /** 요약값. */ check: number,
  /** 1이면 방장에게 전체 상태를 달라는 뜻. */ need: number,
];

export const packRuns = (list: readonly number[]): number[] => {
  const out: number[] = [];
  for (const v of list) {
    if (out.length && out[out.length - 2] === v) out[out.length - 1]!++;
    else out.push(v, 1);
  }
  return out;
};
export const openRuns = (runs: readonly number[], limit = 2000): number[] => {
  const out: number[] = [];
  for (let i = 0; i + 1 < runs.length; i += 2) {
    const v = runs[i]!;
    const n = runs[i + 1]!;
    if (!isInput(v) || !Number.isInteger(n) || n < 1 || out.length + n > limit) throw new Error('잘못된 조작 기록');
    for (let k = 0; k < n; k++) out.push(v);
  }
  return out;
};
const isInput = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= INPUT_MAX;
const isFrame = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < 1e6;

const keyOf = (e: BattleEvent): string => `${e.k}|${e.who}|${e.id}|${e.by}`;

export class Session {
  /** 지금 화면에 보이는 상태. */
  state: BattleState;
  delay: number;
  /** 결과가 어긋나 맞춘 횟수. */
  resyncs = 0;
  /** 되감은 프레임 수(통계). */
  rolled = 0;
  /** 확정된 프레임을 차례로 알려 준다(관전 중계용). */
  onConfirm: ((frame: number, inputs: readonly [number, number], after: BattleState) => void) | null = null;

  /** states[f]는 f번째 프레임을 계산하기 직전의 상태. */
  private readonly states = new Map<number, BattleState>();
  private readonly local: number[] = [];
  private readonly remote: number[] = [];
  /** 실제로 계산에 쓴 상대 조작(예측 포함). */
  private readonly used: number[] = [];
  private frame = 0;
  private confirmed = 0;
  /** 상대가 내 조작을 받은 곳. */
  private peerGot = 0;
  private peerLead = 0;
  private leads: number[] = [];
  private carry = 0;
  private wait = 0;
  private sinceDelay = 0;
  private readonly seen = new Map<number, Set<string>>();
  private late: BattleEvent[] = [];
  private readonly checks = new Map<number, number>();
  private readonly peerChecks = new Map<number, number>();
  private lastCheck = 0;
  private needState = false;

  constructor(readonly side: 0 | 1, initial: BattleState, delay = MIN_DELAY) {
    this.state = initial;
    this.delay = Math.min(MAX_DELAY, Math.max(MIN_DELAY, delay));
    this.states.set(0, initial);
    for (let i = 0; i < this.delay; i++) this.local.push(0);
  }

  get at(): number { return this.frame; }
  get sure(): number { return this.confirmed; }
  /** 양쪽 조작이 모두 도착해 더는 바뀌지 않는 상태. */
  get sureState(): BattleState { return this.states.get(this.confirmed)!; }
  /** 예측으로 앞서 나간 프레임 수. */
  get guessing(): number { return Math.max(0, this.frame - this.remote.length); }

  /** 한 프레임 나아간다. 상대를 기다려야 하면 false. */
  tick(input: number): boolean {
    this.carry |= input & 0x3fff;
    if (this.guessing >= MAX_GUESS) return false;
    // 앞서 있는 쪽이 가끔 한 박자 쉬어 두 기기의 시간을 맞춘다.
    if (this.wait > 0) { this.wait--; return false; }
    this.leads.push(this.frame - this.remote.length);
    if (this.leads.length >= 30) {
      const mine = this.leads.reduce((a, b) => a + b, 0) / this.leads.length;
      this.leads = [];
      this.wait = Math.min(4, Math.max(0, Math.floor((mine - this.peerLead) / 2)));
    }
    this.tuneDelay();
    const fill = this.carry | (input & ~0x3fff);
    if (this.local.length <= this.frame + this.delay) {
      while (this.local.length <= this.frame + this.delay) this.local.push(fill);
      this.carry = 0;
    }
    this.used[this.frame] = this.remote[this.frame] ?? this.remote[this.remote.length - 1] ?? 0;
    const next = this.compute(this.frame);
    this.frame++;
    this.settle();
    this.state = this.late.length ? { ...next, events: [...this.late, ...next.events] } : next;
    this.late = [];
    return true;
  }

  /** 상대가 내 조작을 계속 늦게 받으면 반영을 늦추고, 넉넉하면 다시 당긴다. */
  private tuneDelay(): void {
    if (++this.sinceDelay < 40) return;
    if (this.peerLead > MAX_GUESS - 3 && this.delay < MAX_DELAY) { this.delay++; this.sinceDelay = 0; }
    else if (this.peerLead < 0 && this.delay > MIN_DELAY) { this.delay--; this.sinceDelay = -80; }
  }

  private compute(f: number): BattleState {
    const mine = this.local[f] ?? 0;
    const theirs = this.used[f]!;
    const next = this.side === 0 ? step(this.states.get(f)!, mine, theirs) : step(this.states.get(f)!, theirs, mine);
    this.states.set(f + 1, next);
    // 되감아 다시 계산할 때 이미 보여 준 일은 다시 알리지 않고, 새로 생긴 일만 모아 둔다.
    const known = this.seen.get(f);
    const keys = known ?? new Set<string>();
    for (const e of next.events) {
      const key = keyOf(e);
      if (known && !known.has(key)) this.late.push(e);
      keys.add(key);
    }
    this.seen.set(f, keys);
    return next;
  }

  private rewind(from: number): void {
    for (let f = from; f < this.frame; f++) {
      this.used[f] = this.remote[f] ?? this.remote[this.remote.length - 1] ?? 0;
      this.compute(f);
      this.rolled++;
    }
    this.state = { ...this.states.get(this.frame)!, events: [] };
  }

  /** 양쪽 조작이 다 모인 곳까지 확정한다. */
  private settle(): void {
    const until = Math.min(this.frame, this.remote.length);
    while (this.confirmed < until) {
      const f = this.confirmed++;
      const after = this.states.get(f + 1)!;
      if (this.confirmed % CHECK_EVERY === 0) {
        this.checks.set(this.confirmed, hashState(after));
        this.lastCheck = this.confirmed;
      }
      const mine = this.local[f] ?? 0;
      const theirs = this.remote[f]!;
      this.onConfirm?.(f, this.side === 0 ? [mine, theirs] : [theirs, mine], after);
      this.states.delete(f - 1);
      this.seen.delete(f - 1);
      if (f > KEEP) { delete this.local[f - KEEP]; delete this.remote[f - KEEP]; delete this.used[f - KEEP]; this.checks.delete(f - KEEP); this.peerChecks.delete(f - KEEP); }
    }
    this.compare();
  }

  private compare(): void {
    for (const [at, theirs] of this.peerChecks) {
      const mine = this.checks.get(at);
      if (mine === undefined) continue;
      this.peerChecks.delete(at);
      if (mine === theirs) continue;
      // 결과가 어긋났다. 방장이 옳은 것으로 보고 손님이 상태를 받아 온다.
      console.warn(`전투 결과가 ${at}프레임에서 어긋났습니다.`, mine, theirs);
      if (this.side === 1) this.needState = true;
    }
  }

  packet(): Packet {
    const from = this.peerGot;
    return [this.frame, this.remote.length, from, packRuns(this.local.slice(from)), Math.round(this.guessLead() * 10) / 10, this.lastCheck, this.checks.get(this.lastCheck) ?? 0, this.needState ? 1 : 0];
  }
  private guessLead(): number { return this.leads.length ? this.leads.reduce((a, b) => a + b, 0) / this.leads.length : this.frame - this.remote.length; }

  /** 상대가 보낸 묶음을 받는다. 순서가 바뀌거나 겹쳐도 된다. 상태를 달라는 요청이면 true. */
  receive(p: Packet): boolean {
    const [frame, got, from, runs, lead, checkAt, check, need] = p;
    if (!isFrame(frame) || !isFrame(got) || !isFrame(from) || !Array.isArray(runs) || !Number.isFinite(lead) || !isFrame(checkAt) || !Number.isInteger(check)) return false;
    let list: number[];
    try { list = openRuns(runs); } catch { return false; }
    if (got <= this.local.length) this.peerGot = Math.max(this.peerGot, got);
    this.peerLead = Math.max(-30, Math.min(30, lead));
    let wrong = -1;
    // 빠진 곳이 있으면 버린다. 상대가 받지 못한 곳부터 계속 다시 보내므로 곧 채워진다.
    // 정상이라면 상대가 이만큼 앞설 수 없다. 끝없이 쌓여 기기가 느려지지 않게 막는다.
    if (from <= this.remote.length && this.remote.length < this.frame + 600) {
      for (let i = this.remote.length - from; i < list.length; i++) {
        const f = this.remote.length;
        this.remote.push(list[i]!);
        if (wrong < 0 && f < this.frame && this.used[f] !== list[i]) wrong = f;
      }
    }
    if (wrong < 0 && this.remote.length < this.frame && this.used[this.remote.length] !== this.remote[this.remote.length - 1] && this.remote.length) wrong = this.remote.length;
    if (wrong >= 0) this.rewind(wrong);
    if (checkAt > 0 && checkAt > this.frame - KEEP) this.peerChecks.set(checkAt, check);
    this.settle();
    return need === 1 && this.side === 0;
  }

  /** 방장: 확정된 상태를 통째로 내준다. */
  snapshot(): { f: number; s: string } { return { f: this.confirmed, s: JSON.stringify(this.states.get(this.confirmed)!) }; }

  /** 손님: 방장의 상태로 바꾸고 그 뒤를 다시 계산한다. */
  adopt(f: number, s: string): boolean {
    if (!this.needState || !isFrame(f) || f > this.remote.length || f > this.frame || f < this.confirmed - 600) return false;
    const state = readState(s);
    if (!state || state.fighters[0].char !== this.state.fighters[0].char || state.fighters[1].char !== this.state.fighters[1].char) return false;
    this.states.set(f, state);
    for (let k = f; k < this.confirmed; k++) this.compute(k);
    this.confirmed = Math.max(f, this.confirmed);
    this.rewind(this.confirmed);
    this.checks.clear();
    this.peerChecks.clear();
    this.lastCheck = 0;
    this.needState = false;
    this.resyncs++;
    this.late = [];
    return true;
  }

  /** 시험용: 이 기기의 상태만 일부러 망가뜨린다. */
  spoil(change: (s: BattleState) => void): void {
    const s = structuredClone(this.states.get(this.frame)!);
    change(s);
    this.states.set(this.frame, s);
  }
}
