# 把 shots/_f*.png 裁出棋盘上半/整块，拼成一张对照表。用法: python3 test/sheet.py 输出名 x0 y0 x1 y1 [每行几帧] [步长]
import sys, glob
from PIL import Image, ImageDraw
out, x0, y0, x1, y1 = sys.argv[1], *map(int, sys.argv[2:6])
cols = int(sys.argv[6]) if len(sys.argv) > 6 else 10
stepn = int(sys.argv[7]) if len(sys.argv) > 7 else 1
fs = sorted(glob.glob('shots/_f*.png'))[::stepn]
w, h = x1 - x0, y1 - y0
rows = (len(fs) + cols - 1) // cols
S = Image.new('RGB', (cols * (w + 6), rows * (h + 22)), '#ffffff'); d = ImageDraw.Draw(S)
for i, f in enumerate(fs):
    im = Image.open(f).convert('RGB').crop((x0, y0, x1, y1))
    cx, cy = (i % cols) * (w + 6), (i // cols) * (h + 22)
    S.paste(im, (cx, cy + 20)); d.text((cx + 4, cy + 4), f"{i*stepn+1}", fill='#000')
S.save(out); print(S.size)
