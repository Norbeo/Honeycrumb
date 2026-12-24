#!/usr/bin/env python3
"""Découpes PNG (art-cut/) → WebP légers pour le jeu (public/assets/). À lancer après slice_sheet.py ou marble_counter.py."""
import glob, os
from PIL import Image
a = b = 0
for f in sorted(glob.glob('art-cut/*.png')):
    o = 'public/assets/' + os.path.basename(f)[:-4] + '.webp'
    Image.open(f).convert('RGBA').save(o, quality=90, alpha_quality=95, method=6); a += os.path.getsize(f); b += os.path.getsize(o)
print(f'{a/1e6:.1f} Mo de PNG -> {b/1e6:.1f} Mo de WebP')
