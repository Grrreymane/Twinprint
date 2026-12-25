// 明亮可爱：软糖做的小世界。果冻史莱姆；水面以下是糖浆里的倒影，换成葡萄色的夜晚。
(() => {
  const PAL = [
    { bg: '#FFE9EE', slab: '#FFF8F0', bank: '#F3C3B2', tileA: '#FFFFFF', tileB: '#FFE0E9', wall: '#8EA2FF', wallL: '#C9D3FF', wallD: '#5C6CE0', rock: '#C9C3DA', rockD: '#9C94B8', wafer: '#EDC38C', waferD: '#C9965A', sh: 'rgba(160,80,90,' },
    { bg: '#43226B', slab: '#69398F', bank: '#321850', tileA: '#8653AD', tileB: '#7846A2', wall: '#CDBDFF', wallL: '#F0EAFF', wallD: '#9B86E6', rock: '#B7A9DC', rockD: '#8A7BBA', wafer: '#D9A877', waferD: '#A9774A', sh: 'rgba(20,5,40,' },
  ];
  const YEL = { c: '#FFC83D', l: '#FFE9A0', d: '#E09A12' };
  function shine(ctx, x, y, rx, ry, rot, a) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fill(); ctx.restore(); }
  function soft(ctx, G, P, draw, fill, depth) { ctx.save(); ctx.shadowColor = P.sh + (0.2 + depth * 0.06) + ')'; ctx.shadowBlur = (2 + depth * 3) * G.dpr; ctx.shadowOffsetY = (1 + depth * 1.5) * G.dpr; ctx.fillStyle = fill; draw(); ctx.fill(); ctx.restore(); }
  const vgrad = (ctx, y0, y1, a, b) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };

  const S = {
    bg(ctx, G) {
      const { VW, VH, my } = G;
      ctx.fillStyle = PAL[0].bg; ctx.fillRect(0, 0, VW, my); ctx.fillStyle = PAL[1].bg; ctx.fillRect(0, my, VW, VH - my);
      const r = rng(12), cols = ['#FF9DB5', '#8EA2FF', '#FFC83D', '#7FDB4D', '#62BBFF', '#FFFFFF'];   // 撒糖针
      for (let i = 0; i < VW * VH / 3600; i++) { const x = r() * VW, y = r() * VH, a = r() * Math.PI, bot = y > my; ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.globalAlpha = bot ? 0.22 : 0.75; ctx.fillStyle = cols[(r() * cols.length) | 0]; rr(ctx, -5, -1.8, 10, 3.6, 1.8); ctx.fill(); ctx.restore(); }
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, my - 2, VW, 4); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(0, my + 2, VW, 5);
    },
    slab(ctx, G, h) {
      const { c, W, H } = G, P = PAL[h], pad = c * 0.16, th = c * 0.2;
      soft(ctx, G, P, () => rr(ctx, -pad, -pad - th, W * c + 2 * pad, H * c + 2 * pad + th, c * 0.32), P.bank, 3);
      rr(ctx, -pad, -pad, W * c + 2 * pad, H * c + 2 * pad, c * 0.32); ctx.fillStyle = P.slab; ctx.fill();
    },
    floor(ctx, G, h, x, y, k, ch) {
      const { c } = G, P = PAL[h], g = c * 0.05;
      ctx.save(); ctx.translate(x * c, y * c);
      rr(ctx, g, g - c * 0.03, c - 2 * g, c - 2 * g, c * 0.22); ctx.fillStyle = P.sh + '0.14)'; ctx.fill();
      rr(ctx, g, g, c - 2 * g, c - 2 * g, c * 0.22); ctx.fillStyle = (x + y) & 1 ? P.tileB : P.tileA; ctx.fill(); shine(ctx, c * 0.32, c * 0.82, c * 0.15, c * 0.03, 0, h ? 0.14 : 0.7);
      if (k === Engine.PLATE) {   // 柠檬软糖按钮
        soft(ctx, G, P, () => { ctx.beginPath(); ctx.ellipse(c / 2, c * 0.47, c * 0.3, c * 0.27, 0, 0, TAU); }, YEL.d, 0.6);
        ctx.beginPath(); ctx.ellipse(c / 2, c * 0.54, c * 0.3, c * 0.27, 0, 0, TAU); ctx.fillStyle = vgrad(ctx, c * 0.3, c * 0.8, YEL.c, YEL.l); ctx.fill(); shine(ctx, c * 0.41, c * 0.66, c * 0.09, c * 0.04, -0.4, 0.85);
      } else if (k === Engine.EXIT) {   // 棒棒糖的旋涡
        const col = SLIME.COL.jelly[h]; ctx.translate(c / 2, c / 2); ctx.beginPath(); ctx.arc(0, 0, c * 0.36, 0, TAU); ctx.fillStyle = '#FFFFFF'; ctx.globalAlpha = h ? 0.25 : 0.9; ctx.fill(); ctx.globalAlpha = 1;
        ctx.strokeStyle = col.b; ctx.lineWidth = c * 0.075; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * TAU * 2.2, rad = c * (0.05 + 0.27 * t); const X = Math.cos(a) * rad, Y = Math.sin(a) * rad; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); } ctx.stroke();
      } else if (k === Engine.DOOR && G.open) { for (const q of [0.26, 0.5, 0.74]) { ctx.beginPath(); ctx.ellipse(c * q, c * 0.5, c * 0.07, c * 0.055, 0, 0, TAU); ctx.fillStyle = P.sh + '0.28)'; ctx.fill(); } }
      ctx.restore();
    },
    wall(ctx, G, h, x, y) {   // 软糖方块：透光的一整块
      const { c } = G, P = PAL[h], hh = c * 0.26, r = c * 0.26;
      ctx.save(); ctx.translate(x * c, y * c);
      soft(ctx, G, P, () => rr(ctx, c * 0.02, c * 0.02, c * 0.96, c * 0.96 + hh * 0.2, r), P.wallD, 1.6);
      rr(ctx, c * 0.02, c * 0.02 + hh, c * 0.96, c * 0.96, r); ctx.fillStyle = vgrad(ctx, hh, c + hh, P.wall, P.wallL); ctx.fill();
      rr(ctx, c * 0.14, c * 0.14 + hh, c * 0.72, c * 0.72, r * 0.6); ctx.fillStyle = '#FFFFFF'; ctx.globalAlpha = 0.2; ctx.fill(); ctx.globalAlpha = 1;
      shine(ctx, c * 0.34, c * 0.86 + hh, c * 0.2, c * 0.045, 0.05, 0.7); shine(ctx, c * 0.16, c * 0.72 + hh, c * 0.03, c * 0.03, 0, 0.7);
      ctx.restore();
    },
    sample(ctx, G, h, x, y, form) {
      const { c } = G, P = PAL[h];
      ctx.save(); ctx.translate((x + 0.5) * c, (y + 0.06) * c); ctx.scale(c, c);
      if (form === STONE) {   // 冰糖块
        soft(ctx, G, P, () => poly(ctx, SLIME.ROCK, 0.12), P.rock, 1.2); ctx.save(); poly(ctx, SLIME.ROCK, 0.12); ctx.clip(); ctx.fillStyle = P.rockD; ctx.beginPath(); ctx.moveTo(0.17, 0.67); ctx.lineTo(0.05, 0.36); ctx.lineTo(0.12, 0); ctx.lineTo(0.6, 0); ctx.lineTo(0.6, 0.7); ctx.fill();
        ctx.fillStyle = '#FFFFFF'; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.moveTo(-0.33, 0.55); ctx.lineTo(-0.1, 0.71); ctx.lineTo(0.05, 0.36); ctx.lineTo(-0.2, 0.3); ctx.fill(); ctx.restore(); shine(ctx, -0.16, 0.52, 0.07, 0.03, 0.5, 0.9);
      } else {   // 口香糖球
        soft(ctx, G, P, () => { ctx.beginPath(); ctx.arc(0, 0.36, 0.3, 0, TAU); }, '#FFFFFF', 1.2);
        ctx.save(); ctx.beginPath(); ctx.arc(0, 0.36, 0.3, 0, TAU); ctx.clip(); ctx.lineWidth = 0.09; ctx.lineCap = 'round'; for (const [col, off] of [['#FF8FB1', 0], ['#FFC83D', 2.1], ['#8EA2FF', 4.2]]) { ctx.strokeStyle = col; ctx.beginPath(); for (let i = 0; i <= 30; i++) { const t = i / 30, a = off + t * 2.6, rad = 0.02 + 0.34 * t; const X = Math.cos(a) * rad, Y = 0.36 + Math.sin(a) * rad; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); } ctx.stroke(); }
        ctx.restore(); shine(ctx, -0.12, 0.53, 0.08, 0.045, 0.6, 0.85);
      }
      ctx.restore();
    },
    door(ctx, G, h, x, y, ch, up) {   // 三根拐杖糖
      if (!up) return; const { c } = G, P = PAL[h];
      ctx.save(); ctx.translate(x * c, y * c);
      for (const q of [0.22, 0.5, 0.78]) { soft(ctx, G, P, () => rr(ctx, c * (q - 0.11), c * 0.1, c * 0.22, c * 0.84, c * 0.11), '#FFFFFF', 1.2);
        ctx.save(); rr(ctx, c * (q - 0.11), c * 0.1, c * 0.22, c * 0.84, c * 0.11); ctx.clip(); ctx.strokeStyle = YEL.c; ctx.lineWidth = c * 0.09; ctx.beginPath(); for (let k = -1; k < 6; k++) { ctx.moveTo(c * (q - 0.2), c * (0.02 + k * 0.2)); ctx.lineTo(c * (q + 0.2), c * (0.2 + k * 0.2)); } ctx.stroke(); ctx.restore();
        shine(ctx, c * (q - 0.04), c * 0.78, c * 0.025, c * 0.08, 0, 0.8); }
      ctx.restore();
    },
    gap(ctx, G, h, x, y) {   // 威化饼搭的矮拱
      const { c } = G, P = PAL[h];
      ctx.save(); ctx.translate(x * c, y * c);
      const arch = () => { ctx.beginPath(); ctx.moveTo(c * 0.03, c * 0.06); ctx.lineTo(c * 0.03, c * 0.92); ctx.quadraticCurveTo(c * 0.03, c * 1.04, c * 0.16, c * 1.04); ctx.lineTo(c * 0.84, c * 1.04); ctx.quadraticCurveTo(c * 0.97, c * 1.04, c * 0.97, c * 0.92); ctx.lineTo(c * 0.97, c * 0.06); ctx.lineTo(c * 0.74, c * 0.06); ctx.lineTo(c * 0.74, c * 0.46); ctx.arc(c * 0.5, c * 0.46, c * 0.24, 0, Math.PI); ctx.lineTo(c * 0.26, c * 0.06); ctx.closePath(); };
      soft(ctx, G, P, arch, P.wafer, 1.6); ctx.save(); arch(); ctx.clip(); ctx.strokeStyle = P.waferD; ctx.globalAlpha = 0.55; ctx.lineWidth = c * 0.022; ctx.beginPath(); for (let k = 0.14; k < 1; k += 0.14) { ctx.moveTo(c * k, 0); ctx.lineTo(c * k, c * 1.1); ctx.moveTo(0, c * (k + 0.08)); ctx.lineTo(c, c * (k + 0.08)); } ctx.stroke(); ctx.restore();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(c * 0.03, c * 0.9); ctx.quadraticCurveTo(c * 0.03, c * 1.04, c * 0.16, c * 1.04); ctx.lineTo(c * 0.84, c * 1.04); ctx.quadraticCurveTo(c * 0.97, c * 1.04, c * 0.97, c * 0.9); for (let k = 5; k >= 0; k--) ctx.quadraticCurveTo(c * (0.11 + k * 0.157 + 0.08), c * (k % 2 ? 0.8 : 0.86), c * (0.03 + k * 0.157), c * 0.9); ctx.fill();
      ctx.restore();
    },
    creature(ctx, G, h, x, y, form) { SLIME.at(ctx, G, 'jelly', form, h, x, y); },
    after(ctx, G, h) { if (h !== 1) return; const { c, W, H } = G, pad = c * 0.16; ctx.save(); rr(ctx, -pad, -pad - c * 0.2, W * c + 2 * pad, H * c + 2 * pad + c * 0.2, c * 0.32); ctx.clip(); ctx.fillStyle = '#FFFFFF'; ctx.globalAlpha = 0.06; ctx.beginPath(); ctx.moveTo(c * 0.7, -c); ctx.lineTo(c * 1.6, -c); ctx.lineTo(c * 0.3, H * c + c); ctx.lineTo(-c * 0.6, H * c + c); ctx.closePath(); ctx.fill(); ctx.restore(); },
    overlay(ctx, G) {
      if (!G.beam) return; const [x0, y0] = scr(G, 0, G.beam.x + 0.5, 0.02), [x1, y1] = scr(G, 1, G.beam.x + 0.5, 0.02);
      ctx.save(); ctx.shadowColor = '#FFFFFF'; ctx.shadowBlur = 6 * G.dpr; ctx.fillStyle = '#FFFFFF';
      for (let i = 0; i < 3; i++) { const yy = lerp(y0, y1, i / 2), s = i === 1 ? 8 : 5; ctx.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, rad = k % 2 ? s * 0.38 : s; ctx.lineTo(x0 + Math.cos(a) * rad, yy + Math.sin(a) * rad); } ctx.closePath(); ctx.fill(); } ctx.restore();
    },
    hud(ctx, G) {
      const { VW, VH } = G, pill = (x, y, w, hgt, a, b, P) => { ctx.save(); ctx.shadowColor = P.sh + '0.3)'; ctx.shadowBlur = 6 * G.dpr; ctx.shadowOffsetY = 3 * G.dpr; rr(ctx, x, y, w, hgt, hgt / 2); ctx.fillStyle = vgrad(ctx, y, y + hgt, a, b); ctx.fill(); ctx.restore(); };
      pill(14, 22, 78, 44, '#FFFFFF', '#FFE6EC', PAL[0]); ctx.fillStyle = '#C25A7B'; ctx.font = '800 22px "Arial Rounded MT Bold","Nunito","Arial",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('07', 53, 45);
      pill(VW - 60, 22, 46, 44, '#FFFFFF', '#FFE6EC', PAL[0]); ctx.fillText('?', VW - 37, 45);
      pill(16, VH - 66, 48, 48, '#A77AD0', '#8556B0', PAL[1]); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3.4; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(50, VH - 42); ctx.lineTo(31, VH - 42); ctx.moveTo(38.5, VH - 49.5); ctx.lineTo(31, VH - 42); ctx.lineTo(38.5, VH - 34.5); ctx.stroke();
      pill(VW - 96, VH - 98, 80, 80, '#FFFFFF', '#F1E6FF', PAL[1]); ctx.save(); ctx.translate(VW - 56, VH - 84); ctx.scale(58, 58); ctx.scale(1, 1); ctx.translate(0, 0.86); ctx.scale(1, -1); SLIME.draw.jelly(ctx, 58, G.dpr, 'dome', SLIME.COL.jelly[0]); ctx.restore();
    },
  };
  ART.styles.candy = { name: '明亮可爱', scene(ctx, G) { traverse(ctx, G, S); } };
})();
