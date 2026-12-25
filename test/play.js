// 在真实页面里按求解器的解法打通每一关，并测滑动、按钮、提示、死路。用法: node test/play.js 宽 高
const { chromium } = require('playwright');
const KEY = { L: 'ArrowLeft', R: 'ArrowRight', A: 'ArrowUp', T: 'ArrowDown', M: 'Space' };
(async () => {
  const [w, h] = process.argv.slice(2).map(Number);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: w < 900 });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load/.test(m.text())) errs.push(m.text()); });
  await p.goto('file://' + require('path').resolve(__dirname, '../dist/debug.html'));
  await p.waitForTimeout(200);
  const st = () => p.evaluate(() => { const s = window.__twin.s; return { li: s.li, steps: s.steps, won: s.won, mode: s.mode, anim: s.anim, queue: s.queue, dead: s.dead, hint: s.hint, f: s.S.f, p: s.S.p }; });
  const settle = async () => { for (let i = 0; i < 80; i++) { const s = await st(); if (!s.anim && !s.queue) return s; await p.waitForTimeout(25); } throw new Error('动画没结束'); };
  let fail = 0; const say = (ok, msg) => { if (!ok) fail++; console.log((ok ? '  ok  ' : ' FAIL ') + msg); };
  const sols = await p.evaluate(() => window.__twin.SOLS), ids = Object.keys(sols), ix = id => ids.indexOf(id);
  const keys = async str => { for (const a of str) { await p.keyboard.press(KEY[a]); await settle(); } };
  // 标题页 → 第 1 关；停着不动会自动给提示
  say((await st()).mode === 'title', '打开是标题页');
  await p.mouse.click(w / 2, h / 2); let s = await st(); say(s.mode === 'play' && s.li === 0, '点一下进入第 1 关');
  await p.waitForTimeout(3200); s = await st(); say(s.hint === sols[ids[0]][0], `第 1 关停 3 秒自动提示下一步（${s.hint}）`);
  await p.screenshot({ path: `shots/autohint_${w}x${h}.png` });
  // 滑动打通第 1 关：一格一滑
  const g = await p.evaluate(() => window.__twin.s.geo), V = { L: [-1, 0], R: [1, 0], A: [0, -1], T: [0, 1] };
  for (const a of sols[ids[0]]) { const x = w / 2, y = h * 0.8, [dx, dy] = V[a]; await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx * g.c * 0.8, y + dy * g.c * 0.8, { steps: 4 }); await p.mouse.up(); await settle(); }
  s = await settle(); say(s.won && s.steps === sols[ids[0]].length, `滑动打通第 1 关（${s.steps} 步）`);
  await p.waitForTimeout(800); await p.keyboard.press('Enter'); say((await st()).li === 1, '回车进入下一关');
  // 第一次拟态的那一关：走到样本旁边，拟态键开始提示；点屏幕上的拟态键、撤销、重来
  await p.evaluate(i => window.__twin.load(i), ix('p1')); await p.keyboard.press('ArrowRight'); await settle();
  say(await p.evaluate(() => document.getElementById('mimic').classList.contains('teach')), '第一次能拟态：拟态键一下一下地鼓'); await p.waitForTimeout(250); await p.screenshot({ path: `shots/teach_${w}x${h}.png` });
  await p.click('#mimic', { force: true }); s = await settle(); say(s.f[0] === 1 && s.f[1] === 0, '点拟态键：真身变石头，倒影不变');   // 键在一下一下地鼓，测试里不等它停稳
  say(!(await p.evaluate(() => document.getElementById('mimic').classList.contains('teach'))), '按过一次以后不再提示');
  await p.click('#undo'); s = await settle(); say(s.f[0] === 0 && s.steps === 1, '点撤销键');
  await p.keyboard.press('r'); s = await settle(); say(s.steps === 0, 'R 重来');
  // 全部关卡用键盘按最短解打一遍
  for (let i = 0; i < ids.length; i++) {
    await p.evaluate(i => window.__twin.load(i), i); await keys(sols[ids[i]]);
    s = await st(); say(s.won && s.steps === sols[ids[i]].length, `第 ${i + 1} 关 ${ids[i]}：${s.steps} 步${s.won ? '过关' : '没过'}`);
    if (ids[i] === 'gift') { await p.waitForTimeout(900); await p.screenshot({ path: `shots/win_${w}x${h}.png` }); }
  }
  // 隔镜交换的光柱；交换礼物的中间状态
  await p.evaluate(i => window.__twin.load(i), ix('xs')); await keys('RM'); await p.waitForTimeout(300); await p.screenshot({ path: `shots/xs_${w}x${h}.png` });
  await p.evaluate(i => window.__twin.load(i), ix('gift')); await keys('RM'); s = await st(); say(s.f[0] === 2 && s.f[1] === 1, '交换礼物：一次拟态，真身变球、倒影变石头');
  await p.waitForTimeout(300); await p.screenshot({ path: `shots/gift_${w}x${h}.png` });
  await keys('M'); s = await st(); say(s.f[0] === 1 && s.f[1] === 2, '再按一次：隔镜交换');
  // 鸟：悬在墨池上交不出形态，对面照样学会（复印）；打滑：上面一滑到底，下面只走一格
  await p.evaluate(i => window.__twin.load(i), ix('copy')); await keys('MRM'); s = await st(); say(s.f[0] === 2 && s.f[1] === 2, '复印（球）：卡在矮洞里交换，两只都成了球'); await p.waitForTimeout(300); await p.screenshot({ path: `shots/copy_${w}x${h}.png` });
  await p.evaluate(i => window.__twin.load(i), ix('niche')); await keys('RMAR'); s = await st(); say(s.p[0] === 6 && s.p[1] === 2, '样本碎了留下坑：躲进去，按右时真身不动、倒影走一格'); await p.screenshot({ path: `shots/niche_${w}x${h}.png` });
  // 同一个房间的两关
  await p.evaluate(i => window.__twin.load(i), ix('shut')); await keys('LLAR'); s = await st(); say(s.p[0] === 10 && s.p[1] === 11, '门在头顶关上：真身躲在门里没被挤出来，倒影离开了压板');
  await p.evaluate(i => window.__twin.load(i), ix('notYet')); await keys('M'); await p.waitForTimeout(400); s = await st(); say(s.f[0] === 2 && s.dead, '先别打碎：开局就吃会碎的球是死路');
  await p.evaluate(i => window.__twin.load(i), ix('s4')); await keys('RM'); s = await st(); say(s.f[0] === 1 && s.f[1] === 1, '第 6 关照老办法：两边一起变石头');
  await p.waitForTimeout(300); await p.screenshot({ path: `shots/s4_${w}x${h}.png` });
  // 死路时撤销键发亮
  await p.evaluate(i => window.__twin.load(i), ix('b2t')); await keys('RMMRML'); s = await st();
  say(s.dead && await p.evaluate(() => document.getElementById('undo').classList.contains('glow')), '走进死路：撤销键发亮');
  // 提示键、选关
  await p.evaluate(i => window.__twin.load(i), ix('s3b')); await p.keyboard.press('h'); await p.waitForTimeout(200); say((await st()).hint === sols.s3b[0], 'H 提示下一步');
  await p.click('#levelBtn'); await p.waitForTimeout(150); say((await st()).mode === 'levels', '打开选关'); await p.screenshot({ path: `shots/levels_${w}x${h}.png` });
  await p.click(`.chip[data-i="${ids.length - 1}"]`); s = await settle(); say(s.li === ids.length - 1 && s.mode === 'play', '选最后一关');
  await keys(sols[ids[ids.length - 1]]); await p.waitForTimeout(800); await p.click('#next'); await p.waitForTimeout(150); say((await st()).mode === 'levels', '最后一关过关后回到选关');
  say(errs.length === 0, '页面没有报错' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); console.log(fail ? `失败 ${fail} 项` : '全部通过'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
