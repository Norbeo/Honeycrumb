#!/usr/bin/env python3
"""Décor de salle : room_bg.py art-src/P14_decor_salon.png tea -> public/assets/room_bg_tea.webp + mesures pour la table BG de scene.js."""
import sys
import numpy as np
from PIL import Image
src, room = sys.argv[1:3]; im = Image.open(src).convert('RGB'); a = np.array(im).astype(int); H, W = a.shape[:2]
col = a[int(H * .5):int(H * .68), int(W * .6):int(W * .95)].mean(1); d = abs(np.diff(col, axis=0)).sum(1); print('ligne mur/sol candidates', [round((int(H * .5) + int(y)) / H, 3) for y in np.argsort(d)[-4:][::-1]])
sky = a[..., 2] - a[..., 0] > 40
for n, (x0, x1, y0, y1) in {'win': (.2, .5, .05, .38), 'door': (0, .16, .3, .56)}.items():
    ys, xs = np.where(sky[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)])
    if len(xs): X0, X1 = np.percentile(xs, [.3, 99.7]) / W + x0; Y0, Y1 = np.percentile(ys, [.3, 99.7]) / H + y0; print(n, [round(float(v), 3) for v in (X0, Y0, X1 - X0, Y1 - Y0)])
im.resize((1080, round(1080 * H / W)), Image.LANCZOS).save(f'public/assets/room_bg_{room}.webp', quality=88)
