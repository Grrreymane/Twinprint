// 用法: node art/shoot.js [风格...]   每个风格输出 out/<风格>_scene.png 和 out/<风格>_sheet.png
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const want = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 700, height: 760 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, 'lab.html')); await p.waitForTimeout(200);
  const all = await p.evaluate(() => Object.keys(ART.styles));
  for (const s of (want.length ? want : all)) for (const v of ['scene', 'sheet']) {
    await p.evaluate(([s, v]) => renderArt(s, v), [s, v]); await p.waitForTimeout(80);
    const url = await p.evaluate(() => document.getElementById('cv').toDataURL('image/png'));
    require('fs').writeFileSync(path.resolve(__dirname, 'out', `${s}_${v}.png`), Buffer.from(url.split(',')[1], 'base64'));
  }
  if (errs.length) console.log('ERRORS:', errs.slice(0, 6)); else console.log('ok', (want.length ? want : all).join(' '));
  await b.close();
})();
