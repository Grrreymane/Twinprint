// 用法: node tools/try.js '<json>' ...   打印最短解，以及禁用拟态 / 禁用隔镜交换时还有没有解
const E = require('../src/engine.js'), F = require('./fast.js');
for (const a of process.argv.slice(2)) {
  const def = JSON.parse(a); def.id = def.id || 'x'; const L = E.parse(def);
  const r = F.solve(L), nm = F.solve(L, { noMimic: true }), nt = F.solve(L, { noTwin: true });
  const len = x => x.path == null ? '无解' : x.path.length + ' ' + x.path;
  console.log(`${def.id}: 最短 ${len(r)} | 不拟态 ${len(nm)} | 不交换 ${len(nt)}`);
}
