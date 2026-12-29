// Contrôleur de jeu : état, boucle logique, actions du joueur, événements pour l'UI. Aucune manipulation du DOM ici.
import { newState, migrate } from './core/state.js';
import * as E from './core/econ.js';
import * as M from './core/meta.js';
import * as X from './core/extras.js';
import { CFG, ROOMS, ROOM_BY_ID, PRODUCT_BY_ID, SHOP_ITEMS } from './data/content.js';
import { loadRaw, saveRaw, loadBackup, saveBackup, wipe } from './services/storage.js';
import { showRewarded, adsAvailable } from './services/ads.js';
import * as iap from './services/iap.js';

export class Game {
  constructor() { this.s = newState(); this.handlers = new Set(); this.offline = null; this.goldenTimer = 60; this.saveTimer = 0; this.achTimer = 0; this.room = 'counter'; }
  now() { return Date.now(); }
  on(fn) { this.handlers.add(fn); return () => this.handlers.delete(fn); }
  emit(type, data = {}) { for (const h of this.handlers) h(type, data); }

  async init() {
    const raw = await loadRaw();
    const read = (r) => { try { const o = r ? JSON.parse(r) : null; return o && typeof o === 'object' ? o : null; } catch { return null; } };
    let parsed = read(raw);
    if (parsed) saveBackup(raw); else parsed = read(await loadBackup());
    const now = this.now();
    this.s = migrate(parsed, now);
    this.fresh = !parsed;
    M.trackDay(this.s, now); M.refreshDaily(this.s, now); X.refreshSpecial(this.s, now); X.newStyles(this.s);
    const elapsed = (now - this.s.lastSeen) / 1000;
    this.offline = this.s.offlinePending || null;
    if (!this.fresh) this.handleAway(elapsed);
    this.s.lastSeen = now;
    this.goldenTimer = 60 + Math.random() * 60;
  }
  /** Retour après absence : <60 s = rattrapage direct, sinon fenêtre "gains hors ligne". */
  handleAway(elapsed) {
    if (!(elapsed > 1)) return;
    if (elapsed < 60) { E.tick(this.s, elapsed, this.now()); return; }
    if (elapsed > 400 * 86400 || elapsed < 0) return; // horloge incohérente
    const off = E.computeOffline(this.s, elapsed);
    if (!(off.gain > 0)) return;
    const pending = !!this.offline; // fenêtre déjà affichée : on cumule sans en ouvrir une seconde
    this.offline = this.s.offlinePending = E.mergeOffline(this.offline, off);
    if (!pending) this.emit('offline', this.offline);
    this.save();
  }
  claimOffline(mult) {
    const o = this.offline; if (!o) return 0;
    const gain = o.gain * mult; E.addCoins(this.s, gain);
    this.s.stats.served += 0.25 * o.seconds;
    this.offline = this.s.offlinePending = null; this.emit('coins', { gain }); this.save();
    return gain;
  }
  offlineAutoMult() { return this.s.vip ? 2 : 1; }

  // ----- boucle -----
  tick(dt) {
    const now = this.now();
    E.tick(this.s, dt, now);
    this.achTimer += dt; this.saveTimer += dt; this.goldenTimer -= dt;
    if (this.achTimer >= 1) {
      this.achTimer = 0;
      for (const a of M.checkAchievements(this.s)) this.emit('ach', a);
      for (const u of X.newStyles(this.s)) this.emit('unlock', u);
      if (X.refreshSpecial(this.s, now)) this.emit('special', { id: this.s.special.id });
      const key = M.dateKey(now);
      if (this.s.daily.key !== key) { M.trackDay(this.s, now); M.refreshDaily(this.s, now); this.emit('newday'); }
    }
    if (this.goldenTimer <= 0) { this.goldenTimer = CFG.goldenEvery[0] + Math.random() * (CFG.goldenEvery[1] - CFG.goldenEvery[0]); this.emit('spawnGolden'); }
    if (this.saveTimer >= 10) { this.saveTimer = 0; this.save(); }
  }
  save() { this.s.lastSeen = this.now(); try { saveRaw(JSON.stringify(this.s)); } catch { /* */ } }
  async resetAll() { await wipe(); this.s = newState(this.now()); M.trackDay(this.s); M.refreshDaily(this.s); this.save(); this.room = 'counter'; this.emit('reset'); }

  // ----- actions -----
  buyProduct(id) {
    const before = E.level(this.s, id); const n = E.buyProduct(this.s, id, this.s.settings.buy);
    if (!n) { this.emit('deny'); return 0; }
    const after = E.level(this.s, id);
    this.emit(E.milestoneMult(after) > E.milestoneMult(before) ? 'milestone' : 'buy', { id, n });
    return n;
  }
  buyEquip(id) { const ok = E.buyEquip(this.s, id); this.emit(ok ? 'buy' : 'deny', { id }); return ok; }
  upgradeStaff(id) { const ok = E.upgradeStaff(this.s, id); this.emit(ok ? 'buy' : 'deny', { id }); return ok; }
  unlockRoom(id) {
    const ok = E.unlockRoom(this.s, id);
    if (ok) { this.emit('room', { id }); this.save(); } else this.emit('deny');
    return ok;
  }
  tip(roomId, amount, guest, combo = 1) {
    if (combo > this.s.stats.comboMax) this.s.stats.comboMax = combo;
    E.addCoins(this.s, amount); this.s.stats.taps++; this.emit('tip', { amount });
    const step = E.meetGuest(this.s, guest); if (step) this.emit('guest', { id: guest, step });
  }
  cuddle() { const c = X.cuddle(this.s, this.now()); if (c) this.emit('cuddle', { coins: c }); return c; }
  sendDelivery(slot, id) { const ok = X.sendDelivery(this.s, slot, id, this.now()); this.emit(ok ? 'buy' : 'deny'); if (ok) this.save(); return ok; }
  claimDelivery(slot) { const r = X.claimDelivery(this.s, slot, this.now()); if (r) { this.emit('reward', r); this.save(); } return r; }
  buyStyle(kind, id) { const ok = X.buyStyle(this.s, kind, id); if (ok) { this.emit('styled'); this.save(); } else { this.emit('toast', { key: 'shop.noHoney' }); this.emit('deny'); } return ok; }
  wear(kind, id) { const ok = X.wear(this.s, kind, id); if (ok) { this.emit('styled'); this.save(); } return ok; }
  rename(v) { const n = X.rename(this.s, v); this.save(); return n; }
  goldenAmount() { return E.goldenReward(this.s, this.now()); }
  claimGolden(mult) { const a = this.goldenAmount() * mult; E.addCoins(this.s, a); this.s.stats.goldenTaps++; this.emit('reward', { coins: a }); return a; }
  claimGoal() { const r = M.claimGoal(this.s, this.now()); if (r) this.emit('reward', { ...r.got, goal: true }); return r; }
  claimMission(i) { const r = M.claimMission(this.s, i, this.now()); if (r) this.emit('reward', { ...r.got, bonus: r.bonus }); return r; }
  claimLogin() { const r = M.claimLogin(this.s, this.now()); if (r) this.emit('reward', { ...r.got }); return r; }
  renovate() { const g = E.renovate(this.s); if (g) { this.room = 'counter'; this.emit('reno', { gain: g }); this.save(); } return g; }

  // ----- pubs -----
  async watchAd() {
    if (!adsAvailable()) { this.emit('toast', { key: 'ad.none' }); return false; }
    const ok = await showRewarded();
    if (ok) { this.s.stats.adsWatched++; this.emit('adwatched'); } else this.emit('toast', { key: 'ad.none' });
    return ok;
  }
  async rushByAd() { if (await this.watchAd()) { E.addRush(this.s, this.now(), CFG.rushAdSeconds); this.emit('toast', { key: 'shop.boosted' }); this.emit('reward', {}); return true; } return false; }

  // ----- miel -----
  spendHoney(n) { if (this.s.honey < n) { this.emit('toast', { key: 'shop.noHoney' }); this.emit('deny'); return false; } this.s.honey -= n; return true; }
  rushByHoney() { if (!this.spendHoney(CFG.rushHoneyCost)) return false; E.addRush(this.s, this.now(), CFG.rushHoneySeconds); this.emit('toast', { key: 'shop.boosted' }); this.emit('buy'); return true; }
  warp() { if (!this.spendHoney(CFG.warpHoneyCost)) return false; const c = E.warpCoins(this.s, this.now()); E.addCoins(this.s, c); this.emit('warp', { coins: c }); return true; }

  // ----- achats réels -----
  async buyShopItem(id) {
    const item = SHOP_ITEMS.find((x) => x.id === id);
    if (!item) return { ok: false };
    if (item.kind === 'perm' && ((id === 'starter' && this.s.perm.starter) || (id === 'golden_whisk' && this.s.perm.goldenWhisk))) return { ok: false, owned: true };
    const res = await iap.purchase(id);
    if (!res.ok) { this.emit('toast', { key: res.cancelled ? 'shop.cancelled' : 'shop.failed' }); return res; }
    this.applyPurchase(item, res);
    this.emit('toast', { key: 'shop.thanks' }); this.emit('reward', {});
    this.save();
    return res;
  }
  applyPurchase(item, res) {
    const s = this.s;
    if (item.kind === 'honey') { if (!s.grants[res.transactionId]) { s.grants[res.transactionId] = 1; s.honey += item.honey; } }
    else if (item.id === 'starter') { if (!s.perm.starter) { s.perm.starter = true; s.honey += 100; } }
    else if (item.id === 'golden_whisk') s.perm.goldenWhisk = true;
    else if (item.kind === 'sub') s.vip = true;
    if (res.entitlements) this.applyEntitlements(res.entitlements);
  }
  applyEntitlements(e) { if (!e) return; this.s.vip = !!e.vip; if (e.starter) this.s.perm.starter = true; if (e.goldenWhisk) this.s.perm.goldenWhisk = true; }
  async syncStore() { const e = await iap.syncEntitlements(); if (e) { this.applyEntitlements(e); this.emit('store'); } }
  async restore() { const r = await iap.restore(); if (r.ok) { this.applyEntitlements(r.entitlements); this.emit('toast', { key: 'shop.restored' }); } else this.emit('toast', { key: 'shop.failed' }); this.emit('store'); }
}
export { ROOMS, ROOM_BY_ID, PRODUCT_BY_ID };
