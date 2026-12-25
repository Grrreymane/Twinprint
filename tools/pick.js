// 把 find.js 的输出收拢成候选表：node tools/pick.js work/v_*.txt
// 每个候选打印：配方、步数、最短解条数、状态数、死路、没用上的东西、难度、事件串（用来比相似）。
const fs = require('fs'), E = require('../src/engine.js'), lab = require('./lab.js'), D = require('./design.js');
const FN = ['原', '石', '球', '鸟', '反'];
function signature(L, path) {
  let s = E.initial(L); const sig = []; let walk = 0;
  for (const a of path) { const q = E.step(L, s, a); const t = [];
    q.ev.forEach((e, h) => { if (!e) return; const who = h ? '影' : '真';
      if (e.k === 'morph') t.push(who + (e.near.via === 'twin' ? '换' : e.to === 0 ? '回' : '学') + FN[e.to] + (e.used != null ? '碎' : ''));
      else if (e.k === 'deny') t.push(who + '拒');
      else { if (e.slam) t.push(who + '关门'); if (e.brk) t.push(who + '塌'); } });
    if (t.length) { if (walk) sig.push('走' + walk); walk = 0; sig.push(t.join('+')); } else walk++;
    s = q.s; }
  if (walk) sig.push('走' + walk);
  return sig.join('→');
}
const out = [];
for (const f of process.argv.slice(2)) {
  const txt = fs.readFileSync(f, 'utf8'), recipe = f.replace(/.*\/v_|_\d+\.txt$/g, '');
  const re = /top (\[.*?\])\s+bot (\[.*?\])/g; let m;
  while ((m = re.exec(txt))) {
    const def = { id: recipe, top: JSON.parse(m[1]), bot: JSON.parse(m[2]) }; const L = E.parse(def), r = E.solve(L); if (!r.path) continue;
    const rc = D.reach(L), u = lab.unused(L, r.path), un = Object.entries(u).filter(([, v]) => v).map(([k, v]) => k + v).join(' ');
    out.push({ recipe, def, n: r.path.length, path: r.path, k: lab.count(L), states: rc.states, dead: rc.dead, un, diff: lab.difficulty(L, r.path, rc.states), sig: signature(L, r.path) });
  }
}
const seen = new Set();
for (const c of out) { const key = JSON.stringify([c.def.top, c.def.bot]); if (seen.has(key)) continue; seen.add(key);
  console.log(`${c.recipe.padEnd(16)} ${String(c.n).padStart(2)}步 解${c.k} 状态${c.states} 死${c.dead} 难${c.diff}${c.un ? ' 闲:' + c.un : ''}\n   ${JSON.stringify(c.def.top)} ${JSON.stringify(c.def.bot)}\n   ${c.path}  ${c.sig}`); }
module.exports = { signature };
