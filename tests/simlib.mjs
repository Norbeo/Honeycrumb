// Simulation d'économie : un "bot" joue plusieurs jours avec un profil de joueur.
import { newState } from '../src/core/state.js';
import * as E from '../src/core/econ.js';
import * as M from '../src/core/meta.js';
import { ROOMS, CFG } from '../src/data/content.js';

export const PROFILES = {
  // sessions/jour, minutes par session, taps/s, pubs/jour (hors-ligne x2 + boost)
  casual:   { sessions: 3, minutes: 5,  tapRate: 1.0, ads: 2, renoMinGain: 1.0 },
  engaged:  { sessions: 6, minutes: 8,  tapRate: 1.5, ads: 4, renoMinGain: 1.0 },
  hardcore: { sessions: 12, minutes: 10, tapRate: 2.0, ads: 6, renoMinGain: 1.0 },
};

function spend(s, now) {
  let guard = 0;
  while (guard++ < 400) {
    const b = E.bestPurchase(s);
    if (!b || b.cost > s.coins) return;
    if (b.kind === 'product') E.buyProduct(s, b.id, 1);
    else if (b.kind === 'equip') E.buyEquip(s, b.id);
    else if (b.kind === 'staff') E.upgradeStaff(s, b.id);
    else if (b.kind === 'room') E.unlockRoom(s, b.id);
  }
}
function meta(s, now) {
  M.refreshDaily(s, now);
  M.claimLogin(s, now);
  while (M.claimGoal(s, now)) { /* chaîne d'objectifs */ }
  s.daily.missions.forEach((_, i) => M.claimMission(s, i, now));
  M.checkAchievements(s);
}

export function simulate(profileName, days, opts = {}) {
  const P = { ...PROFILES[profileName], ...opts };
  const t0 = new Date(2026, 0, 1, 6, 0, 0).getTime();
  const s = newState(t0);
  const log = []; const marks = {};
  let now = t0; let adsToday = 0; let dayIdx = 0; let playedSec = 0;
  const mark = (k) => { if (marks[k] === undefined) marks[k] = { day: +(((now - t0) / 86400000)).toFixed(2), play: Math.round(playedSec / 60) }; };
  const sessionGap = (16 * 3600) / P.sessions; // sessions réparties sur 16 h éveillées
  for (let d = 0; d < days; d++) {
    adsToday = 0;
    const dayStart = t0 + d * 86400000;
    for (let k = 0; k < P.sessions; k++) {
      const start = dayStart + k * sessionGap * 1000;
      // hors-ligne depuis la dernière fois
      const elapsed = (start - s.lastSeen) / 1000;
      if (elapsed > 60) {
        const off = E.computeOffline(s, elapsed);
        const dbl = (adsToday < P.ads && d >= 1) ? 2 : 1; if (dbl === 2) { adsToday++; s.stats.adsWatched++; }
        E.addCoins(s, off.gain * dbl);
        s.stats.served += 0.6 * off.seconds * 0.5;
      }
      now = start; meta(s, now);
      if (adsToday < P.ads && d >= 1) { E.addRush(s, now, CFG.rushAdSeconds); adsToday++; s.stats.adsWatched++; }
      const secs = P.minutes * 60; let nextGolden = 60 + Math.random() * 60;
      for (let t = 0; t < secs; t++) {
        now += 1000; playedSec++;
        E.tick(s, 1, now);
        // taps : le bot reste dans la salle la plus rentable
        const best = ROOMS.filter((r) => E.hasRoom(s, r.id)).sort((a, b) => E.roomIncome(s, b.id, now) - E.roomIncome(s, a.id, now))[0];
        const taps = Math.min(P.tapRate, E.arrivalRate(s, best.id));
        E.addCoins(s, taps * E.tipValue(s, best.id, now)); s.stats.taps += taps;
        if (t >= nextGolden) { E.addCoins(s, E.goldenReward(s, now) * (adsToday < P.ads && d >= 1 && Math.random() < 0.5 ? 2 : 1)); s.stats.goldenTaps++; nextGolden = t + 90 + Math.random() * 90; }
        if (t % 5 === 0) { spend(s, now); meta(s, now); }
        if (s.rushUntil > now && t % 60 === 0 && s.rushUntil - now < 60000 && adsToday < P.ads && d >= 1) { E.addRush(s, now, CFG.rushAdSeconds); adsToday++; s.stats.adsWatched++; }
        for (const r of ROOMS) if (E.hasRoom(s, r.id) && r.index > 0) mark(`room${r.index + 1}`);
        // rénovation : seulement en fin de session
      }
      // décision de rénovation
      const gain = E.starsOnReset(s);
      if (!P.noReno && gain >= 1 && gain >= Math.max(3, s.stars * P.renoMinGain)) { E.renovate(s); mark(`reno${s.stats.prestiges}`); }
      s.lastSeen = now;
      if (!Number.isFinite(s.coins)) throw new Error('coins NaN');
    }
    log.push({ day: d + 1, income: E.totalIncome(s, 0), rooms: Object.keys(s.rooms).length, stars: s.stars, prestiges: s.stats.prestiges, life: s.lifeEarned, honey: s.honey, ach: Object.keys(s.ach).length, goal: s.goalIdx, playMin: Math.round(playedSec / 60) });
  }
  return { s, log, marks };
}
