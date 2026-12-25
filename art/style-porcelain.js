// 青花釉里红：水面以上是白地青花，真身是一只釉里红的小瓷偶；水面以下反过来，蓝地白花，倒影是白瓷青花。
(() => {
  const GOLD = '#C9A24A';
  const PAL = [
    { ground: '#F4F6F1', slab: '#FFFFFF', bank: '#1B3F93', tile: '#FFFFFF', tile2: '#EFF3F4', line: '#1F4AA8', lineD: '#14306F', orn: '#1F4AA8', wall: '#2450B4', wallF: '#16357E', wallOrn: '#FFFFFF',
      body: '#BF432F', shade: '#8E2D20', lite: '#F2B7A4', bodyOrn: '#F9E4DC', rock: '#EAF0F8', rockS: '#B8C9E8', ball: '#FFFFFF', ballOrn: '#1F4AA8', exit: '#BF432F', exitIn: '#F6D8CF' },
    { ground: '#1B3F93', slab: '#122E78', bank: '#0B2059', tile: '#1D439C', tile2: '#19398B', line: '#EAF1FB', lineD: '#0C2260', orn: '#EAF1FB', wall: '#F3F6FB', wallF: '#B5C8EA', wallOrn: '#1F4AA8',
      body: '#F6F9FD', shade: '#C3D3EE', lite: '#FFFFFF', bodyOrn: '#1F4AA8', rock: '#2D58B8', rockS: '#1B3F93', ball: '#2450B4', ballOrn: '#FFFFFF', exit: '#EAF1FB', exitIn: '#3C63BE' },
  ];
  const YEL = { c: '#E6B93F', d: '#A87C17', l: '#FBE7A6' };
  function spiral(ctx, cx, cy, r0, r1, turns, dir, a0) { ctx.beginPath(); const n = 28; for (let i = 0; i <= n; i++) { const t = i / n, a = (a0 || 0) + dir * t * turns * TAU, r = lerp(r0, r1, t); const X = cx + Math.cos(a) * r, Y = cy + Math.sin(a) * r; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); } }
  function cloud(ctx, s, col, lw) {   // 如意云：两个对卷的涡
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
    spiral(ctx, -0.16 * s, 0, 0.02 * s, 0.15 * s, 1.6, 1, 0.4); ctx.stroke(); spiral(ctx, 0.16 * s, 0, 0.02 * s, 0.15 * s, 1.6, -1, Math.PI - 0.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-0.3 * s, -0.2 * s); ctx.quadraticCurveTo(0, -0.34 * s, 0.3 * s, -0.2 * s); ctx.stroke();
  }
  function scroll(ctx, s, col, lw) {   // 卷草：一正一反两个涡，绕中心转半圈重合
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
    for (const k of [1, -1]) { ctx.save(); ctx.scale(k, k); spiral(ctx, 0.17 * s, 0.06 * s, 0.015 * s, 0.14 * s, 1.5, 1, 0.2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0.03 * s, 0.03 * s); ctx.quadraticCurveTo(0.2 * s, -0.16 * s, 0.34 * s, -0.02 * s); ctx.stroke(); ctx.restore(); }
    ctx.beginPath(); ctx.arc(0, 0, 0.028 * s, 0, TAU); ctx.fillStyle = col; ctx.fill();
  }
  function gloss(ctx, x, y, rx, ry, rot, a) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fill(); ctx.restore(); }
  function eyes(ctx, P, ey, ex, lid) {
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * ex, ey, 0.085, 0.105 * (lid || 1), 0, 0, TAU); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.lineWidth = 0.03; ctx.strokeStyle = P.lineD; ctx.stroke();
      ctx.beginPath(); ctx.arc(sx * ex + 0.018, ey - 0.01, 0.045, 0, TAU); ctx.fillStyle = '#16357E'; ctx.fill(); gloss(ctx, sx * ex + 0.035, ey + 0.02 * (lid || 1), 0.014, 0.014, 0, 0.95); }
  }
  const ROCK = [[-0.32, 0.1], [-0.41, 0.33], [-0.31, 0.6], [-0.07, 0.75], [0.22, 0.69], [0.41, 0.45], [0.36, 0.11]];
  const bodyPath = ctx => { ctx.beginPath(); ctx.moveTo(-0.36, 0.36); ctx.bezierCurveTo(-0.36, 0.9, 0.36, 0.9, 0.36, 0.36); ctx.bezierCurveTo(0.36, 0.08, -0.36, 0.08, -0.36, 0.36); ctx.closePath(); };

  const S = {
    bg(ctx, G) {
      const { VW, VH, my } = G;
      ctx.fillStyle = PAL[0].ground; ctx.fillRect(0, 0, VW, my); ctx.fillStyle = PAL[1].ground; ctx.fillRect(0, my, VW, VH - my);
      // 开片：釉面上极淡的细裂纹
      const r = rng(9); ctx.strokeStyle = '#8FA3C4'; ctx.lineWidth = 0.6; ctx.globalAlpha = 0.22;
      for (let i = 0; i < VW * my / 5200; i++) { let x = r() * VW, y = r() * my, a = r() * TAU; ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < 4; k++) { a += (r() - 0.5) * 1.6; x += Math.cos(a) * (10 + r() * 16); y += Math.sin(a) * (10 + r() * 16); ctx.lineTo(x, y); } ctx.stroke(); }
      ctx.globalAlpha = 1;
      // 海水纹：蓝地上一排排扇形
      ctx.strokeStyle = '#EAF1FB'; ctx.lineWidth = 1.1; const s = 26;
      for (let row = 0, y = my + 20; y < VH + s; y += s * 0.5, row++) for (let x = (row % 2) * s * 0.5 - s; x < VW + s; x += s) { ctx.globalAlpha = 0.13; for (const k of [1, 0.66, 0.33]) { ctx.beginPath(); ctx.arc(x, y, s * 0.5 * k, Math.PI, TAU); ctx.stroke(); } }
      ctx.globalAlpha = 1;
      if (G.view === 'scene') {   // 口沿：回纹一圈
        ctx.fillStyle = PAL[0].line; ctx.fillRect(0, 0, VW, 3); ctx.fillRect(0, 21, VW, 1.5); ctx.strokeStyle = PAL[0].line; ctx.lineWidth = 1.6; ctx.beginPath();
        for (let x = 4; x < VW; x += 18) { ctx.moveTo(x, 17); ctx.lineTo(x, 7); ctx.lineTo(x + 12, 7); ctx.lineTo(x + 12, 14); ctx.lineTo(x + 5, 14); ctx.lineTo(x + 5, 10.500); ctx.lineTo(x + 8.500, 10.500); } ctx.stroke();
      }
      // 水面：描金一线
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, my - 2.500, VW, 5); ctx.fillStyle = GOLD; ctx.fillRect(0, my - 1, VW, 2);
    },
    slab(ctx, G, h) {
      const { c, W, H } = G, P = PAL[h], pad = c * 0.14;
      rr(ctx, -pad, -pad - c * 0.17, W * c + 2 * pad, H * c + 2 * pad + c * 0.17 + c * 0.2, c * 0.24); ctx.fillStyle = P.bank; ctx.fill();
      rr(ctx, -pad, -pad, W * c + 2 * pad, H * c + 2 * pad + c * 0.2, c * 0.24); ctx.fillStyle = P.slab; ctx.fill(); ctx.lineWidth = c * 0.04; ctx.strokeStyle = h ? '#EAF1FB' : P.line; ctx.stroke();
      rr(ctx, -pad * 0.45, -pad * 0.45, W * c + pad * 0.9, H * c + pad * 0.9 + c * 0.2, c * 0.16); ctx.lineWidth = c * 0.014; ctx.stroke();
    },
    floor(ctx, G, h, x, y, k, ch) {
      const { c } = G, P = PAL[h], g = c * 0.04;
      ctx.save(); ctx.translate(x * c, y * c);
      rr(ctx, g, g, c - 2 * g, c - 2 * g, c * 0.1); ctx.fillStyle = (x + y) & 1 ? P.tile2 : P.tile; ctx.fill(); ctx.globalAlpha = 0.3; ctx.lineWidth = c * 0.016; ctx.strokeStyle = P.orn; ctx.stroke(); ctx.globalAlpha = 1;
      if (k === Engine.FLOOR && ((x + y) & 1)) { ctx.fillStyle = P.orn; ctx.globalAlpha = 0.22; for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { ctx.beginPath(); ctx.ellipse(c / 2 + dx * c * 0.07, c / 2 + dy * c * 0.07, c * (dx ? 0.05 : 0.028), c * (dy ? 0.05 : 0.028), 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
      if (k === Engine.PLATE) {   // 黄釉圆钮，钱纹
        ctx.beginPath(); ctx.arc(c / 2, c / 2 - c * 0.03, c * 0.31, 0, TAU); ctx.fillStyle = YEL.d; ctx.fill(); ctx.beginPath(); ctx.arc(c / 2, c / 2, c * 0.31, 0, TAU); ctx.fillStyle = YEL.c; ctx.fill(); ctx.lineWidth = c * 0.035; ctx.strokeStyle = PAL[0].lineD; ctx.stroke();
        ctx.strokeStyle = YEL.d; ctx.lineWidth = c * 0.025; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.beginPath(); ctx.arc(c / 2 + dx * c * 0.31, c / 2 + dy * c * 0.31, c * 0.22, 0, TAU); ctx.save(); ctx.beginPath(); ctx.arc(c / 2, c / 2, c * 0.29, 0, TAU); ctx.clip(); ctx.beginPath(); ctx.arc(c / 2 + dx * c * 0.31, c / 2 + dy * c * 0.31, c * 0.22, 0, TAU); ctx.stroke(); ctx.restore(); }
        gloss(ctx, c * 0.4, c * 0.62, c * 0.09, c * 0.04, -0.5, 0.7);
      } else if (k === Engine.EXIT) {   // 宝相花
        ctx.translate(c / 2, c / 2); ctx.beginPath(); ctx.arc(0, 0, c * 0.36, 0, TAU); ctx.fillStyle = P.exitIn; ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1;
        ctx.strokeStyle = P.exit; ctx.lineWidth = c * 0.035; ctx.lineJoin = 'round';
        for (let i = 0; i < 8; i++) { ctx.save(); ctx.rotate(i * TAU / 8); ctx.beginPath(); ctx.moveTo(0, c * 0.1); ctx.quadraticCurveTo(c * 0.13, c * 0.22, 0, c * 0.36); ctx.quadraticCurveTo(-c * 0.13, c * 0.22, 0, c * 0.1); ctx.stroke(); ctx.restore(); }
        ctx.beginPath(); ctx.arc(0, 0, c * 0.075, 0, TAU); ctx.fillStyle = P.exit; ctx.fill();
      } else if (k === Engine.DOOR && G.open) { rr(ctx, c * 0.13, c * 0.13, c * 0.74, c * 0.74, c * 0.08); ctx.setLineDash([c * 0.09, c * 0.07]); ctx.lineWidth = c * 0.035; ctx.strokeStyle = YEL.c; ctx.stroke(); ctx.setLineDash([]); }
      else if (k === Engine.SAMPLE) { ctx.beginPath(); ctx.ellipse(c / 2, c * 0.16, c * 0.34, c * 0.1, 0, 0, TAU); ctx.fillStyle = P.orn; ctx.globalAlpha = 0.16; ctx.fill(); ctx.globalAlpha = 1; }
      ctx.restore();
    },
    wall(ctx, G, h, x, y) {
      const { c } = G, P = PAL[h], hh = c * 0.22, r = c * 0.14;
      ctx.save(); ctx.translate(x * c, y * c);
      rr(ctx, 1.5, 1.5, c - 3, c - 3 + hh * 0.3, r); ctx.fillStyle = P.wallF; ctx.fill();
      rr(ctx, 1.5, 1.5 + hh, c - 3, c - 3, r); ctx.fillStyle = P.wall; ctx.fill(); ctx.lineWidth = c * 0.03; ctx.strokeStyle = h ? '#FFFFFF' : P.lineD; ctx.stroke();
      ctx.save(); ctx.clip(); rr(ctx, c * 0.11, c * 0.11 + hh, c * 0.78, c * 0.78, r * 0.6); ctx.lineWidth = c * 0.018; ctx.strokeStyle = P.wallOrn; ctx.globalAlpha = 0.7; ctx.stroke();
      ctx.translate(c / 2, c / 2 + hh); ctx.globalAlpha = 0.95; scroll(ctx, c * 0.78, P.wallOrn, c * 0.034); ctx.restore();
      gloss(ctx, c * 0.3, c * 0.86 + hh, c * 0.16, c * 0.035, 0.1, h ? 0.9 : 0.3);
      ctx.restore();
    },
    sample(ctx, G, h, x, y, form) {
      const { c } = G, P = PAL[h];
      ctx.save(); ctx.translate((x + 0.5) * c, (y + 0.05) * c); ctx.scale(c, c); ctx.lineJoin = ctx.lineCap = 'round';
      if (form === STONE) {
        poly(ctx, ROCK, 0.26); ctx.fillStyle = P.rock; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = P.rockS; ctx.beginPath(); ctx.moveTo(0.22, 0.8); ctx.lineTo(0.15, 0.42); ctx.lineTo(0.05, 0.05); ctx.lineTo(0.6, 0.05); ctx.lineTo(0.6, 0.8); ctx.fill();
        ctx.strokeStyle = P.orn; ctx.lineWidth = 0.022; ctx.globalAlpha = 0.75; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-0.34 + i * 0.07, 0.56 - i * 0.02); ctx.lineTo(-0.26 + i * 0.07, 0.3 - i * 0.02); ctx.stroke(); } ctx.restore();
        ctx.lineWidth = 0.045; ctx.strokeStyle = h ? '#EAF1FB' : P.lineD; poly(ctx, ROCK, 0.26); ctx.stroke(); gloss(ctx, -0.14, 0.62, 0.08, 0.03, 0.5, h ? 0.5 : 0.9);
      } else {   // 绣球：四瓣花
        ctx.beginPath(); ctx.arc(0, 0.39, 0.29, 0, TAU); ctx.fillStyle = P.ball; ctx.fill();
        ctx.save(); ctx.clip(); ctx.strokeStyle = P.ballOrn; ctx.lineWidth = 0.03; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.beginPath(); ctx.arc(dx * 0.29, 0.39 + dy * 0.29, 0.29, 0, TAU); ctx.stroke(); }
        ctx.beginPath(); ctx.arc(0, 0.39, 0.05, 0, TAU); ctx.fillStyle = P.ballOrn; ctx.fill(); ctx.restore();
        ctx.lineWidth = 0.045; ctx.strokeStyle = h ? '#EAF1FB' : P.lineD; ctx.beginPath(); ctx.arc(0, 0.39, 0.29, 0, TAU); ctx.stroke(); gloss(ctx, -0.12, 0.54, 0.07, 0.035, 0.6, 0.85);
      }
      ctx.restore();
    },
    door(ctx, G, h, x, y, ch, up) {   // 黄釉花窗
      if (!up) return; const { c } = G, m = c * 0.09, dh = c * 0.26;
      ctx.save(); ctx.translate(x * c, y * c);
      rr(ctx, m, m, c - 2 * m, c - 2 * m, c * 0.08); ctx.fillStyle = YEL.d; ctx.fill();
      rr(ctx, m, m + dh, c - 2 * m, c - 2 * m, c * 0.08); ctx.fillStyle = YEL.c; ctx.fill(); ctx.lineWidth = c * 0.035; ctx.strokeStyle = PAL[0].lineD; ctx.stroke();
      ctx.save(); ctx.clip(); ctx.strokeStyle = YEL.d; ctx.lineWidth = c * 0.03; ctx.beginPath(); for (let d = -1; d <= 1.01; d += 0.25) { ctx.moveTo((d) * c, m + dh); ctx.lineTo((d + 1) * c, m + dh + c); ctx.moveTo((d + 1) * c, m + dh); ctx.lineTo(d * c, m + dh + c); } ctx.stroke(); ctx.restore();
      gloss(ctx, c * 0.32, c * 0.82 + dh, c * 0.13, c * 0.03, 0.1, 0.6);
      ctx.restore();
    },
    gap(ctx, G, h, x, y) {   // 矮拱：一圈带釉的框，中间镂空
      const { c } = G, P = PAL[h], up = c * 0.4;
      ctx.save(); ctx.translate(x * c, y * c);
      ctx.fillStyle = P.wallF; ctx.fillRect(c * 0.05, c * 0.05, c * 0.15, up); ctx.fillRect(c * 0.8, c * 0.05, c * 0.15, up);
      ctx.beginPath(); ctx.roundRect(1.5, up, c - 3, c - 3, c * 0.14); ctx.roundRect(c * 0.24, up + c * 0.22, c * 0.52, c * 0.5, c * 0.2); ctx.fillStyle = P.wall; ctx.fill('evenodd');
      ctx.lineWidth = c * 0.03; ctx.strokeStyle = h ? '#FFFFFF' : P.lineD; rr(ctx, 1.5, up, c - 3, c - 3, c * 0.14); ctx.stroke(); rr(ctx, c * 0.24, up + c * 0.22, c * 0.52, c * 0.5, c * 0.2); ctx.stroke();
      ctx.fillStyle = P.wallOrn; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(c * (0.18 + i * 0.16), up + c * 0.86, c * 0.022, 0, TAU); ctx.fill(); }
      ctx.restore();
    },
    creature(ctx, G, h, x, y, form) {
      const { c } = G, P = PAL[h];
      ctx.save(); ctx.translate((x + 0.5) * c, (y + 0.03) * c); ctx.scale(c, c); ctx.lineJoin = ctx.lineCap = 'round';
      const body = () => form === STONE ? poly(ctx, ROCK, 0.26) : form === BALL ? (ctx.beginPath(), ctx.arc(0, 0.39, 0.3, 0, TAU)) : bodyPath(ctx);
      ctx.lineWidth = 0.045; ctx.strokeStyle = P.lineD;
      if (form === BLOB) { for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * 0.17, 0.105, 0.1, 0.055, 0, 0, TAU); ctx.fillStyle = P.shade; ctx.fill(); ctx.stroke(); }
        for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 0.12, 0.7); ctx.quadraticCurveTo(sx * 0.15, 0.85, sx * 0.23, 0.9); ctx.stroke(); ctx.beginPath(); ctx.arc(sx * 0.23, 0.9, 0.05, 0, TAU); ctx.fillStyle = h ? '#2450B4' : P.body; ctx.fill(); ctx.stroke(); } }
      if (form === STONE) { ctx.beginPath(); ctx.moveTo(0, 0.7); ctx.quadraticCurveTo(0.02, 0.84, 0.1, 0.88); ctx.stroke(); ctx.beginPath(); ctx.arc(0.1, 0.88, 0.045, 0, TAU); ctx.fillStyle = h ? '#2450B4' : P.body; ctx.fill(); ctx.stroke(); }
      body(); ctx.fillStyle = P.body; ctx.fill();
      ctx.save(); body(); ctx.clip(); ctx.fillStyle = P.shade; ctx.beginPath(); ctx.rect(-1, -1, 2, 2.5); ctx.arc(-0.08, 0.5, 0.39, 0, TAU, true); ctx.fill('evenodd');
      if (form === BALL) { ctx.fillStyle = h ? '#2450B4' : '#F9E4DC'; ctx.fillRect(-0.4, 0.2, 0.8, 0.1); ctx.strokeStyle = P.lineD; ctx.lineWidth = 0.02; ctx.strokeRect(-0.4, 0.2, 0.8, 0.1); }
      else { ctx.save(); ctx.translate(0, form === STONE ? 0.25 : 0.27); spiral(ctx, 0, 0, 0.012, 0.085, 1.7, 1, 0.3); ctx.strokeStyle = P.bodyOrn; ctx.lineWidth = 0.028; ctx.lineCap = 'round'; ctx.stroke(); ctx.restore(); }   // 肚子上画一个涡
      ctx.restore();
      gloss(ctx, -0.17, form === BLOB ? 0.66 : 0.6, 0.085, 0.04, 0.6, 0.85); gloss(ctx, -0.26, form === BLOB ? 0.56 : 0.5, 0.022, 0.022, 0, 0.85);
      ctx.lineWidth = 0.045; ctx.strokeStyle = P.lineD; body(); ctx.stroke();
      eyes(ctx, P, form === STONE ? 0.44 : 0.5, form === STONE ? 0.125 : 0.135, form === STONE ? 0.5 : 1);
      if (h && form !== STONE) { ctx.fillStyle = '#2450B4'; ctx.globalAlpha = 0.5; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * 0.25, 0.4, 0.03, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
      ctx.restore();
    },
    overlay(ctx, G) {
      if (!G.beam) return; const [x0, y0] = scr(G, 0, G.beam.x + 0.5, 0.14), [x1, y1] = scr(G, 1, G.beam.x + 0.5, 0.14);
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = GOLD; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x0, G.my - 8); ctx.lineTo(x0 + 6, G.my); ctx.lineTo(x0, G.my + 8); ctx.lineTo(x0 - 6, G.my); ctx.closePath(); ctx.fill(); ctx.stroke();
    },
    hud(ctx, G) {
      const { VW, VH } = G;
      const medal = (cx, cy, r, h) => { const P = PAL[h]; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fillStyle = h ? '#17378A' : '#FFFFFF'; ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = h ? '#EAF1FB' : P.line; ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, r - 4.500, 0, TAU); ctx.lineWidth = 1; ctx.stroke(); };
      rr(ctx, 14, 34, 76, 40, 20); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = PAL[0].line; ctx.stroke(); rr(ctx, 18.500, 38.500, 67, 31, 15.500); ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = PAL[0].line; ctx.font = '600 22px Georgia,"Noto Serif",serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('07', 52, 55.500);
      medal(VW - 38, 54, 21, 0); ctx.fillStyle = PAL[0].line; ctx.font = '600 22px Georgia,serif'; ctx.fillText('?', VW - 38, 55.500);
      medal(40, VH - 42, 22, 1); ctx.strokeStyle = '#EAF1FB'; ctx.lineWidth = 2.6; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(49, VH - 42); ctx.lineTo(31, VH - 42); ctx.moveTo(38, VH - 49); ctx.lineTo(31, VH - 42); ctx.lineTo(38, VH - 35); ctx.stroke();
      medal(VW - 54, VH - 56, 38, 1); ctx.save(); ctx.translate(VW - 54, VH - 56); scroll(ctx, 54, '#EAF1FB', 2.8); ctx.restore();
    },
  };
  ART.styles.porcelain = { name: '青花', scene(ctx, G) { traverse(ctx, G, S); } };
})();
