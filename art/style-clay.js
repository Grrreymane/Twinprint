// 黏土玩具：圆滚滚的软陶小摆件，柔和的高光和投影；水面以下是玻璃桌面里的倒影，同一套东西换成夜色。
(() => {
  const PAL = [
    { bg0: '#FFEBDA', bg1: '#FFD9C2', tray: '#FFF7EA', trayS: '#E9C7A6', tileA: '#FFFDF8', tileB: '#D8F1E4', wall: '#9C7AD0', wallL: '#BBA0E6', wallD: '#6F4FA6', body: '#FF7361', bodyD: '#DE4A47', bodyL: '#FFB4A6', blush: '#FF9FB0',
      stone: '#D9A79B', stoneD: '#B57F74', rock: '#C3C6D1', rockD: '#9499A8', ballA: '#FFFFFF', ballB: '#5AA9F0', exit: '#FF7361', exitD: '#DE4A47', shadow: 'rgba(120,70,40,' },
    { bg0: '#27496B', bg1: '#1D3957', tray: '#3A668F', trayS: '#22456A', tileA: '#5283AE', tileB: '#3F7A93', wall: '#B4A2E8', wallL: '#D5C8F6', wallD: '#8773C6', body: '#42D6CC', bodyD: '#1FA6A8', bodyL: '#B5F6EE', blush: '#8FE9D0',
      stone: '#9CC9CF', stoneD: '#6FA1AB', rock: '#A9B7D4', rockD: '#7C8CB0', ballA: '#EAF2FF', ballB: '#2E6FC0', exit: '#42D6CC', exitD: '#1FA6A8', shadow: 'rgba(5,20,40,' },
  ];
  const YEL = { c: '#FFCB45', l: '#FFE69A', d: '#DDA01E' };
  // 一块软陶：自下而上的渐变 + 柔和投影
  function lump(ctx, G, draw, light, dark, y0, y1, P, depth) {
    ctx.save(); ctx.shadowColor = P.shadow + (0.22 + depth * 0.05) + ')'; ctx.shadowBlur = (3 + depth * 3) * G.dpr; ctx.shadowOffsetY = (1 + depth * 1.6) * G.dpr;
    const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, dark); g.addColorStop(1, light); ctx.fillStyle = g; draw(); ctx.fill(); ctx.restore();
  }
  function shine(ctx, x, y, rx, ry, rot, a) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fill(); ctx.restore(); }
  const ROCK = [[-0.33, 0.1], [-0.41, 0.34], [-0.3, 0.6], [-0.06, 0.74], [0.23, 0.68], [0.41, 0.44], [0.36, 0.1]];
  const bodyPath = ctx => { ctx.beginPath(); ctx.moveTo(-0.37, 0.36); ctx.bezierCurveTo(-0.37, 0.92, 0.37, 0.92, 0.37, 0.36); ctx.bezierCurveTo(0.37, 0.06, -0.37, 0.06, -0.37, 0.36); ctx.closePath(); };
  function face(ctx, P, ey, ex, sleepy) {   // 豆豆眼、腮红、一点点笑
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * (ex + 0.1), ey - 0.07, 0.06, 0.04, 0, 0, TAU); ctx.fillStyle = P.blush; ctx.globalAlpha = 0.75; ctx.fill(); ctx.globalAlpha = 1;
      if (sleepy) { ctx.beginPath(); ctx.arc(sx * ex, ey + 0.02, 0.045, Math.PI, TAU); ctx.lineWidth = 0.028; ctx.strokeStyle = '#3A2A3A'; ctx.lineCap = 'round'; ctx.stroke(); }
      else { ctx.beginPath(); ctx.ellipse(sx * ex, ey, 0.05, 0.06, 0, 0, TAU); ctx.fillStyle = '#3A2A3A'; ctx.fill(); shine(ctx, sx * ex - 0.015, ey + 0.022, 0.017, 0.017, 0, 0.95); } }
    ctx.beginPath(); ctx.arc(0, ey - 0.04, 0.04, Math.PI * 1.15, Math.PI * 1.85); ctx.lineWidth = 0.026; ctx.strokeStyle = '#3A2A3A'; ctx.lineCap = 'round'; ctx.stroke();
  }

  const S = {
    bg(ctx, G) {
      const { VW, VH, my } = G;
      let g = ctx.createLinearGradient(0, 0, 0, my); g.addColorStop(0, PAL[0].bg0); g.addColorStop(1, PAL[0].bg1); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, my);
      g = ctx.createLinearGradient(0, my, 0, VH); g.addColorStop(0, PAL[1].bg0); g.addColorStop(1, PAL[1].bg1); ctx.fillStyle = g; ctx.fillRect(0, my, VW, VH - my);
      if (G.view === 'scene') { ctx.fillStyle = '#FFFFFF'; ctx.globalAlpha = 0.5; for (const [x, y, r] of [[60, 120, 34], [96, 132, 26], [330, 84, 30], [300, 96, 22]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
      // 玻璃桌面：一条亮边，下面几道斜的反光
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, my - 1.500, VW, 3); ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(0, my + 1.500, VW, 4);
      ctx.save(); ctx.beginPath(); ctx.rect(0, my + 6, VW, VH - my); ctx.clip(); ctx.fillStyle = '#FFFFFF'; ctx.globalAlpha = 0.045; for (const x of [40, 150, 310]) { ctx.beginPath(); ctx.moveTo(x, my); ctx.lineTo(x + 46, my); ctx.lineTo(x - 120, VH); ctx.lineTo(x - 190, VH); ctx.closePath(); ctx.fill(); } ctx.restore();
    },
    slab(ctx, G, h) {
      const { c, W, H } = G, P = PAL[h], pad = c * 0.16, th = c * 0.2;
      ctx.save(); ctx.shadowColor = P.shadow + '0.3)'; ctx.shadowBlur = 16 * G.dpr; ctx.shadowOffsetY = 7 * G.dpr; rr(ctx, -pad, -pad - th, W * c + 2 * pad, H * c + 2 * pad + th, c * 0.3); ctx.fillStyle = P.trayS; ctx.fill(); ctx.restore();
      rr(ctx, -pad, -pad, W * c + 2 * pad, H * c + 2 * pad, c * 0.3); ctx.fillStyle = P.tray; ctx.fill();
    },
    floor(ctx, G, h, x, y, k, ch) {
      const { c } = G, P = PAL[h], g = c * 0.05, col = (x + y) & 1 ? P.tileB : P.tileA;
      ctx.save(); ctx.translate(x * c, y * c);
      rr(ctx, g, g - c * 0.025, c - 2 * g, c - 2 * g, c * 0.2); ctx.fillStyle = P.shadow + '0.16)'; ctx.fill();   // 压进去的一圈暗边
      rr(ctx, g, g, c - 2 * g, c - 2 * g, c * 0.2); ctx.fillStyle = col; ctx.fill();
      shine(ctx, c * 0.3, c * 0.8, c * 0.16, c * 0.035, 0, h ? 0.12 : 0.6);
      if (k === Engine.PLATE) {   // 大圆钮
        lump(ctx, G, () => { ctx.beginPath(); ctx.ellipse(c / 2, c * 0.46, c * 0.3, c * 0.27, 0, 0, TAU); }, YEL.d, YEL.d, 0, c, P, 0.6);
        lump(ctx, G, () => { ctx.beginPath(); ctx.ellipse(c / 2, c * 0.53, c * 0.3, c * 0.27, 0, 0, TAU); }, YEL.l, YEL.c, c * 0.3, c * 0.8, P, 0); shine(ctx, c * 0.42, c * 0.65, c * 0.09, c * 0.04, -0.4, 0.8);
      } else if (k === Engine.EXIT) {   // 甜甜圈一样的环
        ctx.save(); ctx.shadowColor = P.shadow + '0.3)'; ctx.shadowBlur = 4 * G.dpr; ctx.shadowOffsetY = 2 * G.dpr; ctx.beginPath(); ctx.arc(c / 2, c / 2, c * 0.28, 0, TAU); ctx.lineWidth = c * 0.13;
        const g2 = ctx.createLinearGradient(0, c * 0.15, 0, c * 0.85); g2.addColorStop(0, P.exitD); g2.addColorStop(1, P.exit); ctx.strokeStyle = g2; ctx.stroke(); ctx.restore();
        ctx.beginPath(); ctx.arc(c / 2, c / 2, c * 0.3, Math.PI * 0.55, Math.PI * 0.85); ctx.lineWidth = c * 0.035; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.stroke();
      } else if (k === Engine.DOOR && G.open) { for (const q of [0.26, 0.5, 0.74]) { ctx.beginPath(); ctx.ellipse(c * q, c * 0.5, c * 0.075, c * 0.06, 0, 0, TAU); ctx.fillStyle = P.shadow + '0.3)'; ctx.fill(); ctx.beginPath(); ctx.ellipse(c * q, c * 0.5 - c * 0.012, c * 0.06, c * 0.045, 0, 0, TAU); ctx.fillStyle = YEL.d; ctx.fill(); } }
      ctx.restore();
    },
    wall(ctx, G, h, x, y) {
      const { c } = G, P = PAL[h], hh = c * 0.26, r = c * 0.24;
      ctx.save(); ctx.translate(x * c, y * c);
      lump(ctx, G, () => rr(ctx, c * 0.02, c * 0.02, c * 0.96, c * 0.96 + hh * 0.2, r), P.wallD, P.wallD, 0, c, P, 1.6);
      lump(ctx, G, () => rr(ctx, c * 0.02, c * 0.02 + hh, c * 0.96, c * 0.96, r), P.wallL, P.wall, hh, c + hh, P, 0);
      shine(ctx, c * 0.34, c * 0.84 + hh, c * 0.2, c * 0.05, 0.05, 0.5); shine(ctx, c * 0.17, c * 0.7 + hh, c * 0.03, c * 0.03, 0, 0.5);
      ctx.restore();
    },
    sample(ctx, G, h, x, y, form) {
      const { c } = G, P = PAL[h];
      ctx.save(); ctx.translate((x + 0.5) * c, (y + 0.06) * c); ctx.scale(c, c);
      if (form === STONE) { lump(ctx, G, () => poly(ctx, ROCK, 0.42), P.rock, P.rockD, 0.1, 0.75, P, 1.2); const r = rng(cellSeed(h, x, y)); ctx.fillStyle = P.rockD; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc((r() - 0.5) * 0.5, 0.2 + r() * 0.4, 0.012 + r() * 0.012, 0, TAU); ctx.fill(); } shine(ctx, -0.14, 0.6, 0.1, 0.04, 0.5, 0.6); }
      else {   // 沙滩球
        lump(ctx, G, () => { ctx.beginPath(); ctx.arc(0, 0.39, 0.3, 0, TAU); }, P.ballA, '#D9DFEA', 0.1, 0.7, P, 1.2);
        ctx.save(); ctx.beginPath(); ctx.arc(0, 0.39, 0.3, 0, TAU); ctx.clip(); for (const [a, col] of [[0.4, P.ballB], [2.5, YEL.c], [4.6, '#FF8FA3']]) { ctx.beginPath(); ctx.moveTo(0.04, 0.5); ctx.arc(0.04, 0.5, 0.7, a, a + 0.75); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); } ctx.restore();
        shine(ctx, -0.12, 0.56, 0.08, 0.045, 0.6, 0.8);
      }
      ctx.restore();
    },
    door(ctx, G, h, x, y, ch, up) {   // 三根黄色的圆桩
      if (!up) return; const { c } = G, P = PAL[h];
      ctx.save(); ctx.translate(x * c, y * c);
      for (const q of [0.22, 0.5, 0.78]) { lump(ctx, G, () => rr(ctx, c * (q - 0.115), c * 0.1, c * 0.23, c * 0.84, c * 0.115), YEL.l, YEL.d, c * 0.1, c * 0.94, P, 1.2); shine(ctx, c * (q - 0.04), c * 0.8, c * 0.028, c * 0.07, 0, 0.75); }
      ctx.restore();
    },
    gap(ctx, G, h, x, y) {   // 积木拱门
      const { c } = G, P = PAL[h];
      ctx.save(); ctx.translate(x * c, y * c);
      lump(ctx, G, () => { ctx.beginPath(); ctx.moveTo(c * 0.03, c * 0.06); ctx.lineTo(c * 0.03, c * 0.86); ctx.quadraticCurveTo(c * 0.03, c * 1.06, c * 0.24, c * 1.06); ctx.lineTo(c * 0.76, c * 1.06); ctx.quadraticCurveTo(c * 0.97, c * 1.06, c * 0.97, c * 0.86); ctx.lineTo(c * 0.97, c * 0.06); ctx.lineTo(c * 0.74, c * 0.06); ctx.lineTo(c * 0.74, c * 0.46); ctx.arc(c * 0.5, c * 0.46, c * 0.24, 0, Math.PI); ctx.lineTo(c * 0.26, c * 0.06); ctx.closePath(); }, P.wallL, P.wallD, 0, c * 1.06, P, 1.6);
      shine(ctx, c * 0.36, c * 0.95, c * 0.16, c * 0.035, 0.05, 0.5);
      ctx.restore();
    },
    creature(ctx, G, h, x, y, form) {
      const { c } = G, P = PAL[h];
      ctx.save(); ctx.translate((x + 0.5) * c, (y + 0.03) * c); ctx.scale(c, c);
      if (form === BLOB) {
        for (const sx of [-1, 1]) lump(ctx, G, () => { ctx.beginPath(); ctx.ellipse(sx * 0.18, 0.09, 0.11, 0.065, 0, 0, TAU); }, P.bodyD, P.bodyD, 0, 0.2, P, 0.6);
        for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 0.13, 0.72); ctx.quadraticCurveTo(sx * 0.15, 0.86, sx * 0.23, 0.9); ctx.lineWidth = 0.05; ctx.lineCap = 'round'; ctx.strokeStyle = P.bodyD; ctx.stroke(); lump(ctx, G, () => { ctx.beginPath(); ctx.arc(sx * 0.24, 0.91, 0.06, 0, TAU); }, P.bodyL, P.body, 0.85, 0.97, P, 0.3); }
        lump(ctx, G, () => bodyPath(ctx), P.body, P.bodyD, 0.05, 0.75, P, 1.4); shine(ctx, -0.16, 0.68, 0.11, 0.05, 0.55, 0.6); shine(ctx, -0.27, 0.56, 0.025, 0.025, 0, 0.6);
        face(ctx, P, 0.47, 0.12);
      } else if (form === STONE) {
        ctx.beginPath(); ctx.moveTo(0, 0.7); ctx.quadraticCurveTo(0.02, 0.84, 0.1, 0.88); ctx.lineWidth = 0.05; ctx.lineCap = 'round'; ctx.strokeStyle = P.bodyD; ctx.stroke(); lump(ctx, G, () => { ctx.beginPath(); ctx.arc(0.11, 0.89, 0.055, 0, TAU); }, P.bodyL, P.body, 0.83, 0.95, P, 0.3);
        lump(ctx, G, () => poly(ctx, ROCK, 0.42), P.stone, P.stoneD, 0.1, 0.75, P, 1.4); const r = rng(40 + h); ctx.fillStyle = P.stoneD; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc((r() - 0.5) * 0.55, 0.16 + r() * 0.12, 0.012 + r() * 0.01, 0, TAU); ctx.fill(); }
        shine(ctx, -0.15, 0.61, 0.1, 0.04, 0.5, 0.5); face(ctx, P, 0.42, 0.11, true);
      } else {
        lump(ctx, G, () => { ctx.beginPath(); ctx.arc(0, 0.39, 0.31, 0, TAU); }, P.body, P.bodyD, 0.08, 0.7, P, 1.4);
        ctx.save(); ctx.beginPath(); ctx.arc(0, 0.39, 0.31, 0, TAU); ctx.clip(); ctx.fillStyle = P.bodyL; ctx.globalAlpha = 0.85; ctx.fillRect(-0.4, 0.2, 0.8, 0.1); ctx.restore();
        shine(ctx, -0.14, 0.6, 0.09, 0.045, 0.6, 0.6); face(ctx, P, 0.44, 0.11);
      }
      ctx.restore();
    },
    after(ctx, G, h) { if (h !== 1) return; const { c, W, H } = G, pad = c * 0.16; ctx.save(); rr(ctx, -pad, -pad - c * 0.2, W * c + 2 * pad, H * c + 2 * pad + c * 0.2, c * 0.3); ctx.clip(); ctx.fillStyle = '#FFFFFF'; ctx.globalAlpha = 0.06; ctx.beginPath(); ctx.moveTo(c * 0.6, -c); ctx.lineTo(c * 1.5, -c); ctx.lineTo(c * 0.2, H * c + c); ctx.lineTo(-c * 0.7, H * c + c); ctx.closePath(); ctx.fill(); ctx.restore(); },
    overlay(ctx, G) {
      if (!G.beam) return; const [x0, y0] = scr(G, 0, G.beam.x + 0.5, 0.08), [x1, y1] = scr(G, 1, G.beam.x + 0.5, 0.1);
      ctx.save(); ctx.shadowColor = '#FFFFFF'; ctx.shadowBlur = 8 * G.dpr; ctx.fillStyle = '#FFFFFF'; for (let i = 0; i < 5; i++) { const yy = lerp(y0, y1, i / 4), r = i === 2 ? 5 : 3; ctx.beginPath(); ctx.arc(x0, yy, r, 0, TAU); ctx.fill(); } ctx.restore();
    },
    hud(ctx, G) {
      const { VW, VH } = G;
      const pill = (x, y, w, hgt, a, b, P) => lump(ctx, G, () => rr(ctx, x, y, w, hgt, hgt / 2), b, a, y + hgt, y, P, 1.2);
      pill(14, 22, 78, 44, '#FFFFFF', '#F3E3D3', PAL[0]); ctx.fillStyle = '#7A5A86'; ctx.font = '800 22px "Arial Rounded MT Bold","Nunito","Arial",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('07', 53, 45);
      pill(VW - 60, 22, 46, 44, '#FFFFFF', '#F3E3D3', PAL[0]); ctx.fillText('?', VW - 37, 45);
      pill(16, VH - 66, 48, 48, '#6E9CC8', '#4C7AA6', PAL[1]); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3.4; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(50, VH - 42); ctx.lineTo(31, VH - 42); ctx.moveTo(38.500, VH - 49.500); ctx.lineTo(31, VH - 42); ctx.lineTo(38.500, VH - 34.500); ctx.stroke();
      pill(VW - 96, VH - 98, 80, 80, '#7BE3DA', '#2FB5B4', PAL[1]); shine(ctx, VW - 72, VH - 82, 14, 5, -0.4, 0.5);
      ctx.save(); ctx.translate(VW - 56, VH - 34); ctx.scale(46, -46); ctx.fillStyle = '#FFFFFF'; bodyPath(ctx); ctx.fill(); ctx.fillStyle = '#2FB5B4'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * 0.12, 0.47, 0.05, 0.06, 0, 0, TAU); ctx.fill(); } ctx.restore();
    },
  };
  ART.styles.clay = { name: '黏土', scene(ctx, G) { traverse(ctx, G, S); } };
})();
