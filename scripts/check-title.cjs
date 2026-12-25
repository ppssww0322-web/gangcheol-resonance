// 타이틀 화면 확인. 먼저 npm run build. GitHub Pages처럼 하위 주소에서 dist를 띄워 캡처한다.
// 결과: docs/screenshots/title-*.png  (Playwright는 작업 환경에 미리 설치된 것을 쓴다)
// 배포된 주소를 확인하려면: node scripts/check-title.cjs https://.../
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const out = path.join(root, 'docs/screenshots');
const PREFIX = '/gangcheol-resonance/';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff' };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x').pathname;
  const file = path.join(dist, url.slice(PREFIX.length) || 'index.html');
  if (!url.startsWith(PREFIX) || !file.startsWith(dist) || !fs.existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

const views = [
  { name: 'pc', viewport: { width: 1280, height: 800 } },
  { name: 'phone', viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true },
  { name: 'phone-portrait', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  { name: 'no-webgl', viewport: { width: 1280, height: 800 }, noWebgl: true },
];

(async () => {
  let base = process.argv[2];
  if (!base) {
    await new Promise((r) => server.listen(0, r));
    base = `http://localhost:${server.address().port}${PREFIX}`;
  }
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  let failed = false;
  const check = (ok, text) => { console.log(`${ok ? '통과' : '실패'}  ${text}`); if (!ok) failed = true; };
  try {
    for (const { name, noWebgl, ...options } of views) {
      const page = await browser.newPage({ ...options, deviceScaleFactor: 2 });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error' && !noWebgl) errors.push(m.text()); });
      page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
      if (noWebgl) await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
      await page.goto(base);
      if (noWebgl) await page.waitForSelector('#no-webgl:visible');
      else await page.waitForSelector('#stage[data-ready]', { state: 'attached' });
      await page.evaluate(() => document.fonts.ready);
      const end = await page.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('h1')); return [r.getBoundingClientRect().bottom, innerHeight]; });
      check(end[0] <= end[1], `${name}: 제목이 화면 안에 다 들어옴 (${end.map(Math.round).join('/')})`);
      check(await page.evaluate(() => document.fonts.check("20px 'East Sea Dokdo'", '강철공명전')), `${name}: 제목 글꼴`);
      check((await page.isVisible('#rotate')) === (name === 'phone-portrait'), `${name}: 가로 안내 표시 여부`);
      check(errors.length === 0, `${name}: 오류 없음 ${errors.join(' | ')}`);
      await page.screenshot({ path: path.join(out, `title-${name}.png`) });
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  process.exitCode = failed ? 1 : 0;
})();
