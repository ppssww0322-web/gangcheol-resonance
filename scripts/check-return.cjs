// 폰에서 다른 창에 다녀온 뒤에도 소리가 나는지. 아이폰처럼 '재생 중'이라고 하면서 조용히 죽는 소리 장치를 흉내 낸다.
// 먼저 npm run build, npx vite preview --port 4188.   node scripts/check-return.cjs
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  let bad = 0; const check = (ok, t) => { console.log(`${ok ? '통과' : '실패'}  ${t}`); if (!ok) bad++; };
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  p.on('pageerror', (e) => check(false, e.message));
  await p.addInitScript(() => {
    const C = window.AudioContext; const all = window.__all = [];
    const go = AudioNode.prototype.connect;
    // 스피커로 가는 길목마다 계량기를 달아, 살아 있는 장치에서 나는 소리만 잰다.
    AudioNode.prototype.connect = function (to, ...a) { if (to === this.context.destination && this.context.__meter) { go.call(this, this.context.__meter); } return go.call(this, to, ...a); };
    window.AudioContext = class extends C { constructor(o) { super(o); this.__meter = this.createAnalyser(); this.__meter.fftSize = 8192; all.push(this); } };
    window.__level = () => { const c = all.at(-1); if (!c || c.__dead || c.state !== 'running') return 0; const d = new Float32Array(8192); c.__meter.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((s, x) => s + x * x, 0) / d.length); };
    let hidden = false; Object.defineProperty(document, 'hidden', { get: () => hidden });
    window.__hide = (h) => { hidden = h; if (h) all.at(-1).__dead = true; document.dispatchEvent(new Event('visibilitychange')); };
  });
  const loud = async () => { let m = 0; for (let i = 0; i < 12; i++) { m = Math.max(m, await p.evaluate(() => window.__level())); await p.waitForTimeout(100); } return m; };
  await p.goto(process.env.LIVE ?? 'http://localhost:4188/');
  await p.waitForSelector('#stage[data-ready]', { state: 'attached' });
  await p.tap('#gate'); await p.waitForFunction(() => window.__music === 'title', null, { timeout: 40000 }); await p.waitForTimeout(600);
  check(await loud() > 0.002, '처음 누른 뒤 메뉴 음악이 난다');
  const away = async (where, tap) => {
    await p.evaluate(() => window.__hide(true)); await p.waitForTimeout(500); await p.evaluate(() => window.__hide(false)); await p.waitForTimeout(300);
    const dead = await loud(); await tap(); await p.waitForTimeout(900); const v = await loud();
    check(dead === 0 && v > 0.002, `${where}: 돌아와서 한 번 누르면 다시 난다 (크기 ${dead.toFixed(3)} → ${v.toFixed(3)})`);
  };
  await away('메뉴', () => p.tap('[data-go=help]')); await p.tap('#help .back');
  await p.tap('[data-go=learn]'); await p.waitForFunction(() => window.__battle?.phase === 'fight', null, { timeout: 40000 });
  await p.waitForFunction(() => window.__music === 'temple', null, { timeout: 40000 });
  await away('전투', () => p.locator('#pause button').first().tap());
  await away('전투 두 번째', () => p.locator('#pause button').first().tap());
  const n = await p.evaluate(() => [window.__all.length, window.__all.filter((c) => c.state !== 'closed').length]);
  check(n[1] === 1, `쓰던 장치는 닫고 하나만 남긴다 (만든 수 ${n[0]}, 남은 수 ${n[1]})`);
  await b.close(); process.exit(bad ? 1 : 0);
})();
