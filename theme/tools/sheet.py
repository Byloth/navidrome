# Contact sheet: python tools/sheet.py out.png scale img1 img2 ...
import sys
from PIL import Image
out, scale, *names = sys.argv[1:]
ims = [Image.open(n).convert('RGB') for n in names]
h = max(i.height for i in ims); W = sum(i.width for i in ims) + 10 * (len(ims) - 1)
o = Image.new('RGB', (W, h), (60, 60, 60)); x = 0
for i in ims:
    o.paste(i, (x, 0)); x += i.width + 10
s = float(scale)
o = o.resize((int(o.width * s), int(o.height * s)), Image.LANCZOS); o.save(out)
