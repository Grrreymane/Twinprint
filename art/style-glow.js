// 暗色发光：深色的房间，光只来自史莱姆自己；它把身边的地砖染亮。水面换成一面黑镜子。
(() => {
  const PAL = [
    { bg: '#0E1326', slab: '#141A31', rim: '#3A4680', tileA: '#1B2240', tileB: '#181E39', grid: '#2B3563', wall: '#2A335E', wallF: '#151B36', wallRim: '#7C90E6' },
    { bg: '#060914', slab: '#0B0F20', rim: '#252E58', tileA: '#121830', tileB: '#10152B', grid: '#1E2648', wall: '#1E2647', wallF: '#0D1226', wallRim: '#5263B0' },
  ];
  const AMB = '#FFB23E';
  const glowOn = (ctx, G, col, k) => { ctx.shadowColor = col; ctx.shadowBlur = (k || 10) * G.dpr; };

  const S = {
    bg(ctx, G) {
      const { VW, VH, my } = G;
      ctx.fillStyle = PAL[0].bg; ctx.fillRect(0, 0, VW, my); ctx.fillStyle = PAL[1].bg; ctx.fillRect(0, my, VW, VH - my);
      const r = rng(21); ctx.fillStyle = '#AFC0FF'; for (let i = 0; i < VW * VH / 2600; i++) { const x = r() * VW, y = r() * VH; ctx.globalAlpha = (y > my ? 0.1 : 0.28) * r(); ctx.fillRect(x, y, 1.4, 1.4); } ctx.globalAlpha = 1;
      ctx.save(); glowOn(ctx, G, '#9FE8FF', 8); ctx.fillStyle = '#DDF6FF'; ctx.fillRect(0, my - 1, VW, 2); ctx.restore();
    },
    slab(ctx, G, h) {
      const { c, W, H } = G, P = PAL[h], pad = c * 0.13;
      rr(ctx, -pad, -pad, W * c + 2 * pad, H * c + 2 * pad + c * 0.2, c * 0.18); ctx.fillStyle = P.slab; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = P.rim; ctx.stroke();
    },
    floor(ctx, G, h, x, y, k, ch) {
      const { c } = G, P = PAL[h], g = c * 0.035;
      ctx.save(); ctx.translate(x * c, y * c);
      rr(ctx, g, g, c - 2 * g, c - 2 * g, c * 0.1); ctx.fillStyle = (x + y) & 1 ? P.tileB : P.tileA; ctx.fill();
      for (const cr of G.cre) if (cr.h === h) { const d = Math.hypot(cr.x - x, cr.y - y), a = Math.max(0, 0.42 - d * 0.17); if (a > 0) { ctx.globalAlpha = a; ctx.fillStyle = SLIME.COL.goo[h].glow; ctx.fill(); ctx.globalAlpha = 1; } }   // 被史莱姆照亮
      ctx.lineWidth = 1; ctx.strokeStyle = P.grid; ctx.stroke();
      if (k === Engine.PLATE) { ctx.save(); glowOn(ctx, G, AMB, 9); ctx.strokeStyle = AMB; ctx.lineWidth = c * 0.05; ctx.beginPath(); ctx.arc(c / 2, c / 2, c * 0.27, 0, TAU); ctx.stroke(); ctx.fillStyle = AMB; ctx.beginPath(); ctx.arc(c / 2, c / 2, c * 0.09, 0, TAU); ctx.fill(); ctx.restore(); }
      else if (k === Engine.EXIT) { const col = SLIME.COL.goo[h].b; ctx.save(); glowOn(ctx, G, col, 12); ctx.strokeStyle = col; ctx.lineWidth = c * 0.055; ctx.beginPath(); ctx.arc(c / 2, c / 2, c * 0.32, 0, TAU); ctx.stroke(); ctx.lineWidth = c * 0.025; ctx.beginPath(); ctx.arc(c / 2, c / 2, c * 0.2, 0, TAU); ctx.stroke(); ctx.globalAlpha = 0.18; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(c / 2, c / 2, c * 0.32, 0, TAU); ctx.fill(); ctx.restore(); }
      else if (k === Engine.SAMPLE) { ctx.beginPath(); ctx.ellipse(c / 2, c * 0.16, c * 0.34, c * 0.11, 0, 0, TAU); ctx.fillStyle = '#AFC0FF'; ctx.globalAlpha = 0.1; ctx.fill(); }
      ctx.restore();
    },
    wall(ctx, G, h, x, y) {
      const { c } = G, P = PAL[h], hh = c * 0.22, r = c * 0.12;
      ctx.save(); ctx.translate(x * c, y * c);
      rr(ctx, 1.5, 1.5, c - 3, c - 3 + hh * 0.3, r); ctx.fillStyle = P.wallF; ctx.fill();
      rr(ctx, 1.5, 1.5 + hh, c - 3, c - 3, r); ctx.fillStyle = P.wall; ctx.fill();
      ctx.lineWidth = Math.max(1.2, c * 0.022); ctx.strokeStyle = P.wallRim; ctx.globalAlpha = 0.75; ctx.stroke(); ctx.globalAlpha = 1;   // 一圈棱边光
      rr(ctx, c * 0.16, c * 0.16 + hh, c * 0.68, c * 0.68, r * 0.6); ctx.globalAlpha = 0.25; ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = P.wallRim; ctx.globalAlpha = 0.5; ctx.fillRect(c * 0.42, c * 0.5 + hh, c * 0.16, c * 0.03); ctx.globalAlpha = 1;
      ctx.restore();
    },
    sample(ctx, G, h, x, y, form) {
      const { c } = G;
      ctx.save(); ctx.translate((x + 0.5) * c, (y + 0.07) * c); ctx.scale(c, c); ctx.lineJoin = 'round';
      if (form === STONE) {   // 一块晶石
        const pts = [[-0.3, 0.04], [-0.38, 0.3], [-0.16, 0.66], [0.1, 0.74], [0.34, 0.44], [0.3, 0.04]];
        ctx.save(); glowOn(ctx, G, '#9DB4FF', 7); poly(ctx, pts, 0.06); ctx.fillStyle = '#6F83C9'; ctx.fill(); ctx.restore();
        ctx.fillStyle = '#C7D4FF'; ctx.beginPath(); ctx.moveTo(-0.38, 0.3); ctx.lineTo(-0.16, 0.66); ctx.lineTo(-0.04, 0.34); ctx.lineTo(-0.3, 0.04); ctx.fill();
        ctx.fillStyle = '#93A6E8'; ctx.beginPath(); ctx.moveTo(-0.16, 0.66); ctx.lineTo(0.1, 0.74); ctx.lineTo(0.34, 0.44); ctx.lineTo(-0.04, 0.34); ctx.fill();
      } else {   // 一颗带环的光球
        ctx.save(); glowOn(ctx, G, '#9DB4FF', 8); ctx.beginPath(); ctx.arc(0, 0.36, 0.26, 0, TAU); const g = ctx.createRadialGradient(-0.08, 0.46, 0.02, 0, 0.36, 0.28); g.addColorStop(0, '#F2F5FF'); g.addColorStop(1, '#7E92D8'); ctx.fillStyle = g; ctx.fill(); ctx.restore();
        ctx.strokeStyle = '#E3E9FF'; ctx.lineWidth = 0.03; ctx.beginPath(); ctx.ellipse(0, 0.36, 0.36, 0.1, -0.35, 0.25, Math.PI - 0.25, true); ctx.stroke();
      }
      ctx.restore();
    },
    door(ctx, G, h, x, y, ch, up) {   // 两根桩子之间三道光栅
      const { c } = G, P = PAL[h];
      ctx.save(); ctx.translate(x * c, y * c);
      for (const q of [0.1, 0.9]) { rr(ctx, c * (q - 0.07), c * 0.08, c * 0.14, c * 0.9, c * 0.05); ctx.fillStyle = P.wall; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = P.wallRim; ctx.stroke(); }
      if (up) { ctx.save(); glowOn(ctx, G, AMB, 9); ctx.strokeStyle = '#FFE2A8'; ctx.lineWidth = c * 0.045; ctx.lineCap = 'round'; ctx.beginPath(); for (const q of [0.3, 0.55, 0.8]) { ctx.moveTo(c * 0.17, c * q); ctx.lineTo(c * 0.83, c * q); } ctx.stroke(); ctx.restore(); }
      ctx.restore();
    },
    gap(ctx, G, h, x, y) {
      const { c } = G, P = PAL[h];
      ctx.save(); ctx.translate(x * c, y * c);
      const arch = () => { ctx.beginPath(); ctx.moveTo(c * 0.03, c * 0.05); ctx.lineTo(c * 0.03, c * 0.9); ctx.quadraticCurveTo(c * 0.03, c * 1.04, c * 0.17, c * 1.04); ctx.lineTo(c * 0.83, c * 1.04); ctx.quadraticCurveTo(c * 0.97, c * 1.04, c * 0.97, c * 0.9); ctx.lineTo(c * 0.97, c * 0.05); ctx.lineTo(c * 0.74, c * 0.05); ctx.lineTo(c * 0.74, c * 0.44); ctx.arc(c * 0.5, c * 0.44, c * 0.24, 0, Math.PI); ctx.lineTo(c * 0.26, c * 0.05); ctx.closePath(); };
      arch(); ctx.fillStyle = P.wall; ctx.fill(); ctx.save(); glowOn(ctx, G, P.wallRim, 5); ctx.strokeStyle = P.wallRim; ctx.lineWidth = c * 0.03; ctx.beginPath(); ctx.moveTo(c * 0.74, c * 0.05); ctx.lineTo(c * 0.74, c * 0.44); ctx.arc(c * 0.5, c * 0.44, c * 0.24, 0, Math.PI); ctx.lineTo(c * 0.26, c * 0.05); ctx.stroke(); ctx.restore();
      ctx.restore();
    },
    creature(ctx, G, h, x, y, form) { SLIME.at(ctx, G, 'goo', form, h, x, y, 0.07); },
    after(ctx, G, h) {   // 黑镜子里的那一半更暗，带几道横纹
      if (h !== 1) return; const { c, W, H } = G, pad = c * 0.13;
      ctx.save(); rr(ctx, -pad, -pad, W * c + 2 * pad, H * c + 2 * pad + c * 0.2, c * 0.18); ctx.clip(); ctx.fillStyle = '#03050C'; ctx.globalAlpha = 0.12; ctx.fillRect(-pad, -pad, W * c + 2 * pad, H * c + c); ctx.globalAlpha = 0.1; for (let yy = 0; yy < H * c + c * 0.2; yy += 6) ctx.fillRect(-pad, yy, W * c + 2 * pad, 1.2); ctx.restore();
    },
    overlay(ctx, G) {
      if (!G.beam) return; const [x0, y0] = scr(G, 0, G.beam.x + 0.5, 0.02), [x1, y1] = scr(G, 1, G.beam.x + 0.5, 0.02);
      ctx.save(); glowOn(ctx, G, '#FFFFFF', 10); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(x0, G.my, 5, 0, TAU); ctx.fill(); ctx.restore();
    },
    hud(ctx, G) {
      const { VW, VH } = G, ring = (cx, cy, r, col) => { ctx.save(); glowOn(ctx, G, col, 8); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke(); ctx.restore(); };
      ctx.fillStyle = '#C9D4FF'; ctx.font = '300 34px "Helvetica Neue",Helvetica,Arial,sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('07', 20, 44);
      ring(VW - 38, 44, 20, '#7C90E6'); ctx.textAlign = 'center'; ctx.font = '300 24px "Helvetica Neue",Helvetica,Arial,sans-serif'; ctx.fillText('?', VW - 38, 45);
      ring(40, VH - 42, 21, '#5263B0'); ctx.strokeStyle = '#C9D4FF'; ctx.lineWidth = 2.4; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(49, VH - 42); ctx.lineTo(31, VH - 42); ctx.moveTo(38, VH - 49); ctx.lineTo(31, VH - 42); ctx.lineTo(38, VH - 35); ctx.stroke();
      ring(VW - 54, VH - 56, 38, SLIME.COL.goo[0].glow); ctx.save(); ctx.translate(VW - 54, VH - 34); ctx.scale(50, -50); SLIME.draw.goo(ctx, 50, G.dpr, 'dome', SLIME.COL.goo[0]); ctx.restore();
    },
  };
  ART.styles.glow = { name: '暗色发光', scene(ctx, G) { traverse(ctx, G, S); } };
})();
