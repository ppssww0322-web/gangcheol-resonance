// 스토리 확인. 먼저 npm run build, 그다음 npx vite preview --port 4188
//   node scripts/check-story.cjs <주소> 1-15   그 편들을 차례로 화면을 눌러 진행(나눠서 동시에 돌려도 된다)
// 대사는 모두 한 줄씩 넘겨 본다. 전투는 시간을 앞당겨 끝낸다(싸움 자체는 tests와 check-battle.cjs가 확인한다).
// 첫 편에서는 건너뛰기, 지고 쉬움으로 도전, 새로고침 뒤 이어 보기도 해 본다.
const path = require('node:path');
const { chromium } = require('playwright');
const [url, range] = process.argv.slice(2);
const [from, to] = range.split('-').map(Number);
let failed = false;
const check = (ok, text) => { console.log(`${ok ? '통과' : '실패'}  ${text}`); if (!ok) failed = true; };

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript((done) => {
    if (localStorage.getItem('gangcheol.settings.v1')) return;
    localStorage.setItem('gangcheol.settings.v1', JSON.stringify({ quality: 'low', music: 0 }));
    localStorage.setItem('gangcheol.story.v1', JSON.stringify({ done }));
  }, from - 1);
  const until = (f, arg) => page.waitForFunction(f, arg, { timeout: 25000, polling: 30 });
  /** 대화를 끝까지 본다. all이면 한 줄씩, 아니면 건너뛴다. 본 줄 수를 돌려준다. */
  const talk = async (all) => {
    await until(() => window.__talk && !document.querySelector('#fade').classList.contains('on'));
    const first = await page.evaluate(() => document.querySelector('.talk').dataset.n = String(Math.random()));
    let rows = 1;
    // 장 제목이 떠 있으면 눌러서 넘긴다.
    if (all && await page.locator('.chapter-card').count()) { await page.keyboard.press('Enter'); await until(() => window.__talk.index >= 0); }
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
    const info = await page.evaluate(() => ({ chars: window.__battle.fighters.map((f) => f.char), tough: window.__battle.fighters[1].tough, allies: window.__battle.allies, stage: window.__stage }));
    await page.evaluate(() => { window.__battle.phaseT = 1; });
    await until(() => window.__battle.phase === 'fight');
    await page.evaluate((w) => { const b = window.__battle; b.fighters[w ? 1 : 0].hp = 500; b.time = 1; }, win);
    await until(() => window.__battle.phase === 'over');
    await page.evaluate(() => { window.__battle.phaseT = 1; });
    await page.waitForSelector('#result:visible');
    return info;
  };

  /** 전투나 다른 화면이 나올 때까지 이어지는 토막을 모두 본다. */
  const beats = async (all) => {
    let rows = 0;
    do rows += await talk(all); while (all && await page.evaluate(() => !!window.__talk));
    return rows;
  };
  const progress = () => page.evaluate(() => JSON.parse(localStorage.getItem('gangcheol.story.v1')).done);

  let at = from;
  try {
    await page.goto(url);
    await page.click('[data-go=story]');
    for (; at <= to; at++) {
      if (await page.locator('.episode:not(:disabled)').count() !== at) check(false, `${at}편: 열린 편 수가 다르다`);
      await page.click('#story .go');
      let before = await beats(true);
      if (at === from) {
        await battle(false);
        const easy = page.locator('#result button', { hasText: '쉬움으로 도전' });
        if (await easy.count()) {
          await easy.click();
          await until(() => window.__battle && window.__battle.phase === 'intro');
          check((await page.evaluate(() => window.__story.easy)) === true, `${at}편: 지면 쉬움으로 도전`);
        } else await page.click('#result .again');
        await until(() => window.__battle && window.__battle.phase === 'intro');
        // 나갔다가 새로고침하고 건너뛰기로 다시 들어온다.
        await page.reload();
        await page.click('[data-go=story]');
        await page.click('#story .go');
        await beats(false);
        await until(() => window.__battle);
        check(await progress() === at - 1, `${at}편: 새로고침해도 같은 편부터, 건너뛰면 바로 전투`);
      }
      const met = await battle(true);
      await page.click('#result .again');
      const after = await beats(true);
      await page.waitForSelector(at === 15 ? '#finale:visible' : '#story:visible');
      check(await progress() === at && met.tough === (at === 15 ? 125 : 100), `${at}편: ${met.chars.join(' 대 ')}, ${met.stage}, 지원 ${met.allies.flat().join(' ')}, 대사 ${before}+${after}줄`);
    }
    if (to === 15) {
      await page.click('#finale .again');
      check(await page.locator('.episode.seen').count() === 15 && await page.locator('#story .go').count() === 0, '끝까지 본 뒤 목록에서 15편을 다시 고를 수 있음');
    }
  } catch (e) {
    await page.screenshot({ path: path.join(process.env.TMPDIR ?? '/tmp', `story-${at}.png`) });
    check(false, `${at}편: 중단 ${e.message.split('\n')[0]}`);
  }
  check(errors.length === 0, `오류 없음 ${[...new Set(errors)].join(' | ')}`);
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
