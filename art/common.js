// 美术方案样图：公共部分。每个风格实现 scene(ctx, G)，G 里有尺寸、关卡和小怪物列表。
const ART = { styles: {} };
const { BLOB, STONE, BALL } = Engine;
const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const cellSeed = (h, x, y, k) => (h * 7919 + x * 131 + y * 17 + (k || 0) * 977 + 5);
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function poly(ctx, pts, k) {
  const n = pts.length; ctx.beginPath();
  for (let i = 0; i < n; i++) { const p = pts[(i + n - 1) % n], q = pts[i], r = pts[(i + 1) % n];
    const ax = lerp(q[0], p[0], k), ay = lerp(q[1], p[1], k), bx = lerp(q[0], r[0], k), by = lerp(q[1], r[1], k);
    if (i === 0) ctx.moveTo(ax, ay); else ctx.lineTo(ax, ay); ctx.quadraticCurveTo(q[0], q[1], bx, by); }
  ctx.closePath();
}
// 本地坐标：y 从镜面往外增大；上半场上下翻过来画
function setHalf(ctx, G, h) { ctx.setTransform(G.dpr, 0, 0, h === 0 ? -G.dpr : G.dpr, G.bx * G.dpr, (G.my + (h === 0 ? -G.gap : G.gap)) * G.dpr); }
function setScreen(ctx, G) { ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0); }
const scr = (G, h, x, y) => [G.bx + x * G.c, G.my + (h === 0 ? -1 : 1) * (G.gap + y * G.c)];
// 矢量风格共用的遍历顺序：背景 → 每个半场（台面、地面、从远到近的立体物和小怪物）→ 叠加层
function traverse(ctx, G, S) {
  const L = G.L, W = L.W, H = L.H;
  setScreen(ctx, G); S.bg(ctx, G);
  for (let h = 0; h < 2; h++) {
    setHalf(ctx, G, h); S.slab(ctx, G, h);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; setHalf(ctx, G, h); S.floor(ctx, G, h, x, y, L.t[h][i], L.c[h][i]); }
    for (let y = H - 1; y >= 0; y--) {
      for (let x = 0; x < W; x++) { const i = y * W + x, k = L.t[h][i]; setHalf(ctx, G, h);
        if (k === Engine.WALL) S.wall(ctx, G, h, x, y); else if (k === Engine.SAMPLE) S.sample(ctx, G, h, x, y, L.c[h][i]); else if (k === Engine.DOOR) S.door(ctx, G, h, x, y, L.c[h][i], G.open ? 0 : 1); }
      for (const cr of G.cre) if (cr.h === h && cr.y === y) { setHalf(ctx, G, h); S.creature(ctx, G, h, cr.x, cr.y, cr.f); }
      for (let x = 0; x < W; x++) if (L.t[h][y * W + x] === Engine.GAP) { setHalf(ctx, G, h); S.gap(ctx, G, h, x, y); }
    }
    if (S.after) { setHalf(ctx, G, h); S.after(ctx, G, h); }
  }
  setScreen(ctx, G); if (S.overlay) S.overlay(ctx, G); if (G.view === 'scene' && S.hud) S.hud(ctx, G);
}
// 入口：renderArt('pixel', 'scene' | 'sheet')
const SHOW = { id: 'show', top: ['##..E', '.s.o.', '.Pa..'], bot: ['.P.A.', '.#=..', '##..E'] };
const SHEET = { id: 'sheet', top: ['P..soaA=E'], bot: ['P..soaA=E'] };
function renderArt(style, view) {
  const cv = document.getElementById('cv'), dpr = 2, G = { view, dpr, t: 1.3 };
  if (view === 'chars') { Object.assign(G, { VW: 1020, VH: 300 }); cv.width = G.VW * dpr; cv.height = G.VH * dpr; cv.style.width = G.VW + 'px'; cv.style.height = G.VH + 'px'; const c3 = cv.getContext('2d'); c3.setTransform(1, 0, 0, 1, 0, 0); c3.clearRect(0, 0, cv.width, cv.height); ART.styles[style].chars(c3, G); return; }
  if (view === 'slimes') { Object.assign(G, { VW: 1020, VH: 640 }); cv.width = G.VW * dpr; cv.height = G.VH * dpr; cv.style.width = G.VW + 'px'; cv.style.height = G.VH + 'px'; const c2 = cv.getContext('2d'); c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, cv.width, cv.height); ART.slimeSheet(c2, G); return; }
  if (view === 'scene') { Object.assign(G, { VW: 390, VH: 700, c: 68, my: 350, gap: 14 }); G.L = Engine.parse(SHOW); G.cre = [{ h: 0, x: 1, y: 0, f: BLOB }, { h: 1, x: 1, y: 0, f: BALL }]; G.beam = { x: 1 }; }
  else { Object.assign(G, { VW: 640, VH: 250, c: 64, my: 125, gap: 12 }); G.L = Engine.parse(SHEET); G.cre = [0, 1].flatMap(h => [{ h, x: 0, y: 0, f: BLOB }, { h, x: 1, y: 0, f: STONE }, { h, x: 2, y: 0, f: BALL }]); }
  G.W = G.L.W; G.H = G.L.H; G.bx = Math.round((G.VW - G.W * G.c) / 2);
  cv.width = G.VW * dpr; cv.height = G.VH * dpr; cv.style.width = G.VW + 'px'; cv.style.height = G.VH + 'px';
  const ctx = cv.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
  ART.styles[style].scene(ctx, G);
}
