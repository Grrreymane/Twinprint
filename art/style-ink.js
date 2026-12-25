// 水墨：暖色宣纸上的浓墨和朱砂；水面以下是同一幅画的淡墨倒影，被水纹留白打断。
(() => {
  const PAL = [
    { paper: '#EEE6D3', slab: '#E0D7C4', bank: '#B9AE98', tile: '#F7F2E6', tile2: '#F1EBDB', line: '#1F1B18', mid: '#5E5850', lightInk: '#A39C90', body: '#221E1B', bodyL: '#4A443E', accent: '#C23B2B', rock: '#CFC8BA', rockD: '#9E978A', ochre: '#C99A3C', bamboo: '#A8A04E' },
    { paper: '#D3DAD3', slab: '#C2CCC8', bank: '#9DAFB0', tile: '#DCE4DF', tile2: '#D3DDD9', line: '#3E6474', mid: '#6C8E9A', lightInk: '#9DB6BC', body: '#44717F', bodyL: '#6E97A3', accent: '#3C9C97', rock: '#B4C4C6', rockD: '#8CA3A8', ochre: '#B7A46A', bamboo: '#93A383' },
  ];
  // 一圈带起伏的闭合曲线（墨团、石头的轮廓）
  function blob(ctx, cx, cy, rx, ry, seed, amp, n) {
    const r = rng(seed), pts = []; n = n || 11;
    for (let i = 0; i < n; i++) { const a = i / n * TAU, k = 1 + (r() - 0.5) * 2 * amp; pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
    ctx.beginPath();
    for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (i === 0) ctx.moveTo(mx, my); else ctx.quadraticCurveTo(p[0], p[1], mx, my); }
    const p = pts[0], q = pts[1]; ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); ctx.closePath();
  }
  // 一笔：沿折线铺一条宽窄有变化的带子，再叠一条更细更淡的飞白
  function brush(ctx, pts, w, color, seed, alpha, taper) {
    const r = rng(seed || 3), n = pts.length, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, t = i / (n - 1);
      const tp = taper === 'both' ? Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.08)) : taper === 'end' ? 1 - t * 0.75 : 1;
      const ww = w * (0.72 + r() * 0.5) * tp / 2, nx = -dy / d, ny = dx / d;
      L.push([pts[i][0] + nx * ww, pts[i][1] + ny * ww]); R.push([pts[i][0] - nx * ww, pts[i][1] - ny * ww]);
    }
    ctx.save(); ctx.globalAlpha *= alpha == null ? 0.92 : alpha; ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]);
    for (let i = 1; i < n; i++) ctx.lineTo(L[i][0], L[i][1]); for (let i = n - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  const line = (a, b, n) => Array.from({ length: n || 6 }, (_, i) => [lerp(a[0], b[0], i / ((n || 6) - 1)), lerp(a[1], b[1], i / ((n || 6) - 1))]);
  const arc = (cx, cy, rx, ry, a0, a1, n) => Array.from({ length: n || 14 }, (_, i) => { const a = lerp(a0, a1, i / ((n || 14) - 1)); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  function wash(ctx, draw, color, alpha, blurPx) { ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = color; if (blurPx) ctx.filter = `blur(${blurPx}px)`; draw(); ctx.fill(); ctx.restore(); }
  function eyes(ctx, P, ey, ex, lid) {
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * ex, ey, 0.085, 0.1 * (lid || 1), 0, 0, TAU); ctx.fillStyle = '#FBF8F0'; ctx.fill();
      ctx.beginPath(); ctx.arc(sx * ex + 0.02, ey - 0.012 * (lid || 1), 0.04, 0, TAU); ctx.fillStyle = P.line; ctx.fill(); }
  }
  const ROCK = [[-0.32, 0.1], [-0.41, 0.33], [-0.31, 0.6], [-0.07, 0.75], [0.22, 0.69], [0.41, 0.45], [0.36, 0.11]];

  const S = {
    bg(ctx, G) {
      const { VW, VH, my } = G;
      ctx.fillStyle = PAL[0].paper; ctx.fillRect(0, 0, VW, my); ctx.fillStyle = PAL[1].paper; ctx.fillRect(0, my, VW, VH - my);
      if (G.view === 'scene') {   // 远山和它的倒影，一轮朱砂的日头
        for (const h of [0, 1]) { ctx.save(); ctx.translate(0, my); ctx.scale(1, h ? 1 : -1);
          const layers = [[250, 60, '#8E9A98', 0.34, 21], [215, 46, '#6F7C7C', 0.3, 9]];
          for (const [base, amp, col, al, sd] of layers) { const r = rng(sd); ctx.beginPath(); ctx.moveTo(-20, base - 40);
            for (let x = -20; x <= VW + 20; x += 26) ctx.lineTo(x, base + (Math.sin(x * 0.017 + sd) * 0.6 + Math.sin(x * 0.041 + sd * 2) * 0.4 + (r() - 0.5) * 0.3) * amp + (x > VW * 0.55 ? 22 : 0));
            ctx.lineTo(VW + 20, base - 70); ctx.closePath(); ctx.save(); ctx.filter = 'blur(5px)'; ctx.globalAlpha = al * (h ? 0.5 : 1); ctx.fillStyle = h ? '#7E979C' : col; ctx.fill(); ctx.restore(); }
          ctx.beginPath(); ctx.arc(VW * 0.62, 292, 17, 0, TAU); ctx.fillStyle = PAL[0].accent; ctx.globalAlpha = h ? 0.22 : 0.85; ctx.fill(); ctx.restore(); }
      }
      // 纸纹
      const r = rng(5); ctx.save();
      for (let i = 0; i < VW * VH / 260; i++) { ctx.globalAlpha = 0.05 + r() * 0.05; ctx.fillStyle = r() < 0.5 ? '#6B5B3E' : '#FFFFFF'; ctx.fillRect(r() * VW, r() * VH, 1 + r() * 1.4, 1); }
      ctx.strokeStyle = '#7A6A4C'; ctx.lineWidth = 0.6; for (let i = 0; i < VW * VH / 5200; i++) { ctx.globalAlpha = 0.07; const x = r() * VW, y = r() * VH, a = r() * TAU, l = 5 + r() * 12; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke(); }
      ctx.restore();
      // 水面：一笔淡墨横扫，几道水纹
      brush(ctx, line([-10, my + 1], [VW + 10, my + 2], 28), 7, '#5E7F8A', 11, 0.55);
      const r2 = rng(8); for (let i = 0; i < 9; i++) { const x = r2() * VW, y = my + 14 + r2() * (VH - my - 30), l = 30 + r2() * 70; brush(ctx, line([x, y], [x + l, y + (r2() - 0.5) * 3], 8), 2.2, '#F3F6F2', i + 30, 0.5, 'both'); }
      if (G.view === 'scene') { const r3 = rng(14); for (let i = 0; i < 5; i++) { const x = 8 + r3() * 22 + (i > 2 ? VW - 46 : 0), hgt = 60 + r3() * 70; brush(ctx, arc(x + 30, my - 2, 30 + r3() * 10, hgt, Math.PI, Math.PI * 1.42, 10).map(p => [p[0], p[1]]), 3.2, PAL[0].line, i + 50, 0.7, 'end'); } }
    },
    slab(ctx, G, h) {
      const { c, W, H } = G, P = PAL[h], pad = c * 0.13;
      wash(ctx, () => rr(ctx, -pad, -pad - c * 0.18, W * c + 2 * pad, H * c + 2 * pad + c * 0.18, c * 0.2), P.bank, 0.9, 1.2);
      wash(ctx, () => rr(ctx, -pad, -pad, W * c + 2 * pad, H * c + 2 * pad, c * 0.2), P.slab, 1, 0.8);
      ctx.save(); ctx.globalAlpha = 0.55; const e = pad; brush(ctx, [[-e, -e], [W * c * 0.5, -e - 1], [W * c + e, -e]], c * 0.035, P.line, 3 + h, 0.6, 'both'); ctx.restore();
    },
    floor(ctx, G, h, x, y, k, ch) {
      const { c } = G, P = PAL[h], g = c * 0.035, r = rng(cellSeed(h, x, y, 1));
      ctx.save(); ctx.translate(x * c, y * c);
      wash(ctx, () => rr(ctx, g + r() * 1.5, g + r() * 1.5, c - 2 * g - r() * 1.5, c - 2 * g - r() * 1.5, c * 0.12), (x + y) & 1 ? P.tile2 : P.tile, 1, 0.5);
      ctx.fillStyle = P.mid; for (let i = 0; i < 3; i++) { ctx.globalAlpha = 0.16; ctx.beginPath(); ctx.arc(c * (0.15 + r() * 0.7), c * (0.15 + r() * 0.7), 0.7 + r(), 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
      if (k === Engine.PLATE) {   // 铜钱
        wash(ctx, () => blob(ctx, c / 2, c / 2, c * 0.3, c * 0.3, 41 + h, 0.04, 12), P.ochre, 0.9, 0.6);
        ctx.save(); ctx.translate(c / 2, c / 2); brush(ctx, arc(0, 0, c * 0.3, c * 0.3, 0.3, TAU + 0.1, 24), c * 0.045, P.line, 43, 0.85, 'end');
        ctx.fillStyle = P.tile; ctx.fillRect(-c * 0.09, -c * 0.09, c * 0.18, c * 0.18); ctx.strokeStyle = P.line; ctx.lineWidth = c * 0.03; ctx.strokeRect(-c * 0.09, -c * 0.09, c * 0.18, c * 0.18); ctx.restore();
      } else if (k === Engine.EXIT) {   // 一笔圆相
        wash(ctx, () => { ctx.beginPath(); ctx.arc(c / 2, c / 2, c * 0.27, 0, TAU); }, P.accent, 0.16, 2);
        brush(ctx, arc(c / 2, c / 2, c * 0.31, c * 0.31, 2.2, 2.2 + TAU * 0.9, 30), c * 0.105, P.accent, 60 + h, 0.9, 'end');
      } else if (k === Engine.DOOR && G.open) { ctx.fillStyle = P.line; for (const q of [0.28, 0.5, 0.72]) { ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.arc(c * q, c * 0.5, c * 0.045, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
      else if (k === Engine.SAMPLE) wash(ctx, () => { ctx.beginPath(); ctx.ellipse(c / 2, c * 0.15, c * 0.36, c * 0.11, 0, 0, TAU); }, P.mid, 0.3, 2.5);
      ctx.restore();
    },
    wall(ctx, G, h, x, y) {   // 山石：浓墨一团，左上留一块亮面，几笔皴
      const { c } = G, P = PAL[h], sd = cellSeed(h, x, y, 2), r = rng(sd);
      ctx.save(); ctx.translate((x + 0.5) * c, (y + 0.56) * c);
      wash(ctx, () => blob(ctx, 0, 0, c * 0.53, c * 0.55, sd, 0.1, 9), P.body, 0.28, 3);
      wash(ctx, () => blob(ctx, 0, 0, c * 0.49, c * 0.51, sd, 0.1, 9), P.body, 0.93, 0);
      ctx.save(); blob(ctx, 0, 0, c * 0.49, c * 0.51, sd, 0.1, 9); ctx.clip();
      wash(ctx, () => blob(ctx, -c * 0.12, c * 0.2, c * 0.3, c * 0.24, sd + 1, 0.2, 7), P.bodyL, 0.85, 2.5);
      for (let i = 0; i < 4; i++) { const x0 = (r() - 0.5) * c * 0.7, y0 = (r() - 0.3) * c * 0.6; brush(ctx, [[x0, y0], [x0 + c * 0.1, y0 - c * 0.12], [x0 + c * 0.13, y0 - c * 0.28]], c * 0.04, P.line, sd + i, 0.7, 'end'); }
      ctx.restore(); ctx.restore();
    },
    sample(ctx, G, h, x, y, form) {
      const { c } = G, P = PAL[h];
      ctx.save(); ctx.translate((x + 0.5) * c, (y + 0.05) * c); ctx.scale(c, c);
      if (form === STONE) {   // 太湖石：淡墨、有洞
        wash(ctx, () => poly(ctx, ROCK, 0.3), P.rock, 1, 0); ctx.save(); poly(ctx, ROCK, 0.3); ctx.clip(); wash(ctx, () => { ctx.beginPath(); ctx.rect(0.12, 0, 0.5, 0.8); }, P.rockD, 0.8, 4); ctx.restore();
        brush(ctx, ROCK.concat([ROCK[0]]).flatMap((p, i, a) => i ? [[(a[i - 1][0] + p[0]) / 2, (a[i - 1][1] + p[1]) / 2], p] : [p]), 0.05, P.line, 71, 0.9);
        for (const [hx, hy, hr] of [[-0.12, 0.45, 0.06], [0.14, 0.3, 0.045]]) { ctx.beginPath(); ctx.ellipse(hx, hy, hr, hr * 1.3, 0.4, 0, TAU); ctx.fillStyle = P.line; ctx.globalAlpha = 0.8; ctx.fill(); ctx.globalAlpha = 1; }
      } else {   // 藤球
        wash(ctx, () => { ctx.beginPath(); ctx.arc(0, 0.39, 0.29, 0, TAU); }, P.ochre, 0.55, 0);
        brush(ctx, arc(0, 0.39, 0.29, 0.29, 1, 1 + TAU, 26), 0.05, P.line, 73, 0.9);
        ctx.save(); ctx.beginPath(); ctx.arc(0, 0.39, 0.28, 0, TAU); ctx.clip();
        for (const [ox, oy, a0] of [[-0.3, 0.39, -0.9], [0.3, 0.39, 2.2], [0, 0.72, -2.4], [0, 0.06, 0.7]]) brush(ctx, arc(ox, oy, 0.33, 0.33, a0, a0 + 1.8, 10), 0.028, P.line, 75, 0.7);
        ctx.restore();
      }
      ctx.restore();
    },
    door(ctx, G, h, x, y, ch, up) {   // 竹篱
      if (!up) return; const { c } = G, P = PAL[h];
      ctx.save(); ctx.translate(x * c, y * c);
      for (const q of [0.2, 0.4, 0.6, 0.8]) { wash(ctx, () => rr(ctx, c * (q - 0.07), c * 0.08, c * 0.14, c * 0.9, c * 0.05), P.bamboo, 0.95, 0); brush(ctx, line([c * (q - 0.07), c * 0.08], [c * (q - 0.07), c * 0.98], 5), c * 0.03, P.line, 80 + q * 10, 0.8); brush(ctx, line([c * (q + 0.07), c * 0.08], [c * (q + 0.07), c * 0.98], 5), c * 0.03, P.line, 81 + q * 10, 0.8);
        for (const n of [0.38, 0.7]) brush(ctx, line([c * (q - 0.07), c * n], [c * (q + 0.07), c * n], 3), c * 0.025, P.line, 82, 0.8); }
      brush(ctx, line([c * 0.06, c * 0.56], [c * 0.94, c * 0.52], 6), c * 0.055, P.ochre, 84, 0.95); brush(ctx, line([c * 0.06, c * 0.56], [c * 0.94, c * 0.52], 6), c * 0.02, P.line, 85, 0.7);
      ctx.restore();
    },
    gap(ctx, G, h, x, y) {   // 石拱：只容得下一只球
      const { c } = G, P = PAL[h];
      ctx.save(); ctx.translate((x + 0.5) * c, y * c);
      wash(ctx, () => { ctx.beginPath(); ctx.ellipse(0, c * 0.2, c * 0.3, c * 0.3, 0, 0, Math.PI); }, P.line, 0.3, 2);
      brush(ctx, arc(0, c * 0.08, c * 0.4, c * 0.62, Math.PI, 0, 16), c * 0.2, P.body, 90 + h, 0.95);
      brush(ctx, arc(0, c * 0.08, c * 0.4, c * 0.62, Math.PI * 0.95, Math.PI * 0.55, 8), c * 0.05, P.bodyL, 91, 0.9, 'both');
      ctx.restore();
    },
    creature(ctx, G, h, x, y, form) {   // 墨灵：一团墨，白眼睛，系一条朱砂色的带子
      const { c } = G, P = PAL[h], sd = 100 + h;
      ctx.save(); ctx.translate((x + 0.5) * c, (y + 0.03) * c); ctx.scale(c, c);
      const body = () => form === STONE ? poly(ctx, ROCK, 0.3) : form === BALL ? (ctx.beginPath(), ctx.arc(0, 0.39, 0.3, 0, TAU)) : blob(ctx, 0, 0.44, 0.36, 0.34, sd, 0.045, 12);
      if (form === BLOB) { for (const sx of [-1, 1]) { brush(ctx, [[sx * 0.1, 0.72], [sx * 0.15, 0.86], [sx * 0.24, 0.93]], 0.035, P.line, sd + 3, 0.9, 'end'); ctx.beginPath(); ctx.arc(sx * 0.25, 0.94, 0.035, 0, TAU); ctx.fillStyle = P.accent; ctx.fill(); }
        for (const sx of [-1, 1]) wash(ctx, () => { ctx.beginPath(); ctx.ellipse(sx * 0.17, 0.1, 0.1, 0.05, 0, 0, TAU); }, P.body, 0.9, 0); }
      if (form === STONE) { brush(ctx, [[0.0, 0.72], [0.03, 0.85], [0.11, 0.9]], 0.035, P.line, sd + 4, 0.9, 'end'); ctx.beginPath(); ctx.arc(0.12, 0.9, 0.035, 0, TAU); ctx.fillStyle = P.accent; ctx.fill(); }
      ctx.save(); ctx.filter = `blur(${0.05 * c}px)`; ctx.globalAlpha = 0.3; ctx.fillStyle = P.body; body(); ctx.fill(); ctx.restore();   // 墨晕
      ctx.fillStyle = P.body; body(); ctx.fill();
      ctx.save(); body(); ctx.clip(); wash(ctx, () => { ctx.beginPath(); ctx.ellipse(-0.13, 0.6, 0.2, 0.13, -0.5, 0, TAU); }, P.bodyL, 0.9, 0.04 * c);
      if (form === BALL) { ctx.strokeStyle = '#F4EFE3'; ctx.globalAlpha = 0.55; ctx.lineWidth = 0.022; for (const [ox, oy, a0] of [[-0.3, 0.39, -0.9], [0.3, 0.39, 2.2]]) { ctx.beginPath(); ctx.arc(ox, oy, 0.34, a0, a0 + 1.8); ctx.stroke(); } ctx.globalAlpha = 1; }
      const by = form === STONE ? 0.24 : form === BALL ? 0.25 : 0.27;   // 带子
      brush(ctx, [[-0.42, by + 0.03], [-0.15, by - 0.035], [0.15, by - 0.035], [0.42, by + 0.03]], 0.085, P.accent, sd + 6, 0.96);
      ctx.restore();
      brush(ctx, [[0.3, by - 0.01], [0.42, by - 0.09], [0.5, by - 0.2]], 0.05, P.accent, sd + 7, 0.9, 'end');
      eyes(ctx, P, form === STONE ? 0.43 : 0.49, form === STONE ? 0.125 : 0.135, form === STONE ? 0.5 : 1);
      ctx.restore();
    },
    after(ctx, G, h) {   // 倒影：再刷一层淡水色，几道留白的水纹
      if (h !== 1) return; const { c, W, H } = G, pad = c * 0.13, r = rng(31);
      ctx.save(); rr(ctx, -pad, -pad - c * 0.18, W * c + 2 * pad, H * c + 2 * pad + c * 0.18, c * 0.2); ctx.clip();
      ctx.fillStyle = PAL[1].paper; ctx.globalAlpha = 0.16; ctx.fillRect(-pad, -c, W * c + 2 * pad, H * c + 2 * c); ctx.globalAlpha = 1;
      for (let i = 0; i < 6; i++) { const yy = (0.1 + i * 0.16 + r() * 0.05) * H * c, x0 = r() * W * c * 0.5, l = (0.3 + r() * 0.5) * W * c; brush(ctx, line([x0, yy], [x0 + l, yy + (r() - 0.5) * 3], 9), c * 0.035, PAL[1].paper, 33 + i, 0.75, 'both'); }
      ctx.restore();
    },
    overlay(ctx, G) {   // 隔镜交换：一根红线穿过水面
      if (!G.beam) return; const [x0, y0] = scr(G, 0, G.beam.x + 0.5, 0.2), [x1, y1] = scr(G, 1, G.beam.x + 0.5, 0.2);
      brush(ctx, [[x0, y0], [x0 + 5, lerp(y0, y1, 0.3)], [x0 - 4, lerp(y0, y1, 0.7)], [x1, y1]], 2.6, PAL[0].accent, 5, 0.9);
      for (const yy of [lerp(y0, y1, 0.5)]) { ctx.beginPath(); ctx.arc(x0 + 0.5, yy, 4.5, 0, TAU); ctx.fillStyle = PAL[0].accent; ctx.fill(); ctx.beginPath(); ctx.arc(x0 + 0.5, yy, 1.8, 0, TAU); ctx.fillStyle = '#F7F2E6'; ctx.fill(); }
    },
    hud(ctx, G) {
      const { VW, VH } = G, P = PAL[0];
      const seal = (x, y, w, h, txt, size) => { ctx.save(); ctx.fillStyle = P.accent; rr(ctx, x, y, w, h, 5); ctx.fill(); ctx.fillStyle = '#F7F2E6'; ctx.font = `${size}px "Noto Serif CJK SC","Songti SC",STKaiti,KaiTi,serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x + w / 2, y + h / 2 + 1); ctx.restore(); };
      seal(14, 14, 34, 46, '七', 26);
      const ring = (cx, cy, r, col, sd) => brush(ctx, arc(cx, cy, r, r, 0.6, 0.6 + TAU * 0.93, 26), r * 0.2, col, sd, 0.9, 'end');
      ring(VW - 36, 38, 20, P.line, 201); ctx.fillStyle = P.line; ctx.font = '22px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('？', VW - 36, 39);
      ring(38, VH - 40, 21, '#EEF2EE', 202); brush(ctx, [[48, VH - 40], [30, VH - 40]], 3, '#EEF2EE', 203, 1); brush(ctx, [[36, VH - 47], [29, VH - 40], [36, VH - 33]], 3, '#EEF2EE', 204, 1);
      ring(VW - 52, VH - 54, 36, '#EEF2EE', 205); seal(VW - 71, VH - 73, 38, 38, '拟', 25);
    },
  };
  ART.styles.ink = { name: '水墨', scene(ctx, G) { traverse(ctx, G, S); } };
})();
