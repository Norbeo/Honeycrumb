import { CFG } from '../data/content.js';

export const SAVE_VERSION = 1;

export function newState(now = Date.now()) {
  return {
    v: SAVE_VERSION,
    coins: CFG.startCoins, honey: 0, stars: 0,
    runEarned: 0, lifeEarned: 0,
    products: { roll: 1 }, rooms: { counter: true }, equip: {}, staff: {},
    rushUntil: 0,
    perm: { starter: false, goldenWhisk: false },
    vip: false,
    stats: {
      served: 0, taps: 0, levelsBought: 0, goldenTaps: 0, staffUps: 0, equipBought: 0,
      adsWatched: 0, prestiges: 0, daysPlayed: 1, roomsMax: 1, dailyClaims: 0, playSeconds: 0, comboMax: 0, delivSent: 0, delivDone: 0, styled: 0,
    },
    goalIdx: 0,
    daily: { key: '', missions: [], allClaimed: false },
    login: { lastKey: '', streak: 0, claimedKey: '' },
    ach: {},
    guests: {}, // carnet : nombre de pourboires par client (plafonné au palier « habitué »)
    style: { name: '', skin: 'baker', pet: '', amb: '', own: {}, seen: {}, petAt: 0 },
    deliv: [null, null, null],
    special: { key: '', id: '' }, // recette du jour
    offlinePending: null, // gains hors ligne pas encore récupérés (survit à la fermeture de l'appli)
    settings: { sound: true, music: true, haptics: true, lang: 'auto', buy: 1 },
    grants: {}, // identifiants d'achats déjà crédités (anti double-crédit)
    lastSeen: now, created: now,
  };
}

/** Complète une sauvegarde ancienne avec les champs manquants (migration douce). */
export function migrate(raw, now = Date.now()) {
  const base = newState(now);
  if (!raw || typeof raw !== 'object') return base;
  const s = { ...base, ...raw };
  s.stats = { ...base.stats, ...(raw.stats || {}) };
  s.perm = { ...base.perm, ...(raw.perm || {}) };
  s.settings = { ...base.settings, ...(raw.settings || {}) };
  s.daily = { ...base.daily, ...(raw.daily || {}) };
  s.login = { ...base.login, ...(raw.login || {}) };
  for (const k of ['coins', 'honey', 'stars', 'runEarned', 'lifeEarned']) if (!Number.isFinite(s[k])) s[k] = base[k];
  s.products = { ...(raw.products || {}) };
  if (!s.products.roll) s.products.roll = 1;
  s.rooms = { counter: true, ...(raw.rooms || {}) };
  for (const k of ['equip', 'staff', 'ach', 'grants', 'guests']) s[k] = s[k] && typeof s[k] === 'object' ? { ...s[k] } : {};
  for (const k of Object.keys(s.products)) if (!Number.isFinite(s.products[k])) delete s.products[k];
  if (!s.products.roll) s.products.roll = 1;
  s.style = { ...base.style, ...(raw.style || {}) }; s.style.own = { ...(s.style.own || {}) }; s.style.seen = { ...(s.style.seen || {}) };
  s.special = { ...base.special, ...(raw.special || {}) };
  s.deliv = [0, 1, 2].map((i) => { const d = Array.isArray(raw.deliv) ? raw.deliv[i] : null; return d && Number.isFinite(d.end) ? { ...d } : null; });
  s.v = SAVE_VERSION;
  return s;
}
