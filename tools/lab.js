// 设计新关用的实验台：node tools/lab.js 文件.js [id...]
// 每关打印：最短解、最短解有几条、状态数、死路数、去掉各机制后的步数，以及最短解逐步的位置和形态。
const E = require('../src/engine.js'), D = require('./design.js');
const FN = ['原', '石', '球', '鸟', '反'];
const key = s => [s.p[0], s.p[1], s.f[0], s.f[1], s.m | 0].join(',');
function count(L) {
  const s0 = E.initial(L); let layer = new Map([[key(s0), { s: s0, n: 1 }]]); const seen = new Set([key(s0)]);
  while (layer.size) { let found = 0; const next = new Map();
    for (const [, { s, n }] of layer) { if (E.isWin(L, s)) { found += n; continue; }
      for (const a of E.ACTIONS) { const r = E.step(L, s, a); if (!r.changed) continue; const k = key(r.s); if (seen.has(k) && !next.has(k)) continue; seen.add(k); const o = next.get(k); if (o) o.n += n; else next.set(k, { s: r.s, n }); } }
    if (found) return found; layer = next; }
  return 0;
}
function trace(L, path) {
  let s = E.initial(L); const W = L.W, pos = (h, s) => { const i = s.p[h]; return `${i % W},${(i / W) | 0}${FN[s.f[h]]}`; };
  const out = [`  起  上${pos(0, s)} 下${pos(1, s)}`];
  for (const a of path) { const r = E.step(L, s, a); const tag = r.ev.map((e, h) => !e ? '' : e.k === 'morph' ? (e.near.via === 'twin' ? '换' : e.to === 0 ? '回' : '学') + (e.used != null ? '碎' : '') : e.k === 'deny' ? '拒' : (e.slam ? '关门' : '') + (e.brk ? '塌' : '')).join('/');
    s = r.s; out.push(`  ${a}  上${pos(0, s)} 下${pos(1, s)}  ${tag}`); }
  return out.join('\n');
}
// 最短解里没碰过的东西：样本没学过、压板没站过、门没穿过、矮洞没钻过、裂纹没塌、墨池没飞过。
// 没碰过的东西要么是摆设，要么只是在堵别的路（Baba 说迷惑物要有用；这里按“尽量别有”处理）。
function unused(L, path) {
  const W = L.W, used = [new Set(), new Set()]; let s = E.initial(L);
  const mark = (h, a, b) => { const ax = a % W, ay = (a / W) | 0, bx = b % W, by = (b / W) | 0, dx = Math.sign(bx - ax), dy = Math.sign(by - ay); let x = ax, y = ay; used[h].add(y * W + x); while (x !== bx || y !== by) { x += dx; y += dy; used[h].add(y * W + x); } };
  for (let h = 0; h < 2; h++) used[h].add(s.p[h]);
  for (const a of path) { const r = E.step(L, s, a);
    r.ev.forEach((e, h) => { if (e && e.near && e.near.cell != null && (e.k === 'morph' || e.k === 'deny')) used[h].add(e.near.cell); if (e && e.brk) e.brk.forEach(i => used[h].add(i)); });
    for (let h = 0; h < 2; h++) if (r.s.p[h] !== s.p[h]) mark(h, s.p[h], r.s.p[h]);
    s = r.s; }
  const out = { sample: 0, plate: 0, door: 0, gap: 0, crack: 0, pit: 0 };
  const key = { [E.SAMPLE]: 'sample', [E.PLATE]: 'plate', [E.DOOR]: 'door', [E.GAP]: 'gap', [E.CRACK]: 'crack', [E.PIT]: 'pit' };
  for (let h = 0; h < 2; h++) for (let i = 0; i < L.W * L.H; i++) { const k = key[L.t[h][i]]; if (k && !used[h].has(i)) out[k]++; }
  return out;
}
// 粗略的难度：步数、拟态和交换的次数、状态数（取对数）、用到几样东西。只用来排顺序时参考。
function difficulty(L, path, states) {
  let s = E.initial(L), morph = 0, twin = 0; const forms = new Set();
  for (const a of path) { const r = E.step(L, s, a); r.ev.forEach(e => { if (e && e.k === 'morph') { morph++; forms.add(e.to); if (e.near.via === 'twin') twin++; } if (e && e.k === 'deny') twin++; }); s = r.s; }
  return +(path.length * 0.6 + morph * 0.8 + twin * 0.6 + Math.log2(states + 1) * 1.2 + forms.size * 0.8).toFixed(1);
}
module.exports = { count, trace, unused, difficulty };
if (require.main !== module) return;
const file = process.argv[2], only = process.argv.slice(3);
const list = require(require('path').resolve(file)).filter(d => !only.length || only.includes(d.id));
for (const def of list) { const L = E.parse(def), r = E.solve(L); const u = r.path ? unused(L, r.path) : {}, un = Object.entries(u).filter(([, v]) => v).map(([k, v]) => k + v).join(' ');
  console.log(`\n${def.id}  最短解${count(L)}条  难度${r.path ? difficulty(L, r.path, D.reach(L).states) : '-'}${un ? '  没用上:' + un : ''}`); D.report(def); if (r.path && process.env.TRACE) console.log(trace(L, r.path)); }
