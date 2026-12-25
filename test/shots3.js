// 新关和新动画的截图检查。用法: node test/shots3.js 宽 高
const { chromium } = require('playwright');
const KEY = { L: 'ArrowLeft', R: 'ArrowRight', A: 'ArrowUp', T: 'ArrowDown', M: 'Space' };
(async () => {
  const [w, h] = process.argv.slice(2).map(Number), tag = `${w}x${h}`;
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: w < 900 });
  const errs = []; p.on('pageerror', e => errs.push(String(e.stack || e))); p.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load/.test(m.text())) errs.push(m.text()); });
  await p.goto('file://' + require('path').resolve(__dirname, '../dist/debug.html')); await p.waitForTimeout(400);
  const ids = await p.evaluate(() => Object.keys(window.__twin.SOLS)), ix = id => ids.indexOf(id);
  const shot = n => p.screenshot({ path: `shots/n_${tag}_${n}.png` });
  const settle = async () => { for (let i = 0; i < 160; i++) { const s = await p.evaluate(() => ({ a: window.__twin.s.anim, q: window.__twin.s.queue })); if (!s.a && !s.q) return; await p.waitForTimeout(20); } };
  const keys = async str => { for (const a of str) { await p.keyboard.press(KEY[a]); await settle(); } };
  const load = async id => { await p.evaluate(i => window.__twin.load(i), ix(id)); await p.waitForTimeout(200); };
  // 在一步动画的中途截图：按下以后隔 ms 毫秒
  const mid = async (key, ms, name) => { await p.keyboard.press(KEY[key]); await p.waitForTimeout(ms); await shot(name); await settle(); };
  await p.mouse.click(w / 2, h / 2); await p.waitForTimeout(300);
  await load('w1'); await shot('w1'); await mid('R', 60, 'crawl1'); await mid('R', 120, 'crawl2');
  await load('k1'); await shot('k1');
  await load('m2'); await mid('A', 100, 'crawlV');
  await load('v1'); await shot('v1'); await keys('R'); await mid('M', 230, 'v1_stamp'); await shot('v1_bird'); await mid('R', 80, 'v1_fly'); await shot('v1_over');
  await load('v2'); await shot('v2'); await keys('RMRR'); await shot('v2_plate'); await keys('M'); await shot('v2_landed');
  await load('v3'); await shot('v3'); await keys('RMR'); await mid('M', 280, 'v3_copy'); await shot('v3_both');
  await load('i1'); await shot('i1'); await mid('L', 110, 'i1_slide'); await shot('i1_after');
  await load('i2'); await shot('i2'); await keys('LLTTR'); await shot('i2_brake'); await keys('MA'); await shot('i2_bird');
  await p.keyboard.press('Escape'); await p.waitForTimeout(200); await shot('levels');
  console.log(errs.length ? 'ERRORS: ' + errs.slice(0, 5).join(' | ') : 'ok ' + tag);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
