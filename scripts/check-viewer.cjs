// 모델 뷰어 확인. 먼저 npm run build.  node scripts/check-viewer.cjs
// 모든 동작을 한 번씩 재생해 보고, 비교 이미지에 쓸 캡처를 docs/screenshots/stage2-viewer-*.png 로 남긴다.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const dist = path.join(__dirname, '../dist');
const out = path.join(__dirname, '../docs/screenshots');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
let failed = false;
const check = (ok, text) => { console.log(`${ok ? '통과' : '실패'}  ${text}`); if (!ok) failed = true; };

(async () => {
  const server = http.createServer((req, res) => {
    let file = path.join(dist, new URL(req.url, 'http://x').pathname);
    if (file.endsWith(path.sep)) file += 'index.html';
    if (!file.startsWith(dist) || !fs.existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const url = `http://localhost:${server.address().port}/viewer/`;
  const browser = await chromium.launch();
  const open = async (viewport, query, touch = false) => {
    const page = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 });
    page.errors = [];
    page.on('pageerror', (e) => page.errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text()); });
    await page.goto(`${url}?still&${query}`);
    await page.waitForFunction(() => window.__viewer);
    await page.waitForTimeout(700);
    return page;
  };
  await Promise.all([
    (async () => {
      const page = await open({ width: 1280, height: 800 }, 'c=gangrim');
      await page.screenshot({ path: path.join(out, 'stage2-viewer-gangrim.png') });
      for (const name of ['유화', '강림']) {
        await page.click(`#fighters button:text-is("${name}")`);
        const names = await page.locator('#motions button').allTextContents();
        for (const n of names) { await page.click(`#motions button:text-is("${n}")`); await page.evaluate(() => window.__viewer.step(70)); }
        const sane = await page.evaluate(() => { const v = window.__viewer.model; v.root.updateMatrixWorld(true); return Object.values(v.bones).every((b) => b.matrixWorld.elements.every(Number.isFinite)); });
        check(sane && names.length > 12, `${name}: 동작 ${names.length}개 재생`);
      }
      for (const n of ['2P 색', '각성', '실루엣', '전투 크기']) {
        await page.click(`#options button:text-is("${n}")`);
        check(await page.getAttribute(`#options button:text-is("${n}")`, 'aria-pressed') === 'true', `${n} 전환`);
      }
      check(page.errors.length === 0, `PC 오류 없음 ${page.errors.join(' / ')}`);
    })(),
    (async () => {
      const page = await open({ width: 844, height: 390 }, 'c=yuhwa', true);
      await page.screenshot({ path: path.join(out, 'stage2-viewer-phone.png') });
      const small = await page.evaluate(() => [...document.querySelectorAll('button, .file')].filter((b) => b.getBoundingClientRect().height < 44).length);
      check(small === 0, '폰 버튼 높이 44px 이상');
      check(page.errors.length === 0, `폰 오류 없음 ${page.errors.join(' / ')}`);
    })(),
  ]);
  await browser.close();
  server.close();
  process.exit(failed ? 1 : 0);
})();
