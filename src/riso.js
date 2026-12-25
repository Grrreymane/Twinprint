// 双生拟态 · 画法（孔版印刷）。米色纸上只有黑、朱红、钴蓝三色：上半场是红色的原稿，沿镜面一折一压，下半场印出蓝色的那一面。
// 本地坐标：y 从镜面往外增大，所以下半场的一切都是上半场上下翻过去的样子（墙上的字也是）。
// 主角的画法集中在 critter() 里，是照用户给的设计图用代码重画的；以后要换成位图素材，只改这一个函数。
const RISO = (() => {
  'use strict';
  const E = Engine, TAU = Math.PI * 2, INK = '#171412', PAPER = '#F4EAD6', RED = '#F2603A', BLUE = '#2D44D8', OVER = '#4B2A7A';
  const ink = h => h ? BLUE : RED, lerp = (a, b, t) => a + (b - a) * t, cl = (v, a, b) => v < a ? a : v > b ? b : v, out3 = t => 1 - Math.pow(1 - t, 3);
  function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const cellSeed = (h, x, y, k) => h * 7919 + x * 131 + y * 17 + (k || 0) * 977 + 5;
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else { ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); } }
  function poly(ctx, pts, k) {   // 棱角略微磨圆的多边形
    const n = pts.length; ctx.beginPath();
    for (let i = 0; i < n; i++) { const p = pts[(i + n - 1) % n], q = pts[i], r = pts[(i + 1) % n];
      const ax = lerp(q[0], p[0], k), ay = lerp(q[1], p[1], k), bx = lerp(q[0], r[0], k), by = lerp(q[1], r[1], k);
      if (i === 0) ctx.moveTo(ax, ay); else ctx.lineTo(ax, ay); ctx.quadraticCurveTo(q[0], q[1], bx, by); }
    ctx.closePath();
  }
  function dry(ctx, x0, y0, x1, y1, u, seed, col, n, len) {   // 干刷：一排朝右上的短笔触
    const r = rng(seed); ctx.strokeStyle = col; ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), l = (len || 8) * u * (0.4 + r()); ctx.globalAlpha = 0.35 + r() * 0.5; ctx.lineWidth = (0.6 + r() * 1.1) * u; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l, y + l * 0.35); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  function diamond(ctx, x, y, s) { ctx.beginPath(); ctx.moveTo(x, y + 0.062 * s); ctx.lineTo(x + 0.04 * s, y); ctx.lineTo(x, y - 0.062 * s); ctx.lineTo(x - 0.04 * s, y); ctx.closePath(); }
  const fillPoly = (ctx, pts, col) => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };

  // ---------- 主角 ----------
  // 照用户给的设计图（01）画的：一团软软的东西，左边鼓起一个头、右边拖着一截，底下三个小圆脚；一大一小两只眼睛朝右看，一点笑。
  // 拟态成方块（右上角削掉一块的圆角方）或球，眼睛和嘴都留着，颜色始终是自己的。身体是一整块平涂加几道飞白，没有暗面。
  // 单位坐标：y 向上，原点在脚下正中。
  const DROP = [-0.069, 0.568, 0.07, 0.568, 0.15, 0.44, 0.25, 0.385, 0.33, 0.34, 0.452, 0.31, 0.452, 0.185,   /* 头 → 鞍 → 右边那一截 */
    0.452, 0.07, 0.4, 0, 0.318, 0, 0.22, 0, 0.175, 0.062, 0.136, 0.062, 0.097, 0.062, 0.07, 0, -0.027, 0,              /* 右脚，缺口，中间的脚 */
    -0.12, 0, -0.148, 0.062, -0.186, 0.062, -0.224, 0.062, -0.26, 0, -0.35, 0,                                         /* 缺口，左脚 */
    -0.42, 0, -0.452, 0.06, -0.452, 0.151, -0.452, 0.36, -0.3, 0.568, -0.069, 0.568];
  const PATH = {
    drop(ctx, wf) {   /* wf：把每个控制点挪一下的函数（蠕动时用），不给就是原样 */
      let p = DROP; if (wf) { p = []; for (let i = 0; i < DROP.length; i += 2) { const q = wf(DROP[i], DROP[i + 1]); p.push(q[0], q[1]); } }
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 6) ctx.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]); ctx.closePath();
    },
    block(ctx) { ctx.beginPath(); ctx.moveTo(0, 0.638); ctx.arcTo(0.181, 0.638, 0.336, 0.496, 0.03); ctx.arcTo(0.336, 0.496, 0.336, 0, 0.03); ctx.arcTo(0.336, 0, 0, 0, 0.1); ctx.arcTo(-0.336, 0, -0.336, 0.638, 0.1); ctx.arcTo(-0.336, 0.638, 0, 0.638, 0.1); ctx.closePath(); },
    ball(ctx) { ctx.beginPath(); ctx.arc(0, 0.34, 0.34, 0, TAU); },
    bird(ctx) { ctx.beginPath(); ctx.ellipse(0.02, 0.36, 0.31, 0.225, 0, 0, TAU); },
  };
  // 鸟多出来的两样：尾巴，和绕着肩膀扇的翅膀（a 是翅膀抬起的角度）
  function birdTail(ctx) { ctx.beginPath(); ctx.moveTo(-0.2, 0.44); ctx.lineTo(-0.5, 0.54); ctx.lineTo(-0.43, 0.38); ctx.lineTo(-0.5, 0.25); ctx.lineTo(-0.2, 0.29); ctx.closePath(); }
  function birdWing(ctx, a) { ctx.save(); ctx.translate(-0.02, 0.5); ctx.rotate(a || 0); ctx.beginPath(); ctx.moveTo(0.1, -0.04); ctx.bezierCurveTo(0.02, 0.16, -0.24, 0.34, -0.38, 0.3); ctx.bezierCurveTo(-0.3, 0.16, -0.2, 0.02, -0.08, -0.08); ctx.closePath(); ctx.restore(); }
  // face：大眼睛的圆心；sh：脚下那道影子的半宽；box：身体的范围（撒飞白用）
  const META = {
    drop: { face: [-0.067, 0.324], sh: 0.45, box: [-0.45, 0.02, 0.45, 0.56] },
    block: { face: [-0.052, 0.343], sh: 0.34, box: [-0.33, 0.02, 0.33, 0.63] },
    ball: { face: [-0.032, 0.348], sh: 0.29, box: [-0.33, 0.02, 0.33, 0.67] },
    bird: { face: [-0.035, 0.395], sh: 0.24, box: [-0.28, 0.15, 0.32, 0.58], hover: 0.14 },   // hover：平时离地多高
  };
  // 蠕动时身体怎么变形。g：{ d 往哪边走(±1), ext 比平时长出多少, flat 压低几成, arch 背上拱起几成, at 拱在身体的哪一段(0 尾 ~ 1 头), lf、lr 前脚和后脚抬多高 }
  // 拉长的时候前半截伸得多、后半截伸得少，像先探出去一只脚。
  const sm = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); };
  function crawlWarp(g) {
    if (g.tall != null) return (x, y) => { const t = cl(y / 0.568, 0, 1); return [x * (1 - g.thin * sm(t * 1.6)), y + g.tall * 0.568 * Math.pow(t, 1.5)]; };   /* 竖着走：脚不变，往上越来越细长（tall 高出几成，thin 上面收窄几成） */
    return (x, y) => {
      const s = cl((g.d * x + 0.452) / 0.904, 0, 1), t = (s - g.at) / 0.34, up = g.lf * sm((s - 0.45) / 0.4) + g.lr * sm((0.55 - s) / 0.4);
      return [x + g.d * g.ext / 2 * (2 * Math.pow(s, 1.5) - 1), y * (1 - g.flat + g.arch * Math.exp(-t * t)) + up * (1 - y / 0.6)];
    };
  }
  const SHAPE = f => f === E.STONE ? 'block' : f === E.BALL ? 'ball' : f === E.BIRD ? 'bird' : f === E.REV ? 'rev' : 'drop';
  META.rev = META.drop;   /* 反着走的形态：还是那一团，只是左右翻过来、只印一圈边（反白） */
  const SIZE = 0.95;   // 主角和样本在格子里画多大
  const TOPH = { drop: 0.52, block: 0.6, ball: 0.64, bird: 0.7, rev: 0.52 };   // 各形态头顶的高度（格），样本盖下来时落在这里
  // 两只眼睛：[圆心相对大眼睛的偏移, 眼白的半径, 眼珠平时的偏移, 眼珠的半径]
  const EYES = [[0, 0, 0.079, 0.114, 0.047, -0.008, 0.03, 0.047], [0.157, -0.038, 0.054, 0.072, 0.029, -0.002, 0.022, 0.035]];
  // o（都可省）：z 离地；sq [横,竖] 压扁拉长；rot 滚动的角度；wob 左右晃的幅度；lean 上半身往后拖的幅度；crawl 蠕动的变形（见 crawlWarp，原形和反着走的形态用）；
  // look 往哪看 [x,y]（约 ±0.025）；shut 挤眼（> <）；blink 眨眼；flap 翅膀抬起的角度，hk 离地的程度 0~1（只有鸟用）。
  // 压扁只作用在身体上，眼睛和嘴保持原样。
  function critter(ctx, c, shape, h, o) {
    o = o || {}; let hollow = false;
    if (shape === 'rev') {   /* 整只左右翻过来画，所以往哪边歪、往哪边看、往哪边爬都跟着反一下 */
      ctx.scale(-1, 1); shape = 'drop'; hollow = true;
      o = Object.assign({}, o, { lean: -(o.lean || 0), look: o.look ? [-o.look[0], o.look[1]] : null, crawl: o.crawl && o.crawl.d != null ? Object.assign({}, o.crawl, { d: -o.crawl.d }) : o.crawl });
    }
    const M0 = META[shape], z = (o.z || 0) + (M0.hover || 0) * (o.hk == null ? 1 : o.hk), w = o.wob || 0, sq = o.sq || [1, 1], qx = sq[0] * (1 + 0.25 * w), qy = sq[1] * (1 - 0.25 * w), press = cl((1 - sq[1]) / 0.66, 0, 1);
    const u = 1 / c, M = META[shape], col = ink(h), shut = o.shut || press > 0.45; ctx.lineJoin = ctx.lineCap = 'round';
    const wf = shape === 'drop' && o.crawl ? crawlWarp(o.crawl) : null, x0 = wf ? wf(-0.452, 0)[0] : -0.452, x1 = wf ? wf(0.452, 0)[0] : 0.452, kx = (x1 - x0) / 0.904;
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(0.01 + (x0 + x1) / 2 * qx, 0, M.sh * kx * qx * (1 - Math.min(0.5, z)), 0.01, 0, 0, TAU); ctx.fill();
    if (z) ctx.translate(0, z); if (o.lean) ctx.transform(1, 0, -0.35 * o.lean, 1, 0, 0); ctx.scale(qx, qy); if (o.rot) { ctx.translate(0, 0.34); ctx.rotate(o.rot); ctx.translate(0, -0.34); }
    if (shape === 'bird') { ctx.fillStyle = col; birdTail(ctx); ctx.fill(); birdWing(ctx, o.flap); ctx.fill(); }
    ctx.save(); PATH[shape](ctx, wf); ctx.fillStyle = hollow ? PAPER : col; ctx.fill(); ctx.clip();
    if (hollow) { ctx.strokeStyle = col; ctx.lineWidth = 0.15; ctx.stroke(); }   /* 反白：纸色的身体，只留一圈自己颜色的边（描在轮廓里面，所以大小不变） */
    if (wf) { ctx.translate((x0 + x1) / 2, 0); ctx.scale(kx, wf(0, 0.5)[1] / 0.5); } dry(ctx, M.box[0] + (hollow ? 0.1 : 0), M.box[1] + (hollow ? 0.08 : 0), M.box[2] - (hollow ? 0.1 : 0), M.box[3] - (hollow ? 0.1 : 0), u, 13 + h, hollow ? col : PAPER, hollow ? 6 : 16, 8); ctx.restore();
    if (shape === 'bird') { ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(0.31, 0.43); ctx.lineTo(0.47, 0.365); ctx.lineTo(0.31, 0.3); ctx.closePath(); ctx.fill(); }   // 喙
    const fa = wf ? wf(M.face[0], M.face[1]) : M.face;
    ctx.save(); ctx.translate(fa[0], fa[1]); ctx.scale(1 / qx, 1 / qy); if (o.lean && !o.rot) ctx.transform(1, 0, 0.35 * o.lean, 1, 0, 0); ctx.strokeStyle = INK;   // 脸跟着身体走，但不跟着压扁、不跟着歪
    EYES.forEach(([ex, ey, rx, ry, px, py, prx, pry], i) => {
      const k = rx / 0.079, side = i ? 1 : -1;
      if (shut) { ctx.lineWidth = 0.03; ctx.beginPath(); ctx.moveTo(ex + side * 0.05 * k, ey + 0.045 * k); ctx.lineTo(ex - side * 0.04 * k, ey); ctx.lineTo(ex + side * 0.05 * k, ey - 0.045 * k); ctx.stroke(); return; }
      if (o.blink) { ctx.lineWidth = 0.03; ctx.beginPath(); ctx.moveTo(ex - rx * 0.8, ey); ctx.lineTo(ex + rx * 0.8, ey); ctx.stroke(); return; }
      if (o.look) { px = cl(o.look[0] / 0.025, -1, 1) * 0.045 * k; py = cl(o.look[1] / 0.025, -1, 1) * 0.062 * k; }
      ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, 0, 0, TAU); ctx.fillStyle = PAPER; ctx.fill(); ctx.clip();
      ctx.beginPath(); ctx.ellipse(ex + px, ey + py, prx, pry, 0, 0, TAU); ctx.fillStyle = INK; ctx.fill(); ctx.restore();
      if (hollow) { ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, 0, 0, TAU); ctx.strokeStyle = col; ctx.lineWidth = 0.024; ctx.stroke(); ctx.strokeStyle = INK; } });   /* 反白的身体上眼白看不见，给它描一圈 */
    ctx.lineWidth = 0.022; ctx.beginPath();
    if (shape === 'bird') { /* 鸟有喙，不画嘴 */ } else if (shut) { ctx.moveTo(0.06, -0.142); ctx.lineTo(0.108, -0.142); } else { ctx.moveTo(0.049, -0.128); ctx.quadraticCurveTo(0.082, -0.172, 0.115, -0.128); }
    ctx.stroke(); ctx.restore();
  }

  // ---------- 棋盘 ----------
  // V：{ ctx, VW, VH, DPR, c 格子边长, bx 棋盘左边, my 镜面高度, gap 镜面到棋盘的距离, L 关卡, word 墙上的词 }
  const half = (ctx, V, h) => ctx.setTransform(V.DPR, 0, 0, h === 0 ? -V.DPR : V.DPR, V.bx * V.DPR, (V.my + (h === 0 ? -V.gap : V.gap)) * V.DPR);
  const screen = (ctx, V) => ctx.setTransform(V.DPR, 0, 0, V.DPR, 0, 0);
  const scr = (V, h, x, y) => [V.bx + x * V.c, V.my + (h === 0 ? -1 : 1) * (V.gap + y * V.c)];

  // 墙上的字：每关一个和主题有关的词，按阅读顺序排在墙上。上下两边镜像位置上是同一个字（按两边墙的并集排）。
  function glyphs(V) {
    const L = V.L; if (L._gw === V.word) return L._gl;
    const W = L.W, word = V.word == null ? 'MIMIC' : V.word, m = {}; let n = 0; if (!word) { L._gw = V.word; return (L._gl = m); }   /* 没有词的关，墙上不刻字 */
    for (let y = L.H - 1; y >= 0; y--) for (let x = 0; x < W; x++) { const i = y * W + x; if (L.t[0][i] === E.WALL || L.t[1][i] === E.WALL) { if (n < word.length) m[i] = word[n]; n++; } }   /* 词只刻一遍：墙比字多时，多出来的墙不刻字（v0.17 填了死区以后墙变多了） */
    L._gw = V.word; return (L._gl = m);
  }

  // 纸、镜面和四周的装饰。T、B：棋盘上方和下方空着多少，装饰只在放得下的时候画
  function backdrop(ctx, V, T, B) {
    const { VW, VH, my } = V; ctx.fillStyle = PAPER; ctx.fillRect(0, 0, VW, VH);
    if (T >= 205 && VW >= 340) {   // 右边一扇蓝色的拱窗，左边一只红色的飞轮
      const y0 = T - 48;
      ctx.strokeStyle = BLUE; ctx.lineWidth = 3; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.arc(VW - 70, y0, 92, Math.PI, TAU * 0.97); for (const dx of [-60, -20, 20]) { ctx.moveTo(VW - 70 + dx, y0 - 88); ctx.lineTo(VW - 70 + dx, y0); } ctx.moveTo(VW - 160, y0 - 46); ctx.lineTo(VW, y0 - 46); ctx.stroke();
      ctx.save(); ctx.translate(-14, y0); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(0, 0, 52, 0, TAU); ctx.fill(); ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(0, 0, 40, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); for (let i = 0; i < 6; i++) { ctx.moveTo(0, 0); ctx.lineTo(Math.cos(i * TAU / 6 + 0.3) * 44, Math.sin(i * TAU / 6 + 0.3) * 44); } ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 0, 9, 0, TAU); ctx.fill(); ctx.restore();
    }
    if (T >= 84) {   // 顶上吊着一盏灯
      ctx.fillStyle = INK; ctx.fillRect(VW / 2 - 1.5, 0, 3, 35); ctx.beginPath(); ctx.moveTo(VW / 2 - 34, 62); ctx.quadraticCurveTo(VW / 2, 18, VW / 2 + 34, 62); ctx.closePath(); ctx.fill();
      ctx.fillStyle = RED; ctx.beginPath(); ctx.ellipse(VW / 2, 62.5, 31, 5, 0, 0, TAU); ctx.fill();
    }
    if (B >= 64) {   // 底下一笔蓝色
      ctx.fillStyle = BLUE; ctx.beginPath(); ctx.moveTo(0, VH); ctx.lineTo(0, VH - 34);
      for (let x = 0; x < VW; x += 390) { ctx.bezierCurveTo(x + 70, VH - 70, x + 130, VH - 8, x + 210, VH - 40); ctx.bezierCurveTo(x + 270, VH - 64, x + 330, VH - 22, x + 390, VH - 34); }
      ctx.lineTo(VW, VH); ctx.closePath(); ctx.fill(); ctx.save(); ctx.clip(); dry(ctx, 0, VH - 60, VW, VH, 1, 41, PAPER, Math.round(VW / 8.5), 26); ctx.restore();
    }
    // 镜面：一道粗黑线，上面一条红的、下面一条蓝的细线
    ctx.fillStyle = RED; ctx.fillRect(0, my - 8, VW, 2); ctx.fillStyle = BLUE; ctx.fillRect(0, my + 6, VW, 2); ctx.fillStyle = INK; ctx.fillRect(0, my - 3.5, VW, 7);
  }
  function slab(ctx, V, h) {   // 版台：一整块黑，后面露出一条错开的色边
    const { c } = V, W = V.L.W, H = V.L.H, pad = c * 0.1, far = c * 0.2, d = c * 0.075;
    rr(ctx, -pad + d, -pad - d, W * c + 2 * pad, H * c + 2 * pad + far, 6); ctx.fillStyle = ink(h); ctx.fill();
    rr(ctx, -pad, -pad, W * c + 2 * pad, H * c + 2 * pad + far, 6); ctx.fillStyle = INK; ctx.fill();
    ctx.save(); ctx.clip(); dry(ctx, W * c * 0.5, -pad, W * c + pad, H * c + pad + far, c / 64, 50 + h, PAPER, 20, 16); ctx.restore();
  }
  function tile(ctx, V, h, x, y, k) {   // 地砖：纸色，隔一块带网点；出口是一颗大菱形
    const { c } = V, g = c * 0.03, sp = c * 0.094;
    ctx.save(); ctx.translate(x * c, y * c);
    rr(ctx, g, g, c - 2 * g, c - 2 * g, 3); ctx.fillStyle = PAPER; ctx.fill();
    if (k === E.SLICK) {   // 打滑的地砖：纸上几道斜的色条，像还没干的墨
      ctx.save(); ctx.clip(); ctx.strokeStyle = ink(h); ctx.lineWidth = c * 0.065; ctx.lineCap = 'butt'; ctx.beginPath(); for (let d = -0.55; d < 1; d += 0.26) { ctx.moveTo(d * c, c); ctx.lineTo((d + 0.6) * c, 0); } ctx.stroke(); ctx.restore();
    } else if ((x + y) & 1) { ctx.fillStyle = ink(h); ctx.globalAlpha = 0.5; ctx.beginPath(); let row = 0; for (let yy = c * 0.14; yy < c * 0.9; yy += sp, row++) for (let xx = c * 0.14 + (row % 2) * sp / 2; xx < c * 0.9; xx += sp) { ctx.moveTo(xx + c * 0.015, yy); ctx.arc(xx, yy, c * 0.015, 0, TAU); } ctx.fill(); ctx.globalAlpha = 1; }
    if (k === E.CRACK) {   /* 有裂纹的地砖：踩过、离开以后就塌成墨池 */
      ctx.strokeStyle = INK; ctx.lineWidth = c * 0.035; ctx.lineJoin = 'miter'; ctx.lineCap = 'butt'; ctx.beginPath();
      const P = [[0.1, 0.34], [0.3, 0.42], [0.42, 0.3], [0.56, 0.52], [0.74, 0.44], [0.92, 0.6]]; P.forEach((q, i) => i ? ctx.lineTo(q[0] * c, q[1] * c) : ctx.moveTo(q[0] * c, q[1] * c));
      ctx.moveTo(0.42 * c, 0.3 * c); ctx.lineTo(0.5 * c, 0.1 * c); ctx.moveTo(0.56 * c, 0.52 * c); ctx.lineTo(0.46 * c, 0.74 * c); ctx.lineTo(0.56 * c, 0.9 * c); ctx.stroke();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(0.92 * c, 0.6 * c); ctx.lineTo(c - g, 0.52 * c); ctx.lineTo(c - g, 0.74 * c); ctx.closePath(); ctx.fill();
    }
    if (k === E.EXIT) {
      ctx.translate(c / 2, c / 2); ctx.scale(c, c); ctx.save(); ctx.translate(0.022, -0.018); diamond(ctx, 0, 0, 6.2); ctx.fillStyle = ink(h); ctx.fill(); ctx.restore();
      diamond(ctx, 0, 0, 3.3); ctx.fillStyle = PAPER; ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, 0.035, 0, TAU); ctx.fillStyle = INK; ctx.fill();
    }
    ctx.restore();
  }
  function pit(ctx, V, h, x, y) {   // 墨池：没有地砖，一池子色墨，上面几排小波纹；只有鸟飞得过去
    const { c } = V, g = c * 0.03;
    ctx.save(); ctx.translate(x * c, y * c); rr(ctx, g, g, c - 2 * g, c - 2 * g, 3); ctx.fillStyle = ink(h); ctx.fill(); ctx.clip();
    ctx.strokeStyle = INK; ctx.lineWidth = c * 0.04; ctx.lineCap = 'round'; ctx.beginPath();
    [0.26, 0.52, 0.78].forEach((yy, r) => { for (let i = -1; i < 4; i++) { const x0 = (i * 0.36 + (r % 2) * 0.18 + 0.06) * c; ctx.moveTo(x0, yy * c); ctx.quadraticCurveTo(x0 + c * 0.1, (yy + 0.09) * c, x0 + c * 0.2, yy * c); } });
    ctx.stroke(); dry(ctx, 0, 0, c, c, c / 64, 31 + x * 7 + y, PAPER, 5, 8); ctx.restore();
  }
  function plate(ctx, V, h, x, y, down) {   // 压板是套准标记；踩住时十字收起来，只剩藏在主角身后的一个小色点
    const { c } = V; ctx.save(); ctx.translate(x * c, y * c); ctx.fillStyle = ink(h); ctx.beginPath();
    if (down) { ctx.arc(c / 2, c * 0.42, c * 0.13, 0, TAU); ctx.fill(); }
    else { ctx.arc(c / 2 + c * 0.023, c / 2 - c * 0.019, c * 0.15, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = c * 0.045; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.arc(c / 2, c / 2, c * 0.26, 0, TAU); ctx.moveTo(c * 0.12, c / 2); ctx.lineTo(c * 0.88, c / 2); ctx.moveTo(c / 2, c * 0.12); ctx.lineTo(c / 2, c * 0.88); ctx.stroke(); }
    ctx.restore();
  }
  function docked(ctx, V, h, x, y) { const { c } = V, g = c * 0.085; ctx.strokeStyle = ink(h); ctx.lineWidth = c * 0.09; ctx.lineJoin = 'round'; rr(ctx, x * c + g, y * c + g, c - 2 * g, c - 2 * g, 3); ctx.stroke(); }   // 站在自己的出口上：这一格亮起一圈色框
  function doorDots(ctx, V, x, y) { const { c } = V; ctx.fillStyle = INK; for (const q of [0.2, 0.4, 0.6, 0.8]) { ctx.beginPath(); ctx.arc((x + q) * c, (y + 0.5) * c, c * 0.04, 0, TAU); ctx.fill(); } }   // 门开着：地上留一排点
  function wall(ctx, V, h, x, y) {   // 一枚铅字
    const { c } = V, hh = c * 0.2, k = c / 64;
    ctx.save(); ctx.translate(x * c, y * c);
    rr(ctx, 2, 2, c - 4, c - 4 + hh * 0.4, 4); ctx.fillStyle = ink(h); ctx.fill(); ctx.save(); ctx.clip(); dry(ctx, 0, 0, c, hh, k, 3 + x, INK, 8, 10); ctx.restore();
    rr(ctx, 2, 2 + hh, c - 4, c - 4, 4); ctx.fillStyle = INK; ctx.fill();
    ctx.save(); ctx.clip(); dry(ctx, c * 0.4, hh, c, c + hh, k, cellSeed(h, x, y, 12), PAPER, 9, 12); ctx.restore();
    ctx.translate(c / 2 + 1.5 * k, c / 2 + hh - k); ctx.scale(1, -1); ctx.fillStyle = ink(h); ctx.font = '700 ' + Math.round(c * 0.72) + 'px Georgia,"Noto Serif","DejaVu Serif","Times New Roman",serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(glyphs(V)[y * V.L.W + x] || '', 0, c * 0.04);
    ctx.restore();
  }
  // 活字（v0.8）：能读的字。和墙上刻的字反过来——色底、纸色的字、黑色的底座，像一枚从字盘里拣出来的铅字。
  // 和墙一样在本地坐标里画，所以上面是正的，下面是上下翻过去的（倒影就是这么读的：反着读）。up：抬起来多少（能读的时候一跳一跳）
  function sort(ctx, V, h, x, y, ch, up) {
    const { c } = V, k = c / 64, lift = c * (0.13 + 0.07 * (up || 0));
    ctx.save(); ctx.translate(x * c, y * c);
    rr(ctx, 3, 3, c - 6, c - 6, 5); ctx.fillStyle = INK; ctx.fill();   /* 底座 */
    rr(ctx, 3, 3 + lift, c - 6, c - 6 - lift * 0.4, 5); ctx.fillStyle = ink(h); ctx.fill();
    ctx.save(); ctx.clip(); dry(ctx, 0, lift, c, c, k, cellSeed(h, x, y, 31), PAPER, 7, 10); ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5 * k; rr(ctx, 3, 3 + lift, c - 6, c - 6 - lift * 0.4, 5); ctx.stroke();
    ctx.translate(c / 2, c / 2 + lift * 0.8); ctx.scale(1, -1); ctx.fillStyle = PAPER; ctx.strokeStyle = INK; ctx.lineWidth = 3 * k; ctx.lineJoin = 'round';
    ctx.font = '800 ' + Math.round(c * 0.62) + 'px Georgia,"Noto Serif","DejaVu Serif","Times New Roman",serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeText(ch, 0, c * 0.03); ctx.fillText(ch, 0, c * 0.03);
    ctx.restore();
  }
  // 词块（v0.9）：能推的活字，一块一个词。名词是色底纸字，IS 是纸底黑字，性质是黑底色字；拼成句子的词块抬起来，散着的压低一点、颜色淡一些。
  // 上半场是正的；下半场整块转半圈画——把手机倒过来看，倒影读到的顺序就是反的。
  function wordBlock(ctx, V, h, x, y, w, on) {
    const { c } = V, k = c / 64, lift = c * (on ? 0.12 : 0.05), kind = E.NOUNS.includes(w) ? 0 : w === 'IS' ? 1 : 2;
    const face = kind === 0 ? ink(h) : kind === 1 ? PAPER : INK, txt = kind === 0 ? PAPER : kind === 1 ? INK : ink(h);
    ctx.save(); ctx.translate(x * c, y * c); if (!on) ctx.globalAlpha = 0.72;
    rr(ctx, 4, 4, c - 8, c - 8, 6); ctx.fillStyle = INK; ctx.fill();
    rr(ctx, 4, 4 + lift, c - 8, c - 8 - lift * 0.5, 6); ctx.fillStyle = face; ctx.fill();
    ctx.save(); ctx.clip(); dry(ctx, 0, lift, c, c, k, cellSeed(h, x | 0, y | 0, 41), kind === 2 ? PAPER : kind === 1 ? INK : PAPER, 5, 8); ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5 * k; rr(ctx, 4, 4 + lift, c - 8, c - 8 - lift * 0.5, 6); ctx.stroke();
    ctx.translate(c / 2, c / 2 + lift * 0.75); ctx.scale(h === 0 ? 1 : -1, -1);
    const fs = Math.round(c * (w.length <= 2 ? 0.42 : w.length === 3 ? 0.33 : 0.27));
    ctx.fillStyle = txt; ctx.font = '800 ' + fs + 'px ' + 'ui-rounded,"Arial Rounded MT Bold","Nunito","Helvetica Neue",Arial,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(w, 0, c * 0.02); ctx.restore();
  }
  // 规则让墙不挡路时：只剩一圈虚线的空铅字
  function ghostWall(ctx, V, h, x, y) {
    const { c } = V, k = c / 64; ctx.save(); ctx.translate(x * c, y * c); ctx.setLineDash([5 * k, 4 * k]); ctx.strokeStyle = INK; ctx.lineWidth = 2.5 * k; ctx.globalAlpha = 0.55;
    rr(ctx, 6, 6, c - 12, c - 12, 5); ctx.stroke(); ctx.restore();
  }
  // 墨池上的规则：OPEN 是铺了几块纸板，谁都能走；STOP 是一圈粗黑框，鸟也过不去
  function pitRule(ctx, V, h, x, y, open, stop) {
    const { c } = V; ctx.save(); ctx.translate(x * c, y * c);
    if (open) { ctx.fillStyle = PAPER; for (const q of [0.12, 0.42, 0.72]) { rr(ctx, c * 0.08, c * q, c * 0.84, c * 0.18, 3); ctx.fill(); } ctx.strokeStyle = INK; ctx.lineWidth = c * 0.03; for (const q of [0.12, 0.42, 0.72]) { rr(ctx, c * 0.08, c * q, c * 0.84, c * 0.18, 3); ctx.stroke(); } }
    if (stop) { ctx.strokeStyle = INK; ctx.lineWidth = c * 0.1; rr(ctx, c * 0.08, c * 0.08, c * 0.84, c * 0.84, 4); ctx.stroke(); }
    ctx.restore();
  }
  // X IS WIN：那种格子上也画一颗出口的菱形（空心）
  function winMark(ctx, V, h, x, y) {
    const { c } = V; ctx.save(); ctx.translate((x + 0.5) * c, (y + 0.5) * c); ctx.strokeStyle = ink(h); ctx.lineWidth = c * 0.07; ctx.lineJoin = 'miter';
    ctx.beginPath(); ctx.moveTo(0, -c * 0.3); ctx.lineTo(c * 0.18, 0); ctx.lineTo(0, c * 0.3); ctx.lineTo(-c * 0.18, 0); ctx.closePath(); ctx.stroke(); ctx.restore();
  }
  // 样本是“版”：轮廓和主角拟态后的一模一样，黑底只带一块色（方块是削掉的那个角，球是一弯月牙，鸟是翅膀和喙）。
  // o：z 离地，sq 压扁（盖印时它会离开自己的格子）
  function sample(ctx, V, h, x, y, form, o) {
    const { c } = V, u = 1 / c, shape = SHAPE(form); o = o || {};
    ctx.save(); ctx.translate((x + 0.5) * c, (y + 0.07) * c); ctx.scale(c * SIZE, c * SIZE);
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(0.01, 0, META[shape].sh * (1 - Math.min(0.5, o.z || 0)), 0.01, 0, 0, TAU); ctx.fill();
    if (o.z) ctx.translate(0, o.z / SIZE); if (o.sq) ctx.scale(o.sq[0], o.sq[1]);
    if (shape === 'rev') {   /* 反着走的样本：主角自己的轮廓翻过来，只有一圈黑边，头上一块色 */
      ctx.scale(-1, 1); PATH.drop(ctx); ctx.fillStyle = PAPER; ctx.fill(); ctx.save(); ctx.clip();
      ctx.fillStyle = ink(h); ctx.beginPath(); ctx.arc(-0.3, 0.58, 0.27, 0, TAU); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 0.15; PATH.drop(ctx); ctx.stroke();
      if (o.once) crack(ctx, INK); ctx.restore(); ctx.restore(); return;
    }
    ctx.fillStyle = INK; if (shape === 'bird') { birdTail(ctx); ctx.fill(); }
    PATH[shape](ctx); ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = ink(h);
    if (shape === 'bird') dry(ctx, -0.25, 0.18, 0.3, 0.5, u, 25, PAPER, 8, 8);
    else if (shape === 'block') { ctx.beginPath(); ctx.moveTo(0.02, 0.7); ctx.lineTo(0.4, 0.352); ctx.lineTo(0.4, 0.7); ctx.closePath(); ctx.fill(); dry(ctx, -0.3, 0.08, 0.1, 0.5, u, 21, PAPER, 9, 9); }
    else { ctx.beginPath(); ctx.arc(-0.23, 0.55, 0.3, 0, TAU); ctx.fill(); dry(ctx, -0.1, 0.08, 0.3, 0.4, u, 23, PAPER, 8, 8); ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(-0.14, 0.5, 0.04, 0, TAU); ctx.fill(); }
    if (o.once) crack(ctx, PAPER);
    ctx.restore(); if (shape === 'bird') { ctx.fillStyle = ink(h); birdWing(ctx, 0); ctx.fill(); ctx.beginPath(); ctx.moveTo(0.31, 0.43); ctx.lineTo(0.47, 0.365); ctx.lineTo(0.31, 0.3); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  // 裂纹：有裂纹的东西只能用一次。样本上是纸色的一道（从头裂到脚，带一条岔），地砖上是黑的。单位坐标，画在样本的轮廓里。
  function crack(ctx, col) {
    ctx.strokeStyle = col; ctx.lineWidth = 0.034; ctx.lineJoin = 'miter'; ctx.lineCap = 'butt'; ctx.beginPath();
    ctx.moveTo(0.06, 0.72); ctx.lineTo(-0.04, 0.5); ctx.lineTo(0.07, 0.4); ctx.lineTo(-0.05, 0.22); ctx.lineTo(0.05, 0.1); ctx.lineTo(0, -0.02);
    ctx.moveTo(0.07, 0.4); ctx.lineTo(0.2, 0.33); ctx.lineTo(0.24, 0.2); ctx.moveTo(-0.05, 0.22); ctx.lineTo(-0.2, 0.17); ctx.stroke();
  }
  function door(ctx, V, h, x, y, up) {   // 门：一排黑桩，戴着色帽；开门时缩进地里
    if (!(up > 0.02)) return; const { c } = V;
    ctx.save(); ctx.translate(x * c, y * c + c * 0.06); ctx.scale(1, up); ctx.translate(0, -c * 0.06);
    ctx.fillStyle = INK; ctx.fillRect(c * 0.04, c * 0.32, c * 0.92, c * 0.09);
    for (const q of [0.14, 0.38, 0.62, 0.86]) { ctx.fillStyle = INK; rr(ctx, c * (q - 0.07), c * 0.06, c * 0.14, c * 0.78, 2); ctx.fill(); ctx.fillStyle = ink(h); ctx.beginPath(); ctx.arc(c * (q + 0.02), c * 0.845, c * 0.1, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  function gap(ctx, V, h, x, y) {   // 矮洞：黑色的矮拱，一块色的拱心石；球从拱后面滚过去
    const { c } = V;
    ctx.save(); ctx.translate(x * c, y * c);
    const arch = () => { ctx.beginPath(); ctx.moveTo(c * 0.03, c * 0.04); ctx.lineTo(c * 0.03, c * 1.04); ctx.lineTo(c * 0.97, c * 1.04); ctx.lineTo(c * 0.97, c * 0.04); ctx.lineTo(c * 0.75, c * 0.04); ctx.lineTo(c * 0.75, c * 0.42); ctx.arc(c * 0.5, c * 0.42, c * 0.25, 0, Math.PI); ctx.lineTo(c * 0.25, c * 0.04); ctx.closePath(); };
    arch(); ctx.fillStyle = INK; ctx.fill(); ctx.save(); ctx.clip(); dry(ctx, c * 0.3, c * 0.5, c, c * 1.04, c / 64, 27, PAPER, 9, 11); ctx.restore();
    ctx.fillStyle = ink(h); ctx.beginPath(); ctx.moveTo(c * 0.42, c * 0.7); ctx.lineTo(c * 0.62, c * 0.7); ctx.lineTo(c * 0.68, c * 0.98); ctx.lineTo(c * 0.36, c * 0.98); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function speed(ctx, V, l) {   // 球后面的几道速度线
    const { c } = V; ctx.save(); ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineWidth = c * 0.04;
    for (const [side, len, off] of [[-0.16, 0.3, 0.42], [0.01, 0.44, 0.5], [0.17, 0.26, 0.44]]) {
      const cx = (l.x + 0.5) * c, cy = (l.y + 0.07 + 0.34 * SIZE) * c, x1 = cx - l.dx * off * c + l.dy * side * c, y1 = cy - l.dy * off * c + (l.dx ? side * c : 0);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - l.dx * len * l.k * c, y1 - l.dy * len * l.k * c); ctx.stroke(); }
    ctx.restore();
  }
  function splat(ctx, V, h, sp) {   // 盖下去时溅出的墨点
    const { c } = V, q = out3(sp.u), r = c * 0.055 * (1 - sp.u); ctx.save(); ctx.translate((sp.x + 0.5) * c, (sp.y + 0.1) * c);
    [[0.04, 1, 0], [0.2, 0.8, 1], [0.34, 0.6, 0], [0.96, 1, 0], [0.8, 0.85, 1], [0.66, 0.6, 0], [0.12, 1.25, 0], [0.88, 1.2, 0]].forEach(([a, d, bl]) => {
      const R = c * (0.44 + 0.3 * q * d); ctx.fillStyle = bl ? INK : ink(h); ctx.beginPath(); ctx.arc(Math.cos(a * Math.PI) * R, Math.sin(a * Math.PI) * R * 0.75, r * (bl ? 0.8 : 1), 0, TAU); ctx.fill(); });
    ctx.restore();
  }
  function blot(ctx, V, b) {   // 隔镜交换：镜面上的叠印。红在上、蓝在下，叠住的地方是紫色
    if (b.k <= 0.01) return; const k = V.c / 60, X = V.bx + (b.x + 0.5) * V.c, my = V.my, rx = V.c * (0.2 + 0.5 * b.k), ry = 9.5 * k * b.k;
    const el = dy => { ctx.beginPath(); ctx.ellipse(X + dy * 0.5, my + dy * k, rx, ry, 0, 0, TAU); };
    ctx.fillStyle = RED; el(-2.5); ctx.fill(); ctx.fillStyle = BLUE; el(2.5); ctx.fill();
    ctx.save(); el(-2.5); ctx.clip(); ctx.fillStyle = OVER; el(2.5); ctx.fill(); ctx.restore();
    for (const [dx, dy, r, col] of [[-1.15, -4, 2.2, RED], [1.2, 4.5, 2.4, BLUE], [1.05, -5, 1.6, RED], [-1.25, 5, 1.7, BLUE]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X + dx * rx, my + dy * k, r * k * b.k, 0, TAU); ctx.fill(); }
  }
  function beam(ctx, V, x, k) {   // 隔镜正对：一条虚线穿过镜面，镜面上一个套准标记
    const s = V.c / 60, [x0, y0] = scr(V, 0, x + 0.5, 0), [, y1] = scr(V, 1, x + 0.5, 0), my = V.my; k *= s; ctx.lineCap = 'butt';
    ctx.strokeStyle = PAPER; ctx.lineWidth = 6 * s; ctx.beginPath(); ctx.moveTo(x0, y0 - 3); ctx.lineTo(x0, y1 + 3); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6 * s; ctx.setLineDash([5 * s, 4 * s]); ctx.beginPath(); ctx.moveTo(x0, y0 - 3); ctx.lineTo(x0, y1 + 3); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(x0, my, 9 * k, 0, TAU); ctx.fill(); ctx.lineWidth = 2.2 * s; ctx.beginPath(); ctx.arc(x0, my, 6 * k, 0, TAU); ctx.moveTo(x0 - 10 * k, my); ctx.lineTo(x0 + 10 * k, my); ctx.moveTo(x0, my - 10 * k); ctx.lineTo(x0, my + 10 * k); ctx.stroke();
  }
  function burst(ctx, V, A) {   // 过关：身边散出一圈菱形
    const tw = A.burst, q = out3(cl(tw / 0.75, 0, 1)), sz = 2.1 * (1 - cl(tw / 0.95, 0, 1)); if (sz <= 0.02) return;
    A.cre.forEach((cr, h) => { const [X, Y] = scr(V, h, cr.x + 0.5, cr.y + 0.45);
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.3, d = V.c * (0.5 + 0.75 * q) * (i % 2 ? 1 : 0.8); ctx.save(); ctx.translate(X + Math.cos(a) * d, Y + Math.sin(a) * d * 0.8); ctx.scale(V.c * 1.6, V.c * 1.6); diamond(ctx, 0, 0, sz); ctx.fillStyle = i % 2 ? INK : ink(h); ctx.fill(); ctx.restore(); } });
  }
  function arrow(ctx, V, x, y, dx, dy, s) {   // 提示：下一步往哪走
    const c = V.c, a = c * 0.26 * s; ctx.save(); ctx.translate(x + dx * c * 0.66, y + dy * c * 0.66); ctx.rotate(Math.atan2(dy, dx)); ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-a * 0.7, -a * 0.8); ctx.lineTo(a * 0.5, 0); ctx.lineTo(-a * 0.7, a * 0.8);
    ctx.lineWidth = Math.max(6, c * 0.2); ctx.strokeStyle = PAPER; ctx.stroke(); ctx.lineWidth = Math.max(3.2, c * 0.11); ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
  }
  // 第一次能拟态时，主角身边冒出一颗和拟态键一模一样的小印（红底、“一团 → 方块”），一下一下地跳：告诉人该按哪颗键。点它也算按
  function badge(ctx, V, b) {
    const r = b.r, y = b.y - Math.abs(Math.sin(b.t * 3.5)) * r * 0.35; ctx.lineJoin = ctx.lineCap = 'round';
    ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(b.x - r * 0.04, y + r * 0.04, r * 1.2, 0, TAU); ctx.fill();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(b.x - r * 0.09, y + r * 0.09, r, 0, TAU); ctx.fill(); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(b.x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = PAPER; ctx.save(); ctx.translate(b.x - r * 0.4, y + r * 0.26); ctx.scale(r * 0.8, -r * 0.8); PATH.drop(ctx); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(b.x + r * 0.52, y + r * 0.26); ctx.scale(r * 0.62, -r * 0.62); PATH.block(ctx); ctx.fill(); ctx.restore();
    ctx.strokeStyle = PAPER; ctx.lineWidth = r * 0.1; ctx.beginPath(); ctx.moveTo(b.x + r * 0.08, y - r * 0.12); ctx.lineTo(b.x + r * 0.2, y + r * 0.03); ctx.lineTo(b.x + r * 0.08, y + r * 0.18); ctx.stroke();
  }
  // 满版的颗粒：一小块图案平铺，每帧只铺一次
  let grainPat = null, grainDpr = 0;
  function grain(ctx, V) {
    if (!grainPat || grainDpr !== V.DPR) {
      const n = 256, t = document.createElement('canvas'), g = t.getContext('2d'), r = rng(99); t.width = t.height = Math.round(n * V.DPR); g.scale(V.DPR, V.DPR);
      g.fillStyle = PAPER; for (let i = 0; i < n * n / 30; i++) { g.globalAlpha = 0.25 + r() * 0.4; const s = 0.5 + r() * 0.7; g.fillRect(r() * n, r() * n, s, s); }
      g.fillStyle = INK; for (let i = 0; i < n * n / 1500; i++) { g.globalAlpha = 0.2 + r() * 0.25; const s = 0.5 + r() * 0.8; g.fillRect(r() * n, r() * n, s, s); }
      grainPat = ctx.createPattern(t, 'repeat'); grainDpr = V.DPR;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = grainPat; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }

  // 不会变的那一层（纸、装饰、版台、地砖）只在换关和改窗口大小时画一次，存成一张图
  function ground(V, cv) {
    cv = cv || document.createElement('canvas'); cv.width = Math.round(V.VW * V.DPR); cv.height = Math.round(V.VH * V.DPR);
    const ctx = cv.getContext('2d'), L = V.L, W = L.W, H = L.H, ext = V.gap + H * V.c + V.c * 0.3;
    screen(ctx, V); backdrop(ctx, V, V.my - ext, V.VH - V.my - ext);
    for (let h = 0; h < 2; h++) {
      half(ctx, V, h); slab(ctx, V, h);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = E.tileAt(L, V.m | 0, h, y * W + x); if (k === E.PIT) pit(ctx, V, h, x, y); else if (k !== E.VOID) tile(ctx, V, h, x, y, k === E.SAMPLE ? E.FLOOR : k); }
    }
    return cv;
  }
  // 一帧。A：{ ground, cre [两只的姿势], hop / hide / wig / lines（盖印和滚动时用）, doorUp(ch), plateDown(h, i), onExit [两只在不在出口上], blot, beam, splat, burst, arrows, badge }
  function frame(V, A) {
    const ctx = V.ctx, L = V.L, W = L.W, H = L.H;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(A.ground, 0, 0);
    for (let h = 0; h < 2; h++) { half(ctx, V, h);
      for (let i = 0; i < W * H; i++) { const k = L.t[h][i], x = i % W, y = (i / W) | 0;
        if (k === E.PLATE) plate(ctx, V, h, x, y, A.plateDown(h, i)); else if (k === E.DOOR && A.doorUp(L.c[h][i], h) < 0.5) doorDots(ctx, V, x, y); else if (k === E.EXIT && A.onExit[h]) docked(ctx, V, h, x, y); } }
    if (A.R) for (let h = 0; h < 2; h++) { const R = A.R[h]; if (!R) continue; half(ctx, V, h);   /* 规则改了墨池、门、出口的样子 */
      for (let i = 0; i < W * H; i++) { const k = E.tileAt(L, A.m | 0, h, i), x = i % W, y = (i / W) | 0;
        if (k === E.PIT && (R.has('INK', 'OPEN') || R.has('INK', 'STOP'))) pitRule(ctx, V, h, x, y, R.has('INK', 'OPEN') && !R.has('INK', 'STOP'), R.has('INK', 'STOP'));
        if ((k === E.PIT && R.has('INK', 'WIN')) || (k === E.DOOR && R.has('DOOR', 'WIN'))) winMark(ctx, V, h, x, y);
        if (k === E.EXIT && R.has('EXIT', 'STOP')) pitRule(ctx, V, h, x, y, false, true); } }
    screen(ctx, V); if (A.blot) blot(ctx, V, A.blot);
    for (let h = 0; h < 2; h++) {
      half(ctx, V, h); const cr = A.cre[h], row = Math.round(cr.y);
      for (let y = H - 1; y >= 0; y--) {   // 立着的东西：从远到近一行一行画
        for (let x = 0; x < W; x++) { const i = y * W + x, k = L.t[h][i];
          if (k === E.WALL) { if (A.R && A.R[h] && !A.R[h].has('WALL', 'STOP')) ghostWall(ctx, V, h, x, y); else wall(ctx, V, h, x, y); if (A.R && A.R[h] && A.R[h].has('WALL', 'WIN')) winMark(ctx, V, h, x, y); }
          else if (k === E.TYPE) { const wi = L.wd[h][i], wo = L.words[h][wi], up = A.wig[h] >= 0 && L.wd[h][A.wig[h]] === wi ? A.wigY : 0; sort(ctx, V, h, x, y, wo.w[wo.cells.indexOf(i)], up); }
          else if (k === E.SAMPLE && A.hide[h] !== i && !E.gone(L, A.m | 0, h, i)) sample(ctx, V, h, x, y, L.c[h][i], A.wig[h] === i ? { z: 0.07 * A.wigY, sq: [1 - 0.03 * A.wigY, 1 + 0.05 * A.wigY], once: L.d[h][i] > 0 } : { once: L.d[h][i] > 0 });
          else if (k === E.DOOR) door(ctx, V, h, x, y, A.doorUp(L.c[h][i], h)); }
        if (A.words && A.words[h]) for (const wb of A.words[h]) if (Math.round(wb.y) === y) wordBlock(ctx, V, h, wb.x, wb.y, wb.w, wb.on);
        if (row === y) { if (A.lines[h]) speed(ctx, V, A.lines[h]); ctx.save(); ctx.translate((cr.x + 0.5) * V.c, (cr.y + cr.lift) * V.c); ctx.scale(V.c * SIZE, V.c * SIZE); critter(ctx, V.c, cr.shape, h, cr.o); ctx.restore(); }
        for (let x = 0; x < W; x++) if (L.t[h][y * W + x] === E.GAP) gap(ctx, V, h, x, y);
      }
      if (A.hop[h]) sample(ctx, V, h, A.hop[h].x, A.hop[h].y, A.hop[h].f, A.hop[h]);
      for (const sp of A.splat) if (sp.h === h) splat(ctx, V, h, sp);
      for (const pf of A.puffs || []) if (pf.h === h) splat(ctx, V, h, { x: pf.x, y: pf.y + 0.3, u: pf.u });   /* 地砖塌了、样本碎了：在那一格溅一下 */
    }
    screen(ctx, V);
    if (A.beam) beam(ctx, V, A.beam.x, A.beam.k);
    if (A.burst != null) burst(ctx, V, A);
    if (A.badge) badge(ctx, V, A.badge);
    if (A.arrows) A.cre.forEach((cr, h) => { if (cr.shape === 'block') return; const [x, y] = scr(V, h, cr.x + 0.5, cr.y + 0.4); arrow(ctx, V, x, y, A.arrows.d[0], (h === 0 ? -1 : 1) * A.arrows.d[1], A.arrows.s); });
    grain(ctx, V);
  }
  // 标题页：两只隔着镜面站着，互相看
  function title(V, t, still) {
    const ctx = V.ctx, c = cl(Math.min(V.VW, V.VH) * 0.2, 60, 130), T = { DPR: V.DPR, bx: V.VW / 2 - c / 2, my: V.my, gap: Math.round(c * 0.12) }, text = cl(Math.min(V.VW * 0.13, V.VH * 0.17), 40, 96);
    screen(ctx, V); backdrop(ctx, V, V.my - c * 1.12 - 34 - text, V.VH - V.my - c * 1.12 - 34 - text);
    for (let h = 0; h < 2; h++) {
      half(ctx, T, h); ctx.translate(c / 2, 0); ctx.scale(c * SIZE, c * SIZE);
      const b = still ? 0 : Math.sin(t * 2.4 + h) * 0.02, bl = !still && ((t + h * 1.3) % 3.7) < 0.12;
      critter(ctx, c, 'drop', h, { sq: [1 - b, 1 + b], look: [still ? 0.02 : 0.012 + Math.sin(t * 0.7) * 0.016, -0.02], blink: bl });
    }
    grain(ctx, V); return c;
  }
  return { INK, PAPER, RED, BLUE, SHAPE, TOPH, ground, frame, title };
})();
