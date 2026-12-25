// 现行版本（蓝晒图）在同一个展示场景下的截图，作对比基准
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 390, height: 700 }, deviceScaleFactor: 2, hasTouch: true });
  await p.goto('file://' + path.resolve(__dirname, '../dist/debug.html')); await p.waitForTimeout(300);
  await p.evaluate(() => window.__twin.custom({ id: 'show', top: ['##..E', '.s.o.', '.Pa..'], bot: ['.P.A.', '.#=..', '##..E'] }, [1, 1], [0, 2]));
  await p.waitForTimeout(700); await p.screenshot({ path: path.resolve(__dirname, 'out/base_scene.png') });
  await b.close(); console.log('ok base');
})();
