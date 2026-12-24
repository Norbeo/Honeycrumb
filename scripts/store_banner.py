#!/usr/bin/env python3
"""Bannière Play Store 1024x500 (store/feature_1024x500.png) : art-src/P18_banniere.png + logo Honeycrumb."""
import glob, io
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageFilter
from fontTools.ttLib import TTFont
f = TTFont(glob.glob('node_modules/@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff2')[0]); f.flavor = None; buf = io.BytesIO(); f.save(buf)
art = Image.open('art-src/P18_banniere.png').convert('RGB')
Y0, Y1 = 46, 1472; h = Y1 - Y0; w = round(h * 1024 / 500); ext = w - art.width      # le mur flou est prolongé à gauche pour garder les pieds
im = Image.new('RGB', (w, h)); part = art.crop((0, Y0, art.width, Y1))
im.paste(ImageOps.mirror(part.crop((0, 0, ext, h))), (0, 0)); im.paste(part, (ext, 0))
im = im.resize((2048, 1000), Image.LANCZOS)
def word(txt, size):
    font = ImageFont.truetype(io.BytesIO(buf.getvalue()), size); st = size // 9; b = font.getbbox(txt, stroke_width=st); pad = 30
    W, H = b[2] - b[0] + 2 * pad, b[3] - b[1] + 2 * pad; pos = (pad - b[0], pad - b[1])
    out = Image.new('L', (W, H), 0); ImageDraw.Draw(out).text(pos, txt, font=font, fill=255, stroke_width=st)
    fill = Image.new('L', (W, H), 0); ImageDraw.Draw(fill).text(pos, txt, font=font, fill=255)
    fb = fill.getbbox(); g = Image.new('RGB', (1, H))
    for y in range(H):
        t = min(1, max(0, (y - fb[1]) / (fb[3] - fb[1]))); a, c = ((255, 250, 226), (255, 214, 92)) if t < .5 else ((255, 206, 70), (250, 160, 34)); u = t * 2 % 1 if t < 1 else 1
        g.putpixel((0, y), tuple(round(p + (q - p) * u) for p, q in zip(a, c)))
    L = Image.new('RGBA', (W, H + 16), (0, 0, 0, 0)); br = Image.new('RGBA', (W, H), (92, 52, 24, 255))
    L.paste(br, (0, 14), out); L.paste(br, (0, 0), out); L.paste(g.resize((W, H)), (0, 0), fill); return L
top, bot = word('Honey', 250), word('crumb', 250)
off = 118; W = max(top.width + off, bot.width) + 10; logo = Image.new('RGBA', (W, 620), (0, 0, 0, 0))   # « Honey » décalé : le y descend à droite de « crumb »
logo.alpha_composite(bot, (0, 196)); logo.alpha_composite(top, (off, 0)); logo = logo.crop(logo.getbbox())
logo.save('store/logo.png')
k = 760 / logo.width; l = logo.resize((760, round(logo.height * k)), Image.LANCZOS); at = (50, 500 - l.height // 2 - 60)
sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); sh.paste((120, 70, 20, 110), (at[0], at[1] + 14), l.getchannel('A')); im = im.convert('RGBA'); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(16))); im.alpha_composite(l, at)
im.convert('RGB').resize((1024, 500), Image.LANCZOS).save('store/feature_1024x500.png')
