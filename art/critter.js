// 第三轮的主角，照用户给的参考图：水滴形身体、两片叶子耳朵、额头一颗菱形、卷尾巴。
// 拟态成什么，耳朵、菱形、眼睛都留着。两种画法：craft（牛皮纸拼贴 / 折纸）和 riso（三色孔版印刷）。
// 单位坐标，y 向上，原点在脚下正中。
const CRITTER = (() => {
  const BLOCK = [[-0.4, 0.05], [-0.42, 0.46], [-0.3, 0.62], [0.28, 0.64], [0.42, 0.5], [0.4, 0.05]];
  const PATH = {
    drop(ctx) { ctx.beginPath(); ctx.moveTo(0, 0.76); ctx.bezierCurveTo(0.07, 0.7, 0.37, 0.5, 0.37, 0.27); ctx.bezierCurveTo(0.37, 0.1, 0.2, 0.03, 0, 0.03); ctx.bezierCurveTo(-0.2, 0.03, -0.37, 0.1, -0.37, 0.27); ctx.bezierCurveTo(-0.37, 0.5, -0.07, 0.7, 0, 0.76); ctx.closePath(); },
    block(ctx) { poly(ctx, BLOCK, 0.1); },
    ball(ctx) { ctx.beginPath(); ctx.arc(0, 0.35, 0.3, 0, TAU); },
    bird(ctx) { ctx.beginPath(); ctx.moveTo(0.34, 0.4); ctx.bezierCurveTo(0.34, 0.58, 0.16, 0.66, 0.0, 0.62); ctx.bezierCurveTo(-0.16, 0.58, -0.26, 0.46, -0.3, 0.3); ctx.bezierCurveTo(-0.14, 0.2, 0.1, 0.16, 0.22, 0.22); ctx.bezierCurveTo(0.3, 0.26, 0.34, 0.32, 0.34, 0.4); ctx.closePath(); },
  };
  const META = {
    drop: { top: [0, 0.74], ey: 0.29, ex: 0.125, dia: [0, 0.52], feet: 0.13, tail: [-0.33, 0.13] },
    block: { top: [-0.04, 0.62], ey: 0.28, ex: 0.13, dia: [0, 0.46], feet: 0.22, tail: [-0.4, 0.16] },
    ball: { top: [0, 0.64], ey: 0.3, ex: 0.12, dia: [0, 0.5], feet: 0, tail: [-0.27, 0.2] },
    bird: { top: [0.1, 0.62], ey: 0.42, ex: 0, dia: [0.1, 0.52], feet: 0, tail: null },
  };
  const SHAPE = f => f === 1 ? 'block' : f === 2 ? 'ball' : 'drop';
  // 耳朵：craft 是两片向两边披开的叶子；riso 是立在细梗上的两片圆叶
  function earPaths(ctx, tx, ty, kind) {
    if (kind === 'craft') return [
      () => { ctx.beginPath(); ctx.moveTo(tx - 0.02, ty); ctx.bezierCurveTo(tx - 0.1, ty + 0.22, tx - 0.34, ty + 0.28, tx - 0.54, ty + 0.06); ctx.bezierCurveTo(tx - 0.38, ty + 0.12, tx - 0.18, ty + 0.08, tx - 0.02, ty); ctx.closePath(); },
      () => { ctx.beginPath(); ctx.moveTo(tx + 0.02, ty); ctx.bezierCurveTo(tx + 0.06, ty + 0.16, tx + 0.2, ty + 0.25, tx + 0.36, ty + 0.14); ctx.bezierCurveTo(tx + 0.3, ty + 0.06, tx + 0.16, ty + 0.03, tx + 0.02, ty); ctx.closePath(); }];
    return [
      () => { ctx.beginPath(); ctx.moveTo(tx - 0.1, ty + 0.15); ctx.bezierCurveTo(tx - 0.32, ty + 0.12, tx - 0.42, ty + 0.3, tx - 0.3, ty + 0.4); ctx.bezierCurveTo(tx - 0.13, ty + 0.41, tx - 0.05, ty + 0.28, tx - 0.1, ty + 0.15); ctx.closePath(); },
      () => { ctx.beginPath(); ctx.moveTo(tx + 0.07, ty + 0.13); ctx.bezierCurveTo(tx + 0.04, ty + 0.3, tx + 0.15, ty + 0.4, tx + 0.3, ty + 0.35); ctx.bezierCurveTo(tx + 0.33, ty + 0.21, tx + 0.2, ty + 0.12, tx + 0.07, ty + 0.13); ctx.closePath(); }];
  }
  function diamond(ctx, x, y, s) { ctx.beginPath(); ctx.moveTo(x, y + 0.062 * s); ctx.lineTo(x + 0.04 * s, y); ctx.lineTo(x, y - 0.062 * s); ctx.lineTo(x - 0.04 * s, y); ctx.closePath(); }
  // 纸纹：在当前裁剪区里撒亮点、暗点和几根纤维
  function tex(ctx, x0, y0, x1, y1, u, seed, k) {
    const r = rng(seed), n = Math.round((x1 - x0) * (y1 - y0) / (u * u) / 26 * (k || 1));
    for (let i = 0; i < n; i++) { const lite = r() < 0.55; ctx.globalAlpha = lite ? 0.1 + r() * 0.12 : 0.05 + r() * 0.08; ctx.fillStyle = lite ? '#FFFFFF' : '#3A2A18'; const s = (0.8 + r() * 1.3) * u; ctx.fillRect(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), s, s * (0.6 + r())); }
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 0.6 * u; for (let i = 0; i < n / 14; i++) { ctx.globalAlpha = 0.16; const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), a = r() * TAU, l = (3 + r() * 6) * u; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  // 一片纸：投影 + 底色 + 纸纹 + 一圈纸边
  function sheet(ctx, dpr, u, draw, color, o) {
    o = o || {}; const d = o.depth == null ? 1 : o.depth;
    ctx.save(); if (d > 0) { ctx.shadowColor = 'rgba(70,42,18,' + (0.2 + d * 0.06) + ')'; ctx.shadowBlur = (1.5 + d * 2.4) * dpr; ctx.shadowOffsetY = (0.8 + d * 1.5) * dpr; } ctx.fillStyle = color; draw(); ctx.fill(); ctx.restore();
    if (o.inside || o.bbox) { ctx.save(); draw(); ctx.clip(); if (o.inside) o.inside(); const b = o.bbox || [-0.6, -0.1, 0.6, 1.1]; tex(ctx, b[0], b[1], b[2], b[3], u, o.seed || 7, o.k); ctx.restore(); }
    draw(); ctx.lineWidth = 1.1 * u; ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.stroke(); ctx.lineWidth = 0.7 * u; ctx.strokeStyle = o.edge || 'rgba(90,55,25,.4)'; ctx.stroke();
  }
  const fillPoly = (ctx, pts, col, a) => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fillStyle = col; ctx.globalAlpha = a == null ? 1 : a; ctx.fill(); ctx.globalAlpha = 1; };

  // ---- 折纸 / 牛皮纸拼贴 ----
  function craft(ctx, c, dpr, shape, C) {
    const u = 1 / c, M = META[shape], [tx, ty] = M.top; ctx.lineJoin = ctx.lineCap = 'round';
    if (shape === 'bird') ctx.translate(0, 0.16);
    ctx.save(); ctx.fillStyle = 'rgba(70,42,18,.2)'; ctx.shadowColor = 'rgba(70,42,18,.25)'; ctx.shadowBlur = 3 * dpr; ctx.beginPath(); ctx.ellipse(0, shape === 'bird' ? -0.13 : 0.02, shape === 'ball' ? 0.2 : 0.34, 0.035, 0, 0, TAU); ctx.fill(); ctx.restore();
    if (M.tail) { const [ax, ay] = M.tail; ctx.strokeStyle = C.earD; ctx.lineWidth = 0.05; ctx.beginPath(); ctx.moveTo(ax + 0.03, ay - 0.02); ctx.bezierCurveTo(ax - 0.08, ay - 0.06, ax - 0.16, ay + 0.04, ax - 0.1, ay + 0.1); ctx.bezierCurveTo(ax - 0.06, ay + 0.13, ax - 0.03, ay + 0.09, ax - 0.06, ay + 0.06); ctx.stroke(); }
    if (M.feet) for (const sx of [-1, 1]) sheet(ctx, dpr, u, () => { ctx.beginPath(); ctx.moveTo(sx * M.feet - 0.07, 0.0); ctx.lineTo(sx * M.feet - 0.05, 0.08); ctx.lineTo(sx * M.feet + 0.05, 0.08); ctx.lineTo(sx * M.feet + 0.07, 0.0); ctx.closePath(); }, C.earD, { depth: 0.3 });
    if (shape === 'bird') {   // 翅膀和尾羽
      sheet(ctx, dpr, u, () => { ctx.beginPath(); ctx.moveTo(-0.22, 0.34); ctx.bezierCurveTo(-0.36, 0.36, -0.5, 0.3, -0.58, 0.18); ctx.bezierCurveTo(-0.44, 0.2, -0.32, 0.22, -0.2, 0.3); ctx.closePath(); }, C.earD, { depth: 0.6, bbox: [-0.6, 0.1, -0.1, 0.4] });
      sheet(ctx, dpr, u, () => { ctx.beginPath(); ctx.moveTo(0.0, 0.5); ctx.bezierCurveTo(-0.1, 0.82, -0.4, 0.94, -0.62, 0.86); ctx.lineTo(-0.5, 0.74); ctx.lineTo(-0.56, 0.66); ctx.lineTo(-0.42, 0.6); ctx.lineTo(-0.44, 0.5); ctx.lineTo(-0.28, 0.48); ctx.closePath(); }, C.belly, { depth: 1, bbox: [-0.65, 0.4, 0.05, 0.95], inside: () => { fillPoly(ctx, [[0, 0.5], [-0.1, 0.82], [-0.4, 0.94], [-0.62, 0.86], [-0.3, 0.74], [-0.1, 0.56]], C.ear, 1); ctx.strokeStyle = C.line; ctx.globalAlpha = 0.35; ctx.lineWidth = 0.012; ctx.beginPath(); for (const [x, y] of [[-0.5, 0.74], [-0.42, 0.6], [-0.28, 0.48]]) { ctx.moveTo(x, y); ctx.lineTo(-0.02, 0.52); } ctx.stroke(); ctx.globalAlpha = 1; } });
    }
    const [e0, e1] = earPaths(ctx, tx, ty, 'craft'); const es = shape === 'bird' ? 0.6 : 1;
    ctx.save(); ctx.translate(tx, ty); ctx.scale(es, es); ctx.translate(-tx, -ty);
    sheet(ctx, dpr, u, e1, C.earD, { depth: 0.6, bbox: [tx - 0.6, ty - 0.02, tx + 0.4, ty + 0.3] });
    sheet(ctx, dpr, u, e0, C.ear, { depth: 0.6, bbox: [tx - 0.6, ty - 0.02, tx + 0.4, ty + 0.3], inside: () => { ctx.strokeStyle = C.earD; ctx.lineWidth = 0.016; ctx.beginPath(); ctx.moveTo(tx - 0.03, ty + 0.02); ctx.quadraticCurveTo(tx - 0.24, ty + 0.2, tx - 0.5, ty + 0.07); ctx.stroke(); } });
    ctx.restore();
    const facets = () => {
      if (shape === 'drop') { fillPoly(ctx, [[0, 0.8], [-0.45, 0.32], [-0.3, -0.02], [0.02, 0.27]], C.light); fillPoly(ctx, [[0.02, 0.27], [0.34, -0.02], [-0.3, -0.02]], C.dark, 0.85); ctx.beginPath(); ctx.ellipse(0, 0.07, 0.21, 0.12, 0, 0, TAU); ctx.fillStyle = C.belly; ctx.fill(); }
      else if (shape === 'block') { fillPoly(ctx, [[-0.45, 0.46], [-0.3, 0.66], [0.3, 0.68], [0.45, 0.5], [0.02, 0.43]], C.light); fillPoly(ctx, [[0.02, 0.43], [0.45, 0.5], [0.42, 0], [0.02, 0]], C.dark, 0.85); }
      else if (shape === 'ball') { fillPoly(ctx, [[0, 0.35], [-0.3, 0.35], [-0.21, 0.56], [0, 0.65]], C.light); fillPoly(ctx, [[0, 0.35], [0.3, 0.35], [0.21, 0.14], [0, 0.05]], C.dark, 0.85); fillPoly(ctx, [[0, 0.35], [0, 0.05], [-0.21, 0.14], [-0.3, 0.35]], C.belly, 0.55); }
      else { fillPoly(ctx, [[0.34, 0.4], [0.0, 0.66], [-0.3, 0.3], [0.05, 0.38]], C.light); fillPoly(ctx, [[-0.3, 0.3], [0.05, 0.38], [0.34, 0.4], [0.22, 0.2], [0, 0.16]], C.belly, 0.9); }
      ctx.strokeStyle = C.line; ctx.globalAlpha = 0.3; ctx.lineWidth = 0.012; ctx.beginPath();
      if (shape === 'drop') { ctx.moveTo(0, 0.76); ctx.lineTo(0.02, 0.27); ctx.lineTo(0.34, -0.02); ctx.moveTo(0.02, 0.27); ctx.lineTo(-0.3, -0.02); }
      else if (shape === 'block') { ctx.moveTo(-0.42, 0.46); ctx.lineTo(0.02, 0.43); ctx.lineTo(0.42, 0.5); ctx.moveTo(0.02, 0.43); ctx.lineTo(0.02, 0.05); }
      else if (shape === 'ball') { for (let i = 0; i < 8; i++) { ctx.moveTo(0, 0.35); ctx.lineTo(Math.cos(i * TAU / 8) * 0.3, 0.35 + Math.sin(i * TAU / 8) * 0.3); } }
      ctx.stroke(); ctx.globalAlpha = 1;
    };
    sheet(ctx, dpr, u, () => PATH[shape](ctx), C.mid, { depth: 1.2, inside: facets, seed: 11, edge: C.line });
    if (shape === 'bird') { fillPoly(ctx, [[0.33, 0.43], [0.47, 0.38], [0.33, 0.34]], C.earD); }
    const [dx, dy] = M.dia; diamond(ctx, dx, dy, 1); ctx.fillStyle = C.belly; ctx.fill(); ctx.lineWidth = 0.8 * u; ctx.strokeStyle = C.line; ctx.globalAlpha = 0.4; ctx.stroke(); ctx.globalAlpha = 1;
    const eyes = shape === 'bird' ? [[0.19, M.ey]] : [[-M.ex, M.ey], [M.ex, M.ey]];
    for (const [x, y] of eyes) { ctx.beginPath(); ctx.ellipse(x, y, 0.036, 0.052, 0, 0, TAU); ctx.fillStyle = C.eye; ctx.fill(); ctx.beginPath(); ctx.arc(x - 0.01, y + 0.02, 0.012, 0, TAU); ctx.fillStyle = '#FFFFFF'; ctx.fill(); }
  }

  // ---- 三色孔版印刷 ----
  const INK = '#171412', PAPER = '#F4EAD6';
  function dry(ctx, x0, y0, x1, y1, u, seed, col, n, len) {   // 干刷：一排朝右上的短笔触
    const r = rng(seed); ctx.strokeStyle = col; ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), l = (len || 8) * u * (0.4 + r()); ctx.globalAlpha = 0.35 + r() * 0.5; ctx.lineWidth = (0.6 + r() * 1.1) * u; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l, y + l * 0.35); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  // o（可选，动画用）：z 离地，sq [横,竖] 压扁拉长，rot 滚动角度，reg 套印错位的倍数（1 是平时那一点点），
  // ear 两只耳朵向外张开的角度，lean 两只耳朵一起歪的角度，look 眼珠偏移 [x,y]，shut 闭眼。
  // 压扁只作用在身体上：眼睛、菱形、鼻子保持原样，压得厉害时眼睛挤成 > <；耳朵是被压得向两边摊开。
  function riso(ctx, c, dpr, shape, C, o) {
    o = o || {}; const reg = o.reg == null ? 1 : o.reg, z = o.z || 0, [qx, qy] = o.sq || [1, 1], press = Math.max(0, Math.min(1, (1 - qy) / 0.66));
    const u = 1 / c, M = META[shape], [tx, ty] = M.top, off = [1.3 * u * (reg - 1), -1 * u * (reg - 1)], ko = off;   // 平时色版和黑版完全对齐，只有 reg 不是 1 的那一下才错开 ctx.lineJoin = ctx.lineCap = 'round';
    const feat = (x, y, fn) => { ctx.save(); ctx.translate(x, y); ctx.scale(1 / qx, 1 / qy); fn(); ctx.restore(); };   // 不跟着压扁的小零件
    if (shape === 'bird') ctx.translate(0, 0.16);
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(0.02, shape === 'bird' ? -0.14 : 0.0, (shape === 'ball' ? 0.2 : 0.36) * qx * (1 - Math.min(0.5, z)), 0.012, 0, 0, TAU); ctx.fill();
    if (z) ctx.translate(0, z); ctx.scale(qx, qy); if (o.rot) { ctx.translate(0, 0.35); ctx.rotate(o.rot); ctx.translate(0, -0.35); }
    if (M.tail) { const [ax, ay] = M.tail; ctx.beginPath(); ctx.arc(ax - 0.1, ay + 0.03, 0.04, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 0.03; ctx.beginPath(); ctx.moveTo(ax - 0.07, ay + 0.01); ctx.quadraticCurveTo(ax - 0.04, ay - 0.05, ax + 0.04, ay - 0.02); ctx.stroke(); }
    if (M.feet) for (const sx of [-1, 1]) { rr(ctx, sx * M.feet - 0.05, -0.0, 0.1, 0.11, 0.035); ctx.fillStyle = INK; ctx.fill(); }
    if (shape === 'bird') {   // 一把刷出来的翅膀和尾巴
      ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(0.02, 0.5); ctx.bezierCurveTo(-0.1, 0.86, -0.42, 0.96, -0.66, 0.84); ctx.lineTo(-0.5, 0.76); ctx.lineTo(-0.62, 0.66); ctx.lineTo(-0.44, 0.62); ctx.lineTo(-0.52, 0.5); ctx.lineTo(-0.3, 0.5); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-0.2, 0.36); ctx.bezierCurveTo(-0.36, 0.38, -0.54, 0.3, -0.62, 0.14); ctx.lineTo(-0.44, 0.2); ctx.lineTo(-0.5, 0.1); ctx.bezierCurveTo(-0.36, 0.14, -0.24, 0.2, -0.16, 0.28); ctx.closePath(); ctx.fill();
      ctx.save(); dry(ctx, -0.66, 0.5, -0.2, 0.92, u, 31, PAPER, 26, 12); ctx.restore();
    }
    // 耳朵：各自绕着头顶转；黑梗在黑版上，叶片在色版上
    const es = shape === 'bird' ? 0.6 : 1, [e0, e1] = earPaths(ctx, tx, ty, 'riso');
    const earT = sgn => { ctx.translate(tx, ty); ctx.scale(es * (1 + 0.25 * press) / qx, es * (1 - 0.4 * press) / qy); ctx.rotate(sgn * ((o.ear || 0) + 0.5 * press) + (o.lean || 0)); ctx.translate(-tx, -ty); };
    ctx.save(); earT(-1); ctx.strokeStyle = INK; ctx.lineWidth = 0.028; ctx.beginPath(); ctx.moveTo(tx + 0.01, ty - 0.02); ctx.quadraticCurveTo(tx + 0.02, ty + 0.08, tx + 0.08, ty + 0.15); ctx.stroke();
    ctx.translate(off[0], off[1]); ctx.fillStyle = C.ink; e1(); ctx.fill(); ctx.restore();
    ctx.save(); earT(1); ctx.strokeStyle = INK; ctx.lineWidth = 0.028; ctx.beginPath(); ctx.moveTo(tx - 0.01, ty - 0.02); ctx.quadraticCurveTo(tx - 0.03, ty + 0.1, tx - 0.11, ty + 0.17); ctx.stroke();
    ctx.translate(off[0], off[1]); ctx.fillStyle = C.ink; e0(); ctx.fill(); ctx.clip(); dry(ctx, tx - 0.42, ty + 0.12, tx - 0.05, ty + 0.42, u, 5, PAPER, 9, 7); ctx.restore();
    // 身体：一整块平涂的色，只留几道干刷的飞白。不画暗面：黑版上的暗面和色块很难对齐，去掉了
    ctx.save(); ctx.translate(off[0], off[1]); PATH[shape](ctx); ctx.fillStyle = C.ink; ctx.fill(); ctx.clip(); dry(ctx, 0.1, 0.3, 0.4, 0.7, u, 13, PAPER, 10, 7); ctx.restore();
    if (shape === 'bird') { ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(0.33, 0.44); ctx.lineTo(0.48, 0.385); ctx.lineTo(0.33, 0.33); ctx.closePath(); ctx.fill(); }
    // 脸：菱形和眼白是色版上留出来的空，跟着色版走；眼珠和鼻子在黑版上（黑版上只剩脚、尾巴、耳梗、眼珠、鼻子这些小件）
    const [dx, dy] = M.dia; feat(dx, dy, () => { ctx.translate(ko[0], ko[1]); diamond(ctx, 0, 0, 1.05); ctx.fillStyle = PAPER; ctx.fill(); });
    const shut = o.shut || press > 0.45, lk = o.look || [0, 0];
    const eyes = shape === 'bird' ? [[0.17, M.ey, 0.9, 1]] : [[-0.082, M.ey, 1, -1], [0.088, M.ey + 0.004, 0.94, 1]];
    for (const [x, y, s, side] of eyes) feat(x, y, () => {
      if (shut) { ctx.strokeStyle = INK; ctx.lineWidth = 0.032; ctx.beginPath(); ctx.moveTo(side * 0.05 * s, 0.042 * s); ctx.lineTo(-side * 0.035 * s, 0); ctx.lineTo(side * 0.05 * s, -0.042 * s); ctx.stroke(); return; }
      ctx.save(); ctx.translate(ko[0], ko[1]); ctx.beginPath(); ctx.ellipse(0, 0, 0.082 * s, 0.1 * s, 0, 0, TAU); ctx.fillStyle = PAPER; ctx.fill(); ctx.restore();
      ctx.beginPath(); ctx.ellipse(0.026 * s + lk[0], -0.006 + lk[1], 0.05 * s, 0.062 * s, 0, 0, TAU); ctx.fillStyle = INK; ctx.fill(); });
    if (shape !== 'bird') feat(0.005, M.ey - 0.142, () => { ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(-0.025, 0.012); ctx.lineTo(0.025, 0.012); ctx.lineTo(0, -0.013); ctx.closePath(); ctx.fill(); });
  }

  const draw = { craft, riso };
  const COL = {
    craft: [{ light: '#F4BE5C', mid: '#EBA63E', dark: '#D4882C', belly: '#F7E6BC', ear: '#DD7A2E', earD: '#B85C20', line: '#7A4A22', eye: '#3B2418' }, { light: '#9ACDC8', mid: '#74B4B1', dark: '#4F9496', belly: '#E9F1E2', ear: '#4E9AA0', earD: '#327884', line: '#2A5860', eye: '#26282E' }],
    riso: [{ ink: '#F2603A' }, { ink: '#2D44D8' }],
  };
  function at(ctx, G, kind, shape, h, x, y, lift, o) { const c = G.c; ctx.save(); ctx.translate((x + 0.5) * c, (y + (lift == null ? 0.07 : lift)) * c); ctx.scale(c * 0.9, c * 0.9); draw[kind](ctx, c, G.dpr, typeof shape === 'number' ? SHAPE(shape) : shape, COL[kind][h], o); ctx.restore(); }
  // 一排角色：原形（真身）、原形（倒影）、拟态石、拟态球、飞鸟
  function strip(ctx, G, kind, bg) {
    const { VW, VH, dpr } = G, list = [['drop', 0], ['drop', 1], ['block', 0], ['ball', 1], ['bird', 0]], c = 150, cw = VW / list.length;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); bg(ctx, VW, VH);
    list.forEach(([shape, h], k) => { ctx.save(); ctx.translate((k + 0.5) * cw + (shape === 'bird' ? 26 : shape === 'drop' ? 8 : 0), VH - 56); ctx.scale(c, -c); draw[kind](ctx, c, dpr, shape, COL[kind][h]); ctx.restore(); });
  }
  return { PATH, BLOCK, META, draw, COL, at, SHAPE, strip, sheet, tex, dry, diamond, fillPoly, INK, PAPER };
})();
