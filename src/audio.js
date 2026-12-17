// Effets sonores synthétisés (aucun fichier audio) : doux, courts, façon xylophone.
let ctx = null; let enabled = true;
export function setSoundEnabled(v) { enabled = v; }
function ac() {
  if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function note(freq, start, dur, vol = 0.12, type = 'sine') {
  const c = ac(); if (!c) return;
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.value = freq;
  const t0 = c.currentTime + start;
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
const SFX = {
  coin: () => { note(880, 0, 0.12, 0.07); note(1320, 0.05, 0.14, 0.06); },
  tap: () => { note(660, 0, 0.08, 0.1, 'triangle'); },
  buy: () => { note(523, 0, 0.1, 0.1); note(659, 0.07, 0.12, 0.1); },
  level: () => { [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.08, 0.2, 0.1)); },
  golden: () => { [784, 988, 1175, 1568].forEach((f, i) => note(f, i * 0.07, 0.25, 0.1)); },
  reward: () => { [659, 784, 988].forEach((f, i) => note(f, i * 0.09, 0.22, 0.1)); },
  error: () => { note(220, 0, 0.15, 0.08, 'square'); },
  reno: () => { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => note(f, i * 0.09, 0.3, 0.1)); },
};
export function sfx(name) { if (enabled && SFX[name]) { try { SFX[name](); } catch { /* audio indisponible */ } } }
