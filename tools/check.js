// 用法: node tools/check.js [levels 文件]   逐关求解并打印指标
const E = require('../src/engine.js');
const FN = ['blob', 'stone', 'ball', 'bird'];
function analyse(def) {
  const L = E.parse(def);
  const r = E.solve(L);
  const out = { id: def.id, par: r.path == null ? null : r.path.length, path: r.path, states: r.states };
  if (r.path == null) return out;
  const nm = E.solve(L, null, { noMimic: true });
  out.noMimic = nm.path == null ? null : nm.path.length;
  // 沿最短解统计
  let s = E.initial(L); const forms = new Set(), used = { swap: 0, morph: 0, m: 0 };
  for (const a of r.path) {
    const q = E.step(L, s, a); s = q.s;
    if (a === 'M') { used.m++; q.ev.forEach(e => { if (e.k === 'morph') { used.morph++; forms.add(FN[e.to]); if (e.near.via === 'twin') used.swap++; } }); }
  }
  out.forms = [...forms].join(','); out.m = used.m; out.swap = used.swap / 2;
  // 全部可达状态数
  out.reach = reach(L);
  return out;
}
function reach(L) {
  const N = L.W * L.H * 4, enc = s => (s.p[0] * 4 + s.f[0]) * N + (s.p[1] * 4 + s.f[1]);
  const seen = new Set([enc(E.initial(L))]); let q = [E.initial(L)];
  while (q.length) { const nq = []; for (const s of q) for (const a of E.ACTIONS) { const r = E.step(L, s, a); if (!r.changed) continue; const k = enc(r.s); if (seen.has(k)) continue; seen.add(k); nq.push(r.s); } q = nq; }
  return seen.size;
}
if (require.main === module) {
  const file = process.argv[2] || 'src/levels.js';
  const LEVELS = require(require('path').resolve(file));
  let bad = 0;
  for (const def of LEVELS) {
    const o = analyse(def);
    console.log(`${o.id.padEnd(8)} par=${String(o.par).padEnd(4)} noMimic=${String(o.noMimic).padEnd(5)} M=${o.m} swap=${o.swap} forms=[${o.forms}] reach=${o.reach}  ${o.path}`);
    if (o.par == null) bad++;
  }
  if (bad) { console.log('无解关卡数: ' + bad); process.exit(1); }
}
module.exports = { analyse, reach };
