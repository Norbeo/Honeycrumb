#!/usr/bin/env python3
"""Icônes et écran de démarrage à partir de art-src/P17_icone_appli.png :
Android (mipmap-*, splash), site (public/icon-*.png) et Play Store (store/icon_512.png).
Besoin : pillow, fonttools, brotli."""
import glob, io, os
from PIL import Image, ImageDraw, ImageFont, ImageOps
from fontTools.ttLib import TTFont
RES = 'android/app/src/main/res/'
CREAM, BROWN = (255, 232, 196), (107, 68, 35)
art = Image.open('art-src/P17_icone_appli.png').convert('RGB')
N = art.width
def fit(s): return art.resize((s, s), Image.LANCZOS)
def masked(s, radius):  # radius en fraction du côté ; .5 = rond
    k = 4; m = Image.new('L', (s * k, s * k), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, s * k - 1, s * k - 1), radius=int(s * k * radius), fill=255)
    im = fit(s).convert('RGBA'); im.putalpha(m.resize((s, s), Image.LANCZOS)); return im
# Icône adaptative : 108 dp dont 72 visibles. Le dessin occupe 80 dp, le reste est prolongé en miroir (jamais visible au repos).
full = Image.new('RGB', (N * 3, N * 3))
for i in range(3):
    for j in range(3):
        t = art
        if i != 1: t = ImageOps.mirror(t)
        if j != 1: t = ImageOps.flip(t)
        full.paste(t, (i * N, j * N))
side = N * 108 / 80; o = (3 * N - side) / 2
adaptive = full.crop((round(o), round(o), round(o + side), round(o + side)))
for d, k in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
    p = f'{RES}mipmap-{d}/'
    masked(int(48 * k), .2).save(p + 'ic_launcher.png'); masked(int(48 * k), .5).save(p + 'ic_launcher_round.png')
    adaptive.resize((int(108 * k),) * 2, Image.LANCZOS).save(p + 'ic_launcher_foreground.png')
# Écran de démarrage : icône arrondie et nom du jeu sur fond crème.
f = TTFont(glob.glob('node_modules/@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff2')[0]); f.flavor = None; buf = io.BytesIO(); f.save(buf)
def splash(w, h):
    im = Image.new('RGB', (w, h), CREAM); s = int(min(w, h) * .42); ic = masked(s, .22)
    font = ImageFont.truetype(io.BytesIO(buf.getvalue()), int(s * .3)); y = int(h / 2 - s * .68)
    im.paste(ic, ((w - s) // 2, y), ic); ImageDraw.Draw(im).text((w / 2, y + s * 1.24), 'Honeycrumb', font=font, fill=BROWN, anchor='mm'); return im
for p in glob.glob(RES + 'drawable*/splash.png'):
    splash(*Image.open(p).size).quantize(128, dither=Image.Dither.NONE).save(p)
os.makedirs('store', exist_ok=True)
fit(512).save('store/icon_512.png')
masked(192, .2).save('public/icon-192.png'); fit(180).save('public/apple-touch-icon.png')
