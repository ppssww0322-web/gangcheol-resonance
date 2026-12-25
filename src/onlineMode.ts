import type { Battle, Driver } from './battle';
import { CHARACTERS } from './data/characters';
import { EMOTES } from './data/emotes';
import { STAGE_IDS, STAGES, type StageId } from './data/stages';
import { type Ending, type Lineup, Match } from './net/match';
import { goodName, goodPick, Online, OnlineError, Room, Seat } from './net/online';
import { createBattle } from './sim/state';
import { BEHIND, Recorder } from './net/replay';
import { buildLobby, buildNetMenu, buildRoom, buildSeat, type LobbyView, type RoomView, showBubble } from './ui/onlineScreens';
import { buildResult } from './ui/screens';

/** main.ts가 빌려주는 것들. */
export interface App {
  mine: () => { c: string; a: string; b: string };
  keep: (p: { c: string; a: string; b: string }) => void;
  portraits: Record<string, string>;
  show: (id: string | null) => void;
  fade: (change: () => void) => void;
  stand: (ids: readonly string[]) => void;
  openRoom: () => void;
  paint: () => void;
  fight: (driver: Driver, watching: boolean, onEnd: () => void) => Battle;
  resume: () => void;
  hold: () => void;
  endBattle: () => void;
  goTitle: () => void;
}
export interface OnlineMode { open: () => void; menu: () => void; readonly match: Match | null; readonly room: Room | null }

const NICK = 'gangcheol.nick.v1';
const recall = (): string => { try { return localStorage.getItem(NICK) ?? ''; } catch { return ''; } };
const lineup = (chars: string): Lineup | null => {
  const c = chars.split(',');
  if (c.length !== 6 || c.some((id) => !(id in CHARACTERS))) return null;
  return { chars: [c[0]!, c[1]!], allies: [[c[2]!, c[3]!], [c[4]!, c[5]!]] };
};

export function createOnlineMode(app: App): OnlineMode {
  let net: Online | null = null;
  let room: Room | null = null;
  let seat: Seat | null = null;
  let match: Match | null = null;
  let battle: Battle | null = null;
  let lobby: LobbyView | null = null;
  let view: RoomView | null = null;
  let stopList = () => {};
  let tick = 0;
  let name = recall();
  let played = 0;
  let ready = false;
  let readyAt = 0;
  let busy = false;
  let quickTimer = 0;
  if (!goodName(name)) name = `공명기${Math.floor(1000 + Math.random() * 9000)}`;

  // ── 첫 화면 ──
  const leaveRoom = () => {
    clearInterval(tick);
    clearInterval(quickTimer);
    void room?.leave();
    seat?.leave();
    room = null;
    seat = null;
    match = null;
    battle = null;
    view = null;
  };
  const close = () => {
    stopList();
    stopList = () => {};
    const old = net;
    net = null;
    const wait = room?.leave() ?? Promise.resolve();
    leaveRoom();
    // 나갔다는 소식을 보낼 시간을 주고 접속을 끊는다.
    void Promise.race([wait, new Promise((r) => setTimeout(r, 1500))]).then(() => old?.close());
  };
  const open = (problem = '') => {
    leaveRoom();
    lobby = buildLobby(name, {
      quick: () => enter('상대를 찾는 중', () => net!.quick(name)),
      create: (open) => enter('방을 만드는 중', () => net!.create(name, open)),
      join: (code) => enter('들어가는 중', () => net!.join(code, name)),
      watch: (code) => { void act('관전석을 찾는 중', async () => { seat = await Seat.take(net!, code); goSeat(); }); },
      rename: (n) => {
        if (!goodName(n)) { lobby!.error('이름은 2~10자, 한글·영문·숫자만 쓸 수 있습니다.'); return; }
        name = n;
        try { localStorage.setItem(NICK, n); } catch { /* 이번 접속 동안만 쓴다 */ }
        lobby!.busy('');
      },
      back: () => { close(); app.goTitle(); },
    });
    app.show('online');
    if (net) { listen(); if (problem) lobby.error(problem); return; }
    lobby.list([]);
    void act('접속하는 중', async () => {
      const got = await Online.open();
      if (document.querySelector<HTMLElement>('#online')!.hidden) return got.close(); // 그새 나갔다
      net = got;
      listen();
    });
  };
  const listen = () => { stopList(); stopList = net!.watchLobby((rooms) => lobby?.list(rooms)); };
  const act = async (text: string, job: () => Promise<void>) => {
    if (busy) return;
    busy = true;
    lobby?.busy(text);
    try { await job(); lobby?.busy(''); } catch (e) {
      if (!(e instanceof OnlineError)) console.warn(e);
      lobby?.error(e instanceof OnlineError ? e.message : '문제가 생겼습니다. 잠시 뒤 다시 시도해 주세요.');
    } finally { busy = false; }
  };
  const enter = (text: string, job: () => Promise<Room>) => {
    const typed = document.querySelector<HTMLInputElement>('#nick')!.value.trim();
    if (!goodName(typed)) return lobby!.error('이름은 2~10자, 한글·영문·숫자만 쓸 수 있습니다.');
    name = typed;
    try { localStorage.setItem(NICK, name); } catch { /* 저장이 막힌 브라우저 */ }
    void act(text, async () => {
      if (!net) throw new OnlineError('아직 접속하지 못했습니다. 뒤로 갔다가 다시 들어와 주세요.');
      const got = await job();
      if (!net) { void got.leave(); return; }
      goRoom(got);
    });
  };

  // ── 방 ──
  const goRoom = (r: Room) => {
    stopList();
    stopList = () => {};
    room = r;
    played = r.data?.game?.n ?? -1;
    r.onClosed = (why) => { if (match) { room = null; return; } app.fade(() => { app.endBattle(); open(why); }); };
    r.onChange = () => { if (played < 0 && r.data) played = r.data.game?.n ?? 0; update(); };
    r.onPeer = () => { ready = false; if (r.peer) r.peer.onEmote = emote; if (!match) sendPick(); };
    r.choose({ ...app.mine(), ok: false });
    if (r.peer) r.onPeer();
    if (r.quick) hunt(r);
    showRoom();
  };
  /** 동시에 빠른 대전을 누른 두 사람이 각자 방을 만들고 기다리지 않게, 더 오래된 방으로 옮겨 간다. */
  const hunt = (r: Room) => {
    if (r.side !== 0) return;
    quickTimer = window.setInterval(() => {
      if (room !== r || r.foeHere || busy) return;
      void net?.lobby().then(async (rooms) => {
        const mine = rooms.find((l) => l.code === r.code);
        const older = rooms.filter((l) => l.quick && !l.full && l.phase === 'wait' && l.code !== r.code && mine && (l.made < mine.made || (l.made === mine.made && l.code < r.code)));
        const to = older[older.length - 1];
        if (!to || room !== r || r.foeHere || !net) return;
        const next = await net.join(to.code, name);
        if (room !== r || r.foeHere) { void next.leave(); return; }
        clearInterval(quickTimer);
        goRoom(next);
        // 옛 방을 나오면 '갑자기 끊기면 자리 비우기' 예약이 모두 취소되므로 새 방 것을 다시 맡긴다.
        void r.leave().then(() => { if (room === next) return next.arm(); }).catch(() => {});
      }).catch(() => {});
    }, 3500 + Math.random() * 1500);
  };
  const sendPick = () => room?.choose({ ...app.mine(), ok: ready });
  const showRoom = () => {
    clearInterval(tick);
    ready = false;
    app.openRoom();
    const pick = app.mine();
    view = buildRoom(pick, app.portraits, app.stand, {
      change: () => { app.keep(pick); sendPick(); },
      stage: (id) => room?.chooseStage(id),
      ready: () => { ready = !ready; readyAt = performance.now(); sendPick(); update(); },
      leave: () => app.fade(() => open()),
      emote: (id) => room?.peer?.say(id),
    });
    update();
    app.show('room');
    app.paint();
    tick = window.setInterval(update, 500);
  };
  const emote = (id: number, mine: boolean) => {
    if (battle) showBubble(battle.hud.root, EMOTES[id]!, mine ? 'me' : 'foe');
    else view?.bubble(EMOTES[id]!, mine);
  };
  const update = () => {
    const r = room;
    if (!r || match || !r.data) return;
    const d = r.data;
    const mine = d.picks?.[r.role];
    const foe = r.foePick;
    // 시작한 판이 있으면 바로 전투로 간다.
    if (d.phase === 'fight' && d.game && played >= 0 && d.game.n > played && r.peer) return startMatch(r);
    const linked = r.peer && r.peer.mode !== 'connecting' && r.peer.rtt >= 0;
    if (r.side === 0 && d.phase === 'wait' && linked && ready && mine?.ok && foe?.ok && goodPick(mine) && performance.now() - readyAt > 300) {
      const wish = d.stage as StageId | undefined;
      r.begin(wish && wish in STAGES ? wish : STAGE_IDS[Math.floor(Math.random() * STAGE_IDS.length)]!);
      return;
    }
    const ms = r.peer && r.peer.rtt >= 0 ? `${Math.max(1, Math.round(r.peer.rtt))}ms` : '';
    const status = !r.foeHere ? (r.quick ? '상대를 찾는 중' : `방 번호 ${r.code}  친구에게 알려 주세요`)
      : !linked ? '상대와 연결하는 중'
        : r.peer!.mode === 'relay' ? `중계로 연결됨 ${ms}  반응이 조금 느릴 수 있습니다`
          : `${r.quick ? '' : `방 ${r.code}  `}반응 시간 ${ms}${r.score[0] + r.score[1] ? `  전적 ${r.score[0]} 대 ${r.score[1]}` : ''}${r.viewers ? `  관전 ${r.viewers}명` : ''}`;
    view?.draw({ code: r.code, open: r.open, host: r.side === 0, mine: r.name, foe: r.foeHere ? r.foeName || '상대' : '', foeChar: r.foeHere && foe ? foe.c : null, foeReady: !!foe?.ok, ready, stage: d.stage ?? 'random', status, score: r.score, viewers: r.viewers, mode: r.peer?.mode ?? '' });
  };

  // ── 전투 ──
  const startMatch = (r: Room) => {
    const g = r.data!.game!;
    const cast = lineup(g.chars);
    played = g.n;
    if (!cast || !(g.stage in STAGES)) return;
    clearInterval(tick);
    const code = r.code;
    let fresh = true;
    const recorder = r.side === 1 ? null : new Recorder(createBattle(cast), {
      batch: (k, v) => { void net?.put({ [`watch/${code}/in/${k}`]: v }).catch(() => {}); },
      snap: (s) => { void net?.put({ ...(fresh ? { [`watch/${code}/n`]: g.n, [`watch/${code}/over`]: false, [`watch/${code}/in`]: null } : {}), [`watch/${code}/snap`]: s }).catch(() => {}); fresh = false; },
    });
    const m = new Match(r.side, g.n, cast, g.delay, r.peer!, recorder, () => net?.connected ?? false);
    r.onRevive = () => { if (match === m) { fresh = true; recorder?.again(m.session.snapshot()); } };
    match = m;
    r.setFighting(true);
    const driver: Driver = { human: r.side, initial: m.session.state, stage: g.stage, tick: (i) => m.tick(i), over: () => m.ending !== null, hurry: () => false, dispose: () => m.dispose() };
    app.fade(() => {
      if (match !== m) return;
      battle = app.fight(driver, false, () => finish(r, m));
      const line = note(battle);
      let told = 0;
      tick = window.setInterval(() => {
        if (r.peer?.mode === 'relay' && !told) told = performance.now();
        const relay = told && performance.now() - told < 5000 ? '중계 모드입니다. 반응이 조금 느릴 수 있습니다' : '';
        line.big.textContent = m.notice || relay;
        line.big.hidden = !line.big.textContent;
        line.small.textContent = r.peer && r.peer.rtt >= 0 ? `${Math.max(1, Math.round(r.peer.rtt))}ms${r.peer.mode === 'relay' ? ' 중계' : ''}` : '';
      }, 200);
    });
  };
  const note = (b: Battle) => {
    const big = document.createElement('p');
    big.className = 'net-note';
    big.setAttribute('role', 'status');
    big.hidden = true;
    const small = document.createElement('p');
    small.className = 'net-ping';
    b.hud.root.append(big, small);
    return { big, small };
  };
  const finish = (r: Room, m: Match) => {
    clearInterval(tick);
    const end = m.ending as Ending;
    if (end.winner === r.side) r.score[0]++;
    else if (end.winner === 1 - r.side) r.score[1]++;
    if (r.side === 0) void net?.put({ [`watch/${r.code}/over`]: true }).catch(() => {});
    const won = end.winner === r.side;
    const note = end.why === 'left' ? (won ? '상대가 돌아오지 않거나 대전을 그만두었습니다.' : '대전을 그만두었습니다.')
      : end.why === 'away' ? '자리를 10초 넘게 비워 패배로 처리되었습니다.'
        : end.why === 'lost' ? '내 인터넷 연결이 끊겨 승패를 정하지 않았습니다.' : `${r.foeName || '상대'}와의 대전`;
    const title = end.why === 'lost' ? '연결 끊김' : end.winner === 2 ? '무승부' : won ? '승리' : '패배';
    const again = end.why !== 'lost' && !(end.why === 'left' && won) && !!room;
    const shut = () => { app.endBattle(); match = null; battle = null; };
    const back = () => app.fade(() => {
      const gone = r.side === 0 && !again;
      shut();
      if (!room) return open('방이 닫혔습니다.');
      r.setFighting(false);
      if (gone) r.clearGuest();
      ready = false;
      sendPick();
      showRoom();
    });
    const out = () => app.fade(() => { shut(); open(); });
    const list: [string, () => void][] = again || (r.side === 0 && end.why === 'left') ? [[again ? '다시 붙기' : '방에서 기다리기', back], ['나가기', out]] : [['온라인으로', out]];
    buildResult(m.session.state, list, { side: r.side, title, note, grade: end.why === 'fight' });
    app.show('result');
  };

  // ── 관전 ──
  const goSeat = () => {
    const s = seat!;
    stopList();
    stopList = () => {};
    const leave = () => app.fade(() => { app.endBattle(); open(); });
    const wait = (text: string) => { buildSeat(text, leave); app.show('pause'); };
    s.onClosed = (why) => app.fade(() => { app.endBattle(); open(why); });
    const names = () => `${s.data?.hn ?? ''} 대 ${s.data?.gn ?? ''}`;
    let pending = false;
    const begin = () => {
      const p = s.player;
      if (!p?.state || seat !== s) return;
      pending = false;
      const stage = (s.data?.game?.stage && s.data.game.stage in STAGES ? s.data.game.stage : 'cloudcity') as StageId;
      let quiet = 0;
      const driver: Driver = {
        human: 0, initial: p.state, stage,
        tick: () => { const n = p.next(); quiet = n ? 0 : quiet + 1; return n; },
        over: () => p.state!.phase === 'over' ? p.state!.phaseT > 60 : s.over && p.dry && quiet > 120,
        hurry: () => p.ahead > BEHIND + 90,
        dispose: () => {},
      };
      app.fade(() => {
        if (seat !== s) return;
        const b = app.fight(driver, true, () => {
          clearInterval(tick);
          const w = p.state!.winner;
          const who = w === 0 ? s.data?.hn : s.data?.gn;
          const again: [string, () => void] = ['다음 판 기다리기', () => app.fade(() => { app.endBattle(); battle = null; if (pending) begin(); else wait('다음 판이 시작되면 바로 보여 드립니다.'); })];
          buildResult(p.state!, [again, ['나가기', leave]], { side: w === 1 ? 1 : 0, title: w === 2 ? '무승부' : w < 0 ? '중단' : `${who || CHARACTERS[p.state!.fighters[w as 0 | 1].char]!.name} 승리`, note: w < 0 ? '한 사람이 나가서 끝났습니다.' : names(), grade: false });
          app.show('result');
        });
        battle = b;
        const line = note(b);
        line.small.textContent = '관전 중';
        clearInterval(tick);
        tick = window.setInterval(() => {
          line.big.textContent = quiet > 30 ? '다음 장면을 받는 중' : '';
          line.big.hidden = quiet <= 30;
        }, 300);
      });
    };
    s.onGame = () => { if (battle) pending = true; else begin(); };
    wait('대전이 시작되면 바로 보여 드립니다.');
    if (s.player) begin();
  };

  const menu = () => {
    if (!battle) return;
    app.hold();
    const m = match;
    buildNetMenu({
      resume: () => { if (battle && document.querySelector<HTMLElement>('#result')!.hidden) app.resume(); },
      quit: () => { if (m) { m.surrender(); app.resume(); } else app.fade(() => { app.endBattle(); open(); }); },
      emote: m ? (id) => room?.peer?.say(id) : null,
    });
    app.show('pause');
  };
  addEventListener('pagehide', () => { if (match) match.surrender(); });
  return { open: () => open(), menu, get match() { return match; }, get room() { return room; } };
}
