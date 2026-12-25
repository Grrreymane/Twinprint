// A 牛皮纸拼贴：照参考图的手工纸艺。木托盘上铺着纸片地砖，木块墙、三角纹饰带、叶子和小彩旗。
// 水面以下是池塘里的倒影：同一套东西换成青绿色调，主角从橙色变成青色。
(() => {
  const PAL = [
    { bg: '#F4EAD5', wood: '#9C6A43', woodL: '#BC8756', woodD: '#6B4530', tileA: '#FBF2DE', tileB: '#E8E6C4', band: '#F7E6BC', tri: '#5FA3A0', rock: ['#D4C8B4', '#B9AA94', '#93826C'], gate: '#CC9159', gateBand: '#E0803A', brass: '#DDAA48', brassD: '#A87A22', acc: '#E0803A', accD: '#B85C20', leaf: ['#8FA36B', '#6E8B5B', '#B4C48A', '#7F9A62'] },
    { bg: '#CFE2DC', wood: '#6E9D99', woodL: '#8EBAB4', woodD: '#44706F', tileA: '#EDF5EC', tileB: '#D0E5DA', band: '#EDF5EC', tri: '#D99A6A', rock: ['#C9D9D3', '#A9BFB9', '#829E99'], gate: '#9CC3BC', gateBand: '#D99A6A', brass: '#DCCB8E', brassD: '#A8975A', acc: '#4E9AA0', accD: '#327884', leaf: ['#7FB0A2', '#5E968C', '#A6CFC2', '#6FA598'] },
  ];
  const { sheet, tex, fillPoly, diamond } = CRITTER;
  const fine = (ctx, x0, y0, w, h, seed) => { const r = rng(seed); for (let i = 0; i < w * h / 55; i++) { const lite = r() < 0.5; ctx.globalAlpha = lite ? 0.22 : 0.06; ctx.fillStyle = lite ? '#FFFFFF' : '#5A4024'; ctx.fillRect(x0 + r() * w, y0 + r() * h, 0.7 + r() * 0.8, 0.7 + r() * 0.8); } ctx.globalAlpha = 1; };
  const rivet = (ctx, P, x, y, r) => { ctx.beginPath(); ctx.arc(x, y - r * 0.18, r, 0, TAU); ctx.fillStyle = P.brassD; ctx.fill(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = P.brass; ctx.fill(); ctx.beginPath(); ctx.arc(x - r * 0.3, y + r * 0.3, r * 0.3, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fill(); };
  function zig(ctx, x0, y0, w, hgt, n, c1, c2) { ctx.fillStyle = c1; ctx.fillRect(x0, y0, w, hgt); ctx.fillStyle = c2; ctx.beginPath(); const s = w / n; for (let i = 0; i < n; i++) { ctx.moveTo(x0 + i * s, y0); ctx.lineTo(x0 + (i + 0.5) * s, y0 + hgt); ctx.lineTo(x0 + (i + 1) * s, y0); ctx.closePath(); } ctx.fill(); }
  const leafPath = (ctx, l, w) => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(l * 0.45, w, l, 0); ctx.quadraticCurveTo(l * 0.45, -w, 0, 0); ctx.closePath(); };
  function leaf(ctx, G, x, y, rot, l, col, seed) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); sheet(ctx, G.dpr, 1, () => leafPath(ctx, l, l * 0.3), col, { depth: 0.8, bbox: [0, -l * 0.3, l, l * 0.3], seed, inside: () => { ctx.strokeStyle = 'rgba(60,70,40,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(l - 3, 0); ctx.stroke(); } }); ctx.restore(); }
  function sprout(ctx, s, col) { ctx.fillStyle = col; for (const [a, l] of [[Math.PI / 2, 1], [Math.PI / 2 + 0.85, 0.72], [Math.PI / 2 - 0.85, 0.72]]) { ctx.save(); ctx.rotate(a); leafPath(ctx, s * l, s * l * 0.28); ctx.fill(); ctx.restore(); } }
  const ROCKP = [[-0.36, 0.04], [-0.42, 0.3], [-0.26, 0.58], [0.02, 0.7], [0.28, 0.6], [0.42, 0.36], [0.36, 0.04]];

  const S = {
    bg(ctx, G) {
      const { VW, VH, my } = G, P0 = PAL[0], P1 = PAL[1];
      ctx.fillStyle = P0.bg; ctx.fillRect(0, 0, VW, my); ctx.fillStyle = P1.bg; ctx.fillRect(0, my, VW, VH - my); fine(ctx, 0, 0, VW, VH, 3);
      if (G.view === 'scene') {
        // 远处的拱窗
        ctx.strokeStyle = '#D3DAC0'; ctx.lineWidth = 11; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.arc(VW / 2, 180, 150, Math.PI, TAU); ctx.moveTo(VW / 2 - 150, 180); ctx.lineTo(VW / 2 - 150, my); ctx.moveTo(VW / 2 + 150, 180); ctx.lineTo(VW / 2 + 150, my); ctx.moveTo(VW / 2, 30); ctx.lineTo(VW / 2, my); ctx.stroke(); ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(VW / 2 - 75, 180, 75, Math.PI, TAU); ctx.arc(VW / 2 + 75, 180, 75, Math.PI, TAU); ctx.stroke();
        // 池塘里的纸波浪和睡莲叶
        for (let k = 0; k < 3; k++) { const y0 = VH - 96 + k * 34; sheet(ctx, G.dpr, 1, () => { ctx.beginPath(); ctx.moveTo(-10, VH + 10); ctx.lineTo(-10, y0); for (let x = -10; x < VW + 30; x += 44) ctx.quadraticCurveTo(x + 22, y0 - 13, x + 44, y0); ctx.lineTo(VW + 10, VH + 10); ctx.closePath(); }, ['#BFD9D2', '#A9CDC6', '#93BFB9'][k], { depth: 0.8, bbox: [0, y0 - 14, VW, VH], seed: 40 + k, k: 0.5 }); }
        for (const [x, y, r, col] of [[330, VH - 30, 26, P1.leaf[0]], [364, VH - 64, 16, P1.leaf[2]], [118, VH - 18, 18, P1.leaf[1]]]) sheet(ctx, G.dpr, 1, () => { ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, 0.5, TAU - 0.15); ctx.closePath(); }, col, { depth: 0.8, bbox: [x - r, y - r, x + r, y + r], seed: x });
        // 两角的叶子，一串小彩旗
        const r = rng(8);
        for (const [cx, cy, dir] of [[-6, -4, 1], [VW + 6, -4, -1]]) for (let i = 0; i < 11; i++) { const a = (dir > 0 ? 0.15 : Math.PI - 0.15) + dir * (i / 10) * 1.35 + (r() - 0.5) * 0.25; leaf(ctx, G, cx + Math.cos(a) * (10 + r() * 22), cy + Math.sin(a) * (10 + r() * 22), a, 44 + r() * 26, P0.leaf[i % 4], 50 + i); }
        ctx.strokeStyle = '#8A5A3C'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(86, 6); ctx.quadraticCurveTo(VW / 2, 40, VW - 86, 6); ctx.stroke();
        for (let i = 0; i < 5; i++) { const t = (i + 0.5) / 5, x = lerp(86, VW - 86, t), y = 6 + 34 * (1 - Math.pow(2 * t - 1, 2)) * 0.5 + 1; sheet(ctx, G.dpr, 1, () => { ctx.beginPath(); ctx.moveTo(x - 13, y); ctx.lineTo(x + 13, y); ctx.lineTo(x, y + 27); ctx.closePath(); }, [P0.acc, P0.tri, '#E9C46A'][i % 3], { depth: 0.6, bbox: [x - 13, y, x + 13, y + 27], seed: 70 + i }); }
      }
      // 水面：一条木板沿，下面两层纸剪的波浪
      for (let k = 1; k >= 0; k--) { const y0 = my + 4 + k * 7; sheet(ctx, G.dpr, 1, () => { ctx.beginPath(); ctx.moveTo(-10, my - 2); ctx.lineTo(-10, y0); for (let x = -10 - k * 11; x < VW + 30; x += 22) ctx.quadraticCurveTo(x + 11, y0 + 9, x + 22, y0); ctx.lineTo(VW + 10, my - 2); ctx.closePath(); }, k ? '#8FC0BA' : '#5E9F9E', { depth: 0.7, bbox: [0, my - 2, VW, y0 + 10], seed: 20 + k, k: 0.6 }); }
      sheet(ctx, G.dpr, 1, () => { ctx.beginPath(); ctx.rect(-5, my - 7, VW + 10, 10); }, P0.wood, { depth: 1, bbox: [0, my - 7, VW, my + 3], seed: 22 });
    },
    slab(ctx, G, h) {
      const { c, W, H } = G, P = PAL[h], pad = c * 0.15, th = c * 0.18, far = c * 0.22;
      sheet(ctx, G.dpr, 1, () => rr(ctx, -pad, -pad - th, W * c + 2 * pad, H * c + 2 * pad + th + far, c * 0.14), P.woodD, { depth: 3, bbox: [-pad, -pad - th, W * c + pad, H * c + pad + far], k: 0.5 });
      sheet(ctx, G.dpr, 1, () => rr(ctx, -pad, -pad, W * c + 2 * pad, H * c + 2 * pad + far, c * 0.14), P.wood, { depth: 0, bbox: [-pad, -pad, W * c + pad, H * c + pad + far], k: 0.4, seed: 30 + h, inside: () => { ctx.strokeStyle = P.woodD; ctx.globalAlpha = 0.35; ctx.lineWidth = 1.2; ctx.beginPath(); for (let y = -pad + c * 0.42; y < H * c + pad + far; y += c * 0.5) { ctx.moveTo(-pad, y); ctx.lineTo(W * c + pad, y + 2); } ctx.stroke(); ctx.globalAlpha = 1; } });
      for (const [x, y] of [[-pad * 0.45, -pad * 0.45], [W * c + pad * 0.45, -pad * 0.45], [-pad * 0.45, H * c + pad * 0.45 + far], [W * c + pad * 0.45, H * c + pad * 0.45 + far]]) rivet(ctx, P, x, y, c * 0.04);
    },
    floor(ctx, G, h, x, y, k, ch) {
      const { c } = G, P = PAL[h], g = c * 0.05, r = rng(cellSeed(h, x, y, 7));
      ctx.save(); ctx.translate((x + 0.5) * c, (y + 0.5) * c); ctx.rotate((r() - 0.5) * 0.035); ctx.translate(-c / 2, -c / 2);
      sheet(ctx, G.dpr, 1, () => rr(ctx, g + r() * 1.5, g + r() * 1.5, c - 2 * g - r() * 1.5, c - 2 * g - r() * 1.5, c * 0.07), (x + y) & 1 ? P.tileB : P.tileA, { depth: 0.4, bbox: [0, 0, c, c], seed: cellSeed(h, x, y, 8), k: 0.8 });
      if (k === Engine.PLATE) {   // 木头圆钮，黄铜圈，中间一株嫩芽
        sheet(ctx, G.dpr, 1, () => { ctx.beginPath(); ctx.arc(c / 2, c / 2, c * 0.31, 0, TAU); }, P.brass, { depth: 1, bbox: [c * 0.15, c * 0.15, c * 0.85, c * 0.85], seed: 5 });
        sheet(ctx, G.dpr, 1, () => { ctx.beginPath(); ctx.arc(c / 2, c / 2, c * 0.245, 0, TAU); }, P.woodL, { depth: 0.2, bbox: [c * 0.2, c * 0.2, c * 0.8, c * 0.8], seed: 6 });
        ctx.save(); ctx.translate(c / 2, c * 0.4); sprout(ctx, c * 0.2, P.band); ctx.restore();
      } else if (k === Engine.EXIT) {   // 一圈三角的纸盘，中间是主角颜色的嫩芽
        ctx.save(); ctx.translate(c / 2, c / 2);
        sheet(ctx, G.dpr, 1, () => { ctx.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, rad = c * (i % 2 ? 0.3 : 0.39); ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); } ctx.closePath(); }, P.acc, { depth: 0.8, bbox: [-c * 0.4, -c * 0.4, c * 0.4, c * 0.4], seed: 9 });
        sheet(ctx, G.dpr, 1, () => { ctx.beginPath(); ctx.arc(0, 0, c * 0.26, 0, TAU); }, P.band, { depth: 0.4, bbox: [-c * 0.3, -c * 0.3, c * 0.3, c * 0.3], seed: 10 });
        ctx.translate(0, -c * 0.12); sprout(ctx, c * 0.22, P.acc); ctx.restore();
      } else if (k === Engine.DOOR && G.open) { for (const q of [0.26, 0.5, 0.74]) rivet(ctx, P, c * q, c * 0.5, c * 0.05); }
      ctx.restore();
    },
    wall(ctx, G, h, x, y) {   // 木块：顶面有木纹和一条三角饰带
      const { c } = G, P = PAL[h], hh = c * 0.24, r = c * 0.1;
      ctx.save(); ctx.translate(x * c, y * c);
      sheet(ctx, G.dpr, 1, () => rr(ctx, c * 0.02, c * 0.02, c * 0.96, c * 0.96 + hh * 0.2, r), P.woodD, { depth: 1.8, bbox: [0, 0, c, c + hh], k: 0.5 });
      sheet(ctx, G.dpr, 1, () => rr(ctx, c * 0.02, c * 0.02 + hh, c * 0.96, c * 0.96, r), P.woodL, { depth: 0.3, bbox: [0, hh, c, c + hh], seed: cellSeed(h, x, y, 9), inside: () => { ctx.strokeStyle = P.woodD; ctx.globalAlpha = 0.3; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, hh + c * 0.24); ctx.lineTo(c, hh + c * 0.25); ctx.moveTo(0, hh + c * 0.76); ctx.lineTo(c, hh + c * 0.75); ctx.stroke(); ctx.globalAlpha = 1; zig(ctx, 0, hh + c * 0.38, c, c * 0.22, 4, P.band, P.tri); } });
      rivet(ctx, P, c * 0.14, hh + c * 0.86, c * 0.035); rivet(ctx, P, c * 0.86, hh + c * 0.86, c * 0.035);
      ctx.restore();
    },
    sample(ctx, G, h, x, y, form) {
      const { c } = G, P = PAL[h], u = 1 / c;
      ctx.save(); ctx.translate((x + 0.5) * c, (y + 0.07) * c); ctx.scale(c, c);
      if (form === STONE) {   // 折纸石头
        sheet(ctx, G.dpr, u, () => poly(ctx, ROCKP, 0.05), P.rock[1], { depth: 1.2, seed: 15, inside: () => { fillPoly(ctx, [[-0.42, 0.3], [-0.26, 0.58], [0.02, 0.7], [-0.04, 0.36]], P.rock[0]); fillPoly(ctx, [[0.02, 0.7], [0.28, 0.6], [0.42, 0.36], [0.36, 0.04], [0.06, 0.04], [-0.04, 0.36]], P.rock[2], 0.8);
          ctx.strokeStyle = 'rgba(70,55,35,.35)'; ctx.lineWidth = 0.012; ctx.beginPath(); ctx.moveTo(-0.42, 0.3); ctx.lineTo(-0.04, 0.36); ctx.lineTo(0.02, 0.7); ctx.moveTo(-0.04, 0.36); ctx.lineTo(0.06, 0.04); ctx.stroke(); } });
      } else {   // 纸球：八片三色
        const oct = Array.from({ length: 8 }, (_, i) => [Math.cos(i * TAU / 8 + 0.39) * 0.3, 0.35 + Math.sin(i * TAU / 8 + 0.39) * 0.3]);
        sheet(ctx, G.dpr, u, () => poly(ctx, oct, 0.12), P.band, { depth: 1.2, seed: 16, inside: () => { for (let i = 0; i < 8; i++) fillPoly(ctx, [[0, 0.35], oct[i], oct[(i + 1) % 8]], [P.acc, P.band, P.tri, P.band][i % 4], i % 2 ? 1 : 0.95);
          ctx.strokeStyle = 'rgba(70,55,35,.3)'; ctx.lineWidth = 0.01; ctx.beginPath(); for (const p of oct) { ctx.moveTo(0, 0.35); ctx.lineTo(p[0], p[1]); } ctx.stroke(); } });
      }
      ctx.restore();
    },
    door(ctx, G, h, x, y, ch, up) {   // 尖头木栅栏，一条橙色三角带
      if (!up) return; const { c } = G, P = PAL[h];
      ctx.save(); ctx.translate(x * c, y * c);
      sheet(ctx, G.dpr, 1, () => { ctx.beginPath(); for (const q of [0.2, 0.5, 0.8]) { const w = c * 0.13; ctx.moveTo(c * q - w, c * 0.05); ctx.lineTo(c * q - w, c * 0.84); ctx.lineTo(c * q, c * 1.0); ctx.lineTo(c * q + w, c * 0.84); ctx.lineTo(c * q + w, c * 0.05); ctx.closePath(); } }, P.gate, { depth: 1.6, bbox: [0, 0, c, c], seed: 17 });
      ctx.save(); ctx.beginPath(); ctx.rect(c * 0.03, c * 0.4, c * 0.94, c * 0.2); ctx.clip(); zig(ctx, c * 0.03, c * 0.4, c * 0.94, c * 0.2, 5, P.band, P.gateBand); ctx.restore();
      ctx.strokeStyle = 'rgba(90,55,25,.4)'; ctx.lineWidth = 0.8; ctx.strokeRect(c * 0.03, c * 0.4, c * 0.94, c * 0.2); rivet(ctx, P, c * 0.2, c * 0.74, c * 0.03); rivet(ctx, P, c * 0.8, c * 0.74, c * 0.03);
      ctx.restore();
    },
    gap(ctx, G, h, x, y) {   // 矮拱：横梁上一排叶子纹
      const { c } = G, P = PAL[h];
      ctx.save(); ctx.translate(x * c, y * c);
      const arch = () => { ctx.beginPath(); ctx.moveTo(c * 0.02, c * 0.04); ctx.lineTo(c * 0.02, c * 1.04); ctx.lineTo(c * 0.98, c * 1.04); ctx.lineTo(c * 0.98, c * 0.04); ctx.lineTo(c * 0.75, c * 0.04); ctx.lineTo(c * 0.75, c * 0.42); ctx.arc(c * 0.5, c * 0.42, c * 0.25, 0, Math.PI); ctx.lineTo(c * 0.25, c * 0.04); ctx.closePath(); };
      sheet(ctx, G.dpr, 1, arch, P.woodL, { depth: 1.8, bbox: [0, 0, c, c * 1.05], seed: 18, inside: () => { ctx.fillStyle = P.band; ctx.fillRect(0, c * 0.78, c, c * 0.18); ctx.fillStyle = P.tri; for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(c * (0.12 + i * 0.25), c * 0.87); ctx.rotate(i % 2 ? 0.5 : -0.5); leafPath(ctx, c * 0.17, c * 0.05); ctx.fill(); ctx.restore(); } } });
      rivet(ctx, P, c * 0.12, c * 0.66, c * 0.03); rivet(ctx, P, c * 0.88, c * 0.66, c * 0.03);
      ctx.restore();
    },
    creature(ctx, G, h, x, y, form) { CRITTER.at(ctx, G, 'craft', form, h, x, y, 0.08); },
    after(ctx, G, h) {   // 倒影上压几道纸剪的水纹
      if (h !== 1) return; const { c, W, H } = G, r = rng(33);
      ctx.strokeStyle = '#F2F8F2'; ctx.lineCap = 'round'; ctx.lineWidth = c * 0.025; ctx.globalAlpha = 0.28;
      for (let i = 0; i < 4; i++) { const yy = (0.12 + i * 0.19) * H * c, x0 = r() * W * c * 0.5, l = (0.2 + r() * 0.35) * W * c; ctx.beginPath(); ctx.moveTo(x0, yy); ctx.quadraticCurveTo(x0 + l / 2, yy + c * 0.05, x0 + l, yy); ctx.stroke(); } ctx.globalAlpha = 1;
    },
    overlay(ctx, G) {
      if (!G.beam) return; const [x0, y0] = scr(G, 0, G.beam.x + 0.5, 0.0), [x1, y1] = scr(G, 1, G.beam.x + 0.5, 0.0);
      ctx.strokeStyle = '#8A5A3C'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      for (let i = 0; i < 3; i++) { const yy = lerp(y0, y1, i / 2); ctx.save(); ctx.translate(x0, yy); ctx.scale(110, 110); sheet(ctx, G.dpr, 1 / 110, () => diamond(ctx, 0, 0, i === 1 ? 1.15 : 0.8), '#F7E6BC', { depth: 0.8, edge: 'rgba(120,70,30,.7)' }); ctx.restore(); }
    },
    hud(ctx, G) {
      const { VW, VH } = G, P = PAL[0];
      const disc = (cx, cy, r, P2) => { sheet(ctx, G.dpr, 1, () => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); }, P2.brass, { depth: 1.6, bbox: [cx - r, cy - r, cx + r, cy + r], seed: cx }); sheet(ctx, G.dpr, 1, () => { ctx.beginPath(); ctx.arc(cx, cy, r - 5, 0, TAU); }, P2.woodL, { depth: 0.2, bbox: [cx - r, cy - r, cx + r, cy + r], seed: cx + 1 }); };
      ctx.strokeStyle = '#8A5A3C'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(32, 0); ctx.lineTo(34, 28); ctx.stroke();
      sheet(ctx, G.dpr, 1, () => { ctx.beginPath(); ctx.moveTo(22, 22); ctx.lineTo(46, 22); ctx.lineTo(96, 22); ctx.arcTo(104, 22, 104, 30, 8); ctx.lineTo(104, 62); ctx.arcTo(104, 70, 96, 70, 8); ctx.lineTo(22, 70); ctx.arcTo(14, 70, 14, 62, 8); ctx.lineTo(14, 30); ctx.arcTo(14, 22, 22, 22, 8); ctx.closePath(); }, '#E0C294', { depth: 1.6, bbox: [14, 22, 104, 70], seed: 80 });
      ctx.beginPath(); ctx.arc(34, 34, 4, 0, TAU); ctx.fillStyle = P.bg; ctx.fill(); ctx.fillStyle = '#5C3B28'; ctx.font = '700 28px Georgia,"DejaVu Serif",serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('07', 68, 48);
      disc(VW - 40, 46, 23, P); ctx.fillStyle = '#5C3B28'; ctx.font = '700 24px Georgia,"DejaVu Serif",serif'; ctx.fillText('?', VW - 40, 47);
      disc(42, VH - 44, 24, PAL[1]); ctx.strokeStyle = '#2A5860'; ctx.lineWidth = 3.4; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(52, VH - 44); ctx.lineTo(33, VH - 44); ctx.moveTo(40.5, VH - 51.5); ctx.lineTo(33, VH - 44); ctx.lineTo(40.5, VH - 36.5); ctx.stroke();
      disc(VW - 56, VH - 58, 40, P); ctx.save(); ctx.translate(VW - 56, VH - 58); ctx.scale(300, 300); sheet(ctx, G.dpr, 1 / 300, () => diamond(ctx, 0, 0, 1.25), '#F7E6BC', { depth: 0.8, edge: 'rgba(120,70,30,.6)' }); ctx.restore();
    },
  };
  ART.styles.craft = { name: '牛皮纸拼贴', scene(ctx, G) { traverse(ctx, G, S); },
    chars(ctx, G) { CRITTER.strip(ctx, G, 'craft', (c2, VW, VH) => { c2.fillStyle = PAL[0].bg; c2.fillRect(0, 0, VW, VH); fine(c2, 0, 0, VW, VH, 3); }); } };
})();
