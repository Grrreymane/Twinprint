// 双生拟态 · 画面、操作、声音
(() => {
  'use strict';
  const E = Engine, { BLOB, STONE, BALL, BIRD, REV } = E;
  const $ = id => document.getElementById(id);
  const cv = $('cv'), ctx = cv.getContext('2d');
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = t => 1 - (1 - t) * (1 - t), easeIO = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
  const backOut = t => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;   /* 系统要求减少动效：只关掉装饰性的（呼吸、提示的跳动、过关的欢呼），走路和拟态照常播 */

  // ---------- 存档 ----------
  const SAVE_KEY = 'twin-mimic-v1';
  let save = { v: 3, best: {}, cur: 0, mute: false };
  try { const j = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (j && typeof j === 'object') save = Object.assign(save, j); if (save.v !== 3) { save.v = 3; save.cur = 0; } /* 关卡顺序变过：从第 1 关开始，按关卡 id 记的成绩保留 */ } catch (e) { /* 没有存档也能玩 */ }
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* 忽略 */ } };
  if (save.taught === undefined) save.taught = Object.keys(save.best).some(id => id !== 'w1' && id !== 'm2' && id !== 'm2b');   // taught：按过拟态键、真的变过一次。老玩家算学过

  // ---------- 状态 ----------
  let li = 0, L = null, S = null, hist = [], moves = '', steps = 0, won = false, dead = false;
  let mode = 'title';                      // title / play / levels
  const setMode = m => { mode = m; document.body.dataset.mode = m; };
  let anim = null, queue = [], lastInput = 0, now = 0;
  const vis = [{ blinkAt: 2 }, { blinkAt: 3.1 }];
  let land = [{ t: -9, ball: false }, { t: -9, ball: false }], ground = null, badge = null;   // 上一次落地的时刻；不会变的那层画面
  let doorVis = [0, 0, 0, 0], links = [null, null], hint = null, winAt = -1;
  let groundM = 0, puffs = [];   /* 底图是按哪个掩码画的（哪些地砖已经塌了）；正在溅的墨点 */
  let VW = 0, VH = 0, DPR = 1; const geo = { c: 48, bx: 0, my: 0, gap: 0 };

  function load(i, keepTitle) {
    li = clamp(i, 0, LEVELS.length - 1); L = E.parse(LEVELS[li]); S = E.initial(L);
    hist = []; moves = ''; steps = 0; won = false; dead = false; anim = null; queue = []; hint = null; winAt = -1; land = [{ t: -9, ball: false }, { t: -9, ball: false }];
    $('mimic').classList.remove('hinted'); doorVis = [0, 0, 0, 0]; groundM = 0; puffs = [];
    save.cur = li; persist(); layout(); afterState(); hud();
    $('win').classList.remove('show'); lastInput = now;
    if (!keepTitle && mode !== 'title') setMode('play');
  }

  // ---------- 排版 ----------
  function layout() {
    VW = innerWidth; VH = innerHeight; DPR = Math.min(window.devicePixelRatio || 1, 2.5);
    cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
    const land = VW > VH * 1.15;
    const mx = land ? Math.min(180, VW * 0.19) : 12, mt = land ? 16 : 74, mb = land ? 16 : 122;
    const W = L ? L.W : 6, H = L ? L.H : 3, gapCells = 0.62;
    const c = Math.floor(Math.min((VW - 2 * mx) / (W + 0.5), (VH - mt - mb) / (2 * H + gapCells + 1.1), 96));
    geo.c = c; geo.bx = Math.round((VW - W * c) / 2); geo.my = Math.round(mt + (VH - mt - mb) / 2); geo.gap = Math.round(c * gapCells / 2);
    const st = document.documentElement.style; st.setProperty('--my', geo.my + 'px');
    // 拟态键跟着棋盘：竖屏在正下方居中；横屏和电脑在棋盘右边，压在镜面那条线上
    st.setProperty('--kx', (land ? Math.min(VW - 58, geo.bx + W * c + c * 0.1 + 72) : VW / 2) + 'px'); st.setProperty('--ky', (land ? geo.my : VH - 66) + 'px'); document.body.classList.toggle('land', land);
    if (L) ground = RISO.ground(view(), ground);
  }
  addEventListener('resize', layout);

  // ---------- 声音 ----------
  const AU = (() => {
    let ac = null, out = null, idx = 7;
    const SEMI = []; for (let o = 0; o < 3; o++) for (const d of [0, 2, 4, 7, 9]) SEMI.push(o * 12 + d);   // C 宫五声，三个八度
    const fq = i => 130.81 * Math.pow(2, SEMI[clamp(i, 0, SEMI.length - 1)] / 12);
    function init() { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = save.mute ? 0 : 0.55; out.connect(ac.destination); } catch (e) { ac = null; } }
    function tone(f, at, dur, vol, type, f2) {
      if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
    }
    function thud(at, vol, f) {
      if (!ac) return; const t = ac.currentTime + at, n = Math.floor(ac.sampleRate * 0.09), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.5);
      const s = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; lp.type = 'lowpass'; lp.frequency.value = f || 500; g.gain.value = vol;
      s.connect(lp); lp.connect(g); g.connect(out); s.start(t);
    }
    // —— 背景音乐（v0.12）：贝多芬第七交响曲第二乐章（小快板），大提琴家 John Michel 的录音（用户提供，来自 Wikimedia Commons，CC 授权，标题页署名），
    // 处理成 music/jm-allegretto.mp3，和页面放在一起。一直循环，换关不断。（v0.11 用的是按公有领域乐谱合成的版本。）
    // 用 <audio> 边下边放（整段解码成音频缓冲要占一百多兆内存，手机吃不消），再接进 Web Audio 控制音量（iOS 不让直接改 audio.volume）。
    const M = (() => {
      let el = null, gain = null, on = false;
      // 单文件版（build.js --single）把音乐内嵌成 base64：第一次放的时候才解码成 Blob。双击本地打开时，
      // 旁边的 music/ 文件对 Web Audio 来说算“跨域”，接进音量控制后会没声音；同一页面生成的 Blob 不算跨域，所以能放。
      function musicURL() {
        const b64 = window.__MUSIC_B64;
        if (!b64) return 'music/jm-allegretto.mp3';
        try { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); window.__MUSIC_B64 = null; return URL.createObjectURL(new Blob([u], { type: 'audio/mpeg' })); }
        catch (e) { return 'music/jm-allegretto.mp3'; }
      }
      function make() {
        if (el) return;
        el = new Audio(musicURL()); el.loop = true; el.preload = 'auto';
        el.addEventListener('error', () => { on = false; });   /* 文件拿不到（比如本地直接打开）就安静地不放 */
        try { const src = ac.createMediaElementSource(el); gain = ac.createGain(); gain.gain.value = 0.6; src.connect(gain); gain.connect(out); } catch (e) { el.volume = 0.6; }
      }
      return {
        start() { if (on || !ac || save.mute) return; make(); on = true; const p = el.play(); if (p && p.catch) p.catch(() => { on = false; }); },
        stop() { if (!el) return; on = false; el.pause(); },
        hide(h) { if (!el) return; if (h) el.pause(); else if (on) { const p = el.play(); if (p && p.catch) p.catch(() => {}); } },
      };
    })();
    document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume(); M.hide(document.hidden); });
    let NB = null;   /* 一秒的白噪声，各种沙沙声共用 */
    function hiss(at, dur, vol, type, f0, f1, q) {
      if (!ac) return; if (!NB) { NB = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const t = ac.currentTime + at, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = NB; s.loop = true; fl.type = type; fl.Q.value = q || 1; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.012, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
      s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
    }
    function knock(at, vol, f) {   /* 闷闷的一声：低频正弦往下掉一点 */
      if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.12);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0006, t + 0.16);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.18);
    }
    function stamp(at, vol, lo) { knock(at, vol, 110 * lo); hiss(at, 0.06, vol * 0.5, 'lowpass', 900 * lo, 300 * lo, 0.8); hiss(at + 0.01, 0.03, vol * 0.25, 'highpass', 3000, 2500, 0.7); }   // 印章：木柄一压、纸一响
    function bell(semis, at, vol, len) {   /* 小铃：A4 为 0，只用 A 和 E */
      if (!ac) return;
      semis.forEach((n, i) => { const f = 440 * Math.pow(2, n / 12), t = ac.currentTime + at + i * 0.11;
        [[1, 1], [2.76, 0.25]].forEach(([m, v]) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f * m;
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, t + len * (m > 1 ? 0.4 : 1)); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.05); }); });
    }
    return {
      init() { init(); if (ac && !save.mute) M.start(); },
      setMute(m) { if (out) out.gain.value = m ? 0 : 0.55; if (m) M.stop(); else M.start(); },
      // 音效（v0.12）：背景换成贝多芬（A 小调 / A 大调的管弦乐）以后，原来按 C 宫五声配的电子音和音乐打架，
      // 所以动作音效都改成几乎不带音高的纸、毡、木头的声响，配什么和弦都不冲突；只有过关的铃声带音高，只用 A 和 E（A 小调和 A 大调共有）。
      // 倒影的那一声总是晚一点、低一点、轻一点，像镜子里的回声。
      step(a, ev, f) {
        if (!ac) return; f = f || [0, 0];
        ev.forEach((e, h) => {
          const at = h ? 0.03 : 0, k = h ? 0.7 : 1, lo = h ? 0.72 : 1;   // 倒影：晚 30 毫秒、轻三成、低一些
          if (e.k === 'move') {
            if (f[h] === BALL) { hiss(at, 0.1 + 0.06 * e.n, 0.24 * k, 'lowpass', 420 * lo, 260 * lo, 0.7); knock(at + 0.08 + 0.06 * e.n, 0.1 * k, 150 * lo); }   // 滚：一串低低的沙沙声，停下时轻轻一磕
            else if (f[h] === BIRD) { hiss(at, 0.05, 0.11 * k, 'bandpass', 1700 * lo, 1300 * lo, 1.2); hiss(at + 0.09, 0.05, 0.09 * k, 'bandpass', 1600 * lo, 1200 * lo, 1.2); }   // 飞：两下扑翅
            else if (e.n > 1) hiss(at, 0.16 + 0.07 * e.n, 0.15 * k, 'bandpass', 1800 * lo, 600 * lo, 0.9);   // 打滑：一道长的擦纸声
            else { hiss(at, 0.045, 0.15 * k, 'bandpass', 1150 * lo, 900 * lo, 1.4); hiss(at + 0.15, 0.04, 0.11 * k, 'bandpass', 950 * lo, 750 * lo, 1.4); }   // 蠕动：前脚、后脚两下软软的啪嗒
          }
          if (e.k === 'bump') knock(at, 0.12 * k, 120 * lo);
          if (e.k === 'stone') knock(at, 0.1 * k, 90 * lo);
          if (e.slam) { knock(at + 0.05, 0.2, 140); hiss(at + 0.05, 0.03, 0.12, 'bandpass', 2200, 1800, 4); }   // 门当面关上：木头一声
        });
      },
      morph(ev) {
        if (!ac) return; let any = false;
        ev.forEach((e, h) => {
          if (e.k !== 'morph') return; any = true; const lo = h ? 0.75 : 1, k = h ? 0.75 : 1;
          if (e.near.via === 'twin') { stamp(0.26 + h * 0.025, 0.2 * k, lo); return; }
          if (e.to === BLOB) { hiss(h * 0.03, 0.08, 0.06 * k, 'bandpass', 900 * lo, 1400 * lo, 1.5); knock(0.1 + h * 0.03, 0.06 * k, 160 * lo); return; }   // 变回原形：抖一抖，轻轻一弹
          stamp(0.22 + h * 0.03, 0.22 * k, lo);   // 盖印：样本落下压扁的那一刻，印章“咚”一下
        });
        if (ev.some(e => e.k === 'morph' && e.near.via === 'twin')) bell([0, 7], 0.3, 0.035, 2);   // 隔镜交换：叠印那一下，很轻的 A、E 两声
        if (!any) knock(0, 0.05, 220);
      },
      door(open) { hiss(0.04, 0.16, 0.07, 'bandpass', open ? 500 : 900, open ? 900 : 500, 2); knock(open ? 0.18 : 0.16, 0.09, open ? 170 : 130); },   // 木桩升降：一阵摩擦加一声落定
      undo() { hiss(0, 0.12, 0.035, 'highpass', 600, 2400, 0.8); },   // 倒带似的往上一抽
      win() { if (!ac) return; bell([0, 7, 12, 19], 0, 0.045, 1); bell([-12, -5, 0], 0.06, 0.028, 1.5); },   // 过关：A、E、A、E 往上的铃声，倒影低一个八度回一声
      reset() { idx = 7; },
    };
  })();

  // ---------- 规则接线 ----------
  function act(a) {
    if (mode !== 'play' || won) return;
    if (anim) { if (queue.length < 2) queue.push(a); return; }
    lastInput = now; hint = null; $('mimic').classList.remove('hinted');
    const r = E.step(L, S, a);
    let dur = 0.14, twin = false;
    if (a === 'M') {   // 盖印和叠印比走一步慢一点；什么都没变就只是缩一下
      const morph = r.ev.some(e => e.k === 'morph'); twin = r.ev.some(e => e.k === 'morph' && e.near.via === 'twin');
      dur = twin ? 0.6 : morph ? 0.54 : 0.2; AU.morph(r.ev); if (!r.changed) nope('mimic');
    } else {
      r.ev.forEach((e, h) => { if (e.k === 'move') { e.dur = S.f[h] === BALL ? 0.1 + 0.06 * e.n : S.f[h] === BIRD ? 0.18 : e.n > 1 ? 0.16 + 0.07 * e.n : 0.3; dur = Math.max(dur, e.dur); } });   // 球滚、鸟飞、原形打滑、原形蠕动
      AU.step(a, r.ev, S.f);
    }
    const before = E.openMask(L, S);
    anim = { t0: now, dur, a, ev: r.ev, from: S, twin };
    if (!save.taught && r.ev.some(e => e.k === 'morph')) { save.taught = true; persist(); }
    if (r.changed) { hist.push({ s: S, steps }); S = r.s; steps++; moves += a; const after = E.openMask(L, S); if (after !== before) AU.door(after > before); }
    hud(); links = [null, null]; $('mimic').classList.remove('ready', 'teach');
  }
  function afterState() {
    // 这一步之后：哪只能拟态、是不是走进了死路
    const m = E.step(L, S, 'M'); let ready = false;
    for (let h = 0; h < 2; h++) { links[h] = m.ev[h].k === 'morph' ? m.ev[h].near : null; if (links[h]) ready = true; }
    $('mimic').classList.toggle('ready', ready && !won); $('mimic').classList.toggle('teach', ready && !won && !save.taught);
    dead = !won && E.solve(L, S, { limit: 80000 }).path === null;   /* 状态太多算不完时不下结论 */
    $('undo').classList.toggle('glow', dead);
  }
  function undo() {
    if (mode !== 'play' || anim) return;
    if (won) { won = false; $('win').classList.remove('show'); }
    const h = hist.pop(); if (!h) { nope('undo'); return; }
    S = h.s; steps = h.steps; moves = moves.slice(0, -1); AU.undo(); hint = null; $('mimic').classList.remove('hinted'); afterState(); hud(); lastInput = now;
  }
  function restart() { if (mode !== 'play') return; AU.reset(); load(li); }
  function showHint(auto) {
    if (mode !== 'play' || won || anim) return;
    const r = E.solve(L, S, { limit: 400000 });
    if (r.path === null) { if (!auto) nope('undo'); $('undo').classList.add('glow'); lastInput = now; return; }
    if (r.path === undefined) { lastInput = now; return; }
    hint = { a: r.path[0], t0: now }; lastInput = now;
    if (hint.a === 'M') $('mimic').classList.add('hinted');
  }
  function nope(id) { const b = $(id); b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); }
  function finish() {
    won = true; winAt = now; AU.win();
    const id = LEVELS[li].id, par = PARS[id];
    if (!save.best[id] || steps < save.best[id]) save.best[id] = steps;
    persist();
    $('winSteps').firstChild.nodeValue = steps; $('winPar').textContent = '最少 ' + par + ' 步';
    $('winStar').classList.toggle('on', steps <= par);
    setTimeout(() => { if (won) $('win').classList.add('show'); }, reduce ? 50 : 650);
    $('mimic').classList.remove('ready', 'teach'); $('undo').classList.remove('glow');
  }
  function next() { if (li + 1 < LEVELS.length) { AU.reset(); load(li + 1); } else openLevels(); }

  // ---------- 界面 ----------
  function hud() { $('levelNo').textContent = String(li + 1).padStart(2, '0'); $('steps').textContent = steps; }
  function buildLevels() {
    const rows = [$('rowsUp'), $('rowsDown')]; rows.forEach(r => r.textContent = '');
    $('levels').classList.toggle('many', LEVELS.length > 40);   // 关卡多了，选关页的格子缩小一点
    const cut = Math.ceil(LEVELS.length / 2);
    LEVELS.forEach((d, i) => {
      const b = document.createElement('button'); b.className = 'chip'; b.textContent = i + 1; b.dataset.i = i;
      const best = save.best[d.id];
      if (best) b.classList.add('done'); if (best && best <= PARS[d.id]) b.classList.add('best'); if (i === li) b.classList.add('cur');
      b.setAttribute('aria-label', '第 ' + (i + 1) + ' 关' + (best ? '，已过，' + best + ' 步' : ''));
      b.insertAdjacentHTML('beforeend', '<svg class="star" viewBox="0 0 24 24"><path d="M12 2.500l2.900 6 6.600.9-4.800 4.600 1.200 6.500L12 17.400 6.100 20.500l1.200-6.500L2.500 9.400l6.600-.9z"/></svg>');
      b.addEventListener('click', () => { AU.init(); AU.reset(); b.blur(); setMode('play'); $('levels').classList.remove('show'); load(i); });
      rows[i < cut ? 0 : 1].appendChild(b);
    });
  }
  function openLevels() { if (mode === 'title') return; setMode('levels'); buildLevels(); $('levels').classList.add('show'); $('win').classList.remove('show'); }
  function closeLevels() { setMode('play'); $('levels').classList.remove('show'); if (won) $('win').classList.add('show'); }
  function startGame() { if (mode !== 'title') return; AU.init(); setMode('play'); $('title').classList.remove('show'); lastInput = now; }
  function toggleMute() { save.mute = !save.mute; persist(); AU.init(); AU.setMute(save.mute); muteIcon(); }
  function muteIcon() { $('sndOn').style.display = save.mute ? 'none' : ''; $('sndOff').style.display = save.mute ? '' : 'none'; }

  const tap = (id, fn) => $(id).addEventListener('click', e => { e.stopPropagation(); AU.init(); if (e.detail > 0) e.currentTarget.blur(); fn(); });
  tap('mimic', () => act('M')); tap('undo', undo); tap('restart', restart); tap('hint', showHint); tap('sound', toggleMute);
  tap('levelBtn', openLevels); tap('closeLevels', closeLevels); tap('next', next); tap('again', () => load(li));
  $('title').addEventListener('pointerdown', startGame);

  const KEYS = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'A', ArrowDown: 'T', a: 'L', d: 'R', w: 'A', s: 'T' };
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    document.body.classList.add('kbd'); AU.init();
    if (mode === 'title') { if (k !== 'Tab' && k !== 'Shift') { startGame(); e.preventDefault(); } return; }
    if (mode === 'levels') { if (k === 'Escape' || k === 'l') { closeLevels(); e.preventDefault(); } return; }
    if (KEYS[k]) { act(KEYS[k]); e.preventDefault(); }
    else if (k === ' ' || k === 'Enter' || k === 'e') {
      const fe = document.activeElement;
      if (k !== 'e' && fe && fe.tagName === 'BUTTON' && fe.offsetParent !== null) return;   // 焦点在看得见的按钮上：让按钮自己响应
      won ? next() : act('M'); e.preventDefault();
    }
    else if (k === 'z' || k === 'u' || k === 'Backspace') { undo(); e.preventDefault(); }
    else if (k === 'r') restart();
    else if (k === 'h') showHint();
    else if (k === 'm') toggleMute();
    else if (k === 'Escape' || k === 'l') openLevels();
  });

  // 滑动：手指每滑过大半格走一步，可以按住一路滑
  let drag = null;
  cv.addEventListener('pointerdown', e => { AU.init(); if (mode !== 'play') return; drag = { x: e.clientX, y: e.clientY, id: e.pointerId, stepped: false }; try { cv.setPointerCapture(e.pointerId); } catch (err) { /* 忽略 */ } });
  cv.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, th = Math.max(22, geo.c * 0.62);
    if (Math.abs(dx) < th && Math.abs(dy) < th) return;
    act(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy < 0 ? 'A' : 'T'));
    drag.x = e.clientX; drag.y = e.clientY; drag.stepped = true;
  });
  const endDrag = e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (e.type === 'pointerup' && !drag.stepped && badge && Math.hypot(e.clientX - badge.x, e.clientY - badge.y) < badge.r * 1.8) act('M');   // 没滑动、点在小印上
    drag = null;
  };
  cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
  document.addEventListener('contextmenu', e => e.preventDefault());

  // ---------- 画 ----------
  // 画法都在 riso.js。这里只把“现在走到哪一步、走到一半没有”换算成这一帧两只的姿势。
  const SHAPE = RISO.SHAPE, SQ = 0.66, squash = k => [1 + 0.35 * k, 1 - SQ * k];
  const ph = (u, a, b) => clamp((u - a) / (b - a), 0, 1), ease = t => t * t * (3 - 2 * t);
  const spring = (v, amp, decay, freq) => amp * Math.exp(-decay * v) * Math.cos(v * TAU * freq) * (1 - v);   // 弹一下再收住
  function view() { return { ctx, VW, VH, DPR, c: geo.c, bx: geo.bx, my: geo.my, gap: geo.gap, L, m: groundM, word: LEVELS[li] ? LEVELS[li].word : 'MIMIC' }; }
  function landing(o, ld, l) {   /* 停下来以后。球：压一下晃两下。软的那只：上半身往前一冲再荡回来（竖着走就是一伸一缩） */
    if (reduce || ld < 0 || ld > 0.7) return;
    if (l.ball) { if (ld < 0.16) o.sq = squash(Math.sin(Math.PI * ld / 0.16) * 0.1); if (ld < 0.5) o.wob = 0.3 * Math.exp(-7 * ld) * Math.sin(ld * TAU * 3.2); return; }
    if (!l.soft) return;
    const d = Math.exp(-7 * ld), w = d * Math.sin(ld * TAU * 3), c = d * Math.cos(ld * TAU * 3);
    if (l.dx) { o.lean = -l.dx * (l.slide ? 0.45 * w : 0.42 * c); o.sq = [1 - 0.06 * w, 1 + 0.08 * w]; }
    else o.sq = [1 - 0.1 * l.dy * w, 1 + 0.17 * l.dy * w];
  }
  // 拟态的过程（u 是这一步走到几成）。
  // 从样本学 = 盖印：样本跳到头上压一下，主角弹起来就是它的形状，身体晃两下。
  // 隔镜交换 = 叠印：两只都压向镜面，弹起来形状互换。变回原形：自己抖两下，缩一下弹回去。
  function morphPose(P, e, u) {
    const o = P.o, from = SHAPE(e.from), to = SHAPE(e.to);
    P.shape = u < 0.47 ? from : to; o.blink = false;
    if (from === 'bird' || to === 'bird') o.hk = P.shape === to ? (to === 'bird' ? ph(u, 0.56, 0.85) : 0) : 1 - ph(u, 0.2, 0.36);   // 鸟被压下来，或者弹起来以后升上去
    if (e.near.via === 'twin') {
      const k = u < 0.22 ? -0.14 * Math.sin(Math.PI * ph(u, 0.03, 0.22)) : u < 0.56 ? ease(ph(u, 0.22, 0.38)) : 1 - backOut(ph(u, 0.56, 0.76));
      o.sq = squash(k); P.lift = 0.07 - (0.07 + geo.gap / geo.c - 0.12) * clamp(k, 0, 1);
      o.look = u < 0.24 ? [0, -0.03] : null; o.shut = u >= 0.26 && u < 0.62;
      if (u >= 0.56) o.wob = spring(ph(u, 0.56, 1), 0.45, 3.5, 2.4) * ph(u, 0.56, 0.62);
      return;
    }
    const k = u < 0.54 ? ease(ph(u, 0.30, 0.40)) : 1 - backOut(ph(u, 0.54, 0.74)); o.sq = squash(k); o.shut = u >= 0.29 && u < 0.6;
    if (u >= 0.54) o.wob = spring(ph(u, 0.54, 1), 0.45, 3.5, 2.4) * ph(u, 0.54, 0.6);
    if (u >= 0.39 && u < 0.72) P.splat = ph(u, 0.39, 0.72);
    if (e.to === BLOB) { if (u < 0.3) o.lean = Math.sin(u / 0.3 * TAU * 2) * 0.22; return; }
    o.look = u < 0.30 ? [e.near.dx * 0.022, e.near.dy * 0.028] : null;
    const top = RISO.TOPH[P.shape] * (1 - SQ * Math.max(0, k)), sx = P.x + e.near.dx, sy = P.y + e.near.dy; let a, z, sq = null;
    if (u < 0.30) { a = ease(ph(u, 0.04, 0.30)); z = RISO.TOPH[from] * a + 0.42 * Math.sin(Math.PI * a); if (u > 0.2) sq = [0.95, 1.07]; }   // 样本跳到头上
    else if (u < 0.54) { a = 1; z = top; const hit = ph(u, 0.40, 0.54); sq = u < 0.40 ? [0.95, 1.07] : [1 + 0.1 * (1 - hit), 1 - 0.13 * (1 - hit)]; }   // 压下去
    else { const b = ease(ph(u, 0.54, 0.82)); a = 1 - b; z = top * (1 - b) + 0.45 * Math.sin(Math.PI * b); }   // 被顶回原位
    P.hide = sy * L.W + sx; P.hop = e.used != null && u >= 0.54 ? null : { f: e.near.f, x: lerp(sx, P.x, a), y: lerp(sy, P.y, a), z, sq, once: e.used != null };   /* 有裂纹的样本盖完就碎了，不回原位 */
  }
  function pose(h) {
    const s = anim ? anim.from : S, W = L.W, v = vis[h];
    const P = { x: s.p[h] % W, y: (s.p[h] / W) | 0, shape: SHAPE(s.f[h]), lift: 0.07, o: {}, hop: null, hide: -1, line: null, splat: null }, o = P.o;
    const bt = now - v.blinkAt; if (bt > 0 && bt < 0.12) o.blink = true; if (bt > 0.12) v.blinkAt = now + 1.6 + Math.random() * 3.2;
    if (!reduce) { const br = Math.sin(now * 2.6 + h * 1.7) * 0.016; o.sq = [1 - br, 1 + br]; if (P.shape === 'bird') { o.z = 0.025 * Math.sin(now * 4 + h); o.flap = Math.sin(now * 12 + h) * 0.4; } }
    if (anim) {
      const e = anim.ev[h], T = now - anim.t0, u = clamp(T / anim.dur, 0, 1);
      if (e.k === 'move') {
        const m = clamp(T / e.dur, 0, 1);
        if (s.f[h] === BALL) {   // 球：一滚到底，整只跟着转
          const k = Math.pow(m, 1.3), turns = Math.max(1, Math.round(e.n / 1.7)); P.x += e.dx * e.n * k; P.y += e.dy * e.n * k; o.sq = null; o.blink = false;
          o.rot = -e.dx * TAU * turns * k; if (m > 0.05 && m < 1) P.line = { dx: e.dx, dy: e.dy, k: Math.sin(Math.PI * m) };
          if (m >= 1) landing(o, T - e.dur, { ball: true });
        } else if (s.f[h] === BIRD) {   // 鸟：平着飞过去，翅膀扇快一点
          const k = ease(m); P.x += e.dx * k; P.y += e.dy * k; o.lean = e.dx * 0.25 * Math.sin(Math.PI * m); o.flap = Math.sin(now * 30) * 0.55; o.look = [e.dx * 0.02, e.dy * 0.02];
        } else if (e.n > 1) {   // 原形踩上打滑的地砖：摊平了一路滑过去
          const k = 1 - Math.pow(1 - m, 1.6), j = Math.sin(Math.PI * Math.min(1, m * 1.15)); P.x += e.dx * e.n * k; P.y += e.dy * e.n * k; o.sq = e.dx ? [1 + 0.2 * j, 1 - 0.16 * j] : [1 - 0.12 * j, 1 + 0.18 * j]; o.lean = e.dx * 0.5 * j; o.look = [e.dx * 0.02, e.dy * 0.02];
          if (m > 0.05 && m < 0.9) P.line = { dx: e.dx, dy: e.dy, k: j }; if (m >= 1) landing(o, T - e.dur, { soft: true, dx: e.dx, dy: e.dy, slide: true });
        } else {   // 原形：蠕动着走。前脚先抬起来探出去、身体拉长压低；后脚再收上来，背上拱起一道从尾走到头的波
          const F = easeOut(ph(m, 0, 0.55)), R = ease(ph(m, 0.36, 1)), lead = F - R, pull = ph(m, 0.4, 1), arch = Math.sin(Math.PI * pull);
          if (e.dx) {
            P.x += e.dx * (F + R) / 2; o.sq = null;
            o.crawl = { d: e.dx, ext: 0.52 * lead, flat: 0.22 * lead, arch: 0.3 * arch, at: lerp(0.1, 0.62, pull), lf: 0.09 * Math.sin(Math.PI * ph(m, 0, 0.4)), lr: 0.09 * Math.sin(Math.PI * ph(m, 0.45, 0.95)) };
            o.lean = e.dx * (m < 0.5 ? 0.3 * Math.sin(Math.PI * m / 0.5) : -0.42 * ease(ph(m, 0.5, 1)));   /* 探出去时头留在后面，收上来时头往前冲 */
          } else {   /* 竖着走：往远处是头先探过去，往镜子是脚先伸过去，再把另一头收上来；顺带左右扭一下 */
            P.y += e.dy * (F + R) / 2 - 0.5 * lead * 0.27; o.crawl = { tall: 0.5 * lead, thin: 0.22 * lead };
            o.sq = [1 + 0.1 * arch, 1 - 0.1 * arch]; o.lean = 0.32 * Math.sin(TAU * m);
          }
          o.look = [e.dx * 0.02, e.dy * 0.02]; o.blink = false; if (m >= 1) landing(o, T - e.dur, { soft: true, dx: e.dx, dy: e.dy });
        }
        if (e.slam && m >= 1) { const w = Math.sin(clamp((T - e.dur) / 0.1, 0, 1) * Math.PI); P.x += e.dx * w * 0.1; P.y += e.dy * w * 0.1; }
      } else if (e.k === 'bump') { const w = Math.sin(u * Math.PI); P.x += e.dx * w * 0.12; P.y += e.dy * w * 0.12; o.look = [e.dx * 0.02, e.dy * 0.02]; if (P.shape === 'drop' || P.shape === 'rev') o.sq = e.dx ? [1 - 0.14 * w, 1 + 0.1 * w] : [1 + 0.1 * w, 1 - 0.12 * w]; }   // 走不动：探一下，软的那只在墙上挤扁一点
      else if (e.k === 'stone') { const w = Math.sin(u * Math.PI); o.sq = [1 + 0.05 * w, 1 - 0.05 * w]; }   // 石头：只是绷一下
      else if (e.k === 'morph') morphPose(P, e, u);
      else if (e.k === 'deny') o.lean = Math.sin(u * Math.PI * 4) * 0.3 * (1 - u);
      else if (anim.a === 'M') { const w = Math.sin(u * Math.PI); o.sq = [1 + 0.06 * w, 1 - 0.08 * w]; }
    } else {
      landing(o, now - land[h].t, land[h]);
      const lk = links[h]; if (lk && !won) o.look = lk.via === 'twin' ? [0, -0.03] : [lk.dx * 0.022, lk.dy * 0.028];   // 能学的时候看着它
      if (won && !reduce) { const tw = now - winAt; if (tw < 0.84) { const j = Math.abs(Math.sin(Math.PI * tw / 0.42)); o.z = 0.2 * j; o.sq = [1 - 0.06 * j, 1 + 0.09 * j]; } }
    }
    return P;
  }
  // 画面上现在该显示的掩码：地砖要等主角离开了才塌；靠有裂纹的样本变回原形时，样本在缩那一下的时候碎。
  function visMask() {
    if (!anim) return S.m | 0;
    let m = anim.from.m | 0; const T = now - anim.t0, u = clamp(T / anim.dur, 0, 1), W = L.W;
    anim.ev.forEach((e, h) => {
      if (e.brk) e.brk.forEach(i => { const k = Math.round((i - anim.from.p[h]) / (e.dy * W + e.dx)); if (T >= e.dur * (k + 0.7) / e.n) m |= 1 << (L.d[h][i] - 1); });
      if (e.used != null && (e.to !== BLOB || u >= 0.4)) m |= 1 << (L.d[h][e.used] - 1);
    });
    return m;
  }
  function syncGround() {
    const vm = visMask(); if (vm === groundM) return;
    const add = vm & ~groundM, W = L.W;
    if (anim && add) for (let h = 0; h < 2; h++) for (let i = 0; i < W * L.H; i++) { const b = L.d[h][i]; if (!b || !((add >> (b - 1)) & 1)) continue;
      if (L.t[h][i] === E.CRACK || anim.ev[h].to === BLOB) puffs.push({ h, x: i % W, y: (i / W) | 0, t0: now }); }
    groundM = vm; ground = RISO.ground(view(), ground);
  }
  // 这一帧要画的全部状态
  function scene() {
    syncGround(); puffs = puffs.filter(p => now - p.t0 < 0.36);
    const W = L.W, A = { ground, m: groundM, puffs: puffs.map(p => ({ h: p.h, x: p.x, y: p.y, u: (now - p.t0) / 0.36 })), cre: [], hop: [null, null], hide: [-1, -1], wig: [-1, -1], wigY: reduce ? 0 : Math.max(0, Math.sin(now * 9)), lines: [null, null], splat: [], blot: null, beam: null, burst: null, arrows: null };
    for (let h = 0; h < 2; h++) {
      const P = pose(h); A.cre.push(P); A.hop[h] = P.hop; A.hide[h] = P.hide;
      if (P.line) A.lines[h] = { x: P.x, y: P.y, dx: P.line.dx, dy: P.line.dy, k: P.line.k };
      if (P.splat != null) A.splat.push({ h, x: P.x, y: P.y, u: P.splat });
    }
    const Rn = L.rule ? [E.rules(L, S, 0), E.rules(L, S, 1)] : null; A.R = Rn;
    A.doorUp = (ch, h) => { const R = Rn && Rn[h]; if (R && R.has('DOOR', 'OPEN')) return 0; if (R && R.has('DOOR', 'STOP')) return 1; return 1 - doorVis[ch]; };
    if (L.rule) {   /* 词块：被推的那几块跟着主角一起挪；拼成句子的抬起来 */
      A.words = [0, 1].map(h => { const on = new Set(); Rn[h].list.forEach(r => r.slice(2).forEach(k => on.add(k)));
        const pu = {}; let u = 1; if (anim) { const e = anim.ev[h]; if (e && e.push) { u = ease(clamp((now - anim.t0) / (e.dur || anim.dur), 0, 1)); e.push.forEach(q => { pu[q.k] = q; }); } }
        return S.w[h].map((i, k) => { let x = i % W, y = (i / W) | 0; const q = pu[k]; if (q) { x = lerp(q.from % W, x, u); y = lerp((q.from / W) | 0, y, u); } return { x, y, w: L.wo[h][k], on: on.has(k) }; }); });
    }
    A.plateDown = (h, i) => S.p[h] === i && S.f[h] !== E.BIRD && !(anim && anim.from.p[h] !== i && now - anim.t0 < anim.dur * 0.7);
    A.onExit = [0, 1].map(h => E.winCell(L, S, h, S.p[h]) && S.p[h] === L.exit[h] && !(anim && anim.from.p[h] !== S.p[h] && now - anim.t0 < anim.dur * 0.8));
    if (anim && anim.twin) {   // 隔镜交换：镜面上红蓝叠成紫色
      const u = clamp((now - anim.t0) / anim.dur, 0, 1), x = S.p[0] % W;
      A.blot = { x, k: u < 0.56 ? ease(ph(u, 0.27, 0.40)) : 1 - ease(ph(u, 0.56, 0.72)) }; if (u < 0.24) A.beam = { x, k: 1 + 0.5 * Math.sin(Math.PI * ph(u, 0, 0.24)) };
    }
    // 不写字的提示：能学的样本一跳一跳；隔镜正对时镜面上有套准标记（拟态键外面那圈虚线在样式表里）
    if (!anim && !won) for (let h = 0; h < 2; h++) { const lk = links[h]; if (!lk) continue; if (lk.via === 'twin') A.beam = { x: S.p[h] % W, k: 1 }; else A.wig[h] = S.p[h] + lk.dy * W + lk.dx; }
    badge = null;
    if (!anim && !won && !save.taught) { const h = links[0] ? 0 : links[1] ? 1 : -1;   // 还没学过拟态：在能学的那只头顶上冒一颗小印
      if (h >= 0) { const c = geo.c, r = clamp(c * 0.3, 18, 30); badge = A.badge = { x: geo.bx + ((S.p[h] % W) + 0.5) * c, y: geo.my + (h ? 1 : -1) * (geo.gap + (((S.p[h] / W) | 0) + 1.3) * c), r, t: reduce ? 0 : now }; } }
    if (won && !reduce && now - winAt < 1) A.burst = now - winAt;
    if (hint && now - hint.t0 >= 2.4) { hint = null; $('mimic').classList.remove('hinted'); }
    if (hint && hint.a !== 'M' && !anim) A.arrows = { d: E.DIRS[hint.a], s: reduce ? 1 : 1 + 0.12 * Math.sin(now * 6) };
    return A;
  }
  let titleC = 0;
  function draw() {
    if (mode === 'title') { const c = RISO.title(view(), now, reduce); if (c !== titleC) { titleC = c; document.documentElement.style.setProperty('--tc', c + 'px'); } return; }
    RISO.frame(view(), scene());
  }

  function frame(ts) {
    requestAnimationFrame(frame); const dt = Math.min(0.1, ts / 1000 - now); now = ts / 1000;
    if (anim && queue.length) anim.t0 -= dt * 0.8;   // 后面还有指令在等：这一步放快
    if (anim && now - anim.t0 >= anim.dur + (anim.ev.some(e => e.slam) ? 0.1 : 0)) {
      anim.ev.forEach((e, h) => { if (e.k === 'move') land[h] = { t: anim.t0 + e.dur, ball: anim.from.f[h] === BALL, soft: anim.from.f[h] === BLOB || anim.from.f[h] === REV, dx: e.dx, dy: e.dy, slide: e.n > 1 }; });
      anim = null; afterState();
      if (E.isWin(L, S)) { queue = []; finish(); }
      else if (queue.length) act(queue.shift());
    }
    if (mode === 'play' && !won && !anim && !hint && li < 4 && !save.best[LEVELS[li].id] && now - lastInput > ((li === 0 && steps === 0) || badge ? 2.5 : 6)) showHint(true);
    const open = E.openMask(L, S);
    for (let k = 0; k < 4; k++) { const tg = (open >> k) & 1; doorVis[k] = lerp(doorVis[k], tg, 0.3); }
    draw();
  }

  // ---------- 启动（在 Claude 里换版本时保住进度）----------
  function start(data) {
    load(data && Number.isInteger(data.li) ? data.li : clamp(save.cur | 0, 0, LEVELS.length - 1), true);
    if (data && typeof data.moves === 'string') { for (const a of data.moves) { const r = E.step(L, S, a); if (r.changed) { hist.push({ s: S, steps }); S = r.s; steps++; moves += a; } } afterState(); hud(); if (data.playing) { setMode('play'); $('title').classList.remove('show'); } }
    setMode(mode); muteIcon(); if (matchMedia('(hover: hover) and (pointer: fine)').matches) document.body.classList.add('kbd');
    requestAnimationFrame(frame);
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ li, moves, playing: mode !== 'title' }));
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});

  /*__DEBUG__*/
})();
