// 逐帧截一步动画，拼成一条。用法: node test/strip.js 关卡id 先走的键 要看的键 [帧数] [名字] [宽 高]
const { chromium } = require('playwright');
const KEY = { L: 'ArrowLeft', R: 'ArrowRight', A: 'ArrowUp', T: 'ArrowDown', M: 'Space' };
(async () => {
  const [id, pre, key, nf = 24, name = 'strip', w = 390, h = 844] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2, reducedMotion: process.env.REDUCE ? 'reduce' : 'no-preference' });
  const errs = []; p.on('pageerror', e => errs.push(String(e.stack || e)));
  // 手动时钟：一帧一帧地推
  await p.addInitScript(() => {
    let cb = null, t = 1000; window.requestAnimationFrame = f => { cb = f; return 1; };
    window.__tick = ms => { t += ms; const f = cb; cb = null; if (f) f(t); };
  });
  await p.goto('file://' + require('path').resolve(__dirname, '../dist/debug.html'));
  const tick = (ms, n = 1) => p.evaluate(([ms, n]) => { for (let i = 0; i < n; i++) window.__tick(ms); }, [ms, n]);
  await tick(16, 30);
  const ids = await p.evaluate(() => Object.keys(window.__twin.SOLS));
  await p.evaluate(i => window.__twin.load(i), ids.indexOf(id)); await tick(16, 60);
  for (const a of (pre === '-' ? '' : pre)) { await p.keyboard.press(KEY[a]); await tick(16, 80); }
  const g = await p.evaluate(() => window.__twin.s.geo);
  const out = [];
  await p.keyboard.press(KEY[key]);
  for (let i = 0; i < +nf; i++) { await tick(1000 / 60); const f = `shots/_f${String(i).padStart(2, '0')}.png`; await p.screenshot({ path: f }); out.push(f); }
  console.log(JSON.stringify({ geo: g, n: out.length, errs }));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
