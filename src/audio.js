// Sons synthétisés (aucun fichier audio) : effets façon xylophone + petite boîte à musique en boucle.
let ctx = null; let enabled = true; let music = true; let unlocked = false; let timer = null; let nextAt = 0; let step = 0;

function ac() {
  if (!unlocked) return null;
  if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
  return ctx;
}
function noteAt(c, freq, t0, dur, vol, type = 'sine') {
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
function note(freq, start, dur, vol = 0.12, type = 'sine') { const c = ac(); if (c && c.state === 'running') noteAt(c, freq, c.currentTime + start, dur, vol, type); }

const SFX = {
  coin: () => { note(880, 0, 0.12, 0.04); note(1320, 0.05, 0.14, 0.035); },
  tap: (n = 1) => { note(660 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, Math.max(0, n - 1))] / 12), 0, 0.09, 0.1, 'triangle'); }, // monte la gamme avec l'enchaînement
  purr: () => { [330, 392, 494].forEach((f, i) => note(f, i * 0.09, 0.22, 0.07)); },
  buy: () => { note(523, 0, 0.1, 0.1); note(659, 0.07, 0.12, 0.1); },
  level: () => { [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.08, 0.2, 0.1)); },
  golden: () => { [784, 988, 1175, 1568].forEach((f, i) => note(f, i * 0.07, 0.25, 0.1)); },
  reward: () => { [659, 784, 988].forEach((f, i) => note(f, i * 0.09, 0.22, 0.1)); },
  error: () => { note(220, 0, 0.15, 0.05, 'triangle'); },
  reno: () => { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => note(f, i * 0.09, 0.3, 0.1)); },
};
export function sfx(name, arg) { if (enabled && SFX[name]) { try { SFX[name](arg); } catch { /* audio indisponible */ } } }

// ---------- Musique : 8 mesures d'accords arpégés, mélodie tirée au hasard dans l'accord ----------
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const CHORDS = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [60, 64, 67, 71], [52, 55, 59, 62], [53, 57, 60, 64], [55, 59, 62, 67]];
const STEP = 0.3; // durée d'une croche (s)
function schedule() {
  const c = ctx; if (!c || c.state !== 'running') return;
  if (nextAt < c.currentTime) nextAt = c.currentTime + 0.1;
  while (nextAt < c.currentTime + 0.7) {
    const ch = CHORDS[Math.floor(step / 8) % CHORDS.length]; const i = step % 8;
    if (i === 0) noteAt(c, hz(ch[0] - 12), nextAt, 1.8, 0.03, 'triangle');
    noteAt(c, hz(ch[[0, 2, 1, 3, 2, 1, 3, 2][i]]), nextAt, 0.7, 0.014);
    if ((i === 0 || i === 3 || i === 6) && Math.random() < 0.6) noteAt(c, hz(ch[Math.floor(Math.random() * 4)] + 12), nextAt, 1, 0.022);
    step++; nextAt += STEP;
  }
}
function syncMusic() {
  if (music && unlocked && !timer) timer = setInterval(schedule, 250);
  if (!music && timer) { clearInterval(timer); timer = null; }
}
export function setSoundEnabled(v) { enabled = v; }
export function setMusicEnabled(v) { music = v; syncMusic(); }
export function unlockAudio() { unlocked = true; const c = ac(); if (c && c.state === 'suspended') c.resume().catch(() => {}); syncMusic(); }
/** Coupe tout quand l'appli passe en arrière-plan. */
export function pauseAudio(p) { if (ctx) (p ? ctx.suspend() : ctx.resume()).catch(() => {}); }
