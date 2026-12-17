#!/usr/bin/env python3
"""Découpe une planche d'illustrations (fond uni, objets séparés) en PNG transparents nommés.

Usage :
  python3 scripts/slice_sheet.py art-src/products.png --names product_roll,product_croissant,... --rows 3 --height 256
Les objets sont triés ligne par ligne (haut -> bas), puis gauche -> droite, et reçoivent les noms dans l'ordre.
Dépendances : pillow, numpy, scipy.
"""
import argparse, sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('sheet'); ap.add_argument('--names', required=True, help='noms de fichier sans extension, séparés par des virgules')
    ap.add_argument('--rows', type=int, default=1); ap.add_argument('--height', type=int, default=256, help='hauteur finale en px')
    ap.add_argument('--out', default='public/assets'); ap.add_argument('--tol', type=float, default=34, help='tolérance de couleur du fond')
    ap.add_argument('--merge', type=float, default=0.012, help='fusion des morceaux proches (fraction de la largeur)')
    ap.add_argument('--pad', type=int, default=4)
    a = ap.parse_args()
    names = [n.strip() for n in a.names.split(',') if n.strip()]

    im = Image.open(a.sheet).convert('RGBA'); arr = np.array(im); rgb = arr[..., :3].astype(np.int32); h, w = rgb.shape[:2]
    border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
    bg = np.median(border, axis=0)
    near = np.abs(rgb - bg).sum(axis=2) <= a.tol * 1.7           # proche de la couleur du fond
    lab, n = ndi.label(near)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    background = np.isin(lab, list(edge))                          # fond = zones proches du fond reliées au bord
    fg = ~background
    fg = ndi.binary_opening(fg, iterations=1)
    # fusion des morceaux d'un même objet (accessoires, bulles) avant comptage
    r = max(1, int(w * a.merge))
    merged = ndi.binary_dilation(fg, structure=np.ones((3, 3)), iterations=r)
    lab2, n2 = ndi.label(merged)
    sizes = ndi.sum(fg, lab2, index=range(1, n2 + 1))
    keep = [i + 1 for i, s in enumerate(sizes) if s > 0.0008 * w * h]
    boxes = []
    for k in keep:
        ys, xs = np.where((lab2 == k) & fg)
        boxes.append((xs.min(), ys.min(), xs.max(), ys.max(), k))
    if len(boxes) != len(names):
        print(f'ERREUR : {len(boxes)} objets détectés, {len(names)} attendus. Ajuste --tol / --merge ou recadre la planche.', file=sys.stderr)
        for b in boxes: print('  objet', b[:4], file=sys.stderr)
        sys.exit(2)
    # tri : lignes (regroupement par centre vertical), puis x
    boxes.sort(key=lambda b: (b[1] + b[3]) / 2)
    per = [len(names) // a.rows + (1 if i < len(names) % a.rows else 0) for i in range(a.rows)]
    ordered, i = [], 0
    for c in per:
        row = sorted(boxes[i:i + c], key=lambda b: b[0]); ordered += row; i += c
    os.makedirs(a.out, exist_ok=True)
    alpha_full = (fg * 255).astype(np.uint8)
    for name, (x0, y0, x1, y1, k) in zip(names, ordered):
        m = (lab2 == k) & fg
        m = ndi.binary_fill_holes(m)                                # garde les blancs internes (tablier, yeux)
        al = Image.fromarray((m * 255).astype(np.uint8)).filter(__import__('PIL.ImageFilter', fromlist=['x']).GaussianBlur(0.8))
        out = im.copy(); out.putalpha(al)
        box = (max(0, x0 - a.pad), max(0, y0 - a.pad), min(w, x1 + a.pad + 1), min(h, y1 + a.pad + 1))
        crop = out.crop(box)
        scale = a.height / crop.height
        crop = crop.resize((max(1, round(crop.width * scale)), a.height), Image.LANCZOS)
        path = os.path.join(a.out, f'{name}.png'); crop.save(path)
        print('écrit', path, crop.size)

if __name__ == '__main__':
    main()
