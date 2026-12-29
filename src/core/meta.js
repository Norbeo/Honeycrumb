// Objectifs guidés, missions quotidiennes, connexion quotidienne, succès.
import { GOALS, DAILY_POOL, DAILY_REWARD, DAILY_ALL_HONEY, LOGIN_REWARDS, ACHIEVEMENTS, EQUIPMENT, endlessGoal } from '../data/content.js';
import { totalIncome, addCoins, level, hasRoom, staffLevel, achCount, guestCount } from './econ.js';
import { STAFF } from '../data/content.js';

export function dateKey(now = Date.now()) {
  const d = new Date(now);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function dayNumber(key) { const [y, m, d] = key.split('-').map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 86400000); }
function seededPick(seed, arr, n) {
  let x = seed % 2147483647 || 1; const pool = [...arr]; const out = [];
  while (out.length < n && pool.length) { x = (x * 48271) % 2147483647; out.push(pool.splice(x % pool.length, 1)[0]); }
  return out;
}

export function getStat(s, name) {
  if (name === 'lifeEarned') return s.lifeEarned;
  if (name === 'stars') return s.stars;
  if (name === 'guests') return guestCount(s);
  return s.stats[name] || 0;
}

// ---------- Objectifs guidés ----------
export function goalProgress(s, g) {
  switch (g.type) {
    case 'taps': return s.stats.taps;
    case 'level': return level(s, g.product);
    case 'equip': return Object.keys(s.equip).length;
    case 'equipAll': return EQUIPMENT.filter((e) => e.room === g.room && s.equip[e.id]).length;
    case 'staff': return STAFF.filter((x) => staffLevel(s, x.id) > 0).length;
    case 'staffLv': return STAFF.reduce((a, x) => a + staffLevel(s, x.id), 0);
    case 'income': return totalIncome(s, 0);
    case 'room': return Object.keys(s.rooms).length;
    case 'golden': return s.stats.goldenTaps;
    case 'served': return s.stats.served;
    case 'daily': return s.stats.dailyClaims;
    case 'life': return s.lifeEarned;
    case 'stars': return s.stars;
    case 'ach': return achCount(s);
    case 'guests': return guestCount(s);
    case 'style': return s.stats.styled;
    case 'deliv': return s.stats.delivSent;
    default: return 0;
  }
}
export const currentGoal = (s) => GOALS[s.goalIdx] || endlessGoal(s.goalIdx - GOALS.length);
export const goalReady = (s) => { const g = currentGoal(s); return !!g && goalProgress(s, g) >= g.target; };
export function rewardText(s, r, now = 0) { return grantPreview(s, r, now); }
export function grantPreview(s, r, now = 0) {
  return { coins: r.coinsSec ? Math.max(r.min || 0, totalIncome(s, now) * r.coinsSec) : 0, honey: r.honey || 0 };
}
export function grant(s, r, now = 0) {
  const g = grantPreview(s, r, now);
  if (g.coins) addCoins(s, g.coins);
  if (g.honey) s.honey += g.honey;
  return g;
}
export function claimGoal(s, now = 0) {
  if (!goalReady(s)) return null;
  const g = currentGoal(s); const got = grant(s, g.reward, now);
  s.goalIdx++;
  return { goal: g, got };
}

// ---------- Missions quotidiennes ----------
export function refreshDaily(s, now = Date.now()) {
  const key = dateKey(now);
  if (s.daily.key === key) return false;
  const seed = dayNumber(key) * 7919 + 13;
  const picks = seededPick(seed, DAILY_POOL, 3);
  const income = totalIncome(s, 0);
  s.daily = {
    key, allClaimed: false,
    missions: picks.map((m) => {
      if (m.stat === 'earnedMin') return { id: m.id, stat: 'lifeEarned', base: s.lifeEarned, target: Math.max(2000, income * 60 * m.target), claimed: false };
      return { id: m.id, stat: m.stat, base: getStat(s, m.stat), target: m.target, claimed: false };
    }),
  };
  return true;
}
export const missionProgress = (s, m) => Math.max(0, getStat(s, m.stat) - m.base);
export const missionReady = (s, m) => !m.claimed && missionProgress(s, m) >= m.target;
export function claimMission(s, idx, now = 0) {
  const m = s.daily.missions[idx];
  if (!m || !missionReady(s, m)) return null;
  m.claimed = true; s.stats.dailyClaims++;
  const got = grant(s, DAILY_REWARD, now);
  let bonus = 0;
  if (!s.daily.allClaimed && s.daily.missions.every((x) => x.claimed)) { s.daily.allClaimed = true; s.honey += DAILY_ALL_HONEY; bonus = DAILY_ALL_HONEY; }
  return { got, bonus };
}

// ---------- Connexion quotidienne (cycle de 7 jours) ----------
export function loginState(s, now = Date.now()) {
  const key = dateKey(now);
  const canClaim = s.login.claimedKey !== key;
  let streak = s.login.streak;
  if (canClaim && s.login.lastKey && dayNumber(key) - dayNumber(s.login.lastKey) > 1) streak = 0;
  return { key, canClaim, nextDay: (streak % 7) + 1, streak };
}
export function claimLogin(s, now = Date.now()) {
  const st = loginState(s, now);
  if (!st.canClaim) return null;
  const reward = LOGIN_REWARDS[st.nextDay - 1];
  const got = grant(s, reward, now);
  if (s.vip) { s.honey += 5; got.honey += 5; }
  s.login = { lastKey: st.key, streak: st.streak + 1, claimedKey: st.key };
  return { day: st.nextDay, got };
}
export function trackDay(s, now = Date.now()) {
  const key = dateKey(now);
  if (!s.stats.lastDayKey) { s.stats.lastDayKey = key; return; }
  if (s.stats.lastDayKey !== key) { s.stats.lastDayKey = key; s.stats.daysPlayed++; }
}

// ---------- Succès ----------
export function achProgress(s, a) { return getStat(s, a.stat); }
/** Renvoie la liste des succès nouvellement obtenus (le bonus de miel est versé immédiatement). */
export function checkAchievements(s) {
  const out = [];
  for (const a of ACHIEVEMENTS) {
    if (!s.ach[a.id] && achProgress(s, a) >= a.target) { s.ach[a.id] = true; s.honey += a.honey; out.push(a); }
  }
  return out;
}
