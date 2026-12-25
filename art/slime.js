// 原创史莱姆主角：一套共用的身体轮廓 + 四种画法（果冻半透明、卡通平涂、黏液、涂鸦）。
// 记号是身体里那颗“核”：不管拟态成什么，核和眼睛都留着。单位坐标，y 向上，原点在脚下正中。
const SLIME = (() => {
  const ROCK = [[-0.43, 0.03], [-0.45, 0.26], [-0.33, 0.55], [-0.1, 0.71], [0.17, 0.67], [0.39, 0.45], [0.44, 0.03]];
  const PATH = {
    dome(ctx) { ctx.beginPath(); ctx.moveTo(-0.45, 0.045); ctx.bezierCurveTo(-0.48, 0.15, -0.4, 0.28, -0.38, 0.4); ctx.bezierCurveTo(-0.34, 0.66, -0.13, 0.77, 0.04, 0.75); ctx.bezierCurveTo(0.24, 0.73, 0.37, 0.59, 0.39, 0.39); ctx.bezierCurveTo(0.4, 0.28, 0.49, 0.15, 0.45, 0.045); ctx.bezierCurveTo(0.3, -0.012, -0.3, -0.012, -0.45, 0.045); ctx.closePath(); },
    rock(ctx) { poly(ctx, ROCK, 0.24); },
    ball(ctx) { ctx.beginPath(); ctx.arc(0, 0.36, 0.3, 0, TAU); },
    puddle(ctx) { ctx.beginPath(); ctx.moveTo(-0.5, 0.05); ctx.bezierCurveTo(-0.52, 0.17, -0.3, 0.22, -0.1, 0.2); ctx.bezierCurveTo(0.06, 0.25, 0.36, 0.23, 0.5, 0.07); ctx.bezierCurveTo(0.42, -0.015, -0.42, -0.015, -0.5, 0.05); ctx.closePath(); },
    rise(ctx) { ctx.beginPath(); ctx.moveTo(-0.47, 0.045); ctx.bezierCurveTo(-0.5, 0.26, -0.38, 0.4, -0.22, 0.46); ctx.bezierCurveTo(-0.14, 0.6, 0.1, 0.6, 0.18, 0.47); ctx.bezierCurveTo(0.38, 0.42, 0.5, 0.22, 0.47, 0.045); ctx.bezierCurveTo(0.3, -0.012, -0.3, -0.012, -0.47, 0.045); ctx.closePath(); },
  };
  const FACE = { dome: { ey: 0.36, ex: 0.125, sy: 1 }, rock: { ey: 0.33, ex: 0.12, sy: 0.5 }, ball: { ey: 0.41, ex: 0.11, sy: 1 }, puddle: { ey: 0.125, ex: 0.16, sy: 0.5, noMouth: true }, rise: { ey: 0.26, ex: 0.135, sy: 0.85, oh: true } };
  const CORE = { dome: [0.19, 0.54], rock: [0.18, 0.5], ball: [0.16, 0.53], puddle: [0.3, 0.115], rise: [0.23, 0.34] };
  const HI = { dome: [-0.19, 0.6, 1], rock: [-0.2, 0.52, 0.9], ball: [-0.13, 0.55, 0.85], puddle: [-0.27, 0.155, 0.55], rise: [-0.2, 0.4, 0.8] };
  const SHAPE = f => f === 1 ? 'rock' : f === 2 ? 'ball' : 'dome';

  function face(ctx, shape, col, o) {
    const F = FACE[shape], rx = (o && o.big ? 0.05 : 0.043), ry = (o && o.big ? 0.075 : 0.066) * F.sy;
    for (const sx of [-1, 1]) {
      if (o && o.blush && shape !== 'puddle') { ctx.beginPath(); ctx.ellipse(sx * (F.ex + 0.085), F.ey - 0.05, 0.045, 0.028, 0, 0, TAU); ctx.fillStyle = o.blush; ctx.globalAlpha = 0.6; ctx.fill(); ctx.globalAlpha = 1; }
      ctx.beginPath(); ctx.ellipse(sx * F.ex, F.ey, rx, ry, 0, 0, TAU); ctx.fillStyle = col; ctx.fill();
      if (!(o && o.noDot) && F.sy > 0.6) { ctx.beginPath(); ctx.arc(sx * F.ex - 0.014, F.ey + 0.024 * F.sy, 0.015, 0, TAU); ctx.fillStyle = '#FFFFFF'; ctx.fill(); }
    }
    if (F.noMouth) return; ctx.strokeStyle = col; ctx.lineWidth = 0.024; ctx.lineCap = 'round';
    if (F.oh) { ctx.beginPath(); ctx.ellipse(0, F.ey - 0.07, 0.024, 0.03, 0, 0, TAU); ctx.fillStyle = col; ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(0, F.ey - 0.045, 0.038, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
  }

  // 果冻半透明：径向渐变、底部透光、亮边、气泡、发亮的核
  function jelly(ctx, c, dpr, shape, C) {
    ctx.save(); ctx.fillStyle = C.sh; ctx.shadowColor = C.sh; ctx.shadowBlur = 0.1 * c * dpr; ctx.beginPath(); ctx.ellipse(0, 0.035, shape === 'ball' ? 0.22 : 0.43, 0.06, 0, 0, TAU); ctx.fill(); ctx.restore();
    const g = ctx.createRadialGradient(-0.06, 0.3, 0.04, 0, 0.36, 0.56); g.addColorStop(0, C.a); g.addColorStop(0.55, C.b); g.addColorStop(1, C.c);
    PATH[shape](ctx); ctx.fillStyle = g; ctx.globalAlpha = 0.95; ctx.fill(); ctx.globalAlpha = 1;
    ctx.save(); PATH[shape](ctx); ctx.clip();
    ctx.fillStyle = C.hi; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.ellipse(0.04, shape === 'ball' ? 0.12 : 0.09, 0.33, 0.09, 0, 0, TAU); ctx.fill();
    if (shape === 'ball') { ctx.globalAlpha = 0.45; ctx.fillRect(-0.4, 0.2, 0.8, 0.085); }
    if (shape === 'rock') { ctx.globalAlpha = 0.4; ctx.strokeStyle = C.hi; ctx.lineWidth = 0.02; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-0.33, 0.55); ctx.lineTo(-0.1, 0.44); ctx.lineTo(-0.16, 0.04); ctx.moveTo(-0.1, 0.44); ctx.lineTo(0.17, 0.67); ctx.moveTo(-0.1, 0.44); ctx.lineTo(0.39, 0.45); ctx.stroke(); }
    ctx.globalAlpha = 0.7; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 0.013;
    const bub = shape === 'puddle' ? [[-0.05, 0.1, 0.022]] : [[0.24, 0.3, 0.03], [0.3, 0.2, 0.017], [-0.27, 0.22, 0.02]];
    for (const [bx, by, br] of bub) { ctx.beginPath(); ctx.arc(bx * (shape === 'ball' ? 0.7 : 1), by + (shape === 'ball' ? 0.1 : 0), br, 0, TAU); ctx.stroke(); }
    ctx.restore();
    PATH[shape](ctx); ctx.strokeStyle = C.c; ctx.globalAlpha = 0.8; ctx.lineWidth = 0.026; ctx.stroke(); ctx.globalAlpha = 1;
    const [kx, ky] = CORE[shape], cg = ctx.createRadialGradient(kx, ky, 0, kx, ky, 0.12); cg.addColorStop(0, C.core); cg.addColorStop(0.35, C.core); cg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(kx, ky, 0.12, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(kx, ky, 0.026, 0, TAU); ctx.fill();
    const [hx, hy, hs] = HI[shape]; ctx.fillStyle = '#FFFFFF'; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.ellipse(hx, hy, 0.1 * hs, 0.042 * hs, 0.55, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(hx - 0.085 * hs, hy - 0.1 * hs, 0.022 * hs, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    face(ctx, shape, C.eye, { blush: C.blush });
  }

  // 卡通平涂：粗描边、一块硬边阴影（底色正片叠底浅紫）、一块硬边高光
  function cel(ctx, c, dpr, shape, C) {
    ctx.fillStyle = 'rgba(40,40,70,.16)'; ctx.beginPath(); ctx.ellipse(0.03, 0.03, shape === 'ball' ? 0.24 : 0.45, 0.06, 0, 0, TAU); ctx.fill();
    PATH[shape](ctx); ctx.fillStyle = C.fill; ctx.fill();
    ctx.save(); PATH[shape](ctx); ctx.clip();
    ctx.fillStyle = C.shade; ctx.beginPath(); ctx.rect(-1, -1, 2, 2.5); if (shape === 'ball') ctx.arc(-0.07, 0.43, 0.3, 0, TAU, true); else if (shape === 'puddle') ctx.ellipse(-0.06, 0.2, 0.46, 0.13, 0, 0, TAU, true); else ctx.arc(-0.09, 0.5, 0.41, 0, TAU, true); ctx.fill('evenodd');
    if (shape === 'ball') { ctx.fillStyle = C.hi; ctx.fillRect(-0.4, 0.2, 0.8, 0.085); ctx.strokeStyle = C.line; ctx.lineWidth = 0.022; ctx.strokeRect(-0.4, 0.2, 0.8, 0.085); }
    if (shape === 'rock') { ctx.strokeStyle = C.line; ctx.lineWidth = 0.022; ctx.lineJoin = ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-0.3, 0.52); ctx.lineTo(-0.2, 0.42); ctx.lineTo(-0.26, 0.32); ctx.stroke(); }
    ctx.restore();
    const [hx, hy, hs] = HI[shape]; ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(hx, hy, 0.095 * hs, 0.04 * hs, 0.55, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(hx - 0.085 * hs, hy - 0.1 * hs, 0.022 * hs, 0, TAU); ctx.fill();
    const [kx, ky] = CORE[shape]; ctx.beginPath(); ctx.arc(kx, ky, 0.06, 0, TAU); ctx.fillStyle = C.core; ctx.fill(); ctx.lineWidth = 0.022; ctx.strokeStyle = C.line; ctx.stroke(); ctx.beginPath(); ctx.arc(kx - 0.012, ky + 0.012, 0.02, 0, TAU); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.lineJoin = ctx.lineCap = 'round'; ctx.lineWidth = 0.052; ctx.strokeStyle = C.line; PATH[shape](ctx); ctx.stroke();
    face(ctx, shape, C.line, {});
  }

  // 黏液：自己发光，底下摊开一圈、挂着水滴，旁边溅出小滴
  function goo(ctx, c, dpr, shape, C) {
    ctx.save(); ctx.shadowColor = C.glow; ctx.shadowBlur = 0.34 * c * dpr;
    const g = ctx.createLinearGradient(0, 0.75, 0, 0); g.addColorStop(0, C.a); g.addColorStop(0.5, C.b); g.addColorStop(1, C.c); ctx.fillStyle = g;
    PATH[shape](ctx); ctx.fill();
    ctx.beginPath();
    if (shape === 'ball') { ctx.ellipse(-0.05, 0.035, 0.2, 0.04, 0, 0, TAU); ctx.moveTo(0.34, 0.03); ctx.ellipse(0.3, 0.03, 0.045, 0.022, 0, 0, TAU); }
    else { for (const [x, r] of [[-0.44, 0.07], [-0.3, 0.06], [-0.1, 0.05], [0.12, 0.055], [0.3, 0.065], [0.45, 0.075]]) { ctx.moveTo(x + r, 0.03); ctx.ellipse(x, 0.035, r, r * 0.62, 0, 0, TAU); }
      ctx.moveTo(-0.6, 0.03); ctx.ellipse(-0.63, 0.03, 0.04, 0.02, 0, 0, TAU); ctx.moveTo(0.64, 0.05); ctx.ellipse(0.62, 0.035, 0.028, 0.016, 0, 0, TAU); }
    if (shape === 'dome' || shape === 'rise') { ctx.moveTo(0.44, 0.3); ctx.ellipse(0.39, 0.3, 0.055, 0.075, 0.2, 0, TAU); ctx.moveTo(0.46, 0.2); ctx.ellipse(0.43, 0.2, 0.035, 0.05, 0.1, 0, TAU); }
    if (shape === 'rock') { ctx.moveTo(-0.3, 0.2); ctx.ellipse(-0.43, 0.2, 0.04, 0.07, -0.1, 0, TAU); }
    ctx.fill(); ctx.restore();
    ctx.save(); PATH[shape](ctx); ctx.clip(); ctx.fillStyle = C.c; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.ellipse(0.16, 0.12, 0.3, 0.1, -0.2, 0, TAU); ctx.fill();
    if (shape === 'ball') { ctx.globalAlpha = 0.55; ctx.fillStyle = C.a; ctx.fillRect(-0.4, 0.2, 0.8, 0.08); } ctx.restore();
    const [hx, hy, hs] = HI[shape]; ctx.strokeStyle = '#FFFFFF'; ctx.lineCap = 'round'; ctx.lineWidth = 0.034 * hs; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(hx + 0.2 * hs, hy - 0.22 * hs, 0.3 * hs, Math.PI * 0.62, Math.PI * 0.86); ctx.stroke(); ctx.beginPath(); ctx.arc(hx - 0.12 * hs, hy - 0.16 * hs, 0.018, 0, TAU); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.globalAlpha = 1;
    const [kx, ky] = CORE[shape]; ctx.save(); ctx.shadowColor = '#FFFFFF'; ctx.shadowBlur = 0.08 * c * dpr; ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(kx, ky, 0.04, 0, TAU); ctx.fill(); ctx.restore();
    face(ctx, shape, C.eye, { big: true });
  }

  // 涂鸦：荧光笔平涂（故意和线稿错开一点），签字笔线稿描两遍，几道排线
  function doodle(ctx, c, dpr, shape, C) {
    ctx.save(); ctx.translate(0.02, -0.016); PATH[shape](ctx); ctx.fillStyle = C.fill; ctx.globalAlpha = 0.92; ctx.fill(); ctx.clip();
    ctx.strokeStyle = '#FFFFFF'; ctx.globalAlpha = 0.28; ctx.lineWidth = 0.035; ctx.beginPath(); for (let d = -1; d < 1; d += 0.11) { ctx.moveTo(d, 0); ctx.lineTo(d + 0.3, 0.9); } ctx.stroke(); ctx.restore();
    ctx.save(); PATH[shape](ctx); ctx.clip(); ctx.strokeStyle = C.line; ctx.lineWidth = 0.014; ctx.globalAlpha = 0.75; ctx.beginPath(); for (let i = 0; i < 6; i++) { ctx.moveTo(0.12 + i * 0.055, 0.02); ctx.lineTo(0.2 + i * 0.055, 0.2 - i * 0.012); } ctx.stroke(); ctx.restore();
    ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = C.line; ctx.lineWidth = 0.034; PATH[shape](ctx); ctx.stroke();
    ctx.save(); ctx.translate(0.008, 0.006); ctx.rotate(0.018); ctx.globalAlpha = 0.55; ctx.lineWidth = 0.016; PATH[shape](ctx); ctx.stroke(); ctx.restore();
    if (shape === 'ball') { ctx.lineWidth = 0.02; ctx.beginPath(); ctx.moveTo(-0.29, 0.29); ctx.quadraticCurveTo(0, 0.24, 0.29, 0.29); ctx.moveTo(-0.26, 0.21); ctx.quadraticCurveTo(0, 0.16, 0.26, 0.21); ctx.stroke(); }
    if (shape === 'rock') { ctx.lineWidth = 0.02; ctx.beginPath(); ctx.moveTo(-0.3, 0.52); ctx.lineTo(-0.2, 0.42); ctx.lineTo(-0.26, 0.32); ctx.stroke(); }
    const [kx, ky] = CORE[shape]; ctx.lineWidth = 0.018; ctx.beginPath(); for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU * 1.7, r = 0.008 + 0.05 * i / 26; const X = kx + Math.cos(a) * r, Y = ky + Math.sin(a) * r; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); } ctx.stroke();
    face(ctx, shape, C.line, { noDot: true });
  }

  const draw = { jelly, cel, goo, doodle };
  // 两只的配色（0 真身，1 倒影）
  const COL = {
    jelly: [{ hi: '#F1FFCB', a: '#C4F77A', b: '#7FDB4D', c: '#34A046', core: '#FFF6A3', eye: '#1F3B24', blush: '#FF9DB5', sh: 'rgba(52,160,70,.4)' }, { hi: '#E9F7FF', a: '#B5E3FF', b: '#62BBFF', c: '#2B7FD6', core: '#FFF1B0', eye: '#12305C', blush: '#FF9DB5', sh: 'rgba(43,127,214,.45)' }],
    cel: [{ fill: '#8FE352', shade: '#74B847', hi: '#DDFBB5', line: '#1F2B1B', core: '#FFE45C' }, { fill: '#6DBEFF', shade: '#5C95E0', hi: '#D3ECFF', line: '#14254A', core: '#FFE45C' }],
    goo: [{ a: '#F8FFC4', b: '#C8FF3E', c: '#7FD61F', glow: '#B9F53A', eye: '#16210A' }, { a: '#DDFFFC', b: '#4DF3E4', c: '#12B8B0', glow: '#3DE6D8', eye: '#06201F' }],
    doodle: [{ fill: '#B8F067', line: '#23232B' }, { fill: '#9AD4FF', line: '#23232B' }],
  };
  // 在当前坐标（已经平移到格子脚下）画一只：kind 画法，shape 形状名或 Engine 的形态号，h 0/1
  function at(ctx, G, kind, shape, h, x, y, lift) {
    const c = G.c; ctx.save(); ctx.translate((x + 0.5) * c, (y + (lift || 0.06)) * c); ctx.scale(c, c);
    draw[kind](ctx, c, G.dpr, typeof shape === 'number' ? SHAPE(shape) : shape, COL[kind][h]); ctx.restore();
  }
  return { PATH, ROCK, draw, COL, at, SHAPE };
})();

// 史莱姆画法并排：每行一种画法；原形 → 摊开 → 鼓起 → 拟态石，另加拟态球和倒影配色
ART.slimeSheet = function (ctx, G) {
  const { VW, VH, dpr } = G, rows = ['jelly', 'cel', 'goo', 'doodle'], cols = ['dome', 'puddle', 'rise', 'rock', 'ball', 'dome'], rh = VH / rows.length, cw = VW / cols.length, c = 118;
  const BG = { jelly: '#FFEFF2', cel: '#ECEFF3', goo: '#0F1424', doodle: '#FBFAF5' };
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  rows.forEach((kind, r) => {
    ctx.fillStyle = BG[kind]; ctx.fillRect(0, r * rh, VW, rh);
    if (kind === 'doodle') { ctx.strokeStyle = '#CFE0F2'; ctx.lineWidth = 1; ctx.beginPath(); for (let x = 0; x < VW; x += 18) { ctx.moveTo(x, r * rh); ctx.lineTo(x, (r + 1) * rh); } for (let y = r * rh; y < (r + 1) * rh; y += 18) { ctx.moveTo(0, y); ctx.lineTo(VW, y); } ctx.stroke(); }
    cols.forEach((shape, k) => {
      const cx = (k + 0.5) * cw, by = (r + 1) * rh - 22, h = k === 5 ? 1 : 0;
      if (k > 0 && k < 4) { ctx.strokeStyle = kind === 'goo' ? '#5A6BB0' : '#9AA3B0'; ctx.lineWidth = 2.5; ctx.lineCap = ctx.lineJoin = 'round'; const ax = k * cw; ctx.beginPath(); ctx.moveTo(ax - 12, by - 52); ctx.lineTo(ax + 10, by - 52); ctx.moveTo(ax + 3, by - 59); ctx.lineTo(ax + 10, by - 52); ctx.lineTo(ax + 3, by - 45); ctx.stroke(); }
      ctx.save(); ctx.translate(cx, by); ctx.scale(c, -c); SLIME.draw[kind](ctx, c, dpr, shape, SLIME.COL[kind][h]); ctx.restore();
    });
  });
};
