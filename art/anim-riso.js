// D 孔版印刷 · 动态演示。按第 7 关“交换礼物”的最短解走一遍。
// 拟态 = 盖印：样本是版，跳到主角头上压一下，主角弹起来就是样本的形状，颜色先错版、再套准。
// 隔镜交换 = 叠印：两只都压向镜面，红蓝两色在镜面上叠成紫色，弹起来时形状互换。
// 时间轴由规则引擎算出的状态拼成，画法复用 style-riso.js。
(() => {
  const R = ART.styles.riso, S = R.S, { INK, PAPER, SHAPE } = CRITTER, RED = '#F2603A', BLUE = '#2D44D8', OVER = '#4B2A7A';
  const ink = h => h ? BLUE : RED;
  const cl = (v, a, b) => Math.max(a == null ? 0 : a, Math.min(b == null ? 1 : b, v));
  const ph = (u, a, b) => cl((u - a) / (b - a));
  const ease = t => t * t * (3 - 2 * t), out = t => 1 - Math.pow(1 - t, 3), back = t => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
  const TOPH = { drop: 0.68, block: 0.58, ball: 0.585 };   // 各形态头顶的高度（格）
  const DIRS = { L: [-1, 0], R: [1, 0], A: [0, 1], T: [0, -1] };
  const DEF = { id: 'gift', top: ['#o####', 'Pa...E'], bot: ['P.A=.E', '#s####'] }, SOL = 'RMMRMR';
  const STEP = 0.32, REST = 0.38, LEAD = 0.9, TAIL = 2.0, SQ = 0.66, WIDE = 0.35;   // 演示放慢了；游戏里拟态大约一半时间
  const rollDur = n => 0.2 + 0.13 * n;
  const squash = k => [1 + WIDE * k, 1 - SQ * k];

  function build(def, sol) {
    const L = Engine.parse(def), W = L.W; let s = Engine.initial(L), t = LEAD, mask = Engine.openMask(L, s); const segs = [], door = [], m0 = mask;
    for (const a of sol) {
      const r = Engine.step(L, s, a), g = { a, s0: s, s1: r.s, ev: r.ev, t0: t };
      if (a === 'M') { g.kind = r.ev.some(e => e && e.k === 'morph' && e.near.via === 'twin') ? 'twin' : 'stamp'; g.dur = g.kind === 'twin' ? 1.2 : 1.15; }
      else {
        g.kind = 'move'; g.dir = DIRS[a]; g.n = [0, 1].map(h => Math.abs(r.s.p[h] - s.p[h]) / (g.dir[1] ? W : 1));
        g.hd = [0, 1].map(h => s.f[h] === BALL && g.n[h] ? rollDur(g.n[h]) : STEP); g.dur = Math.max(g.hd[0], g.hd[1]);
        const m1 = Engine.openMask(L, r.s);
        for (let ch = 0; ch < L.channels; ch++) { const was = (mask >> ch) & 1, now = (m1 >> ch) & 1; if (was !== now) door.push({ ch, t: now ? t + g.dur * 0.8 : t + 0.05, open: now }); }
        mask = m1;
      }
      g.t1 = t + g.dur; t = g.t1 + REST; segs.push(g); s = r.s;
    }
    return { L, segs, door, m0, end: t - REST, total: t - REST + TAIL };
  }
  function doorUp(TL, ch, t) { let v = (TL.m0 >> ch) & 1 ? 0 : 1; for (const e of TL.door) if (e.ch === ch && e.t <= t) v = lerp(v, e.open ? 0 : 1, out(cl((t - e.t) / 0.22))); return v; }
  function land(c, ld, ball) { if (ld >= 0 && ld < 0.16) c.o.sq = squash(Math.sin(Math.PI * ld / 0.16) * (ball ? 0.1 : 0.17)); if (ld >= 0 && ld < 0.5) c.o.ear = 0.32 * Math.exp(-7 * ld) * Math.cos(ld * TAU * 3.2); }
  const spring = (v, amp, decay, freq) => amp * Math.exp(-decay * v) * Math.cos(v * TAU * freq) * (1 - v);   // 弹一下再收住

  // t 时刻的画面状态
  function stateAt(TL, G, t) {
    const { L, segs } = TL, W = L.W, xy = i => [i % W, (i / W) | 0];
    let s = Engine.initial(L), seg = null, since = 9, last = null;
    for (const g of segs) { if (t >= g.t1) { s = g.s1; since = t - g.t1; last = g; } else { if (t >= g.t0) seg = g; break; } }
    const A = { t, cre: [], hop: [null, null], hide: [-1, -1], wig: [-1, -1], lines: [null, null], blot: null, splat: [], swipe: null, beam: null, key: { t }, win: null };
    const done = !seg && t >= TL.end;
    for (let h = 0; h < 2; h++) {
      const [x0, y0] = xy(s.p[h]), c = { x: x0, y: y0, shape: SHAPE(s.f[h]), lift: 0.07, o: {} };
      if (!seg) { if (last && last.kind === 'move' && last.n[h]) land(c, t - (last.t0 + last.hd[h]), s.f[h] === BALL); }
      else if (seg.kind === 'move') {
        const [dx, dy] = seg.dir, n = seg.n[h], f = seg.s0.f[h], [sx, sy] = xy(seg.s0.p[h]), tt = t - seg.t0, u = cl(tt / seg.hd[h]), w = Math.sin(Math.PI * cl(tt / 0.3));
        c.x = sx; c.y = sy; c.shape = SHAPE(f);
        if (f === STONE) c.o.sq = [1 + 0.05 * w, 1 - 0.05 * w];   // 石头：只是绷一下，不动
        else if (!n) { c.x += dx * 0.07 * w; c.y += dy * 0.07 * w; }   // 走不动：探一下
        else if (f === BALL) {   // 球：一滚到底
          const e = Math.pow(u, 1.3), turns = Math.max(1, Math.round(n / 1.7)); c.x += dx * n * e; c.y += dy * n * e; c.o.rot = -dx * TAU * turns * e;
          if (u > 0.05 && u < 1) A.lines[h] = { x: c.x, y: c.y, dx, k: Math.sin(Math.PI * u) }; else if (u >= 1) land(c, tt - seg.hd[h], true);
        } else { const e = ease(u), j = Math.sin(Math.PI * u); c.x += dx * e; c.y += dy * e; c.o.z = 0.15 * j; c.o.sq = [1 - 0.07 * j, 1 + 0.1 * j]; c.o.lean = dx * 0.38 * j; c.o.look = [dx * 0.02, 0]; if (u >= 1) land(c, tt - seg.hd[h], false); }
      } else {
        const e = seg.ev[h], u = (t - seg.t0) / seg.dur;
        if (e && e.k === 'morph') {
          const from = SHAPE(e.from), to = SHAPE(e.to); c.shape = u < 0.47 ? from : to;
          if (seg.kind === 'stamp') {
            const k = u < 0.54 ? ease(ph(u, 0.30, 0.40)) : 1 - back(ph(u, 0.54, 0.74)); c.o.sq = squash(k);
            c.o.look = u < 0.30 ? [e.near.dx * 0.022 * ph(u, 0, 0.06), e.near.dy * 0.028 * ph(u, 0, 0.06)] : null;   // 先看一眼样本
            c.o.shut = u >= 0.29 && u < 0.6;   // 被压住时眼睛挤成 > <
            if (u >= 0.54) { c.o.reg = 1 + spring(ph(u, 0.56, 0.92), 4.2, 3.5, 0.9); c.o.ear = spring(ph(u, 0.54, 1), 0.5, 3.5, 2.4) * (u < 0.6 ? ph(u, 0.54, 0.6) : 1); }   // 弹起来：色块错开一下再对齐，耳朵晃两下
            const top = TOPH[c.shape] * (1 - SQ * Math.max(0, k)), sxy = [x0 + e.near.dx, y0 + e.near.dy]; let a, z, sq = null;
            if (u < 0.30) { a = ease(ph(u, 0.04, 0.30)); z = TOPH[from] * a + 0.42 * Math.sin(Math.PI * a); if (u > 0.2) sq = [0.95, 1.07]; }   // 样本跳到主角头上
            else if (u < 0.54) { a = 1; z = top; const hit = ph(u, 0.40, 0.54); sq = u < 0.40 ? [0.95, 1.07] : [1 + 0.1 * (1 - hit), 1 - 0.13 * (1 - hit)]; }   // 压下去
            else { const b = ease(ph(u, 0.54, 0.82)); a = 1 - b; z = top * (1 - b) + 0.45 * Math.sin(Math.PI * b); }   // 被顶回原位
            A.hide[h] = sxy[1] * W + sxy[0]; A.hop[h] = { f: e.near.f, x: lerp(sxy[0], x0, a), y: lerp(sxy[1], y0, a), z, sq };
            if (u >= 0.39 && u < 0.72) A.splat.push({ h, x: x0, y: y0, u: ph(u, 0.39, 0.72) });
          } else {   // 隔镜交换：压向镜面
            const k = u < 0.22 ? -0.14 * Math.sin(Math.PI * ph(u, 0.03, 0.22)) : u < 0.56 ? ease(ph(u, 0.22, 0.38)) : 1 - back(ph(u, 0.56, 0.76));
            c.o.sq = squash(k); c.lift = 0.07 - (0.07 + G.gap / G.c - 0.12) * cl(k);
            c.o.look = u < 0.24 ? [0, -0.03 * ph(u, 0, 0.06)] : null; c.o.shut = u >= 0.26 && u < 0.62;
            if (u >= 0.56) { c.o.reg = 1 + spring(ph(u, 0.58, 0.94), 4.2, 3.5, 0.9); c.o.ear = spring(ph(u, 0.56, 1), 0.5, 3.5, 2.4) * (u < 0.62 ? ph(u, 0.56, 0.62) : 1); }
            if (h === 0) { A.blot = { x: x0, k: u < 0.56 ? ease(ph(u, 0.27, 0.40)) : 1 - ease(ph(u, 0.56, 0.72)) }; if (u < 0.24) A.beam = { x: x0, k: 1 + 0.5 * Math.sin(Math.PI * ph(u, 0.0, 0.24)) }; }
          }
        }
      }
      if (done) { const tw = t - TL.end; A.win = tw; if (tw < 0.84) { const j = Math.abs(Math.sin(Math.PI * tw / 0.42)); c.o.z = 0.2 * j; c.o.sq = [1 - 0.06 * j, 1 + 0.09 * j]; c.o.ear = -0.25 * j; } }
      A.cre.push(c);
    }
    // 不写字的提示：能拟态时拟态键外面转一圈虚线、样本一跳一跳；隔镜正对时镜面上有套准标记
    if (!seg && !done && (since > 0.1 || !last)) Engine.step(L, s, 'M').ev.forEach((e, h) => { if (e && e.k === 'morph') { A.key.lit = true; if (e.near.via === 'twin') { A.beam = { x: s.p[h] % W, k: 1 }; A.cre[h].o.look = [0, -0.03]; } else { A.wig[h] = s.p[h] + e.near.dy * W + e.near.dx; A.cre[h].o.look = [e.near.dx * 0.022, e.near.dy * 0.028]; } } });
    const g = seg || last;
    if (g && g.kind === 'move' && t - g.t0 < 0.46) A.swipe = { u: (t - g.t0) / 0.46, dir: g.dir };
    if (seg && seg.kind !== 'move') { const u = (t - seg.t0) / seg.dur; A.key.down = u < 0.04 ? u / 0.04 : 1 - ph(u, 0.16, 0.26); A.key.pulse = u < 0.34 ? ph(u, 0.02, 0.34) : null; A.key.lit = u < 0.26; }
    return A;
  }

  function speed(ctx, G, l) {   // 球后面的几道速度线
    const c = G.c; ctx.save(); ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineWidth = 2.4;
    for (const [yy, len, off] of [[0.2, 0.3, 0.42], [0.37, 0.44, 0.5], [0.53, 0.26, 0.44]]) { const x1 = (l.x + 0.5 - l.dx * off) * c, y1 = (l.y + 0.07 + yy) * c; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - l.dx * len * l.k * c, y1); ctx.stroke(); }
    ctx.restore();
  }
  function splat(ctx, G, h, sp) {   // 盖下去时溅出的墨点
    const c = G.c, q = out(sp.u), r = 3.4 * (1 - sp.u); ctx.save(); ctx.translate((sp.x + 0.5) * c, (sp.y + 0.1) * c);
    [[0.04, 1, 0], [0.2, 0.8, 1], [0.34, 0.6, 0], [0.96, 1, 0], [0.8, 0.85, 1], [0.66, 0.6, 0], [0.12, 1.25, 0], [0.88, 1.2, 0]].forEach(([a, d, bl]) => {
      const R2 = c * (0.44 + 0.3 * q * d); ctx.fillStyle = bl ? INK : ink(h); ctx.beginPath(); ctx.arc(Math.cos(a * Math.PI) * R2, Math.sin(a * Math.PI) * R2 * 0.75, r * (bl ? 0.8 : 1), 0, TAU); ctx.fill(); });
    ctx.restore();
  }
  function blot(ctx, G, b) {   // 镜面上的叠印：红在上、蓝在下，叠住的地方是紫色
    if (b.k <= 0.01) return; const X = G.bx + (b.x + 0.5) * G.c, my = G.my, rx = G.c * (0.2 + 0.5 * b.k), ry = 9.5 * b.k;
    const el = dy => { ctx.beginPath(); ctx.ellipse(X + dy * 0.5, my + dy, rx, ry, 0, 0, TAU); };
    ctx.fillStyle = RED; el(-2.5); ctx.fill(); ctx.fillStyle = BLUE; el(2.5); ctx.fill();
    ctx.save(); el(-2.5); ctx.clip(); ctx.fillStyle = OVER; el(2.5); ctx.fill(); ctx.restore();
    for (const [dx, dy, r, col] of [[-1.15, -4, 2.2, RED], [1.2, 4.5, 2.4, BLUE], [1.05, -5, 1.6, RED], [-1.25, 5, 1.7, BLUE]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X + dx * rx, my + dy, r * b.k, 0, TAU); ctx.fill(); }
  }
  function burst(ctx, G, A) {   // 过关：两只跳两下，身边散出一圈菱形
    const tw = A.win, q = out(cl(tw / 0.75)), sz = 2.1 * (1 - cl(tw / 0.95)); if (sz <= 0.02) return;
    A.cre.forEach((cr, h) => { const [X, Y] = scr(G, h, cr.x + 0.5, cr.y + 0.45);
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.3, d = G.c * (0.5 + 0.75 * q) * (i % 2 ? 1 : 0.8); ctx.save(); ctx.translate(X + Math.cos(a) * d, Y + Math.sin(a) * d * 0.8); ctx.scale(100, 100); CRITTER.diamond(ctx, 0, 0, sz); ctx.fillStyle = i % 2 ? INK : ink(h); ctx.fill(); ctx.restore(); } });
  }
  function swipe(ctx, G, sw) {   // 演示用：一个黑点代表手指滑了一下
    const { VW } = G, u = sw.u, e = out(cl(u / 0.7)), r = 10 * (1 - ph(u, 0.7, 1)), [dx, dy] = [sw.dir[0], -sw.dir[1]];
    const x0 = VW / 2 - 34 * dx, y0 = 570 - 34 * dy, x = x0 + 68 * dx * e, y = y0 + 68 * dy * e, tl = 50 * e * (1 - ph(u, 0.5, 1));
    if (r < 0.3) return; ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(x - dx * tl, y - dy * tl); ctx.lineTo(x - dy * r * 0.8, y + dx * r * 0.8); ctx.lineTo(x + dy * r * 0.8, y - dx * r * 0.8); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(x, y, r * 0.42, 0, TAU); ctx.fill();
  }

  function draw(ctx, G, TL, t) {
    const A = stateAt(TL, G, t), L = TL.L, W = L.W, H = L.H, hopY = Math.max(0, Math.sin(t * 9));
    G.plateDown = (h, x, y) => Math.abs(A.cre[h].x - x) < 0.4 && Math.abs(A.cre[h].y - y) < 0.4;
    G.doorUp = ch => doorUp(TL, ch, t);
    setScreen(ctx, G); S.bg(ctx, G);
    // 两个半场互不遮挡，所以先把两边的台面和地面画完，镜面上的叠印垫在主角下面
    for (let h = 0; h < 2; h++) {
      setHalf(ctx, G, h); S.slab(ctx, G, h);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; setHalf(ctx, G, h); S.floor(ctx, G, h, x, y, L.t[h][i], L.c[h][i]); }
    }
    setScreen(ctx, G); if (A.blot) blot(ctx, G, A.blot);
    for (let h = 0; h < 2; h++) {
      for (let y = H - 1; y >= 0; y--) {
        for (let x = 0; x < W; x++) { const i = y * W + x, k = L.t[h][i]; setHalf(ctx, G, h);
          if (k === Engine.WALL) S.wall(ctx, G, h, x, y);
          else if (k === Engine.SAMPLE && A.hide[h] !== i) S.sample(ctx, G, h, x, y, L.c[h][i], A.wig[h] === i ? { z: 0.07 * hopY, sq: [1 - 0.03 * hopY, 1 + 0.05 * hopY] } : null);
          else if (k === Engine.DOOR) S.door(ctx, G, h, x, y, L.c[h][i], G.doorUp(L.c[h][i])); }
        const cr = A.cre[h];
        if (Math.round(cr.y) === y) { setHalf(ctx, G, h); if (A.lines[h]) speed(ctx, G, A.lines[h]); setHalf(ctx, G, h); CRITTER.at(ctx, G, 'riso', cr.shape, h, cr.x, cr.y, cr.lift, cr.o); }
        for (let x = 0; x < W; x++) if (L.t[h][y * W + x] === Engine.GAP) { setHalf(ctx, G, h); S.gap(ctx, G, h, x, y); }
      }
      if (A.hop[h]) { setHalf(ctx, G, h); S.sample(ctx, G, h, A.hop[h].x, A.hop[h].y, A.hop[h].f, A.hop[h]); }
      for (const sp of A.splat) if (sp.h === h) { setHalf(ctx, G, h); splat(ctx, G, h, sp); }
    }
    setScreen(ctx, G);
    if (A.beam) S.beam(ctx, G, A.beam.x, A.beam.k);
    if (A.win != null) burst(ctx, G, A);
    if (A.swipe) swipe(ctx, G, A.swipe);
    S.hud2(ctx, G, A.key);
    R.grain(ctx, G);
  }

  let TL = null, G = null;
  window.animSetup = dpr => {   // 墙上的词 GIFTS：第 7 关“交换礼物”
    TL = build(DEF, SOL); G = { view: 'scene', dpr, VW: 390, VH: 700, c: 60, my: 350, gap: 14, L: TL.L, word: 'GIFTS' }; G.W = G.L.W; G.H = G.L.H; G.bx = Math.round((G.VW - G.W * G.c) / 2);
    const cv = document.getElementById('cv'); cv.width = G.VW * dpr; cv.height = G.VH * dpr; cv.style.width = G.VW + 'px'; cv.style.height = G.VH + 'px';
    return { total: TL.total, end: TL.end, bx: G.bx, c: G.c, my: G.my, gap: G.gap, segs: TL.segs.map(g => ({ a: g.a, kind: g.kind, t0: g.t0, t1: g.t1, dur: g.dur })) };
  };
  window.animFrame = t => { const cv = document.getElementById('cv'), ctx = cv.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); draw(ctx, G, TL, t); };
})();
