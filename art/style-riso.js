// D 孔版印刷：照参考图的三色套印。米色纸、黑、朱红、钴蓝；大块平涂、干刷的笔触、轻微套印错位、满版颗粒。
// 镜像在这里是“对折印刷”：上面红色的是原稿，沿镜面一折一压，下面印出蓝色的那一面，所以下面的字是倒过来的。
(() => {
  const { INK, PAPER, dry, diamond } = CRITTER, RED = '#F2603A', BLUE = '#2D44D8', ink = h => h ? BLUE : RED;
  // 墙上的字：每关一个和主题有关的词，按阅读顺序排在墙上。上下两边镜像位置上是同一个字：上面是正的，下面是它的镜像（和别的东西一样上下翻过去）。
  function glyphs(G) {
    if (G._gl) return G._gl; const L = G.L, W = L.W, word = G.word || 'MIMIC', m = {}; let n = 0;
    for (let y = L.H - 1; y >= 0; y--) for (let x = 0; x < W; x++) { const i = y * W + x; if (L.t[0][i] === Engine.WALL || L.t[1][i] === Engine.WALL) m[i] = word[n++ % word.length]; }
    return (G._gl = m);
  }
  function grain(ctx, G) {   // 满版的掉墨点和少量墨渍
    const { VW, VH } = G, r = rng(99); ctx.fillStyle = PAPER;
    for (let i = 0; i < VW * VH / 30; i++) { ctx.globalAlpha = 0.25 + r() * 0.4; const s = 0.5 + r() * 0.7; ctx.fillRect(r() * VW, r() * VH, s, s); }
    ctx.fillStyle = INK; for (let i = 0; i < VW * VH / 1500; i++) { ctx.globalAlpha = 0.2 + r() * 0.25; const s = 0.5 + r() * 0.8; ctx.fillRect(r() * VW, r() * VH, s, s); }
    ctx.globalAlpha = 1;
  }

  const S = {
    bg(ctx, G) {
      const { VW, VH, my } = G;
      ctx.fillStyle = PAPER; ctx.fillRect(0, 0, VW, VH);
      if (G.view === 'scene') {
        // 顶上一道黑梁，吊着一盏灯；右边一扇蓝色的拱窗
        ctx.strokeStyle = BLUE; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(VW - 70, 150, 92, Math.PI, TAU * 0.97); for (const dx of [-60, -20, 20]) { ctx.moveTo(VW - 70 + dx, 62); ctx.lineTo(VW - 70 + dx, 150); } ctx.moveTo(VW - 160, 104); ctx.lineTo(VW, 104); ctx.stroke();
        ctx.fillStyle = INK; ctx.fillRect(0, 0, VW, 9); ctx.fillRect(VW / 2 - 1.5, 9, 3, 26);
        ctx.beginPath(); ctx.moveTo(VW / 2 - 34, 62); ctx.quadraticCurveTo(VW / 2, 18, VW / 2 + 34, 62); ctx.closePath(); ctx.fill(); ctx.fillStyle = RED; ctx.beginPath(); ctx.ellipse(VW / 2 + 1.5, 63.5, 31, 5, 0, 0, TAU); ctx.fill();
        // 左上角一只红色的飞轮，底下一笔蓝色的水
        ctx.save(); ctx.translate(-14, 150); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(2, -1.5, 52, 0, TAU); ctx.fill(); ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(0, 0, 40, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); for (let i = 0; i < 6; i++) { ctx.moveTo(0, 0); ctx.lineTo(Math.cos(i * TAU / 6 + 0.3) * 44, Math.sin(i * TAU / 6 + 0.3) * 44); } ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 0, 9, 0, TAU); ctx.fill(); ctx.restore();
        ctx.fillStyle = BLUE; ctx.beginPath(); ctx.moveTo(0, VH); ctx.lineTo(0, VH - 34); ctx.bezierCurveTo(70, VH - 70, 130, VH - 8, 210, VH - 40); ctx.bezierCurveTo(270, VH - 64, 330, VH - 22, VW, VH - 52); ctx.lineTo(VW, VH); ctx.closePath(); ctx.fill();
        dry(ctx, 0, VH - 60, VW, VH, 1, 41, PAPER, 46, 26);
      }
      // 镜面：一道粗黑线，上面压一条红的、下面一条蓝的细线（套印错位）
      ctx.fillStyle = RED; ctx.fillRect(0, my - 8, VW, 2); ctx.fillStyle = BLUE; ctx.fillRect(0, my + 6, VW, 2); ctx.fillStyle = INK; ctx.fillRect(0, my - 3.5, VW, 7);
    },
    slab(ctx, G, h) {   // 版台：一整块黑，后面露出一条错位的色边
      const { c, W, H } = G, pad = c * 0.1, far = c * 0.2;
      rr(ctx, -pad + 5, -pad - 5, W * c + 2 * pad, H * c + 2 * pad + far, 6); ctx.fillStyle = ink(h); ctx.fill();
      rr(ctx, -pad, -pad, W * c + 2 * pad, H * c + 2 * pad + far, 6); ctx.fillStyle = INK; ctx.fill();
      ctx.save(); ctx.clip(); dry(ctx, W * c * 0.5, -pad, W * c + pad, H * c + pad + far, 1, 50 + h, PAPER, 20, 16); ctx.restore();
    },
    floor(ctx, G, h, x, y, k, ch) {
      const { c } = G, g = c * 0.03;
      ctx.save(); ctx.translate(x * c, y * c);
      rr(ctx, g, g, c - 2 * g, c - 2 * g, 3); ctx.fillStyle = PAPER; ctx.fill();
      if ((x + y) & 1) { ctx.fillStyle = ink(h); ctx.globalAlpha = 0.5; for (let yy = c * 0.14; yy < c * 0.9; yy += 6) for (let xx = c * 0.14 + ((Math.round(yy / 6)) % 2) * 3; xx < c * 0.9; xx += 6) { ctx.beginPath(); ctx.arc(xx, yy, 0.95, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }   // 网点
      if (k === Engine.PLATE) {   // 套准标记当压板；踩住时十字收起来，只剩一个小色点，藏在主角身后
        if (G.plateDown && G.plateDown(h, x, y)) { ctx.fillStyle = ink(h); ctx.beginPath(); ctx.arc(c / 2, c * 0.42, c * 0.13, 0, TAU); ctx.fill(); }
        else { ctx.fillStyle = ink(h); ctx.beginPath(); ctx.arc(c / 2 + 1.5, c / 2 - 1.2, c * 0.15, 0, TAU); ctx.fill();
          ctx.strokeStyle = INK; ctx.lineWidth = c * 0.045; ctx.beginPath(); ctx.arc(c / 2, c / 2, c * 0.26, 0, TAU); ctx.moveTo(c * 0.12, c / 2); ctx.lineTo(c * 0.88, c / 2); ctx.moveTo(c / 2, c * 0.12); ctx.lineTo(c / 2, c * 0.88); ctx.stroke(); }
      } else if (k === Engine.EXIT) {   // 出口是一颗大菱形，和额头上那颗一样
        ctx.save(); ctx.translate(c / 2, c / 2); ctx.scale(c, c); ctx.save(); ctx.translate(0.022, -0.018); diamond(ctx, 0, 0, 6.2); ctx.fillStyle = ink(h); ctx.fill(); ctx.restore();
        diamond(ctx, 0, 0, 3.3); ctx.fillStyle = PAPER; ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, 0.035, 0, TAU); ctx.fillStyle = INK; ctx.fill(); ctx.restore();
      } else if (k === Engine.DOOR && (G.doorUp ? G.doorUp(ch) < 0.5 : G.open)) { ctx.fillStyle = INK; for (const q of [0.2, 0.4, 0.6, 0.8]) { ctx.beginPath(); ctx.arc(c * q, c * 0.5, c * 0.04, 0, TAU); ctx.fill(); } }
      ctx.restore();
    },
    wall(ctx, G, h, x, y) {   // 一枚铅字：上半场是正的，下半场是它的镜像
      const { c } = G, hh = c * 0.2, r = rng(cellSeed(h, x, y, 11));
      ctx.save(); ctx.translate(x * c, y * c);
      rr(ctx, 2, 2, c - 4, c - 4 + hh * 0.4, 4); ctx.fillStyle = ink(h); ctx.fill(); ctx.save(); ctx.clip(); dry(ctx, 0, 0, c, hh, 1, 3 + x, INK, 8, 10); ctx.restore();
      rr(ctx, 2, 2 + hh, c - 4, c - 4, 4); ctx.fillStyle = INK; ctx.fill();
      ctx.save(); ctx.clip(); dry(ctx, c * 0.4, hh, c, c + hh, 1, cellSeed(h, x, y, 12), PAPER, 9, 12); ctx.restore();
      ctx.save(); ctx.translate(c / 2 + 1.5, c / 2 + hh - 1); ctx.scale(1, -1); ctx.fillStyle = ink(h); ctx.font = `700 ${Math.round(c * 0.72)}px Georgia,"DejaVu Serif","Times New Roman",serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(glyphs(G)[y * G.L.W + x] || '', 0, c * 0.04); ctx.restore();
      ctx.restore();
    },
    sample(ctx, G, h, x, y, form, o) {   // 样本是“版”：以黑为主、只带一点色，轮廓和主角拟态后的一样。o（动画用）：z 离地，sq 压扁
      const { c } = G, u = 1 / c; o = o || {};
      ctx.save(); ctx.translate((x + 0.5) * c, (y + 0.07) * c); ctx.scale(c * 0.93, c * 0.93);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(0.02, 0.0, (form === STONE ? 0.38 : 0.24) * (1 - Math.min(0.5, o.z || 0)), 0.012, 0, 0, TAU); ctx.fill();
      if (o.z) ctx.translate(0, o.z / 0.93); if (o.sq) ctx.scale(o.sq[0], o.sq[1]);
      if (form === STONE) {
        ctx.save(); ctx.translate(0.024, -0.02); CRITTER.PATH.block(ctx); ctx.clip(); CRITTER.fillPoly(ctx, [[-0.5, 0], [-0.5, 0.7], [-0.3, 0.7], [-0.24, 0.5], [-0.27, 0]], ink(h)); ctx.restore();
        ctx.save(); CRITTER.PATH.block(ctx); ctx.clip(); CRITTER.fillPoly(ctx, [[-0.27, 0], [-0.24, 0.5], [-0.3, 0.7], [0.5, 0.7], [0.5, 0]], INK); dry(ctx, -0.12, 0.12, 0.34, 0.56, u, 21, PAPER, 9, 9); ctx.restore();
      } else {
        ctx.beginPath(); ctx.arc(0, 0.35, 0.29, 0, TAU); ctx.fillStyle = INK; ctx.fill();
        ctx.save(); ctx.clip(); ctx.fillStyle = ink(h); ctx.beginPath(); ctx.arc(-0.2, 0.52, 0.27, 0, TAU); ctx.fill(); dry(ctx, -0.1, 0.1, 0.3, 0.4, u, 23, PAPER, 8, 8); ctx.restore();
        ctx.beginPath(); ctx.arc(-0.12, 0.47, 0.035, 0, TAU); ctx.fillStyle = PAPER; ctx.fill();
      }
      ctx.restore();
    },
    door(ctx, G, h, x, y, ch, up) {   // 一排黑桩，戴着色帽
      if (!(up > 0.02)) return; const { c } = G;
      ctx.save(); ctx.translate(x * c, y * c + c * 0.06); ctx.scale(1, up); ctx.translate(0, -c * 0.06);
      ctx.fillStyle = INK; ctx.fillRect(c * 0.04, c * 0.32, c * 0.92, c * 0.09);
      for (const q of [0.14, 0.38, 0.62, 0.86]) { ctx.fillStyle = INK; rr(ctx, c * (q - 0.07), c * 0.06, c * 0.14, c * 0.78, 2); ctx.fill(); ctx.fillStyle = ink(h); ctx.beginPath(); ctx.arc(c * q + 1.2, c * 0.86 - 1, c * 0.1, 0, TAU); ctx.fill(); }
      ctx.restore();
    },
    gap(ctx, G, h, x, y) {   // 黑色的矮拱，一块色的拱心石
      const { c } = G;
      ctx.save(); ctx.translate(x * c, y * c);
      const arch = () => { ctx.beginPath(); ctx.moveTo(c * 0.03, c * 0.04); ctx.lineTo(c * 0.03, c * 1.04); ctx.lineTo(c * 0.97, c * 1.04); ctx.lineTo(c * 0.97, c * 0.04); ctx.lineTo(c * 0.75, c * 0.04); ctx.lineTo(c * 0.75, c * 0.42); ctx.arc(c * 0.5, c * 0.42, c * 0.25, 0, Math.PI); ctx.lineTo(c * 0.25, c * 0.04); ctx.closePath(); };
      arch(); ctx.fillStyle = INK; ctx.fill(); ctx.save(); arch(); ctx.clip(); dry(ctx, c * 0.3, c * 0.5, c, c * 1.04, 1, 27, PAPER, 9, 11); ctx.restore();
      ctx.fillStyle = ink(h); ctx.beginPath(); ctx.moveTo(c * 0.4 + 1.2, c * 0.7); ctx.lineTo(c * 0.6 + 1.2, c * 0.7); ctx.lineTo(c * 0.66 + 1.2, c * 0.98); ctx.lineTo(c * 0.34 + 1.2, c * 0.98); ctx.closePath(); ctx.fill();
      ctx.restore();
    },
    creature(ctx, G, h, x, y, form) { CRITTER.at(ctx, G, 'riso', form, h, x, y, 0.07); },
    beam(ctx, G, x, k) {   // 隔镜正对：一条虚线穿过镜面，镜面上一个套准标记
      const [x0, y0] = scr(G, 0, x + 0.5, 0.0), [x1, y1] = scr(G, 1, x + 0.5, 0.0), my = G.my; k = k == null ? 1 : k;
      ctx.strokeStyle = PAPER; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x0, y0 - 3); ctx.lineTo(x1, y1 + 3); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(x0, y0 - 3); ctx.lineTo(x1, y1 + 3); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(x0, my, 9 * k, 0, TAU); ctx.fill(); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(x0, my, 6 * k, 0, TAU); ctx.moveTo(x0 - 10 * k, my); ctx.lineTo(x0 + 10 * k, my); ctx.moveTo(x0, my - 10 * k); ctx.lineTo(x0, my + 10 * k); ctx.stroke();
    },
    overlay(ctx, G) { if (G.beam) S.beam(ctx, G, G.beam.x); if (G.view === 'scene') S.hud2(ctx, G); grain(ctx, G); },
    hud2(ctx, G, st) {   // st（动画用）：lit 拟态键亮，down 按下的程度，pulse 点按的一圈，t 时间
      st = st || {}; const { VW, VH } = G, d = st.down || 0, kx = VW - 56, ky = VH - 60;
      ctx.fillStyle = RED; rr(ctx, 17, 23, 52, 52, 10); ctx.fill(); ctx.fillStyle = INK; rr(ctx, 14, 26, 52, 52, 10); ctx.fill();
      ctx.fillStyle = PAPER; ctx.font = 'italic 700 34px Georgia,"DejaVu Serif","Times New Roman",serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('7', 40, 53);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(VW - 40, 52, 23, 0, TAU); ctx.fill(); ctx.fillStyle = PAPER; ctx.font = 'italic 700 28px Georgia,"DejaVu Serif",serif'; ctx.fillText('?', VW - 40, 53);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(42, VH - 46, 24, 0, TAU); ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 3.6; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(52, VH - 46); ctx.lineTo(33, VH - 46); ctx.moveTo(40.5, VH - 53.5); ctx.lineTo(33, VH - 46); ctx.lineTo(40.5, VH - 38.5); ctx.stroke();
      ctx.lineCap = 'butt';
      if (st.lit) { ctx.save(); ctx.translate(kx - 1.5, ky + 1.5); ctx.rotate((st.t || 0) * 0.8); ctx.strokeStyle = PAPER; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, 51, 0, TAU); ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.setLineDash([6, 5.445]); ctx.beginPath(); ctx.arc(0, 0, 51, 0, TAU); ctx.stroke(); ctx.restore(); }
      if (st.pulse != null) { const q = 1 - Math.pow(1 - st.pulse, 3); ctx.strokeStyle = INK; ctx.lineWidth = 5 * (1 - st.pulse); ctx.beginPath(); ctx.arc(kx - 1.5, ky + 1.5, 48 + 26 * q, 0, TAU); if (ctx.lineWidth > 0.3) ctx.stroke(); }
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(kx - 3, ky + 3, 40, 0, TAU); ctx.fill(); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(kx - 3 * d, ky + 3 * d, 40, 0, TAU); ctx.fill();
      ctx.save(); ctx.translate(kx - 3 * d, ky + 3 * d); ctx.scale(300, 300); diamond(ctx, 0, 0, 1.3); ctx.fillStyle = PAPER; ctx.fill(); ctx.restore();
    },
  };
  ART.styles.riso = { name: '孔版印刷', S, grain, scene(ctx, G) { traverse(ctx, G, S); },
    chars(ctx, G) { CRITTER.strip(ctx, G, 'riso', (c2, VW, VH) => { c2.fillStyle = PAPER; c2.fillRect(0, 0, VW, VH); }); ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0); grain(ctx, G); } };
})();
