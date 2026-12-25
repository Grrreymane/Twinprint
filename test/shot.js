// 用法: node test/shot.js 输出.png 宽 高 [关卡序号] [先走的指令] [dpr] [title]
const { chromium } = require('playwright');
(async () => {
  const [out, w, h, lv, mv, dpr, title] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +(dpr || 2), hasTouch: +w < 900 });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + require('path').resolve(__dirname, '../dist/debug.html'));
  await p.waitForTimeout(300);
  if (!title) {
    await p.evaluate(i => window.__twin.load(i), +(lv || 0));
    for (const a of (mv || '')) { await p.evaluate(a => window.__twin.act(a), a); await p.waitForTimeout(420); }
    await p.waitForTimeout(500);
  }
  await p.screenshot({ path: out });
  if (errs.length) console.log('ERRORS:', errs.slice(0, 5));
  await b.close();
})();
