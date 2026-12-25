// 关卡生成器：随机起点 + 爬山，求解器打分。用法: node tools/gen.js '<json 配置>'
const E = require('../src/engine.js');
const F = require('./fast.js');
const cfg = Object.assign({ W: 5, H: 3, seeds: 40, iters: 1500, wall: 0.12, feats: '', need: {}, parMax: 22, top: 8, seed: 1,
  wM: 2, wSwap: 4, wObj: 0.5, wAnom: 0.8, wWall: 0.25, symStart: true }, JSON.parse(process.argv[2] || '{}'));
let seed = cfg.seed * 7919 + 13; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const ri = n => (rnd() * n) | 0, pick = a => a[ri(a.length)];
const FN = ['blob', 'stone', 'ball', 'bird'];
const feats = cfg.feats.split('').filter(Boolean);   // 允许出现的特殊格: s o v ~ = a A b B
function toDef(g) { return { id: 'g', top: g[0].map(r => r.join('')).reverse(), bot: g[1].map(r => r.join('')) }; }
function find(g, h, ch) { for (let y = 0; y < cfg.H; y++) for (let x = 0; x < cfg.W; x++) if (g[h][y][x] === ch) return [y, x]; return null; }
function randomLevel() {
  const base = Array.from({ length: cfg.H }, () => Array.from({ length: cfg.W }, () => rnd() < cfg.wall ? '#' : '.'));
  const g = [base.map(r => r.slice()), base.map(r => r.slice())];
  const py = ri(cfg.H), px = ri(cfg.W);
  for (const h of [0, 1]) { g[h][py][px] = 'P'; let y, x; do { y = ri(cfg.H); x = ri(cfg.W); } while (g[h][y][x] === 'P'); g[h][y][x] = 'E'; }
  const k = 1 + ri(Math.max(1, feats.length));
  for (let i = 0; i < k && feats.length; i++) mutate(g, 3);
  return g;
}
function freeCell(g, h) { for (let i = 0; i < 50; i++) { const y = ri(cfg.H), x = ri(cfg.W); if (g[h][y][x] !== 'P' && g[h][y][x] !== 'E') return [y, x]; } return null; }
function mutate(g, force) {
  const op = force || (cfg.ops ? pick(cfg.ops) : 1 + ri(7));
  if (op === 1) { const c = freeCell(g, 0); if (!c) return; const [y, x] = c; if (g[1][y][x] === 'P' || g[1][y][x] === 'E') return; const v = g[0][y][x] === '#' ? '.' : '#'; g[0][y][x] = v; g[1][y][x] = v; }
  else if (op === 2) { const h = ri(2), c = freeCell(g, h); if (!c) return; const [y, x] = c; g[h][y][x] = g[h][y][x] === '#' ? '.' : '#'; }
  else if (op === 3) { if (!feats.length) return mutate(g, 2); const ch = pick(feats), both = rnd() < 0.35, h = ri(2), c = freeCell(g, h); if (!c) return; const [y, x] = c; g[h][y][x] = ch;
    if (both && g[1 - h][y][x] !== 'P' && g[1 - h][y][x] !== 'E') g[1 - h][y][x] = ch; }
  else if (op === 4) { const h = ri(2), c = freeCell(g, h); if (!c) return; const [y, x] = c; g[h][y][x] = '.'; }
  else if (op === 5) { const h = ri(2), e = find(g, h, 'E'), c = freeCell(g, h); if (!c) return; g[h][e[0]][e[1]] = '.'; g[h][c[0]][c[1]] = 'E'; }
  else if (op === 6) { const p0 = find(g, 0, 'P'), p1 = find(g, 1, 'P');
    if (cfg.symStart) { for (let i = 0; i < 30; i++) { const y = ri(cfg.H), x = ri(cfg.W); if (g[0][y][x] !== 'E' && g[1][y][x] !== 'E' ) { g[0][p0[0]][p0[1]] = '.'; g[1][p1[0]][p1[1]] = '.'; g[0][y][x] = 'P'; g[1][y][x] = 'P'; break; } } }
    else { const h = ri(2), p = h ? p1 : p0, c = freeCell(g, h); if (!c) return; g[h][p[0]][p[1]] = '.'; g[h][c[0]][c[1]] = 'P'; } }
  else { const h = ri(2), a = freeCell(g, h), b = freeCell(g, h); if (!a || !b) return; const t = g[h][a[0]][a[1]]; g[h][a[0]][a[1]] = g[h][b[0]][b[1]]; g[h][b[0]][b[1]] = t; }
}
function evaluate(g) {
  let L; try { L = E.parse(toDef(g)); } catch (e) { return null; }
  const r = F.solve(L); if (!r.path) return null;
  const need = cfg.need, o = { par: r.path.length, path: r.path }; let viol = 0;
  if (need.mimic !== false && feats.some(c => 'sov'.includes(c))) { if (F.solve(L, { noMimic: true }).path) viol += 2; }
  let s = E.initial(L), M = 0, swaps = 0, amb = 0; const forms = new Set();
  for (const a of r.path) {
    if (a === 'M') { M++; for (let h = 0; h < 2; h++) { // 歧义：身边有两种不同的可学对象
        const i = s.p[h], x = i % L.W, y = (i / L.W) | 0, set = new Set();
        [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([dx, dy]) => { const X = x + dx, Y = y + dy; if (X >= 0 && X < L.W && Y >= 0 && Y < L.H && L.t[h][Y * L.W + X] === E.SAMPLE) set.add(L.c[h][Y * L.W + X]); });
        if (y === 0 && s.p[1 - h] === i && s.f[1 - h] !== s.f[h]) set.add('tw');
        if (set.size > 1) amb++; } }
    const q = E.step(L, s, a); s = q.s;
    if (a === 'M') q.ev.forEach(e => { if (e.k === 'morph') { forms.add(FN[e.to]); if (e.near.via === 'twin') swaps += 0.5; } });
  }
  if (amb) viol += 2;
  for (const f of need.forms || []) if (!forms.has(f)) viol++;
  if (need.swap && swaps < need.swap) viol++;
  if (need.noSwap && swaps > 0) viol++;
  if (need.minM && M < need.minM) viol++;
  if (need.maxPar && o.par > need.maxPar) viol++;
  if (need.minPar && o.par < need.minPar) viol++;
  if (need.exitDiff && L.exit[0] === L.exit[1]) viol++;
  if (need.maxM && M > need.maxM) viol++;
  let walls = 0, objs = 0, anom = 0;
  for (let y = 0; y < cfg.H; y++) for (let x = 0; x < cfg.W; x++) {
    const a = g[0][y][x], b = g[1][y][x];
    for (const c of [a, b]) { if (c === '#') walls++; else if (c !== '.' && c !== 'P' && c !== 'E') objs++; }
    const solid = c => c === '#' || 'sov'.includes(c);
    if (a !== b && !(solid(a) && solid(b))) anom++;
  }
  if (need.has) { const all = g[0].flat().join('') + g[1].flat().join(''); for (const ch of need.has) if (!all.includes(ch)) viol++; }
  if (need.minAnom && anom < need.minAnom) viol++;
  if (need.maxAnom != null && anom > need.maxAnom) viol++;
  if (need.maxObjs != null && objs > need.maxObjs) viol++;
  if (need.maxWalls != null && walls > need.maxWalls) viol++;
  o.M = M; o.swaps = swaps; o.forms = [...forms]; o.walls = walls; o.objs = objs; o.anom = anom;
  o.score = Math.min(o.par, cfg.parMax) + cfg.wM * Math.min(M, 6) + cfg.wSwap * swaps - cfg.wObj * objs - cfg.wAnom * anom - cfg.wWall * walls - 25 * viol; o.viol = viol;
  return o;
}
const cp = g => [g[0].map(r => r.slice()), g[1].map(r => r.slice())];
function cleanup(g, ev) {
  // 去掉不影响最短解的格子；能对称的地方改回对称
  let changed = true;
  while (changed) {
    changed = false;
    for (const h of [0, 1]) for (let y = 0; y < cfg.H; y++) for (let x = 0; x < cfg.W; x++) {
      const c = g[h][y][x]; if (c === '.' || c === 'P' || c === 'E') continue;
      const o = g[1 - h][y][x];
      for (const rep of (o !== c && o !== 'P' && o !== 'E' ? [o, '.'] : ['.'])) {
        if (rep === c) continue;
        g[h][y][x] = rep; const e2 = evaluate(g);
        if (e2 && e2.par === ev.par && e2.score >= ev.score) { ev = e2; changed = true; break; }
        g[h][y][x] = c;
      }
    }
  }
  return ev;
}
const results = new Map();
for (let sd = 0; sd < cfg.seeds; sd++) {
  let g = null, ev = null;
  if (cfg.init) { g = [cfg.init.top.slice().reverse().map(r => r.split('')), cfg.init.bot.map(r => r.split(''))]; cfg.H = g[0].length; cfg.W = g[0][0].length; ev = evaluate(g); if (!ev) { for (let t = 0; t < 3000 && !ev; t++) { const g2 = cp(g); mutate(g2); mutate(g2); ev = evaluate(g2); if (ev) g = g2; } } }
  else for (let t = 0; t < 2000 && !ev; t++) { g = randomLevel(); ev = evaluate(g); }
  if (!ev) continue;
  for (let it = 0; it < cfg.iters; it++) {
    const g2 = cp(g); mutate(g2); if (rnd() < 0.3) mutate(g2);
    const e2 = evaluate(g2);
    if (e2 && e2.score >= ev.score) { g = g2; ev = e2; }
  }
  ev = cleanup(g, ev);
  const def = toDef(g); results.set(def.top.join('|') + '/' + def.bot.join('|'), { def, ev });
}
const arr = [...results.values()].filter(r => !r.ev.viol).sort((a, b) => b.ev.score - a.ev.score).slice(0, cfg.top);
for (const { def, ev } of arr) {
  console.log(`score=${ev.score.toFixed(1)} par=${ev.par} M=${ev.M} swaps=${ev.swaps} forms=${ev.forms} walls=${ev.walls} objs=${ev.objs} anom=${ev.anom}  ${ev.path}`);
  console.log(def.top.map(r => '   ' + r).join('\n')); console.log('   ' + '-'.repeat(cfg.W)); console.log(def.bot.map(r => '   ' + r).join('\n'));
  console.log('   ' + JSON.stringify({ top: def.top, bot: def.bot }));
}
