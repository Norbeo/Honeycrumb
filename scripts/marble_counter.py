#!/usr/bin/env python3
"""Fabrique furn_counter_marble.png : même comptoir que furn_counter.png, plateau orange changé en marbre blanc veiné."""
import numpy as np, colorsys
from PIL import Image, ImageDraw, ImageFilter
im = Image.open('public/assets/furn_counter.png').convert('RGBA'); a = np.array(im).astype(float); H, W = a.shape[:2]
r, g, b = a[..., 0], a[..., 1], a[..., 2]
top = np.zeros((H, W), bool); top[:int(H * 0.245)] = True
m = top & (r > 150) & (r - b > 60) & (a[..., 3] > 200)
lum = (0.5 * r + 0.4 * g + 0.1 * b); lo, hi = np.percentile(lum[m], [3, 97]); v = np.clip((lum - lo) / (hi - lo), 0, 1)
white = np.stack([214 + 38 * v, 212 + 38 * v, 218 + 34 * v], -1)
veins = Image.new('L', (W, H), 0); d = ImageDraw.Draw(veins); rng = np.random.default_rng(3)
for x in range(-20, W, 48):
    p = [(x + rng.integers(-8, 8), 0)]
    for y in range(12, int(H * 0.3), 12): p.append((p[-1][0] + rng.integers(2, 16), y))
    d.line(p, fill=int(rng.integers(90, 160)), width=int(rng.integers(2, 4)))
veins = np.array(veins.filter(ImageFilter.GaussianBlur(1.2))).astype(float)[..., None] / 255
white = white * (1 - veins * 0.55) + np.array([150, 152, 170]) * veins * 0.55
a[..., :3] = np.where(m[..., None], white, a[..., :3]); Image.fromarray(a.astype(np.uint8), 'RGBA').save('public/assets/furn_counter_marble.png')
print('furn_counter_marble.png', im.size, 'pixels changés', int(m.sum()))
