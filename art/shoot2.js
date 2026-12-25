// 第二轮（史莱姆）。用法: node art/shoot2.js [风格...|slimes]
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
(async () => {
  const want = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 760 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, 'lab2.html')); await p.waitForTimeout(200);
  const all = await p.evaluate(() => Object.keys(ART.styles)); const save = async name => { const url = await p.evaluate(() => document.getElementById('cv').toDataURL('image/png')); fs.writeFileSync(path.resolve(__dirname, 'out', name), Buffer.from(url.split(',')[1], 'base64')); };
  const list = want.length ? want : all.concat(['slimes']);
  for (const s of list) {
    if (s === 'slimes') { await p.evaluate(() => renderArt(null, 'slimes')); await p.waitForTimeout(80); await save('r2_slimes.png'); continue; }
    for (const v of ['scene', 'sheet']) { await p.evaluate(([s, v]) => renderArt(s, v), [s, v]); await p.waitForTimeout(80); await save(`r2_${s}_${v}.png`); }
  }
  console.log(errs.length ? 'ERRORS: ' + errs.slice(0, 6).join(' | ') : 'ok ' + list.join(' '));
  await b.close();
})();
