// 生成器用的快速求解器：把移动预先算成查表，状态压成整数。结果和 Engine.solve 一致（见 selftest）。
const E = require('../src/engine.js');
const DIRK = ['L', 'R', 'A', 'T'];
function tables(L) {
  const N = L.W * L.H, W = L.W, H = L.H, nm = 1 << L.channels;
  const dest = new Int16Array(2 * nm * 4 * 4 * N), doors = new Uint8Array(2 * nm * 4 * 4 * N), press = new Uint8Array(2 * 4 * N), nearS = new Int8Array(2 * N), fits = new Uint8Array(2 * N * 4);
  for (let h = 0; h < 2; h++) {
    for (let i = 0; i < N; i++) {
      const x = i % W, y = (i / W) | 0, t = L.t[h], c = L.c[h];
      let ns = -1;
      if (y > 0 && t[i - W] === E.SAMPLE) ns = c[i - W];
      else if (y + 1 < H && t[i + W] === E.SAMPLE) ns = c[i + W];
      else if (x > 0 && t[i - 1] === E.SAMPLE) ns = c[i - 1];
      else if (x + 1 < W && t[i + 1] === E.SAMPLE) ns = c[i + 1];
      nearS[h * N + i] = ns;
      for (let f = 0; f < 4; f++) {
        fits[(h * N + i) * 4 + f] = t[i] === E.PIT ? +(f === E.BIRD) : t[i] === E.GAP ? +(f === E.BALL) : 1;
        press[(h * 4 + f) * N + i] = (t[i] === E.PLATE && f !== E.BIRD) ? (1 << c[i]) : 0;
        for (let m = 0; m < nm; m++) for (let d = 0; d < 4; d++) {
          const [dx, dy] = E.DIRS[DIRK[d]]; let cx = x, cy = y, dm = 0;
          const go = () => { cx += dx; cy += dy; if (t[cy * W + cx] === E.DOOR) dm |= 1 << c[cy * W + cx]; };
          if (f === E.STONE) { /* 不动 */ }
          else if (f === E.BALL) { while (E.passable(L, h, cx + dx, cy + dy, f, m)) go(); }
          else if (E.passable(L, h, cx + dx, cy + dy, f, m)) go();
          dest[(((h * nm + m) * 4 + f) * 4 + d) * N + i] = cy * W + cx;
          doors[(((h * nm + m) * 4 + f) * 4 + d) * N + i] = dm;
        }
      }
    }
  }
  return { N, W, nm, dest, doors, press, nearS, fits };
}
function solve(L, opts) {
  opts = opts || {};
  const T = tables(L), { N, W, nm, dest, doors, press, nearS, fits } = T, S = N * 4, total = S * S;
  const prev = new Int32Array(total).fill(-1), act = new Uint8Array(total), queue = new Int32Array(total);
  const start = (L.start[0] * 4) * S + L.start[1] * 4;
  const e0 = L.exit[0], e1 = L.exit[1];
  let qh = 0, qt = 0; queue[qt++] = start; prev[start] = start;
  const na = opts.noMimic ? 4 : 5;
  let goal = -1;
  if (L.start[0] === e0 && L.start[1] === e1) goal = start;
  while (qh < qt && goal < 0) {
    const k = queue[qh++], a0 = (k / S) | 0, a1 = k % S, c0 = a0 >> 2, f0 = a0 & 3, c1 = a1 >> 2, f1 = a1 & 3;
    const m = press[(0 * 4 + f0) * N + c0] | press[(1 * 4 + f1) * N + c1];
    for (let a = 0; a < na; a++) {
      let n0c = c0, n0f = f0, n1c = c1, n1f = f1;
      if (a < 4) {
        const i0 = (((0 * nm + m) * 4 + f0) * 4 + a) * N + c0, i1 = (((1 * nm + m) * 4 + f1) * 4 + a) * N + c1;
        n0c = dest[i0]; n1c = dest[i1];
        const dm = doors[i0] | doors[i1];
        if (dm) { const post = press[(0 * 4 + f0) * N + n0c] | press[(1 * 4 + f1) * N + n1c];
          if (dm & ~post) { const r = E.step(L, { p: [c0, c1], f: [f0, f1] }, DIRK[a]); n0c = r.s.p[0]; n1c = r.s.p[1]; } }
      } else {
        const tw = !opts.noTwin && c0 === c1 && c0 < W && f0 !== f1;
        const cd0 = tw ? f1 : nearS[c0], cd1 = tw ? f0 : nearS[N + c1];
        if (cd0 >= 0) { const nf = cd0 !== f0 ? cd0 : 0; if (fits[c0 * 4 + nf]) n0f = nf; }
        if (cd1 >= 0) { const nf = cd1 !== f1 ? cd1 : 0; if (fits[(N + c1) * 4 + nf]) n1f = nf; }
      }
      const nk = (n0c * 4 + n0f) * S + (n1c * 4 + n1f);
      if (prev[nk] >= 0) continue;
      prev[nk] = k; act[nk] = a; queue[qt++] = nk;
      if (n0c === e0 && n1c === e1) { goal = nk; break; }
    }
  }
  if (goal < 0) {
    if (opts.full) { /* 已经遍历完 */ }
    return { path: null, states: qt };
  }
  let path = '', k = goal;
  while (k !== start) { path = 'LRATM'[act[k]] + path; k = prev[k]; }
  return { path, states: qt };
}
module.exports = { solve, tables };
if (require.main === module) {
  // selftest：随机关卡上和 Engine.solve 对比
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const pick = a => a[(rnd() * a.length) | 0];
  let n = 0, solved = 0;
  for (let it = 0; it < 4000; it++) {
    const W = 4 + ((rnd() * 3) | 0), H = 2 + ((rnd() * 3) | 0);
    const mk = () => Array.from({ length: H }, () => Array.from({ length: W }, () => pick('......##~=soavAE'.split('')).replace('E', '.')));
    const g = [mk(), mk()];
    for (const h of [0, 1]) { g[h][(rnd() * H) | 0][(rnd() * W) | 0] = 'P'; let y, x; do { y = (rnd() * H) | 0; x = (rnd() * W) | 0; } while (g[h][y][x] === 'P'); g[h][y][x] = 'E'; }
    const def = { id: 't' + it, top: g[0].map(r => r.join('')).reverse(), bot: g[1].map(r => r.join('')) };
    let L; try { L = E.parse(def); } catch (e) { continue; }
    const a = E.solve(L), b = solve(L); n++;
    if ((a.path == null) !== (b.path == null) || (a.path && a.path.length !== b.path.length)) { console.log('不一致', JSON.stringify(def), a.path, b.path); process.exit(1); }
    if (a.path) { solved++; // 快速解在慢引擎里重放要能赢
      let s = E.initial(L); for (const c of b.path) s = E.step(L, s, c).s; if (!E.isWin(L, s)) { console.log('重放失败', JSON.stringify(def)); process.exit(1); } }
  }
  console.log('selftest ok', n, '关，其中有解', solved);
}
