// v0.8 活字关的截图。用法: node test/shots5.js [宽 高]
const { chromium } = require('playwright');
const KEY = { L: 'ArrowLeft', R: 'ArrowRight', A: 'ArrowUp', T: 'ArrowDown', M: 'Space' };
(async () => {
  const [w = 390, h = 844] = process.argv.slice(2).map(Number), tag = `${w}x${h}`;
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  const errs = []; p.on('pageerror', e => errs.push(String(e.stack || e)));
  await p.addInitScript(() => { let cb = null, t = 1000; window.requestAnimationFrame = f => { cb = f; return 1; }; window.__tick = ms => { t += ms; const f = cb; cb = null; if (f) f(t); }; });
  await p.goto('file://' + require('path').resolve(__dirname, '../dist/debug.html'));
  const tick = (ms, n = 1) => p.evaluate(([ms, n]) => { for (let i = 0; i < n; i++) window.__tick(ms); }, [ms, n]);
  await tick(16, 30);
  const ids = await p.evaluate(() => Object.keys(window.__twin.SOLS));
  const load = async id => { await p.evaluate(i => window.__twin.load(i), ids.indexOf(id)); await tick(16, 60); };
  const shot = n => p.screenshot({ path: `shots/v8_${tag}_${n}.png` });
  const keys = async str => { for (const a of str) { await p.keyboard.press(KEY[a]); await tick(16, 70); } };
  const mid = async (key, ms, name) => { await p.keyboard.press(KEY[key]); await tick(ms / 10, 10); await shot(name); await tick(16, 70); };
  const jobs = {
    tw1: async () => { await shot('tw1'); await keys('R'); await shot('tw1_ready'); await mid('M', 200, 'tw1_stamp'); await shot('tw1_after'); },
    tw2: async () => { await shot('tw2'); await keys('M'); await shot('tw2_after'); },
    tw3: async () => { await keys('RR'); await shot('tw3_ready'); await keys('M'); await shot('tw3_after'); },
    tw4: async () => { await keys('RM'); await shot('tw4_bat'); await keys('M'); await shot('tw4_swap'); },
    tw5: async () => { await shot('tw5'); await keys('M'); await shot('tw5_rev'); await keys('L'); await shot('tw5_ready'); await keys('M'); await shot('tw5_ball'); },
    tw6: async () => { await shot('tw6'); },
  };
  for (const id of Object.keys(jobs)) { await load(id); await jobs[id](); }
  console.log(errs.length ? 'ERRORS: ' + errs.slice(0, 5).join(' | ') : 'ok ' + tag);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
