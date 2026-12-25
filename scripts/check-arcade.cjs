// 아케이드 확인. 먼저 npm run build, 그다음 npx vite preview --port 4188
//   node scripts/check-arcade.cjs <주소> gangrim,yuhwa   고른 기체로 시작 장면 → 8전 → 엔딩까지 화면을 눌러 진행
// 전투는 시간을 앞당겨 끝낸다(싸움 자체는 tests와 check-battle.cjs가 확인한다). 첫 기체는 대사를 모두 넘겨 보고,
// 지고 이어하기, 새로고침 뒤 이어서 하기도 해 본다. 나머지 기체는 대화를 건너뛴다.
const path = require('node:path');
const { chromium } = require('playwright');
/** 기체의 맷집(src/data/balance.ts). */
const armor = (id) => Number(new RegExp(`${id}: (\\d+)`).exec(require('fs').readFileSync(require('path').join(__dirname, '../src/data/balance.ts'), 'utf8'))[1]);
const [url, list] = process.argv.slice(2);
let failed = false;
const check = (ok, text) => { console.log(`${ok ? '통과' : '실패'}  ${text}`); if (!ok) failed = true; };

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(() => { if (!localStorage.getItem('gangcheol.settings.v1')) localStorage.setItem('gangcheol.settings.v1', JSON.stringify({ quality: 'low', music: 0 })); });
  const until = (f, arg) => page.waitForFunction(f, arg, { timeout: 25000, polling: 30 });
  /** 대화를 끝까지 본다. all이면 한 줄씩, 아니면 건너뛴다. 본 줄 수를 돌려준다. */
  const talk = async (all) => {
    await until(() => window.__talk && !document.querySelector('#fade').classList.contains('on'));
    const first = await page.evaluate(() => document.querySelector('.talk').dataset.n = String(Math.random()));
    let rows = 1;
    if (all) for (;;) {
      const at = await page.evaluate((n) => (document.querySelector('.talk')?.dataset.n === n && !document.querySelector('#fade').classList.contains('on') ? window.__talk.index : -1), first);
      if (at < 0) break;
      rows = at + 1;
      await page.keyboard.press('Enter');
      await page.waitForTimeout(25);
    } else await page.keyboard.press('Escape');
    await until((n) => document.querySelector('.talk')?.dataset.n !== n, first);
    return rows;
  };
  const battle = async (win) => {
    await until(() => window.__battle && !document.querySelector('#fade').classList.contains('on'));
    const info = await page.evaluate(() => ({ chars: window.__battle.fighters.map((f) => f.char), tough: window.__battle.fighters[1].tough, stage: window.__stage }));
    await page.evaluate(() => { window.__battle.phaseT = 1; });
    await until(() => window.__battle.phase === 'fight');
    await page.evaluate((w) => { const b = window.__battle; b.fighters[w ? 1 : 0].hp = 500; b.time = 1; }, win);
    await until(() => window.__battle.phase === 'over');
    await page.evaluate(() => { window.__battle.phaseT = 1; });
    await page.waitForSelector('#result:visible');
    return info;
  };

  for (const [n, id] of list.split(',').entries()) {
    const slow = n === 0;
    try {
      await page.goto(url);
      await page.click('#gate');
      await page.click('[data-go=arcade]');
      await page.click(`#arcade [data-id=${id}]`);
      await page.click('#arcade .go');
      const seen = [await talk(slow)];
      const met = [];
      for (let i = 0; i < 8; i++) {
        await page.waitForSelector('#ladder:visible');
        if (slow && i === 2) {
          await page.reload();
          await page.click('#gate');
          await page.click('[data-go=arcade]');
          check((await page.textContent('#arcade .resume')).includes('3전'), `${id}: 새로고침해도 3전부터 이어서 함`);
          await page.click('#arcade .resume');
        }
        await page.click('#ladder .go');
        seen.push(await talk(slow));
        if (slow && i === 1) {
          await battle(false);
          check((await page.textContent('#result .again')) === '이어하기' && (await page.evaluate(() => window.__arcade.at)) === 1, `${id}: 지면 같은 상대와 이어하기`);
          await page.click('#result .again');
          await until(() => window.__battle && window.__battle.phase === 'intro');
        }
        met.push(await battle(true));
        await page.click('#result .again');
        if (i === 5 || i === 7) seen.push(await talk(slow));
      }
      seen.push(await talk(slow)); // 엔딩
      await page.waitForSelector('#finale:visible');
      const foes = met.map((m) => m.chars[1]);
      const boss = met[7].tough;
      check(new Set(foes).size === 8 && !foes.includes(id) && met.every((m) => m.chars[0] === id) && boss === (foes[7] === 'taehwang' ? Math.trunc(armor('taehwang') * 1.1) : armor(foes[7])) && met.slice(0, 7).every((m) => m.tough === armor(m.chars[1])), `${id}: 8전과 엔딩까지 (${foes.join(' ')})${slow ? ` 대사 ${seen.join('+')}줄` : ''}`);
      await page.click('#finale .again');
      check(await page.locator(`#arcade [data-id=${id}] em`).count() === 1 && await page.locator('#arcade .resume').count() === 0, `${id}: 엔딩 본 기록`);
    } catch (e) {
      await page.screenshot({ path: path.join(process.env.TMPDIR ?? '/tmp', `arcade-${id}.png`) });
      check(false, `${id}: 중단 ${e.message.split('\n')[0]}`);
    }
  }
  check(errors.length === 0, `오류 없음 ${[...new Set(errors)].join(' | ')}`);
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
