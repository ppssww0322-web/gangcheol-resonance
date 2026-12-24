// 스테이지 10곳을 같은 자리에서 찍는다. 사용: node scripts/shot-stages.cjs <주소> <저장 폴더> [id,id] [시작 뒤 초]
const { chromium } = require('playwright');
const [url, out, only, wait = '0.6'] = process.argv.slice(2);
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on('console', (m) => { if (m.type() === 'error' || /shader|program/i.test(m.text())) console.log(m.text().slice(0, 900)); });
  page.on('pageerror', (e) => console.log('오류', e.message));
  await page.goto(url);
  await page.waitForFunction(() => document.querySelector('#stage').dataset.ready);
  await page.click('[data-go=setup]');
  const ids = only ? only.split(',') : await page.$$eval('[data-stage]', (l) => l.map((b) => b.dataset.stage).filter((s) => s !== 'random'));
  await page.click('[data-level=training]');
  for (const id of ids) {
    await page.click('[data-slot=stage]');
    await page.click(`[data-stage=${id}]`);
    await page.click('.go');
    await page.waitForFunction(() => window.__battle?.phase === 'fight', null, { timeout: 25000 });
    await page.waitForTimeout(Number(wait) * 1000);
    await page.screenshot({ path: `${out}/${id}.png` });
    if (process.env.TURN) {
      // 옆으로 돌며 나머지 방향도 찍는다.
      for (const n of [1, 2]) {
        await page.keyboard.down('KeyA');
        await page.waitForTimeout(Number(process.env.TURN) * 1000);
        await page.keyboard.up('KeyA');
        await page.waitForTimeout(300);
        await page.screenshot({ path: `${out}/${id}-${n}.png` });
      }
    }
    console.log(id, JSON.stringify(await page.evaluate(() => window.__render)));
    await page.keyboard.press('Escape');
    await page.click('.quit');
    await page.click('[data-go=setup]');
  }
  await browser.close();
})();
