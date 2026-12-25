// 找“死区”：在所有走得到的状态里，某一边的主角从来没经过（含滚过、飞过）的格子。
// 这些格子画在图上像路，其实到不了，试玩员反映会干扰读图。--fix 时把它们换成墙（样本不动）。
// 另外查“复印是不是必需的”：不允许出现“抖了一下没变成”的情况再解一次，步数一样就说明复印不是必需的。
const E = require('../src/engine.js');
function reachCells(L) {
  const W = L.W, seen = new Set(), used = [new Set(), new Set()], key = s => [s.p[0], s.p[1], s.f[0], s.f[1], s.m | 0].join(',');
  const mark = (h, a, b) => { const ax = a % W, ay = (a / W) | 0, bx = b % W, by = (b / W) | 0, dx = Math.sign(bx - ax), dy = Math.sign(by - ay); let x = ax, y = ay; used[h].add(y * W + x); while (x !== bx || y !== by) { x += dx; y += dy; used[h].add(y * W + x); } };
  let q = [E.initial(L)]; seen.add(key(q[0])); used[0].add(q[0].p[0]); used[1].add(q[0].p[1]);
  while (q.length) { const nq = []; for (const s of q) { if (E.isWin(L, s)) continue; for (const a of E.ACTIONS) { const r = E.step(L, s, a); if (!r.changed) continue; for (let h = 0; h < 2; h++) if (r.s.p[h] !== s.p[h]) mark(h, s.p[h], r.s.p[h]); const k = key(r.s); if (!seen.has(k)) { seen.add(k); nq.push(r.s); } } } q = nq; }
  return used;
}
function dead(L) {
  const used = reachCells(L), out = [[], []];
  for (let h = 0; h < 2; h++) for (let i = 0; i < L.W * L.H; i++) { const t = L.t[h][i]; if (t === E.WALL || t === E.SAMPLE || t === E.VOID) continue; if (!used[h].has(i)) out[h].push(i); }
  return out;
}
function noCopyLen(L) {   // 不许“抖了一下没变成”的最短解
  const key = s => [s.p[0], s.p[1], s.f[0], s.f[1], s.m | 0].join(','); let q = [E.initial(L)], seen = new Set([key(q[0])]), d = 0;
  while (q.length) { const nq = []; for (const s of q) { if (E.isWin(L, s)) return d; for (const a of E.ACTIONS) { const r = E.step(L, s, a); if (!r.changed) continue; if (r.ev.some(e => e && e.k === 'deny')) continue; const k = key(r.s); if (!seen.has(k)) { seen.add(k); nq.push(r.s); } } } q = nq; d++; }
  return null;
}
function fixDef(def) {   // 死区换成墙；地图字符按屏幕上的样子写，top 的第 r 行是本地 y = H-1-r
  const L = E.parse(def), dz = dead(L), H = L.H, W = L.W;
  const rows = [def.top.map(r => r.split('')), def.bot.map(r => r.split(''))];
  for (let h = 0; h < 2; h++) for (const i of dz[h]) { const x = i % W, y = (i / W) | 0, r = h === 0 ? H - 1 - y : y; rows[h][r][x] = '#'; }
  return Object.assign({}, def, { top: rows[0].map(r => r.join('')), bot: rows[1].map(r => r.join('')) });
}
module.exports = { dead, noCopyLen, fixDef };
if (require.main === module) {
  const LV = require('../src/levels.js');
  LV.forEach((d, k) => { const L = E.parse(d), dz = dead(L), n = dz[0].length + dz[1].length, r = E.solve(L).path;
    let copyNote = ''; let s = E.initial(L), hasDeny = false; for (const a of r) { const x = E.step(L, s, a); if (x.ev.some(e => e && e.k === 'deny')) hasDeny = true; s = x.s; }
    if (hasDeny) { const nc = noCopyLen(L); copyNote = nc === r.length ? '  复印不是必需的（不复印也是 ' + nc + ' 步）' : nc == null ? '  复印必需' : '  不复印要 ' + nc + ' 步'; }
    if (n || copyNote) console.log(String(k + 1).padStart(2), d.id.padEnd(11), n ? '死区 ' + n + ' 格（上 ' + dz[0].length + '，下 ' + dz[1].length + '）' : '', copyNote); });
}
