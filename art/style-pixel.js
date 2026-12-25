// 像素风：16 像素一格，低分辨率画完再整数倍放大。水面以下是上面的调色板换色 + 逐行水波错位。
(() => {
  const T = 16, SC = 4;
  const PAL = [
    { bg: '#DDEFC8', bg2: '#C8E3B0', tuft: '#8FC57E', flower: '#FFFFFF', floorA: '#F3E7C3', floorB: '#E8D9AE', edgeD: '#C2AF7D', edgeL: '#FFF6DC', rim: '#9C8A5A', rimD: '#6E6040',
      wall: '#7C8BA6', wallL: '#A7B4CB', wallF: '#4E5A78', line: '#2E3550', moss: '#6BAA5C',
      O: '#3B1A2A', B: '#F0563C', S: '#B93A2E', H: '#FFA184', T: '#FFD9C2', W: '#FFFFFF', K: '#2A1420',
      sB: '#CF8E7E', sS: '#9F6257', sH: '#EDBBAA',
      G: '#A7AFBD', L: '#D3D9E3', D: '#7A8296', bW: '#F6F6F0', bL: '#FFFFFF', bD: '#C9CCD6', X: '#3F6FB5',
      plate: '#F2C230', plateD: '#B8860B', exit: '#F0563C', exitIn: '#FAD3C4' },
    { bg: '#1B3F6B', bg2: '#173659', tuft: '#2F5F95', flower: '#6FA3D0', floorA: '#2E6298', floorB: '#295889', edgeD: '#1C4370', edgeL: '#3C74AC', rim: '#16345A', rimD: '#0E2443',
      wall: '#8FB8E0', wallL: '#C2DCF4', wallF: '#5C8CBD', line: '#12294A', moss: '#BFE8E0',
      O: '#0C1E38', B: '#5FE3D2', S: '#2FA79C', H: '#C6FFF5', T: '#E6FFFA', W: '#FFFFFF', K: '#0C1E38',
      sB: '#8CC3C6', sS: '#5E979C', sH: '#C2E6E6',
      G: '#7F9CC0', L: '#A9C2E0', D: '#58759C', bW: '#DDE9F7', bL: '#FFFFFF', bD: '#A9BEDB', X: '#1F4A80',
      plate: '#E8B92E', plateD: '#9C7410', exit: '#5FE3D2', exitIn: '#2A6F86' },
  ];
  const SPR = {
    blob: ['................', '..T..........T..', '..O..........O..', '...O........O...', '....OOOOOOOO....', '...OBBBBBBBBO...', '..OBHHBBBBBBSO..', '..OBHBBBBBBBSO..',
      '.OBBWWKBBWWKBSO.', '.OBBWWKBBWWKBSO.', '.OBBBBBBBBBBSSO.', '.OBBBBBKKBBBSSO.', '..OBBBBBBBBSSO..', '..OSSSSSSSSSSO..', '...OOOOOOOOOO...', '....OO....OO....'],
    ball: ['................', '................', '................', '.....OOOOOO.....', '...OOBBBBBBOO...', '..OBHHBBBBBBSO..', '..OBHBBBBBBBSO..', '.OBBWWKBBWWKBSO.',
      '.OTTWWKTTWWKTTO.', '.OTTTTTTTTTTTTO.', '.OBBBBBBBBBBSSO.', '..OBBBBBBBBSSO..', '..OSBBBBBBSSSO..', '...OOSSSSSSOO...', '.....OOOOOO.....', '................'],
    stone: ['................', '................', '........T.......', '........O.......', '.....OOOOOO.....', '...OObbbbbbO....', '..ObbhbbbbbbO...', '..ObhbbbbbbssO..',
      '.ObbbbbbbbbssO..', '.ObOOObbOOObssO.', '.ObWKWbbWKWbssO.', '.ObbbbbbbbbsssO.', '.ObbsbbbbbssssO.', '.OssssssssssssO.', '..OOOOOOOOOOOO..', '................'],
    rock: ['................', '................', '................', '................', '.....oooooo.....', '...ooGGGGGGo....', '..oGGLGGGGGGo...', '..oGLGGGGGGDDo..',
      '.oGGGGGGGGGDDo..', '.oGGGGoGGGGGDDo.', '.oGGGoGGGGGGDDo.', '.oGGGGoGGGGDDDo.', '.oGGDGGGGGDDDDo.', '.oDDDDDDDDDDDDo.', '..oooooooooooo..', '................'],
    orb: ['................', '................', '................', '.....oooooo.....', '...ooyyyyyyoo...', '..oyllyyyyyydo..', '..oylyyyyyyydo..', '.oyyyyyyyyyyydo.',
      '.oXXXXXXXXXXXXo.', '.oXXXXXXXXXXXXo.', '.oyyyyyyyyyyddo.', '..oyyyyyyyyddo..', '..odyyyyyydddo..', '...ooddddddoo...', '.....oooooo.....', '................'],
  };
  for (const k in SPR) SPR[k].forEach((r, i) => { if (r.length !== 16) throw new Error('像素图行宽不对 ' + k + ' ' + i + ' ' + r.length); });
  const colorOf = (P, ch) => ({ O: P.O, B: P.B, S: P.S, H: P.H, T: P.T, W: P.W, K: P.K, b: P.sB, s: P.sS, h: P.sH, o: P.line, G: P.G, L: P.L, D: P.D, y: P.bW, l: P.bL, d: P.bD, X: P.X })[ch];
  function sprite(p, P, name, x, y) { const s = SPR[name]; for (let r = 0; r < 16; r++) for (let c = 0; c < 16; c++) { const ch = s[r][c]; if (ch === '.') continue; p.fillStyle = colorOf(P, ch); p.fillRect(x + c, y + r, 1, 1); } }
  const px = (p, col, x, y, w, h) => { p.fillStyle = col; p.fillRect(x, y, w || 1, h || 1); };

  // 把一个半场正着画到小画布上（远的一行在上）。HEAD：给墙顶和天线留的头顶余量。
  const HEAD = 6;
  function drawHalf(G, h) {
    const L = G.L, W = L.W, H = L.H, P = PAL[h], cv = document.createElement('canvas'); cv.width = W * T + 4; cv.height = H * T + HEAD + 5;
    const p = cv.getContext('2d'), ox = 2, oy = HEAD;
    // 台面：一圈石沿，朝水面的一侧有厚度
    px(p, P.rim, 0, oy - 2, W * T + 4, H * T + 4); px(p, P.rimD, 0, oy + H * T + 2, W * T + 4, 3); px(p, P.edgeL, 1, oy - 1, W * T + 2, 1);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ry = H - 1 - y, X = ox + x * T, Y = oy + ry * T, i = y * W + x, k = L.t[h][i];
      px(p, (x + y) & 1 ? P.floorB : P.floorA, X, Y, T, T); px(p, P.edgeL, X, Y, T, 1); px(p, P.edgeL, X, Y, 1, T); px(p, P.edgeD, X, Y + T - 1, T, 1); px(p, P.edgeD, X + T - 1, Y, 1, T);
      if (k === Engine.PLATE) { px(p, P.line, X + 3, Y + 3, 10, 10); px(p, P.plate, X + 4, Y + 4, 8, 8); px(p, P.plateD, X + 4, Y + 11, 8, 1); px(p, P.plateD, X + 11, Y + 4, 1, 8); px(p, '#FFF3B0', X + 5, Y + 5, 2, 1); px(p, P.line, X + 7, Y + 7, 2, 2); }
      else if (k === Engine.EXIT) { const ring = ['....XXXX....', '..XX....XX..', '.X........X.', '.X..iiii..X.', 'X..iiiiii..X', 'X..iiiiii..X', 'X..iiiiii..X', 'X..iiiiii..X', '.X..iiii..X.', '.X........X.', '..XX....XX..', '....XXXX....'];
        ring.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === 'X' && (r + c) % 3 !== 0) px(p, P.exit, X + 2 + c, Y + 2 + r); else if (ch === 'i') px(p, P.exitIn, X + 2 + c, Y + 2 + r); })); }
      else if (k === Engine.DOOR && G.open) { for (const d of [3, 7, 11]) px(p, P.plateD, X + d, Y + 7, 2, 2); }
      else if (k === Engine.SAMPLE) { px(p, P.edgeD, X + 3, Y + 12, 10, 2); }
    }
    for (let y = H - 1; y >= 0; y--) {
      const ry = H - 1 - y, Y = oy + ry * T;
      for (let x = 0; x < W; x++) { const X = ox + x * T, i = y * W + x, k = L.t[h][i];
        if (k === Engine.WALL) { px(p, P.line, X, Y - 4, T, T + 4); px(p, P.wall, X + 1, Y - 3, T - 2, T - 6); px(p, P.wallL, X + 1, Y - 3, T - 2, 1); px(p, P.wallL, X + 1, Y - 3, 1, T - 6); px(p, P.wallF, X + 1, Y + T - 8, T - 2, 7);
          const r = rng(cellSeed(h, x, y)); for (let n = 0; n < 3; n++) px(p, n ? P.wallL : P.moss, X + 3 + Math.floor(r() * 10), Y - 1 + Math.floor(r() * 7), 2, 1); px(p, P.line, X + 5, Y + T - 6, 1, 3); px(p, P.line, X + 11, Y + T - 4, 1, 3); }
        else if (k === Engine.SAMPLE) sprite(p, P, L.c[h][i] === STONE ? 'rock' : 'orb', X, Y - 2);
        else if (k === Engine.DOOR && !G.open) { px(p, P.line, X + 1, Y + 1, 14, 14); px(p, P.plateD, X + 2, Y + 2, 12, 12); for (const d of [2, 6, 10]) { px(p, P.plate, X + d + 1, Y + 2, 2, 12); px(p, '#FFF3B0', X + d + 1, Y + 2, 1, 4); } px(p, P.line, X + 2, Y + 5, 12, 1); px(p, P.line, X + 2, Y + 11, 12, 1); }
      }
      for (const cr of G.cre) if (cr.h === h && cr.y === y) sprite(p, P, cr.f === BLOB ? 'blob' : cr.f === STONE ? 'stone' : 'ball', ox + cr.x * T, Y - 3);
      for (let x = 0; x < W; x++) if (L.t[h][y * W + x] === Engine.GAP) { const X = ox + x * T;   // 矮洞：两根石柱加一道横梁，中间留黑
        px(p, P.line, X, Y - 2, T, 8); px(p, P.wall, X + 1, Y - 1, T - 2, 5); px(p, P.wallL, X + 1, Y - 1, T - 2, 1); px(p, P.wallF, X + 1, Y + 4, T - 2, 1);
        px(p, P.line, X, Y + 6, 4, 10); px(p, P.wallF, X + 1, Y + 6, 2, 9); px(p, P.line, X + 12, Y + 6, 4, 10); px(p, P.wallF, X + 13, Y + 6, 2, 9); }
    }
    return { cv, ox, oy };
  }
  const DIG = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111' };
  function digits(p, col, str, x, y) { [...str].forEach((d, i) => [...DIG[d]].forEach((b, k) => { if (b === '1') px(p, col, x + i * 4 + (k % 3), y + ((k / 3) | 0)); })); }
  function button(p, x, y, w, h, face, line, sh) { px(p, sh, x, y + 2, w, h); px(p, line, x, y, w, h); px(p, face, x + 1, y + 1, w - 2, h - 2); }

  ART.styles.pixel = {
    name: '像素',
    scene(ctx, G) {
      const vw = Math.ceil(G.VW / SC), vh = Math.ceil(G.VH / SC), off = document.createElement('canvas'); off.width = vw; off.height = vh;
      const p = off.getContext('2d'), my = Math.round(G.my / SC), L = G.L, W = L.W, H = L.H, bx = Math.floor((vw - W * T - 4) / 2);
      // 背景：上面是草地，下面是水
      px(p, PAL[0].bg, 0, 0, vw, my); px(p, PAL[1].bg, 0, my, vw, vh - my);
      const r = rng(77);
      for (let n = 0; n < 46; n++) { const x = Math.floor(r() * vw), y = Math.floor(r() * (my - 4)), k = r(); if (k < 0.75) { px(p, PAL[0].tuft, x, y, 1, 2); px(p, PAL[0].tuft, x + 2, y + 1, 1, 1); } else { px(p, PAL[0].flower, x, y, 1, 1); px(p, '#F2C230', x + 1, y, 1, 1); px(p, PAL[0].flower, x + 1, y + 1, 1, 1); } }
      for (let n = 0; n < 40; n++) { const x = Math.floor(r() * vw), y = my + 5 + Math.floor(r() * (vh - my - 6)); px(p, PAL[1].tuft, x, y, 3 + Math.floor(r() * 5), 1); }
      // 水岸
      px(p, '#8A7A52', 0, my - 2, vw, 2); px(p, '#FFFFFF', 0, my, vw, 1); px(p, '#6FA3D0', 0, my + 1, vw, 1); for (let x = 0; x < vw; x += 5) px(p, '#FFFFFF', x + ((x / 5) % 2), my + 3, 2, 1);
      // 上半场正着贴
      const a = drawHalf(G, 0); p.drawImage(a.cv, bx, my - 4 - a.cv.height + 2);
      // 下半场：正着画好，再上下翻转、逐行错位贴上去
      const b = drawHalf(G, 1), y0 = my + 3;
      for (let row = 0; row < b.cv.height; row++) { const dx = G.view === 'scene' ? Math.round(Math.sin(row * 0.55 + G.t * 2) * 0.8) : 0; p.drawImage(b.cv, 0, b.cv.height - 1 - row, b.cv.width, 1, bx + dx, y0 + row, b.cv.width, 1); }
      // 隔镜交换的光柱
      if (G.beam) { const X = bx + 2 + G.beam.x * T + 7; for (let y = my - 6; y < my + 8; y++) if ((y + 1) % 3) px(p, '#FFFFFF', X, y, 2, 1); px(p, '#FFFFFF', X - 1, my - 1, 4, 2); }
      if (G.view === 'scene') {   // 界面
        button(p, 3, 3, 26, 13, '#FFFFFF', PAL[0].line, '#9DB58C'); for (const [dx, dy] of [[0, 0], [4, 0], [0, 4], [4, 4]]) px(p, PAL[0].line, 6 + dx, 6 + dy, 3, 3); digits(p, PAL[0].line, '07', 16, 7);
        button(p, vw - 17, 3, 14, 13, '#FFFFFF', PAL[0].line, '#9DB58C'); for (const [dx, dy, w, hh] of [[1, 0, 3, 1], [0, 1, 1, 1], [4, 1, 1, 2], [3, 3, 1, 1], [2, 4, 1, 1], [2, 6, 1, 1]]) px(p, PAL[0].line, vw - 13 + dx * 1, 6 + dy, w, hh);
        button(p, 3, vh - 18, 14, 13, '#2E6298', '#BFD6F2', '#0E2443'); px(p, '#BFD6F2', 6, vh - 12, 7, 1); px(p, '#BFD6F2', 7, vh - 13, 1, 3); px(p, '#BFD6F2', 8, vh - 14, 1, 5);
        button(p, vw - 25, vh - 26, 22, 21, '#2E6298', '#BFD6F2', '#0E2443'); sprite(p, PAL[1], 'blob', vw - 22, vh - 24);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(off, 0, 0, vw * SC * G.dpr, vh * SC * G.dpr);
    },
  };
})();
