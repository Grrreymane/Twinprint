// 找铅字关的候选：两行的走道关，每边墙那一行嵌一个词，其余东西随机摆，再爬山改良。
// 用法: node tools/findtype.js 配方名 [重启次数=300] [种子=1]
const E = require('../src/engine.js');
let seed = +process.argv[4] || 1;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const ri = n => (rnd() * n) | 0;

// lane：'mirror' 走道贴着镜面（能隔镜交换）/ 'far' 走道在远的那一行。words：[上半场的词, 下半场的词]，'' 表示这边没有。
// items：走道上和墙里再摆的东西（小写样本放进墙那一行，其余放走道）。need：这些必须是必需的（禁用后无解）。
// min / max：解里至少 / 至多出现几次 { type 读字变形, twin 交换, rev 反着走一步, morph 变形 }。
const R = {
  swapPot: { W: 7, lane: 'mirror', words: ['TOP', 'TOP'], items: ['=', 'a', 'A'], len: [7, 14], need: ['type', 'twin'], min: { type: 1, twin: 1 }, max: { morph: 5 } },
  swapBat: { W: 7, lane: 'mirror', words: ['TAB', ''], items: ['~', '~'], len: [7, 14], need: ['type', 'twin', 'bird'], min: { type: 1, twin: 1 }, max: { morph: 4 } },
  revRead: { W: 7, lane: 'far', words: ['TOP', ''], items: ['r', '='], len: [7, 14], need: ['type', 'rev'], min: { type: 1, rev: 1 }, max: { morph: 5 } },
  revRead2: { W: 7, lane: 'mirror', words: ['TOP', 'TOP'], items: ['r', '=', '#'], len: [8, 15], need: ['type', 'rev'], min: { type: 2, rev: 1 }, max: { morph: 6 } },
  revPot: { W: 7, lane: 'far', words: ['TOP', ''], items: ['r'], len: [6, 12], need: ['type', 'rev', 'stone'], min: { type: 1 }, max: { morph: 4 } },
  revPot2: { W: 7, lane: 'far', words: ['TOP', ''], items: ['r', '#'], len: [6, 12], need: ['type', 'rev', 'stone'], min: { type: 1 }, max: { morph: 4 } },
  revPotM: { W: 6, lane: 'mirror', words: ['TOP', 'TOP'], items: ['r'], len: [6, 12], need: ['type', 'rev', 'stone'], min: { type: 1 }, max: { morph: 4 } },
  mixA: { W: 7, lane: 'mirror', words: ['TOP', 'TOP'], items: ['=', 'a', 'A'], len: [8, 12], need: ['type', 'twin'], min: { type: 2, twin: 1 }, max: { morph: 5 } },
  mixB: { W: 7, lane: 'mirror', words: ['ROCK', 'TAB'], items: ['~', 'a', 'A'], len: [8, 12], need: ['type', 'twin'], min: { type: 2, twin: 1 }, max: { morph: 5 } },
  mixC: { W: 7, lane: 'mirror', words: ['BAT', 'TOP'], items: ['~', '=', '#'], len: [8, 12], need: ['type', 'twin'], min: { type: 2, twin: 1 }, max: { morph: 5 } },
  rockBat: { W: 7, lane: 'mirror', words: ['ROCK', 'TAB'], items: ['~', 'a', 'A'], len: [8, 15], need: ['type', 'twin'], min: { type: 2, twin: 1 }, max: { morph: 6 } },
};

const laneRow = (r, h) => r.lane === 'mirror' ? (h === 0 ? 1 : 0) : (h === 0 ? 0 : 1);   // 写出来的第几行是走道
function build(r) {
  const W = r.W, g = [[[], []], [[], []]];
  for (let h = 0; h < 2; h++) for (let row = 0; row < 2; row++) for (let x = 0; x < W; x++) g[h][row].push(row === laneRow(r, h) ? '.' : '#');
  const put = (h, ch, inWall) => { const row = inWall ? 1 - laneRow(r, h) : laneRow(r, h); for (let t = 0; t < 40; t++) { const x = ri(W); if (g[h][row][x] === (inWall ? '#' : '.')) { g[h][row][x] = ch; return; } } };
  for (let h = 0; h < 2; h++) { const w = r.words[h]; if (w) { const x0 = ri(W - w.length + 1); for (let k = 0; k < w.length; k++) g[h][1 - laneRow(r, h)][x0 + k] = '*'; } }
  for (let h = 0; h < 2; h++) { put(h, 'P'); put(h, 'E'); }
  for (const it of r.items) put(ri(2), it, /[sovr]/.test(it));
  return g;
}
const def = (r, g) => ({ id: 'c', top: g[0].map(a => a.join('')), bot: g[1].map(a => a.join('')), type: { top: r.words[0] ? [r.words[0]] : [], bot: r.words[1] ? [r.words[1]] : [] } });
function mutate(r, g0) {
  const g = g0.map(h => h.map(row => row.slice())), W = r.W, h = ri(2), t = rnd();
  if (t < 0.25 && r.words[h]) {   // 把词整块挪一下
    const row = g[h][1 - laneRow(r, h)], n = r.words[h].length, x0 = row.indexOf('*'), x1 = ri(W - n + 1);
    const rest = row.map((ch, x) => ch === '*' ? '#' : ch); if (rest.slice(x1, x1 + n).some(ch => ch !== '#')) return g;
    for (let k = 0; k < n; k++) rest[x1 + k] = '*'; g[h][1 - laneRow(r, h)] = rest; return g;
  }
  const row = laneRow(r, h), i = ri(W), j = ri(W);
  if (t < 0.7) { [g[h][row][i], g[h][row][j]] = [g[h][row][j], g[h][row][i]]; }
  else if (t < 0.85) { const a = g[h][row][i], b = g[1 - h][laneRow(r, 1 - h)][j]; if (!/[PE]/.test(a + b)) { g[h][row][i] = b; g[1 - h][laneRow(r, 1 - h)][j] = a; } }
  else { const ch = g[h][row][i]; if (ch === '.') g[h][row][i] = '#'; else if (ch === '#') g[h][row][i] = '.'; }
  return g;
}
const sol = (d, o) => { try { const x = E.solve(E.parse(d), null, Object.assign({ limit: 120000 }, o)).path; return x == null ? null : x; } catch (e) { return null; } };
function evaluate(r, g) {
  const d = def(r, g); let L; try { L = E.parse(d); } catch (e) { return null; }
  const path = sol(d); if (!path) return null; const n = path.length;
  if (n < r.len[0] || n > r.len[1]) return { score: -100 + n, d, path };
  const c = { type: 0, twin: 0, rev: 0, morph: 0 }; let s = E.initial(L);
  for (const a of path) { const x = E.step(L, s, a); x.ev.forEach((e, h) => { if (e.k === 'morph') { c.morph++; if (e.near.via === 'type') c.type++; if (e.near.via === 'twin') c.twin++; } if (e.k === 'move' && s.f[h] === E.REV && e.dx) c.rev++; }); s = x.s; }
  for (const k in r.min) if (c[k] < r.min[k]) return { score: -50 + n, d, path };
  for (const k in r.max || {}) if (c[k] > r.max[k]) return { score: -40 + n, d, path };
  const noType = { id: 'c', top: d.top.map(x => x.replace(/\*/g, '#')), bot: d.bot.map(x => x.replace(/\*/g, '#')) };
  const tests = { type: () => sol(noType), twin: () => sol(d, { noTwin: true }), rev: () => sol(d, { ban: [4] }), bird: () => sol(d, { ban: [3] }), ball: () => sol(d, { ban: [2] }), stone: () => sol(d, { ban: [1] }) };
  for (const k of r.need) if (tests[k]() !== null) return { score: -30 + n, d, path };
  const turns = [...path].filter((a, i) => i && a !== path[i - 1]).length, walls = (d.top.join('') + d.bot.join('')).split('#').length;
  return { score: (process.env.SHORT ? 20 - Math.abs(n - r.len[0] - 2) : n) + Math.min(turns, 8) * 0.6 + c.twin + c.type - walls * 0.1, d, path, c };
}
function run(name, restarts) {
  const r = R[name], best = new Map();
  for (let k = 0; k < restarts; k++) {
    let g = build(r), ev = evaluate(r, g); if (!ev) continue;
    for (let it = 0; it < 200; it++) { const g2 = mutate(r, g), e2 = evaluate(r, g2); if (e2 && e2.score >= ev.score) { g = g2; ev = e2; } }
    if (ev.score > 0 && ev.c) best.set(JSON.stringify(ev.d), ev);
  }
  const out = [...best.values()].sort((a, b) => b.score - a.score).slice(0, +process.env.TOP || 6);
  for (const e of out) console.log(`${e.score.toFixed(1)}  ${e.path.length} ${e.path} ${JSON.stringify(e.c)}\n   top ${JSON.stringify(e.d.top)}  bot ${JSON.stringify(e.d.bot)}  ${JSON.stringify(e.d.type)}`);
  if (!out.length) console.log('没找到');
}
run(process.argv[2], +process.argv[3] || 300);
