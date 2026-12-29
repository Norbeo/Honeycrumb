// Interface DOM : HUD, objectif, onglets de salles, panneaux (menu, améliorations, objectifs, rénovation, boutique), modales.
import { t, getLang, setLang } from '../i18n/index.js';
import { fmt, fmtTime } from '../core/format.js';
import * as E from '../core/econ.js';
import * as M from '../core/meta.js';
import * as X from '../core/extras.js';
import {
  ROOMS, ROOM_BY_ID, PRODUCT_BY_ID, EQUIPMENT, STAFF, STAFF_MAX, STAFF_BONUS, MILESTONES, HERITAGE, CFG,
  GOALS, GUESTS, ACH_GROUPS, ACHIEVEMENTS, LOGIN_REWARDS, DAILY_REWARD, SHOP_ITEMS, DELIVERIES, COURIERS,
} from '../data/content.js';
import { iconHTML, hasImg } from '../render/assets.js';

const PEN = '<svg class="pen" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z" fill="#ffd35a" stroke="#6b4423" stroke-width="2.4" stroke-linejoin="round"/></svg>';
const LOCK = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="#6b4423" stroke-width="3" stroke-linecap="round"/><rect x="4" y="10" width="16" height="12" rx="4" fill="#f7bf45" stroke="#6b4423" stroke-width="2"/><circle cx="12" cy="16" r="2" fill="#6b4423"/></svg>';
const CHECK = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#5fbf7a" stroke="#6b4423" stroke-width="2"/><path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
import { priceOf, iapAvailable } from '../services/iap.js';
import { isNative } from '../services/platform.js';
import { CONFIG } from '../services/config.js';
import { showPrivacyOptions, consentInfo } from '../services/consent.js';
import { setSoundEnabled, setMusicEnabled, sfx } from '../audio.js';

const $ = (sel, root = document) => root.querySelector(sel);
// N'écrit dans la page que si la valeur a changé : évite de recréer textes et icônes plusieurs fois par seconde.
const txt = (el, v) => { v = String(v); if (el._v !== v) { el._v = v; el.textContent = v; } };
const put = (el, v) => { if (el._v !== v) { el._v = v; el.innerHTML = v; } };
const BUY_MODES = [1, 10, 100, 'max'];
const NAV = [
  { id: 'menu', ico: 'nav_menu', emo: '🥐', key: 'nav.menu' },
  { id: 'upgrades', ico: 'nav_upgrades', emo: '🔧', key: 'nav.upgrades' },
  { id: 'goals', ico: 'nav_goals', emo: '🎯', key: 'nav.goals' },
  { id: 'reno', ico: 'nav_reno', emo: '⭐', key: 'nav.reno' },
  { id: 'shop', ico: 'nav_shop', emo: '🛍️', key: 'nav.shop' },
];

export function createUI(game, scene) {
  const ui = { tab: 'menu', seg: { upgrades: 'equip', goals: 'daily' }, panel: null, modalQueue: [], modalOpen: false };
  const s = () => game.s;

  // =============== Modales ===============
  function modal({ title, html = '', actions = [], dismiss = true, cls = '' }) {
    return new Promise((resolve) => {
      const open = () => {
        ui.modalOpen = true;
        const root = $('#modal-root');
        const bd = document.createElement('div'); bd.className = 'backdrop'; bd.dataset.testid = 'modal';
        bd.innerHTML = `<div class="modal ${cls}" role="dialog" aria-modal="true">${title ? `<h2>${title}</h2>` : ''}<div class="mbody">${html}</div><div class="row"></div></div>`;
        const row = $('.row', bd);
        const close = (val) => { bd.remove(); ui.modalOpen = false; resolve(val); const next = ui.modalQueue.shift(); if (next) next(); };
        actions.forEach((a, i) => {
          const b = document.createElement('button'); b.className = `btn ${a.cls || ''}`; b.innerHTML = a.label; if (a.id) b.dataset.testid = a.id;
          b.onclick = async () => { if (a.onClick) { const keep = await a.onClick(bd); if (keep === 'keep') return; } close(a.value ?? i); };
          row.appendChild(b);
        });
        if (dismiss) bd.addEventListener('pointerdown', (e) => { if (e.target === bd) close(null); });
        root.appendChild(bd); bd.close = close; ui.currentModal = bd;
      };
      if (ui.modalOpen) ui.modalQueue.push(open); else open();
    });
  }
  // html : uniquement pour nos propres textes avec icônes, jamais pour une saisie.
  function toast(text, html = false) {
    const el = document.createElement('div'); el.className = 'toast'; el[html ? 'innerHTML' : 'textContent'] = text; $('#toast-root').appendChild(el); setTimeout(() => el.remove(), 2500);
    while ($('#toast-root').children.length > 2) $('#toast-root').firstChild.remove();
  }
  const rewardLine = (g) => [g.coins ? `${iconHTML('ui_coin', '🪙')} ${fmt(g.coins)}` : '', g.honey ? `${iconHTML('ui_honey', '🍯')} ${g.honey}` : ''].filter(Boolean).join('  ');

  // =============== HUD ===============
  function buildHud() {
    $('#hud').innerHTML = `
      <div class="hud-main"><div class="coins">${iconHTML('ui_coin', '🪙')}<span id="h-coins">0</span></div><div class="ips"><span id="h-ips">0</span></div></div>
      <div class="hud-right">
        <button class="pill" id="h-honey" data-testid="honey">${iconHTML('ui_honey', '🍯')}<span id="h-honey-n">0</span><i class="plus">+</i></button>
        <div class="pill" id="h-stars">${iconHTML('ui_star', '⭐')}<span id="h-stars-n">0</span></div>
        <button class="iconbtn" id="h-set" aria-label="${t('set.title')}" data-testid="settings">${iconHTML('ui_gear', '⚙️')}</button>
      </div>`;
    $('#h-honey').onclick = () => setTab('shop');
    $('#h-set').onclick = openSettings;
    put($('#scene-overlay'), `<button class="boost-btn" id="boost" data-testid="boost"></button><div class="vip-badge" id="vip" hidden>${iconHTML('ui_vip', '👑')} VIP</div><button class="room-name" id="style-btn" data-testid="style" aria-label="${t('style.title')}"><span id="roomname"></span>${PEN}</button>`);
    $('#style-btn').onclick = () => { sfx('tap'); openStyle(); };
    $('#boost').onclick = async () => { await game.rushByAd(); };
  }
  function updateHud() {
    const now = game.now(); const st = s();
    txt($('#h-coins'), fmt(st.coins));
    txt($('#h-ips'), `${fmt(E.totalIncome(st, now))}${t('hud.perSec')}`);
    txt($('#h-honey-n'), fmt(st.honey));
    txt($('#h-stars-n'), fmt(st.stars));
    const left = Math.max(0, (st.rushUntil - now) / 1000);
    const b = $('#boost'); b.classList.toggle('active', left > 0);
    put(b, left > 0 ? `${iconHTML('ui_rush', '⚡')} ${fmtTime(left)}` : `${iconHTML('ui_rush', '⚡')} x2 <i class="play"></i>`); b.setAttribute('aria-label', t('hud.boost'));
    $('#vip').hidden = !st.vip;
    txt($('#roomname'), st.style.name || 'Honeycrumb');
  }

  // =============== Objectif ===============
  function updateGoal() {
    const st = s(); const g = M.currentGoal(st); const el = $('#goal');
    if (!g) { el.innerHTML = `<div class="goal-txt">${t('goal.done')}</div>`; el.dataset.key = 'done'; return; }
    const prog = Math.min(g.target, M.goalProgress(st, g)); const ready = prog >= g.target;
    const key = g.id + (ready ? 'r' : '');
    if (el.dataset.key !== key) {
      el.dataset.key = key;
      const rw = M.grantPreview(st, g.reward, game.now());
      el.innerHTML = `<div class="goal-txt"><small>${st.goalIdx < GOALS.length ? `${t('goal.title')} ${st.goalIdx + 1}/${GOALS.length}` : t('goal.endless', { n: st.goalIdx + 1 })}</small>${goalText(g)}<div class="bar"><i></i></div></div><button class="btn honey ${ready ? 'pulse' : 'off'}" id="goal-claim" data-testid="goal-claim" ${ready ? '' : 'disabled'}>${ready ? t('goal.claim') : rewardLine({ coins: 0, honey: rw.honey }) || rewardLine(rw)}</button>`;
      $('#goal-claim').onclick = () => game.claimGoal();
    }
    $('#goal .bar i').style.width = `${Math.max(2, (prog / g.target) * 100)}%`;
    if (!ready) { const rw = M.grantPreview(st, g.reward, game.now()); put($('#goal-claim'), rewardLine(rw.honey ? { honey: rw.honey } : { coins: rw.coins })); }
  }
  function goalText(g) {
    return t(g.type === 'golden' && g.target > 1 ? 'goal.goldenN' : 'goal.' + g.type, { n: fmt(g.target), product: g.product ? t('product.' + g.product) : '', room: g.room ? t('room.' + g.room) : '' });
  }

  // =============== Salles ===============
  function buildRooms() {
    put($('#rooms'), ROOMS.map((r) => `<button class="room-tab" data-room="${r.id}" data-testid="room-${r.id}"><span class="rt-ico">${iconHTML('room_' + r.id, r.emoji)}</span><span>${t('room.short.' + r.id)}</span><small class="rt-sub"></small><i class="badge" hidden></i></button>`).join(''));
    $('#rooms').onclick = (e) => {
      const b = e.target.closest('.room-tab'); if (!b) return; const id = b.dataset.room; const r = ROOM_BY_ID[id];
      if (E.hasRoom(s(), id)) return setRoom(id);
      const prev = ROOMS[r.index - 1];
      if (!E.hasRoom(s(), prev.id)) return toast(t('room.needPrev'));
      if (s().coins < r.cost) { game.emit('deny'); return toast(t('room.needCoins', { n: fmt(r.cost) })); }
      if (game.unlockRoom(id)) { setRoom(id); toast(t('room.opened', { name: t('room.' + id) })); }
    };
  }
  function updateRooms() {
    $('#rooms').querySelectorAll('.room-tab').forEach((b) => {
      const id = b.dataset.room; const r = ROOM_BY_ID[id]; const open = E.hasRoom(s(), id);
      b.classList.toggle('cur', open && game.room === id);
      b.classList.toggle('locked', !open);
      const prevOpen = r.index === 0 || E.hasRoom(s(), ROOMS[r.index - 1].id);
      b.classList.toggle('can', !open && prevOpen && s().coins >= r.cost);
      b.querySelector('.badge').hidden = !(open && ui.tab === 'upgrades' && E.upgradeAvailable(s(), id));
      const sub = open ? '' : `${LOCK} ${fmt(r.cost)}`; const el = b.querySelector('.rt-sub'); if (el.dataset.v !== sub) { el.dataset.v = sub; el.innerHTML = sub; }
    });
  }
  function setRoom(id) { game.room = id; scene.setRoom(id); ui.panel = null; renderPanel(); }

  // =============== Navigation ===============
  function buildNav() {
    put($('#nav'), NAV.map((n) => `<button class="nav-btn" data-tab="${n.id}" data-testid="nav-${n.id}">${iconHTML(n.ico, n.emo)}<span>${t(n.key)}</span><i class="badge" hidden></i></button>`).join(''));
    $('#nav').onclick = (e) => { const b = e.target.closest('.nav-btn'); if (b) { sfx('tap'); setTab(b.dataset.tab); } };
  }
  function setTab(tab) { ui.tab = tab; ui.panel = null; renderPanel(); }
  function updateNav() {
    const st = s(); const now = game.now();
    $('#nav').querySelectorAll('.nav-btn').forEach((b) => {
      const id = b.dataset.tab; b.classList.toggle('cur', ui.tab === id);
      let badge = false;
      if (id === 'goals') badge = M.goalReady(st) || st.daily.missions.some((m) => M.missionReady(st, m)) || M.loginState(st, now).canClaim || X.anyDelivReady(st, now);
      if (id === 'reno') badge = E.starsOnReset(st) >= Math.max(3, Math.ceil(st.stars * 0.5));
      if (id === 'upgrades') badge = ROOMS.some((r) => E.upgradeAvailable(st, r.id));
      b.querySelector('.badge').hidden = !badge;
    });
  }

  // =============== Panneaux ===============
  function renderPanel() {
    const el = $('#panel'); el.scrollTop = 0;
    $('#rooms').hidden = !['menu', 'upgrades'].includes(ui.tab); // la barre de salles ne sert qu'à Menu/Améliorations
    const build = { menu: buildMenu, upgrades: buildUpgrades, goals: buildGoals, reno: buildReno, shop: buildShop }[ui.tab];
    ui.panel = build(el); updatePanel();
  }
  function updatePanel() { if (ui.panel && ui.panel.update) ui.panel.update(); }

  // --- Bouton avec répétition (maintenir pour acheter en rafale) ---
  function bindHold(btn, fn) {
    let t1 = null, t2 = null, held = false;
    const stop = () => { clearTimeout(t1); clearInterval(t2); t1 = t2 = null; };
    const run = () => { if (fn()) pop(btn); };
    // Achat au relâchement (clic) : faire défiler la liste en partant d'un bouton n'achète rien.
    btn.addEventListener('pointerdown', () => { held = false; if (btn.disabled) return; stop(); t1 = setTimeout(() => { held = true; t2 = setInterval(() => { if (!btn.disabled) run(); }, 90); }, 380); });
    btn.addEventListener('click', () => { stop(); if (held) { held = false; return; } run(); });
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, stop));
  }
  function pop(btn) { const p = btn.closest('.card')?.querySelector('.pic'); if (!p) return; p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); }

  // --- Menu (recettes de la salle courante) ---
  function buildMenu(el) {
    const room = ROOM_BY_ID[game.room];
    el.innerHTML = `<div class="mult"><span>${t('menu.income')} <b id="m-inc">0</b>${t('hud.perSec')}</span><button class="btn small" id="m-mode" data-testid="buy-mode"></button></div>` +
      room.products.map((id) => `<div class="card" data-id="${id}" data-testid="prod-${id}"><div class="pic">${iconHTML('product_' + id, PRODUCT_BY_ID[id].emoji)}</div>
        <div class="body"><div class="name"><span>${t('product.' + id)}</span><em class="lv"></em></div><span class="special" hidden>${t('special.badge')}</span><div class="sub"></div><div class="bar"><i></i></div></div>
        <button class="btn" data-testid="buy-${id}"><span class="bl"></span><small class="cost"></small></button></div>`).join('');
    $('#m-mode').onclick = () => { const i = BUY_MODES.indexOf(s().settings.buy); s().settings.buy = BUY_MODES[(i + 1) % BUY_MODES.length]; sfx('tap'); };
    el.querySelectorAll('.card').forEach((c) => bindHold($('.btn', c), () => game.buyProduct(c.dataset.id)));
    return {
      update() {
        const st = s(); const now = game.now(); const mode = st.settings.buy;
        txt($('#m-inc', el), fmt(E.roomIncome(st, game.room, now)));
        txt($('#m-mode', el), `${t('menu.buy')} ${mode === 'max' ? t('menu.max') : 'x' + mode}`);
        el.querySelectorAll('.card').forEach((c) => {
          const id = c.dataset.id; const p = PRODUCT_BY_ID[id]; const lv = E.level(st, id); const pv = E.previewBuy(st, id, mode);
          $('.special', c).hidden = st.special.id !== id;
          const per = E.specialMult(st, id) * p.income * E.milestoneMult(lv || 1) * E.roomMult(st, game.room) * E.globalMult(st, now);
          c.classList.toggle('locked', lv === 0);
          txt($('.lv', c), lv ? t('menu.level', { n: lv }) : '');
          txt($('.sub', c), lv ? `${fmt(per * lv)}${t('hud.perSec')}${E.nextMilestone(lv) ? `  •  ${t('menu.nextShort', { n: E.nextMilestone(lv) })}` : ''}` : t('menu.each', { n: fmt(per) }));
          const prevM = [...MILESTONES].reverse().find((m) => lv >= m) || 0; const nextM = E.nextMilestone(lv);
          $('.bar i', c).style.width = nextM ? `${Math.max(2, ((lv - prevM) / (nextM - prevM)) * 100)}%` : '100%';
          const b = $('.btn', c); b.disabled = !pv.ok; txt($('.bl', c), lv ? `+${fmt(pv.n)}` : t('menu.new')); put($('.cost', c), `${iconHTML('ui_coin', '🪙')} ${fmt(pv.cost)}`);
          const g = M.currentGoal(st); b.classList.toggle('pulse', pv.ok && st.goalIdx < 4 && st.stars === 0 && g.type === 'level' && g.product === id && lv < g.target);
        });
      },
    };
  }

  // --- Améliorations : équipement + équipe ---
  function buildUpgrades(el) {
    const seg = ui.seg.upgrades; const room = ROOM_BY_ID[game.room];
    const head = `<div class="seg"><button data-seg="equip" class="${seg === 'equip' ? 'cur' : ''}" data-testid="seg-equip">${t('tab.equip')}</button><button data-seg="team" class="${seg === 'team' ? 'cur' : ''}" data-testid="seg-team">${t('tab.team')}</button></div>`;
    let body = '';
    if (seg === 'equip') {
      body = EQUIPMENT.filter((e) => e.room === game.room).map((e) => `<div class="card" data-id="${e.id}" data-testid="equip-${e.id}"><div class="pic">${iconHTML('equip_' + e.id.replace('.', '_'), e.emoji)}</div><div class="body"><div class="name">${t('equip.' + e.id)}</div><div class="sub">${t('equip.desc', { n: e.mult })}</div></div><button class="btn honey"><span class="bl"></span><small class="cost"></small></button></div>`).join('');
    } else {
      body = STAFF.filter((x) => x.room === game.room).map((x) => `<div class="card" data-id="${x.id}" data-testid="staff-${x.id}"><div class="pic">${iconHTML('staff_' + x.id, x.emoji)}</div><div class="body"><div class="name"><span>${t('staff.' + x.id)}</span><em>${t('role.' + x.id)}</em></div><div class="sub"></div><div class="bar"><i></i></div></div><button class="btn honey"><span class="bl"></span><small class="cost"></small></button></div>`).join('');
    }
    el.innerHTML = head + body;
    el.querySelectorAll('.seg button').forEach((b) => { b.onclick = () => { ui.seg.upgrades = b.dataset.seg; setTab('upgrades'); }; });
    if (seg === 'equip') el.querySelectorAll('.card .btn').forEach((b) => bindHold(b, () => game.buyEquip(b.closest('.card').dataset.id)));
    else el.querySelectorAll('.card .btn').forEach((b) => bindHold(b, () => game.upgradeStaff(b.closest('.card').dataset.id)));
    return {
      update() {
        const st = s(); void room;
        el.querySelectorAll('.card').forEach((c) => {
          const b = $('.btn', c);
          if (seg === 'equip') {
            const owned = !!st.equip[c.dataset.id]; const e = EQUIPMENT.find((x) => x.id === c.dataset.id);
            b.disabled = owned || st.coins < e.cost; txt($('.bl', c), owned ? '✓' : t('menu.buy')); put($('.cost', c), owned ? t('equip.owned') : `${iconHTML('ui_coin', '🪙')} ${fmt(e.cost)}`);
            c.classList.toggle('locked', false);
          } else {
            const lv = E.staffLevel(st, c.dataset.id); const max = lv >= STAFF_MAX; const cost = E.staffCost(st, c.dataset.id);
            txt($('.sub', c), t('staff.bonus', { n: lv })); $('.bar i', c).style.width = `${Math.max(2, (lv / STAFF_MAX) * 100)}%`;
            b.disabled = max || st.coins < cost; txt($('.bl', c), max ? t('staff.max') : (lv ? t('staff.train') : t('staff.hire'))); put($('.cost', c), max ? '' : `${iconHTML('ui_coin', '🪙')} ${fmt(cost)}`);
          }
        });
      },
    };
  }

  // --- Objectifs : missions du jour + trophées ---
  function buildGoals(el) {
    const seg = ui.seg.goals;
    const head = `<div class="seg four"><button data-seg="daily" class="${seg === 'daily' ? 'cur' : ''}" data-testid="seg-daily">${t('tab.daily')}</button><button data-seg="deliv" class="${seg === 'deliv' ? 'cur' : ''}" data-testid="seg-deliv">${t('tab.deliv')}<i class="dot" hidden></i></button><button data-seg="trophies" class="${seg === 'trophies' ? 'cur' : ''}" data-testid="seg-trophies">${t('tab.trophies')}</button><button data-seg="guests" class="${seg === 'guests' ? 'cur' : ''}" data-testid="seg-guests">${t('tab.guests')}</button></div>`;
    let body = '';
    if (seg === 'daily') {
      body = `<div id="login"></div><div class="sec"><span>${t('daily.title')}</span><span class="muted">${t('daily.resets')}</span></div>` +
        s().daily.missions.map((m, i) => `<div class="card" data-i="${i}" data-testid="mission-${i}"><div class="pic">${iconHTML('nav_goals', '🎯')}</div><div class="body"><div class="name"></div><div class="sub"></div><div class="bar"><i></i></div></div><button class="btn honey"></button></div>`).join('') + `<div class="muted center" id="allbonus"></div>`;
    } else if (seg === 'deliv') {
      body = `<p class="muted" style="margin:2px 2px 6px">${t('deliv.help')}</p>` + COURIERS.map((c, i) => `<div class="card deliv" data-slot="${i}" data-testid="deliv-${i}"><div class="pic">${iconHTML('staff_' + c, '🛵')}</div><div class="body"></div></div>`).join('');
    } else if (seg === 'guests') {
      body = `<div class="sec"><span id="gb-n"></span><span class="muted" id="gb-b"></span></div><p class="muted" style="margin:0 2px 6px">${t('guest.help', { n: CFG.guestRegular })}</p><div class="guests">` +
        GUESTS.map((g) => `<div class="guest" data-gid="${g.id}" data-testid="guest-${g.id}"><div class="gp">${iconHTML(g.id, '🙂')}</div><span class="gn"></span><small class="gs"></small></div>`).join('') + '</div>';
    } else {
      body = `<div class="sec"><span>${t('ach.count', { n: E.achCount(s()) + '/' + ACHIEVEMENTS.length })}</span><span class="muted">${t('ach.bonus')}</span></div>` +
        ACH_GROUPS.map((g) => `<div class="card" data-g="${g.id}"><div class="pic">${iconHTML('ui_trophy', '🏆')}</div><div class="body"><div class="name"><span>${t('ach.' + g.id)}</span><em></em></div><div class="sub"></div><div class="bar"><i></i></div></div></div>`).join('');
    }
    el.innerHTML = head + body;
    el.querySelectorAll('.seg button').forEach((b) => { b.onclick = () => { ui.seg.goals = b.dataset.seg; setTab('goals'); }; });
    el.querySelectorAll('[data-i] .btn').forEach((b) => { b.onclick = () => game.claimMission(Number(b.closest('.card').dataset.i)); });
    return {
      update() {
        const st = s(); const now = game.now();
        $('[data-seg="deliv"] .dot', el).hidden = seg === 'deliv' || !X.anyDelivReady(st, now);
        if (seg === 'deliv') {
          el.querySelectorAll('[data-slot]').forEach((c) => {
            const i = Number(c.dataset.slot); const d = st.deliv[i]; const open = i < X.delivSlots(st); const ready = X.delivReady(st, i, now);
            const sig = !open ? 'lock' : !d ? 'idle' : ready ? 'ready' : 'run' + d.id; const box = $('.body', c); c.classList.toggle('locked', !open);
            if (c.dataset.sig !== sig) {
              c.dataset.sig = sig;
              if (!open) box.innerHTML = `<div class="name">${t('staff.' + COURIERS[i])}</div><div class="sub">${LOCK} ${i === 1 ? t('achd.rooms', { n: 3 }) : t('achd.stars', { n: 25 })}</div>`;
              else if (!d) box.innerHTML = `<div class="name">${t('deliv.idle', { name: t('staff.' + COURIERS[i]) })}</div><div class="dopts">${DELIVERIES.map((x) => `<button class="btn small" data-send="${x.id}" data-testid="send-${i}-${x.id}"><b>${x.sec < 3600 ? `${x.sec / 60} min` : `${x.sec / 3600} h`}</b><small></small></button>`).join('')}</div>`;
              else box.innerHTML = `<div class="name">${t(ready ? 'deliv.ready' : 'deliv.run', { name: t('staff.' + COURIERS[i]) })}</div><div class="sub"></div>${ready ? `<button class="btn honey pulse wide" data-claim data-testid="deliv-claim-${i}">${t('daily.claim')}</button>` : '<div class="bar"><i></i></div>'}`;
              box.querySelectorAll('[data-send]').forEach((b) => { b.onclick = () => game.sendDelivery(i, b.dataset.send); });
              const cl = $('[data-claim]', box); if (cl) cl.onclick = () => game.claimDelivery(i);
            }
            if (open && !d) box.querySelectorAll('[data-send]').forEach((b) => { const r = X.delivReward(st, DELIVERIES.find((x) => x.id === b.dataset.send)); put($('small', b), `<span>${iconHTML('ui_coin', '🪙')}${fmt(r.coins)}</span><span>${r.honey ? `${iconHTML('ui_honey', '🍯')}${r.honey}` : '&nbsp;'}</span>`); });
            else if (d) { const r = X.delivReward(st, DELIVERIES.find((x) => x.id === d.id) || DELIVERIES[0]); put($('.sub', box), `${rewardLine(r)}${ready ? '' : ` • ${fmtTime(Math.ceil((d.end - now) / 1000))}`}`); const bar = $('.bar i', box); if (bar) bar.style.width = `${Math.max(2, Math.min(100, ((now - d.start) / (d.end - d.start)) * 100))}%`; }
          });
        } else if (seg === 'daily') {
          const lg = M.loginState(st, now); const box = $('#login', el);
          const sig = `${lg.canClaim}-${lg.nextDay}`;
          if (box.dataset.sig !== sig) {
            box.dataset.sig = sig;
            box.innerHTML = `<div class="sec"><span>${t('login.title')}</span><span class="muted">${lg.canClaim ? '' : t('login.come')}</span></div><div class="days">${LOGIN_REWARDS.map((r, i) => `<div class="day ${i + 1 === lg.nextDay && lg.canClaim ? 'cur' : ''} ${(i + 1 < lg.nextDay) || (!lg.canClaim && i + 1 <= ((lg.streak - 1) % 7) + 1) ? 'done' : ''}">${t('login.day', { n: i + 1 })}<br>${r.honey ? `${iconHTML('ui_honey', '🍯')}${r.honey}` : iconHTML('ui_coin', '🪙')}</div>`).join('')}</div>${lg.canClaim ? `<button class="btn honey pulse wide" id="login-claim" data-testid="login-claim">${t('login.claim')}</button>` : ''}`;
            const lb = $('#login-claim', el); if (lb) lb.onclick = () => { game.claimLogin(); };
          }
          el.querySelectorAll('[data-i]').forEach((c) => {
            const m = st.daily.missions[Number(c.dataset.i)]; const pr = Math.min(m.target, M.missionProgress(st, m)); const ready = M.missionReady(st, m);
            const isCoins = m.stat === 'lifeEarned';
            txt($('.name', c), t('dm.' + m.id, { n: fmt(m.target) }));
            txt($('.sub', c), `${fmt(Math.floor(pr))} / ${fmt(m.target)}${isCoins ? '' : ''}`);
            $('.bar i', c).style.width = `${Math.max(2, (pr / m.target) * 100)}%`;
            const b = $('.btn', c); b.disabled = !ready; b.innerHTML = m.claimed ? '✓' : (ready ? t('daily.claim') : rewardLine({ honey: DAILY_REWARD.honey }));
            if (ready) b.classList.add('pulse'); else b.classList.remove('pulse');
          });
          txt($('#allbonus', el), st.daily.allClaimed ? t('daily.all', { n: 5 }) : '');
        } else if (seg === 'guests') {
          txt($('#gb-n', el), t('guest.count', { n: `${E.guestCount(st)}/${GUESTS.length}` })); txt($('#gb-b', el), t('guest.bonus', { n: E.guestPoints(st) }));
          el.querySelectorAll('[data-gid]').forEach((c) => {
            const g = GUESTS.find((x) => x.id === c.dataset.gid); const n = st.guests[g.id] || 0; const reg = E.isRegular(st, g.id);
            c.classList.toggle('unmet', !n); c.classList.toggle('regular', reg);
            txt($('.gn', c), n ? t('guest.' + g.id) : (g.room ? t('room.short.' + g.room) : '?')); txt($('.gs', c), reg ? t('guest.reg') : n ? `${n}/${CFG.guestRegular}` : '');
          });
        } else {
          el.querySelectorAll('[data-g]').forEach((c) => {
            const g = ACH_GROUPS.find((x) => x.id === c.dataset.g); const tiers = ACHIEVEMENTS.filter((a) => a.group === g.id);
            const done = tiers.filter((a) => st.ach[a.id]).length; const next = tiers.find((a) => !st.ach[a.id]);
            txt($('em', c), `${done}/${tiers.length}`);
            if (next) { const pr = Math.min(next.target, M.achProgress(st, next)); txt($('.sub', c), `${t('achd.' + g.id, { n: fmt(next.target) })}  (${fmt(Math.floor(pr))})`); $('.bar i', c).style.width = `${Math.max(2, (pr / next.target) * 100)}%`; }
            else { txt($('.sub', c), '✓'); $('.bar i', c).style.width = '100%'; }
          });
        }
      },
    };
  }

  // --- Rénovation ---
  function buildReno(el) {
    el.innerHTML = `<div class="card" style="display:block;text-align:center"><div class="stat-big">${iconHTML('ui_star', '⭐')} <span id="r-gain">0</span></div><div class="muted">${t('reno.gain')}</div>
      <div class="mult"><span>${t('reno.have')}</span><b id="r-have"></b></div><div class="mult"><span>${t('reno.bonus')}</span><b id="r-bonus"></b></div><div class="mult"><span>${t('reno.after')}</span><b id="r-after"></b></div>
      <div class="muted" style="margin-top:8px">${t('reno.next')}</div><div class="bar"><i id="r-bar"></i></div>
      <p class="muted" id="r-hint"></p><button class="btn pink" style="width:100%" id="r-go" data-testid="reno-go">${t('reno.go')}</button></div>
      <p class="muted center">${t('reno.sub')}</p><p class="muted center">${t('reno.keeps')}</p>
      <div class="sec"><span>${t('her.title')}</span></div>` +
      HERITAGE.map((h) => `<div class="card" data-h="${h.id}"><div class="pic">${iconHTML('ui_gift', '🎁')}</div><div class="body"><div class="name">${t('her.' + h.id)}</div><div class="sub">${h.stars} ${t('common.stars')}</div></div><span class="hk">🔒</span></div>`).join('');
    $('#r-go', el).onclick = async () => {
      const gain = E.starsOnReset(s()); if (gain < 1) return;
      const r = await modal({ title: t('nav.reno'), html: `<p>${t('reno.confirm', { n: gain })}</p>`, actions: [{ label: t('reno.go'), cls: 'pink', value: 'ok', id: 'reno-confirm' }, { label: t('common.cancel'), value: 'no' }] });
      if (r === 'ok') { const g = game.renovate(); if (g) { setRoom('counter'); toast(t('reno.done', { n: g })); } }
    };
    return {
      update() {
        const st = s(); const gain = E.starsOnReset(st);
        $('#r-bar', el).style.width = `${Math.max(2, E.starProgress(st) * 100)}%`;
        txt($('#r-gain', el), fmt(gain)); txt($('#r-have', el), fmt(st.stars));
        txt($('#r-bonus', el), `x${fmt(1 + CFG.starBonus * st.stars)}`); txt($('#r-after', el), `x${fmt(1 + CFG.starBonus * (st.stars + gain))}`);
        $('#r-go', el).disabled = gain < 1; txt($('#r-hint', el), gain < 1 ? t('reno.need') : '');
        el.querySelectorAll('[data-h]').forEach((c) => { const h = HERITAGE.find((x) => x.id === c.dataset.h); const on = st.stars >= h.stars; c.querySelector('.hk').innerHTML = on ? CHECK : LOCK; c.classList.toggle('locked', !on); });
      },
    };
  }

  // --- Boutique ---
  function buildShop(el) {
    const priceBtn = (id, cls = 'honey') => `<button class="btn ${cls}" data-buy="${id}" data-testid="shop-${id}"><span class="bl"></span><small class="cost"></small></button>`;
    el.innerHTML = `
      <div class="card" style="display:block"><div class="name">${iconHTML('ui_vip', '👑')} ${t('shop.vip')}</div><div class="sub">${t('shop.vipDesc')}</div>
        <div style="display:flex;gap:8px;margin-top:8px"><button class="btn honey" style="flex:1;flex-direction:column" data-buy="vip_weekly" data-testid="shop-vip_weekly">${t('shop.weekly')}<small class="p-vip_weekly"></small></button><button class="btn honey" style="flex:1;flex-direction:column" data-buy="vip_monthly" data-testid="shop-vip_monthly">${t('shop.monthly')}<small class="p-vip_monthly"></small></button></div></div>
      <div class="sec"><span>${t('shop.boosts')}</span></div>
      <div class="card"><div class="pic">${iconHTML('ui_rush', '⚡')}</div><div class="body"><div class="name">${t('shop.rushAd')}</div><div class="sub">${t('shop.rushDesc')}</div></div><button class="btn" data-act="rushAd" data-testid="shop-rush-ad">▶</button></div>
      <div class="card"><div class="pic">${iconHTML('ui_rush', '⚡')}</div><div class="body"><div class="name">${t('shop.rushHoney')}</div><div class="sub">${t('shop.rushDesc')}</div></div><button class="btn honey" data-act="rushHoney" data-testid="shop-rush-honey">${iconHTML('ui_honey', '🍯')} ${CFG.rushHoneyCost}</button></div>
      <div class="card"><div class="pic">${iconHTML('ui_warp', '⏩')}</div><div class="body"><div class="name">${t('shop.warp')}</div><div class="sub" id="warp-sub"></div></div><button class="btn honey" data-act="warp" data-testid="shop-warp">${iconHTML('ui_honey', '🍯')} ${CFG.warpHoneyCost}</button></div>
      <div class="sec"><span>${t('shop.honey')}</span></div>` +
      SHOP_ITEMS.filter((i) => i.kind === 'honey').map((i) => `<div class="card"><div class="pic">${iconHTML(i.id === 'honey_l' ? 'ui_crate' : 'ui_honey', '🍯')}</div><div class="body"><div class="name">${t('shop.' + i.id)}</div><div class="sub">${iconHTML('ui_honey', '🍯')} ${i.honey}</div></div>${priceBtn(i.id)}</div>`).join('') +
      `<div class="sec"><span>${t('shop.offers')}</span></div>
      <div class="card"><div class="pic">${iconHTML('ui_gift', '🎁')}</div><div class="body"><div class="name">${t('shop.starter')}</div><div class="sub">${t('shop.starterDesc')}</div></div>${priceBtn('starter')}</div>
      <div class="card"><div class="pic">${iconHTML('ui_whisk', '🥄')}</div><div class="body"><div class="name">${t('shop.golden_whisk')}</div><div class="sub">${t('shop.goldenDesc')}</div></div>${priceBtn('golden_whisk')}</div>
      <div class="center" style="margin-top:10px"><button class="btn small" data-act="restore" data-testid="shop-restore">${t('shop.restore')}</button></div>
      ${isNative ? '' : `<p class="muted center">${t('shop.testMode')}</p>`}`;
    el.onclick = async (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.buy) { if (!iapAvailable()) return toast(t('shop.unavailable')); await game.buyShopItem(b.dataset.buy); updatePanel(); }
      else if (b.dataset.act === 'rushAd') await game.rushByAd();
      else if (b.dataset.act === 'rushHoney') game.rushByHoney();
      else if (b.dataset.act === 'warp') game.warp();
      else if (b.dataset.act === 'restore') await game.restore();
    };
    return {
      update() {
        const st = s();
        txt($('#warp-sub', el), `+${fmt(E.warpCoins(st, game.now()))}`);
        el.querySelectorAll('[data-buy]').forEach((b) => {
          const id = b.dataset.buy; const price = priceOf(id) || (isNative ? t('shop.soon') : t('shop.test'));
          const owned = (id === 'starter' && st.perm.starter) || (id === 'golden_whisk' && st.perm.goldenWhisk) || (id.startsWith('vip') && st.vip);
          const label = id.startsWith('vip') ? $('small', b) : $('.cost', b);
          if (id.startsWith('vip')) { label.textContent = st.vip ? t('shop.vipActive') : price; b.disabled = st.vip; }
          else { txt($('.bl', b), owned ? '✓' : price); if (label) label.textContent = owned ? t('shop.owned') : ''; b.disabled = owned; }
        });
      },
    };
  }

  // =============== Réglages ===============
  async function openSettings() {
    const st = s();
    const lang = st.settings.lang;
    await modal({
      title: t('set.title'),
      html: `<div class="setrow"><span>${t('set.sound')}</span><button class="btn small" data-set="sound" data-testid="set-sound">${st.settings.sound ? t('set.on') : t('set.off')}</button></div>
        <div class="setrow"><span>${t('set.music')}</span><button class="btn small" data-set="music" data-testid="set-music">${st.settings.music ? t('set.on') : t('set.off')}</button></div>
        <div class="setrow"><span>${t('set.haptics')}</span><button class="btn small" data-set="haptics">${st.settings.haptics ? t('set.on') : t('set.off')}</button></div>
        <div class="setrow"><span>${t('set.lang')}</span><button class="btn small" data-set="lang" data-testid="set-lang">${lang === 'auto' ? t('set.auto') : lang.toUpperCase()}</button></div>
        ${consentInfo().privacyOptionsRequired ? `<div class="setrow"><span>${t('set.privacy')}</span><button class="btn small" data-set="privacy">›</button></div>` : ''}
        <div class="setrow"><span>${t('set.privacyPolicy')}</span><a class="btn small" href="${CONFIG.privacyUrl}" target="_blank" rel="noopener">›</a></div>
        <div class="setrow"><span>${t('set.reset')}</span><button class="btn small pink" data-set="reset" data-testid="set-reset">!</button></div>
        <p class="muted">${t('set.version', { v: CONFIG.version })}${CONFIG.admobTesting ? ' · ads: test' : ''}</p>`,
      actions: [{ label: t('common.close') }],
    }).then(() => {});
  }
  async function handleSettingClick(e) {
    const b = e.target.closest('[data-set]'); if (!b) return; const st = s(); const k = b.dataset.set;
    if (k === 'sound') { st.settings.sound = !st.settings.sound; setSoundEnabled(st.settings.sound); b.textContent = st.settings.sound ? t('set.on') : t('set.off'); }
    else if (k === 'music') { st.settings.music = !st.settings.music; setMusicEnabled(st.settings.music); b.textContent = st.settings.music ? t('set.on') : t('set.off'); }
    else if (k === 'haptics') { st.settings.haptics = !st.settings.haptics; b.textContent = st.settings.haptics ? t('set.on') : t('set.off'); }
    else if (k === 'lang') { const order = ['auto', 'en', 'fr']; st.settings.lang = order[(order.indexOf(st.settings.lang) + 1) % 3]; setLang(st.settings.lang); game.save(); location.reload(); }
    else if (k === 'privacy') await showPrivacyOptions();
    else if (k === 'reset') { 
      ui.currentModal?.close(null); // ferme les réglages avant la confirmation
      const r = await modal({ title: t('set.reset'), html: `<p>${t('set.resetConfirm')}</p>`, actions: [{ label: t('common.cancel'), value: 'no' }, { label: t('set.reset'), cls: 'pink', value: 'ok', id: 'reset-confirm' }] });
      if (r === 'ok') { await game.resetAll(); location.reload(); }
    }
  }
  document.addEventListener('click', handleSettingClick);

  // =============== Ma boulangerie : nom, tenues, compagnons, ambiances ===============
  function openStyle(kind = 'skin') {
    if (ui.modalOpen) return;
    ui.styleKind = kind;
    modal({ title: t('style.title'), html: `<label class="namebox"><input id="shop-name" type="text" maxlength="18" autocomplete="off" spellcheck="false" enterkeyhint="done" data-testid="shop-name"></label><div class="seg">${['skin', 'pet', 'amb'].map((k) => `<button data-kind="${k}" data-testid="style-${k}">${t('style.' + k)}</button>`).join('')}</div><p class="muted" id="style-help"></p><div class="guests" id="style-grid"></div>`, actions: [{ label: t('common.close'), id: 'style-close' }], cls: 'tall' });
    const inp = $('#shop-name'); inp.value = s().style.name; inp.placeholder = t('style.name');
    const save = () => { inp.value = game.rename(inp.value); updateHud(); };
    inp.addEventListener('change', save); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
    $('#modal-root .seg').onclick = (e) => { const b = e.target.closest('[data-kind]'); if (b) { sfx('tap'); ui.styleKind = b.dataset.kind; refreshStyle(); } };
    $('#style-grid').onclick = (e) => {
      const b = e.target.closest('[data-item]'); if (!b) return; const k = ui.styleKind; const it = X.STYLE[k].find((x) => x.id === b.dataset.item);
      if (!it || (it.need && !E.styleOwned(s(), k, it))) { sfx('error'); return; }
      if (!E.styleOwned(s(), k, it)) game.buyStyle(k, it.id);
      else game.wear(k, s().style[k] === it.id && k !== 'skin' ? '' : it.id);
    };
    refreshStyle();
  }
  const ART = { skin: (id) => (id === 'baker' ? 'baker' : 'skin_' + id), pet: (id) => 'pet_' + id };
  const AMB_ICO = { petals: '🌸', snow: '❄️', leaves: '🍂', bubbles: '🫧', hearts: '💗', fireflies: '✨' };
  function refreshStyle() {
    const grid = $('#style-grid'); if (!grid) return; const st = s(); const k = ui.styleKind;
    document.querySelectorAll('#modal-root [data-kind]').forEach((b) => b.classList.toggle('cur', b.dataset.kind === k));
    txt($('#style-help'), k === 'amb' ? t('style.help.amb') : t('style.help', { n: Math.round(E.styleCount(st) * CFG.styleBonus * 100) }));
    const list = X.STYLE[k].filter((x) => k === 'amb' || hasImg(ART[k](x.id)));
    grid.innerHTML = list.map((x) => {
      const own = E.styleOwned(st, k, x); const on = st.style[k] === x.id;
      const foot = on ? t('style.on') : own ? t('style.wear') : x.honey ? `${iconHTML('ui_honey', '🍯')} ${x.honey}` : `${LOCK} ${t(x.need.key, { n: x.need.n })} (${Math.min(x.need.n, Math.floor(E.statOf(st, x.need.stat)))}/${x.need.n})`;
      return `<button class="guest item ${on ? 'regular' : ''} ${own ? '' : 'todo'}" data-item="${x.id}" data-testid="item-${x.id}"><div class="gp">${k === 'amb' ? `<span class="amb amb-${x.id}">${AMB_ICO[x.id]}</span>` : iconHTML(ART[k](x.id), '🙂')}</div><span class="gn">${t(`${k}.${x.id}`)}</span><small class="gs">${foot}</small></button>`;
    }).join('') || `<p class="muted">${t('shop.soon')}</p>`;
  }

  // =============== Fenêtres d'événements ===============
  async function showOffline(o) {
    const st = s(); const auto = game.offlineAutoMult(); const total = o.gain * auto;
    const canAd = !st.vip;
    const res = await modal({
      title: t('offline.title'), dismiss: false,
      html: `<p>${t('offline.body', { time: fmtTime(o.seconds) })}</p>${o.capped ? `<p class="muted">${t('offline.capped', { cap: fmtTime(o.cap) })}</p>` : ''}<div class="big-reward">${iconHTML('ui_coin', '🪙')} +${fmt(total)}</div>${st.vip ? `<p class="muted">${iconHTML('ui_vip', '👑')} ${t('offline.vip')}</p>` : ''}`,
      actions: [
        ...(canAd ? [{ label: `▶ ${t('offline.double')} (+${fmt(o.gain * 2)})`, cls: 'honey', id: 'offline-double', value: 'ad', onClick: async () => { const ok = await game.watchAd(); if (!ok) return 'keep'; } }] : []),
        { label: t('offline.collect'), id: 'offline-collect', value: 'x1' },
      ],
    });
    game.claimOffline(res === 'ad' ? 2 : auto); sfx('reward');
  }
  async function showGolden() {
    const base = game.goldenAmount();
    const res = await modal({
      title: t('golden.title'), html: `<p>${t('golden.body')}</p><div class="big-reward">${iconHTML('ui_coin', '🪙')} +${fmt(base)}</div>`,
      actions: [{ label: `▶ ${t('golden.double')} (+${fmt(base * 2)})`, cls: 'honey', id: 'golden-double', value: 'ad', onClick: async () => { const ok = await game.watchAd(); if (!ok) return 'keep'; } }, { label: t('offline.collect'), id: 'golden-collect', value: 'x1' }],
      dismiss: false,
    });
    game.claimGolden(res === 'ad' ? 2 : 1);
  }
  async function showLogin() {
    const lg = M.loginState(s(), game.now()); if (!lg.canClaim) return;
    const rw = M.grantPreview(s(), LOGIN_REWARDS[lg.nextDay - 1], game.now());
    const res = await modal({ title: `${iconHTML('ui_gift', '🎁')} ${t('login.title')}`, html: `<p>${t('login.day', { n: lg.nextDay })}</p><div class="big-reward">${rewardLine(rw)}</div>${s().special.id ? `<p class="muted">${iconHTML('product_' + s().special.id, '🥐')} ${t('special.toast', { name: t('product.' + s().special.id) })}</p>` : ''}${s().vip ? `<p class="muted">${iconHTML('ui_vip', '👑')} +5 ${iconHTML('ui_honey', '🍯')}</p>` : ''}`, actions: [{ label: t('login.claim'), cls: 'honey', id: 'login-modal-claim', value: 'ok' }], dismiss: false });
    if (res === 'ok') game.claimLogin();
  }

  // =============== Cycle de rafraîchissement ===============
  function updateAll(panelToo = true) { updateHud(); updateGoal(); updateRooms(); updateNav(); if (panelToo) updatePanel(); }
  function init() {
    buildHud(); buildRooms(); buildNav(); renderPanel(); updateAll();
  }
  function rebuild() { ui.panel = null; init(); }

  return { init, rebuild, updateAll, updateHud, toast, modal, showOffline, showGolden, showLogin, openStyle, refreshStyle, setTab, setRoom, renderPanel, state: ui };
}
