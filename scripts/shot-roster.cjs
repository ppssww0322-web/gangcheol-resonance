// 12기 비교 이미지. 먼저 npm run build.  node scripts/shot-roster.cjs
// docs/screenshots/stage3-silhouettes.png (검은 실루엣), stage3-roster.png (색)
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const dist = path.join(__dirname, '../dist');
const out = path.join(__dirname, '../docs/screenshots');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const cast = [['gangrim', '강림'], ['yuhwa', '유화'], ['cheolsan', '철산'], ['seolrin', '설린'], ['heukjo', '흑조'], ['bia', '비아'], ['noejin', '뇌진'], ['mir', '미르'], ['narae', '나래'], ['eunwol', '은월'], ['yeoul', '여울'], ['taehwang', '태황']];

(async () => {
  const server = http.createServer((req, res) => {
    let file = path.join(dist, new URL(req.url, 'http://x').pathname);
    if (file.endsWith(path.sep)) file += 'index.html';
    if (!file.startsWith(dist) || !fs.existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch();
  const sheet = async (name, ink) => {
    const page = await browser.newPage({ viewport: { width: 400, height: 470 }, deviceScaleFactor: 1 });
    const cells = [];
    await page.goto(`http://localhost:${server.address().port}/viewer/?still${ink ? '&ink' : ''}`);
    await page.waitForFunction(() => window.__viewer);
    await page.addStyleTag({ content: 'body > *:not(#view) { display: none !important; }' });
    await page.evaluate(() => { window.__viewer.stop(); });
    for (const [id, label] of cast) {
      await page.evaluate((c) => { const v = window.__viewer; v.choose(c); v.camera.fov = 30; v.camera.updateProjectionMatrix(); v.look(28, 6.1); v.orbit.target.y = 1.15; v.step(40); }, id);
      cells.push([label, `data:image/png;base64,${(await page.screenshot()).toString('base64')}`]);
    }
    const board = await browser.newPage({ viewport: { width: 1680, height: 740 } });
    await board.setContent(`<style>body{margin:0;display:grid;grid-template-columns:repeat(6,280px);background:#c9cfcb;font:700 22px sans-serif;color:#15191c}figure{margin:0;height:370px;display:flex;flex-direction:column;align-items:center}img{width:280px;height:329px}</style>${cells.map(([l, s]) => `<figure><img src="${s}">${l}</figure>`).join('')}`);
    await board.screenshot({ path: path.join(out, name) });
  };
  await Promise.all([sheet('stage3-silhouettes.png', true), sheet('stage3-roster.png', false)]);
  await browser.close();
  server.close();
})();
