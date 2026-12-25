// v0.7 新机制的截图检查。用法: node test/shots4.js [宽 高]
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
  const shot = n => p.screenshot({ path: `shots/v7_${tag}_${n}.png` });
  const keys = async str => { for (const a of str) { await p.keyboard.press(KEY[a]); await tick(16, 70); } };
  const mid = async (key, ms, name) => { await p.keyboard.press(KEY[key]); await tick(ms / 10, 10); await shot(name); await tick(16, 70); };
  const jobs = {
    cr1: async () => { await shot('cr1'); await keys('R'); await mid('R', 260, 'cr1_fall'); await keys('R'); await shot('cr1_after'); },
    cr2: async () => { await shot('cr2'); await keys('RRLL'); await shot('cr2_hold'); },
    cr3: async () => { await shot('cr3'); await keys('MRR'); await shot('cr3_fly'); await keys('RM'); await shot('cr3_ball'); await keys('L'); await shot('cr3_end'); },
    on1: async () => { await shot('on1'); await mid('M', 180, 'on1_stamp'); await shot('on1_eaten'); await keys('M'); await shot('on1_swap'); },
    on2: async () => { await shot('on2'); await keys('LLLLM'); await shot('on2_stone'); },
    on3: async () => { await shot('on3'); await keys('RRRRR'); await shot('on3_in'); },
    rv1: async () => { await shot('rv1'); await mid('M', 200, 'rv1_stamp'); await shot('rv1_rev'); await mid('R', 150, 'rv1_walk'); await shot('rv1_walked'); },
    rv3: async () => { await shot('rv3'); },
    fin: async () => { await shot('fin'); await keys('LM'); await shot('fin_a'); await keys('RRRRRM'); await shot('fin_b'); await keys('LLLM'); await shot('fin_c'); await keys('RRRR'); await shot('fin_d'); },
  };
  for (const id of Object.keys(jobs)) { await load(id); await jobs[id](); }
  await p.keyboard.press('Escape'); await tick(16, 30); await shot('levels');
  console.log(errs.length ? 'ERRORS: ' + errs.slice(0, 5).join(' | ') : 'ok ' + tag);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
