// 构建：把引擎、关卡、最少步数和游戏脚本内联进一个 HTML。用法: node build.js [--debug | --single]
const fs = require('fs'), path = require('path');
const E = require('./src/engine.js'), LEVELS = require('./src/levels.js');
const debug = process.argv.includes('--debug');
const single = process.argv.includes('--single');   // 单文件版：音乐也内嵌进来，双击本地打开就能玩、有声音
const rd = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const strip = s => s.replace(/\nif \(typeof module !== 'undefined'\)[^\n]*\n?/g, '\n');
const pars = {}, sols = {};
for (const d of LEVELS) { const r = E.solve(E.parse(d)); if (!r.path) throw new Error('无解: ' + d.id); pars[d.id] = r.path.length; sols[d.id] = r.path; }   // 用引擎自带的求解器：tools/fast.js 不认识鸟、墨池和打滑
let game = rd('game.js');
game = game.replace('/*__DEBUG__*/', debug
  ? "window.__twin = { get s() { return { li, S, steps, won, dead, mode, anim: !!anim, queue: queue.length, geo, links, hint: hint && hint.a }; }, act, undo, load: i => { setMode('play'); document.getElementById('title').classList.remove('show'); load(i); }, openLevels, custom: (def, p, f) => { setMode('play'); document.getElementById('title').classList.remove('show'); L = E.parse(def); S = { p, f }; hist = []; steps = 0; won = false; anim = null; layout(); afterState(); hud(); }, SOLS: " + JSON.stringify(sols) + ' };'
  : '');
// 标题字体：ZCOOL KuaiLe 切字后的子集（只留页面上用到的字，tools/fontchars.js 收字、pyftsubset 切），内嵌成 base64，不再连 Google
const fontB64 = fs.readFileSync(path.join(__dirname, 'src', 'fonts', 'zcool-kuaile-subset.woff2')).toString('base64');
const fontCss = '/* ZCOOL KuaiLe, Copyright 2018 The ZCOOL KuaiLe Project Authors (https://github.com/googlefonts/zcool-kuaile), SIL Open Font License 1.1 (https://openfontlicense.org). 只含本页用到的字。 */\n'
  + '@font-face { font-family: "ZCOOL KuaiLe"; src: url(data:font/woff2;base64,' + fontB64 + ') format("woff2"); font-display: block; }';
const html = rd('index.html')
  .replace('/*__FONT__*/', () => fontCss)
  .replace('/*__ENGINE__*/', () => strip(rd('engine.js')))
  .replace('/*__LEVELS__*/', () => strip(rd('levels.js')))
  .replace('/*__PARS__*/', () => 'const PARS = ' + JSON.stringify(pars) + ';')
  .replace('/*__RISO__*/', () => rd('riso.js'))
  .replace('/*__GAME__*/', () => game);
let page = html;
if (single) { const mp3 = fs.readFileSync(path.join(__dirname, 'music', 'jm-allegretto.mp3')).toString('base64'); page = html.replace('</head>', () => '<script>window.__MUSIC_B64 = "' + mp3 + '";</script>\n</head>'); }
const out = path.join(__dirname, 'dist', debug ? 'debug.html' : single ? 'single.html' : 'index.html');
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, page);
fs.cpSync(path.join(__dirname, 'music'), path.join(__dirname, 'dist', 'music'), { recursive: true });
console.log(path.relative(__dirname, out), (page.length / 1024).toFixed(1) + ' KB', debug ? '(debug)' : '', JSON.stringify(pars));
