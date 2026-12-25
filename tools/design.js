// 设计关卡用：给一组候选关，打印最短解，以及“禁用某个机制还能不能过”，还有死路状态数。
// 用法: node tools/design.js 文件.js（导出数组）或直接 node tools/design.js '{"id":"x","top":[...],"bot":[...]}'
const E = require('../src/engine.js');
function reach(L) {   // 所有走得到的状态，以及其中多少个已经过不了关
  const N = L.W * L.H * 8, M = Math.pow(2, L.nd), enc = s => ((s.p[0] * 8 + s.f[0]) * N + (s.p[1] * 8 + s.f[1])) * M + (s.m | 0);
  const s0 = E.initial(L), seen = new Map([[enc(s0), s0]]), back = new Map(), wins = []; let q = [s0];
  while (q.length) { const nq = []; for (const s of q) { const ks = enc(s); if (E.isWin(L, s)) { wins.push(ks); continue; }
    for (const a of E.ACTIONS) { const r = E.step(L, s, a); if (!r.changed) continue; const k = enc(r.s); if (!back.has(k)) back.set(k, []); back.get(k).push(ks); if (!seen.has(k)) { seen.set(k, r.s); nq.push(r.s); } } } q = nq; }
  const ok = new Set(wins); let st = wins.slice(); while (st.length) { const k = st.pop(); for (const p of back.get(k) || []) if (!ok.has(p)) { ok.add(p); st.push(p); } }
  return { states: seen.size, dead: seen.size - ok.size };
}
function report(def) {
  const L = E.parse(def), r = E.solve(L), forms = new Set(); let twin = 0, revert = 0;
  if (r.path) { let s = E.initial(L); for (const a of r.path) { const x = E.step(L, s, a); x.ev.forEach(e => { if (e.k === 'morph') { forms.add(e.to); if (e.near.via === 'twin') twin++; else if (e.to === 0) revert++; } }); s = x.s; } }
  const t = o => { const x = E.solve(L, null, o).path; return x == null ? '无解' : x.length; }, rc = reach(L);
  const turns = r.path ? [...r.path].filter((a, i) => i && a !== r.path[i - 1]).length : 0;
  // 把新机制换成普通的再解一次：样本不碎（大写换小写）、地砖不塌（x 换成 .）
  const swap = f => { const d = { id: def.id, top: def.top.map(f), bot: def.bot.map(f) }, x = E.solve(E.parse(d)).path; return x == null ? '无解' : x.length; };
  const hasOnce = /[SOVR]/.test(def.top.join('') + def.bot.join('')), hasCrack = /x/.test(def.top.join('') + def.bot.join(''));
  const extra = (hasOnce ? ` 样本不碎:${swap(r => r.replace(/[SOVR]/g, c => c.toLowerCase()))}` : '') + (hasCrack ? ` 地砖不塌:${swap(r => r.replace(/x/g, '.'))}` : '');
  console.log(`${(def.id + '      ').slice(0, 6)} ${r.path == null ? '无解' : (r.path.length + ' ' + r.path)}  换向${turns} | 不拟态:${t({ noMimic: true })} 不交换:${t({ noTwin: true })} 不石:${t({ ban: [1] })} 不球:${t({ ban: [2] })} 不鸟:${t({ ban: [3] })} 不反:${t({ ban: [4] })}${extra} | 解里交换${twin}次 变回${revert}次 | 状态${rc.states} 死路${rc.dead}`);
}
if (require.main === module) { const a = process.argv[2]; const list = a.trim().startsWith('{') || a.trim().startsWith('[') ? [].concat(JSON.parse(a)) : require(require('path').resolve(a)); list.forEach(report); }
module.exports = { report, reach };
