"""Render public/og.png (1200x630) and public/apple-touch-icon.png (180x180). Run once; output is committed."""
from PIL import Image, ImageDraw, ImageFont
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BOLD = '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf'
BODY = '/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf'
INK, BG, BLUE, BLUE2, LINE = '#0d1b2a', '#f4f6f9', '#1f5eff', '#ebf1ff', '#e4e7ec'

def mark(d, x, y, s):
    r = s / 32
    d.rounded_rectangle([x, y, x + 32 * r, y + 32 * r], radius=9 * r, fill=BLUE)
    for bx, by, h, a in [(7.5, 18, 7, (255, 255, 255, 140)), (14, 13, 12, (255, 255, 255, 205)), (20.5, 7.5, 17.5, (255, 255, 255, 255))]:
        d.rounded_rectangle([x + bx * r, y + by * r, x + (bx + 4) * r, y + (by + h) * r], radius=2 * r, fill=a)

img = Image.new('RGBA', (1200, 630), BG)
d = ImageDraw.Draw(img, 'RGBA')
d.rounded_rectangle([40, 40, 1160, 590], radius=36, fill='white', outline=LINE, width=2)
mark(d, 88, 84, 72)
f = ImageFont.truetype(BOLD, 44)
d.text((178, 92), 'jaký', font=f, fill=INK)
d.text((178 + d.textlength('jaký', font=f), 92), 'internet', font=f, fill=BLUE)
big = ImageFont.truetype(BOLD, 74)
d.text((88, 220), 'Najděte svůj internet', font=big, fill=INK)
d.text((88, 308), 'podle adresy', font=big, fill=BLUE)
body = ImageFont.truetype(BODY, 30)
d.text((88, 430), 'Ceny i po skončení akce · naměřené rychlosti ČTÚ', font=body, fill='#475467')
d.text((88, 474), 'Bez zadávání e-mailu a telefonu', font=body, fill='#475467')
for i, h in enumerate([80, 140, 210]):
    x = 900 + i * 76
    d.rounded_rectangle([x, 530 - h, x + 52, 530], radius=14, fill=BLUE if i == 2 else BLUE2)
img.convert('RGB').save(os.path.join(ROOT, 'public', 'og.png'), optimize=True)

ic = Image.new('RGBA', (180, 180), BLUE)
mark(ImageDraw.Draw(ic, 'RGBA'), 0, 0, 180)
ic.convert('RGB').save(os.path.join(ROOT, 'public', 'apple-touch-icon.png'), optimize=True)
print('ok')
