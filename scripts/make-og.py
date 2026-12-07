"""Render public/og.png (1200x630) and public/apple-touch-icon.png (180x180). Run once; output is committed."""
from PIL import Image, ImageDraw, ImageFont
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DISP = sys.argv[1] if len(sys.argv) > 1 else '/home/kenny/ai/weby/sbalit/tools/fonts/bricolage-800.ttf'
BODY = '/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf'
INK, PAPER, PETROL, SIGNAL, TEAL = '#12252c', '#eef0ea', '#0b5563', '#ff5a1f', '#7fc4c9'

def mark(d, x, y, s):
    r = s / 32
    d.rounded_rectangle([x + r, y + r, x + 31 * r, y + 31 * r], radius=7 * r, fill=INK)
    for bx, by, h, c in [(7, 18, 7, TEAL), (14, 13, 12, TEAL), (21, 8, 17, SIGNAL)]:
        d.rounded_rectangle([x + bx * r, y + by * r, x + (bx + 4) * r, y + (by + h) * r], radius=1.2 * r, fill=c)

img = Image.new('RGB', (1200, 630), PAPER)
d = ImageDraw.Draw(img)
d.rectangle([40, 40, 1172, 602], fill=INK)          # hard shadow
d.rectangle([28, 28, 1160, 590], fill='white', outline=INK, width=4)
mark(d, 72, 70, 84)
f = ImageFont.truetype(DISP, 46)
d.text((172, 88), 'jaký', font=f, fill=INK)
d.text((172 + d.textlength('jaký', font=f), 88), 'internet', font=f, fill=PETROL)
big = ImageFont.truetype(DISP, 78)
d.text((72, 210), 'Srovnání internetu', font=big, fill=INK)
d.text((72, 300), 'podle vaší obce', font=big, fill=INK)
body = ImageFont.truetype(BODY, 32)
d.text((72, 420), 'Ceny i po skončení akce · naměřené rychlosti ČTÚ', font=body, fill=INK)
d.text((72, 466), 'Bez zadávání e-mailu a telefonu', font=body, fill=PETROL)
for i, (h, c) in enumerate([(90, TEAL), (150, TEAL), (220, SIGNAL)]):
    x = 900 + i * 72
    d.rectangle([x, 540 - h, x + 50, 540], fill=c, outline=INK, width=3)
img.save(os.path.join(ROOT, 'public', 'og.png'), optimize=True)

ic = Image.new('RGB', (180, 180), INK)
mark(ImageDraw.Draw(ic), -6, -6, 192)
ic.save(os.path.join(ROOT, 'public', 'apple-touch-icon.png'), optimize=True)
print('ok')
