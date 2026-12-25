/** 두 선수 사이의 통신로. 직접 연결(WebRTC)을 먼저 쓰고, 안 되면 데이터베이스로 묶어 전달한다(중계). */
export interface Relay {
  /** 내 쪽 연결 정보를 올린다. */
  putSdp(v: { n: number; s: string }): void;
  onSdp(cb: (v: { n: number; s: string }) => void): void;
  put(text: string): void;
  onText(cb: (text: string) => void): void;
}
export type LinkMode = 'connecting' | 'direct' | 'relay';

const RELAY_AFTER = 10000;
const RELAY_EVERY = 100;
const QUIET = 1500;

/** 자동 확인용 통신 흉내(지연 ms, 유실 %, 직접 연결 끄기). localhost에서만 읽는다. */
interface Sim { delay?: number; jitter?: number; loss?: number; rtc?: boolean }
const sim = (): Sim | null => (location.hostname === 'localhost' ? (window as { __netSim?: Sim }).__netSim ?? null : null);

export class Link {
  onText: (text: string) => void = () => {};
  private pc: RTCPeerConnection | null = null;
  private channel: RTCDataChannel | null = null;
  private readonly born = performance.now();
  private opened = -1;
  private heard = -1;
  private relayAt = 0;
  private waiting: string | null = null;
  private timer = 0;
  private closed = false;
  private n = 0;

  constructor(private readonly host: boolean, private readonly relay: Relay) {
    relay.onText((t) => { if (!this.closed) this.onText(t); });
    relay.onSdp((v) => { void this.signal(v).catch(() => {}); });
    if (host) void this.offer().catch(() => {});
  }

  get mode(): LinkMode {
    if (this.direct) return 'direct';
    return this.opened >= 0 || performance.now() - this.born > RELAY_AFTER ? 'relay' : 'connecting';
  }
  private get direct(): boolean {
    return this.channel?.readyState === 'open' && performance.now() - Math.max(this.opened, this.heard) < QUIET;
  }

  private build(): RTCPeerConnection {
    this.pc?.close();
    // 구글이 공개한 무료 서버에서 내 인터넷 주소만 알아낸다. 게임 내용은 지나가지 않는다.
    const pc = new RTCPeerConnection({ iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] });
    this.pc = pc;
    // 순서를 지키지 않고 다시 보내지도 않는 빠른 통로. 빠진 조작은 다음 묶음에 겹쳐 들어 있다.
    const channel = pc.createDataChannel('g', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });
    channel.onopen = () => { if (this.channel === channel) this.opened = performance.now(); };
    channel.onmessage = (e) => {
      if (this.closed || typeof e.data !== 'string') return;
      const go = () => { this.heard = performance.now(); this.onText(e.data as string); };
      const s = sim();
      if (!s) return go();
      if (Math.random() * 100 < (s.loss ?? 0)) return;
      setTimeout(go, (s.delay ?? 0) + Math.random() * (s.jitter ?? 0));
    };
    this.channel = channel;
    return pc;
  }

  /** 주소 찾기가 끝나거나 1.5초가 지나면 지금까지 찾은 것으로 보낸다. */
  private gathered(pc: RTCPeerConnection): Promise<string> {
    return new Promise((done) => {
      const finish = () => done(pc.localDescription?.sdp ?? '');
      if (pc.iceGatheringState === 'complete') return finish();
      setTimeout(finish, 1500);
      pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') finish(); });
    });
  }

  private async offer(): Promise<void> {
    if (sim()?.rtc === false || typeof RTCPeerConnection === 'undefined') return;
    const pc = this.build();
    this.n = (Date.now() % 900000) + 1;
    await pc.setLocalDescription(await pc.createOffer());
    const s = await this.gathered(pc);
    if (!this.closed && s) this.relay.putSdp({ n: this.n, s });
  }

  private async signal(v: { n: number; s: string }): Promise<void> {
    if (this.closed || typeof v?.s !== 'string' || sim()?.rtc === false || typeof RTCPeerConnection === 'undefined') return;
    if (this.host) {
      if (v.n === this.n && this.pc && !this.pc.currentRemoteDescription) await this.pc.setRemoteDescription({ type: 'answer', sdp: v.s });
      return;
    }
    if (v.n === this.n) return;
    this.n = v.n;
    const pc = this.build();
    await pc.setRemoteDescription({ type: 'offer', sdp: v.s });
    await pc.setLocalDescription(await pc.createAnswer());
    const s = await this.gathered(pc);
    if (!this.closed && s) this.relay.putSdp({ n: v.n, s });
  }

  send(text: string): void {
    if (this.closed) return;
    if (this.channel?.readyState === 'open') { try { this.channel.send(text); } catch { /* 막 끊긴 통로 */ } }
    if (this.mode !== 'relay') return;
    // 중계는 가장 최근 묶음 하나만 덮어쓴다. 못 받은 조작은 늘 다음 묶음에 다시 들어간다.
    this.waiting = text;
    if (this.timer) return;
    this.timer = window.setTimeout(() => {
      this.timer = 0;
      this.relayAt = performance.now();
      if (this.waiting !== null && !this.closed) this.relay.put(this.waiting);
      this.waiting = null;
    }, Math.max(0, this.relayAt + RELAY_EVERY - performance.now()));
  }

  close(): void {
    this.closed = true;
    clearTimeout(this.timer);
    this.pc?.close();
  }
}
