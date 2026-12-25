# 把 Mutopia 的贝多芬第七交响曲第二乐章（LilyPond 源文件）当文本读成音符，写成 MIDI。
# 不运行 LilyPond、不执行文件里的任何东西，只认音符、休止、和弦、连线、三连音、装饰音、力度这些记号。
# 用法: python3 ly2mid.py 源文件目录 输出.mid
import re, sys
from fractions import Fraction as F
import mido

SRC, OUT = sys.argv[1], sys.argv[2]
PARTS = [  # 文件, GM 音色号, 移调（半音，记谱音到实际音）, 声道
    ('flauti', 73, 0), ('oboi', 68, 0), ('clarinetti', 71, -3), ('fagotti', 70, 0),
    ('corni', 60, -8), ('trombe', 56, -10), ('timpani', 47, 0),
    ('violinoone', 48, 0), ('violinotwo', 48, 0), ('viola', 48, 0), ('violoncello', 48, 0), ('basso', 48, 0),
]
DYN = {'ppp': 30, 'pp': 40, 'p': 54, 'mp': 64, 'mf': 74, 'f': 88, 'ff': 102, 'fff': 112, 'sf': 104, 'sfz': 104, 'fz': 104}
STEP = {'c': 0, 'd': 2, 'e': 4, 'f': 5, 'g': 7, 'a': 9, 'b': 11}

def strip_blocks(s, word):   # 去掉 \markup { ... } 这类带花括号的块（可以嵌套）
    out, i = [], 0
    while True:
        j = s.find(word, i)
        if j < 0: out.append(s[i:]); break
        out.append(s[i:j]); k = s.find('{', j); depth = 0
        while k < len(s):
            if s[k] == '{': depth += 1
            elif s[k] == '}':
                depth -= 1
                if depth == 0: break
            k += 1
        i = k + 1
    return ''.join(out)

def pitch(tok):
    m = re.match(r"([a-g])((?:is|es)*)([',]*)", tok)
    n = STEP[m.group(1)] + m.group(2).count('is') - m.group(2).count('es')
    octv = m.group(3).count("'") - m.group(3).count(',')
    return 48 + n + 12 * octv   # LilyPond 的 c 是 C3（MIDI 48）

def parse(text):
    body = text[text.index('{') + 1:text.rindex('}')]
    body = strip_blocks(body, '\\markup')
    body = re.sub(r'%.*', '', body)
    body = body.replace('\\<', ' ').replace('\\>', ' ').replace('\\!', ' ')   # 渐强渐弱记号，免得被当成和弦的尖括号
    body = re.sub(r'\\(set|override)[^\n]*', '', body)
    body = re.sub(r'\\(key\s+\w+\s+\\\w+|clef\s+\w+|time\s+\d+/\d+|bar\s+"[^"]*"|transposition\s+\S+)', ' ', body)
    body = re.sub(r"([a-g](?:is|es)*[',]*[!?]?)([\d.]*)\s*\\rest", r'r\2', body)   # 占位的休止（写成音符加 \rest）
    toks = re.findall(r"<<|>>|\\\\|\\times\s+\d+/\d+|\\grace|\\[a-zA-Z]+|<[^<>]*>[\d.]*|[a-gr](?:is|es)*[',]*[!?]?[\d.]*(?:\*\d+)?|R[\d.]+(?:\*\d+)?|[{}~]", body)
    st = {'dur': F(1, 4), 'vel': 64}
    events = []
    def length(d):
        if d:
            m = re.match(r'(\d+)(\.*)(?:\*(\d+))?', d); base = F(1, int(m.group(1))); x = base
            for k in range(len(m.group(2))): base /= 2; x += base
            st['dur'] = x
            if m.group(3): return x * int(m.group(3))
        return st['dur']
    def seq(i, t, scale, grace, last):
        # 读一串，直到遇到配对的 }；返回 (下标, 时间, 最后一个音)
        while i < len(toks):
            tk = toks[i]; i += 1
            if tk == '}': return i, t, last
            if tk == '{': i, t, last = seq(i, t, scale, grace, last); continue
            if tk.startswith('\\times'):
                a, b = map(int, tk.split()[1].split('/')); assert toks[i] == '{'
                i, t, last = seq(i + 1, t, scale * F(a, b), grace, last); continue
            if tk == '\\grace':
                assert toks[i] == '{'; i, _, _ = seq(i + 1, t, scale, grace + 1, None); continue
            if tk == '<<':   # 几个声部同时：{ ... } \\ { ... } >>
                ends = []
                while toks[i] != '>>':
                    if toks[i] == '\\\\': i += 1; continue
                    assert toks[i] == '{', toks[i:i + 5]
                    i, t2, _ = seq(i + 1, t, scale, grace, None); ends.append(t2)
                i += 1; t = max(ends); last = None; continue
            if tk == '~':
                if last: last['tie'] = True
                continue
            if tk.startswith('\\'):
                if tk[1:] in DYN: st['vel'] = DYN[tk[1:]]
                continue
            if tk.startswith('<'):
                m = re.match(r'<([^>]*)>([\d.]*)', tk); d = length(m.group(2)) * scale
                ps = [pitch(q) for q in re.findall(r"[a-g](?:is|es)*[',]*", m.group(1))]
            elif tk[0] in 'rR':
                m = re.match(r'[rR]([\d.]*(?:\*\d+)?)', tk); d = length(m.group(1)) * scale
                if not grace: t += d
                last = None; continue
            else:
                m = re.match(r"([a-g](?:is|es)*[',]*)[!?]?([\d.]*)", tk); d = length(m.group(2)) * scale; ps = [pitch(m.group(1))]
            if grace:   # 装饰音：不占拍，在拍前一点点很快地响一下
                for q in ps: events.append({'t': t - F(1, 48), 'd': F(1, 48), 'p': q, 'v': st['vel'] - 10})
                continue
            if last and last.get('tie') and sorted(last['ps']) == sorted(ps):   # 连音线：延长上一个音
                for e in last['ev']: e['d'] += d
                last['tie'] = False; t += d; continue
            evs = [{'t': t, 'd': d, 'p': q, 'v': st['vel']} for q in ps]; events.extend(evs)
            last = {'ps': ps, 'ev': evs, 'tie': False}; t += d
        return i, t, last
    _, total, _ = seq(0, F(0), F(1), 0, None)
    return events, total

mid = mido.MidiFile(ticks_per_beat=480); tempo = mido.bpm2tempo(76)
meta = mido.MidiTrack(); meta.append(mido.MetaMessage('set_tempo', tempo=tempo)); mid.tracks.append(meta)
TPW = 480 * 4   # 一个全音符多少 tick
for ch, (name, prog, tr) in enumerate(PARTS):
    chn = ch if ch < 9 else ch + 1   # 跳过第 10 声道（打击乐）
    evs, total = parse(open(f'{SRC}/{name}.ly', encoding='utf8').read())
    print(f'{name:12s} 音符 {len(evs):4d}  总长 {float(total) * 2:.1f} 小节')
    tk = mido.MidiTrack(); mid.tracks.append(tk); tk.append(mido.Message('program_change', program=prog, channel=chn))
    tk.append(mido.Message('control_change', control=91, value=50, channel=chn))   # 混响
    msgs = []
    for e in evs:
        on = max(0, int(e['t'] * TPW)); off = on + max(10, int(e['d'] * TPW * 0.92))
        p = e['p'] + tr; v = max(1, min(127, e['v'] - (12 if name in ('trombe', 'timpani', 'corni') else 0)))
        msgs.append((on, 1, mido.Message('note_on', note=p, velocity=v, channel=chn)))
        msgs.append((off, 0, mido.Message('note_off', note=p, velocity=0, channel=chn)))
    msgs.sort(key=lambda x: (x[0], x[1])); now = 0
    for at, _, m in msgs: m.time = at - now; now = at; tk.append(m)
mid.save(OUT); print('写好', OUT)
