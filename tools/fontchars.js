// 切字用：收集页面上可能显示的字（HTML 里的文字、样式里的 content、game.js 里的字符串），给 pyftsubset 用。
// 只收字符串和文字，不收注释，所以注释里的中文不会被打进字体。漏掉的字浏览器会退回系统字体，不会显示不出来。
const fs = require('fs'), path = require('path');
const acorn = require('acorn');   // npm i acorn
const set = new Set();
const add = s => { for (const ch of s) set.add(ch); };
for (let c = 0x20; c < 0x7f; c++) set.add(String.fromCharCode(c));          // 英文、数字、标点全收
add('，。：；！？、·（）《》“”‘’…—～　★☆✓×→←↑↓');                          // 常用全角标点
const html = fs.readFileSync(path.join(__dirname, '../src/index.html'), 'utf8');
const body = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<script[\s\S]*?<\/script>/g, '');
for (const m of body.matchAll(/content:\s*(['"])(.*?)\1/g)) add(m[2]);         // 样式里的 content
add(body.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' '));   // 标签之间的文字
for (const f of ['game.js']) {
  const src = fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
  for (const t of acorn.tokenizer(src, { ecmaVersion: 'latest', sourceType: 'script' })) {
    if (t.type === acorn.tokTypes.string || t.type === acorn.tokTypes.template) add(String(t.value));
  }
}
const out = [...set].filter(ch => ch !== '\n' && ch !== '\r' && ch !== '\t').sort().join('');
fs.writeFileSync(process.argv[2] || '/tmp/fontchars.txt', out);
console.log(out.length, '个字；其中中日韩字', [...out].filter(ch => ch.charCodeAt(0) > 0x2e80).length);
