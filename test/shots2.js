// 新画面的截图检查：标题、各关开局、选关、过关条。用法: node test/shots2.js 宽 高 [名字前缀]
const { chromium } = require('playwright');
const KEY = { L: 'ArrowLeft', R: 'ArrowRight', A: 'ArrowUp', T: 'ArrowDown', M: 'Space' };
(async () => {
  const [w, h] = process.argv.slice(2).map(Number), tag = process.argv[4] || `${w}x${h}`;
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: w < 900 });
  const errs = []; p.on('pageerror', e => errs.push(String(e.stack || e))); p.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load/.test(m.text())) errs.push(m.text()); });
  await p.goto('file://' + require('path').resolve(__dirname, '../dist/debug.html')); await p.waitForTimeout(400);
  const shot = n => p.screenshot({ path: `shots/r_${tag}_${n}.png` });
  const settle = async () => { for (let i = 0; i < 120; i++) { const s = await p.evaluate(() => ({ a: window.__twin.s.anim, q: window.__twin.s.queue })); if (!s.a && !s.q) return; await p.waitForTimeout(25); } };
  await shot('title');
  await p.mouse.click(w / 2, h / 2); await p.waitForTimeout(300);
  const n = await p.evaluate(() => Object.keys(window.__twin.SOLS).length);
  for (let i = 0; i < n; i++) { await p.evaluate(i => window.__twin.load(i), i); await p.waitForTimeout(250); await shot('L' + (i + 1)); }
  // 第 7 关：盖印压下去的一瞬、叠印的一瞬、滚动、过关
  await p.evaluate(() => window.__twin.load(6)); await p.keyboard.press('ArrowRight'); await settle();
  await p.keyboard.press('Space'); await p.waitForTimeout(240); await shot('stamp'); await settle();
  await p.keyboard.press('Space'); await p.waitForTimeout(270); await shot('twin'); await settle();
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(150); await shot('roll'); await settle();
  await p.keyboard.press('Space'); await settle(); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(350); await shot('burst'); await p.waitForTimeout(700); await shot('win');
  await p.keyboard.press('Escape'); await p.waitForTimeout(200); await shot('levels');
  console.log(errs.length ? 'ERRORS: ' + errs.slice(0, 5).join(' | ') : 'ok ' + tag);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
