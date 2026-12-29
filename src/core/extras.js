// Personnalisation (tenues, compagnons, ambiances), livraisons et recette du jour. Aucune dépendance navigateur.
import { SKINS, PETS, AMBIENCES, DELIVERIES, PRODUCTS, CFG } from '../data/content.js';
import { totalIncome, addCoins, level, styleOwned, statOf } from './econ.js';
import { dateKey } from './meta.js';

export const STYLE = { skin: SKINS, pet: PETS, amb: AMBIENCES };
const item = (kind, id) => STYLE[kind]?.find((x) => x.id === id);

export function buyStyle(s, kind, id) {
  const it = item(kind, id); if (!it || !it.honey || styleOwned(s, kind, it) || s.honey < it.honey) return false;
  s.honey -= it.honey; s.style.own[`${kind}.${id}`] = true; wear(s, kind, id); return true;
}
/** Met (ou retire, avec id vide) une tenue, un compagnon ou une ambiance. */
export function wear(s, kind, id) {
  if (id) { const it = item(kind, id); if (!it || !styleOwned(s, kind, it)) return false; }
  s.style[kind] = id || (kind === 'skin' ? 'baker' : ''); s.stats.styled = 1; return true;
}
export function cleanName(v) { return String(v || '').replace(/[<>&"'`\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 18); }
export function rename(s, v) { s.style.name = cleanName(v); s.stats.styled = 1; return s.style.name; }
/** Éléments gagnés en jouant (non achetés) depuis le dernier appel. */
export function newStyles(s) {
  const out = [];
  for (const kind of Object.keys(STYLE)) for (const it of STYLE[kind]) { const k = `${kind}.${it.id}`; if (it.need && !s.style.seen[k] && statOf(s, it.need.stat) >= it.need.n) { s.style.seen[k] = true; out.push({ kind, id: it.id }); } }
  return out;
}

// ---------- Livraisons ----------
export const delivSlots = (s) => 1 + (s.stats.roomsMax >= 3 ? 1 : 0) + (s.stars >= 25 ? 1 : 0);
export function delivReward(s, d) { return { coins: Math.max(100, totalIncome(s, 0) * d.coinsSec), honey: d.honey }; }
export function sendDelivery(s, slot, id, now) {
  const d = DELIVERIES.find((x) => x.id === id); if (!d || slot < 0 || slot >= delivSlots(s) || s.deliv[slot]) return false;
  s.deliv[slot] = { id, start: now, end: now + d.sec * 1000 }; s.stats.delivSent = (s.stats.delivSent || 0) + 1; return true;
}
export const delivReady = (s, slot, now) => !!s.deliv[slot] && now >= s.deliv[slot].end;
export const anyDelivReady = (s, now) => s.deliv.some((x, i) => delivReady(s, i, now));
export const delivIdle = (s) => { for (let i = 0; i < delivSlots(s); i++) if (!s.deliv[i]) return true; return false; };
export function claimDelivery(s, slot, now) {
  if (!delivReady(s, slot, now)) return null;
  const d = DELIVERIES.find((x) => x.id === s.deliv[slot].id); s.deliv[slot] = null; if (!d) return null;
  const r = delivReward(s, d); addCoins(s, r.coins); s.honey += r.honey; s.stats.delivDone = (s.stats.delivDone || 0) + 1; return r;
}

// ---------- Recette du jour ----------
/** Une recette déjà connue rapporte le double pendant la journée. Renvoie true si elle vient de changer. */
export function refreshSpecial(s, now) {
  const key = dateKey(now); if (s.special.key === key) return false;
  const known = PRODUCTS.filter((p) => level(s, p.id) > 0); if (known.length < CFG.specialMin) return false;
  let x = 7; for (const ch of key) x = (x * 31 + ch.charCodeAt(0)) % 100003;
  const pool = known.length > 1 ? known.filter((p) => p.id !== s.special.id) : known;
  s.special = { key, id: pool[x % pool.length].id }; return true;
}

// ---------- Compagnon ----------
export const petReady = (s, now) => !!s.style.pet && now - (s.style.petAt || 0) >= CFG.petCooldown * 1000;
export function cuddle(s, now) { if (!petReady(s, now)) return 0; s.style.petAt = now; const c = Math.max(10, totalIncome(s, 0) * CFG.petSeconds); addCoins(s, c); s.stats.cuddles = (s.stats.cuddles || 0) + 1; return c; }
