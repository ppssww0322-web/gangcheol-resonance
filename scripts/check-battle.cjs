// 전투 확인. 먼저 npm run build.
//   node scripts/check-battle.cjs pc      키보드로 주요 행동을 해 보고 캡처
//   node scripts/check-battle.cjs touch   폰 가로 화면에서 터치만으로 한 판 끝까지 (약 2~3분)
//   node scripts/check-battle.cjs hash    같은 입력 3,600프레임의 결과가 node와 브라우저에서 같은지
// 결과: docs/screenshots/stage5-*.png  (Playwright는 작업 환경에 미리 설치된 것을 쓴다)
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const out = path.join(root, 'docs/screenshots');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff' };
let failed = false;
const check = (ok, text) => { console.log(`${ok ? '통과' : '실패'}  ${text}`); if (!ok) failed = true; };

const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const file = path.join(dist, new URL(req.url, 'http://x').pathname.slice(1) || 'index.html');
    if (!file.startsWith(dist) || !fs.existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(0, () => resolve(server));
});

async function open(browser, server, options) {
  const page = await browser.newPage(options);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.waitForSelector('#stage[data-ready]', { state: 'attached' });
  return { page, errors, shot: (name) => page.screenshot({ path: path.join(out, `stage5-${name}.png`) }) };
}

const fighting = (page) => page.waitForFunction(() => window.__battle?.phase === 'fight', null, { timeout: 60000 });
const state = (page, f) => page.evaluate(f);

async function pc(browser, server) {
  const { page, errors, shot } = await open(browser, server, { viewport: { width: 1280, height: 800 } });
  await shot('title');
  await page.click('#gate');
  await page.click('[data-go=settings]');
  await page.click('[data-key=melee]');
  await page.keyboard.press('KeyK');
  check((await page.textContent('.note')).includes('이미'), '키 변경: 중복 키 거부');
  await page.keyboard.press('KeyM');
  check(await state(page, () => JSON.parse(localStorage.getItem('gangcheol.settings.v1')).keys.melee === 'KeyM'), '키 변경: 저장');
  await page.click('.reset');
  await shot('settings');
  await page.click('#settings .sounds');
  await page.click('[data-family=kick][data-pick="1"]');
  check(await state(page, () => JSON.parse(localStorage.getItem('gangcheol.settings.v1')).strikeSounds.kick === 1), '소리 고르기: 저장');
  await page.click('#sounds .mix');
  await shot('sounds');
  await page.click('#sounds .back');
  await page.click('#settings .back');
  await page.click('[data-go=help]');
  await shot('help');
  await page.click('#help .back');
  await page.click('[data-go=setup]');
  await page.waitForFunction(() => [...document.querySelectorAll('#setup .card[data-id] img')].every((i) => i.src), null, { timeout: 30000 });
  await page.click('[data-slot=foe]');
  await page.click('[data-id=taehwang]');
  await page.click('[data-slot=mine]');
  await shot('setup');
  await page.click('[data-slot=foe]');
  await page.click('[data-id=yuhwa]');
  await page.click('[data-slot=stage]');
  await page.waitForFunction(() => [...document.querySelectorAll('.places img')].every((i) => i.naturalWidth > 0), null, { timeout: 10000 });
  check(await page.locator('.places .card').count() === 11, '스테이지 10곳과 무작위를 고를 수 있음');
  await page.click('[data-stage=temple]');
  await shot('setup-stage');
  await page.click('[data-level=training]');
  await page.click('.go');
  await fighting(page);
  check(await state(page, () => window.__stage === 'temple'), '고른 스테이지에서 싸움');
  await page.waitForTimeout(900);
  await shot('fight');
  await page.keyboard.down('KeyU');
  await page.waitForTimeout(700);
  check(await state(page, () => window.__battle.fighters[0].st === 'charge'), '기력 충전');
  await shot('charge');
  await page.keyboard.up('KeyU');
  await page.waitForTimeout(300);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.__battle.fighters[1].comboHits > 0, null, { timeout: 8000 });
  await shot('hit');
  await page.waitForTimeout(1500);
  await page.keyboard.press('KeyR');
  await page.waitForFunction(() => window.__battle.cut?.t > 20, null, { timeout: 8000 });
  for (const t of [100, 175, 255]) {
    await page.waitForFunction((n) => window.__battle.cut?.t >= n, t, { timeout: 9000, polling: 16 });
    await shot(`ultimate-${t}`);
  }
  await page.waitForFunction(() => !window.__battle.cut, null, { timeout: 9000 });
  check(await state(page, () => window.__battle.fighters[0].maxCombo >= 5), '필살기 컷신 끝까지');
  const load = await state(page, () => window.__render);
  // 배경이 생기며 3단계의 한도 12만에서 올렸다. 가장 무거운 사원으로 잰다.
  check(load.triangles < 170000, `한 화면 삼각형 ${load.triangles}개, 그리기 ${load.calls}번`);
  await page.waitForFunction(() => window.__music === 'temple', null, { timeout: 15000 });
  await page.keyboard.press('Escape');
  await page.click('.quit');
  await page.waitForFunction(() => window.__music === 'title', null, { timeout: 15000 });
  check(true, '배경 음악: 싸울 때는 스테이지 곡, 나오면 첫 화면 곡');
  check(errors.length === 0, `PC 오류 없음 ${errors.join(' | ')}`);
}

async function touch(browser, server) {
  const { page, errors, shot } = await open(browser, server, { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
  await page.tap('#gate');
  await page.tap('[data-go=setup]');
  await page.waitForFunction(() => [...document.querySelectorAll('#setup .card[data-id] img')].every((i) => i.src), null, { timeout: 30000 });
  await shot('phone-setup');
  await page.tap('.go');
  await fighting(page);
  const cdp = await page.context().newCDPSession(page);
  const box = async (name) => { const b = await page.locator(`.tb-${name}`).boundingBox(); return b && { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  const send = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  const stick = { x: 150, y: 270, id: 1 };
  const melee = { ...(await box('melee')), id: 2 };
  await send('touchStart', [stick]);
  const tilted = { ...stick, x: 158, y: 212 };
  await send('touchMove', [tilted]);
  await page.waitForTimeout(250);
  const before = await state(page, () => window.__battle.fighters[0]);
  await send('touchStart', [tilted, melee]);
  await page.waitForTimeout(60);
  await shot('phone-fight');
  const both = await state(page, () => ({ me: window.__battle.fighters[0], on: document.querySelector('.stick').classList.contains('on') && document.querySelector('.tb-melee').classList.contains('on') }));
  check(both.on && Math.hypot(both.me.x - before.x, both.me.z - before.z) > 500, '터치: 이동하면서 동시에 공격');
  await send('touchEnd', [melee]); // 목록에 적은 손가락만 뗀다

  const at = { dash: await box('dash'), melee: await box('melee'), ult: await box('ult') };
  const begun = Date.now();
  let awakened = false;
  for (let i = 0; ; i++) {
    const s = await state(page, () => { const b = window.__battle; return b && { phase: b.phase, me: b.fighters[0], foe: b.fighters[1], cut: b.cut !== null }; });
    if (!s || s.phase === 'over' || Date.now() - begun > 260000) break;
    const gap = Math.hypot(s.me.x - s.foe.x, s.me.z - s.foe.z) / 10000;
    let name = gap > 4 ? 'dash' : 'melee';
    if (s.me.burst >= 1000 && gap < 3 && i % 6 === 0) name = 'ult';
    if (await page.locator('.tb-awaken').isVisible()) { name = 'awaken'; }
    if (s.me.awaken > 0 && !awakened) { awakened = true; await shot('phone-awaken'); }
    const spot = name === 'awaken' ? await box(name) : at[name];
    if (!spot) continue;
    const p = { ...spot, id: 3 };
    // 연타는 사람 손처럼 끊지 않고 누른다. 이 작업 환경은 화면이 느려서 한 번마다 상태를 읽으면 콤보가 끊긴다.
    for (let n = name === 'melee' ? 5 : 1; n > 0; n--) {
      await send('touchStart', [tilted, p]);
      await page.waitForTimeout(45);
      await send('touchEnd', [p]);
      await page.waitForTimeout(45);
    }
  }
  await send('touchEnd', []);
  await page.waitForSelector('#result:visible', { timeout: 20000 });
  await page.waitForTimeout(1200);
  await shot('phone-result');
  const end = await state(page, () => ({ winner: window.__battle.winner, frame: window.__battle.frame, combo: window.__battle.fighters[0].maxCombo }));
  check(end.combo >= 4, `터치로 콤보가 이어짐 (최대 ${end.combo}타)`);
  check(end.winner >= 0, `터치만으로 한 판 끝까지 (${['승리', '패배', '무승부'][end.winner]}, ${Math.round(end.frame / 60)}초, 각성 ${awakened ? '확인' : '못 봄'})`);
  await page.tap('.again');
  await fighting(page);
  check(true, '다시 붙기');
  check(errors.length === 0, `폰 오류 없음 ${errors.join(' | ')}`);
}

async function hash(browser) {
  const { createServer } = await import('vite');
  const vite = await createServer({ root, configFile: path.join(root, 'vite.config.ts'), server: { port: 0 }, logLevel: 'error' });
  await vite.listen();
  const work = ({ helpers, state: st }) => [1, 2, 3].map((seed) => {
    const inputs = helpers.randomInputs(seed, 3600);
    return st.hashState(helpers.run(st.createBattle({ chars: [['gangrim', 'eunwol', 'yeoul'][seed - 1], ['yuhwa', 'taehwang', 'noejin'][seed - 1]] }), inputs));
  });
  const local = work({ helpers: await vite.ssrLoadModule('/tests/helpers.ts'), state: await vite.ssrLoadModule('/src/sim/state.ts') });
  const page = await browser.newPage();
  await page.goto(`http://localhost:${vite.httpServer.address().port}/favicon.svg`);
  const remote = await page.evaluate(`(async () => (${work})({ helpers: await import('/tests/helpers.ts'), state: await import('/src/sim/state.ts') }))()`);
  check(JSON.stringify(local) === JSON.stringify(remote), `3,600프레임 결과 일치: node ${local} / Chromium ${remote}`);
  await vite.close();
}

(async () => {
  const mode = process.argv[2];
  const job = { pc, touch, hash }[mode];
  if (!job) { console.log('pc, touch, hash 중 하나를 적어 주세요'); process.exit(1); }
  fs.mkdirSync(out, { recursive: true });
  const server = await serve();
  const browser = await chromium.launch();
  try { await job(browser, server); } catch (e) { check(false, `중단: ${e.message.split('\n')[0]}`); } finally {
    await browser.close();
    server.close();
  }
  process.exit(failed ? 1 : 0);
})();
