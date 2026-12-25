// D 孔版印刷的动态演示：逐帧出图。用法: node art/shoot4.js [stills|frames] [dpr] [fps]
// stills：两组分镜（盖印、叠印）各 5 张整幅画面，存到 out/anim/still_<组>_<n>.png
// frames：整段演示的每一帧，存到 out/anim/f_0000.png …，再用 ffmpeg 合成动图
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const BOARDS = { stamp: { seg: 1, us: [-0.12, 0.325, 0.46, 0.595, 1.0] }, swap: { seg: 2, us: [-0.12, 0.3, 0.47, 0.615, 1.1] } };
(async () => {
  const mode = process.argv[2] || 'stills', dpr = +(process.argv[3] || 2), fps = +(process.argv[4] || 20), dir = path.resolve(__dirname, 'out', 'anim'); fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 500, height: 760 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', e => errs.push(String(e.stack || e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, 'lab4.html')); await p.waitForTimeout(200);
  const info = await p.evaluate(d => animSetup(d), dpr); fs.writeFileSync(path.join(dir, 'info.json'), JSON.stringify(Object.assign({ dpr, fps }, info)));
  const shot = async (t, file) => { await p.evaluate(t => animFrame(t), t); const url = await p.evaluate(() => document.getElementById('cv').toDataURL('image/png')); fs.writeFileSync(path.join(dir, file), Buffer.from(url.split(',')[1], 'base64')); };
  if (mode === 'stills') { for (const [name, bd] of Object.entries(BOARDS)) { const g = info.segs[bd.seg]; for (let i = 0; i < bd.us.length; i++) await shot(g.t0 + bd.us[i] * g.dur, `still_${name}_${i + 1}.png`); } }
  else { for (const f of fs.readdirSync(dir)) if (/^f_\d+\.png$/.test(f)) fs.unlinkSync(path.join(dir, f)); const n = Math.round(info.total * fps); for (let i = 0; i < n; i++) await shot(i / fps, `f_${String(i).padStart(4, '0')}.png`); console.log(n + ' frames, ' + info.total.toFixed(2) + ' s'); }
  console.log(errs.length ? 'ERRORS: ' + errs.slice(0, 4).join(' | ') : 'ok'); console.log(JSON.stringify(info.segs));
  await b.close();
})();
