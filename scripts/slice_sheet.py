#!/usr/bin/env python3
"""Découpe une planche à fond uni en PNG transparents nommés, rangée par rangée (haut->bas, gauche->droite).

  python3 scripts/slice_sheet.py art-src/P01.png --names baker,golden,cust_01,cust_02 --rows 1 --height 360
Fond détecté sur les bords, retiré partout (même entre un bras et le corps), avec bord adouci et teinte du fond effacée.
Options : --near / --far (seuils), --merge (rapproche les morceaux d'un même objet), --square (cadre carré, pour les icônes).
Dépendances : pillow, numpy, scipy.
"""
import argparse, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ap = argparse.ArgumentParser()
ap.add_argument('sheet'); ap.add_argument('--names', required=True); ap.add_argument('--rows', type=int, default=1)
ap.add_argument('--height', type=int, default=256); ap.add_argument('--out', default='public/assets')
ap.add_argument('--near', type=float, default=60); ap.add_argument('--far', type=float, default=150)
ap.add_argument('--merge', type=int, default=44); ap.add_argument('--glass', default='', help='objets en verre ou lumineux : vraie transparence'); ap.add_argument('--teal', default='', help='sujets avec du bleu-vert proche du fond : seul le fond relié au bord est retiré'); ap.add_argument('--seams', action='store_true', help='une rangée de sujets qui se frôlent : coupe entre voisins par le chemin le plus vide'); ap.add_argument('--square', action='store_true')
a = ap.parse_args()
names = [n.strip() for n in a.names.split(',') if n.strip()]
rgb = np.array(Image.open(a.sheet).convert('RGB')).astype(np.float32); H, W = rgb.shape[:2]
bg = np.median(np.concatenate([rgb[:4].reshape(-1, 3), rgb[-4:].reshape(-1, 3), rgb[:, :4].reshape(-1, 3), rgb[:, -4:].reshape(-1, 3)]), axis=0)
green = bg.argmax() == 1 and bg[1] - max(bg[0], bg[2]) > 40
if green:  # fond vert : détourage par la teinte (retire aussi les ombres vertes au sol, garde le bleu et le blanc)
    k = (rgb[..., 1] - np.maximum(rgb[..., 0], rgb[..., 2])) / np.maximum(rgb[..., 1], 1); kb = (bg[1] - max(bg[0], bg[2])) / bg[1]
    alpha = np.clip(1.15 - 1.45 * np.clip(k / kb, 0, 1), 0, 1); d = np.where(alpha <= 0.02, 0, 999)
    # zones vertes enfermées dans un objet (feuilles) : gardées si leur vert tire sur le jaune (le fond et ses ombres tirent sur le bleu)
    zl, zn = ndi.label(alpha < 0.98); dist = bg[2] / bg[1] - rgb[..., 2] / np.maximum(rgb[..., 1], 1)
    border = set(np.unique(np.concatenate([zl[0], zl[-1], zl[:, 0], zl[:, -1]])))
    med = ndi.median(dist, zl, range(1, zn + 1)); leaf = np.zeros(zn + 1, bool)
    for i, v in enumerate(med, 1): leaf[i] = i not in border and v > 0.15
    alpha[leaf[zl]] = 1; d[leaf[zl]] = 999; leafpx = ndi.binary_dilation(leaf[zl], iterations=2)
else:
    d = np.sqrt(((rgb - bg) ** 2).sum(2)); alpha = np.clip((d - a.near) / (a.far - a.near), 0, 1)
    # fond clair : seuls le fond relié au bord et les vrais jours (anse, engrenage) sont retirés, pas les blancs de l'objet
    zl, zn = ndi.label(d < a.near); border = set(np.unique(np.concatenate([zl[0], zl[-1], zl[:, 0], zl[:, -1]]))); keepbg = np.zeros(zn + 1, bool)
    idx = range(1, zn + 1); med = ndi.median(d, zl, idx); ar = ndi.sum(np.ones_like(d), zl, idx)
    for i, (v, n_) in enumerate(zip(med, ar), 1): keepbg[i] = i in border or (v < 4 and n_ > 250)
    bgm = keepbg[zl]; far = ndi.distance_transform_edt(~bgm) > 3; alpha[far] = 1; d = np.where(far, 999, d)
# l'intérieur d'un objet reste opaque : seule la frange proche du fond est translucide
solid = alpha >= 1; hole = d < a.near
hole = ndi.binary_opening(hole, iterations=2)
inner = ndi.distance_transform_edt(~hole) > 5
alpha[inner] = 1
# retire la teinte du fond dans la frange : C = (observé - (1-a)*fond) / a
al = np.maximum(alpha, 0.08)[..., None]
col = np.where(alpha[..., None] < 1, np.clip((rgb - (1 - alpha[..., None]) * bg) / al, 0, 255), rgb)
edge = ndi.distance_transform_edt(~hole) <= 5
if green:  # efface le reflet vert sur le contour
    g = np.minimum(col[..., 1], np.maximum(col[..., 0], col[..., 2])); col[..., 1] = np.where(edge & ~leafpx, g, col[..., 1])
glass = set(filter(None, a.glass.split(',')))
if glass and green:  # démélange complet : le fond vu à travers le verre devient transparent
    ga = np.clip(1 - np.clip(k / kb, 0, 1), 0, 1); gm = np.maximum(ga, 0.12)[..., None]
    gcol = np.clip((rgb - (1 - gm) * bg) / gm, 0, 255); lim = np.maximum(gcol[..., 0], gcol[..., 2]); gcol[..., 1] = np.minimum(gcol[..., 1], lim)
    ga = np.clip((ga - 0.1) / 0.9, 0, 1)
    dark = rgb.max(2) < 105; ga = np.where(dark, 1, ga); gcol = np.where(dark[..., None], np.minimum(rgb, rgb[..., [0, 0, 0]] + 14), gcol)  # contours et objets sombres : opaques
teal = set(filter(None, a.teal.split(',')))
if teal:
    d2 = np.sqrt(((rgb - bg) ** 2).sum(2)); zl2, zn2 = ndi.label(d2 < 34); bd = set(np.unique(np.concatenate([zl2[0], zl2[-1], zl2[:, 0], zl2[:, -1]])))
    ix = range(1, zn2 + 1); med2 = ndi.median(d2, zl2, ix); ar2 = ndi.sum(np.ones_like(d2), zl2, ix); kb2 = np.zeros(zn2 + 1, bool)
    for i, (v, n_) in enumerate(zip(med2, ar2), 1): kb2[i] = i in bd or (v < 30 and n_ > 12)
    out = ndi.distance_transform_edt(~kb2[zl2]); ta = np.where(out > 4, 1, np.clip((d2 - 24) / 110, 0, 1)); ta[kb2[zl2]] = 0
    tm = np.maximum(ta, 0.08)[..., None]; tcol = np.where(ta[..., None] < 1, np.clip((rgb - (1 - tm) * bg) / tm, 0, 255), rgb)
    solid = solid | ((ta >= 1) & (d2 > 60))
    fr = out <= 6; tcol[..., 1] = np.where(fr, np.minimum(tcol[..., 1], np.maximum(tcol[..., 0], tcol[..., 2])), tcol[..., 1])
if a.seams:
    q = solid[::4, ::4].astype(np.float32); h4, w4 = q.shape; cols = np.where(q.sum(0) > 2)[0]; L, R = cols[0], cols[-1]; n = len(names); step = (R - L) / n
    lum = ndi.minimum_filter(rgb.mean(2), 5)[::4, ::4] ** 1.5 / 25   # traverser un trait sombre coûte peu : la coupe suit les contours
    region = np.zeros((h4, w4), int); xx = np.arange(w4)
    for b in range(1, n):
        c0 = L + b * step; lo, hi = int(c0 - step * 0.3), int(c0 + step * 0.3); cost = q[:, lo:hi] * (6 + lum[:, lo:hi]) + np.abs(xx[lo:hi] - c0) * 0.004   # programmation dynamique, de haut en bas
        acc = cost.copy()
        for y in range(1, h4):
            pv = np.pad(acc[y - 1], 1, constant_values=1e9); acc[y] += np.minimum(np.minimum(pv[:-2] + .05, pv[2:] + .05), pv[1:-1])
        x = int(acc[-1].argmin()); crossed = 0
        for y in range(h4 - 1, -1, -1):
            region[y, lo + x:] += 1; crossed += q[y, lo + x] > 0
            if y: k0, k1 = max(0, x - 1), min(hi - lo, x + 2); x = k0 + int(acc[y - 1][k0:k1].argmin())
        print(f'coupe {b} : x={lo * 4 + x * 4}, matière traversée {crossed * 4} px')
    big = np.repeat(np.repeat(region + 1, 4, 0), 4, 1)[:H, :W]; order = [(None, i + 1) for i in range(n)]
    full = (alpha if not teal else np.maximum(alpha, ta)) > 0.05
    for i in range(1, n + 1):  # miettes du voisin restées du mauvais côté : effacées
        bits, nb = ndi.label(full & (big == i)); sz = ndi.sum(full, bits, range(1, nb + 1)); big[np.concatenate([[False], sz < 1500])[bits]] = 0
else:
    small = ndi.binary_dilation(solid[::4, ::4], iterations=a.merge // 4) if a.merge >= 4 else solid[::4, ::4]   # --merge 0 : sujets presque collés
    lab, n = ndi.label(small); area = ndi.sum(solid[::4, ::4], lab, range(1, n + 1))
    keep = [i + 1 for i, s in enumerate(area) if s > 0.002 * H * W / 16]
    if len(keep) != len(names):
        print(f'ERREUR : {len(keep)} objets trouvés, {len(names)} attendus', file=sys.stderr)
        for i in keep: s = ndi.find_objects(lab)[i - 1]; print('  x', s[1].start * 4, s[1].stop * 4, 'y', s[0].start * 4, s[0].stop * 4, file=sys.stderr)
        sys.exit(2)
    objs = ndi.find_objects(lab); bx = sorted([(objs[k - 1], k) for k in keep], key=lambda o: o[0][0].start + o[0][0].stop)
    per = len(names) // a.rows; order = []
    for r in range(a.rows): order += sorted(bx[r * per:(r + 1) * per if r < a.rows - 1 else None], key=lambda o: o[0][1].start)
    big = np.repeat(np.repeat(lab, 4, 0), 4, 1)[:H, :W]
os.makedirs(a.out, exist_ok=True)
for name, (_, kk) in zip(names, order):
    al_, co_ = (ga, gcol) if name in glass else (ta, tcol) if name in teal else (alpha, col)
    m = al_ * (ndi.binary_fill_holes(big == kk) if name in glass or name in teal else big == kk); ys, xs = np.where(m > 0.05); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    im = np.dstack([co_, m * 255])[y0:y1, x0:x1]
    im = Image.fromarray(np.round(im).astype(np.uint8), 'RGBA')
    if a.square: s = max(im.size); q = Image.new('RGBA', (s, s)); q.paste(im, ((s - im.width) // 2, (s - im.height) // 2)); im = q
    im = im.resize((max(1, round(im.width * a.height / im.height)), a.height), Image.LANCZOS)
    im.save(f'{a.out}/{name}.png'); print(name, im.size, 'coupé !' if min(x0, y0) < 3 or x1 > W - 3 or y1 > H - 3 else '')
