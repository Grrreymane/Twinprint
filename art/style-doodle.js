// 手绘涂鸦：方格本上的签字笔和荧光笔。镜子是本子的折痕；折痕下面那一页像复写出来的，线条换成蓝色圆珠笔。
(() => {
  const PAL = [
    { pen: '#23232B', pencil: '#8A8A93', tint: '#FFF2A8', rock: '#C9CBD3', scribble: '#3A3A46' },
    { pen: '#3151C9', pencil: '#8FA2E6', tint: '#DCE7FF', rock: '#C3CEF0', scribble: '#3151C9' },
  ];
  const YEL = '#FFD23F', PAPER = '#FBFAF5';
  // 手抖的线：中间鼓一点，两头略微出头
  function wl(ctx, x0, y0, x1, y1, r, over) { const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, o = (over || 0) / d, nx = -dy / d, ny = dx / d, b = (r() - 0.5) * d * 0.05;
    ctx.moveTo(x0 - dx * o + (r() - 0.5) * 1.2, y0 - dy * o + (r() - 0.5) * 1.2); ctx.quadraticCurveTo((x0 + x1) / 2 + nx * b, (y0 + y1) / 2 + ny * b, x1 + dx * o + (r() - 0.5) * 1.2, y1 + dy * o + (r() - 0.5) * 1.2); }
  function wrect(ctx, x, y, w, h, r, over) { ctx.beginPath(); wl(ctx, x, y, x + w, y, r, over); wl(ctx, x + w, y, x + w, y + h, r, over); wl(ctx, x + w, y + h, x, y + h, r, over); wl(ctx, x, y + h, x, y, r, over); }
  function marker(ctx, x, y, w, h, col, r, a) { ctx.save(); ctx.globalAlpha = a || 0.85; ctx.strokeStyle = col; ctx.lineCap = 'round'; const n = Math.max(3, Math.round(h / 7)), lw = h / n * 1.25; ctx.lineWidth = lw; ctx.beginPath(); for (let i = 0; i < n; i++) { const yy = y + (i + 0.5) * h / n; ctx.moveTo(x + lw / 2 + r() * 2, yy + (r() - 0.5) * 1.5); ctx.lineTo(x + w - lw / 2 - r() * 2, yy + (r() - 0.5) * 1.5); } ctx.stroke(); ctx.restore(); }
  const pen = (ctx, P, w) => { ctx.strokeStyle = P.pen; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; };

  const S = {
    bg(ctx, G) {
      const { VW, VH, my } = G;
      ctx.fillStyle = PAPER; ctx.fillRect(0, 0, VW, VH);
      ctx.strokeStyle = '#D3E2F2'; ctx.lineWidth = 1; ctx.beginPath(); for (let x = (VW / 2) % 17; x < VW; x += 17) { ctx.moveTo(x, 0); ctx.lineTo(x, VH); } for (let y = my % 17; y < VH; y += 17) { ctx.moveTo(0, y); ctx.lineTo(VW, y); } ctx.stroke();
      // 折痕：上下各一条淡淡的阴影
      let g = ctx.createLinearGradient(0, my - 16, 0, my); g.addColorStop(0, 'rgba(60,60,80,0)'); g.addColorStop(1, 'rgba(60,60,80,.13)'); ctx.fillStyle = g; ctx.fillRect(0, my - 16, VW, 16);
      g = ctx.createLinearGradient(0, my, 0, my + 22); g.addColorStop(0, 'rgba(60,60,80,.2)'); g.addColorStop(1, 'rgba(60,60,80,0)'); ctx.fillStyle = g; ctx.fillRect(0, my, VW, 22);
      ctx.strokeStyle = '#B9BCC8'; ctx.lineWidth = 1.2; ctx.setLineDash([7, 5]); ctx.beginPath(); ctx.moveTo(0, my); ctx.lineTo(VW, my); ctx.stroke(); ctx.setLineDash([]);
    },
    slab(ctx, G, h) { const { c, W, H } = G, P = PAL[h], r = rng(60 + h), pad = c * 0.1; pen(ctx, P, c * 0.045); wrect(ctx, -pad, -pad, W * c + 2 * pad, H * c + 2 * pad + c * 0.1, r, 5); ctx.stroke(); },
    floor(ctx, G, h, x, y, k, ch) {
      const { c } = G, P = PAL[h], r = rng(cellSeed(h, x, y, 3));
      ctx.save(); ctx.translate(x * c, y * c);
      if ((x + y) & 1) marker(ctx, c * 0.08, c * 0.1, c * 0.84, c * 0.8, P.tint, r, 0.75);
      ctx.strokeStyle = P.pencil; ctx.lineWidth = 1.1; ctx.lineCap = 'round'; wrect(ctx, c * 0.04, c * 0.04, c * 0.92, c * 0.92, r, 2); ctx.stroke();
      if (k === Engine.PLATE) { marker(ctx, c * 0.22, c * 0.24, c * 0.56, c * 0.52, YEL, r, 0.95); pen(ctx, P, c * 0.035); wrect(ctx, c * 0.2, c * 0.2, c * 0.6, c * 0.6, r, 2); ctx.stroke(); ctx.beginPath(); ctx.arc(c / 2, c / 2, c * 0.1, 0.2, TAU + 0.5); ctx.stroke(); }
      else if (k === Engine.EXIT) {   // 一颗手画的星星
        const col = SLIME.COL.doodle[h].fill; ctx.translate(c / 2, c / 2); const star = (s, jit) => { ctx.beginPath(); for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU + Math.PI / 2, rad = (i % 2 ? 0.16 : 0.36) * c * s + (jit ? (r() - 0.5) * 2 : 0); ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); } };
        ctx.save(); ctx.translate(2, -1.5); star(0.96); ctx.fillStyle = col; ctx.globalAlpha = 0.9; ctx.fill(); ctx.restore(); pen(ctx, P, c * 0.035); star(1, true); ctx.stroke();
      } else if (k === Engine.DOOR && G.open) { pen(ctx, P, c * 0.03); ctx.beginPath(); for (const q of [0.25, 0.5, 0.75]) { ctx.moveTo(c * q + c * 0.05, c * 0.5); ctx.arc(c * q, c * 0.5, c * 0.05, 0, TAU); } ctx.stroke(); }
      ctx.restore();
    },
    wall(ctx, G, h, x, y) {   // 用笔涂黑的格子
      const { c } = G, P = PAL[h], r = rng(cellSeed(h, x, y, 4));
      ctx.save(); ctx.translate(x * c, y * c);
      ctx.save(); ctx.beginPath(); ctx.rect(c * 0.05, c * 0.05, c * 0.9, c * 0.9); ctx.clip(); ctx.strokeStyle = P.scribble; ctx.lineWidth = c * 0.045; ctx.lineCap = 'round'; ctx.globalAlpha = 0.9; ctx.beginPath();
      for (let d = -1; d < 1; d += 0.075) { ctx.moveTo(c * d + r() * 2, c * 0.02); ctx.lineTo(c * (d + 1) + r() * 2, c * 0.98); } ctx.stroke(); ctx.globalAlpha = 0.55; ctx.lineWidth = c * 0.025; ctx.beginPath(); for (let d = 0; d < 2; d += 0.16) { ctx.moveTo(c * d, c * 0.02); ctx.lineTo(c * (d - 1), c * 0.98); } ctx.stroke(); ctx.restore();
      pen(ctx, P, c * 0.045); wrect(ctx, c * 0.04, c * 0.04, c * 0.92, c * 0.92, r, 3); ctx.stroke();
      ctx.restore();
    },
    sample(ctx, G, h, x, y, form) {
      const { c } = G, P = PAL[h], r = rng(cellSeed(h, x, y, 5));
      ctx.save(); ctx.translate((x + 0.5) * c, (y + 0.07) * c); ctx.scale(c, c); ctx.lineJoin = ctx.lineCap = 'round';
      const shape = () => form === STONE ? poly(ctx, SLIME.ROCK, 0.16) : (ctx.beginPath(), ctx.arc(0, 0.36, 0.29, 0, TAU));
      ctx.save(); ctx.translate(0.02, -0.016); shape(); ctx.fillStyle = form === STONE ? P.rock : '#FFFFFF'; ctx.fill(); ctx.restore();
      ctx.strokeStyle = P.pen; ctx.lineWidth = 0.034; shape(); ctx.stroke(); ctx.save(); ctx.translate(0.008, 0.006); ctx.rotate(0.02); ctx.globalAlpha = 0.5; ctx.lineWidth = 0.016; shape(); ctx.stroke(); ctx.restore();
      ctx.lineWidth = 0.02;
      if (form === STONE) { ctx.beginPath(); ctx.moveTo(-0.28, 0.5); ctx.lineTo(-0.16, 0.4); ctx.lineTo(-0.22, 0.28); ctx.moveTo(0.1, 0.56); ctx.lineTo(0.2, 0.44); ctx.stroke(); ctx.lineWidth = 0.013; ctx.beginPath(); for (let i = 0; i < 5; i++) { ctx.moveTo(0.1 + i * 0.055, 0.04); ctx.lineTo(0.18 + i * 0.055, 0.22); } ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(-0.42, 0.36, 0.34, -0.75, 0.75); ctx.stroke(); ctx.beginPath(); ctx.arc(0.42, 0.36, 0.34, Math.PI - 0.75, Math.PI + 0.75); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, 0.07); ctx.lineTo(0, 0.65); ctx.stroke(); }
      ctx.restore();
    },
    door(ctx, G, h, x, y, ch, up) {   // 一排铅笔画的栅栏
      if (!up) return; const { c } = G, P = PAL[h], r = rng(cellSeed(h, x, y, 6));
      ctx.save(); ctx.translate(x * c, y * c);
      for (const q of [0.2, 0.4, 0.6, 0.8]) { marker(ctx, c * (q - 0.07), c * 0.08, c * 0.14, c * 0.84, YEL, r, 0.95); pen(ctx, P, c * 0.03); wrect(ctx, c * (q - 0.075), c * 0.06, c * 0.15, c * 0.88, r, 1.5); ctx.stroke(); }
      pen(ctx, P, c * 0.035); ctx.beginPath(); wl(ctx, c * 0.04, c * 0.34, c * 0.96, c * 0.36, r, 2); wl(ctx, c * 0.04, c * 0.68, c * 0.96, c * 0.66, r, 2); ctx.stroke();
      ctx.restore();
    },
    gap(ctx, G, h, x, y) {   // 一笔画的矮拱，顶上排线
      const { c } = G, P = PAL[h];
      ctx.save(); ctx.translate(x * c, y * c);
      const arch = () => { ctx.beginPath(); ctx.moveTo(c * 0.05, c * 0.04); ctx.lineTo(c * 0.05, c * 0.98); ctx.lineTo(c * 0.95, c * 0.98); ctx.lineTo(c * 0.95, c * 0.04); ctx.lineTo(c * 0.75, c * 0.04); ctx.lineTo(c * 0.75, c * 0.44); ctx.arc(c * 0.5, c * 0.44, c * 0.25, 0, Math.PI); ctx.lineTo(c * 0.25, c * 0.04); ctx.closePath(); };
      arch(); ctx.fillStyle = PAPER; ctx.fill(); ctx.save(); arch(); ctx.clip(); ctx.strokeStyle = P.pen; ctx.lineWidth = c * 0.02; ctx.globalAlpha = 0.8; ctx.beginPath(); for (let d = -1; d < 1; d += 0.09) { ctx.moveTo(c * d, 0); ctx.lineTo(c * (d + 0.6), c); } ctx.stroke(); ctx.restore();
      pen(ctx, P, c * 0.045); arch(); ctx.stroke();
      ctx.restore();
    },
    creature(ctx, G, h, x, y, form) { const c2 = Object.assign({}, SLIME.COL.doodle[h], { line: PAL[h].pen }); const c = G.c; ctx.save(); ctx.translate((x + 0.5) * c, (y + 0.07) * c); ctx.scale(c, c); SLIME.draw.doodle(ctx, c, G.dpr, SLIME.SHAPE(form), c2); ctx.restore(); },
    overlay(ctx, G) {
      if (!G.beam) return; const [x0, y0] = scr(G, 0, G.beam.x + 0.5, 0.0), [x1, y1] = scr(G, 1, G.beam.x + 0.5, 0.0);
      ctx.strokeStyle = '#E2483D'; ctx.lineWidth = 2.6; ctx.lineCap = ctx.lineJoin = 'round'; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(x0, y0 - 2); ctx.lineTo(x1, y1 + 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(x0 - 6, y0 + 5); ctx.lineTo(x0, y0 - 3); ctx.lineTo(x0 + 6, y0 + 5); ctx.moveTo(x1 - 6, y1 - 5); ctx.lineTo(x1, y1 + 3); ctx.lineTo(x1 + 6, y1 - 5); ctx.stroke();
    },
    hud(ctx, G) {
      const { VW, VH } = G, P = PAL[0], r = rng(90);
      // 便利贴上手写的关卡号
      ctx.save(); ctx.translate(52, 46); ctx.rotate(-0.07); ctx.shadowColor = 'rgba(60,60,80,.25)'; ctx.shadowBlur = 5 * G.dpr; ctx.shadowOffsetY = 2 * G.dpr; ctx.fillStyle = '#FFE873'; ctx.fillRect(-34, -26, 68, 54); ctx.shadowColor = 'transparent';
      pen(ctx, P, 3.2); ctx.beginPath(); ctx.ellipse(-13, 1, 9, 13, 0.1, 0.3, TAU + 0.6); ctx.moveTo(3, -12); ctx.lineTo(22, -12.5); ctx.lineTo(10, 15); ctx.stroke(); ctx.restore();
      const circ = (cx, cy, rad, P2) => { pen(ctx, P2, 2.6); ctx.beginPath(); ctx.ellipse(cx, cy, rad, rad * 0.94, 0.2, 0.4, TAU + 0.9); ctx.stroke(); };
      circ(VW - 38, 44, 21, P); pen(ctx, P, 3); ctx.beginPath(); ctx.arc(VW - 38, 39, 6.5, Math.PI * 1.1, Math.PI * 0.45); ctx.lineTo(VW - 38.5, 49); ctx.stroke(); ctx.beginPath(); ctx.arc(VW - 38.5, 55, 1.2, 0, TAU); ctx.stroke();
      circ(40, VH - 42, 22, PAL[1]); pen(ctx, PAL[1], 3); ctx.beginPath(); ctx.moveTo(50, VH - 42); ctx.lineTo(31, VH - 41); ctx.moveTo(38.5, VH - 49.5); ctx.lineTo(31, VH - 41); ctx.lineTo(39, VH - 34); ctx.stroke();
      circ(VW - 54, VH - 56, 40, PAL[1]); ctx.save(); ctx.translate(VW - 54, VH - 34); ctx.scale(52, -52); SLIME.draw.doodle(ctx, 52, G.dpr, 'dome', SLIME.COL.doodle[0]); ctx.restore();
    },
  };
  ART.styles.doodle = { name: '手绘涂鸦', scene(ctx, G) { traverse(ctx, G, S); } };
})();
