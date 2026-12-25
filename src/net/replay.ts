import type { BattleState } from '../sim/state';
import { step } from '../sim/step';
import { readState } from './check';
import { openRuns, packRuns } from './session';

/** 관전 묶음 하나에 담는 프레임 수(0.5초)와 전체 상태를 남기는 간격(10초). */
export const BATCH = 30;
export const SNAP_EVERY = 600;
/** 관전자가 뒤따라가는 시간(2.5초). */
export const BEHIND = 150;

export const batchKey = (n: number): string => `b${String(n).padStart(5, '0')}`;
export interface Snap { f: number; s: string }

/** 방장이 확정된 조작을 묶어 올린다. */
export class Recorder {
  private a: number[] = [];
  private b: number[] = [];
  private n = 0;
  private done = false;
  constructor(initial: BattleState | null, private put: { batch: (key: string, value: string | null) => void; snap: (s: Snap) => void }) {
    if (initial) put.snap({ f: 0, s: JSON.stringify(initial) });
  }
  /** 다시 접속해 기록이 지워졌을 때, 지금 상태부터 다시 올린다. */
  again(s: Snap): void { this.put.snap(s); }
  add(frame: number, inputs: readonly [number, number], after: BattleState): void {
    if (this.done) return;
    this.a.push(inputs[0]);
    this.b.push(inputs[1]);
    if (this.a.length === BATCH) this.flush();
    if ((frame + 1) % SNAP_EVERY !== 0) return;
    this.put.snap({ f: frame + 1, s: JSON.stringify(after) });
    // 전체 상태보다 10초 넘게 오래된 묶음은 지워서 저장 공간과 내려받는 양을 아낀다.
    for (let n = (frame + 1 - SNAP_EVERY * 2) / BATCH; n >= 0 && n < (frame + 1 - SNAP_EVERY) / BATCH; n++) this.put.batch(batchKey(n), null);
  }
  private flush(): void {
    this.put.batch(batchKey(this.n++), JSON.stringify([packRuns(this.a), packRuns(this.b)]));
    this.a = [];
    this.b = [];
  }
  /** 전투가 끝났을 때 남은 조작을 채워서 마저 올린다. */
  end(): void {
    if (this.done) return;
    this.done = true;
    if (!this.a.length) return;
    while (this.a.length < BATCH) { this.a.push(0); this.b.push(0); }
    this.flush();
  }
}

/** 관전자가 받은 묶음으로 같은 전투를 다시 계산한다. */
export class Player {
  state: BattleState | null = null;
  private frame = 0;
  private readonly batches = new Map<number, readonly [number[], number[]]>();
  private started = false;
  private idle = 0;
  private latest: Snap | null = null;

  batch(key: string, value: unknown): void {
    const n = Number(/^b(\d{5})$/.exec(key)?.[1] ?? NaN);
    if (!Number.isInteger(n) || typeof value !== 'string') return;
    try {
      const [a, b] = JSON.parse(value) as [number[], number[]];
      const pair = [openRuns(a, BATCH), openRuns(b, BATCH)] as const;
      if (pair[0].length === BATCH && pair[1].length === BATCH) this.batches.set(n, pair);
    } catch { /* 깨진 묶음은 버린다. 다음 전체 상태에서 이어진다. */ }
  }

  /** 처음이거나, 묶음이 빠져서 이어 갈 수 없을 때만 전체 상태로 건너뛴다. */
  snap(v: Snap): void {
    if (!Number.isInteger(v?.f) || typeof v.s !== 'string') return;
    // 지금은 이어 볼 수 있어도, 나중에 묶음이 빠진 것이 드러나면 쓸 수 있게 갖고 있는다.
    this.latest = v;
    if (this.state && (v.f <= this.frame || this.idle < 180)) return;
    const state = readState(v.s);
    if (!state) return;
    this.state = state;
    this.frame = v.f;
    this.idle = 0;
    for (const n of this.batches.keys()) if ((n + 1) * BATCH <= v.f) this.batches.delete(n);
  }

  /** 받아 둔 프레임 수. */
  get ahead(): number {
    let n = Math.floor(this.frame / BATCH);
    while (this.batches.has(n)) n++;
    return Math.max(0, n * BATCH - this.frame);
  }

  /** 다음 프레임. 아직 받지 못했으면 null. 많이 밀렸으면 호출하는 쪽이 여러 번 부른다. */
  next(): BattleState | null {
    if (!this.state) return null;
    if (!this.started) { if (this.ahead < BEHIND) return null; this.started = true; }
    const n = Math.floor(this.frame / BATCH);
    const pair = this.batches.get(n);
    if (!pair) {
      if (++this.idle >= 180 && this.latest) this.snap(this.latest);
      return null;
    }
    this.idle = 0;
    const k = this.frame % BATCH;
    this.state = step(this.state, pair[0][k]!, pair[1][k]!);
    this.frame++;
    if (this.frame % BATCH === 0) this.batches.delete(n);
    return this.state;
  }
  /** 더 올 것이 없으면(대전이 끝났으면) 모자라도 바로 재생한다. */
  hurry(): void { this.started = true; }
  get dry(): boolean { return this.state !== null && this.ahead === 0; }
}
