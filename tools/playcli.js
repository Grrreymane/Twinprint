#!/usr/bin/env node
// 文字版试玩：给子代理当玩家用。只能看棋盘、按键，看不到解法。
//   node tools/playcli.js <玩家名> start <关号>     开始第几关（从 1 数）
//   node tools/playcli.js <玩家名> <按键>           L 左  R 右  U 上  D 下  M 拟态  Z 撤销  X 重来  H 提示（会记下来）
//                                                   可以连写，比如 RRUM
//   node tools/playcli.js <玩家名> show             再看一眼现在的棋盘
// 每一下按键都记在 playtest/<玩家名>/log.jsonl，每关的统计在 playtest/<玩家名>/summary.json。
const fs = require('fs'), path = require('path');
const E = require('../src/engine.js'), LV = require('../src/levels.js');
const [who, cmd, arg] = process.argv.slice(2);
if (!who || !cmd) { console.log('用法：node tools/playcli.js <玩家名> start <关号> | <按键> | show'); process.exit(1); }
const dir = path.join(__dirname, '..', 'playtest', who); fs.mkdirSync(dir, { recursive: true });
const SF = path.join(dir, 'state.json'), LOG = path.join(dir, 'log.jsonl'), SUM = path.join(dir, 'summary.json');
const load = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
const sum = load(SUM, {});
const FORM = ['原形', '石头', '球', '鸟', '翻面的自己'], FCH = [' ', 's', 'o', 'v', 'r'];
const KEY = { L: 'L', R: 'R', U: 'A', D: 'T', M: 'M' }, KNAME = { L: '左', R: '右', A: '上', T: '下', M: '拟态' };
const log = o => fs.appendFileSync(LOG, JSON.stringify(Object.assign({ t: Date.now() }, o)) + '\n');

function tileName(L, s, h, i) {
  const t = E.tileAt(L, s.m | 0, h, i), c = L.c[h][i];
  if (t === E.EXIT) return '出口'; if (t === E.PLATE) return '压板 ' + 'ab'[c]; if (t === E.DOOR) return '门 ' + 'AB'[c];
  if (t === E.CRACK) return '有裂纹的地砖'; if (t === E.PIT) return '墨池'; if (t === E.GAP) return '矮洞'; return '地板';
}
function cell(L, s, h, i, open) {
  if (s.p[h] === i) return '@' + FCH[s.f[h]];
  const t = E.tileAt(L, s.m | 0, h, i), c = L.c[h][i];
  switch (t) {
    case E.FLOOR: return '. '; case E.WALL: return '##'; case E.PIT: return '~~'; case E.GAP: return 'nn'; case E.CRACK: return 'x ';
    case E.EXIT: return 'E '; case E.VOID: return '  ';
    case E.PLATE: return 'ab'[c] + '_';
    case E.DOOR: return 'AB'[c] + (open & (1 << c) ? ' ' : '|');
    case E.SAMPLE: return FCH[c] + (L.d[h][i] ? '*' : ' ');
    default: return '? ';
  }
}
function board(L, s) {
  const W = L.W, H = L.H, open = E.openMask(L, s), out = [];
  out.push('      ' + Array.from({ length: W }, (_, x) => String(x + 1).padEnd(3)).join(''));
  for (let r = 0; r < H; r++) { const y = H - 1 - r; out.push(`上${H - r}    ` + Array.from({ length: W }, (_, x) => cell(L, s, 0, y * W + x, open).padEnd(3)).join('')); }
  out.push('      ' + '═'.repeat(W * 3 - 1) + '  ← 镜子');
  for (let r = 0; r < H; r++) { const y = r; out.push(`下${r + 1}    ` + Array.from({ length: W }, (_, x) => cell(L, s, 1, y * W + x, open).padEnd(3)).join('')); }
  return out.join('\n');
}
function status(L, s, st) {
  const out = [];
  out.push(`真身（上半，红）：${FORM[s.f[0]]}，站在${tileName(L, s, 0, s.p[0])}上`);
  out.push(`倒影（下半，蓝）：${FORM[s.f[1]]}，站在${tileName(L, s, 1, s.p[1])}上`);
  const cues = [];
  if (E.step(L, s, 'M').changed) cues.push('拟态键外面有一圈虚线在转（现在按拟态会有变化）');
  if (E.step(L, s, 'M').ev.some(e => e && e.k === 'morph' && e.near && e.near.via === 'twin')) cues.push('两只正隔着镜子相对（镜面上出现套准标记）');   // 和游戏里一样：只有按拟态真的会对换时才出现
  if (!st.won && E.solve(L, s, { limit: 300000 }).path == null) cues.push('撤销键外面一圈红色在闪');
  if (cues.length) out.push('画面上：' + cues.join('；'));
  out.push(`第 ${st.li + 1}/${LV.length} 关  已走 ${st.steps} 步`);
  return out.join('\n');
}
function events(L, s0, r) {
  const who = ['真身', '倒影'], out = [];
  r.ev.forEach((e, h) => {
    if (!e) return;
    if (e.k === 'morph') { const via = e.near.via === 'twin' ? '（隔着镜子和对面叠印）' : e.to === 0 ? '（变回来）' : '（盖印）'; out.push(`${who[h]}：${FORM[e.from]} → ${FORM[e.to]}${via}${e.used != null ? '，那个样本碎了' : ''}`); }
    else if (e.k === 'deny') out.push(`${who[h]}抖了一下，没变成`);
    else if (e.k === 'stone') out.push(`${who[h]}是石头，绷了一下没动`);
    else if (e.k === 'bump') out.push(`${who[h]}撞了一下，没动`);
    if (e && e.slam) out.push(`门在${who[h]}面前当面关上了`);
    if (e && e.brk) out.push(`${who[h]}身后的地砖塌成了墨池`);
  });
  return out.join('；');
}
function hintKey(L, s) { const p = E.solve(L, s).path; return p == null ? null : p[0]; }

let st = load(SF, null);
const begin = n => {
  const li = n - 1; if (!(li >= 0 && li < LV.length)) { console.log('没有这一关'); process.exit(1); }
  const L = E.parse(LV[li]), s = E.initial(L);
  st = { li, s, hist: [], steps: 0, presses: 0, undos: 0, restarts: 0, hints: 0, won: false, t0: Date.now() };
  const k = LV[li].id; sum[k] = sum[k] || { no: li + 1, tries: 0 }; sum[k].tries++;
  log({ li, id: k, cmd: 'start' });
};
if (cmd === 'start') begin(+arg);
if (!st) { console.log('先 start 一关'); process.exit(1); }
const L = E.parse(LV[st.li]), id = LV[st.li].id;
if (cmd !== 'start' && cmd !== 'show') {
  const msgs = [];
  for (const ch of cmd.toUpperCase()) {
    if (st.won) { msgs.push('（已经过关了，按键不再起作用）'); break; }
    st.presses++;
    if (ch === 'Z') { if (st.hist.length) { st.s = st.hist.pop(); st.steps = Math.max(0, st.steps - 1); st.undos++; msgs.push('撤销一步'); } else msgs.push('没有可撤销的'); log({ li: st.li, id, cmd: 'Z' }); continue; }
    if (ch === 'X') { st.s = E.initial(L); st.hist = []; st.steps = 0; st.restarts++; msgs.push('重来'); log({ li: st.li, id, cmd: 'X' }); continue; }
    if (ch === 'H') { st.hints++; const k = hintKey(L, st.s); msgs.push(k == null ? '提示：现在过不了了，先撤销' : `提示：下一步按 ${KNAME[k]}`); log({ li: st.li, id, cmd: 'H' }); continue; }
    const a = KEY[ch]; if (!a) { msgs.push(`不认识的键 ${ch}`); continue; }
    const r = E.step(L, st.s, a);
    log({ li: st.li, id, cmd: ch, changed: r.changed });
    if (!r.changed) { msgs.push(`按 ${KNAME[a]}：两只都没动` + (events(L, st.s, r) ? '（' + events(L, st.s, r) + '）' : '')); continue; }
    st.hist.push(st.s); st.s = r.s; st.steps++;
    const ev = events(L, st.hist[st.hist.length - 1], r); msgs.push(`按 ${KNAME[a]}` + (ev ? '：' + ev : ''));
    if (E.isWin(L, st.s)) { st.won = true; const par = E.solve(L, E.initial(L)).path.length;
      Object.assign(sum[id], { won: true, steps: st.steps, par, presses: st.presses, undos: st.undos, restarts: st.restarts, hints: st.hints, secs: Math.round((Date.now() - st.t0) / 1000) });
      msgs.push(`★ 过关！用了 ${st.steps} 步（最少 ${par} 步）`); log({ li: st.li, id, cmd: 'win', steps: st.steps, par }); }
  }
  if (!st.won) Object.assign(sum[id], { won: false, presses: st.presses, undos: st.undos, restarts: st.restarts, hints: st.hints, secs: Math.round((Date.now() - st.t0) / 1000) });
  console.log(msgs.join('\n'));
}
fs.writeFileSync(SF, JSON.stringify(st)); fs.writeFileSync(SUM, JSON.stringify(sum, null, 1));
console.log(board(L, st.s)); console.log(status(L, st.s, st));
if (st.won) console.log(st.li + 1 < LV.length ? `下一关：node tools/playcli.js ${who} start ${st.li + 2}` : '全部通关');
