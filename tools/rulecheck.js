// 词块关的检查：最短解、解里推了几次词、规则变了几次；把词块换成墙 / 换成地板之后还能不能过；禁用拟态、交换、各形态。
// 用法: node tools/rulecheck.js '[关卡 JSON, ...]'  或  node tools/rulecheck.js src/levels.js 只看有词块的关
const E = require('../src/engine.js');
const arg = process.argv[2];
const defs = arg.endsWith('.js') ? require('vm').runInNewContext(require('fs').readFileSync(arg, 'utf8') + ';LEVELS').filter(d => d.wl) : JSON.parse(arg);
const sol = (d, o) => { try { const r = E.solve(E.parse(d), null, Object.assign({ limit: 2e6 }, o)); return r.path == null ? (r.over ? '太多' : '无解') : r.path.length; } catch (e) { return 'ERR ' + e.message; } };
const swap = (d, f) => Object.assign({}, d, { top: d.top.map(f), bot: d.bot.map(f) });
for (const d of defs) {
  const L = E.parse(d), r = E.solve(L, null, { limit: 2e6 });
  if (!r.path) { console.log(d.id, '无解', r.over ? '(状态太多)' : ''); continue; }
  let s = E.initial(L), pushes = 0, ruleChanges = 0;
  const sig = s => [0, 1].map(h => E.rules(L, s, h).list.map(x => x[0] + ' ' + x[1]).sort().join('+')).join(' | ');
  const seen = [sig(s)];
  for (const a of r.path) { const x = E.step(L, s, a); if (x.ev.some(e => e.push)) pushes++; const g = sig(x.s); if (g !== seen[seen.length - 1]) { ruleChanges++; seen.push(g); } s = x.s; }
  console.log(`${d.id.padEnd(5)} ${String(r.path.length).padStart(3)} ${r.path}  推${pushes}次 规则变${ruleChanges}次 状态${r.states}`);
  const noRule = Object.assign({}, d, { wl: d.wl.map(w => E.PROPS.includes(w) ? 'NOPE' : w) });   /* 词块还在、能推，但拼不出任何规则 */
  console.log(`      拼不成句:${sol(noRule)} 词换成墙:${sol(swap(d, x => x.replace(/[1-9]/g, '#')))} 词换成地板:${sol(swap(d, x => x.replace(/[1-9]/g, '.')))} 不拟态:${sol(d, { noMimic: true })} 不交换:${sol(d, { noTwin: true })} 不石:${sol(d, { ban: [1] })} 不球:${sol(d, { ban: [2] })} 不鸟:${sol(d, { ban: [3] })}`);
  console.log('      规则变化: ' + seen.join('  →  '));
}
