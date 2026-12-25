// 第三轮（参考图风格）。用法: node art/shoot3.js [craft|riso] [scene|sheet|chars ...]
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
(async () => {
  const args = process.argv.slice(2), views = args.filter(a => ['scene', 'sheet', 'chars'].includes(a)), want = args.filter(a => !views.includes(a));
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 760 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', e => errs.push(String(e.stack || e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, 'lab3.html')); await p.waitForTimeout(200);
  const all = await p.evaluate(() => Object.keys(ART.styles));
  for (const s of (want.length ? want : all)) for (const v of (views.length ? views : ['scene', 'sheet', 'chars'])) {
    const ok = await p.evaluate(([s, v]) => { if (v !== 'chars' && !ART.styles[s].scene) return false; renderArt(s, v); return true; }, [s, v]); if (!ok) continue; await p.waitForTimeout(80);
    const url = await p.evaluate(() => document.getElementById('cv').toDataURL('image/png')); fs.writeFileSync(path.resolve(__dirname, 'out', `r3_${s}_${v}.png`), Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log(errs.length ? 'ERRORS: ' + errs.slice(0, 4).join(' | ') : 'ok');
  await b.close();
})();
