// Captures de la fiche Play Store (1080x1920) en français et en anglais → store/screens/<langue>/. Usage : npm run build && node scripts/store_shots.mjs
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
const sv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4189', '--strictPort']); await new Promise((r) => setTimeout(r, 2000));
const dir = 'node_modules/@fontsource/baloo-2/files/'; const font = readFileSync(dir + readdirSync(dir).find((f) => f === 'baloo-2-latin-800-normal.woff2')).toString('base64');
const SHOTS = [
  { id: 'counter', c: ['#ffe08a', '#ffb84d'], fr: 'Ouvre ta petite boulangerie', en: 'Open your cozy bakery' },
  { id: 'menu', c: ['#ffd0b0', '#ff9d7a'], fr: 'Croissants, tartes, gâteaux de rêve', en: 'Croissants, tarts, dream cakes' },
  { id: 'tea', c: ['#ffd0dd', '#ff9db8'], fr: 'Un salon de thé tout doux', en: 'A lovely tea parlor' },
  { id: 'terrace', c: ['#c4ecff', '#7cc8f0'], fr: 'Une terrasse au soleil', en: 'A sunny garden terrace' },
  { id: 'team', c: ['#d2f2cf', '#8fd19a'], fr: 'Recrute une équipe adorable', en: 'Hire an adorable team' },
  { id: 'hall', c: ['#e4d3ff', '#b596ee'], fr: 'Et une salle des fêtes !', en: 'And a grand party hall!' },
  { id: 'guests', c: ['#ffe9a8', '#f5b84a'], fr: 'Rencontre 43 clients uniques', en: 'Meet 43 unique guests' },
  { id: 'style', c: ['#ffd9ec', '#f7a1c4'], fr: 'Tenues, compagnons, ambiances', en: 'Outfits, pets and moods' },
];
const b = await chromium.launch();
for (const lang of ['fr', 'en']) {
  mkdirSync(`store/screens/${lang}`, { recursive: true });
  const ctx = await b.newContext({ viewport: { width: 390, height: 640 }, deviceScaleFactor: 2.4, isMobile: true, hasTouch: true, locale: lang === 'fr' ? 'fr-FR' : 'en-US' }); const p = await ctx.newPage();
  await p.clock.install({ time: new Date('2026-05-14T13:00:00') }); await p.clock.resume(); await p.goto('http://127.0.0.1:4189/'); await p.waitForSelector('html[data-ready="1"]'); await p.waitForTimeout(1500);
  await p.evaluate(() => { const s = window.__game.s; s.goalIdx = 26; for (let i = 1; i <= 43; i++) if (i % 9 !== 5) s.guests['cust_' + String(i).padStart(2, '0')] = i % 3 ? (i * 7) % 9 + 1 : 10; s.login.claimedKey = '2026-05-14'; s.style.pet = 'cat'; ['skin.strawberry', 'skin.witch', 'pet.bunny', 'pet.dog'].forEach((k) => (s.style.own[k] = true)); s.stats.roomsMax = 4; s.coins = 2.48e9; s.honey = 85; s.stars = 12; ['tea', 'terrace', 'hall'].forEach((r) => (s.rooms[r] = true)); for (const r of ['counter', 'tea', 'terrace', 'hall']) for (let i = 0; i < 4; i++) s.equip[`${r}.${i}`] = true; ['pip', 'maple', 'tobi', 'lila', 'gus', 'mina', 'rosa', 'theo', 'juno', 'auguste', 'celeste', 'bram'].forEach((x, i) => (s.staff[x] = 2 + (i % 4))); ['roll', 'croissant', 'swirl', 'cupcake', 'macaron', 'scone', 'tart', 'eclair', 'waffle', 'layer', 'wedding', 'dream'].forEach((x, i) => (s.products[x] = 58 - i * 3)); });
  await p.addStyleTag({ content: '#toast-root{display:none!important}' }); // pas de notification sur les captures
  const raw = {}; const tab = (x) => p.click(`[data-testid="nav-${x}"]`);
  for (const s of SHOTS) {
    if (['menu', 'team'].includes(s.id)) { await p.setViewportSize({ width: 390, height: 640 }); } 
    if (s.id === 'style') { await p.evaluate(() => { const g = window.__game.s.style; g.skin = 'strawberry'; g.pet = 'panda'; g.amb = 'petals'; }); await p.click('[data-testid="room-tea"]'); await p.waitForTimeout(5000); await p.click('[data-testid="style"]'); await p.waitForTimeout(500); raw[s.id] = (await p.screenshot()).toString('base64'); await p.click('[data-testid="style-close"]'); continue; }
    if (s.id === 'guests') { await tab('goals'); await p.click('[data-testid="seg-guests"]'); await p.waitForTimeout(6000); raw[s.id] = (await p.screenshot()).toString('base64'); await tab('menu'); continue; }
    await p.click(`[data-testid="room-${s.id === 'menu' ? 'counter' : s.id === 'team' ? 'tea' : s.id}"]`);
    if (s.id === 'team') { await tab('upgrades'); await p.click('[data-testid="seg-staff"]').catch(() => p.evaluate(() => document.querySelectorAll('.seg button')[1].click())); } else await tab('menu');
    if (s.id === 'menu') await p.evaluate(() => { const el = document.querySelector('#panel') || document.scrollingElement; el.scrollTop = 130; });
    await p.waitForTimeout(9000); raw[s.id] = (await p.screenshot()).toString('base64');
  }
  const q = await (await b.newContext({ viewport: { width: 1080, height: 1920 } })).newPage(); let n = 1;
  for (const s of SHOTS) {
    await q.setContent(`<style>@font-face{font-family:B;src:url(data:font/woff2;base64,${font})}*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;background:linear-gradient(${s.c});font-family:B;overflow:hidden;text-align:center}h1{height:360px;padding:0 70px;display:grid;place-items:center;font-size:88px;line-height:1.02;color:#fffaf0;-webkit-text-stroke:18px #6b4423;paint-order:stroke fill;text-wrap:balance}img{width:912px;border:14px solid #6b4423;border-radius:60px;box-shadow:0 26px 0 rgba(90,50,20,.22);display:block;margin:0 auto}</style><h1><span>${s[lang]}</span></h1><img src="data:image/png;base64,${raw[s.id]}">`);
    await q.evaluate(() => document.fonts.ready); await q.waitForTimeout(200); await q.screenshot({ path: `store/screens/${lang}/${n++}_${s.id}.png` });
  }
}
await b.close(); sv.kill();
