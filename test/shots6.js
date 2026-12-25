// v0.9 词块关的截图。用法: node test/shots6.js [宽 高]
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
  const shot = n => p.screenshot({ path: `shots/v9_${tag}_${n}.png` });
  const keys = async str => { for (const a of str) { await p.keyboard.press(KEY[a]); await tick(16, 70); } };
  const mid = async (key, ms, name) => { await p.keyboard.press(KEY[key]); await tick(ms / 10, 10); await shot(name); await tick(16, 70); };
  const jobs = {
    r1: async () => { await shot('r1'); await keys('R'); await mid('A', 150, 'r1_push'); await shot('r1_broken'); },
    r2: async () => { await shot('r2'); await keys('RA'); await shot('r2_made'); await keys('RTRR'); await shot('r2_end'); },
    r3: async () => { await keys('RA'); await shot('r3_made'); },
    r4: async () => { await shot('r4'); await keys('RRRRTL'); await shot('r4_made'); },
    r5: async () => { await keys('RA'); await shot('r5_made'); await keys('RRT'); await shot('r5_end'); },
    r6: async () => { await shot('r6'); await keys('RA'); await shot('r6_made'); },
  };
  for (const id of Object.keys(jobs)) { await load(id); await jobs[id](); }
  console.log(errs.length ? 'ERRORS: ' + errs.slice(0, 5).join(' | ') : 'ok ' + tag);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
