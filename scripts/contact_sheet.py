#!/usr/bin/env python3
"""Planche de contrôle des découpes sur fonds colorés : contact_sheet.py sortie.png nom1 nom2 ... [--cols N]"""
import sys
from PIL import Image
a = sys.argv[1:]; cols = 3
if '--cols' in a: i = a.index('--cols'); cols = int(a[i + 1]); del a[i:i + 2]
out, names = a[0], a[1:]; w, h = 1290 // cols, 350; S = Image.new('RGB', (cols * w, h * -(-len(names) // cols)), 'white')
for k, n in enumerate(names):
    i = Image.open(f'public/assets/{n}.png'); i.thumbnail((w - 30, h - 50)); b = Image.new('RGB', (w - 10, h - 10), [(248, 196, 150), (150, 110, 190), (255, 255, 255)][k % 3])
    b.paste(i, ((w - 10 - i.width) // 2, (h - 10 - i.height) // 2), i); S.paste(b, ((k % cols) * w, (k // cols) * h))
S.save(out)
