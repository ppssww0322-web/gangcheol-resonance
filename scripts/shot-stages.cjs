// 스테이지 10곳을 같은 자리에서 찍는다. 사용: node scripts/shot-stages.cjs <주소> <저장 폴더> [id,id] [시작 뒤 초]
const { chromium } = require('playwright');
const [url, out, only, wait = '0.6'] = process.argv.slice(2);
// CLEAN=1이면 체력바 없이 찍는다. SHEET=1이면 찍어 둔 10장을 이름과 함께 한 장으로 모은다.
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on('console', (m) => { if (m.type() === 'error' || /shader|program/i.test(m.text())) console.log(m.text().slice(0, 900)); });
  page.on('pageerror', (e) => console.log('오류', e.message));
  if (process.env.SHEET) {
    const fs = require('node:fs');
    const names = [...fs.readFileSync(`${__dirname}/../src/data/stages.ts`, 'utf8').matchAll(/id: '(\w+)', name: '([^']+)'/g)];
    await page.setViewportSize({ width: 1270, height: 1870 });
    await page.goto(url);
    await page.evaluate((list) => {
      document.body.innerHTML = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:10px;box-sizing:border-box;background:#15191c;width:1270px">${list.map(([name, src]) => `<figure style="margin:0;position:relative;height:360px"><img src="${src}" style="width:100%;height:100%;object-fit:cover"><figcaption style="position:absolute;left:0;bottom:0;padding:6px 14px 8px;background:#15191c;color:#d8dbd6;font:26px 'Black Han Sans'">${name}</figcaption></figure>`).join('')}</div>`;
      document.body.style.cssText = 'overflow:visible;height:auto;margin:0;padding:0;display:block';
    }, names.map(([, id, name]) => [name, `data:image/png;base64,${fs.readFileSync(`${out}/${id}.png`).toString('base64')}`]));
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${__dirname}/../docs/screenshots/stage4-stages.png` });
    return browser.close();
  }
  await page.goto(url);
  if (process.env.CLEAN) await page.addStyleTag({ content: '.hud { visibility: hidden !important; }' });
  await page.waitForFunction(() => document.querySelector('#stage').dataset.ready);
  await page.click('#gate');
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
