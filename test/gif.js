// 按真实速度录一段走路（手动时钟，每帧 20 毫秒）。用法: node test/gif.js 关卡id 按键序列 每步间隔毫秒 输出名
const { chromium } = require('playwright');
const KEY = { L: 'ArrowLeft', R: 'ArrowRight', A: 'ArrowUp', T: 'ArrowDown', M: 'Space' };
(async () => {
  const [id, seq, gap = 500, name = 'walk'] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5 });
  await p.addInitScript(() => { let cb = null, t = 1000; window.requestAnimationFrame = f => { cb = f; return 1; }; window.__tick = ms => { t += ms; const f = cb; cb = null; if (f) f(t); }; });
  await p.goto('file://' + require('path').resolve(__dirname, '../dist/debug.html'));
  const tick = (ms, n = 1) => p.evaluate(([ms, n]) => { for (let i = 0; i < n; i++) window.__tick(ms); }, [ms, n]);
  await tick(16, 30);
  const ids = await p.evaluate(() => Object.keys(window.__twin.SOLS));
  await p.evaluate(i => window.__twin.load(i), ids.indexOf(id)); await tick(16, 60);
  const g = await p.evaluate(() => window.__twin.s.geo);
  const H = +process.env.ROWS || 3, W = +process.env.COLS || 5, pad = 18;
  const clip = { x: Math.max(0, g.bx - pad), y: g.my - g.gap - H * g.c - pad, width: Math.min(390, W * g.c + pad * 2), height: 2 * (g.gap + H * g.c + pad) };
  const per = Math.round(gap / 20); let n = 0;
  const shot = async () => { await p.screenshot({ path: `shots/_g${String(n++).padStart(3, '0')}.png`, clip }); };
  for (let i = 0; i < 12; i++) { await tick(20); await shot(); }
  for (const a of seq) { await p.keyboard.press(KEY[a]); for (let i = 0; i < per; i++) { await tick(20); await shot(); } }
  for (let i = 0; i < 20; i++) { await tick(20); await shot(); }
  console.log(n, JSON.stringify(clip)); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
