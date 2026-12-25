import { describe, expect, it } from 'vitest';
import { batchKey, Player, Recorder, type Snap } from '../src/net/replay';
import { MAX_GUESS, type Packet, Session } from '../src/net/session';
import { nextRandom } from '../src/sim/fixed';
import { createBattle, hashState } from '../src/sim/state';
import { randomInputs, run } from './helpers';

interface Net { delay: number; jitter: number; loss: number; seed: number; skew?: number }

/** 지연·유실이 있는 통신을 흉내 내 두 기기를 함께 돌린다. */
function play(net: Net, frames: number, each?: (t: number, a: Session, b: Session) => void) {
  const make = (side: 0 | 1) => new Session(side, createBattle({ chars: ['gangrim', 'mir'] }));
  const [a, b] = [make(0), make(1)];
  const script = randomInputs(net.seed, frames * 3);
  const mail: { at: number; to: Session; from: Session; p: Packet }[] = [];
  let seed = net.seed;
  const rnd = (n: number) => { seed = nextRandom(seed); return (seed >>> 5) % n; };
  const real: [number, number][] = [];
  a.onConfirm = (_, i) => real.push([i[0], i[1]]);
  let t = 0;
  let stalls = 0;
  for (; (a.sure < frames || b.sure < frames) && t < frames * 4; t++) {
    for (let i = mail.length - 1; i >= 0; i--) {
      const m = mail[i]!;
      if (m.at > t) continue;
      mail.splice(i, 1);
      if (m.to.receive(m.p)) { const s = m.to.snapshot(); m.from.adopt(s.f, s.s); }
    }
    for (const [i, s] of [a, b].entries()) {
      if (net.skew && i === 1 && t % net.skew === 0) continue; // 한쪽 기기가 조금 느리다
      if (!s.tick(script[t]?.[i] ?? 0)) stalls++;
      if (rnd(100) >= net.loss) mail.push({ at: t + net.delay + (net.jitter ? rnd(net.jitter) : 0), to: i ? a : b, from: s, p: JSON.parse(JSON.stringify(s.packet())) as Packet });
    }
    each?.(t, a, b);
  }
  return { a, b, t, stalls, real };
}

describe('온라인 동기화', () => {
  it.each([
    ['가까운 거리', { delay: 1, jitter: 0, loss: 0, seed: 11 }],
    ['보통 인터넷', { delay: 4, jitter: 3, loss: 2, seed: 22 }],
    ['200ms 지연과 5% 유실', { delay: 12, jitter: 4, loss: 5, seed: 33 }],
    ['심한 유실 30%', { delay: 6, jitter: 6, loss: 30, seed: 44 }],
    ['한쪽 기기가 느림', { delay: 3, jitter: 2, loss: 2, seed: 55, skew: 12 }],
  ] as [string, Net][])('%s: 양쪽 결과가 같고, 같은 조작을 한 번에 계산한 결과와도 같다', (_, net) => {
    const { a, b, t, real } = play(net, 1500);
    const n = Math.min(a.sure, b.sure);
    expect(n).toBeGreaterThanOrEqual(1500);
    expect(a.resyncs + b.resyncs).toBe(0);
    const truth = run(createBattle({ chars: ['gangrim', 'mir'] }), real.slice(0, a.sure));
    expect(hashState(a.sureState)).toBe(hashState(truth));
    // 뒤처진 쪽도 같은 프레임까지 계산하면 같은 상태여야 한다.
    expect(hashState(b.sureState)).toBe(hashState(run(createBattle({ chars: ['gangrim', 'mir'] }), real.slice(0, b.sure))) );
    // 상대를 기다리느라 전투가 심하게 느려지지 않는다.
    expect(t).toBeLessThan(1500 * 1.25);
  });

  it('예측은 정해진 프레임을 넘지 않는다', () => {
    const s = new Session(0, createBattle({ chars: ['gangrim', 'yuhwa'] }));
    let moved = 0;
    for (let i = 0; i < 100; i++) if (s.tick(1)) moved++;
    expect(moved).toBe(MAX_GUESS);
  });

  it('한쪽 상태가 어긋나면 방장 상태로 맞춘다', () => {
    const { a, b } = play({ delay: 3, jitter: 2, loss: 3, seed: 7 }, 1200, (t, _, guest) => { if (t === 400) guest.spoil((s) => { s.fighters[0].hp -= 777; }); });
    expect(b.resyncs).toBe(1);
    const n = Math.min(a.sure, b.sure);
    expect(n).toBeGreaterThanOrEqual(1200);
    expect(b.sureState.fighters[0].hp).toBe(a.sureState.fighters[0].hp);
  });

  it('이상한 묶음을 받아도 멈추거나 바뀌지 않는다', () => {
    const s = new Session(0, createBattle({ chars: ['gangrim', 'yuhwa'] }));
    s.tick(0);
    const before = hashState(s.state);
    const bad = [[1, 0, 0, [9e9, 3], 0, 0, 0, 0], [1, 0, 0, [1, 1e9], 0, 0, 0, 0], [1, 0, 50, [1, 1], 0, 0, 0, 0], ['x'], [], [1, -1, 0, 'a', 0, 0, 0, 0], [1, 0, 0, [1.5, 1], NaN, 0, 0, 0]];
    for (const p of bad) s.receive(p as unknown as Packet);
    expect(s.sure).toBe(0);
    expect(hashState(s.state)).toBe(before);
  });
});

describe('관전', () => {
  const record = (frames: number) => {
    const inputs = randomInputs(909, frames);
    const batches: [string, string][] = [];
    const snaps: Snap[] = [];
    let s = createBattle({ chars: ['narae', 'yeoul'] });
    const r = new Recorder(s, { batch: (k, v) => { if (v) batches.push([k, v]); }, snap: (v) => snaps.push(v) });
    inputs.forEach((i, f) => { s = run(s, [i]); r.add(f, i, s); });
    r.end();
    return { s, batches, snaps };
  };
  const drain = (p: Player) => { p.hurry(); while (p.next()); return p.state!; };

  it('처음부터 본 화면과 중간에 들어온 화면이 실제 대전과 같다', () => {
    const { s, batches, snaps } = record(1500);
    expect(snaps.map((v) => v.f)).toEqual([0, 600, 1200]);
    for (const snap of snaps) {
      const p = new Player();
      for (const [k, v] of batches) if (Number(k.slice(1)) * 30 >= snap.f) p.batch(k, v);
      p.snap(snap);
      expect(hashState(drain(p))).toBe(hashState(s));
    }
  });

  it('빠진 묶음이 늦게 드러나도 미리 받아 둔 전체 상태에서 이어 간다', () => {
    const { s, batches, snaps } = record(1500);
    const p = new Player();
    p.snap(snaps[0]!);
    for (const [k, v] of batches) if (k !== batchKey(5)) p.batch(k, v);
    p.snap(snaps[1]!);
    p.hurry();
    for (let i = 0; i < 2000; i++) p.next();
    expect(hashState(p.state!)).toBe(hashState(s));
  });

  it('묶음이 빠지면 다음 전체 상태에서 이어 간다', () => {
    const { s, batches, snaps } = record(1500);
    const p = new Player();
    p.snap(snaps[0]!);
    for (const [k, v] of batches) if (k !== batchKey(5)) p.batch(k, v);
    drain(p);
    for (let i = 0; i < 200; i++) p.next();
    p.snap(snaps[1]!);
    expect(hashState(drain(p))).toBe(hashState(s));
  });
});
