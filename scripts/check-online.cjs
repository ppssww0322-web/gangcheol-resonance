// 온라인 확인: 브라우저 3개(방장, 손님, 관전)로 한 판을 끝까지 하고 세 화면의 결과를 비교한다.
//   먼저: java -jar firebase-database-emulator.jar --host 127.0.0.1 --port 9100  /  npx vite preview --port 4188
//   node scripts/check-online.cjs [direct|lag|relay|drop|blip|lobby|away]
//   direct 직접 연결, lag 왕복 200ms·유실 5%, relay 중계, drop 손님이 도중에 나감, blip 잠깐 끊겼다 돌아옴, lobby 방 찾기와 들고 나기, away 방에서 기다리다 방장이 끊겼다 돌아옴
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const mode = process.argv[2] ?? 'direct';
const live = process.env.LIVE; // 주소를 주면 시험용이 아니라 실제 Firebase로 확인한다
const shots = process.env.SHOTS; // 화면을 크게 찍는다(느림)
const ends = shots ?? process.env.ENDS; // 결과 화면만 찍는다
const ns = `t${mode}${Date.now()}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const ok = (v, name) => { if (!v) bad++; console.log(`${v ? '통과' : '실패'}  ${name}`); };
(async () => {
  if (!live) await fetch(`http://127.0.0.1:9100/.settings/rules.json?ns=${ns}`, { method: 'PUT', headers: { authorization: 'Bearer owner' }, body: readFileSync(`${__dirname}/../firebase/database.rules.json`) });
  const browser = await chromium.launch({ ...(live && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const errors = [];
  const open = async (nick, sim) => {
    const ctx = await browser.newContext({ viewport: shots ? { width: 844, height: 390 } : { width: 568, height: 320 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { if (!/localStorage/.test(e.message)) errors.push(`${nick}: ${e.message}`); });
    page.on('console', (m) => { if (/어긋|permission_denied/i.test(m.text())) errors.push(`${nick}: ${m.text()}`); });
    await page.addInitScript(([ns, nick, sim, light]) => {
      if (ns) localStorage.setItem('gangcheol.testbase', JSON.stringify({ port: 9100, ns }));
      localStorage.setItem('gangcheol.nick.v1', nick);
      if (light) localStorage.setItem('gangcheol.settings.v1', JSON.stringify({ quality: 'low', calm: true }));
      if (sim) window.__netSim = sim;
    }, [live ? '' : ns, nick, sim, !shots]);
    await page.goto(live ?? 'http://localhost:4188/');
    await page.click('#gate');
    await page.click('[data-go=online]');
    await page.waitForFunction(() => document.querySelector('#online .note')?.textContent === '', null, { timeout: 20000 });
    return page;
  };
  const close = async () => { await browser.close(); console.log(bad ? `실패 ${bad}개` : `온라인 확인(${mode}) 모두 통과`); process.exit(bad ? 1 : 0); };
  if (mode === 'away') {
    // 싸우기 전에 방장의 서버 접속이 9초 끊긴다(폰에서 다른 앱에 다녀올 때). 손님이 쫓겨나지 않고 이어서 싸울 수 있어야 한다.
    const [a, b] = await Promise.all([open('하나'), open('둘이')]);
    await a.click('#online .secret'); await a.waitForFunction(() => window.__online.room?.data);
    await b.fill('#code', await a.evaluate(() => window.__online.room.code)); await b.click('#online .enter');
    for (const p of [a, b]) await p.waitForFunction(() => /ms/.test(document.querySelector('.room-top')?.textContent), null, { timeout: 30000 });
    await a.context().setOffline(true); await wait(9000); await a.context().setOffline(false);
    const back = (p) => p.waitForFunction(() => { const r = window.__online.room; return r && r.net.connected && !(r.goneAt > 0) && r.data?.guest; }, null, { timeout: 30000 }).then(() => true, () => false);
    ok(await back(a), '방장이 방을 되살림');
    await wait(4000);
    ok((await back(b)) && (await b.evaluate(() => !document.querySelector('#room').hidden)), '손님이 방에 그대로 있음');
    for (const p of [a, b]) await p.click('#room .go');
    ok(await Promise.all([a, b].map((p) => p.waitForFunction(() => window.__online?.match?.session.at > 60, null, { timeout: 40000 }))).then(() => true, () => false), '이어서 싸울 수 있음');
    await a.keyboard.press('Escape'); await a.click('#pause .quit');
    for (const p of [a, b]) { await p.waitForSelector('#result:not([hidden])', { timeout: 15000 }); await p.click('#result button >> nth=-1'); await p.waitForSelector('#online:not([hidden])'); }
    await wait(1500);
    return close();
  }
  if (mode === 'lobby') {
    const [a, b, c] = await Promise.all([open('하나'), open('둘이'), open('셋이')]);
    const note = (p, re) => p.waitForFunction((src) => new RegExp(src).test(document.querySelector('#online .note')?.textContent), re, { timeout: 15000 }).then(() => true, () => false);
    const linked = (p) => p.waitForFunction(() => /ms/.test(document.querySelector('.room-top')?.textContent), null, { timeout: 30000 }).then(() => true, () => false);
    await a.fill('#code', '0000'); await a.click('#online .enter');
    ok(await note(a, '방이 없습니다'), '없는 번호 안내');
    await a.fill('#nick', '<b>x'); await a.click('#online .quick');
    ok(await note(a, '한글·영문·숫자'), '쓸 수 없는 이름 안내');
    await a.fill('#nick', '하나');
    await Promise.all([a.click('#online .quick'), b.click('#online .quick')]);
    ok((await linked(a)) && (await linked(b)), '동시에 빠른 대전을 눌러도 서로 만남');
    ok(await c.waitForFunction(() => /관전/.test(document.querySelector('.net-list li button')?.textContent), null, { timeout: 15000 }).then(() => true, () => false), '찬 방은 목록에서 관전으로 보임');
    if (shots) await c.screenshot({ path: `${shots}/lobby.png` });
    const code = await a.evaluate(() => window.__online.room.code);
    await c.fill('#code', code); await c.click('#online .enter');
    ok(await note(c, '두 명이 찬'), '찬 방에 들어가면 안내');
    await a.click('#room .talk-open'); await a.click('[data-emote="1"]');
    ok(await b.waitForFunction(() => /좋은 승부/.test(document.querySelector('#room .hero.foe .bubble')?.textContent), null, { timeout: 5000 }).then(() => true, () => false), '정해진 말이 상대에게 보임');
    for (const p of [a, b]) await p.click('#room .go');
    for (const p of [a, b]) await p.waitForFunction(() => window.__online?.match?.session.at > 60, null, { timeout: 40000 });
    await a.keyboard.press('Escape'); await a.click('#pause .quit');
    for (const p of [a, b]) await p.waitForSelector('#result:not([hidden])', { timeout: 15000 });
    ok((await a.textContent('#result h2')) === '패배' && (await b.textContent('#result h2')) === '승리', '기권하면 상대가 바로 이김');
    await b.click('#result button >> nth=-1'); await b.waitForSelector('#online:not([hidden])');
    await a.click('#result button >> nth=-1'); await a.waitForSelector('#online:not([hidden])');
    ok(await c.waitForFunction(() => /아직 열린 방이 없습니다/.test(document.querySelector('.net-list ul').textContent), null, { timeout: 15000 }).then(() => true, () => false), '다 나가면 목록에서 방이 사라짐');
    // 방장이 갑자기 사라지면 손님은 로비로 돌아온다
    await a.click('#online .open'); await a.waitForFunction(() => window.__online.room?.data);
    await c.waitForSelector('.net-list li button', { timeout: 15000 }); await c.click('.net-list li button');
    ok(await linked(c), '목록에서 들어가기');
    await a.context().close();
    ok(await note(c, '방이 닫혔습니다'), '방장이 사라지면 손님은 로비로');
    // 빠른 대전에서 방을 옮긴 손님이 갑자기 사라져도 자리가 비어야 한다
    await c.waitForFunction(() => /아직 열린 방이 없습니다/.test(document.querySelector('.net-list ul').textContent), null, { timeout: 15000 });
    await Promise.all([b.click('#online .quick'), c.click('#online .quick')]);
    for (const p of [b, c]) await p.waitForFunction(() => window.__online.room?.peer?.rtt >= 0, null, { timeout: 30000 });
    await wait(1500);
    const [left, stays] = (await b.evaluate(() => window.__online.room.side)) === 1 ? [b, c] : [c, b];
    await left.context().close();
    ok(await stays.waitForFunction(() => /빈자리/.test(document.querySelector('#room .hero.foe i').textContent), null, { timeout: 15000 }).then(() => true, () => false), '손님이 갑자기 사라지면 자리가 빔');
    await stays.click('#room .back'); await stays.waitForSelector('#online:not([hidden])');
    await stays.click('#online .back'); await stays.waitForSelector('#title:not([hidden])');
    ok(true, '첫 화면으로 돌아감');
    // 방장이 방을 닫은 소식이 도착하기 전(약 0.3초)에 손님이 보낸 쓰기는 거부된다. 방이 닫힐 때마다 몇 번이 정상이고, 계속 이어지면 문제다.
    const late = errors.filter((e) => /permission_denied/.test(e));
    if (late.length <= 8) for (const e of late) errors.splice(errors.indexOf(e), 1);
    ok(errors.length === 0, `오류 없음 ${[...new Set(errors)].slice(0, 5).join(' | ')}`);
    return close();
  }
  const sim = mode === 'lag' ? { delay: 85, jitter: 30, loss: 5 } : mode === 'relay' ? { rtc: false } : null;
  const host = await open('방장이', sim);
  const guest = await open('손님이', sim);
  await host.click('#online .secret');
  await host.waitForSelector('#room:not([hidden])');
  await host.waitForFunction(() => /\d{4}/.test(document.querySelector('.room-top').textContent));
  const code = (await host.textContent('.room-top')).match(/\d{4}/)[0];
  if (shots) await host.screenshot({ path: `${shots}/room_wait.png` });
  await guest.fill('#code', code);
  await guest.click('#online .enter');
  for (const p of [host, guest]) await p.waitForFunction(() => /ms/.test(document.querySelector('.room-top').textContent), null, { timeout: 30000 });
  console.log('      ', await guest.textContent('.room-top'));
  await guest.click('#room .card[data-id=yuhwa]');
  const seat = await open('구경꾼');
  await seat.fill('#code', code);
  if (mode !== 'direct') await seat.click('#online .look');
  await host.click('#room .go');
  await wait(600);
  if (shots) await guest.screenshot({ path: `${shots}/room_ready.png` });
  await guest.click('#room .go');
  for (const p of [host, guest]) await p.waitForFunction(() => window.__online?.match?.session.at > 30, null, { timeout: 40000 });
  ok(true, '두 기기에서 전투가 시작됨');
  // 두 선수가 마구 싸운다. 화면이 느린 시험 환경이라 직접 상태를 읽는다.
  const mash = (p, seed) => p.evaluate((seed) => {
    const keys = ['KeyJ', 'KeyJ', 'KeyJ', 'Space', 'KeyL', 'KeyQ', 'KeyE', 'KeyR', 'KeyF', 'KeyG', 'KeyO'];
    let n = seed;
    const fire = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
    fire('keydown', 'KeyW');
    window.__mash = setInterval(() => { n = (n * 1103515245 + 12345) & 0x7fffffff; const k = keys[(n >> 8) % keys.length]; fire('keydown', k); setTimeout(() => fire('keyup', k), 60); }, 110);
  }, seed);
  await mash(host, 7);
  await mash(guest, 99);
  await wait(4000);
  if (mode === 'direct') { await seat.click('#online .look'); }
  if (shots) { await guest.screenshot({ path: `${shots}/fight_guest.png` }); await host.keyboard.press('Escape'); await wait(400); await host.screenshot({ path: `${shots}/menu.png` }); await host.click('#pause .resume'); }
  if (mode === 'blip') {
    const at = (p) => p.evaluate(() => window.__online.match?.session.sure ?? -1);
    const moves = async (p, n = 60) => { const from = await at(p); for (let i = 0; i < 40; i++) { await wait(500); if ((await at(p)) >= from + n) return true; } return false; };
    // 손님 기기가 5초 동안 완전히 멈춘다
    const frozen = guest.evaluate(() => { const t = performance.now(); while (performance.now() - t < 5000); });
    ok(await host.waitForFunction(() => /연결이 끊겼습니다/.test(document.querySelector('.net-note')?.textContent), null, { timeout: 5000 }).then(() => true, () => false), '상대가 멈추면 기다린다는 안내');
    await frozen;
    ok((await moves(host)) && (await moves(guest)), '돌아오면 전투가 이어짐');
    // 방장의 데이터베이스 접속만 6초 끊긴다(직접 연결은 살아 있음)
    await host.context().setOffline(true); await wait(6000); await host.context().setOffline(false);
    ok((await moves(host)) && (await moves(guest)), '방장이 서버와 끊겼다 돌아와도 전투가 이어짐');
    await wait(8000);
    ok(await seat.evaluate(() => window.__battle !== null && document.querySelector('#result').hidden), '관전도 이어짐');
    const seen = await seat.evaluate(() => window.__battle?.timer ?? window.__battle?.time);
    await wait(4000);
    ok(seen !== await seat.evaluate(() => window.__battle?.timer ?? window.__battle?.time), '관전 시계가 계속 흐름');
    ok((await host.evaluate(() => window.__online.match.session.resyncs)) + (await guest.evaluate(() => window.__online.match.session.resyncs)) === 0, '결과가 어긋나지 않음');
    await guest.keyboard.press('Escape'); await guest.click('#pause .quit');
    await host.waitForSelector('#result:not([hidden])', { timeout: 15000 });
    ok((await host.textContent('#result h2')) === '승리', '그 뒤 기권도 바로 처리됨');
    // 끊긴 동안 쌓인 쓰기는 방을 되살리기 전에 도착해 몇 번 거부된다. 계속 이어지면 문제다.
    const late = errors.filter((e) => /permission_denied/.test(e));
    if (late.length <= 12) for (const e of late) errors.splice(errors.indexOf(e), 1);
  } else if (mode === 'drop') {
    await guest.context().close();
    const t = Date.now();
    await host.waitForSelector('#result:not([hidden])', { timeout: 40000 });
    ok(/승리/.test(await host.textContent('#result h2')), `손님이 사라지면 방장 승리 (${((Date.now() - t) / 1000).toFixed(1)}초 뒤)`);
    await seat.waitForSelector('#result:not([hidden])', { timeout: 40000 });
    ok(true, `관전 화면도 끝남: ${await seat.textContent('#result h2')}`);
  } else {
    // 체력을 줄여 시간을 아끼면 두 기기가 달라지므로, 규칙대로 끝까지 싸운다.
    const began = Date.now();
    const beat = setInterval(async () => { try { const v = await host.evaluate(() => { const m = window.__online.match; return `${m.session.at}프레임 확정 ${m.session.sure} 지연 ${m.session.delay} 왕복 ${Math.round(window.__online.room.peer.rtt)}ms`; }); console.log(`       ${Math.round((Date.now() - began) / 1000)}초  ${v}`); } catch { /* 화면이 넘어가는 중 */ } }, 15000);
    for (const p of [host, guest]) await p.waitForSelector('#result:not([hidden])', { timeout: 600000 });
    clearInterval(beat);
    const read = (p) => p.evaluate(() => { const s = window.__online.match.session; const e = s.sureState; return { win: e.winner, hp: e.fighters.map((f) => f.hp), resyncs: s.resyncs, rolled: s.rolled, delay: s.delay, title: document.querySelector('#result h2').textContent, mode: window.__online.room.peer.mode, rtt: Math.round(window.__online.room.peer.rtt) }; });
    const [a, b] = [await read(host), await read(guest)];
    console.log('      방장', JSON.stringify(a), '\n      손님', JSON.stringify(b));
    ok(a.win === b.win && a.hp.join() === b.hp.join(), '두 선수의 승패와 남은 체력이 같음');
    ok(a.resyncs + b.resyncs === 0, '결과가 어긋난 적 없음');
    ok(a.win === 2 ? a.title === '무승부' : (a.title === '승리') !== (b.title === '승리'), '한쪽은 승리, 한쪽은 패배로 표시');
    await seat.waitForSelector('#result:not([hidden])', { timeout: 90000 });
    const c = await seat.evaluate(() => { const s = window.__battle.state ?? window.__battle; return { win: s.winner, hp: s.fighters.map((f) => f.hp), title: document.querySelector('#result h2').textContent }; });
    console.log('      관전', JSON.stringify(c));
    ok(c.win === a.win && c.hp.join() === a.hp.join(), '관전 화면의 승패와 남은 체력도 같음');
    if (ends) { await wait(900); await guest.screenshot({ path: `${ends}/result_guest.png` }); await seat.screenshot({ path: `${ends}/result_seat.png` }); }
    if (mode === 'relay') ok(a.mode === 'relay', '중계 모드로 진행됨');
    // 같은 방에서 다시 붙는다
    for (const p of [host, guest]) { await p.evaluate(() => clearInterval(window.__mash)); await p.click('#result button >> nth=0'); await p.waitForSelector('#room:not([hidden])'); }
    await wait(1500);
    for (const p of [host, guest]) await p.click('#room .go');
    for (const p of [host, guest]) await p.waitForFunction(() => window.__online?.match?.session.at > 30, null, { timeout: 40000 });
    ok(true, '같은 방에서 두 번째 판이 시작됨');
  }
  ok(errors.length === 0, `오류 없음 ${[...new Set(errors)].slice(0, 5).join(' | ')}`);
  await browser.close();
  const left = live ? null : await (await fetch(`http://127.0.0.1:9100/.json?ns=${ns}`, { headers: { authorization: 'Bearer owner' } })).json();
  await wait(1500);
  console.log('      남은 데이터', JSON.stringify(Object.keys(left ?? {})));
  console.log(bad ? `실패 ${bad}개` : `온라인 확인(${mode}) 모두 통과`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('실패 ', e.message.slice(0, 600)); process.exit(1); });
