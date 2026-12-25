// 用法: node tools/trace.js '<level json>' [路径]   打印每一步后的局面
const E = require('../src/engine.js'); const { analyse } = require('./check.js');
const def = JSON.parse(process.argv[2]); def.id = def.id || 'x';
const L = E.parse(def); const o = analyse(def);
console.log(JSON.stringify({ par: o.par, noMimic: o.noMimic, M: o.m, swap: o.swap, forms: o.forms, reach: o.reach, path: o.path }));
const path = process.argv[3] || o.path; if (!path || process.argv[3] === '-') process.exit(0);
const FC = ['@', 'S', 'O', 'V'];
function show(s) {
  const rows = [[], []];
  for (let h = 0; h < 2; h++) for (let y = 0; y < L.H; y++) { let r = ''; for (let x = 0; x < L.W; x++) { const i = y * L.W + x; r += s.p[h] === i ? FC[s.f[h]] : (h === 0 ? def.top[L.H - 1 - y][x] : def.bot[y][x]).replace('P', '.'); } rows[h].push(r); }
  return rows[0].reverse().concat(['-'.repeat(L.W)], rows[1]);
}
let s = E.initial(L); const frames = [show(s)]; const labels = ['start'];
for (const a of path) { s = E.step(L, s, a).s; frames.push(show(s)); labels.push(a); }
for (let i = 0; i < frames.length; i += 10) {
  const chunk = frames.slice(i, i + 10), lab = labels.slice(i, i + 10);
  console.log(lab.map(l => l.padEnd(L.W + 2)).join(''));
  for (let r = 0; r < chunk[0].length; r++) console.log(chunk.map(f => f[r] + '  ').join(''));
  console.log('');
}
console.log('win:', E.isWin(L, s));
