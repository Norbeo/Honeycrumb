// Scène Canvas : salle, clients chibi, employés, particules. Purement visuelle (l'argent est géré par core/econ).
// Chaque élément a un dessin de secours vectoriel ; si une illustration existe dans assets (ex. cust_01), elle la remplace.
import { img, blit, setRatio } from './assets.js';
import { ROOM_BY_ID, PRODUCT_BY_ID, STAFF, GUESTS, CFG } from '../data/content.js';
import * as E from '../core/econ.js';
import { fmt } from '../core/format.js';
import { petReady } from '../core/extras.js';
import { drawAmbience } from './ambience.js';
import { t as tr } from '../i18n/index.js';
import { OUT, rr, ell } from './draw.js';
import { drawEquip, drawCarpet, drawParasol } from './equip.js';

const W = 360;
const HAIRS = ['#6b4226', '#2f2a3a', '#d98a3d', '#f2c14e', '#c4527a', '#4d7fa8', '#8a5fb5', '#3f3f3f'];
const SKINS = ['#ffe0c7', '#ffd2b0', '#f1bf98', '#d9a077', '#b97d55'];
const OUTFITS = ['#f28b82', '#82b7f2', '#8fd19e', '#f7c873', '#c6a0f0', '#f4a6c8', '#7fd3d1', '#f0a36b'];
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

/** Personnage chibi vectoriel. (x, y) = pieds. o = { hair, hairColor, skin, outfit, hat, apron, phase, bob, scale } */
function chibi(c, x, y, o, t) {
  const sc = o.scale || 1;
  const bob = Math.sin(t * (o.speed || 6) + (o.phase || 0)) * (o.bob ?? 1.2);
  c.save(); c.translate(x, y); c.scale(sc, sc);
  ell(c, 0, 1, 10, 3, 'rgba(60,30,10,.18)');
  // pieds
  ell(c, -4, -2, 3.6, 2.4, '#8a5a3c', true); ell(c, 4, -2, 3.6, 2.4, '#8a5a3c', true);
  // corps
  rr(c, -7.5, -17 + bob * 0.4, 15, 14, 5); c.fillStyle = o.outfit; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.4; c.stroke();
  if (o.apron) { rr(c, -5, -14 + bob * 0.4, 10, 11, 3); c.fillStyle = '#fffaf0'; c.fill(); c.lineWidth = 1; c.stroke(); }
  // bras
  ell(c, -9.5, -11 + bob * 0.4, 2.8, 3.2, o.skin, true); ell(c, 9.5, -11 + bob * 0.4, 2.8, 3.2, o.skin, true);
  const hy = -27 + bob;
  // cheveux arrière
  c.fillStyle = o.hairColor; c.strokeStyle = OUT; c.lineWidth = 1.4;
  if (o.hair === 3) { ell(c, -12, hy + 4, 4, 8, o.hairColor, true); ell(c, 12, hy + 4, 4, 8, o.hairColor, true); }
  if (o.hair === 1) ell(c, 0, hy - 14, 5.5, 5, o.hairColor, true);
  if (o.hair === 5) { ell(c, -10, hy - 11, 4.5, 4.5, o.hairColor, true); ell(c, 10, hy - 11, 4.5, 4.5, o.hairColor, true); }
  if (o.hair === 0 || o.hair === 7) { ell(c, 0, hy + 1, 14.5, 13.5, o.hairColor, true); }
  // tête
  ell(c, 0, hy, 13, 12, o.skin, true);
  // frange / dessus
  c.fillStyle = o.hairColor;
  c.beginPath(); c.ellipse(0, hy - 2, 13.2, 10.5, 0, Math.PI, Math.PI * 2); c.closePath(); c.fill(); c.stroke();
  if (o.hair === 2) { for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 5 - 3, hy - 10); c.lineTo(i * 5, hy - 17); c.lineTo(i * 5 + 3, hy - 10); c.closePath(); c.fill(); c.stroke(); } }
  if (o.hair === 4) { c.fillStyle = o.outfit; rr(c, -13, hy - 13, 26, 7, 3.5); c.fill(); c.stroke(); rr(c, -4, hy - 9, 19, 3.5, 1.7); c.fill(); c.stroke(); }
  if (o.hair === 6) { ell(c, -8, hy - 13, 3.6, 4.5, o.outfit, true); ell(c, 8, hy - 13, 3.6, 4.5, o.outfit, true); }
  if (o.hair === 7) { for (let i = -2; i <= 2; i++) ell(c, i * 5.2, hy - 10, 3.6, 3.6, o.hairColor, true); }
  if (o.hat) { // toque de boulanger
    c.fillStyle = '#fffaf0'; rr(c, -9, hy - 17, 18, 9, 3); c.fill(); c.stroke();
    ell(c, -5, hy - 20, 5, 4.5, '#fffaf0', true); ell(c, 5, hy - 20, 5, 4.5, '#fffaf0', true); ell(c, 0, hy - 22, 5.5, 5, '#fffaf0', true);
  }
  // visage
  ell(c, -5, hy + 1, 2.1, 3, OUT); ell(c, 5, hy + 1, 2.1, 3, OUT);
  ell(c, -4.4, hy - 0.2, 0.8, 0.9, '#fff'); ell(c, 5.6, hy - 0.2, 0.8, 0.9, '#fff');
  ell(c, -8.6, hy + 4.6, 2.6, 1.7, 'rgba(255,120,140,.55)'); ell(c, 8.6, hy + 4.6, 2.6, 1.7, 'rgba(255,120,140,.55)');
  c.beginPath(); c.arc(0, hy + 5, o.happy ? 2.6 : 1.8, 0.1 * Math.PI, 0.9 * Math.PI); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke();
  c.restore();
}

// Décors illustrés, mesurés sur chaque image (fractions) : floor = ligne mur/sol, win et door = vitres [x, y, largeur, hauteur], teintées selon l'heure.
const BG = {
  counter: { floor: 0.597, win: [0.284, 0.13, 0.137, 0.177], door: [0.032, 0.374, 0.082, 0.1] },
  tea: { floor: 0.596, win: [0.286, 0.158, 0.133, 0.146], door: [0.033, 0.376, 0.076, 0.097] },
  hall: { floor: 0.574, win: [0.279, 0.098, 0.116, 0.29], arch: 0.85 },
  terrace: { floor: 0.596, sky: true }, // en plein air : c'est toute la scène qui change avec l'heure
};
const CUST_H = { cust_02: 49, cust_09: 49, cust_21: 50, cust_32: 52, cust_35: 48, cust_41: 66, cust_43: 61 }; // enfants plus petits, haut-de-forme et couronne en plus (58 par défaut)

function drawSpriteOrChibi(c, spriteId, x, y, look, t, h = 58) {
  const im = spriteId && img(spriteId);
  if (im) {
    const bob = Math.sin(t * (look.speed || 6) + (look.phase || 0)) * 1.2;
    const w = (im.width / im.height) * h; const walk = (look.speed || 6) > 8;
    const sq = 1 + Math.sin(t * (look.speed || 6) + (look.phase || 0)) * (walk ? 0.03 : 0.018);
    c.save(); c.translate(x, y); ell(c, 0, 1, 11, 3.2, 'rgba(60,30,10,.2)');
    if (walk) c.rotate(Math.sin(t * (look.speed || 6) * 0.5 + (look.phase || 0)) * 0.07);
    c.scale(2 - sq, sq); blit(c, im, -w / 2, -h + (walk ? -Math.abs(bob) : 0), w, h); c.restore();
  } else chibi(c, x, y, look, t);
}

function heart(c, x, y, k = 1) { c.fillStyle = '#ff6f91'; c.beginPath(); c.arc(x - 2.2 * k, y, 2.6 * k, 0, Math.PI * 2); c.arc(x + 2.2 * k, y, 2.6 * k, 0, Math.PI * 2); c.moveTo(x + 4.6 * k, y + 1.2 * k); c.lineTo(x, y + 6 * k); c.lineTo(x - 4.6 * k, y + 1.2 * k); c.lineTo(x, y - 1.2 * k); c.closePath(); c.fill(); }

export class Scene {
  /** @param {HTMLCanvasElement} canvas @param {{onTip:(roomId:string,amount:number)=>void, onGolden:()=>void}} cb */
  constructor(canvas, cb) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.cb = cb;
    this.t = 0; this.room = 'counter'; this.customers = []; this.parts = []; this.spawnAcc = 0; this.nextId = 1; this.order = 0;
    this.golden = null; this.combo = 0; this.comboAt = -99; this.pet = { x: 60, tx: 90, wait: 1, dir: 1, love: 0 }; this.coinSfxAt = 0; this.onPay = null;
    this.resize();
  }
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = this.canvas.clientWidth || 360; const h = this.canvas.clientHeight || 240;
    this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
    this.scale = w / W; this.bgKey = ''; setRatio(dpr * this.scale); this.H = h / this.scale; this.dpr = dpr; this.cssW = w; this.cssH = h;
    this.wallH = this.H * 0.58; this.walkY = this.wallH + (this.H - this.wallH) * 0.52;
    this.queueX = [194, 168, 142, 116]; this.doorX = 16;
    this.layoutSeats();
  }
  layoutSeats() {
    const n = ROOM_BY_ID[this.room].seats; const tables = n / 2; this.tables = [];
    const xs = tables === 2 ? [70, 110] : tables === 3 ? [48, 84, 120] : [38, 66, 94, 122];
    for (let i = 0; i < tables; i++) this.tables.push({ x: xs[i], y: this.wallH + 8 + (i % 2) * (this.H - this.wallH - 26) * 0.6 });
    this.seats = this.tables.flatMap((tb) => [{ x: tb.x - 13, y: tb.y + 8, taken: false }, { x: tb.x + 13, y: tb.y + 8, taken: false }]);
  }
  setRoom(id) {
    this.room = id; this.custBag = null; this.customers = []; this.parts = []; this.layoutSeats();
    this.spawnAcc = 1; // un premier client rapidement
  }
  spawnGolden() {
    if (this.golden) return;
    this.golden = { x: -20, y: this.wallH + 16, t: 0, look: { hair: 6, hairColor: '#f2c14e', skin: SKINS[0], outfit: '#f5c542', phase: 0, happy: true, scale: 1.15 } };
  }
  // ---------- logique visuelle ----------
  update(dt, s, now) {
    this.t += dt;
    const rate = Math.min(1.2, E.arrivalRate(s, this.room)); this.visRate = rate;
    const queue = this.customers.filter((c) => ['enter', 'queue', 'order'].includes(c.state)).length;
    this.spawnAcc += dt * rate;
    if (this.spawnAcc >= 1 && queue < 4 && this.customers.length < 9) { this.spawnAcc -= 1; this.spawn(s); }
    else if (this.spawnAcc > 2) this.spawnAcc = 2;
    // file d'attente
    const waiting = this.customers.filter((c) => ['enter', 'queue', 'order'].includes(c.state)).sort((a, b) => a.order - b.order);
    waiting.forEach((c, i) => { c.tx = this.queueX[Math.min(i, 3)]; c.ty = this.walkY + (i % 2) * 5; if (i === 0 && c.state === 'queue') { c.state = 'order'; c.timer = 0.85; } });
    for (const c of this.customers) this.stepCustomer(c, dt, s, now);
    this.customers = this.customers.filter((c) => !c.dead);
    if (this.golden) {
      const g = this.golden; g.t += dt; g.x += 38 * dt; g.y = this.wallH + 16 + Math.sin(g.t * 2) * 3;
      if (Math.random() < 0.5) this.parts.push({ type: 'spark', x: g.x + rand(-12, 12), y: g.y - rand(0, 36), vx: 0, vy: -10, life: 0.7, max: 0.7 });
      if (g.x > W + 30) this.golden = null;
    }
    this.stepPet(dt, s);
    for (const p of this.parts) { p.life -= dt; p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; if (p.type === 'heart') p.vy -= 0 ; }
    this.parts = this.parts.filter((p) => p.life > 0);
  }
  spawn(s) {
    const look = { hair: Math.floor(rand(0, 8)), hairColor: pick(HAIRS), skin: pick(SKINS), outfit: pick(OUTFITS), phase: rand(0, 6), speed: rand(5, 8), happy: Math.random() < 0.6 };
    const have = GUESTS.filter((g) => (!g.room || g.room === this.room) && img(g.id)).map((g) => g.id);
    this.customers.push({ id: this.nextId++, x: this.doorX, y: this.walkY, tx: 200, ty: this.walkY, state: 'enter', timer: 0, look, sprite: have.length < 4 && Math.random() < 0.7 ? null : this.nextCustomer(have), tipped: false, order: this.order++, prod: this.pickProduct(s) });
  }
  /** Sac mélangé : tous les clients défilent avant qu'un visage ne revienne, et jamais deux identiques à l'écran. */
  nextCustomer(have) {
    if (!have.length) return null;
    const here = new Set(this.customers.map((x) => x.sprite));
    if (!this.custBag || !this.custBag.length) { this.custBag = have.slice(); for (let i = this.custBag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.custBag[i], this.custBag[j]] = [this.custBag[j], this.custBag[i]]; } }
    const i = this.custBag.findIndex((id) => !here.has(id));
    return this.custBag.splice(i < 0 ? 0 : i, 1)[0];
  }
  /** Un client ne commande que ce qui est déjà à la carte. */
  pickProduct(s) { const all = ROOM_BY_ID[this.room].products; const open = all.filter((id) => E.level(s, id) > 0); const ids = open.length ? open : all.slice(0, 1); return ids[Math.floor(Math.random() * ids.length)]; }
  /** Le compagnon trottine devant la salle, s'arrête, repart. */
  stepPet(dt, s) {
    const p = this.pet; if (!s.style.pet) return;
    p.love = Math.max(0, p.love - dt);
    if (p.wait > 0) { p.wait -= dt; if (p.wait <= 0) { p.tx = rand(24, 205); p.dir = p.tx > p.x ? 1 : -1; } return; }
    const d = p.tx - p.x; if (Math.abs(d) < 1.5) { p.wait = rand(1.5, 5); return; }
    p.x += Math.sign(d) * Math.min(Math.abs(d), 34 * dt);
  }
  get petY() { return Math.min(this.H - 4, this.walkY + 19); }
  /** Petit éclat sur la pâtisserie qu'on vient d'améliorer. */
  sparkle(id, n = 1) {
    const i = ROOM_BY_ID[this.room].products.indexOf(id); if (i < 0 || this.parts.length > 90) return; const x = 288 + (i - 1) * 32, y = this.wallH + 30;
    for (let k = 0; k < 7; k++) this.parts.push({ type: 'spark', x: x + rand(-12, 12), y: y + rand(-10, 8), vx: rand(-22, 22), vy: rand(-46, -12), life: 0.55, max: 0.55 });
    this.parts.push({ type: 'text', text: '+' + n, x, y: y - 16, vy: -24, life: 0.7, max: 0.7, color: '#4c9a63' });
  }
  freeSeat() { const f = this.seats.filter((s) => !s.taken); return f.length ? pick(f) : null; }
  stepCustomer(c, dt, s, now) {
    const sp = 62 * dt;
    const move = () => {
      const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy);
      if (d <= sp) { c.x = c.tx; c.y = c.ty; return true; }
      c.x += (dx / d) * sp; c.y += (dy / d) * sp; return false;
    };
    switch (c.state) {
      case 'enter': if (move()) c.state = 'queue'; break;
      case 'queue': move(); break;
      case 'order': {
        move(); c.timer -= dt;
        if (c.timer <= 0 && Math.abs(c.x - c.tx) < 2) {
          const pay = E.payPerCustomer(s, this.room, now) * (E.arrivalRate(s, this.room) / this.visRate);
          this.parts.push({ type: 'text', text: '+' + fmt(pay), x: c.x + 6, y: c.y - 44, vy: -22, life: 1.1, max: 1.1, color: '#c9791b' });
          this.parts.push({ type: 'coin', x: c.x + 2, y: c.y - 30, vy: -30, life: 0.6, max: 0.6 });
          if (this.t - this.coinSfxAt > 0.35 && this.onPay) { this.coinSfxAt = this.t; this.onPay(); }
          const seat = this.freeSeat();
          if (seat) { seat.taken = true; c.seat = seat; c.tx = seat.x; c.ty = seat.y; c.state = 'toSeat'; } else { c.tx = this.doorX - 24; c.ty = this.walkY + 6; c.state = 'leave'; }
        }
        break;
      }
      case 'toSeat': if (move()) { c.state = 'eat'; c.timer = rand(3.5, 6); } break;
      case 'eat':
        c.timer -= dt;
        if (c.timer <= 0) { c.seat.taken = false; c.tx = this.doorX - 24; c.ty = this.walkY + 6; c.state = 'leave'; this.parts.push({ type: 'heart', x: c.x, y: c.y - 62, vy: -16, life: 0.9, max: 0.9 }); }
        break;
      case 'leave': if (move()) c.dead = true; break;
      default: break;
    }
  }
  /** Tap en coordonnées CSS du canvas. Renvoie 'golden' | 'tip' | null. */
  pointer(px, py, s, now) {
    const x = px / this.scale, y = py / this.scale;
    if (this.golden && Math.hypot(x - this.golden.x, y - (this.golden.y - 18)) < 34) { this.golden = null; this.cb.onGolden(); return 'golden'; }
    if (s.style.pet && Math.hypot(x - this.pet.x, y - (this.petY - 13)) < 19 && petReady(s, now)) { const c = this.cb.onPet(); this.pet.love = 1.6; this.pet.wait = 1.8; this.pet.tx = this.pet.x; this.parts.push({ type: 'text', text: '+' + fmt(c), x: this.pet.x, y: this.petY - 34, vy: -24, life: 1.1, max: 1.1, color: '#d6457a' }); for (let i = 0; i < 5; i++) this.parts.push({ type: 'heart', x: this.pet.x + rand(-12, 12), y: this.petY - 26, vx: rand(-12, 12), vy: rand(-34, -16), life: 0.9, max: 0.9 }); return 'pet'; }
    let best = null, bd = 1e9;
    for (const c of this.customers) {
      if (c.tipped || c.state === 'leave') continue;
      const d = Math.hypot(x - c.x, y - (c.y - 16)); if (d < 26 && d < bd) { best = c; bd = d; }
    }
    if (!best) return null;
    best.tipped = true; best.look.happy = true;
    this.combo = this.t - this.comboAt <= CFG.comboWindow ? this.combo + 1 : 1; this.comboAt = this.t;
    const tip = E.tipValue(s, this.room, now) * E.comboMult(this.combo);
    if (this.combo >= 3) { this.parts = this.parts.filter((p) => p.type !== 'combo'); this.parts.push({ type: 'combo', text: tr('combo', { n: this.combo }), x: Math.max(48, Math.min(W - 48, best.x)), y: best.y - 84, vy: -8, life: 1.1, max: 1.1, k: Math.min(1, this.combo / 12) }); }
    this.parts.push({ type: 'text', text: '+' + fmt(tip), x: best.x, y: best.y - 68, vy: -26, life: 1, max: 1, color: '#d6457a' });
    for (let i = 0; i < 3; i++) this.parts.push({ type: 'heart', x: best.x + rand(-8, 8), y: best.y - 60, vx: rand(-14, 14), vy: rand(-34, -18), life: 0.8, max: 0.8 });
    this.cb.onTip(this.room, tip, best.sprite, this.combo);
    return 'tip';
  }
  burst(kind = 'confetti') {
    for (let i = 0; i < 46; i++) this.parts.push({ type: 'conf', x: rand(20, W - 20), y: this.H * 0.2, vx: rand(-30, 30), vy: rand(10, 60), life: rand(1.2, 2.2), max: 2.2, color: pick(OUTFITS) });
  }
  // ---------- dessin ----------
  draw(s, now) {
    const c = this.ctx; const th = ROOM_BY_ID[this.room];
    c.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, 0, 0);
    c.clearRect(0, 0, W, this.H);
    const bg = img(`room_bg_${this.room}`);
    if (bg) this.drawBackdrop(c, bg); else this.drawRoom(c, th);
    drawEquip(c, s, this.room, 'wall', this.wallH, this.t);
    if (s.equip['hall.3'] && this.room === 'hall') drawCarpet(c, this.walkY);
    this.drawTables(c, s, th);
    // personnel : derrière le comptoir, sauf le 3e employé qui sert en salle
    const bx = 286, by = this.wallH + 4;
    const skin = s.style.skin !== 'baker' && img('skin_' + s.style.skin) ? 'skin_' + s.style.skin : 'baker';
    drawSpriteOrChibi(c, skin, bx, by, { hair: 0, hairColor: '#8a5a3c', skin: SKINS[0], outfit: '#f6efe3', hat: true, apron: true, phase: 0, speed: 3, bob: 1.5, happy: true }, this.t, 62);
    const staffPos = [[246, by], [326, by], [215, this.wallH + 20]];
    const staff = STAFF.filter((st) => st.room === this.room && E.staffLevel(s, st.id) > 0);
    const drawStaff = (st) => {
      const [sx, sy] = staffPos[st.slot]; const idx = STAFF.indexOf(st);
      drawSpriteOrChibi(c, `staff_${st.id}`, sx, sy, { hair: (idx * 3) % 8, hairColor: HAIRS[(idx * 5) % 8], skin: SKINS[idx % 5], outfit: OUTFITS[(idx * 3) % 8], apron: st.slot !== 2, phase: idx, speed: 4, happy: true, scale: 0.92 }, this.t, st.id === 'auguste' ? 66 : st.id === 'gus' ? 62 : 56);
    };
    staff.filter((st) => st.slot !== 2).forEach(drawStaff);
    this.drawCounter(c, s, th);
    drawEquip(c, s, this.room, 'top', this.wallH, this.t);
    staff.filter((st) => st.slot === 2).forEach(drawStaff);
    drawEquip(c, s, this.room, 'front', this.wallH, this.t, this.H);
    // clients (triés par profondeur)
    const list = [...this.customers].sort((a, b) => a.y - b.y);
    for (const cu of list) {
      drawSpriteOrChibi(c, cu.sprite, cu.x, cu.y, { ...cu.look, bob: cu.state === 'eat' ? 0.4 : 1.6, speed: cu.state === 'eat' || cu.state === 'queue' || cu.state === 'order' ? 3 : 11 }, this.t, CUST_H[cu.sprite]);
      if (cu.state === 'order') this.drawBubble(c, cu);
      else if (cu.sprite && !cu.tipped && s.goalIdx > 0 && !s.guests[cu.sprite] && img('ui_star')) { const sy = cu.y - (CUST_H[cu.sprite] || 58) - 11 + Math.sin(this.t * 4 + cu.id) * 1.5; blit(c, img('ui_star'), cu.x - 6, sy, 12, 12); } // nouveau visage pour le carnet
    }
    const para = this.room === 'terrace' && s.equip['terrace.1'] && img('equip_terrace_1');
    if (para) for (const tb of this.tables) { const h = 72, w = (para.width / para.height) * h; blit(c, para, tb.x - w / 2, tb.y + 6 - h, w, h); }
    if (this.room === 'terrace' && s.equip['terrace.1'] && !para) for (const tb of this.tables) drawParasol(c, tb.x, tb.y + 2, th.accent);
    if (s.style.pet) this.drawPet(c, s, now);
    drawAmbience(c, s.style.amb, this.t, W, this.H);
    this.drawHint(c, s, list);
    if (this.golden) { const g = this.golden; drawSpriteOrChibi(c, 'golden', g.x, g.y, g.look, this.t, 66); if (!img('golden')) ell(c, g.x, g.y - 52, 4, 4, '#ffe27a', true); }
    this.drawParts(c);
  }
  /** Décor + lumière du moment, préparés une fois puis recopiés tels quels (refaits chaque heure, 3 fois par seconde la nuit pour les étoiles). */
  drawBackdrop(c, bg) {
    const hr = new Date().getHours(); const night = hr >= 20 || hr < 6; const key = `${this.room}|${this.canvas.width}x${this.canvas.height}|${hr}|${night ? Math.floor(this.t * 3) : 0}`;
    if (key !== this.bgKey) {
      this.bgKey = key; const cv = this.bgCv || (this.bgCv = document.createElement('canvas')); if (cv.width !== this.canvas.width || cv.height !== this.canvas.height) { cv.width = this.canvas.width; cv.height = this.canvas.height; }
      const g = cv.getContext('2d'); g.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, 0, 0); g.imageSmoothingQuality = 'high';
      const meta = BG[this.room] || { floor: 0.58 }; const f = bg.height * meta.floor;
      g.drawImage(bg, 0, 0, bg.width, f, 0, 0, W, this.wallH); g.drawImage(bg, 0, f, bg.width, bg.height - f, 0, this.wallH, W, this.H - this.wallH);
      if (meta.win) this.tintWindow(g, meta); else if (meta.sky) this.tintSky(g);
    }
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.bgCv, 0, 0); c.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, 0, 0);
  }
  drawPet(c, s, now) {
    const im = img('pet_' + s.style.pet); if (!im) return; const p = this.pet, y = this.petY, moving = p.wait <= 0; const h = s.style.pet === 'bunny' ? 36 : 29, w = (im.width / im.height) * h;
    const hop = moving ? Math.abs(Math.sin(this.t * 9)) * 3.5 : 0; const sq = 1 + Math.sin(this.t * (p.love > 0 ? 12 : 3)) * (p.love > 0 ? 0.06 : 0.025);
    c.save(); c.translate(p.x, y); ell(c, 0, 0.5, 9, 2.6, 'rgba(60,30,10,.2)'); c.scale(p.dir * (2 - sq), sq); blit(c, im, -w / 2, -h - hop, w, h); c.restore();
    if (petReady(s, now) && p.love <= 0) heart(c, p.x, y - h - 9 + Math.sin(this.t * 4) * 1.5, 1.25);
  }
  drawRoom(c, th) {
    const wh = this.wallH;
    const g = c.createLinearGradient(0, 0, 0, wh); g.addColorStop(0, th.wall); g.addColorStop(1, th.wall2);
    c.fillStyle = g; c.fillRect(0, 0, W, wh + 2);
    // lambris
    c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(0, wh - 22, W, 22); c.fillStyle = 'rgba(107,66,38,.25)'; c.fillRect(0, wh - 23, W, 2);
    // sol (planches)
    c.fillStyle = th.floor; c.fillRect(0, wh, W, this.H - wh);
    c.strokeStyle = 'rgba(107,66,38,.22)'; c.lineWidth = 1;
    for (let y = wh + 14; y < this.H; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    for (let i = 0; i < 14; i++) { const y0 = wh + 14 + (i % 3) * 16; c.beginPath(); c.moveTo(i * 28 + (i % 2) * 14, y0 - 14); c.lineTo(i * 28 + (i % 2) * 14, y0); c.stroke(); }
    // fanions
    for (let i = 0; i < 12; i++) { const x = i * 32 + 8; c.beginPath(); c.moveTo(x, 4 + Math.sin(i) * 2); c.lineTo(x + 14, 4 + Math.sin(i) * 2); c.lineTo(x + 7, 18); c.closePath(); c.fillStyle = i % 2 ? th.accent : '#fff3e0'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); }
    // fenêtre + rayons
    this.drawWindow(c, 92, 30, 62, 52, th);
    const h0 = new Date().getHours(); c.fillStyle = h0 >= 20 || h0 < 6 ? 'rgba(180,200,255,.07)' : 'rgba(255,240,180,.16)'; c.beginPath(); c.moveTo(100, 82); c.lineTo(150, 82); c.lineTo(190, wh + 40); c.lineTo(120, wh + 40); c.closePath(); c.fill();
    // porte
    c.fillStyle = '#a8703f'; rr(c, 2, wh - 52, 30, 64, 12); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.6; c.stroke();
    ell(c, 24, wh - 18, 1.8, 1.8, '#ffd87a', true);
    // décor par salle
    if (th.id === 'counter') { // étagère de bocaux
      c.fillStyle = '#b27a4a'; rr(c, 172, 46, 44, 5, 2); c.fill(); c.stroke();
      for (let i = 0; i < 3; i++) { rr(c, 176 + i * 13, 30, 10, 16, 3); c.fillStyle = ['#ffd27a', '#f6a6b2', '#a9e0b4'][i]; c.fill(); c.stroke(); }
    }
    if (th.id === 'terrace') { for (let i = 0; i < 14; i++) { rr(c, 34 + i * 14, wh - 30, 9, 30, 3); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.3; c.stroke(); } }
  }
  /** Main animée au-dessus d'un client tant que le joueur n'a pas découvert les pourboires. */
  drawHint(c, s, list) {
    if (s.stats.taps >= 3 || s.goalIdx > 0) return;
    const cu = [...list].sort((a, b) => a.order - b.order).find((x) => !x.tipped && x.state !== 'leave' && x.x > 100); if (!cu) return; // toujours le premier de la file
    const y = cu.y + 12 + Math.abs(Math.sin(this.t * 4)) * 6;
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.beginPath(); c.arc(cu.x, cu.y - 18, 20 + ((this.t * 14) % 10), 0, Math.PI * 2); c.stroke();
    // Flèche de miel qui pointe vers le client à toucher
    c.beginPath(); [[0, -10], [10, 1], [4.5, 1], [4.5, 10], [-4.5, 10], [-4.5, 1], [-10, 1]].forEach(([dx, dy], i) => c[i ? 'lineTo' : 'moveTo'](cu.x + 2 + dx, y + dy)); c.closePath();
    c.lineJoin = 'round'; c.strokeStyle = OUT; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#ffc94d'; c.lineWidth = 1.5; c.fillStyle = '#ffc94d'; c.fill(); c.stroke();
  }
  drawTables(c, s, th) {
    const lace = this.room === 'tea' && s.equip['tea.1'] && !img('equip_tea_1');
    const cloth = this.room === 'tea' && s.equip['tea.1'] && img('equip_tea_1');
    for (const tb of this.tables) {
      const top = cloth || img(`table_${this.room}`);
      if (top) { const h = 30, w = (top.width / top.height) * h; ell(c, tb.x, tb.y + 14, 14, 4, 'rgba(60,30,10,.15)'); blit(c, top, tb.x - w / 2, tb.y + 15 - h, w, h); continue; }
      ell(c, tb.x, tb.y + 13, 15, 5, 'rgba(60,30,10,.15)');
      c.fillStyle = '#c28a55'; rr(c, tb.x - 2.5, tb.y + 2, 5, 12, 2); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.1; c.stroke();
      if (lace) { for (let i = -3; i <= 3; i++) ell(c, tb.x + i * 4.4, tb.y + 7.5 - Math.abs(i) * 0.9, 2.8, 3.4, '#fff', true); }
      ell(c, tb.x, tb.y + 2, 14, 7, lace ? '#fff' : '#fff6e6', true);
      if (lace) { c.setLineDash([2, 2]); c.beginPath(); c.ellipse(tb.x, tb.y + 2, 10.5, 4.8, 0, 0, Math.PI * 2); c.strokeStyle = th.accent; c.lineWidth = 1; c.stroke(); c.setLineDash([]); }
      ell(c, tb.x, tb.y + 1, 4, 2.5, th.accent, true);
    }
  }
  /** Soir et nuit en extérieur : ciel et jardin assombris, lune et étoiles, lumière douce au sol. */
  tintSky(c) {
    const hr = new Date().getHours(); const night = hr >= 20 || hr < 6; const dusk = !night && (hr >= 17 || hr < 8); if (!night && !dusk) return;
    const g = c.createLinearGradient(0, 0, 0, this.H); const f = this.wallH / this.H;
    if (night) { g.addColorStop(0, '#4b589f'); g.addColorStop(f * 0.98, '#8a93cf'); g.addColorStop(f, '#a9aede'); g.addColorStop(1, '#c3c5ea'); }
    else { g.addColorStop(0, 'rgba(255,158,150,.62)'); g.addColorStop(f * 0.62, 'rgba(255,205,150,.62)'); g.addColorStop(f * 0.8, 'rgba(255,190,130,.22)'); g.addColorStop(1, 'rgba(255,180,120,.16)'); }
    c.save(); if (night) c.globalCompositeOperation = 'multiply'; // un voile chaud le soir : multiplier du bleu par de l'orange donnerait du gris
    c.fillStyle = g; c.fillRect(0, 0, W, this.H); c.restore();
    if (!night) return;
    const k = this.wallH / 163; ell(c, 250, 44 * k, 13, 13, 'rgba(255,243,176,.2)'); ell(c, 250, 44 * k, 9, 9, '#fff3b0');
    [[24, 34], [58, 58], [98, 30], [140, 48], [176, 26], [206, 62], [226, 30], [286, 60], [318, 34], [344, 70], [120, 74], [40, 82]].forEach(([x, y], i) => ell(c, x, y * k, 1, 1, `rgba(255,255,255,${0.6 + 0.4 * Math.sin(this.t * 1.5 + i * 2)})`));
  }
  /** Soir et nuit sur les vitres d'un décor illustré. */
  tintWindow(c, meta) {
    const hr = new Date().getHours(); const night = hr >= 20 || hr < 6; const dusk = !night && (hr >= 17 || hr < 8); if (!night && !dusk) return;
    const ky = this.wallH / meta.floor; const [fx, fy, fw, fh] = meta.win; const x = fx * W, y = fy * ky, w = fw * W, h = fh * ky;
    c.save(); c.globalCompositeOperation = night ? 'multiply' : 'color'; c.fillStyle = night ? '#5663a8' : 'rgba(255,140,90,.8)'; const arch = (ax, ay, aw, ah, k) => { const r = aw / 2; c.beginPath(); c.moveTo(ax, ay + ah); c.lineTo(ax, ay + r * k); c.ellipse(ax + r, ay + r * k, r, r * k, 0, Math.PI, 0); c.lineTo(ax + aw, ay + ah); c.closePath(); c.fill(); };
    if (meta.arch) arch(x, y, w, h, meta.arch); else { rr(c, x, y, w, h, 3); c.fill(); }
    if (meta.door) { const [dx, dy, dw, dh] = meta.door; arch(dx * W, dy * ky, dw * W, dh * ky, 0.8); }
    c.restore();
    if (night) { ell(c, x + w * 0.78, y + h * 0.24, 4, 4, '#fff3b0'); for (const [a, b] of [[0.16, 0.2], [0.34, 0.36], [0.7, 0.72], [0.2, 0.78], [0.88, 0.62]]) ell(c, x + a * w, y + b * h, 0.9, 0.9, '#fff'); }
  }
  drawWindow(c, x, y, w, h, th) {
    const hr = new Date().getHours(); const night = hr >= 20 || hr < 6; const dusk = !night && (hr >= 17 || hr < 8);
    c.fillStyle = night ? '#3f4a7a' : dusk ? '#ffc9a3' : '#cfeeff'; rr(c, x, y, w, h, 8); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + w / 2, y + 2); c.lineTo(x + w / 2, y + h - 2); c.moveTo(x + 2, y + h / 2); c.lineTo(x + w - 2, y + h / 2); c.stroke();
    if (night) { ell(c, x + w - 14, y + 13, 5, 5, '#fff3b0'); for (const [a, b] of [[10, 12], [20, 34], [44, 38], [12, 42]]) ell(c, x + a, y + b, 1.1, 1.1, '#fff'); }
    else { ell(c, x + 14, y + 14, 9, 6, 'rgba(255,255,255,.8)'); ell(c, x + w - 16, y + 34, 7, 4, 'rgba(255,255,255,.7)'); }
    c.fillStyle = th.accent; rr(c, x - 4, y - 5, w + 8, 8, 4); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.3; c.stroke();
  }
  drawCounter(c, s, th) {
    const wh = this.wallH; const x = 224, y = wh - 2, w = 128, h = 40;
    const furn = (this.room === 'counter' && s.equip['counter.1'] && img('furn_counter_marble')) || img(`furn_${this.room}`);
    if (furn) { // comptoir illustré : vitrine vide, on y pose les pâtisseries
      const fw = 136, fh = 70, fx = 288 - fw / 2, fy = wh - 7; ell(c, 288, fy + fh, 64, 4, 'rgba(60,30,10,.18)'); blit(c, furn, fx, fy, fw, fh);
      this.drawDisplay(c, s, 288, fy + fh * 0.53, 32, 25); return;
    }
    c.fillStyle = '#e8b98a'; rr(c, x, y, w, h, 8); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.6; c.stroke();
    const marble = this.room === 'counter' && s.equip['counter.1'];
    c.fillStyle = marble ? '#f4f1ee' : th.accent; rr(c, x - 3, y - 4, w + 6, 10, 5); c.fill(); c.stroke();
    if (marble) { c.strokeStyle = 'rgba(120,120,140,.45)'; c.lineWidth = 1; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(x + 6 + i * 21, y - 2); c.lineTo(x + 13 + i * 21, y + 4); c.stroke(); } }
    // vitrine
    c.fillStyle = 'rgba(255,255,255,.55)'; rr(c, x + 8, y + 10, w - 16, 24, 6); c.fill(); c.lineWidth = 1.2; c.stroke();
    this.drawDisplay(c, s, x + 64, y + 22, 36, 22);
  }
  /** Les trois pâtisseries de la salle, centrées en (cx, cy) ; les recettes pas encore débloquées sont estompées. */
  drawDisplay(c, s, cx, cy, gap, size) {
    ROOM_BY_ID[this.room].products.forEach((id, i) => {
      const lv = E.level(s, id); const px = cx + (i - 1) * gap; const py = cy + Math.sin(this.t * 2 + i) * 0.8;
      c.globalAlpha = lv > 0 ? 1 : 0.28;
      const im = img(`product_${id}`);
      if (im) { const k = Math.min(size / im.height, (gap - 3) / im.width), hh = im.height * k, ww = im.width * k; blit(c, im, px - ww / 2, py - hh / 2, ww, hh); }
      else { c.font = '17px system-ui, "Apple Color Emoji", "Noto Color Emoji", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText(PRODUCT_BY_ID[id].emoji, px, py); }
      c.globalAlpha = 1;
    });
  }
  drawBubble(c, cu) {
    const x = cu.x, y = cu.y - (img(cu.sprite) ? 70 : 54);
    c.fillStyle = '#fff'; rr(c, x - 12, y - 11, 24, 21, 8); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke();
    c.beginPath(); c.moveTo(x - 3, y + 10); c.lineTo(x, y + 15); c.lineTo(x + 3, y + 10); c.closePath(); c.fillStyle = '#fff'; c.fill();
    const im = img(`product_${cu.prod}`);
    if (im) { const hh = 15, ww = (im.width / im.height) * hh; blit(c, im, x - ww / 2, y - 8, ww, hh); }
    else { c.font = '13px system-ui, "Apple Color Emoji", "Noto Color Emoji", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText(PRODUCT_BY_ID[cu.prod].emoji, x, y); }
  }
  drawParts(c) {
    for (const p of this.parts) {
      const a = Math.max(0, Math.min(1, p.life / p.max)); c.globalAlpha = Math.min(1, a * 1.6);
      if (p.type === 'text') { c.font = '800 12px "Baloo 2", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = '#fff'; c.strokeText(p.text, p.x, p.y); c.fillStyle = p.color; c.fillText(p.text, p.x, p.y); }
      else if (p.type === 'coin') { const ci = img('ui_coin'); if (ci) blit(c, ci, p.x - 6, p.y - 6, 12, 12); else ell(c, p.x, p.y, 4.2, 4.2, '#ffd35a', true); }
      else if (p.type === 'heart') heart(c, p.x, p.y);
      else if (p.type === 'combo') { const z = 15 + 7 * p.k + Math.max(0, p.life - 0.95) * 40; c.font = `800 ${z}px "Baloo 2", system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = OUT; c.strokeText(p.text, p.x, p.y); c.fillStyle = p.k > 0.9 ? '#ff8fb0' : '#ffd35a'; c.fillText(p.text, p.x, p.y); }
      else if (p.type === 'spark') { c.fillStyle = '#fff3a0'; c.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); }
      else if (p.type === 'conf') { c.fillStyle = p.color; c.fillRect(p.x, p.y, 5, 3); }
      c.globalAlpha = 1;
    }
  }
}
