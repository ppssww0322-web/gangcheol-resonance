// 나쁜 상대 확인: 고친 게임으로 이상한 값을 보내는 손님이 들어와도 방장 화면이 멈추지 않는지 본다. 내가 만든 비공개 방만 쓴다.
//   LIVE=http://localhost:4188/ node scripts/check-hostile.cjs   (실제 Firebase를 쓴다)
const { chromium } = require('playwright');
const at = process.env.LIVE ?? 'http://localhost:4188/';
let bad = 0;
const ok = (v, name) => { if (!v) bad++; console.log(`${v ? '통과' : '실패'}  ${name}`); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch({ ...(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async (nick) => {
    const page = await (await browser.newContext({ viewport: { width: 568, height: 320 } })).newPage();
    page.bugs = [];
    page.on('pageerror', (e) => page.bugs.push(e.message));
    await page.addInitScript((n) => { localStorage.setItem('gangcheol.nick.v1', n); localStorage.setItem('gangcheol.settings.v1', JSON.stringify({ quality: 'low', calm: true })); }, nick);
    await page.goto(at);
    await page.click('#gate'); await page.click('[data-go=online]');
    await page.waitForFunction(() => document.querySelector('#online .note')?.textContent === '', null, { timeout: 20000 });
    return page;
  };
  const [host, foe] = await Promise.all([open('착한이'), open('나쁜이')]);
  await host.click('#online .secret');
  await host.waitForFunction(() => window.__online.room?.data);
  await foe.fill('#code', await host.evaluate(() => window.__online.room.code)); await foe.click('#online .enter');
  await host.waitForFunction(() => window.__online.room?.data?.picks?.guest, null, { timeout: 20000 });
  const n = host.bugs.length;
  // 없는 기체를 골랐다고 우긴다.
  await foe.evaluate(() => window.__online.room.choose({ c: 'constructor', a: 'yuhwa', b: 'bia', ok: true }));
  ok(await host.waitForFunction(() => window.__online.room?.data?.picks?.guest?.c === 'constructor', null, { timeout: 10000 }).then(() => true, () => false), '이상한 기체 이름이 방장에게 도착함');
  await wait(1500);
  ok(host.bugs.length === n, `방장 화면에 오류 없음 ${host.bugs.slice(n, n + 1)}`);
  ok(await host.evaluate(() => { document.querySelector('#room .go').click(); return document.querySelector('#room .go').textContent === '준비 취소'; }), '방장은 계속 조작할 수 있음');
  // 제대로 고르면 다시 정상으로 이어진다.
  await foe.evaluate(() => window.__online.room.choose({ c: 'mir', a: 'yuhwa', b: 'bia', ok: false }));
  ok(await host.waitForFunction(() => /미르/.test(document.querySelector('#room .hero.foe div')?.textContent), null, { timeout: 10000 }).then(() => true, () => false), '제대로 고르면 다시 보임');
  for (const p of [foe, host]) await p.click('#room .back');
  await wait(2500);
  await browser.close();
  console.log(bad ? `실패 ${bad}개` : '나쁜 상대 확인 모두 통과');
  process.exit(bad ? 1 : 0);
})();
