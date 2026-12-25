// 干净实验室：白色测试间，粗描边平涂。画面里只有史莱姆和黄黑警示色是彩色。
// 水面换成一块厚玻璃：这边是亮的测试间，另一边是暗的观察室。
(() => {
  const PAL = [
    { bg: '#EEF1F4', panel: '#DEE3E9', slab: '#D3D9E1', bank: '#A9B2BF', tileA: '#FFFFFF', tileB: '#F3F5F8', tick: '#B7C0CC', wall: '#C5CDD8', wallF: '#8E99A9', wallIn: '#AEB8C5', line: '#2B3440', rock: '#B4BCC8', rockS: '#8D97A6', ped: '#DDE2E9' },
    { bg: '#1B2129', panel: '#232A34', slab: '#12161C', bank: '#0A0D12', tileA: '#2C343F', tileB: '#28303A', tick: '#465160', wall: '#566376', wallF: '#39434F', wallIn: '#465261', line: '#0C1016', rock: '#7D8898', rockS: '#5E6979', ped: '#3A4350' },
  ];
  const HZ = '#FFCB1F', HZD = '#D9A400', INK = '#22272E';
  const out = (ctx, c, P) => { ctx.lineWidth = Math.max(2, c * 0.04); ctx.strokeStyle = P.line; ctx.lineJoin = 'round'; ctx.stroke(); };
  function stripes(ctx, c, x0, y0, w, hgt) { ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, hgt); ctx.clip(); ctx.fillStyle = HZ; ctx.fillRect(x0, y0, w, hgt); ctx.strokeStyle = INK; ctx.lineWidth = c * 0.07; ctx.beginPath(); for (let d = -hgt; d < w + hgt; d += c * 0.16) { ctx.moveTo(x0 + d, y0); ctx.lineTo(x0 + d + hgt, y0 + hgt); } ctx.stroke(); ctx.restore(); }

  const S = {
    bg(ctx, G) {
      const { VW, VH, my } = G;
      for (const h of [0, 1]) { const P = PAL[h], y0 = h ? my : 0, y1 = h ? VH : my; ctx.fillStyle = P.bg; ctx.fillRect(0, y0, VW, y1 - y0); ctx.strokeStyle = P.panel; ctx.lineWidth = 2; ctx.beginPath(); for (let x = 30; x < VW; x += 110) { ctx.moveTo(x, y0); ctx.lineTo(x, y1); } for (let k = 1; k < 3; k++) { const y = h ? my + k * 150 : my - k * 150; ctx.moveTo(0, y); ctx.lineTo(VW, y); } ctx.stroke(); }
      // 厚玻璃
      ctx.fillStyle = '#BFE9F5'; ctx.fillRect(0, my - 4, VW, 8); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, my - 4, VW, 2); ctx.fillStyle = '#6FB6CC'; ctx.fillRect(0, my + 2.5, VW, 1.5);
      ctx.fillStyle = INK; for (const x of [10, VW - 10]) { ctx.beginPath(); ctx.arc(x, my, 3.2, 0, TAU); ctx.fill(); }
    },
    slab(ctx, G, h) {
      const { c, W, H } = G, P = PAL[h], pad = c * 0.12, th = c * 0.16;
      rr(ctx, -pad, -pad - th, W * c + 2 * pad, H * c + 2 * pad + th + c * 0.18, c * 0.1); ctx.fillStyle = P.bank; ctx.fill(); out(ctx, c, P);
      rr(ctx, -pad, -pad, W * c + 2 * pad, H * c + 2 * pad + c * 0.18, c * 0.1); ctx.fillStyle = P.slab; ctx.fill(); out(ctx, c, P);
    },
    floor(ctx, G, h, x, y, k, ch) {
      const { c } = G, P = PAL[h], g = c * 0.035;
      ctx.save(); ctx.translate(x * c, y * c);
      rr(ctx, g, g, c - 2 * g, c - 2 * g, c * 0.05); ctx.fillStyle = (x + y) & 1 ? P.tileB : P.tileA; ctx.fill();
      ctx.strokeStyle = P.tick; ctx.lineWidth = Math.max(1, c * 0.018); ctx.beginPath(); for (const [ax, ay] of [[0.14, 0.14], [0.86, 0.14], [0.14, 0.86], [0.86, 0.86]]) { ctx.moveTo(c * (ax - 0.05), c * ay); ctx.lineTo(c * (ax + 0.05), c * ay); ctx.moveTo(c * ax, c * (ay - 0.05)); ctx.lineTo(c * ax, c * (ay + 0.05)); } ctx.stroke();
      if (k === Engine.PLATE) {   // 警示条纹的踏板
        rr(ctx, c * 0.16, c * 0.16, c * 0.68, c * 0.68, c * 0.07); ctx.save(); ctx.clip(); stripes(ctx, c, c * 0.16, c * 0.16, c * 0.68, c * 0.68); ctx.restore(); rr(ctx, c * 0.16, c * 0.16, c * 0.68, c * 0.68, c * 0.07); out(ctx, c, P);
        ctx.beginPath(); ctx.arc(c / 2, c / 2, c * 0.2, 0, TAU); ctx.fillStyle = HZ; ctx.fill(); out(ctx, c, P); ctx.beginPath(); ctx.arc(c * 0.45, c * 0.56, c * 0.05, 0, TAU); ctx.fillStyle = '#FFF3B0'; ctx.fill();
      } else if (k === Engine.EXIT) {   // 地上的出口标记
        const col = SLIME.COL.cel[h]; ctx.translate(c / 2, c / 2); ctx.beginPath(); ctx.arc(0, 0, c * 0.33, 0, TAU); ctx.fillStyle = col.fill; ctx.globalAlpha = 0.22; ctx.fill(); ctx.globalAlpha = 1;
        ctx.setLineDash([c * 0.17, c * 0.09]); ctx.lineWidth = c * 0.07; ctx.strokeStyle = col.fill; ctx.stroke(); ctx.setLineDash([]);
        ctx.lineWidth = c * 0.05; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); for (const a of [0, TAU / 4, TAU / 2, TAU * 0.75]) { const cx = Math.cos(a), cy = Math.sin(a), px = -cy, py = cx; ctx.moveTo(cx * c * 0.2 + px * c * 0.06, cy * c * 0.2 + py * c * 0.06); ctx.lineTo(cx * c * 0.11, cy * c * 0.11); ctx.lineTo(cx * c * 0.2 - px * c * 0.06, cy * c * 0.2 - py * c * 0.06); } ctx.stroke();
      } else if (k === Engine.DOOR && G.open) { ctx.fillStyle = P.line; ctx.fillRect(c * 0.1, c * 0.46, c * 0.8, c * 0.08); ctx.fillStyle = '#5BE38A'; ctx.beginPath(); ctx.arc(c * 0.5, c * 0.5, c * 0.05, 0, TAU); ctx.fill(); }
      else if (k === Engine.SAMPLE) { ctx.beginPath(); ctx.ellipse(c / 2, c * 0.2, c * 0.38, c * 0.15, 0, 0, TAU); ctx.fillStyle = P.ped; ctx.fill(); out(ctx, c, P); }
      ctx.restore();
    },
    wall(ctx, G, h, x, y) {   // 机柜：内嵌面板、铆钉、散热口
      const { c } = G, P = PAL[h], hh = c * 0.22, r = c * 0.07;
      ctx.save(); ctx.translate(x * c, y * c);
      rr(ctx, 1, 1, c - 2, c - 2 + hh * 0.3, r); ctx.fillStyle = P.wallF; ctx.fill(); out(ctx, c, P);
      rr(ctx, 1, 1 + hh, c - 2, c - 2, r); ctx.fillStyle = P.wall; ctx.fill(); out(ctx, c, P);
      rr(ctx, c * 0.13, c * 0.13 + hh, c * 0.74, c * 0.74, r * 0.6); ctx.fillStyle = P.wallIn; ctx.fill();
      ctx.fillStyle = P.line; for (const [ax, ay] of [[0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]]) { ctx.beginPath(); ctx.arc(c * ax, c * ay + hh, c * 0.025, 0, TAU); ctx.fill(); }
      ctx.lineWidth = c * 0.035; ctx.lineCap = 'round'; ctx.strokeStyle = P.line; ctx.beginPath(); for (const q of [0.4, 0.5, 0.6]) { ctx.moveTo(c * 0.34, c * q + hh); ctx.lineTo(c * 0.66, c * q + hh); } ctx.stroke();
      ctx.restore();
    },
    sample(ctx, G, h, x, y, form) {
      const { c } = G, P = PAL[h];
      ctx.save(); ctx.translate((x + 0.5) * c, (y + 0.1) * c); ctx.scale(c, c); ctx.lineJoin = ctx.lineCap = 'round';
      const shape = () => form === STONE ? poly(ctx, SLIME.ROCK, 0.2) : (ctx.beginPath(), ctx.arc(0, 0.36, 0.29, 0, TAU));
      ctx.save(); ctx.scale(0.9, 0.9); shape(); ctx.fillStyle = form === STONE ? P.rock : '#FFFFFF'; ctx.fill(); ctx.save(); shape(); ctx.clip();
      ctx.fillStyle = form === STONE ? P.rockS : '#C9D2DE'; ctx.beginPath(); ctx.rect(-1, -1, 2, 2.5); ctx.arc(-0.09, 0.48, 0.38, 0, TAU, true); ctx.fill('evenodd');
      if (form !== STONE) { ctx.strokeStyle = INK; ctx.lineWidth = 0.05; ctx.beginPath(); ctx.ellipse(0, 0.5, 0.36, 0.2, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, 0.38, 0.36, 0.2, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(-0.12, 0.52, 0.07, 0.035, 0.5, 0, TAU); ctx.fill(); }
      ctx.restore(); if (form === STONE) { ctx.strokeStyle = P.line; ctx.lineWidth = 0.025; ctx.beginPath(); ctx.moveTo(-0.3, 0.52); ctx.lineTo(-0.2, 0.42); ctx.lineTo(-0.26, 0.32); ctx.stroke(); }
      ctx.lineWidth = 0.052; ctx.strokeStyle = P.line; shape(); ctx.stroke(); ctx.restore(); ctx.restore();
    },
    door(ctx, G, h, x, y, ch, up) {   // 闸门：两扇门板、一道警示条、一颗红灯
      if (!up) return; const { c } = G, P = PAL[h], m = c * 0.06, dh = c * 0.24;
      ctx.save(); ctx.translate(x * c, y * c);
      rr(ctx, m, m, c - 2 * m, c - 2 * m, c * 0.05); ctx.fillStyle = P.wallF; ctx.fill(); out(ctx, c, P);
      rr(ctx, m, m + dh, c - 2 * m, c - 2 * m, c * 0.05); ctx.fillStyle = P.wall; ctx.fill(); out(ctx, c, P);
      stripes(ctx, c, m + c * 0.03, c * 0.42 + dh, c - 2 * m - c * 0.06, c * 0.16); ctx.strokeStyle = P.line; ctx.lineWidth = Math.max(1.5, c * 0.03); ctx.strokeRect(m + c * 0.03, c * 0.42 + dh, c - 2 * m - c * 0.06, c * 0.16);
      ctx.beginPath(); ctx.moveTo(c / 2, m + dh); ctx.lineTo(c / 2, c - m + dh); ctx.stroke(); ctx.beginPath(); ctx.arc(c * 0.5, c * 0.78 + dh, c * 0.055, 0, TAU); ctx.fillStyle = '#FF5A4F'; ctx.fill(); ctx.stroke();
      ctx.restore();
    },
    gap(ctx, G, h, x, y) {   // 通风管：矮矮的一截
      const { c } = G, P = PAL[h], up = c * 0.38;
      ctx.save(); ctx.translate(x * c, y * c);
      ctx.fillStyle = P.wallF; for (const ax of [0.04, 0.8]) { ctx.beginPath(); ctx.rect(c * ax, c * 0.05, c * 0.16, up); ctx.fill(); out(ctx, c, P); }
      ctx.fillStyle = '#0B0E13'; ctx.fillRect(c * 0.2, c * 0.08, c * 0.6, up - c * 0.03);
      rr(ctx, 1, up, c - 2, c - 2, c * 0.07); ctx.fillStyle = P.wall; ctx.fill(); out(ctx, c, P);
      ctx.lineWidth = c * 0.045; ctx.lineCap = 'round'; ctx.strokeStyle = P.line; ctx.beginPath(); for (const q of [0.3, 0.44, 0.58, 0.72]) { ctx.moveTo(c * 0.22, c * q + up); ctx.lineTo(c * 0.78, c * q + up); } ctx.stroke();
      ctx.restore();
    },
    creature(ctx, G, h, x, y, form) { SLIME.at(ctx, G, 'cel', form, h, x, y, 0.07); },
    overlay(ctx, G) {
      if (!G.beam) return; const [x0, y0] = scr(G, 0, G.beam.x + 0.5, 0.03), [x1, y1] = scr(G, 1, G.beam.x + 0.5, 0.03);
      ctx.strokeStyle = '#22B8E6'; ctx.lineWidth = 3; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]);
      ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; for (const [yy, d] of [[y0, 1], [y1, -1]]) { ctx.beginPath(); ctx.moveTo(x0 - 7, yy + d * 6); ctx.lineTo(x0 - 7, yy); ctx.lineTo(x0 + 7, yy); ctx.lineTo(x0 + 7, yy + d * 6); ctx.stroke(); }
    },
    hud(ctx, G) {
      const { VW, VH } = G;
      const key = (x, y, w, hgt, face, line) => { ctx.fillStyle = line; rr(ctx, x, y + 4, w, hgt, 8); ctx.fill(); rr(ctx, x, y, w, hgt, 8); ctx.fillStyle = face; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = line; ctx.stroke(); };
      key(14, 20, 112, 42, '#FFFFFF', INK); ctx.fillStyle = INK; ctx.font = '700 18px ui-monospace,Menlo,Consolas,monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('TEST 07', 70, 42);
      key(VW - 58, 20, 44, 42, '#FFFFFF', INK); ctx.fillStyle = INK; ctx.font = '700 22px ui-monospace,Menlo,Consolas,monospace'; ctx.fillText('?', VW - 36, 42);
      key(16, VH - 64, 46, 44, '#39434F', '#0C1016'); ctx.strokeStyle = '#E8EDF3'; ctx.lineWidth = 3.2; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(49, VH - 42); ctx.lineTo(30, VH - 42); ctx.moveTo(37.5, VH - 49.5); ctx.lineTo(30, VH - 42); ctx.lineTo(37.5, VH - 34.5); ctx.stroke();
      key(VW - 94, VH - 96, 78, 76, HZ, '#0C1016'); ctx.save(); ctx.translate(VW - 55, VH - 34); ctx.scale(56, -56); SLIME.draw.cel(ctx, 56, G.dpr, 'dome', SLIME.COL.cel[0]); ctx.restore();
    },
  };
  ART.styles.labroom = { name: '干净实验室', scene(ctx, G) { traverse(ctx, G, S); } };
})();
