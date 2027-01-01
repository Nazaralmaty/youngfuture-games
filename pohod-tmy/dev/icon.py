# Иконка: рогатый череп-шлем на фиолетовом закате. python3 dev/icon.py
from PIL import Image, ImageDraw, ImageFilter
import os
N = 1024; im = Image.new('RGB', (N, N)); d = ImageDraw.Draw(im)
def mix(a, b, k): return tuple(int(x + (y - x) * k) for x, y in zip(a, b))
for y in range(N):
    k = y / N; d.line([(0, y), (N, y)], fill=mix((24, 12, 44), (109, 75, 255), min(1, k * 1.5)) if k < .66 else mix((109, 75, 255), (255, 150, 90), (k - .66) / .34))
glow = Image.new('L', (N, N), 0); ImageDraw.Draw(glow).ellipse([212, 190, 812, 790], fill=170); glow = glow.filter(ImageFilter.GaussianBlur(90))
im.paste((255, 214, 120), mask=glow); d = ImageDraw.Draw(im)
ink = (18, 8, 26)
for s in (1, -1):
    X = lambda v: 512 + s * v
    d.polygon([(X(150), 440), (X(300), 400), (X(345), 290), (X(330), 170), (X(420), 300), (X(415), 430), (X(330), 520), (X(190), 560)], fill=ink)
d.polygon([(512, 210), (700, 300), (745, 480), (720, 700), (610, 850), (512, 905), (414, 850), (304, 700), (279, 480), (324, 300)], fill=ink)
for s in (1, -1):
    X = lambda v: 512 + s * v
    d.polygon([(X(40), 560), (X(190), 490), (X(175), 560), (X(60), 610)], fill=(255, 64, 90))
    d.polygon([(X(62), 568), (X(160), 522), (X(152), 556), (X(74), 592)], fill=(255, 190, 170))
d.polygon([(500, 610), (524, 610), (532, 860), (512, 880), (492, 860)], fill=(70, 44, 110))
d.polygon([(512, 210), (560, 232), (536, 520), (512, 560), (488, 520), (464, 232)], fill=(60, 38, 98))
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'icons')
for s in (180, 192, 512): im.resize((s, s), Image.LANCZOS).save(os.path.join(here, f'icon-{s}.png'), optimize=True)
