// 找词块关的候选：随机摆墙、起点、出口、词块和别的东西，再爬山改良；只留“词块真有用”的。
// 用法: node tools/findrule.js 配方名 [重启次数=150] [种子=1]
const E = require('../src/engine.js');
let seed = +process.argv[4] || 1;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const ri = n => (rnd() * n) | 0;

// wl：这关用到的词；words：两边各摆哪些词（写 wl 里的序号，从 0 数）；items：再随机摆的东西；walls：每边墙数范围；sym：墙两边对称
// len：最短解步数范围；need：这些必须成立（'rule' 词块换成墙和换成地板都无解；'make' 解里出现了开局没有的规则；'break' 解里拆掉了开局有的规则；
//   'mimic' 不拟态无解；'twin' 不交换无解）；want：解里必须出现的规则（'h:名词 性质'，h 是 0 上 1 下）
const R = {
  make: { W: 5, H: 3, wl: ['WALL', 'IS', 'STOP'], words: [[0, 1, 2], [0, 1, 2]], items: [], walls: [2, 4], sym: true, len: [6, 12], need: ['rule', 'make'], want: ['1:WALL STOP'] },
  ink: { W: 5, H: 3, wl: ['INK', 'IS', 'OPEN'], words: [[0, 1, 2], [0, 1, 2]], items: [['~', 0], ['~', 1], ['~', 0], ['~', 1]], walls: [0, 2], sym: true, len: [6, 12], need: ['rule'], want: [] },
  inkMake: { W: 5, H: 3, wl: ['INK', 'IS', 'OPEN'], words: [[0, 1, 2], [0, 1, 2]], items: [['~', 0], ['~', 1], ['~', 1]], walls: [0, 2], sym: true, len: [6, 12], need: ['rule', 'make'], want: ['1:INK OPEN'] },
  door: { W: 6, H: 3, wl: ['DOOR', 'IS', 'OPEN'], words: [[0, 1, 2], [0, 1, 2]], items: [['A', 0], ['a', 1], ['A', 1], ['a', 0]], walls: [2, 5], sym: true, len: [6, 13], need: ['rule'], want: [] },
  win: { W: 5, H: 3, wl: ['WALL', 'IS', 'WIN', 'STOP'], words: [[0, 1, 2], [0, 1, 3]], items: [], walls: [2, 4], sym: true, len: [6, 12], need: ['rule'], want: ['0:WALL WIN'] },
  winB: { W: 5, H: 3, wl: ['WALL', 'IS', 'WIN'], words: [[0, 1, 2], [0, 1, 2]], items: [], walls: [2, 4], sym: true, len: [6, 12], need: ['rule'], want: ['1:WALL WIN'] },
  mimic: { W: 6, H: 3, wl: ['WALL', 'IS', 'STOP'], words: [[0, 1, 2], [0, 1, 2]], items: [['s', -1], ['=', -1]], walls: [2, 5], sym: true, len: [7, 14], need: ['rule', 'mimic'], want: [] },
  ball: { W: 6, H: 3, wl: ['WALL', 'IS', 'STOP'], words: [[0, 1, 2], [0, 1, 2]], items: [['o', -1]], walls: [2, 5], sym: true, len: [7, 14], need: ['rule', 'mimic', 'make'], want: [] },
  exitStop: { W: 5, H: 3, wl: ['EXIT', 'IS', 'STOP', 'WALL', 'WIN'], words: [[0, 1, 2, 3, 4], [0, 1, 2, 3, 4]], items: [], walls: [1, 3], sym: true, len: [7, 14], need: ['rule'], want: [] },
};

function build(r) {
  const { W, H } = r, N = W * H, g = [Array(N).fill('.'), Array(N).fill('.')];
  const nw = r.walls[0] + ri(r.walls[1] - r.walls[0] + 1);
  for (let k = 0; k < nw; k++) { const i = ri(N); g[0][i] = '#'; g[1][r.sym ? i : ri(N)] = '#'; }
  const put = (h, ch) => { for (let t = 0; t < 60; t++) { const i = ri(N); if (g[h][i] === '.') { g[h][i] = ch; return; } } };
  for (let h = 0; h < 2; h++) { put(h, 'P'); put(h, 'E'); r.words[h].forEach(k => put(h, String(k + 1))); }
  for (const [ch, hh] of r.items) put(hh < 0 ? ri(2) : hh, ch);
  return g;
}
const rows = (r, a) => { const out = []; for (let y = 0; y < r.H; y++) out.push(a.slice(y * r.W, y * r.W + r.W).join('')); return out; };
const def = (r, g) => ({ id: 'c', wl: r.wl, top: rows(r, g[0]), bot: rows(r, g[1]) });
function mutate(r, g0) {
  const g = [g0[0].slice(), g0[1].slice()], N = r.W * r.H, h = ri(2), t = rnd(), i = ri(N), j = ri(N);
  if (t < 0.55) [g[h][i], g[h][j]] = [g[h][j], g[h][i]];
  else if (t < 0.8) { const a = g[h][i]; if (a === '.' || a === '#') { const b = a === '.' ? '#' : '.'; g[h][i] = b; if (r.sym && (g[1 - h][i] === '.' || g[1 - h][i] === '#')) g[1 - h][i] = b; } }
  else { [g[0][i], g[1][j]] = [g[1][j], g[0][i]]; if (!/[1-9]/.test(g[0][i] + g[1][j]) && /[PE]/.test(g[0][i] + g[1][j])) [g[0][i], g[1][j]] = [g[1][j], g[0][i]]; }
  return g;
}
const sol = (d, o) => { try { const x = E.solve(E.parse(d), null, Object.assign({ limit: 25000 }, o)); return x.path == null ? null : x.path; } catch (e) { return null; } };
function evaluate(r, g) {
  const d = def(r, g); let L; try { L = E.parse(d); } catch (e) { return null; }
  if (L.wo[0].length !== r.words[0].length || L.wo[1].length !== r.words[1].length || L.start[0] < 0) return null;
  const path = sol(d); if (!path) return null; const n = path.length;
  if (n < r.len[0] || n > r.len[1]) return { score: -100 + n, d, path };
  let s = E.initial(L); const sig = s => [0, 1].map(h => E.rules(L, s, h).list.map(x => h + ':' + x[0] + ' ' + x[1])).flat();
  const start = new Set(sig(s)), seen = new Set(start); let pushes = 0, made = 0, broke = 0, prev = start;
  for (const a of path) { const x = E.step(L, s, a); if (x.ev.some(e => e.push)) pushes++; const now = new Set(sig(x.s)); for (const q of now) { seen.add(q); if (!prev.has(q)) made++; } for (const q of prev) if (!now.has(q)) broke++; prev = now; s = x.s; }
  for (const w of r.want) if (!seen.has(w)) return { score: -60 + n, d, path };
  const swap = f => Object.assign({}, d, { top: d.top.map(f), bot: d.bot.map(f) });
  const checks = {
    rule: () => !sol(swap(x => x.replace(/[1-9]/g, '#'))) && !sol(swap(x => x.replace(/[1-9]/g, '.'))),
    make: () => made > 0, break: () => broke > 0,
    mimic: () => !sol(d, { noMimic: true }), twin: () => !sol(d, { noTwin: true }),
  };
  for (const k of r.need) if (!checks[k]()) return { score: -30 + n, d, path };
  const walls = (d.top.join('') + d.bot.join('')).split('#').length - 1;
  const turns = [...path].filter((a, i) => i && a !== path[i - 1]).length;
  const score = 20 - Math.abs(n - r.len[0] - 2) + Math.min(turns, 6) * 0.5 + Math.min(made + broke, 4) - walls * 0.15 - pushes * 0.2;
  return { score, d, path, info: { pushes, made, broke } };
}
function run(name, restarts) {
  const r = R[name], best = new Map();
  for (let k = 0; k < restarts; k++) {
    let g = build(r), ev = evaluate(r, g); if (!ev) continue;
    for (let it = 0; it < 160; it++) { const g2 = mutate(r, g), e2 = evaluate(r, g2); if (e2 && e2.score >= ev.score) { g = g2; ev = e2; } }
    if (ev.score > 0 && ev.info) best.set(JSON.stringify(ev.d), ev);
  }
  const out = [...best.values()].sort((a, b) => b.score - a.score).slice(0, +process.env.TOP || 5);
  for (const e of out) console.log(`${e.score.toFixed(1)}  ${e.path.length} ${e.path} ${JSON.stringify(e.info)}\n   top ${JSON.stringify(e.d.top)}  bot ${JSON.stringify(e.d.bot)}`);
  if (!out.length) console.log('没找到');
}
run(process.argv[2], +process.argv[3] || 150);
