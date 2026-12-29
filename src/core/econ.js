// Moteur d'économie : fonctions pures + actions qui modifient l'état passé en paramètre.
// Utilisé tel quel par le jeu (navigateur) ET par la simulation (Node).
import {
  CFG, MILESTONES, PRODUCTS, ROOMS, EQUIPMENT, STAFF, STAFF_MAX, STAFF_BONUS, HERITAGE,
  PRODUCT_BY_ID, ROOM_BY_ID, STAFF_BY_ID, EQUIP_BY_ID, ACHIEVEMENTS, SKINS, PETS,
} from '../data/content.js';

export const level = (s, id) => s.products[id] || 0;
export const hasRoom = (s, id) => !!s.rooms[id];
export const staffLevel = (s, id) => s.staff[id] || 0;
export const heritage = (s, id) => s.stars >= HERITAGE.find((h) => h.id === id).stars;

export function milestoneMult(lv) {
  let m = 1;
  for (const l of MILESTONES) { if (lv >= l) m *= 2; else break; }
  return m;
}
export function nextMilestone(lv) { return MILESTONES.find((l) => lv < l) || null; }

export function costMult(s) { return heritage(s, 'cheap') ? 0.9 : 1; }

/** Coût pour acheter n niveaux supplémentaires du produit p. */
export function costForN(s, p, n) {
  const g = p.growth;
  return p.cost * Math.pow(g, level(s, p.id)) * (Math.pow(g, n) - 1) / (g - 1) * costMult(s);
}
export function maxBuyable(s, p) {
  const base = p.cost * Math.pow(p.growth, level(s, p.id)) * costMult(s);
  if (s.coins < base) return 0;
  let n = Math.floor(Math.log(1 + (s.coins * (p.growth - 1)) / base) / Math.log(p.growth));
  while (n > 0 && costForN(s, p, n) > s.coins) n--;
  return Math.max(0, n);
}

export function roomMult(s, roomId) {
  let m = 1;
  for (const e of EQUIPMENT) if (e.room === roomId && s.equip[e.id]) m *= e.mult;
  for (const st of STAFF) if (st.room === roomId) m *= 1 + STAFF_BONUS * staffLevel(s, st.id);
  return m;
}
export const specialMult = (s, id) => (s.special.id === id ? CFG.specialMult : 1);
export function roomBase(s, roomId) {
  let t = 0;
  for (const id of ROOM_BY_ID[roomId].products) {
    const p = PRODUCT_BY_ID[id]; const lv = level(s, id);
    if (lv > 0) t += lv * p.income * milestoneMult(lv) * specialMult(s, id);
  }
  return t;
}
export function achCount(s) { return Object.keys(s.ach).length; }
export const guestCount = (s) => Object.keys(s.guests).length;
export const isRegular = (s, id) => (s.guests[id] || 0) >= CFG.guestRegular;
/** Points du carnet : 1 par client rencontré, 1 de plus par habitué. */
export function guestPoints(s) { let n = 0; for (const id in s.guests) n += s.guests[id] >= CFG.guestRegular ? 2 : 1; return n; }
/** Note un pourboire dans le carnet. Renvoie 'new', 'regular' ou null ; 1 miel à chaque étape. */
export function meetGuest(s, id) {
  if (!id) return null;
  const n = (s.guests[id] || 0) + 1; if (n > CFG.guestRegular) return null;
  s.guests[id] = n; const step = n === 1 ? 'new' : n === CFG.guestRegular ? 'regular' : null;
  if (step) s.honey += 1;
  return step;
}
export const statOf = (s, name) => (name === 'stars' ? s.stars : name === 'guests' ? guestCount(s) : s.stats[name] || 0);
export const styleOwned = (s, kind, it) => !!(it.free || s.style.own[`${kind}.${it.id}`] || (it.need && statOf(s, it.need.stat) >= it.need.n));
/** Nombre de tenues et compagnons obtenus (la tenue de base ne compte pas). */
export function styleCount(s) { let n = 0; for (const x of SKINS) if (!x.free && styleOwned(s, 'skin', x)) n++; for (const x of PETS) if (styleOwned(s, 'pet', x)) n++; return n; }
export function comboMult(n) { return Math.min(CFG.comboMax, 1 + CFG.comboStep * Math.max(0, n - 1)); }
export function rushActive(s, now) { return s.rushUntil > now; }

/** Multiplicateur global permanent (sans le boost temporaire). */
export function permMult(s) {
  let m = (1 + CFG.starBonus * s.stars) * (1 + CFG.achBonus * achCount(s)) * (1 + CFG.guestBonus * guestPoints(s)) * (1 + CFG.styleBonus * styleCount(s));
  if (s.perm.goldenWhisk) m *= CFG.goldenWhiskMult;
  if (s.perm.starter) m *= CFG.starterMult;
  return m;
}
export function globalMult(s, now = 0) { return permMult(s) * (rushActive(s, now) ? CFG.rushMult : 1); }

export function roomIncome(s, roomId, now = 0) {
  if (!hasRoom(s, roomId)) return 0;
  return roomBase(s, roomId) * roomMult(s, roomId) * globalMult(s, now);
}
export function totalIncome(s, now = 0) {
  let t = 0;
  for (const r of ROOMS) t += roomIncome(s, r.id, now);
  return t;
}
/** Clients par seconde dans une salle (visuel + stat "servis"). */
export function arrivalRate(s, roomId) {
  const n = ROOM_BY_ID[roomId].products.filter((id) => level(s, id) > 0).length;
  return 0.45 + 0.12 * n;
}
export function payPerCustomer(s, roomId, now = 0) { return roomIncome(s, roomId, now) / arrivalRate(s, roomId); }
export function tipValue(s, roomId, now = 0) {
  return payPerCustomer(s, roomId, now) * CFG.tipRatio * (heritage(s, 'tips') ? 2 : 1);
}

// ---------- Avancement du temps ----------
export function tick(s, dt, now = 0) {
  const gain = totalIncome(s, now) * dt;
  s.coins += gain; s.runEarned += gain; s.lifeEarned += gain;
  for (const r of ROOMS) if (hasRoom(s, r.id)) s.stats.served += arrivalRate(s, r.id) * dt;
  s.stats.playSeconds += dt;
  return gain;
}

export function offlineCap(s) { return CFG.offlineBaseCap + (heritage(s, 'offline1') ? 3600 : 0); }
export function offlineEff(s) { return CFG.offlineEff + (heritage(s, 'offline2') ? 0.25 : 0); }
export function computeOffline(s, elapsedSec) {
  const cap = offlineCap(s);
  const seconds = Math.max(0, Math.min(elapsedSec, cap));
  const gain = totalIncome(s, 0) * seconds * offlineEff(s);
  return { seconds, gain, capped: elapsedSec > cap, cap };
}
export function addCoins(s, amount) { s.coins += amount; s.runEarned += amount; s.lifeEarned += amount; }

// ---------- Achats ----------
export function buyProduct(s, id, mode = 1) {
  const p = PRODUCT_BY_ID[id];
  if (!hasRoom(s, p.room)) return 0;
  const n = mode === 'max' ? maxBuyable(s, p) : mode;
  if (n < 1) return 0;
  const cost = costForN(s, p, n);
  if (cost > s.coins) return 0;
  s.coins -= cost; s.products[id] = level(s, id) + n; s.stats.levelsBought += n;
  return n;
}
/** Nombre de niveaux effectivement achetables pour afficher le prix du bouton. */
export function previewBuy(s, id, mode) {
  const p = PRODUCT_BY_ID[id];
  const n = mode === 'max' ? Math.max(1, maxBuyable(s, p)) : mode;
  return { n, cost: costForN(s, p, n), ok: costForN(s, p, n) <= s.coins };
}
export function buyEquip(s, id) {
  const e = EQUIP_BY_ID[id];
  if (s.equip[id] || !hasRoom(s, e.room) || s.coins < e.cost) return false;
  s.coins -= e.cost; s.equip[id] = true; s.stats.equipBought++;
  return true;
}
export function staffCost(s, id) {
  const st = STAFF_BY_ID[id];
  return st.baseCost * Math.pow(st.growth, staffLevel(s, id));
}
export function upgradeStaff(s, id) {
  const st = STAFF_BY_ID[id]; const lv = staffLevel(s, id);
  if (!hasRoom(s, st.room) || lv >= STAFF_MAX) return false;
  const c = staffCost(s, id);
  if (s.coins < c) return false;
  s.coins -= c; s.staff[id] = lv + 1; s.stats.staffUps++;
  return true;
}
export function unlockRoom(s, id) {
  const r = ROOM_BY_ID[id];
  if (hasRoom(s, id)) return false;
  const prev = ROOMS[r.index - 1];
  if (!prev || !hasRoom(s, prev.id) || s.coins < r.cost) return false;
  s.coins -= r.cost; s.rooms[id] = true; s.products[r.products[0]] = 1;
  s.stats.roomsMax = Math.max(s.stats.roomsMax, Object.keys(s.rooms).length);
  return true;
}

// ---------- Rénovation (prestige) ----------
// Étoiles totales possibles = f(gains cumulés de toute la partie) ; on touche la différence avec celles déjà possédées.
export function starsPossible(s) { return Math.floor(Math.cbrt(s.lifeEarned / CFG.starDivisor)); }
/** Avancement (0..1) vers la prochaine étoile. */
export function starProgress(s) {
  const n = Math.max(starsPossible(s), s.stars); const a = CFG.starDivisor * n ** 3; const b = CFG.starDivisor * (n + 1) ** 3;
  return Math.max(0, Math.min(1, (s.lifeEarned - a) / (b - a)));
}
/** Une amélioration (équipement ou nouvelle embauche) est-elle abordable dans cette salle ? */
export function upgradeAvailable(s, roomId) {
  if (!hasRoom(s, roomId)) return false;
  return EQUIPMENT.some((e) => e.room === roomId && !s.equip[e.id] && s.coins >= e.cost)
    || STAFF.some((x) => x.room === roomId && !staffLevel(s, x.id) && s.coins >= x.baseCost);
}
/** Cumule deux absences sans dépasser le plafond (gains non récupérés + nouvelle absence). */
export function mergeOffline(a, b) {
  if (!a) return b;
  const cap = Math.max(a.cap, b.cap); const room = Math.max(0, cap - a.seconds); const used = Math.min(room, b.seconds);
  return { seconds: a.seconds + used, gain: a.gain + (b.seconds > 0 ? b.gain * (used / b.seconds) : 0), capped: a.capped || b.capped || used < b.seconds, cap };
}
export function starsOnReset(s) { return Math.max(0, starsPossible(s) - s.stars); }
export function renovate(s) {
  const gain = starsOnReset(s);
  if (gain < 1) return 0;
  s.stars += gain; s.stats.prestiges++;
  s.coins = CFG.startCoins + (heritage(s, 'head') ? 2000 : 0);
  s.runEarned = 0; s.products = { roll: 1 }; s.rooms = { counter: true }; s.equip = {}; s.staff = {};
  return gain;
}

// ---------- Boosts & bonus ----------
export function addRush(s, now, seconds) {
  const left = Math.max(0, s.rushUntil - now) / 1000;
  s.rushUntil = now + Math.min(CFG.rushCapSeconds, left + seconds) * 1000;
}
export function warpCoins(s, now) { return totalIncome(s, 0) * CFG.warpSeconds; }
export function goldenReward(s, now) { return Math.max(50, totalIncome(s, now) * CFG.goldenSeconds); }

/** Prochain objet le plus rentable (utilisé par le bot de simulation). */
export function bestPurchase(s) {
  const base = totalIncome(s, 0);
  let best = null;
  // Un joueur débloque une salle dès qu'il le peut.
  for (const r of ROOMS) {
    const prev = ROOMS[r.index - 1];
    if (r.index > 0 && !hasRoom(s, r.id) && hasRoom(s, prev.id) && s.coins >= r.cost) return { kind: 'room', id: r.id, cost: r.cost, gain: 0, score: 0 };
  }
  const consider = (kind, id, cost, apply) => {
    if (cost > s.coins * 1.0001 + 1e-9) { /* inabordable */ }
    const snap = JSON.stringify([s.products, s.equip, s.staff, s.rooms]);
    apply(true);
    const gain = totalIncome(s, 0) - base;
    const [p, e, st, r] = JSON.parse(snap);
    s.products = p; s.equip = e; s.staff = st; s.rooms = r;
    if (gain <= 0) return;
    const score = cost / gain; // secondes de retour sur investissement
    if (!best || score < best.score) best = { kind, id, cost, gain, score };
  };
  for (const p of PRODUCTS) if (hasRoom(s, p.room)) consider('product', p.id, costForN(s, p, 1), () => { s.products[p.id] = level(s, p.id) + 1; });
  for (const e of EQUIPMENT) if (!s.equip[e.id] && hasRoom(s, e.room)) consider('equip', e.id, e.cost, () => { s.equip[e.id] = true; });
  for (const st of STAFF) if (hasRoom(s, st.room) && staffLevel(s, st.id) < STAFF_MAX) consider('staff', st.id, staffCost(s, st.id), () => { s.staff[st.id] = staffLevel(s, st.id) + 1; });
  for (const r of ROOMS) {
    const prev = ROOMS[r.index - 1];
    if (r.index > 0 && !hasRoom(s, r.id) && hasRoom(s, prev.id)) consider('room', r.id, r.cost, () => { s.rooms[r.id] = true; s.products[r.products[0]] = 1; });
  }
  return best;
}
export { ACHIEVEMENTS };
