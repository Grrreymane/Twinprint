// 剪纸：水面以上是米色纸上的红剪纸，一层层叠着、带投影；水面以下是蓝印花布，倒影是白纸剪的。
(() => {
  const PAL = [
    { bg: '#F1E5CC', sheet: '#FBF4E4', bank: '#D9C6A0', tile: '#FFFDF6', tile2: '#F7EEDB', main: '#C8242B', mainD: '#9C1A21', cut: '#FFFDF6', ink: '#2B2422', rock: '#8F867A', ball: '#2F6F5B', exit: '#C8242B' },
    { bg: '#1D3769', sheet: '#27467F', bank: '#142850', tile: '#31558F', tile2: '#2B4C85', main: '#F6F3EA', mainD: '#D5D2C6', cut: '#2B4C85', ink: '#1D3769', rock: '#9FB3D6', ball: '#F1D48A', exit: '#F6F3EA' },
  ];
  const GOLD = '#E3AC3D', GOLDD = '#B9831F';
  // 带投影的填充：纸片叠在纸片上
  function paper(ctx, G, draw, color, depth) { ctx.save(); ctx.shadowColor = 'rgba(40,20,10,' + (0.16 + depth * 0.07) + ')'; ctx.shadowBlur = (1.5 + depth * 2.2) * G.dpr; ctx.shadowOffsetY = (0.8 + depth * 1.3) * G.dpr; ctx.fillStyle = color; draw(); ctx.fill(); ctx.restore(); }
  function crescent(ctx, x, y, r, rot, col) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath(); ctx.arc(0, 0, r, 0.25, Math.PI - 0.25); ctx.quadraticCurveTo(0, r * 0.25, r * Math.cos(0.25), r * Math.sin(0.25)); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.restore(); }
  function teeth(ctx, x0, x1, y, hgt, n, col) { ctx.fillStyle = col; ctx.beginPath(); const w = (x1 - x0) / n; for (let i = 0; i < n; i++) { ctx.moveTo(x0 + i * w + w * 0.12, y); ctx.lineTo(x0 + i * w + w / 2, y + hgt); ctx.lineTo(x0 + (i + 1) * w - w * 0.12, y); ctx.closePath(); } ctx.fill(); }
  function flower(ctx, n, r0, r1, wid) { ctx.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a), px = -s, py = c; ctx.moveTo(c * r0, s * r0); ctx.quadraticCurveTo(c * (r0 + r1) / 2 + px * wid, s * (r0 + r1) / 2 + py * wid, c * r1, s * r1); ctx.quadraticCurveTo(c * (r0 + r1) / 2 - px * wid, s * (r0 + r1) / 2 - py * wid, c * r0, s * r0); } }
  const ROCK = [[-0.32, 0.1], [-0.42, 0.34], [-0.3, 0.62], [-0.05, 0.76], [0.24, 0.69], [0.42, 0.44], [0.36, 0.1]];
  const bodyPath = ctx => { ctx.beginPath(); ctx.moveTo(-0.37, 0.36); ctx.bezierCurveTo(-0.37, 0.9, 0.37, 0.9, 0.37, 0.36); ctx.bezierCurveTo(0.37, 0.1, -0.37, 0.1, -0.37, 0.36); ctx.closePath(); };
  function eyes(ctx, G, P, ey, ex, lid) {
    for (const sx of [-1, 1]) { paper(ctx, G, () => { ctx.beginPath(); ctx.ellipse(sx * ex, ey, 0.095, 0.11 * (lid || 1), 0, 0, TAU); }, '#FFFDF6', 0.3);
      ctx.beginPath(); ctx.arc(sx * ex + 0.015, ey - 0.012 * (lid || 1), 0.048, 0, TAU); ctx.fillStyle = P.ink; ctx.fill(); }
  }

  const S = {
    bg(ctx, G) {
      const { VW, VH, my } = G;
      ctx.fillStyle = PAL[0].bg; ctx.fillRect(0, 0, VW, my); ctx.fillStyle = PAL[1].bg; ctx.fillRect(0, my, VW, VH - my);
      const r = rng(4); ctx.save(); for (let i = 0; i < VW * my / 300; i++) { ctx.globalAlpha = 0.06; ctx.fillStyle = r() < 0.5 ? '#8A6A3A' : '#FFFFFF'; ctx.fillRect(r() * VW, r() * my, 1 + r() * 2, 1); } ctx.restore();
      // 蓝印花布：白点攒成的小花
      ctx.fillStyle = '#F6F3EA'; const s = 34;
      for (let row = 0, y = my + 26; y < VH + s; y += s * 0.86, row++) for (let x = (row % 2) * s / 2; x < VW + s; x += s) { ctx.globalAlpha = 0.34; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 1.5, 0, TAU); ctx.fill(); } ctx.beginPath(); ctx.arc(x, y, 1.2, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
      if (G.view === 'scene') {   // 两角的祥云
        for (const [cx, cy, sc, fl] of [[62, 122, 1, 1], [VW - 70, 96, 0.8, -1]]) { ctx.save(); ctx.translate(cx, cy); ctx.scale(sc * fl, sc);
          paper(ctx, G, () => { ctx.beginPath(); ctx.moveTo(-50, 12); ctx.bezierCurveTo(-60, -8, -34, -18, -24, -6); ctx.bezierCurveTo(-22, -30, 12, -32, 14, -8); ctx.bezierCurveTo(30, -22, 54, -8, 44, 12); ctx.closePath(); }, '#EBC2B4', 0.6);
          ctx.strokeStyle = PAL[0].bg; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(-6, -6, 9, 0.3, 4.6); ctx.stroke(); ctx.beginPath(); ctx.arc(24, 0, 7, 3.4, 7.4); ctx.stroke(); ctx.restore(); }
      }
      // 水面：一条锯齿纸边
      paper(ctx, G, () => { ctx.beginPath(); ctx.moveTo(-5, my - 5); ctx.lineTo(VW + 5, my - 5); for (let x = VW + 5; x >= -5; x -= 7) { ctx.lineTo(x, my + 1); ctx.lineTo(x - 3.500, my + 5.500); } ctx.closePath(); }, '#FFFDF6', 1.2);
      ctx.fillStyle = GOLD; ctx.fillRect(0, my - 5, VW, 1.6);
    },
    slab(ctx, G, h) {
      const { c, W, H } = G, P = PAL[h], pad = c * 0.14;
      paper(ctx, G, () => rr(ctx, -pad, -pad, W * c + 2 * pad, H * c + 2 * pad, c * 0.1), P.sheet, 2.4);
      ctx.strokeStyle = h ? '#F6F3EA' : P.main; ctx.globalAlpha = h ? 0.5 : 0.75; ctx.lineWidth = c * 0.018; rr(ctx, -pad * 0.5, -pad * 0.5, W * c + pad, H * c + pad, c * 0.06); if (h) ctx.setLineDash([c * 0.07, c * 0.06]); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    },
    floor(ctx, G, h, x, y, k, ch) {
      const { c } = G, P = PAL[h], g = c * 0.045;
      ctx.save(); ctx.translate(x * c, y * c);
      paper(ctx, G, () => rr(ctx, g, g, c - 2 * g, c - 2 * g, c * 0.05), (x + y) & 1 ? P.tile2 : P.tile, 0.25);
      if (k === Engine.PLATE) { ctx.translate(c / 2, c / 2);   // 金色的花钮
        paper(ctx, G, () => { ctx.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, rad = c * (0.31 + 0.022 * Math.cos(a * 10)); ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); } ctx.closePath(); }, GOLD, 1);
        flower(ctx, 5, c * 0.05, c * 0.2, c * 0.06); ctx.fillStyle = (x + y) & 1 ? P.tile2 : P.tile; ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, c * 0.035, 0, TAU); ctx.fillStyle = GOLDD; ctx.fill();
      } else if (k === Engine.EXIT) { ctx.translate(c / 2, c / 2);   // 团花
        paper(ctx, G, () => { ctx.beginPath(); for (let i = 0; i <= 64; i++) { const a = i / 64 * TAU, rad = c * (0.35 + 0.03 * Math.abs(Math.cos(a * 6))); ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); } ctx.closePath(); }, P.exit, 0.8);
        ctx.fillStyle = (x + y) & 1 ? P.tile2 : P.tile; flower(ctx, 8, c * 0.1, c * 0.29, c * 0.055); ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, c * 0.06, 0, TAU); ctx.fill();
      } else if (k === Engine.DOOR && G.open) { ctx.fillStyle = GOLD; for (const q of [0.24, 0.5, 0.76]) { ctx.beginPath(); ctx.arc(c * q, c * 0.5, c * 0.05, 0, TAU); ctx.fill(); } }
      ctx.restore();
    },
    wall(ctx, G, h, x, y) {
      const { c } = G, P = PAL[h], m = c * 0.02;
      ctx.save(); ctx.translate(x * c, y * c);
      paper(ctx, G, () => rr(ctx, m, m, c - 2 * m, c - 2 * m, c * 0.07), P.main, 2);
      ctx.fillStyle = P.cut; ctx.translate(c / 2, c / 2);   // 镂空的窗花：中间一朵四瓣花，四角各一个三角
      flower(ctx, 4, c * 0.05, c * 0.3, c * 0.09); ctx.fill();
      for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate(i * TAU / 4 + TAU / 8); ctx.beginPath(); ctx.moveTo(0, c * 0.5); ctx.lineTo(c * 0.1, c * 0.38); ctx.lineTo(-c * 0.1, c * 0.38); ctx.closePath(); ctx.fill(); ctx.restore(); }
      ctx.beginPath(); ctx.arc(0, 0, c * 0.045, 0, TAU); ctx.fillStyle = P.main; ctx.fill();
      ctx.restore();
    },
    sample(ctx, G, h, x, y, form) {
      const { c } = G, P = PAL[h];
      ctx.save(); ctx.translate((x + 0.5) * c, (y + 0.05) * c); ctx.scale(c, c);
      if (form === STONE) { paper(ctx, G, () => poly(ctx, ROCK, 0.18), P.rock, 1.4); const cc = (x + y) & 1 ? P.tile2 : P.tile; crescent(ctx, -0.14, 0.5, 0.11, 2.2, cc); crescent(ctx, 0.14, 0.36, 0.1, 2.6, cc); crescent(ctx, -0.02, 0.24, 0.08, 2.0, cc); }
      else { paper(ctx, G, () => { ctx.beginPath(); ctx.arc(0, 0.39, 0.3, 0, TAU); }, P.ball, 1.4); ctx.save(); ctx.translate(0, 0.39); ctx.fillStyle = (x + y) & 1 ? P.tile2 : P.tile; flower(ctx, 6, 0.06, 0.24, 0.055); ctx.fill(); ctx.restore(); }
      ctx.restore();
    },
    door(ctx, G, h, x, y, ch, up) {   // 金色的栅栏
      if (!up) return; const { c } = G;
      ctx.save(); ctx.translate(x * c, y * c);
      paper(ctx, G, () => { ctx.beginPath(); for (const q of [0.14, 0.38, 0.62, 0.86]) { const w = c * 0.085; ctx.moveTo(c * q - w, c * 0.06); ctx.lineTo(c * q - w, c * 0.84); ctx.lineTo(c * q, c * 0.97); ctx.lineTo(c * q + w, c * 0.84); ctx.lineTo(c * q + w, c * 0.06); ctx.closePath(); } ctx.rect(c * 0.04, c * 0.24, c * 0.92, c * 0.1); ctx.rect(c * 0.04, c * 0.6, c * 0.92, c * 0.1); }, GOLD, 1.8);
      ctx.fillStyle = GOLDD; for (const q of [0.14, 0.38, 0.62, 0.86]) { ctx.beginPath(); ctx.arc(c * q, c * 0.65, c * 0.022, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(c * q, c * 0.29, c * 0.022, 0, TAU); ctx.fill(); }
      ctx.restore();
    },
    gap(ctx, G, h, x, y) {   // 矮拱
      const { c } = G, P = PAL[h];
      ctx.save(); ctx.translate(x * c, y * c);
      paper(ctx, G, () => { ctx.beginPath(); ctx.moveTo(c * 0.02, c * 0.04); ctx.lineTo(c * 0.02, c * 0.98); ctx.lineTo(c * 0.98, c * 0.98); ctx.lineTo(c * 0.98, c * 0.04); ctx.lineTo(c * 0.76, c * 0.04); ctx.lineTo(c * 0.76, c * 0.42); ctx.arc(c * 0.5, c * 0.42, c * 0.26, 0, Math.PI); ctx.lineTo(c * 0.24, c * 0.04); ctx.closePath(); }, P.main, 2);
      teeth(ctx, c * 0.1, c * 0.9, c * 0.9, -c * 0.1, 6, P.cut);
      ctx.restore();
    },
    creature(ctx, G, h, x, y, form) {
      const { c } = G, P = PAL[h], cc = P.cut;
      ctx.save(); ctx.translate((x + 0.5) * c, (y + 0.03) * c); ctx.scale(c, c);
      if (form === BLOB) {   // 两只尖耳、两只小脚
        paper(ctx, G, () => { ctx.beginPath(); for (const sx of [-1, 1]) { ctx.moveTo(sx * 0.3, 0.6); ctx.lineTo(sx * 0.33, 0.93); ctx.lineTo(sx * 0.1, 0.74); ctx.closePath(); ctx.moveTo(sx * 0.27, 0.16); ctx.arc(sx * 0.17, 0.16, 0.1, 0, Math.PI, true); ctx.closePath(); } }, P.mainD, 1.2);
        paper(ctx, G, () => bodyPath(ctx), P.main, 1.6);
        teeth(ctx, -0.27, 0.27, 0.2, 0.075, 7, cc); crescent(ctx, -0.25, 0.44, 0.075, 1.2, cc); crescent(ctx, 0.25, 0.44, 0.075, 1.9, cc);
        eyes(ctx, G, P, 0.52, 0.14); ctx.beginPath(); ctx.arc(0, 0.37, 0.05, Math.PI, TAU); ctx.fillStyle = cc; ctx.fill();
      } else if (form === STONE) {
        paper(ctx, G, () => { ctx.beginPath(); ctx.moveTo(0.02, 0.7); ctx.lineTo(0.16, 0.95); ctx.lineTo(0.2, 0.68); ctx.closePath(); }, P.mainD, 1.2);
        paper(ctx, G, () => poly(ctx, ROCK, 0.18), P.main, 1.6); crescent(ctx, -0.22, 0.6, 0.09, 2.3, cc); crescent(ctx, 0.24, 0.58, 0.08, 2.8, cc); teeth(ctx, -0.24, 0.26, 0.17, 0.06, 6, cc);
        eyes(ctx, G, P, 0.42, 0.13, 0.5);
      } else {
        paper(ctx, G, () => { ctx.beginPath(); ctx.arc(0, 0.39, 0.31, 0, TAU); }, P.main, 1.6);
        ctx.save(); ctx.translate(0, 0.39); ctx.fillStyle = cc; for (let i = 0; i < 10; i++) { if (i > 0 && i < 4) continue; const a = i / 10 * TAU + 0.31; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 0.235, Math.sin(a) * 0.235, 0.045, 0.022, a, 0, TAU); ctx.fill(); } ctx.restore();
        eyes(ctx, G, P, 0.47, 0.125, 0.9);
      }
      ctx.restore();
    },
    overlay(ctx, G) {
      if (!G.beam) return; const [x0, y0] = scr(G, 0, G.beam.x + 0.5, 0.1), [x1, y1] = scr(G, 1, G.beam.x + 0.5, 0.12);
      for (let i = 0; i < 4; i++) { const yy = lerp(y0, y1, i / 3), s = i === 1 || i === 2 ? 6 : 4.2; paper(ctx, G, () => { ctx.beginPath(); ctx.moveTo(x0, yy - s * 1.35); ctx.lineTo(x0 + s, yy); ctx.lineTo(x0, yy + s * 1.35); ctx.lineTo(x0 - s, yy); ctx.closePath(); }, GOLD, 1); }
    },
    hud(ctx, G) {
      const { VW, VH } = G;
      paper(ctx, G, () => { ctx.beginPath(); ctx.moveTo(14, 22); ctx.lineTo(74, 22); ctx.lineTo(88, 43); ctx.lineTo(74, 64); ctx.lineTo(14, 64); ctx.closePath(); }, PAL[0].main, 1.6);
      ctx.fillStyle = '#FFFDF6'; ctx.font = '700 24px Georgia,serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('07', 44, 44.500); ctx.beginPath(); ctx.arc(76, 43, 3.200, 0, TAU); ctx.fill();
      const disc = (cx, cy, r, col) => paper(ctx, G, () => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); }, col, 1.6);
      disc(VW - 38, 43, 22, '#FFFDF6'); ctx.fillStyle = PAL[0].main; ctx.font = '700 24px Georgia,serif'; ctx.fillText('?', VW - 38, 44.500);
      disc(40, VH - 42, 23, '#F6F3EA'); ctx.strokeStyle = PAL[1].bg; ctx.lineWidth = 3.2; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(50, VH - 42); ctx.lineTo(31, VH - 42); ctx.moveTo(38.500, VH - 49.500); ctx.lineTo(31, VH - 42); ctx.lineTo(38.500, VH - 34.500); ctx.stroke();
      paper(ctx, G, () => { ctx.beginPath(); for (let i = 0; i <= 64; i++) { const a = i / 64 * TAU, rad = 40 + 2.6 * Math.cos(a * 12); ctx.lineTo(VW - 56 + Math.cos(a) * rad, VH - 58 + Math.sin(a) * rad); } ctx.closePath(); }, PAL[0].main, 2);
      ctx.save(); ctx.translate(VW - 56, VH - 58); ctx.fillStyle = '#FFFDF6'; flower(ctx, 8, 9, 30, 6.500); ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, 5.500, 0, TAU); ctx.fill(); ctx.restore();
    },
  };
  ART.styles.papercut = { name: '剪纸', scene(ctx, G) { traverse(ctx, G, S); } };
})();
