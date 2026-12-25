// 每关统计：可达状态里有多少是死路（从那里再也过不了关），并给出走进死路的最短走法
const E = require('../src/engine.js'), LEVELS = require('../src/levels.js');
for (const def of LEVELS) {
  const L = E.parse(def), N = L.W * L.H * 4, enc = s => (s.p[0] * 4 + s.f[0]) * N + (s.p[1] * 4 + s.f[1]);
  const seen = new Map([[enc(E.initial(L)), '']]); let q = [[E.initial(L), '']]; const all = [];
  while (q.length) { const nq = []; for (const [s, path] of q) { all.push([s, path]); for (const a of E.ACTIONS) { const r = E.step(L, s, a); if (!r.changed) continue; const k = enc(r.s); if (seen.has(k)) continue; seen.set(k, path + a); nq.push([r.s, path + a]); } } q = nq; }
  let dead = 0, first = null;
  for (const [s, path] of all) if (E.solve(L, s).path == null) { dead++; if (first == null || path.length < first.length) first = path; }
  console.log(def.id.padEnd(4), '可达', String(all.length).padEnd(5), '死路', String(dead).padEnd(4), first == null ? '' : '最短走进死路: ' + first);
}
