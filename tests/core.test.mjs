// Tests unitaires du moteur (node --test). Aucune dépendance navigateur.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newState, migrate } from '../src/core/state.js';
import * as E from '../src/core/econ.js';
import * as M from '../src/core/meta.js';
import { fmt, fmtTime } from '../src/core/format.js';
import { PRODUCTS, ROOMS, EQUIPMENT, STAFF, ACHIEVEMENTS, GOALS, CFG } from '../src/data/content.js';

test('le contenu est cohérent', () => {
  assert.equal(PRODUCTS.length, 12); assert.equal(ROOMS.length, 4); assert.equal(EQUIPMENT.length, 16); assert.equal(STAFF.length, 12);
  for (const p of PRODUCTS) { assert.ok(Number.isFinite(p.cost) && p.cost > 0, p.id); assert.ok(Number.isFinite(p.income) && p.income > 0, p.id); assert.ok(p.growth > 1); }
  for (const e of EQUIPMENT) assert.ok(Number.isFinite(e.cost), e.id);
  for (const s of STAFF) assert.ok(Number.isFinite(s.baseCost), s.id);
  assert.equal(new Set(ACHIEVEMENTS.map((a) => a.id)).size, ACHIEVEMENTS.length, 'ids de succès uniques');
  assert.equal(new Set(GOALS.map((g) => g.id)).size, GOALS.length);
});

test('un nouvel état gagne des pièces et jamais de NaN', () => {
  const s = newState(0); const before = s.coins;
  for (let i = 0; i < 100; i++) E.tick(s, 1, i * 1000);
  assert.ok(s.coins > before); assert.ok(Number.isFinite(s.coins)); assert.ok(s.runEarned > 0);
});

test('le coût cumulé et maxBuyable sont cohérents', () => {
  const s = newState(0); s.coins = 1e6; const p = PRODUCTS[0];
  const n = E.maxBuyable(s, p); assert.ok(n > 10);
  assert.ok(E.costForN(s, p, n) <= s.coins); assert.ok(E.costForN(s, p, n + 1) > s.coins);
  const got = E.buyProduct(s, 'roll', 'max'); assert.equal(got, n); assert.ok(s.coins >= 0);
  assert.equal(E.buyProduct(s, 'roll', 10), 0, 'plus assez de pièces -> aucun achat');
});

test('paliers de niveau x2', () => { assert.equal(E.milestoneMult(24), 1); assert.equal(E.milestoneMult(25), 2); assert.equal(E.milestoneMult(100), 8); });

test('déblocage des salles dans l\'ordre', () => {
  const s = newState(0); s.coins = 1e30;
  assert.equal(E.unlockRoom(s, 'terrace'), false, 'impossible de sauter une salle');
  assert.equal(E.unlockRoom(s, 'tea'), true); assert.equal(s.products.cupcake, 1);
  assert.equal(E.unlockRoom(s, 'tea'), false, 'pas deux fois');
});

test('équipement et employés multiplient les revenus de leur salle uniquement', () => {
  const s = newState(0); s.coins = 1e30; const base = E.roomIncome(s, 'counter', 0);
  assert.ok(E.buyEquip(s, 'counter.0')); assert.ok(Math.abs(E.roomIncome(s, 'counter', 0) / base - 2) < 1e-9);
  assert.equal(E.buyEquip(s, 'counter.0'), false);
  assert.equal(E.buyEquip(s, 'tea.0'), false, 'salle fermée');
  for (let i = 0; i < 12; i++) E.upgradeStaff(s, 'pip');
  assert.equal(s.staff.pip, 10, 'niveau max 10');
});

test('hors ligne : plafonné, 50 %, VIP géré à la collecte', () => {
  const s = newState(0); s.products.roll = 40; const inc = E.totalIncome(s, 0);
  const o = E.computeOffline(s, 3 * 3600);
  assert.equal(o.seconds, 7200); assert.ok(o.capped); assert.ok(Math.abs(o.gain - inc * 7200 * 0.5) < 1e-6);
  const short = E.computeOffline(s, 600); assert.equal(short.capped, false);
});

test('rénovation : étoiles sur gains cumulés, remise à zéro, bonus permanent', () => {
  const s = newState(0); s.lifeEarned = 3e8 * 27; s.runEarned = 1e9; s.coins = 5e9; s.products.cupcake = 9; s.rooms.tea = true; s.staff.pip = 3;
  assert.equal(E.starsOnReset(s), 3);
  const mult0 = E.permMult(s); const g = E.renovate(s);
  assert.equal(g, 3); assert.equal(s.stars, 3); assert.deepEqual(s.products, { roll: 1 }); assert.deepEqual(s.staff, {}); assert.equal(s.runEarned, 0);
  assert.ok(Math.abs(E.permMult(s) / mult0 - (1 + CFG.starBonus * 3)) < 1e-9);
  assert.equal(E.starsOnReset(s), 0, 'pas de double comptage');
  assert.equal(E.renovate(s), 0, 'pas de rénovation sans gain');
});

test('boost Sugar Rush : x2, plafonné à 1 h', () => {
  const s = newState(0); const base = E.totalIncome(s, 0);
  E.addRush(s, 0, 300); assert.ok(Math.abs(E.totalIncome(s, 1000) / base - 2) < 1e-9);
  for (let i = 0; i < 30; i++) E.addRush(s, 0, 300); assert.ok(s.rushUntil <= 3600 * 1000);
  assert.equal(E.totalIncome(s, 3600 * 1000 + 1) , base, 'expire');
});

test('objectifs, missions, connexion quotidienne et succès', () => {
  const s = newState(0); const day = new Date(2026, 5, 10, 12).getTime();
  M.refreshDaily(s, day); assert.equal(s.daily.missions.length, 3);
  assert.equal(M.refreshDaily(s, day + 3600e3), false, 'même jour : pas de nouveau tirage');
  assert.equal(M.refreshDaily(s, day + 86400e3), true);
  s.stats.taps = 5; assert.ok(M.goalReady(s)); const c = M.claimGoal(s, 0); assert.ok(c); assert.equal(s.goalIdx, 1); assert.ok(s.coins > 6);
  const l = M.claimLogin(s, day); assert.ok(l); assert.equal(l.day, 1); assert.equal(M.claimLogin(s, day), null, 'une fois par jour');
  const l2 = M.claimLogin(s, day + 86400e3); assert.equal(l2.day, 2);
  const l3 = M.claimLogin(s, day + 5 * 86400e3); assert.equal(l3.day, 1, 'série brisée après une absence');
  s.lifeEarned = 2e5; s.stats.served = 150; const got = M.checkAchievements(s); assert.ok(got.length >= 3);
  assert.equal(M.checkAchievements(s).length, 0, 'pas de doublon');
});

test('migration de sauvegarde tolère les données manquantes ou corrompues', () => {
  const s = migrate({ coins: 'x', products: { croissant: 4 }, stats: { taps: 9 } }, 5);
  assert.equal(s.coins, 6); assert.equal(s.products.roll, 1); assert.equal(s.products.croissant, 4); assert.equal(s.stats.taps, 9); assert.ok(s.stats.served === 0);
  assert.equal(migrate(null, 1).v, 1);
});

test('formatage des nombres', () => {
  assert.equal(fmt(0), '0'); assert.equal(fmt(999), '999'); assert.equal(fmt(1234), '1.23K'); assert.equal(fmt(999999), '1.00M'); assert.equal(fmt(5e9), '5.00B');
  assert.equal(fmt(Infinity), '∞'); assert.equal(fmtTime(3725), '1h 02m'); assert.equal(fmtTime(65), '1:05');
});

test('hors ligne : une absence non récupérée se cumule sans dépasser le plafond', () => {
  const a = { seconds: 5000, gain: 5000, capped: false, cap: 7200 }; const b = { seconds: 5000, gain: 10000, capped: false, cap: 7200 };
  const m = E.mergeOffline(a, b);
  assert.equal(m.seconds, 7200); assert.equal(m.gain, 5000 + 4400); assert.equal(m.capped, true);
  assert.equal(E.mergeOffline(null, b), b);
});
test('objectifs sans fin après la chaîne guidée', () => {
  const s = newState(0); s.goalIdx = GOALS.length;
  for (let i = 0; i < 12; i++) { const g = M.currentGoal(s); assert.ok(g && Number.isFinite(g.target) && g.target > 0); assert.equal(M.goalReady(s), false); s.goalIdx++; }
});
test('progression vers la prochaine étoile entre 0 et 1', () => {
  const s = newState(0); assert.equal(E.starProgress(s), 0);
  s.lifeEarned = CFG.starDivisor * 0.5; assert.equal(E.starProgress(s), 0.5);
  s.lifeEarned = CFG.starDivisor * 1000; assert.ok(E.starProgress(s) < 0.01);
});

test('carnet des clients : rencontre, habitué, bonus et conservation à la rénovation', async () => {
  const { newState, migrate } = await import('../src/core/state.js'); const Ec = await import('../src/core/econ.js'); const { CFG: C, GUESTS } = await import('../src/data/content.js');
  const s = newState(0); const base = Ec.permMult(s);
  assert.equal(Ec.meetGuest(s, 'cust_01'), 'new'); assert.equal(s.honey, 1);
  assert.ok(Math.abs(Ec.permMult(s) / base - 1.01) < 1e-9);
  for (let i = 2; i < C.guestRegular; i++) assert.equal(Ec.meetGuest(s, 'cust_01'), null);
  assert.equal(Ec.meetGuest(s, 'cust_01'), 'regular'); assert.equal(Ec.meetGuest(s, 'cust_01'), null);
  assert.equal(Ec.guestPoints(s), 2); assert.equal(Ec.meetGuest(s, null), null);
  s.lifeEarned = 1e12; assert.ok(Ec.renovate(s) > 0); assert.equal(Ec.guestCount(s), 1);
  assert.equal(GUESTS.length, 43); assert.equal(GUESTS.filter((g) => g.room === 'hall').length, 7);
  const old = JSON.parse(JSON.stringify(newState(0))); delete old.guests; assert.deepEqual(migrate(old).guests, {});
});
test('textes : chaque clé anglaise existe en français, et inversement', async () => {
  const { readFileSync } = await import('node:fs'); const src = readFileSync(new URL('../src/i18n/index.js', import.meta.url), 'utf8');
  const keys = (n) => new Set([...src.split(`const ${n} = {`)[1].split('\n};')[0].matchAll(/'([\w.]+)':/g)].map((m) => m[1]));
  const en = keys('EN'), fr = keys('FR'); assert.deepEqual([...en].filter((k) => !fr.has(k)), []); assert.deepEqual([...fr].filter((k) => !en.has(k)), []); assert.ok(en.size > 200);
});
test('affichage : pas de saut « 10.0 » puis « 10 »', async () => {
  const { fmt: f } = await import('../src/core/format.js'); assert.equal(f(9.3), '9.3'); assert.equal(f(9.97), '10'); assert.equal(f(10.4), '10'); assert.equal(f(999.9), '999'); assert.equal(f(0), '0');
});

test('personnalisation : achat en miel, déblocage en jouant, bonus et nom nettoyé', async () => {
  const X = await import('../src/core/extras.js'); const Ec = await import('../src/core/econ.js'); const s = newState(0);
  assert.equal(X.wear(s, 'skin', 'witch'), false); assert.equal(X.buyStyle(s, 'skin', 'witch'), false);
  const m0 = Ec.permMult(s); s.honey = 100; assert.ok(X.buyStyle(s, 'skin', 'witch')); assert.equal(s.honey, 40); assert.equal(s.style.skin, 'witch');
  assert.ok(Math.abs(Ec.permMult(s) / m0 - 1.02) < 1e-9); assert.equal(X.buyStyle(s, 'skin', 'witch'), false); assert.equal(s.honey, 40);
  assert.deepEqual(X.newStyles(s), []); s.stats.taps = 60; assert.deepEqual(X.newStyles(s), [{ kind: 'pet', id: 'cat' }]); assert.deepEqual(X.newStyles(s), []);
  assert.ok(X.wear(s, 'pet', 'cat')); assert.ok(X.cuddle(s, 1e9) > 0); assert.equal(X.cuddle(s, 1e9 + 1000), 0); assert.ok(X.cuddle(s, 1e9 + 200e3) > 0);
  assert.equal(X.cleanName('  <img onerror=1>  Chez   Lulu et compagnie '), 'img onerror=1 Chez'); s.lifeEarned = 1e12; Ec.renovate(s); assert.equal(s.style.skin, 'witch');
});
test('livraisons : envoi, attente, récompense unique, places', async () => {
  const X = await import('../src/core/extras.js'); const s = newState(0);
  assert.equal(X.delivSlots(s), 1); assert.ok(X.sendDelivery(s, 0, 'mid', 1000)); assert.equal(X.sendDelivery(s, 0, 'mid', 1000), false); assert.equal(X.sendDelivery(s, 1, 'mid', 1000), false);
  assert.equal(X.claimDelivery(s, 0, 3600e3), null); const c = s.coins; const r = X.claimDelivery(s, 0, 3601e3); assert.equal(r.honey, 1); assert.equal(s.coins, c + r.coins); assert.equal(X.claimDelivery(s, 0, 9e9), null);
  const m = migrate({ ...JSON.parse(JSON.stringify(s)), deliv: 'x', style: null, special: undefined }); assert.deepEqual(m.deliv, [null, null, null]); assert.equal(m.style.skin, 'baker');
});
test('recette du jour : x2, une par jour, change le lendemain ; combo plafonné', async () => {
  const X = await import('../src/core/extras.js'); const Ec = await import('../src/core/econ.js'); const s = newState(0); const day = Date.UTC(2026, 11, 29, 12);
  assert.equal(X.refreshSpecial(s, day), false); s.products = { roll: 1, croissant: 1, swirl: 1 }; const b = Ec.roomBase(s, 'counter');
  assert.ok(X.refreshSpecial(s, day)); assert.ok(Ec.roomBase(s, 'counter') > b); const first = s.special.id; assert.equal(X.refreshSpecial(s, day + 1000), false); assert.ok(X.refreshSpecial(s, day + 86400e3)); assert.notEqual(s.special.id, first);
  assert.equal(Ec.comboMult(1), 1); assert.equal(Ec.comboMult(5), 1.5); assert.equal(Ec.comboMult(50), 2);
});
