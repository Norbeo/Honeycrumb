// Tests de bout en bout en navigateur headless (Playwright) sur le build de production.
// Usage : npm run build && npm run e2e   (SHOTS=1 pour enregistrer des captures dans docs/screens)
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const PORT = 4173; const BASE = `http://127.0.0.1:${PORT}/`;
const SHOTS = process.env.SHOTS === '1'; const shotDir = new URL('../docs/screens/', import.meta.url).pathname;
if (SHOTS) mkdirSync(shotDir, { recursive: true });

const server = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], { stdio: ['ignore', 'pipe', 'pipe'] });
await new Promise((res, rej) => { const to = setTimeout(() => rej(new Error('preview timeout')), 15000); server.stdout.on('data', (d) => { if (String(d).includes(String(PORT))) { clearTimeout(to); res(); } }); server.on('exit', () => rej(new Error('preview exited'))); });

const results = []; const errors = [];
const check = (name, ok, extra = '') => { results.push({ name, ok: !!ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  -> ' + extra : ''}`); };

const browser = await chromium.launch();
async function newPage(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-US', reducedMotion: 'reduce', ...opts });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  return { ctx, page };
}
const ready = (page) => page.waitForSelector('html[data-ready="1"]', { timeout: 10000 });
const G = (page, fn, arg) => page.evaluate(fn, arg);
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: `${shotDir}${name}.png` }); };

try {
  // ---------- 1. Démarrage ----------
  let { ctx, page } = await newPage();
  await page.goto(BASE); await ready(page);
  check('le jeu démarre sans erreur console', errors.length === 0, errors.join(' | '));
  await page.waitForTimeout(2500);
  const coins0 = await G(page, () => window.__game.s.coins);
  check('les pièces augmentent toutes seules (idle)', coins0 > 6, `coins=${coins0.toFixed(1)}`);
  const painted = await G(page, () => { const c = document.getElementById('scene'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const seen = new Set(); for (let i = 0; i < d.length; i += 4 * 97) seen.add(`${d[i]},${d[i + 1]},${d[i + 2]}`); return seen.size; });
  check('la scène Canvas est dessinée (plusieurs couleurs)', painted > 12, `couleurs=${painted}`);
  await shot(page, '01-start');

  // ---------- 2. Achats ----------
  await G(page, () => { window.__game.s.coins = 1e4; });
  await page.click('[data-testid="buy-roll"]');
  const lv = await G(page, () => window.__game.s.products.roll);
  check('acheter un niveau de recette', lv === 2, `roll=${lv}`);
  await page.click('[data-testid="buy-mode"]'); await page.click('[data-testid="buy-mode"]'); await page.click('[data-testid="buy-mode"]'); // x10, x100, MAX
  const mode = await G(page, () => window.__game.s.settings.buy);
  check('le mode d\'achat tourne jusqu\'à MAX', mode === 'max', String(mode));
  await G(page, () => { window.__game.s.coins = 1e6; });
  await page.click('[data-testid="buy-roll"]');
  const lvMax = await G(page, () => window.__game.s.products.roll);
  check('achat MAX', lvMax > 20, `roll=${lvMax}`);
  await shot(page, '02-menu');

  // ---------- 3. Onglets ----------
  for (const tab of ['upgrades', 'goals', 'reno', 'shop', 'menu']) {
    await page.click(`[data-testid="nav-${tab}"]`); await page.waitForTimeout(250);
    if (tab === 'upgrades') {
      await G(page, () => { window.__game.s.coins = 1e9; });
      await page.click('[data-testid="equip-counter.0"] .btn'); await page.waitForTimeout(100);
      check('acheter un équipement', await G(page, () => !!window.__game.s.equip['counter.0']));
      await shot(page, '03-upgrades-equip');
      await page.click('[data-testid="seg-team"]'); await page.click('[data-testid="staff-pip"] .btn');
      check('embaucher un employé', await G(page, () => window.__game.s.staff.pip === 1));
      await shot(page, '04-upgrades-team');
    }
    if (tab === 'goals') { await shot(page, '05-goals'); await page.click('[data-testid="seg-trophies"]'); await page.waitForTimeout(200); await shot(page, '06-trophies'); }
    if (tab === 'reno') await shot(page, '07-reno');
    if (tab === 'shop') await shot(page, '08-shop');
  }
  check('navigation entre onglets sans erreur', errors.length === 0, errors.join(' | '));

  // ---------- 4. Objectif guidé ----------
  await G(page, () => { window.__game.s.stats.taps = 99; });
  await page.waitForSelector('[data-testid="goal-claim"]:not([disabled])', { timeout: 3000 });
  await page.click('[data-testid="goal-claim"]');
  check('réclamer un objectif fait avancer la chaîne', await G(page, () => window.__game.s.goalIdx >= 1));

  // ---------- 5. Pourboires (tap sur les clients) ----------
  const tapsBefore = await G(page, () => window.__game.s.stats.taps);
  const box = await page.locator('#scene').boundingBox();
  for (let i = 0; i < 40; i++) {
    const pos = await G(page, () => { const sc = window.__scene; return sc ? sc.customers.map((c) => [c.x, c.y]) : []; });
    if (pos.length) { const [x, y] = pos[0]; await page.touchscreen.tap(box.x + x * (box.width / 360), box.y + (y - 16) * (box.width / 360)); }
    await page.waitForTimeout(120);
  }
  const tapsAfter = await G(page, () => window.__game.s.stats.taps);
  check('toucher un client donne un pourboire', tapsAfter > tapsBefore, `${tapsBefore} -> ${tapsAfter}`);
  const met = await G(page, () => Object.keys(window.__game.s.guests).length);
  await page.click('[data-testid="nav-goals"]'); await page.click('[data-testid="seg-guests"]'); await page.waitForTimeout(400);
  const shown = await page.locator('.guest:not(.unmet)').count();
  check('le carnet des clients se remplit (43 cases)', met > 0 && shown === met && await page.locator('.guest').count() === 43, `rencontrés=${met}`);
  await shot(page, '17-guests');
  const badOrder = await G(page, () => window.__scene.customers.filter((c) => !window.__game.s.products[c.prod]).length);
  check('les clients ne commandent que des recettes débloquées', badOrder === 0, `erreurs=${badOrder}`);

  // ---------- 5b. Personnalisation et livraisons ----------
  await G(page, () => { window.__game.s.honey = 60; });
  await page.click('[data-testid="style"]'); await page.fill('[data-testid="shop-name"]', 'Chez <b>Lulu'); await page.press('[data-testid="shop-name"]', 'Enter');
  await page.click('[data-testid="item-strawberry"]'); await page.waitForTimeout(150); await shot(page, '18-style'); await page.click('[data-testid="style-close"]'); await page.waitForTimeout(200);
  const st = await G(page, () => ({ skin: window.__game.s.style.skin, honey: window.__game.s.honey, name: document.getElementById('roomname').textContent }));
  check('acheter une tenue en miel et renommer la boulangerie', st.skin === 'strawberry' && st.honey >= 35 && st.honey < 60 && st.name === 'Chez bLulu', JSON.stringify(st));
  await page.click('[data-testid="nav-goals"]'); await page.click('[data-testid="seg-deliv"]'); await page.click('[data-testid="send-0-short"]'); await page.waitForTimeout(300);
  const gone = await page.locator('[data-testid="deliv-claim-0"]').count(); await G(page, () => { window.__game.s.deliv[0].end = Date.now() - 1; });
  await page.click('[data-testid="deliv-claim-0"]'); await page.waitForTimeout(200); await shot(page, '19-deliveries');
  check('envoyer une livraison puis récupérer la récompense', gone === 0 && await G(page, () => window.__game.s.stats.delivDone === 1 && !window.__game.s.deliv[0]));

  // ---------- 6. Pub récompensée simulée + boost ----------
  await page.click('[data-testid="boost"]');
  await page.waitForSelector('[data-testid="ad-sim"]');
  await page.waitForSelector('[data-testid="ad-close"]', { timeout: 6000 });
  await page.click('[data-testid="ad-close"]');
  await page.waitForTimeout(200);
  const rush = await G(page, () => window.__game.s.rushUntil - Date.now());
  check('la pub récompensée active le Coup de sucre (x2)', rush > 250000, `reste=${Math.round(rush / 1000)}s`);
  await shot(page, '09-boost');

  // ---------- 7. Boutique (achats simulés) ----------
  await page.click('[data-testid="nav-shop"]');
  await page.waitForTimeout(500); // laisse initIap() s'achever
  const honey0 = await G(page, () => window.__game.s.honey);
  await page.click('[data-testid="shop-honey_s"]'); await page.waitForTimeout(300);
  const honey1 = await G(page, () => window.__game.s.honey);
  check('achat de miel (simulé) crédite 60', honey1 - honey0 === 60, `${honey0} -> ${honey1}`);
  await page.click('[data-testid="shop-golden_whisk"]'); await page.waitForTimeout(200);
  check('Fouet doré (achat unique)', await G(page, () => window.__game.s.perm.goldenWhisk));
  await page.click('[data-testid="shop-vip_weekly"]'); await page.waitForTimeout(200);
  check('abonnement VIP actif', await G(page, () => window.__game.s.vip));
  await G(page, () => { window.__game.s.honey = 100; });
  await page.click('[data-testid="shop-warp"]');
  await page.waitForFunction(() => window.__game.s.honey < 100, null, { timeout: 3000 }).catch(() => {});
  const honeyW = await G(page, () => window.__game.s.honey);
  check('Saut dans le temps dépense 40 miel', honeyW === 60, `100 -> ${honeyW}`);
  await shot(page, '10-shop-vip');

  // ---------- 8. Rénovation (prestige) ----------
  await G(page, () => { const s = window.__game.s; s.lifeEarned = 5e12; s.runEarned = 5e12; s.coins = 1e12; });
  await page.click('[data-testid="nav-reno"]'); await page.waitForTimeout(400);
  await shot(page, '11-reno-ready');
  await page.click('[data-testid="reno-go"]'); await page.click('[data-testid="reno-confirm"]'); await page.waitForTimeout(300);
  const after = await G(page, () => ({ stars: window.__game.s.stars, roll: window.__game.s.products.roll, rooms: Object.keys(window.__game.s.rooms).length, perm: window.__game.s.perm.goldenWhisk }));
  check('la rénovation donne des étoiles et remet à zéro', after.stars > 20 && after.roll === 1 && after.rooms === 1 && after.perm === true, JSON.stringify(after));

  // ---------- 9. Salles ----------
  await page.click('[data-testid="nav-menu"]');
  await G(page, () => { window.__game.s.coins = 1e18; });
  await page.click('[data-testid="room-tea"]'); await page.waitForTimeout(300);
  check('débloquer et afficher la 2e salle', await G(page, () => window.__game.room === 'tea' && window.__game.s.rooms.tea === true));
  await page.waitForTimeout(2500);
  await shot(page, '12-room-tea');
  await page.click('[data-testid="room-terrace"]'); await page.click('[data-testid="room-hall"]'); await page.waitForTimeout(2500);
  await shot(page, '13-room-hall');

  // ---------- 10. Persistance + hors ligne ----------
  await G(page, () => window.__game.save());
  const savedCoins = await G(page, () => window.__game.s.coins);
  await page.reload(); await ready(page);
  const reloaded = await G(page, () => window.__game.s.coins);
  check('la sauvegarde persiste après rechargement', reloaded >= savedCoins * 0.9 && reloaded > 1e10, `${savedCoins.toExponential(2)} -> ${reloaded.toExponential(2)}`);
  await ctx.close();

  ({ ctx, page } = await newPage());
  await page.goto(BASE); await ready(page); await page.waitForTimeout(500);
  const raw = await G(page, () => { const g = window.__game; g.s.vip = false; g.s.products.roll = 80; g.save(); const r = JSON.parse(localStorage.getItem('honeycrumb.save.v1')); r.lastSeen = Date.now() - 5 * 3600 * 1000; return JSON.stringify(r); });
  await ctx.close();
  ({ ctx, page } = await newPage());
  await ctx.addInitScript((r) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('honeycrumb.save.v1', r); sessionStorage.setItem('seeded', '1'); } }, raw);
  await page.goto(BASE); await ready(page);
  await page.waitForSelector('[data-testid="offline-collect"]', { timeout: 5000 });
  check('la fenêtre « gains hors ligne » apparaît', true);
  await shot(page, '14-offline');
  const c1 = await G(page, () => window.__game.offline.gain);
  check('gains hors ligne plafonnés à 2 h (50 %)', await G(page, () => window.__game.offline.seconds === 7200));
  await page.click('[data-testid="offline-collect"]'); await page.waitForTimeout(200);
  check('récupérer les gains hors ligne crédite des pièces', await G(page, (g) => window.__game.s.coins >= g, c1));
  await ctx.close();

  // ---------- 10b. Gains hors ligne conservés si l'appli est fermée sans récupérer ----------
  ({ ctx, page } = await newPage());
  await ctx.addInitScript((r) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('honeycrumb.save.v1', r); sessionStorage.setItem('seeded', '1'); } }, raw);
  await page.goto(BASE); await ready(page); await page.waitForSelector('[data-testid="offline-collect"]');
  await page.reload(); await ready(page);
  check('gains hors ligne conservés si on ferme sans récupérer', await page.waitForSelector('[data-testid="offline-collect"]', { timeout: 4000 }).then(() => true, () => false));
  await page.click('[data-testid="offline-collect"]');
  await page.waitForSelector('[data-testid="login-modal-claim"]', { timeout: 2000 }).then((b) => b.click(), () => {});
  // Défilement commencé sur un bouton : aucun achat ; appui maintenu : achats en rafale.
  await page.click('[data-testid="nav-menu"]'); await G(page, () => { window.__game.s.coins = 1e9; window.__game.s.settings.buy = 1; }); await page.waitForTimeout(400);
  const roll = () => G(page, () => window.__game.s.products.roll); const r0 = await roll();
  const btn = page.locator('[data-testid="buy-roll"]');
  await btn.dispatchEvent('pointerdown'); await btn.dispatchEvent('pointercancel'); await page.waitForTimeout(500);
  check('faire défiler depuis un bouton n\'achète rien', (await roll()) === r0);
  const bb = await btn.boundingBox(); await page.mouse.move(bb.x + 20, bb.y + 20); await page.mouse.down(); await page.waitForTimeout(900); await page.mouse.up(); const r1 = await roll(); await page.waitForTimeout(300);
  check('maintenir le bouton achète en rafale puis s\'arrête', r1 - r0 >= 3 && (await roll()) === r1, `${r0} -> ${r1}`);
  // Réinitialisation via la fenêtre du jeu
  await page.click('[data-testid="settings"]'); await page.click('[data-testid="set-reset"]'); await page.click('[data-testid="reset-confirm"]');
  await page.waitForTimeout(1200); await ready(page);
  check('réinitialiser la partie après confirmation', (await roll()) === 1);
  await ctx.close();

  // ---------- 10c. Sauvegarde illisible : la copie de secours prend le relais ----------
  ({ ctx, page } = await newPage());
  await page.goto(BASE); await ready(page); await G(page, () => { window.__game.s.stars = 7; window.__game.save(); }); await page.reload(); await ready(page);
  await ctx.addInitScript(() => { if (!sessionStorage.getItem('broken')) { localStorage.setItem('honeycrumb.save.v1', '{"coins":12,'); sessionStorage.setItem('broken', '1'); } });
  await page.reload(); await ready(page);
  check('sauvegarde abîmée : partie récupérée depuis la copie de secours', await G(page, () => window.__game.s.stars) === 7);
  await ctx.close();

  // ---------- 11. Français ----------
  ({ ctx, page } = await newPage({ locale: 'fr-FR' }));
  await page.goto(BASE); await ready(page);
  const nav = await page.locator('[data-testid="nav-reno"]').innerText();
  check('interface en français selon la langue du téléphone', /Rénover/.test(nav), nav.replace(/\n/g, ' '));
  await shot(page, '15-fr');
  await ctx.close();

  // ---------- 12. Petit écran (360x640) ----------
  ({ ctx, page } = await newPage({ viewport: { width: 360, height: 640 } }));
  await page.goto(BASE); await ready(page); await page.waitForTimeout(1500);
  const geo = await G(page, () => { const r = (s) => document.querySelector(s).getBoundingClientRect(); return { panel: r('#panel').height, nav: r('#nav').bottom, h: innerHeight, scene: r('#scene-wrap').height }; });
  check('petit écran : le panneau reste utilisable (>= 150 px) et la nav visible', geo.panel >= 150 && geo.nav <= geo.h + 1, JSON.stringify(geo));
  await shot(page, '16-small');
  await ctx.close();

  check('aucune erreur console sur toute la session', errors.length === 0, errors.join(' | '));
} catch (e) {
  check('exécution du scénario', false, e.stack || String(e));
} finally {
  await browser.close(); server.kill();
}
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} vérifications réussies`);
process.exit(failed.length ? 1 : 0);
