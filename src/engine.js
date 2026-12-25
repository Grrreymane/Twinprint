// 双生拟态 · 规则引擎（浏览器和 Node 共用）
// 坐标用“本地坐标”：y = 0 是贴着镜面的那一行，y 越大离镜面越远。
// 两个半场收到同一个本地指令；下半场只是画的时候上下翻过来。
const Engine = (() => {
  const BLOB = 0, STONE = 1, BALL = 2, BIRD = 3, REV = 4;   // REV：反着走的那个形态，左右颠倒
  const FLOOR = 0, WALL = 1, PIT = 2, GAP = 3, PLATE = 4, DOOR = 5, EXIT = 6, SAMPLE = 7, VOID = 8, SLICK = 9, CRACK = 10, TYPE = 11;
  const DIRS = { L: [-1, 0], R: [1, 0], A: [0, 1], T: [0, -1] };
  const ACTIONS = ['L', 'R', 'A', 'T', 'M'];
  const SAMPLE_CH = { s: STONE, o: BALL, v: BIRD, r: REV };
  const ONCE_CH = { S: STONE, O: BALL, V: BIRD, R: REV };   // 大写：有裂纹的样本，学一次就碎
  // 铅字（v0.8）：地图里连着的一串 `*` 是一个词，词写在关卡的 type 里。挨着它按拟态，就变成这个词说的东西。
  // 真身从左往右读；倒影在镜子里，读出来是反的（TOP 读成 POT）；反着走的形态再反一次。读出来不是词表里的词，就当没有样本。
  const WORDS = { ROCK: STONE, POT: STONE, TOP: BALL, BAT: BIRD };
  // 词块（v0.9，照 Baba Is You）：地上能推的词，排成“名词 IS 性质”就是一条规则，只管这半边。
  // 真身从左往右、从远到近读；倒影在镜子里，横着是从右往左读（竖着在本地坐标里和真身一样，画面上看是从下往上）。
  // 有词块的关里，墙要有 WALL IS STOP 才挡路；墨池默认只有鸟能过，INK IS OPEN 谁都能走、INK IS STOP 鸟也过不去；
  // 门默认看压板，DOOR IS OPEN 一直开、DOOR IS STOP 一直关；出口一直算终点，X IS WIN（或 X IS EXIT）让 X 也算终点；EXIT IS STOP 封住出口。
  const NOUNS = ['WALL', 'INK', 'DOOR', 'EXIT'], PROPS = ['STOP', 'OPEN', 'WIN'];
  const flip = w => w.split('').reverse().join('');
  // 会变的格子（有裂纹的地砖、有裂纹的样本）各占状态里掩码 m 的一位：1 = 已经塌了 / 已经碎了。

  function parse(def) {
    const top = def.top, bot = def.bot;
    const H = top.length, W = top[0].length;
    if (bot.length !== H) throw new Error('上下半场行数不同: ' + def.id);
    const t = [new Uint8Array(W * H), new Uint8Array(W * H)];
    const c = [new Uint8Array(W * H), new Uint8Array(W * H)];
    const d = [new Uint8Array(W * H), new Uint8Array(W * H)];   // 这一格在掩码里是第几位（从 1 数起，0 = 不会变）
    const wd = [new Int8Array(W * H).fill(-1), new Int8Array(W * H).fill(-1)], words = [[], []];   // 铅字：每格属于第几个词；每个词的字和格子
    const wo = [[], []], wp0 = [[], []];   // 词块：每个词块是什么词、开局在哪一格（地图里写数字 1~9，对应关卡的 wl 列表）
    let nd = 0;
    const start = [-1, -1], exit = [-1, -1];
    let channels = 0;
    for (let h = 0; h < 2; h++) {
      // 铅字按地图上写的样子排：从上到下一行行、每行从左往右，一串连着的 * 是一个词
      const rows = h === 0 ? top : bot, list = ((def.type || {})[h === 0 ? 'top' : 'bot']) || [];
      for (let r = 0; r < H; r++) { const y = h === 0 ? H - 1 - r : r, row = rows[r]; let x = 0;
        while (x < W) { if (row[x] !== '*') { x++; continue; } const k = words[h].length, w = list[k], cells = [];
          while (x < W && row[x] === '*') { cells.push(y * W + x); wd[h][y * W + x] = k; x++; }
          if (!w || w.length !== cells.length) throw new Error('铅字的词和格数对不上: ' + def.id + ' ' + (w || '(缺)'));
          words[h].push({ w, cells }); } }
      for (let y = 0; y < H; y++) {
        const row = h === 0 ? top[H - 1 - y] : bot[y];
        if (row.length !== W) throw new Error('行宽不一致: ' + def.id + ' / ' + row);
        for (let x = 0; x < W; x++) {
          const ch = row[x], i = y * W + x;
          if (ch === '.') t[h][i] = FLOOR;
          else if (ch === '#') t[h][i] = WALL;
          else if (ch === '_' || ch === ' ') t[h][i] = VOID;
          else if (ch === '~') t[h][i] = PIT;
          else if (ch === '=') t[h][i] = GAP;
          else if (ch === ':') t[h][i] = SLICK;
          else if (ch === 'x') { t[h][i] = CRACK; d[h][i] = ++nd; }
          else if (ch === '*') t[h][i] = TYPE;
          else if (ch >= '1' && ch <= '9') { const w = (def.wl || [])[ch.charCodeAt(0) - 49]; if (!w) throw new Error('词块没写在 wl 里: ' + def.id + ' ' + ch); t[h][i] = FLOOR; wo[h].push(w); wp0[h].push(i); }
          else if (ch === 'E') { t[h][i] = EXIT; exit[h] = i; }
          else if (ch === 'P') { t[h][i] = FLOOR; start[h] = i; }
          else if (ch in SAMPLE_CH) { t[h][i] = SAMPLE; c[h][i] = SAMPLE_CH[ch]; }
          else if (ch in ONCE_CH) { t[h][i] = SAMPLE; c[h][i] = ONCE_CH[ch]; d[h][i] = ++nd; }
          else if (ch >= 'a' && ch <= 'd') { t[h][i] = PLATE; c[h][i] = ch.charCodeAt(0) - 97; channels = Math.max(channels, c[h][i] + 1); }
          else if (ch >= 'A' && ch <= 'D') { t[h][i] = DOOR; c[h][i] = ch.charCodeAt(0) - 65; channels = Math.max(channels, c[h][i] + 1); }
          else throw new Error('未知字符 ' + ch + ' @ ' + def.id);
        }
      }
      if (start[h] < 0) throw new Error('缺起点: ' + def.id);
      if (exit[h] < 0) throw new Error('缺出口: ' + def.id);
    }
    if (nd > 30) throw new Error('会变的格子太多: ' + def.id);
    const nw = wo[0].length + wo[1].length;
    return { id: def.id, W, H, t, c, d, nd, wd, words, wo, wp0, nw, rule: nw > 0, start, exit, channels, def };
  }

  const initial = L => { const s = { p: [L.start[0], L.start[1]], f: [BLOB, BLOB], m: 0 }; if (L.nw) s.w = [L.wp0[0].slice(), L.wp0[1].slice()]; return s; };
  const clone = s => { const r = { p: [s.p[0], s.p[1]], f: [s.f[0], s.f[1]], m: s.m | 0 }; if (s.w) r.w = [s.w[0].slice(), s.w[1].slice()]; return r; };
  const sameW = (a, b) => !a.w || (a.w[0].every((v, k) => v === b.w[0][k]) && a.w[1].every((v, k) => v === b.w[1][k]));
  const same = (a, b) => a.p[0] === b.p[0] && a.p[1] === b.p[1] && a.f[0] === b.f[0] && a.f[1] === b.f[1] && (a.m | 0) === (b.m | 0) && sameW(a, b);
  // 这半边现在有哪些规则（词块的位置变了才重算）。返回 { has(名词, 性质), list: [[名词, 性质, 用到的词块号...]] }
  function rules(L, s, h) {
    if (!L.rule) return null;
    const key = h + ':' + s.w[h].join(','), cache = L._rc || (L._rc = new Map());
    if (cache.has(key)) return cache.get(key);
    const W = L.W, H = L.H, at = new Int16Array(W * H).fill(-1); s.w[h].forEach((i, k) => { at[i] = k; });
    const set = new Set(), list = [], word = k => L.wo[h][k];
    const dirs = [[h === 0 ? 1 : -1, 0], [0, -1]];   /* 横着：真身往右读，倒影往左读；竖着：从远往近读 */
    for (let i = 0; i < W * H; i++) { const k0 = at[i]; if (k0 < 0 || !NOUNS.includes(word(k0))) continue; const x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of dirs) { const x1 = x + dx, y1 = y + dy, x2 = x + 2 * dx, y2 = y + 2 * dy;
        if (x2 < 0 || x2 >= W || y2 < 0 || y2 >= H) continue; const k1 = at[y1 * W + x1], k2 = at[y2 * W + x2];
        if (k1 < 0 || k2 < 0 || word(k1) !== 'IS') continue; let pr = word(k2); if (pr === 'EXIT') pr = 'WIN'; if (!PROPS.includes(pr)) continue;
        set.add(word(k0) + ' ' + pr); list.push([word(k0), pr, k0, k1, k2]); } }
    const r = { has: (n, p) => set.has(n + ' ' + p), list, at }; cache.set(key, r); return r;
  }
  // 这一格现在是什么：塌了的地砖是墨池，碎了的样本是空地
  const gone = (L, m, h, i) => { const b = L.d[h][i]; return b > 0 && ((m >> (b - 1)) & 1) === 1; };
  const tileAt = (L, m, h, i) => { const k = L.t[h][i]; return gone(L, m, h, i) ? (k === CRACK ? PIT : FLOOR) : k; };
  // 这一格算不算终点：出口一直算；有词块的关里 X IS WIN 让 X 那种格子也算
  const NOUN_OF = { [WALL]: 'WALL', [PIT]: 'INK', [DOOR]: 'DOOR', [EXIT]: 'EXIT' };
  function winCell(L, s, h, i) { if (i === L.exit[h]) return true; const R = rules(L, s, h); if (!R) return false; const n = NOUN_OF[tileAt(L, s.m | 0, h, i)]; return !!n && R.has(n, 'WIN'); }
  const isWin = (L, s) => L.rule ? winCell(L, s, 0, s.p[0]) && winCell(L, s, 1, s.p[1]) : s.p[0] === L.exit[0] && s.p[1] === L.exit[1];

  // CFG 只给设计工具用：birdPress = 鸟也压得动压板（验证“鸟太轻”是不是必需的）。游戏里永远是 false。
  const CFG = { birdPress: false };
  function openMask(L, s) {
    let m = 0;
    for (let h = 0; h < 2; h++) {
      const i = s.p[h];
      if (L.t[h][i] === PLATE && (s.f[h] !== BIRD || CFG.birdPress)) m |= 1 << L.c[h][i];
    }
    return m;
  }
  // 有没有哪只站在关着的门里（门在它头顶关上了）
  function occl(L, s) { const o = openMask(L, s); for (let h = 0; h < 2; h++) { const i = s.p[h]; if (L.t[h][i] === DOOR && !((o >> L.c[h][i]) & 1)) return true; } return false; }

  // R：这半边的规则（有词块的关才有）；occ：哪些格子上有词块（词块对主角来说是挡路的，推它另算）
  function passable(L, h, x, y, f, open, m, R, occ) {
    if (x < 0 || x >= L.W || y < 0 || y >= L.H) return false;
    const i = y * L.W + x;
    if (occ && occ[i] >= 0) return false;
    switch (tileAt(L, m | 0, h, i)) {
      case WALL: return R ? !R.has('WALL', 'STOP') : false;
      case SAMPLE: case VOID: case TYPE: return false;
      case PIT: return R && R.has('INK', 'STOP') ? false : R && R.has('INK', 'OPEN') ? true : f === BIRD;
      case GAP: return f === BALL;
      case DOOR: return R && R.has('DOOR', 'OPEN') ? true : R && R.has('DOOR', 'STOP') ? false : ((open >> L.c[h][i]) & 1) === 1;
      case EXIT: return !(R && R.has('EXIT', 'STOP'));
      default: return true;
    }
  }
  // 词块能不能被推进这一格：地板、出口、压板、打滑的、没塌的裂纹都行；不挡路的墙也行；墨池要 INK IS OPEN；门、样本、矮洞不行
  function wordFits(L, h, x, y, m, R, occ) {
    if (x < 0 || x >= L.W || y < 0 || y >= L.H) return false;
    const i = y * L.W + x; if (occ[i] >= 0) return false;
    switch (tileAt(L, m | 0, h, i)) {
      case FLOOR: case EXIT: case PLATE: case SLICK: case CRACK: return true;
      case WALL: return !R.has('WALL', 'STOP');
      case PIT: return R.has('INK', 'OPEN');
      default: return false;
    }
  }

  const fitsTile = (tile, f) => tile === PIT ? f === BIRD : tile === GAP ? f === BALL : true;

  // 身边能学的东西：先看镜面方向（贴镜时就是镜子对面的另一个自己），再看远侧、左、右。
  // 这只读这一格的铅字，读出什么（真身正着读，倒影反着读，反着走的形态再反一次）
  const readAt = (L, s, h, j) => { const w = L.words[h][L.wd[h][j]].w; return (h === 1) !== (s.f[h] === REV) ? flip(w) : w; };
  function sampleNear(L, s, h) {
    const W = L.W, H = L.H, i = s.p[h], x = i % W, y = (i / W) | 0, c = L.c[h], m = s.m | 0;
    if (y === 0 && s.p[1 - h] === i && s.f[1 - h] !== s.f[h]) return { f: s.f[1 - h], via: 'twin', dx: 0, dy: -1 };
    const look = (j, dx, dy) => {
      const k = tileAt(L, m, h, j);
      if (k === SAMPLE) return { f: c[j], via: 'sample', dx, dy, cell: j };
      if (k === TYPE) { const word = readAt(L, s, h, j); if (word in WORDS) return { f: WORDS[word], via: 'type', dx, dy, cell: j, word }; }
      return null;
    };
    return (y > 0 && look(i - W, 0, -1)) || (y + 1 < H && look(i + W, 0, 1)) || (x > 0 && look(i - 1, -1, 0)) || (x + 1 < W && look(i + 1, 1, 0)) || null;
  }

  // 执行一个指令。返回 { s: 新状态, ev: [上半场事件, 下半场事件], changed }
  function step(L, s0, a) {
    const s = clone(s0), ev = [null, null], m0 = s0.m | 0;
    if (a === 'M') {
      for (let h = 0; h < 2; h++) {
        const near = sampleNear(L, s0, h), cur = s0.f[h];
        if (!near) { ev[h] = { k: 'none' }; continue; }
        const nf = near.f !== cur ? near.f : BLOB;
        if (nf === cur) { ev[h] = { k: 'none', near }; continue; }
        if (!fitsTile(tileAt(L, m0, h, s0.p[h]), nf)) { ev[h] = { k: 'deny', near }; continue; }
        s.f[h] = nf;
        ev[h] = { k: 'morph', from: cur, to: nf, near };
        // 有裂纹的样本：学完（或者靠它变回原形）就碎了，那一格变成空地
        if (near.via === 'sample' && L.d[h][near.cell]) { s.m |= 1 << (L.d[h][near.cell] - 1); ev[h].used = near.cell; }
      }
    } else {
      const [dx0, dy] = DIRS[a], open = openMask(L, s0), W = L.W;
      const dxs = [s0.f[0] === REV ? -dx0 : dx0, s0.f[1] === REV ? -dx0 : dx0], dl = h => dy * W + dxs[h];   // 反着走的那只：左右颠倒
      const n = [0, 0], slam = [false, false], pushed = [null, null];
      const Rs = [rules(L, s0, 0), rules(L, s0, 1)], occs = Rs.map(R => R ? R.at : null);
      for (let h = 0; h < 2; h++) {
        const f = s0.f[h], dx = dxs[h], R = Rs[h], occ = occs[h];
        let x = s0.p[h] % W, y = (s0.p[h] / W) | 0;
        if (f === STONE) continue;
        if (occ && f !== BALL && x + dx >= 0 && x + dx < W && y + dy >= 0 && y + dy < L.H && occ[(y + dy) * W + x + dx] >= 0) {   /* 前面是词块：推一串，最后一块后面能放下才推得动 */
          const chain = []; let cx = x + dx, cy = y + dy;
          while (cx >= 0 && cx < W && cy >= 0 && cy < L.H && occ[cy * W + cx] >= 0) { chain.push(occ[cy * W + cx]); cx += dx; cy += dy; }
          if (wordFits(L, h, cx, cy, m0, R, occ) && passable(L, h, x + dx, y + dy, f, open, m0, R, null)) {
            pushed[h] = chain.map(k => ({ k, from: s0.w[h][k], to: s0.w[h][k] + dy * W + dx })); chain.forEach(k => { s.w[h][k] += dy * W + dx; }); n[h] = 1; }
          continue;
        }
        if (f === BALL) { while (passable(L, h, x + dx, y + dy, f, open, m0, R, occ)) { x += dx; y += dy; n[h]++; } }
        else if (passable(L, h, x + dx, y + dy, f, open, m0, R, occ)) {
          n[h] = 1; x += dx; y += dy;
          // 打滑的地砖：原形踩上去停不下来，一直滑到不滑的格子或者被挡住。鸟是飞的，不受影响。
          if (f === BLOB || f === REV) while (L.t[h][y * W + x] === SLICK && passable(L, h, x + dx, y + dy, f, open, m0, R, occ)) { x += dx; y += dy; n[h]++; }
        }
      }
      // 门要这一步之前和之后都开着才能进：压板上的那位这一步走开了，门就当面关上。
      for (let guard = 0; guard < 4; guard++) {
        for (let h = 0; h < 2; h++) s.p[h] = s0.p[h] + n[h] * dl(h);
        const post = openMask(L, s);
        let cut = false;
        for (let h = 0; h < 2; h++) {
          for (let k = 1; k <= n[h]; k++) {
            const i = s0.p[h] + k * dl(h);
            if (L.t[h][i] === DOOR && !(Rs[h] && Rs[h].has('DOOR', 'OPEN')) && !((post >> L.c[h][i]) & 1)) { n[h] = k - 1; slam[h] = true; cut = true; break; }
          }
        }
        if (!cut) break;
      }
      for (let h = 0; h < 2; h++) {
        s.p[h] = s0.p[h] + n[h] * dl(h);
        const dx = dxs[h];
        ev[h] = s0.f[h] === STONE ? { k: 'stone', dx, dy } : n[h] ? { k: 'move', dx, dy, n: n[h], slam: slam[h] } : { k: 'bump', dx, dy, slam: slam[h] };
        if (pushed[h]) ev[h].push = pushed[h];
        // 有裂纹的地砖：踩过、离开以后就塌成墨池。鸟是飞的，踩不塌；球一路滚过去的都塌。
        if (n[h] && s0.f[h] !== BIRD) for (let k = 0; k < n[h]; k++) {
          const i = s0.p[h] + k * dl(h);
          if (L.t[h][i] === CRACK && !gone(L, s.m, h, i)) { s.m |= 1 << (L.d[h][i] - 1); (ev[h].brk || (ev[h].brk = [])).push(i); }
        }
      }
    }
    return { s, ev, changed: !same(s, s0) };
  }

  // 广度优先求最短解。opts.noMimic：禁用拟态；opts.noTwin：禁用隔镜交换；opts.ban：不许变成这些形态（设计关卡时验证某个机制是不是必需的）；
  // opts.limit：最多看这么多个状态，超了就返回 { path: undefined, over: true }（游戏里判断死路时用，免得卡住）。
  function solve(L, from, opts) {
    opts = opts || {};
    const N = L.W * L.H * 8, M = Math.pow(2, L.nd), acts = opts.noMimic ? ACTIONS.slice(0, 4) : ACTIONS, limit = opts.limit || Infinity;
    const encW = s => { let k = ((s.p[0] * 8 + s.f[0]) * N + (s.p[1] * 8 + s.f[1])) * M + (s.m | 0) + '|';   /* 有词块：同一个词的几块可以互换，按词分组排好再拼 */
      for (let h = 0; h < 2; h++) { const g = {}; s.w[h].forEach((i, j) => { (g[L.wo[h][j]] || (g[L.wo[h][j]] = [])).push(i); }); for (const w of Object.keys(g).sort()) k += w + g[w].sort((a, b) => a - b).join(',') + ';'; k += '/'; }
      return k; };
    const enc = L.nw ? encW : s => ((s.p[0] * 8 + s.f[0]) * N + (s.p[1] * 8 + s.f[1])) * M + (s.m | 0);
    const s0 = from || initial(L);
    const prev = new Map(); prev.set(enc(s0), null);
    let q = [s0], states = 1;
    if (isWin(L, s0)) return { path: '', states };
    while (q.length) {
      const nq = [];
      for (const s of q) {
        const ks = enc(s);
        for (const a of acts) {
          const r = step(L, s, a);
          if (!r.changed) continue;
          if (a === 'M' && (opts.noTwin || opts.ban) && r.ev.some(e => e.k === 'morph' && ((opts.noTwin && e.near.via === 'twin') || (opts.ban && opts.ban.includes(e.to))))) continue;
          if (opts.noOccl && occl(L, r.s)) continue;   // 不许门在谁头顶上关（验证这条规则是不是必需的）
          const k = enc(r.s);
          if (prev.has(k)) continue;
          prev.set(k, [ks, a]); states++;
          if (isWin(L, r.s)) {
            let path = '', kk = k;
            while (prev.get(kk)) { const [pk, pa] = prev.get(kk); path = pa + path; kk = pk; }
            return { path, states };
          }
          if (states > limit) return { path: undefined, states, over: true };
          nq.push(r.s);
        }
      }
      q = nq;
    }
    return { path: null, states };
  }

  return { BLOB, STONE, BALL, BIRD, REV, FLOOR, WALL, PIT, GAP, PLATE, DOOR, EXIT, SAMPLE, VOID, SLICK, CRACK, TYPE, WORDS, NOUNS, PROPS, DIRS, ACTIONS,
    CFG, occl, parse, initial, clone, same, isWin, winCell, rules, openMask, passable, sampleNear, readAt, flip, tileAt, gone, step, solve };
})();
if (typeof module !== 'undefined') module.exports = Engine;
