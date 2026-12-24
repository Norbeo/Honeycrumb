// Équipements visibles dans la salle une fois achetés. Dessin vectoriel de secours, remplacé par equip_<salle>_<n>.png s'il existe.
import { img } from './assets.js';
import { OUT, rr, ell } from './draw.js';

// Emplacement de l'illustration (x = centre, y = bas, h = hauteur). layer : wall (fond), top (sur le comptoir), front (devant le comptoir ; bottom = distance au bas de la scène).
const SPOT = {
  'counter.0': { layer: 'wall', x: 170, y: 10, h: 62 }, 'counter.1': { layer: 'top', x: 312, y: 3, h: 31 },
  'counter.2': { layer: 'wall', x: 60, abs: 58, h: 42, repeat: 3, gap: 120 }, 'counter.3': { layer: 'top', x: 262, y: 3, h: 28 },
  'tea.0': { layer: 'wall', x: 288, abs: 76, h: 46 }, 'tea.1': { layer: 'wall', inScene: false },
  'tea.2': { layer: 'wall', x: 180, y: 10, h: 66 }, 'tea.3': { layer: 'wall', x: 93, y: 6, h: 54 },
  'terrace.0': { layer: 'front', x: 256, bottom: -3, h: 36, also: [326] }, 'terrace.1': { layer: 'wall', inScene: false },
  'terrace.2': { layer: 'top', x: 264, y: 3, h: 27 }, 'terrace.3': { layer: 'wall', x: 180, y: 14, h: 66 },
  'hall.0': { layer: 'wall', x: 206, abs: 84, h: 62 }, 'hall.1': { layer: 'wall', x: 123, abs: 112, h: 90 },
  'hall.2': { layer: 'wall', x: 180, y: 12, h: 68 }, 'hall.3': { layer: 'wall', x: 288, abs: 88, h: 62 },
};
const box = (c, x, y, w, h, r, fill) => { rr(c, x, y, w, h, r); c.fillStyle = fill; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.4; c.stroke(); };
const line = (c, pts, col = OUT, w = 1.4) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
const poly = (c, pts, fill) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = fill; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.3; c.stroke(); };
const steam = (c, x, y, t) => { for (let i = 0; i < 3; i++) { const p = (t * 0.6 + i / 3) % 1; c.globalAlpha = 0.5 * (1 - p); ell(c, x + Math.sin(t * 2 + i * 2) * 3, y - p * 18, 2 + p * 3, 2 + p * 3, '#fff'); } c.globalAlpha = 1; };
const flower = (c, x, y, col, r = 3) => { for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; ell(c, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.8, r * 0.8, col); } ell(c, x, y, r * 0.7, r * 0.7, '#ffe27a'); };
const teapot = (c, x, y, col) => { line(c, [[x - 6, y - 5], [x - 10, y - 8]], OUT, 2.4); c.beginPath(); c.arc(x + 7, y - 5, 3, -1.4, 1.4); c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke(); ell(c, x, y - 5, 7, 5.5, col, true); ell(c, x, y - 11, 1.8, 1.8, '#ffe27a', true); };
const cake = (c, x, y, w) => { box(c, x - w / 2, y - 9, w, 9, 2, '#fff3e0'); box(c, x - w / 2, y - 11, w, 4, 2, '#ff9eb5'); };

const DRAW = {
  'counter.0': (c, wh, t) => { const x = 154, y = wh - 40; box(c, x + 14, y - 40, 14, 44, 3, '#b8713f'); box(c, x, y, 44, 50, 9, '#d98a4e'); ell(c, x + 22, y + 24, 14, 12, '#5a3420', true); ell(c, x + 22, y + 28 + Math.sin(t * 7) * 0.8, 9, 7, '#ff9d3c'); ell(c, x + 22, y + 30 + Math.sin(t * 9) * 0.8, 5, 4, '#ffe27a'); for (let i = 0; i < 3; i++) ell(c, x + 12 + i * 10, y + 6, 2, 2, '#ffe27a', true); steam(c, x + 21, y - 42, t); },
  'counter.1': (c, wh) => { const x = 306, y = wh - 4; cake(c, x, y - 2, 15); box(c, x - 12, y - 2, 24, 3, 1.5, '#fff'); c.beginPath(); c.arc(x, y - 8, 11, Math.PI, 0); c.lineTo(x + 11, y - 2); c.lineTo(x - 11, y - 2); c.closePath(); c.fillStyle = 'rgba(210,240,255,.4)'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke(); ell(c, x, y - 20, 1.8, 1.8, '#ffe27a', true); },
  'counter.2': (c, wh, t) => { const n = 18; const p = (i) => [i * (360 / n), 26 + Math.sin((i % 6) / 6 * Math.PI) * 9]; c.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = p(i); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); for (let i = 0; i <= n; i++) { const [x, y] = p(i); const on = 0.55 + 0.45 * Math.sin(t * 3 + i * 1.7); ell(c, x, y + 4, 7, 7, `rgba(255,226,122,${0.28 * on})`); ell(c, x, y + 4, 2.6, 3.2, ['#ffe27a', '#ffb3c7', '#bfe3f5'][i % 3], true); } },
  'counter.3': (c, wh) => { const x = 266, y = wh - 5; box(c, x - 11, y - 9, 22, 10, 2, '#f2b632'); poly(c, [[x - 9, y - 9], [x - 6, y - 17], [x + 6, y - 17], [x + 9, y - 9]], '#ffd96a'); box(c, x - 6, y - 23, 12, 6, 2, '#fff6e6'); for (let i = 0; i < 3; i++) ell(c, x - 4 + i * 4, y - 12.5, 1.1, 1.1, OUT); },
  'tea.0': (c) => { for (const [y, o] of [[46, 0], [70, 1]]) { for (let i = 0; i < 4; i++) teapot(c, 250 + i * 25, y, ['#f28ba0', '#8fd1c4', '#f7c873', '#b9a0e8'][(i + o * 2) % 4]); box(c, 236, y, 104, 5, 2, '#b27a4a'); } },
  'tea.1': null, // nappes : dessinées avec les tables
  'tea.2': (c, wh, t) => { const x = 184, y = wh + 8; box(c, x - 17, y - 14, 34, 14, 3, '#b27a4a'); box(c, x - 6, y - 20, 12, 7, 2, '#d9a441'); ell(c, x, y - 32, 13, 13, '#f2b632', true); ell(c, x - 4, y - 36, 3, 5, 'rgba(255,255,255,.6)'); box(c, x - 8, y - 48, 16, 5, 2, '#d9a441'); ell(c, x, y - 51, 5, 4, '#f28ba0', true); box(c, x + 11, y - 30, 8, 3, 1.5, '#d9a441'); steam(c, x, y - 56, t); },
  'tea.3': (c, wh, t) => { const x = 38, y = wh - 42; box(c, x, y, 50, 46, 4, '#8a5a3c'); box(c, x + 6, y + 5, 38, 12, 3, '#a8703f'); box(c, x + 14, y + 4, 22, 11, 1, '#fff6e6'); box(c, x - 2, y + 20, 54, 9, 2, '#fffdf8'); for (let i = 0; i < 9; i++) { c.fillStyle = '#4a2f1e'; c.fillRect(x + 2 + i * 5.6, y + 20.5, 2.4, 5); } for (let i = 0; i < 2; i++) { const p = (t * 0.35 + i * 0.5) % 1; c.globalAlpha = 1 - p; c.fillStyle = OUT; c.font = '700 13px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(i ? '♪' : '♫', x + 16 + i * 20 + Math.sin(t * 2 + i) * 3, y - 4 - p * 22); } c.globalAlpha = 1; },
  'terrace.0': (c, wh) => { const cols = ['#f28b82', '#ffb3c7', '#f7c873', '#c6a0f0', '#fff']; const bx = (x, y, n) => { for (let i = 0; i < n; i++) { ell(c, x + 6 + i * 11, y, 6, 5, '#7cc48d'); flower(c, x + 6 + i * 11, y - 3 - (i % 2) * 3, cols[i % 5]); } box(c, x, y + 2, n * 11 + 2, 10, 3, '#c28a55'); }; bx(89, 86, 6); bx(240, 48, 9); },
  'terrace.1': null, // parasols : dessinés au-dessus des tables
  'terrace.2': (c, wh, t) => { const x = 266, y = wh - 4; box(c, x - 13, y - 5, 26, 6, 2, '#5a4a45'); for (let i = 0; i < 4; i++) ell(c, x + (i % 2), y - 7 - i * 2.4, 10, 2.6, '#f7c873', true); steam(c, x, y - 16, t); },
  'terrace.3': (c, wh, t) => { const x = 184, y = wh + 14; ell(c, x, y - 6, 27, 9, '#d8d3cc', true); ell(c, x, y - 9, 22, 6, '#8fd3f0', true); box(c, x - 4, y - 34, 8, 26, 2, '#d8d3cc'); ell(c, x, y - 34, 13, 4.5, '#d8d3cc', true); ell(c, x, y - 35.5, 10, 3, '#8fd3f0'); for (let i = 0; i < 10; i++) { const p = (t * 0.9 + i / 10) % 1; const d = i % 2 ? 1 : -1; ell(c, x + d * p * 15, y - 46 + p * p * 36 - p * 6, 1.6, 2, '#cdeeff'); } },
  'hall.0': (c, wh, t) => { const x = 204; c.save(); c.translate(0, 16); line(c, [[x, -16], [x, 26]]); c.globalAlpha = 0.16 + 0.05 * Math.sin(t * 2); ell(c, x, 42, 48, 30, '#ffe27a'); c.globalAlpha = 1; box(c, x - 32, 38, 64, 5, 2.5, '#d9a441'); poly(c, [[x - 9, 38], [x, 24], [x + 9, 38]], '#f2b632'); for (let i = -2; i <= 2; i++) { box(c, x + i * 14 - 2, 29, 4, 9, 1, '#fff6e6'); ell(c, x + i * 14, 26 + Math.sin(t * 6 + i) * 0.5, 2, 3.4, '#ffb03c'); } for (let i = -3; i <= 3; i++) ell(c, x + i * 9, 48 + (3 - Math.abs(i)) * 2.4, 2.3, 4, '#d9f1ff', true); c.restore(); },
  'hall.1': (c, wh) => { const cur = (x, d) => { c.beginPath(); c.moveTo(x, 20); c.lineTo(x + d * 30, 20); c.quadraticCurveTo(x + d * 26, wh * 0.45, x + d * 9, wh * 0.58); c.quadraticCurveTo(x + d * 17, wh * 0.8, x + d * 16, wh - 4); c.lineTo(x, wh - 4); c.closePath(); c.fillStyle = '#c9425c'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.4; c.stroke(); line(c, [[x + d * 9, 22], [x + d * 5, wh * 0.56]], 'rgba(90,20,40,.35)'); line(c, [[x + d * 19, 22], [x + d * 9, wh * 0.5]], 'rgba(90,20,40,.35)'); ell(c, x + d * 8, wh * 0.58, 6, 3, '#f2b632', true); }; cur(38, 1); cur(360, -1); },
  'hall.2': (c, wh) => { const x = 184, y = wh + 12; box(c, x - 3, y - 48, 6, 48, 2, '#d9a441'); ell(c, x, y, 12, 4, '#d9a441', true); [[0, 24, 3], [17, 18, 2], [33, 11, 1]].forEach(([dy, rx, n]) => { ell(c, x, y - 12 - dy, rx, 3.6, '#fffdf8', true); for (let i = 0; i < n; i++) { const px = x + (i - (n - 1) / 2) * 13; box(c, px - 4, y - 19 - dy, 8, 6, 2, '#b27a4a'); ell(c, px, y - 20 - dy, 5, 3.4, ['#ff9eb5', '#ffe08a', '#a8e6cf'][(i + n) % 3], true); } }); },
  'hall.3': (c, wh, t) => { const x = 288, y = 36; poly(c, [[x - 26, y - 6], [x + 26, y - 6], [x + 26, y + 26], [x, y + 36], [x - 26, y + 26]], '#8a5fb5'); poly(c, [[x - 13, y + 17], [x - 15, y + 3], [x - 7, y + 9], [x, y], [x + 7, y + 9], [x + 15, y + 3], [x + 13, y + 17]], '#ffd35a'); ell(c, x, y - 1 + Math.sin(t * 3) * 0.4, 2, 2, '#ff6f91', true); },
};
// Petits effets animés par-dessus les illustrations.
const notes = (c, x, y, t) => { for (let i = 0; i < 2; i++) { const p = (t * 0.35 + i * 0.5) % 1; c.globalAlpha = 1 - p; c.fillStyle = OUT; c.font = '700 13px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(i ? '♪' : '♫', x + i * 20 + Math.sin(t * 2 + i) * 3, y - p * 22); } c.globalAlpha = 1; };
const FX = {
  'counter.0': (c, p, y, w, t) => { steam(c, p.x, y - p.h - 2, t); c.globalAlpha = 0.18 + 0.1 * Math.sin(t * 7); ell(c, p.x, y - p.h * 0.32, 15, 12, '#ffb03c'); c.globalAlpha = 1; },
  'counter.2': (c, p, y, w, t) => { for (let r = 0; r < 3; r++) { c.globalAlpha = 0.14 + 0.1 * Math.sin(t * 2.4 + r * 2); ell(c, p.x + r * p.gap, y - p.h * 0.35, w * 0.42, p.h * 0.42, '#ffe27a'); } c.globalAlpha = 1; },
  'tea.2': (c, p, y, w, t) => steam(c, p.x, y - p.h - 2, t),
  'terrace.2': (c, p, y, w, t) => steam(c, p.x, y - p.h - 1, t),
  'terrace.3': (c, p, y, w, t) => { for (let i = 0; i < 12; i++) { const q = (t * 0.9 + i / 12) % 1; const d = i % 2 ? 1 : -1; c.globalAlpha = 0.9 * (1 - q * 0.6); ell(c, p.x + d * (2 + q * w * 0.3), y - p.h * 0.86 + q * q * p.h * 0.5 - Math.sin(q * 3.1) * 6, 1.3, 1.7, '#e6f8ff'); } c.globalAlpha = 1; },
  'hall.0': (c, p, y, w, t) => { c.globalAlpha = 0.15 + 0.05 * Math.sin(t * 2.2); ell(c, p.x, y - p.h * 0.5, w * 0.75, p.h * 0.55, '#ffe27a'); c.globalAlpha = 1; },
  'tea.3': (c, p, y, w, t) => notes(c, p.x - 10, y - p.h - 3, t),
};
const inBand = (id, layer) => SPOT[id].layer === layer;

/** Dessine les équipements possédés de la salle pour une couche donnée. */
export function drawEquip(c, s, room, layer, wh, t, H = 0) {
  for (let n = 0; n < 4; n++) {
    const id = `${room}.${n}`; if (!s.equip[id] || !inBand(id, layer)) continue;
    const im = img(`equip_${room}_${n}`);
    if (im) { const p = SPOT[id]; const w = (im.width / im.height) * p.h; const y = p.bottom != null ? H + p.bottom : p.abs ?? wh + p.y; if (p.inScene !== false) { for (let r = 0; r < (p.repeat || 1); r++) c.drawImage(im, p.x + r * (p.gap || 0) - w / 2, y - p.h, w, p.h); for (const ax of p.also || []) c.drawImage(im, ax - w / 2, y - p.h, w, p.h);
      FX[id]?.(c, p, y, w, t); } } else DRAW[id]?.(c, wh, t);
  }
}
/** Tapis rouge de la scène royale (au sol, sous les personnages). */
export function drawCarpet(c, y) { c.fillStyle = '#c9425c'; c.fillRect(0, y - 9, 226, 20); c.fillStyle = '#f2b632'; c.fillRect(0, y - 9, 226, 2.5); c.fillRect(0, y + 8.5, 226, 2.5); }
export function drawParasol(c, x, y, accent) {
  line(c, [[x, y], [x, y - 44]], OUT, 3); line(c, [[x, y], [x, y - 44]], '#fff6e6', 1.4);
  c.save(); c.beginPath(); c.moveTo(x - 25, y - 38); c.quadraticCurveTo(x, y - 66, x + 25, y - 38); c.closePath(); c.fillStyle = '#fffdf8'; c.fill(); c.clip();
  c.fillStyle = accent; for (const k of [-1, 0, 1]) { c.beginPath(); c.moveTo(x, y - 60); c.lineTo(x + k * 18 - 4.5, y - 36); c.lineTo(x + k * 18 + 4.5, y - 36); c.closePath(); c.fill(); }
  c.restore(); c.beginPath(); c.moveTo(x - 25, y - 38); c.quadraticCurveTo(x, y - 66, x + 25, y - 38); c.closePath(); c.strokeStyle = OUT; c.lineWidth = 1.4; c.stroke();
}
