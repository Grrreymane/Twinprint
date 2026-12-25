// 每关逐个去掉一个物件（换成地板），看最短解怎么变：不变 = 这个物件是多余的。
const E = require('../src/engine.js'), F = require('./fast.js'), LEVELS = require('../src/levels.js');
for (const def of LEVELS) {
  const base = F.solve(E.parse(def)).path.length, notes = [];
  for (const side of ['top', 'bot']) for (let r = 0; r < def[side].length; r++) for (let x = 0; x < def[side][r].length; x++) {
    const ch = def[side][r][x]; if ('.PE'.includes(ch)) continue;
    const d2 = JSON.parse(JSON.stringify(def)); d2[side][r] = d2[side][r].slice(0, x) + '.' + d2[side][r].slice(x + 1);
    const p = F.solve(E.parse(d2)).path; const n = p == null ? '无解' : p.length;
    if (n === base) notes.push(`${side}[${r}][${x}]=${ch} 多余`);
  }
  console.log(def.id.padEnd(4), 'par', String(base).padEnd(3), notes.length ? notes.join('; ') : '每个物件都有用');
}
