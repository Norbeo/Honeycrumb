// Ambiances légères qui flottent dans la salle. Tout est calculé à partir du temps : aucune particule à gérer.
import { ell } from './draw.js';
const COL = { petals: ['#ffb7cf', '#ff9dbd', '#ffd3e0'], leaves: ['#e8853a', '#d9602f', '#f2b13f'], hearts: ['#ff7fa0', '#ffa8bf'] };
const fr = (v) => v - Math.floor(v);
export function drawAmbience(c, id, t, W, H) {
  if (!id) return; c.save();
  for (let i = 0; i < (id === 'snow' ? 26 : 16); i++) {
    const a = fr(i * 0.618), b = fr(i * 0.381 + 0.13), sp = 0.05 + b * 0.05;
    if (id === 'fireflies') { const g = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7); const x = a * W + Math.sin(t * 0.5 + i) * 18, y = H * (0.12 + b * 0.75) + Math.cos(t * 0.7 + i * 2) * 10; c.globalAlpha = g * 0.28; ell(c, x, y, 6, 6, '#ffe96b'); c.globalAlpha = g; ell(c, x, y, 1.7, 1.7, '#fffbd0'); continue; }
    const up = id === 'bubbles' || id === 'hearts'; const q = fr(t * sp + b); const y = (up ? 1 - q : q) * (H + 20) - 10; const x = fr(a + Math.sin(t * 0.6 + i) * 0.03) * W;
    c.globalAlpha = Math.min(1, Math.min(q, 1 - q) * 8) * 0.85;
    if (id === 'snow') { const r = 2 + b * 2.2; ell(c, x, y, r + 0.7, r + 0.7, 'rgba(120,150,205,.45)'); ell(c, x, y, r, r, '#fff'); }
    else if (id === 'bubbles') { const r = 3 + b * 4; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,.22)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 0.9; c.stroke(); ell(c, x - r * 0.35, y - r * 0.35, r * 0.22, r * 0.22, '#fff'); }
    else if (id === 'hearts') { const k = 0.8 + b * 0.6; c.fillStyle = COL.hearts[i % 2]; c.beginPath(); c.arc(x - 2.2 * k, y, 2.6 * k, 0, 7); c.arc(x + 2.2 * k, y, 2.6 * k, 0, 7); c.moveTo(x + 4.6 * k, y + 1.2 * k); c.lineTo(x, y + 6 * k); c.lineTo(x - 4.6 * k, y + 1.2 * k); c.lineTo(x, y - 1.2 * k); c.closePath(); c.fill(); }
    else { c.save(); c.translate(x, y); c.rotate(t * (0.6 + b) + i); c.beginPath(); c.ellipse(0, 0, 3.4, id === 'leaves' ? 1.7 : 2.1, 0, 0, Math.PI * 2); c.fillStyle = COL[id][i % 3]; c.fill(); c.restore(); }
  }
  c.restore();
}
